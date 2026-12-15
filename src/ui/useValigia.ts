import { useCallback, useEffect, useState } from 'react'
import { valigia, type CambioValigia, type StatoValigia } from '../dati'
import { stagione } from '../dominio/ambiente'
import { chiaviExtra, senzaLuogo, type Di, type Viaggio, type VoceExtra } from '../dominio/valigia'

export type StatoPaginaValigia =
  | { fase: 'caricamento' }
  | { fase: 'errore'; messaggio: string }
  | ({ fase: 'pronto' } & StatoValigia)

/** Applica un cambio arrivato in tempo reale; anche l'eco dei propri non cambia nulla. */
function applica(stato: StatoPaginaValigia, cambio: CambioValigia): StatoPaginaValigia {
  if (stato.fase !== 'pronto') return stato
  if (cambio.tipo === 'viaggio') return { ...stato, viaggio: cambio.viaggio, inLista: cambio.inLista }
  if (cambio.tipo === 'extra-aggiunta') return { ...stato, extra: conExtra(stato.extra, cambio.voce) }
  if (cambio.tipo === 'extra-tolta') return { ...stato, extra: stato.extra.filter((v) => v.id !== cambio.id) }
  const spunte = new Set(stato.spunte)
  if (cambio.presa) spunte.add(cambio.chiave)
  else spunte.delete(cambio.chiave)
  return { ...stato, spunte }
}

/** Aggiunge una voce una volta sola (arriva sia dal salvataggio sia dal tempo reale), in ordine di id. */
function conExtra(extra: readonly VoceExtra[], voce: VoceExtra): VoceExtra[] {
  if (extra.some((v) => v.id === voce.id)) return [...extra]
  return [...extra, voce].sort((a, b) => a.id - b.id)
}

/**
 * La valigia condivisa (doc/08-interfaccia.md, "Valigia"): letta all'apertura,
 * a ogni ritorno in primo piano e a ogni riconnessione, e tenuta aggiornata in
 * tempo reale con quello che fanno gli altri telefoni. Le modifiche si vedono
 * subito; se il salvataggio non riesce avvisa e rilegge.
 */
export function useValigia(onAvviso: (messaggio: string) => void) {
  const [stato, setStato] = useState<StatoPaginaValigia>({ fase: 'caricamento' })

  const ricarica = useCallback(async () => {
    try {
      setStato({ fase: 'pronto', ...(await valigia().leggi()) })
    } catch (errore) {
      setStato({ fase: 'errore', messaggio: (errore as Error).message })
    }
  }, [])

  useEffect(() => {
    void ricarica()
    const smetti = valigia().ascolta(
      (cambio) => setStato((prima) => applica(prima, cambio)),
      () => void ricarica(),
    )
    const visibile = () => {
      if (document.visibilityState === 'visible') void ricarica()
    }
    document.addEventListener('visibilitychange', visibile)
    return () => {
      smetti()
      document.removeEventListener('visibilitychange', visibile)
    }
  }, [ricarica])

  /** Si vede subito, poi si salva; se non riesce avvisa e rilegge. */
  const salva = useCallback(
    async (cambia: (stato: StatoValigia) => StatoValigia, scrivi: () => Promise<void>) => {
      setStato((prima) => (prima.fase === 'pronto' ? { fase: 'pronto', ...cambia(prima) } : prima))
      try {
        await scrivi()
      } catch (errore) {
        onAvviso((errore as Error).message)
        void ricarica()
      }
    },
    [onAvviso, ricarica],
  )

  const pronto = stato.fase === 'pronto' ? stato : null

  const cambiaViaggio = (viaggio: Viaggio) =>
    void salva(
      (s) => ({ ...s, viaggio }),
      () => valigia().salvaViaggio(viaggio, pronto?.inLista ?? false),
    )

  const prepara = () =>
    pronto &&
    void salva(
      (s) => ({ ...s, inLista: true }),
      () => valigia().salvaViaggio(pronto.viaggio, true),
    )

  const segna = (chiave: string, presa: boolean) =>
    void salva(
      (s) => {
        const spunte = new Set(s.spunte)
        if (presa) spunte.add(chiave)
        else spunte.delete(chiave)
        return { ...s, spunte }
      },
      () => valigia().segna(chiave, presa),
    )

  const ricomincia = () =>
    void salva(
      // Come nuova_valigia(): la stagione torna quella di oggi e il luogo si svuota.
      (s) => ({
        ...s,
        viaggio: { ...senzaLuogo(s.viaggio), stagione: stagione(new Date()) },
        spunte: new Set(),
        extra: [],
        inLista: false,
      }),
      () => valigia().nuova(),
    )

  /** Salva e poi mostra: serve l'id del database. Se non riesce l'errore arriva al campo, col testo conservato. */
  const aggiungiExtra = async (etichetta: string, di: Di) => {
    const voce = await valigia().aggiungiExtra(etichetta, di)
    setStato((prima) => (prima.fase === 'pronto' ? { ...prima, extra: conExtra(prima.extra, voce) } : prima))
  }

  const togliExtra = (voce: VoceExtra) =>
    void salva(
      (s) => {
        const spunte = new Set(s.spunte)
        for (const chiave of chiaviExtra(voce)) spunte.delete(chiave)
        return { ...s, spunte, extra: s.extra.filter((v) => v.id !== voce.id) }
      },
      () => valigia().togliExtra(voce),
    )

  return { stato, ricarica, cambiaViaggio, prepara, segna, ricomincia, aggiungiExtra, togliExtra }
}
