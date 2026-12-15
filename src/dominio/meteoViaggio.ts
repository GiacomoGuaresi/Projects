// Il meteo di dove si va, per la Valigia (doc/08-interfaccia.md, "Valigia"). La
// valigia si prepara a ridosso della partenza: il viaggio vale sempre da domani,
// per i suoi giorni. Fin dove arrivano le previsioni di Open-Meteo si usano
// quelle; oltre, il clima tipico: la media degli stessi giorni negli anni passati.
// Qui solo i conti; le letture stanno in src/dati/meteo.ts.

import { daCodiceMeteo, type Cielo } from './ambiente'

/** Quanti giorni di previsioni dà Open-Meteo, oggi compreso. */
export const ORIZZONTE = 16
/** Su quanti anni passati si fa la media del clima tipico. */
export const ANNI_CLIMA = 3

/** Le serie giornaliere come le restituisce Open-Meteo, una posizione per giorno. */
export interface SerieGiornaliere {
  time: readonly string[]
  temperature_2m_max: readonly (number | null)[]
  temperature_2m_min: readonly (number | null)[]
  precipitation_sum: readonly (number | null)[]
  weather_code?: readonly (number | null)[]
  precipitation_probability_max?: readonly (number | null)[]
}

export interface GiornoMeteo {
  /** AAAA-MM-GG, giorno locale. */
  data: string
  /** Il codice WMO, solo per le previsioni. */
  codice?: number
  /** In °C; null se Open-Meteo non l'ha. */
  max: number | null
  min: number | null
  /** In mm. */
  pioggia: number | null
  /** In %, solo per le previsioni. */
  probPioggia?: number
  fonte: 'previsione' | 'clima'
}

/** La data locale come AAAA-MM-GG. */
export function isoData(data: Date): string {
  const due = (n: number) => String(n).padStart(2, '0')
  return `${data.getFullYear()}-${due(data.getMonth() + 1)}-${due(data.getDate())}`
}

/** Il giorno `n` giorni dopo `data` (anche negativo), a mezzogiorno per non inciampare nell'ora legale. */
function spostato(data: Date, n: number): Date {
  return new Date(data.getFullYear(), data.getMonth(), data.getDate() + n, 12)
}

/** Da una AAAA-MM-GG alla data locale, a mezzogiorno. */
export function daIso(iso: string): Date {
  const [a, m, g] = iso.split('-').map(Number)
  return new Date(a, m - 1, g, 12)
}

/** Le date del viaggio: da domani, una per giorno. */
export function giorniDelViaggio(oggi: Date, giorni: number): string[] {
  return Array.from({ length: giorni }, (_, i) => isoData(spostato(oggi, i + 1)))
}

/** Le date coperte dalle previsioni (fino a ORIZZONTE giorni da oggi compreso) e quelle oltre, per il clima tipico. */
export function divisi(date: readonly string[], oggi: Date): { previste: string[]; tipiche: string[] } {
  const ultima = isoData(spostato(oggi, ORIZZONTE - 1))
  return { previste: date.filter((d) => d <= ultima), tipiche: date.filter((d) => d > ultima) }
}

/** La stessa data `anni` anni prima; il 29 febbraio in un anno non bisestile diventa il 28. */
function anniPrima(iso: string, anni: number): string {
  const [a, m, g] = iso.split('-').map(Number)
  const anno = a - anni
  const bisestile = (anno % 4 === 0 && anno % 100 !== 0) || anno % 400 === 0
  const giorno = m === 2 && g === 29 && !bisestile ? 28 : g
  return `${anno}-${String(m).padStart(2, '0')}-${String(giorno).padStart(2, '0')}`
}

/** L'intervallo da leggere nell'archivio per il clima tipico di queste date, o null se non ce n'è bisogno. */
export function intervalloClima(tipiche: readonly string[]): { dal: string; al: string } | null {
  if (tipiche.length === 0) return null
  const ordinate = [...tipiche].sort()
  return { dal: anniPrima(ordinate[0], ANNI_CLIMA), al: anniPrima(ordinate[ordinate.length - 1], 1) }
}

const media = (valori: readonly (number | null | undefined)[]): number | null => {
  const numeri = valori.filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
  return numeri.length ? numeri.reduce((a, b) => a + b, 0) / numeri.length : null
}

const numero = (v: number | null | undefined) => (typeof v === 'number' && Number.isFinite(v) ? v : null)

/** I giorni di previsione per queste date; quelli che Open-Meteo non ha restano fuori. */
export function giorniPrevisti(serie: SerieGiornaliere, date: readonly string[]): GiornoMeteo[] {
  return date.flatMap((data) => {
    const i = serie.time.indexOf(data)
    if (i < 0) return []
    const codice = numero(serie.weather_code?.[i])
    const prob = numero(serie.precipitation_probability_max?.[i])
    return [
      {
        data,
        ...(codice !== null && { codice }),
        max: numero(serie.temperature_2m_max[i]),
        min: numero(serie.temperature_2m_min[i]),
        pioggia: numero(serie.precipitation_sum[i]),
        ...(prob !== null && { probPioggia: prob }),
        fonte: 'previsione' as const,
      },
    ]
  })
}

/** Il clima tipico di queste date: la media degli stessi giorni negli ANNI_CLIMA anni passati. */
export function giorniTipici(archivio: SerieGiornaliere, date: readonly string[]): GiornoMeteo[] {
  const posizione = new Map(archivio.time.map((t, i) => [t, i]))
  return date.flatMap((data) => {
    const indici = Array.from({ length: ANNI_CLIMA }, (_, k) => posizione.get(anniPrima(data, k + 1))).filter(
      (i): i is number => i !== undefined,
    )
    if (indici.length === 0) return []
    return [
      {
        data,
        max: media(indici.map((i) => archivio.temperature_2m_max[i])),
        min: media(indici.map((i) => archivio.temperature_2m_min[i])),
        pioggia: media(indici.map((i) => archivio.precipitation_sum[i])),
        fonte: 'clima' as const,
      },
    ]
  })
}

/**
 * Il cielo da disegnare per un giorno: dal codice WMO per le previsioni; per
 * il clima tipico dalla pioggia media (neve se fa freddo).
 */
export function cieloDelGiorno(giorno: GiornoMeteo): Cielo {
  if (giorno.codice !== undefined) return daCodiceMeteo(giorno.codice).cielo
  const pioggia = giorno.pioggia ?? 0
  if (pioggia >= 1 && giorno.max !== null && giorno.max <= 1) return 'neve'
  if (pioggia >= 4) return 'pioggia'
  if (pioggia >= 1) return 'nuvoloso'
  return 'sereno'
}
