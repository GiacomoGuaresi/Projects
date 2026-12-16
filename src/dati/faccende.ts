// Le query sulle faccende, tabella `projects.faccende` (doc/04-modello-dati.md).
// La data di completamento la segna il database.

import type { SupabaseClient } from '@supabase/supabase-js'
import type { Persona } from '../dominio/persone'
import { daCreare, dopoCompletamento, occorrenzaDopo, perChi } from '../dominio/ricorrenze'
import type { Faccenda, Giorno, Ricorrenza } from '../dominio/tipi'
import { fallita } from './errore'

/** Il codice di Postgres per un valore unico già presente. */
const GIA_PRESENTE = '23505'

/** Ogni faccenda si legge con la regola della sua ricorrenza: tipo e quando torna. */
const CON_REGOLA = '*, ricorrenza:ricorrenze(dal_completamento, prossima, attiva, unita, ogni, giorni, inizio, di, turno)'

export class FaccendeSupabase {
  constructor(private readonly client: SupabaseClient) {}

  /**
   * Prima elimina le completate prima di `inizioGiornata` che non vengono da una
   * ricorrenza (quelle restano finché non tornano), poi crea quelle delle
   * ricorrenze arrivate a `oggi`, infine legge tutto.
   */
  async elenco(inizioGiornata: Date, oggi: Giorno): Promise<Faccenda[]> {
    const pulizia = await this.client
      .from('faccende')
      .delete()
      .eq('completa', true)
      .is('ricorrenza_id', null)
      .lt('completata_il', inizioGiornata.toISOString())
    if (pulizia.error) throw fallita('Faccende vecchie non eliminate', pulizia.error)

    await this.creaRicorrenti(oggi)

    const { data, error } = await this.client.from('faccende').select(CON_REGOLA)
    if (error) throw fallita('Faccende non caricate', error)
    return data as Faccenda[]
  }

  /**
   * Per ogni ricorrenza arrivata: sposta avanti `prossima`, toglie la faccenda
   * fatta che aspettava nei completi e crea quella nuova da fare.
   *
   * `prossima` si sposta solo se è ancora quella letta: se due dispositivi si
   * aprono insieme, solo uno "prende" la ricorrenza e crea la faccenda. Se
   * quella precedente è ancora da fare, il database rifiuta la nuova (indice
   * `faccende_una_aperta_per_ricorrenza`) e va bene così: non si accumulano.
   */
  private async creaRicorrenti(oggi: Giorno): Promise<void> {
    const { data, error } = await this.client
      .from('ricorrenze')
      .select('*')
      .eq('attiva', true)
      .lte('prossima', oggi)
    if (error) throw fallita('Ricorrenze non lette', error)

    for (const r of (data as Ricorrenza[]).filter((r) => daCreare(r, oggi))) {
      const presa = await this.client
        .from('ricorrenze')
        .update({ prossima: occorrenzaDopo(r, oggi), ultima: oggi })
        .eq('id', r.id)
        .eq('prossima', r.prossima)
        .select('id')
      if (presa.error) throw fallita('Ricorrenza non aggiornata', presa.error)
      if (presa.data.length === 0) continue

      const vecchie = await this.client.from('faccende').delete().eq('ricorrenza_id', r.id).eq('completa', true)
      if (vecchie.error) throw fallita('Faccenda ricorrente non aggiornata', vecchie.error)

      const nuova = await this.client.from('faccende').insert({ titolo: r.titolo, ricorrenza_id: r.id, di: perChi(r) })
      if (nuova.error && nuova.error.code !== GIA_PRESENTE) throw fallita('Faccenda ricorrente non creata', nuova.error)
    }
  }

  async crea(titolo: string): Promise<Faccenda> {
    const { data, error } = await this.client.from('faccende').insert({ titolo }).select(CON_REGOLA).single()
    if (error) throw fallita('Faccenda non creata', error)
    return data as Faccenda
  }

  /**
   * Se è fatta e viene da una ricorrenza programmata, la ricorrenza riparte da
   * `oggi`. Togliere la spunta non la riporta indietro. `io` è chi usa il
   * dispositivo: se la faccenda è di tutti il guadagno è suo (supabase/sql/016).
   */
  async segna(id: number, completa: boolean, oggi: Giorno, io: Persona | null): Promise<Faccenda> {
    const { data, error } = await this.client
      .from('faccende')
      .update({ completa, fatta_da: completa ? io : null })
      .eq('id', id)
      .select('id, ricorrenza_id')
      .single()
    if (error) throw fallita('Faccenda non salvata', error)
    if (completa && data.ricorrenza_id !== null) await this.riparte(data.ricorrenza_id, oggi)
    return this.leggi(id)
  }

  /**
   * Una programmata già fatta, rifatta oggi: il database segna `completata_il`
   * adesso e conta un arbusto (supabase/sql/012); la ricorrenza riparte da `oggi`.
   */
  async rifai(id: number, oggi: Giorno, io: Persona | null): Promise<Faccenda> {
    const { data, error } = await this.client
      .from('faccende')
      .update({ completa: true, completata_il: new Date().toISOString(), fatta_da: io })
      .eq('id', id)
      .select('id, ricorrenza_id')
      .single()
    if (error) throw fallita('Faccenda non salvata', error)
    if (data.ricorrenza_id !== null) await this.riparte(data.ricorrenza_id, oggi)
    return this.leggi(id)
  }

  /**
   * Cambia chi la fa ("questa volta la faccio io"). Per quelle a turno, chi la
   * fa passa il turno all'altro quando la segna (supabase/sql/013).
   */
  async assegna(id: number, di: Persona | null): Promise<Faccenda> {
    const { data, error } = await this.client.from('faccende').update({ di }).eq('id', id).select(CON_REGOLA).single()
    if (error) throw fallita('Faccenda non assegnata', error)
    return data as Faccenda
  }

  /** La faccenda con la sua regola, dopo che la ricorrenza è ripartita. */
  private async leggi(id: number): Promise<Faccenda> {
    const { data, error } = await this.client.from('faccende').select(CON_REGOLA).eq('id', id).single()
    if (error) throw fallita('Faccenda non letta', error)
    return data as Faccenda
  }

  private async riparte(ricorrenzaId: number, oggi: Giorno): Promise<void> {
    const letta = await this.client.from('ricorrenze').select('*').eq('id', ricorrenzaId).maybeSingle()
    if (letta.error) throw fallita('Ricorrenza non letta', letta.error)
    const r = letta.data as Ricorrenza | null
    if (!r?.dal_completamento) return
    const { error } = await this.client.from('ricorrenze').update(dopoCompletamento(r, oggi)).eq('id', r.id)
    if (error) throw fallita('Ricorrenza non aggiornata', error)
  }

  async rinomina(id: number, titolo: string): Promise<Faccenda> {
    const { data, error } = await this.client.from('faccende').update({ titolo }).eq('id', id).select(CON_REGOLA).single()
    if (error) throw fallita('Faccenda non modificata', error)
    return data as Faccenda
  }

  /** Quante faccende sono state segnate fatte da sempre: gli arbusti della foresta. */
  async fatte(): Promise<number> {
    const { data, error } = await this.client
      .from('contatori')
      .select('valore')
      .eq('nome', 'faccende_fatte')
      .maybeSingle()
    if (error) throw fallita('Arbusti non contati', error)
    return (data as { valore: number } | null)?.valore ?? 0
  }

  async elimina(id: number): Promise<void> {
    const { error } = await this.client.from('faccende').delete().eq('id', id)
    if (error) throw fallita('Faccenda non eliminata', error)
  }
}
