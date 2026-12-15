import { useEffect, useState } from 'react'
import { archivioClima, previsioniViaggio } from '../../dati/meteo'
import {
  divisi,
  giorniDelViaggio,
  giorniPrevisti,
  giorniTipici,
  intervalloClima,
  isoData,
  type GiornoMeteo,
} from '../../dominio/meteoViaggio'
import type { Luogo } from '../../dominio/valigia'

export type StatoMeteo =
  | { fase: 'nessuno' }
  | { fase: 'caricamento' }
  | { fase: 'errore' }
  | { fase: 'pronto'; giorni: GiornoMeteo[] }

/** Previsioni fin dove arrivano, clima tipico oltre; null se una delle letture che servono non riesce. */
async function leggiMeteoViaggio(luogo: Luogo, giorni: number, oggi: Date): Promise<GiornoMeteo[] | null> {
  const date = giorniDelViaggio(oggi, giorni)
  const { previste, tipiche } = divisi(date, oggi)
  const intervallo = intervalloClima(tipiche)
  const [previsioni, archivio] = await Promise.all([
    previste.length ? previsioniViaggio(luogo.lat, luogo.lon, previste[0], previste[previste.length - 1]) : null,
    intervallo ? archivioClima(luogo.lat, luogo.lon, intervallo.dal, intervallo.al) : null,
  ])
  if ((previste.length && !previsioni) || (intervallo && !archivio)) return null
  return [
    ...(previsioni ? giorniPrevisti(previsioni, previste) : []),
    ...(archivio ? giorniTipici(archivio, tipiche) : []),
  ]
}

/**
 * Il meteo del viaggio, da domani per i suoi giorni, nel posto scelto. Si
 * rilegge quando cambiano posto o giorni, e al ritorno in primo piano (le
 * letture restano in memoria un'ora, quindi di solito non parte niente).
 */
export function useMeteoViaggio(luogo: Luogo | undefined, giorni: number): StatoMeteo {
  const [letto, setLetto] = useState<{ chiave: string; stato: StatoMeteo } | null>(null)
  const [giro, setGiro] = useState(0)

  const oggi = isoData(new Date())
  const chiave = luogo ? `${luogo.lat},${luogo.lon},${giorni},${oggi}` : ''

  useEffect(() => {
    if (!luogo) return
    let valido = true
    void leggiMeteoViaggio(luogo, giorni, new Date()).then((g) => {
      if (valido) setLetto({ chiave, stato: g ? { fase: 'pronto', giorni: g } : { fase: 'errore' } })
    })
    return () => {
      valido = false
    }
    // La chiave riassume luogo, giorni e data di oggi: un oggetto luogo nuovo con le stesse coordinate non rilegge.
  }, [chiave, giro])

  useEffect(() => {
    const visibile = () => {
      if (document.visibilityState === 'visible') setGiro((g) => g + 1)
    }
    document.addEventListener('visibilitychange', visibile)
    return () => document.removeEventListener('visibilitychange', visibile)
  }, [])

  if (!luogo) return { fase: 'nessuno' }
  return letto?.chiave === chiave ? letto.stato : { fase: 'caricamento' }
}
