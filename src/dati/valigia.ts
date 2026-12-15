// Le query sulla valigia, tabelle `projects.valigia` (il viaggio, una riga sola),
// `projects.valigia_spunte` (una riga per casella spuntata) e `projects.valigia_extra`
// (le voci aggiunte a mano), doc/04-modello-dati.md. Le voci del catalogo stanno
// nel codice; qui si controlla solo che i dati letti siano validi.

import type { SupabaseClient } from '@supabase/supabase-js'
import {
  CATALOGO,
  categoriaExtra,
  chiaviExtra,
  extraDaRiga,
  spunteValide,
  viaggioDaRiga,
  type Di,
  type VoceExtra,
  type Viaggio,
} from '../dominio/valigia'
import { fallita } from './errore'

/** Il codice di Postgres per un valore unico già presente. */
const GIA_PRESENTE = '23505'

interface RigaValigia {
  giorni: number
  tipi: string[]
  /** null finché nessuno la sceglie: vale la stagione di oggi. */
  stagione: string | null
  /** Le risposte accese del wizard; quelle sconosciute l'app le ignora. */
  opzioni: string[] | null
  in_lista: boolean
  /** Dove si va: tutti e tre o nessuno. */
  luogo: string | null
  lat: number | null
  lon: number | null
}

interface RigaExtra {
  id: number
  etichetta: string
  di: string
}

export interface StatoValigia {
  viaggio: Viaggio
  /** Il passo del wizard: false = scelta del viaggio, true = lista. */
  inLista: boolean
  spunte: Set<string>
  /** Le voci aggiunte a mano, nell'ordine in cui sono state aggiunte. */
  extra: VoceExtra[]
}

function extraValide(righe: readonly RigaExtra[]): VoceExtra[] {
  return righe.flatMap((r) => extraDaRiga(r) ?? [])
}

/** Un cambio arrivato da un altro telefono (o l'eco dei propri). */
export type CambioValigia =
  | { tipo: 'viaggio'; viaggio: Viaggio; inLista: boolean }
  | { tipo: 'spunta'; chiave: string; presa: boolean }
  | { tipo: 'extra-aggiunta'; voce: VoceExtra }
  | { tipo: 'extra-tolta'; id: number }

export class ValigiaSupabase {
  constructor(private readonly client: SupabaseClient) {}

  async leggi(): Promise<StatoValigia> {
    const [valigia, spunte, aggiunte] = await Promise.all([
      this.client.from('valigia').select('giorni, tipi, stagione, opzioni, in_lista, luogo, lat, lon').single(),
      this.client.from('valigia_spunte').select('chiave'),
      this.client.from('valigia_extra').select('id, etichetta, di').order('id'),
    ])
    if (valigia.error) throw fallita('Valigia non caricata', valigia.error)
    if (spunte.error) throw fallita('Spunte non caricate', spunte.error)
    if (aggiunte.error) throw fallita('Voci aggiunte non caricate', aggiunte.error)
    const riga = valigia.data as RigaValigia
    const extra = extraValide(aggiunte.data as RigaExtra[])
    return {
      viaggio: viaggioDaRiga(riga),
      inLista: riga.in_lista,
      spunte: spunteValide(
        (spunte.data as { chiave: string }[]).map((s) => s.chiave),
        [...CATALOGO, categoriaExtra(extra)],
      ),
      extra,
    }
  }

  async salvaViaggio(viaggio: Viaggio, inLista: boolean): Promise<void> {
    const { error } = await this.client
      .from('valigia')
      .update({
        giorni: viaggio.giorni,
        tipi: viaggio.tipi,
        stagione: viaggio.stagione,
        opzioni: viaggio.opzioni,
        luogo: viaggio.luogo?.nome ?? null,
        lat: viaggio.luogo?.lat ?? null,
        lon: viaggio.luogo?.lon ?? null,
        in_lista: inLista,
      })
      .eq('id', true)
    if (error) throw fallita('Viaggio non salvato', error)
  }

  /** Spunta o toglie una casella. Già spuntata da un altro telefono va bene lo stesso. */
  async segna(chiave: string, presa: boolean): Promise<void> {
    if (presa) {
      const { error } = await this.client.from('valigia_spunte').insert({ chiave })
      if (error && error.code !== GIA_PRESENTE) throw fallita('Spunta non salvata', error)
    } else {
      const { error } = await this.client.from('valigia_spunte').delete().eq('chiave', chiave)
      if (error) throw fallita('Spunta non tolta', error)
    }
  }

  /** Aggiunge una voce per questo viaggio; restituisce la voce salvata, col suo id. */
  async aggiungiExtra(etichetta: string, di: Di): Promise<VoceExtra> {
    const { data, error } = await this.client
      .from('valigia_extra')
      .insert({ etichetta, di })
      .select('id, etichetta, di')
      .single()
    if (error) throw fallita('Voce non aggiunta', error)
    const voce = extraDaRiga(data as RigaExtra)
    if (!voce) throw new Error('Voce non aggiunta')
    return voce
  }

  /** Toglie una voce aggiunta e poi le sue spunte. */
  async togliExtra(voce: VoceExtra): Promise<void> {
    const tolta = await this.client.from('valigia_extra').delete().eq('id', voce.id)
    if (tolta.error) throw fallita('Voce non tolta', tolta.error)
    const spunte = await this.client.from('valigia_spunte').delete().in('chiave', chiaviExtra(voce))
    if (spunte.error) throw fallita('Spunte della voce non tolte', spunte.error)
  }

  /** Toglie tutte le spunte e le voci aggiunte e torna alla scelta del viaggio, in un colpo solo. */
  async nuova(): Promise<void> {
    const { error } = await this.client.rpc('nuova_valigia')
    if (error) throw fallita('Nuova valigia non preparata', error)
  }

  /**
   * Ascolta in tempo reale i cambi di viaggio, spunte e voci aggiunte. `onConnessa` arriva a
   * ogni (ri)connessione: nel frattempo qualcosa può essere sfuggito, e conviene
   * rileggere tutto. Restituisce la funzione che smette di ascoltare.
   */
  ascolta(onCambio: (cambio: CambioValigia) => void, onConnessa: () => void): () => void {
    const canale = this.client
      .channel('valigia')
      .on('postgres_changes', { event: 'UPDATE', schema: 'projects', table: 'valigia' }, ({ new: riga }) => {
        const r = riga as RigaValigia
        onCambio({ tipo: 'viaggio', viaggio: viaggioDaRiga(r), inLista: r.in_lista })
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'projects', table: 'valigia_spunte' }, ({ new: riga }) => {
        onCambio({ tipo: 'spunta', chiave: (riga as { chiave: string }).chiave, presa: true })
      })
      // Di una riga eliminata arriva solo la chiave primaria, che qui è proprio la chiave.
      .on('postgres_changes', { event: 'DELETE', schema: 'projects', table: 'valigia_spunte' }, ({ old: riga }) => {
        const chiave = (riga as { chiave?: string }).chiave
        if (chiave) onCambio({ tipo: 'spunta', chiave, presa: false })
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'projects', table: 'valigia_extra' }, ({ new: riga }) => {
        const voce = extraDaRiga(riga as RigaExtra)
        if (voce) onCambio({ tipo: 'extra-aggiunta', voce })
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'projects', table: 'valigia_extra' }, ({ old: riga }) => {
        const id = (riga as { id?: number }).id
        if (id !== undefined) onCambio({ tipo: 'extra-tolta', id })
      })
      .subscribe((stato) => {
        if (stato === 'SUBSCRIBED') onConnessa()
      })
    return () => void this.client.removeChannel(canale)
  }
}
