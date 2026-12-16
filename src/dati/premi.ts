// Le query sui premi (doc/04-modello-dati.md, supabase/sql/016_premi.sql). I
// guadagni li scrive solo il database, quando si completa qualcosa.

import type { SupabaseClient } from '@supabase/supabase-js'
import { PERSONE, type Persona } from '../dominio/persone'
import { ULTIMI_GUADAGNI } from '../dominio/premi'
import type { DatiPremi, Guadagno, Premio, Saldo } from '../dominio/tipi'
import { fallita } from './errore'

export class PremiSupabase {
  constructor(private readonly client: SupabaseClient) {}

  async leggi(): Promise<DatiPremi> {
    const [premi, saldi, ...guadagni] = await Promise.all([
      this.client.from('premi').select('*'),
      this.client.from('saldi').select('persona, saldo'),
      ...PERSONE.map((persona) =>
        this.client
          .from('guadagni')
          .select('id, persona, tipo, titolo, importo, creato_il')
          .eq('persona', persona)
          .order('id', { ascending: false })
          .limit(ULTIMI_GUADAGNI),
      ),
    ])
    const errore = [premi, saldi, ...guadagni].find((r) => r.error)?.error
    if (errore) throw fallita('Premi non caricati', errore)
    const perPersona = <T>(cerca: (persona: Persona) => T) =>
      Object.fromEntries(PERSONE.map((p) => [p, cerca(p)])) as Record<Persona, T>
    return {
      premi: premi.data as Premio[],
      saldi: perPersona((p) => (saldi.data as Saldo[]).find((s) => s.persona === p)?.saldo ?? 0),
      guadagni: guadagni.flatMap((g) => g.data as Guadagno[]),
    }
  }

  async crea(nuovo: Pick<Premio, 'persona' | 'titolo' | 'costo' | 'emoji' | 'ordine'>): Promise<void> {
    const { error } = await this.client.from('premi').insert(nuovo)
    if (error) throw fallita('Premio non aggiunto', error)
  }

  async modifica(id: number, cambi: Partial<Pick<Premio, 'titolo' | 'costo' | 'emoji'>>): Promise<void> {
    const { error } = await this.client.from('premi').update(cambi).eq('id', id)
    if (error) throw fallita('Premio non modificato', error)
  }

  async riordina(cambi: Pick<Premio, 'id' | 'ordine'>[]): Promise<void> {
    const esiti = await Promise.all(
      cambi.map(({ id, ordine }) => this.client.from('premi').update({ ordine }).eq('id', id)),
    )
    const errore = esiti.find((e) => e.error)?.error
    if (errore) throw fallita('Fila non riordinata', errore)
  }

  /** Preso, al prezzo vero: si scala dal saldo. Se l'ha già segnato un altro dispositivo non cambia niente. */
  async acquista(id: number, pagato: number): Promise<void> {
    const { error } = await this.client
      .from('premi')
      .update({ pagato, acquistato_il: new Date().toISOString() })
      .eq('id', id)
      .is('acquistato_il', null)
    if (error) throw fallita('Acquisto non salvato', error)
  }

  /** Non era da segnare, o il prezzo era sbagliato: torna in fila e il saldo com'era. */
  async rimetti(id: number): Promise<void> {
    const { error } = await this.client.from('premi').update({ pagato: null, acquistato_il: null }).eq('id', id)
    if (error) throw fallita('Premio non rimesso in fila', error)
  }

  async elimina(id: number): Promise<void> {
    const { error } = await this.client.from('premi').delete().eq('id', id)
    if (error) throw fallita('Premio non eliminato', error)
  }

  /** Credito dato (o tolto, con un importo negativo) a mano: `motivo` dice perché. */
  async aggiungiExtra(persona: Persona, motivo: string, importo: number): Promise<void> {
    const { error } = await this.client.from('guadagni').insert({ persona, tipo: 'extra', titolo: motivo, importo })
    if (error) throw fallita('Extra non salvato', error)
  }

  /** Solo gli extra si eliminano: il resto lo toglie il database riaprendo la voce. */
  async eliminaExtra(id: number): Promise<void> {
    const { error } = await this.client.from('guadagni').delete().eq('id', id).eq('tipo', 'extra')
    if (error) throw fallita('Extra non eliminato', error)
  }
}
