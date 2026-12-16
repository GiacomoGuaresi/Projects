import { useCallback, useEffect, useRef, useState } from 'react'
import { premi } from '../dati'
import type { Persona } from '../dominio/persone'
import { avanzamento, emojiDi, inFila } from '../dominio/premi'
import type { DatiPremi, Premio } from '../dominio/tipi'

export type StatoPremi =
  | { fase: 'caricamento' }
  | { fase: 'errore'; messaggio: string }
  | { fase: 'pronto'; dati: DatiPremi }

/**
 * I premi di tutti e due (doc/08-interfaccia.md, "Premi"), letti all'apertura,
 * quando l'app torna in primo piano e dopo ogni cosa fatta: il conto lo tiene il
 * database. Quando `io` arriva alla cifra del suo premio attuale c'è un
 * `traguardo` da festeggiare. Se non si leggono, il resto dell'app va avanti senza.
 */
export function usePremi(onAvviso: (messaggio: string) => void, io: Persona | null) {
  const [stato, setStato] = useState<StatoPremi>({ fase: 'caricamento' })
  /** Il premio appena raggiunto, finché non lo si è festeggiato. */
  const [traguardo, setTraguardo] = useState<{ emoji: string; titolo: string } | null>(null)
  /** L'ultima lettura, per accorgersi del premio appena raggiunto. */
  const letti = useRef<DatiPremi | null>(null)
  /** Più letture insieme (faccende spuntate in fretta): vale solo l'ultima partita. */
  const giro = useRef(0)

  const ricarica = useCallback(async () => {
    const mio = ++giro.current
    try {
      const dati = await premi().leggi()
      if (mio !== giro.current) return
      const prima = letti.current
      letti.current = dati
      setStato({ fase: 'pronto', dati })
      const attuale = io && inFila(dati.premi, io)[0]
      if (!io || !attuale || !prima) return
      const eraAttuale = inFila(prima.premi, io)[0]?.id === attuale.id
      const eraRaggiunto = avanzamento(prima.saldi[io], attuale.costo).raggiunto
      if (eraAttuale && !eraRaggiunto && avanzamento(dati.saldi[io], attuale.costo).raggiunto) {
        setTraguardo({ emoji: emojiDi(attuale), titolo: attuale.titolo })
      }
    } catch (errore) {
      if (mio !== giro.current) return
      // Se si erano già letti restano quelli: riproverà alla prossima cosa fatta.
      setStato((s) => (s.fase === 'pronto' ? s : { fase: 'errore', messaggio: (errore as Error).message }))
    }
  }, [io])

  useEffect(() => {
    void ricarica()
    const visibile = () => {
      if (document.visibilityState === 'visible') void ricarica()
    }
    document.addEventListener('visibilitychange', visibile)
    return () => document.removeEventListener('visibilitychange', visibile)
  }, [ricarica])

  /** Salva e rilegge; se non riesce avvisa. Dice se è riuscito. */
  const salva = async (azione: () => Promise<void>): Promise<boolean> => {
    try {
      await azione()
      return true
    } catch (errore) {
      onAvviso((errore as Error).message)
      return false
    } finally {
      await ricarica()
    }
  }

  return {
    stato,
    traguardo,
    chiudiTraguardo: useCallback(() => setTraguardo(null), []),
    ricarica,
    crea: (nuovo: Pick<Premio, 'persona' | 'titolo' | 'costo' | 'emoji' | 'ordine'>) => salva(() => premi().crea(nuovo)),
    modifica: (id: number, cambi: Pick<Premio, 'titolo' | 'costo' | 'emoji'>) => salva(() => premi().modifica(id, cambi)),
    aggiungiExtra: (persona: Persona, motivo: string, importo: number) =>
      salva(() => premi().aggiungiExtra(persona, motivo, importo)),
    eliminaExtra: (id: number) => salva(() => premi().eliminaExtra(id)),
    riordina: (cambi: Pick<Premio, 'id' | 'ordine'>[]) => salva(() => premi().riordina(cambi)),
    acquista: (id: number, pagato: number) => salva(() => premi().acquista(id, pagato)),
    rimetti: (id: number) => salva(() => premi().rimetti(id)),
    elimina: (id: number) => salva(() => premi().elimina(id)),
  }
}
