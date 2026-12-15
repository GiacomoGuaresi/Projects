import { describe, expect, it } from 'vitest'
import {
  cieloDelGiorno,
  divisi,
  giorniDelViaggio,
  giorniPrevisti,
  giorniTipici,
  intervalloClima,
  isoData,
  type GiornoMeteo,
  type SerieGiornaliere,
} from './meteoViaggio'

const oggi = new Date(2026, 11, 15, 9)

describe('giorniDelViaggio', () => {
  it('parte da domani, un giorno per giorno', () => {
    expect(giorniDelViaggio(oggi, 3)).toEqual(['2026-12-16', '2026-12-17', '2026-12-18'])
  })

  it("passa il mese, l'anno e l'ora legale", () => {
    expect(giorniDelViaggio(oggi, 18).at(-1)).toBe('2027-01-02')
    expect(giorniDelViaggio(new Date(2026, 2, 28), 2)).toEqual(['2026-03-29', '2026-03-30'])
  })

  it('isoData usa il giorno locale', () => {
    expect(isoData(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })
})

describe('divisi', () => {
  it('le previsioni arrivano a 16 giorni da oggi compreso, il resto è clima tipico', () => {
    const { previste, tipiche } = divisi(giorniDelViaggio(oggi, 20), oggi)
    expect(previste).toHaveLength(15)
    expect(previste.at(-1)).toBe('2026-12-30')
    expect(tipiche[0]).toBe('2026-12-31')
    expect(tipiche).toHaveLength(5)
  })

  it('un viaggio corto è tutto previsto', () => {
    expect(divisi(giorniDelViaggio(oggi, 5), oggi).tipiche).toEqual([])
    expect(intervalloClima([])).toBeNull()
  })
})

describe('intervalloClima', () => {
  it('va da tre anni prima della prima data a un anno prima dell’ultima', () => {
    expect(intervalloClima(['2027-01-02', '2026-12-31'])).toEqual({ dal: '2023-12-31', al: '2026-01-02' })
  })
})

describe('giorniPrevisti', () => {
  it('prende i giorni chiesti con codice, temperature e pioggia', () => {
    const serie: SerieGiornaliere = {
      time: ['2026-12-15', '2026-12-16', '2026-12-17'],
      weather_code: [0, 61, null],
      temperature_2m_max: [5, 6.5, 7],
      temperature_2m_min: [-1, 0, null],
      precipitation_sum: [0, 4.2, 0],
      precipitation_probability_max: [0, 80, null],
    }
    expect(giorniPrevisti(serie, ['2026-12-16', '2026-12-17', '2026-12-18'])).toEqual([
      { data: '2026-12-16', codice: 61, max: 6.5, min: 0, pioggia: 4.2, probPioggia: 80, fonte: 'previsione' },
      { data: '2026-12-17', max: 7, min: null, pioggia: 0, fonte: 'previsione' },
    ])
  })
})

describe('giorniTipici', () => {
  const archivio: SerieGiornaliere = {
    time: ['2024-02-28', '2024-02-29', '2025-02-28', '2026-02-28', '2026-03-01'],
    temperature_2m_max: [4, 10, 6, 8, 20],
    temperature_2m_min: [0, 2, null, 2, 5],
    precipitation_sum: [0, 3, 3, 0, 0],
  }

  it('fa la media dello stesso giorno negli anni passati, ignorando i buchi', () => {
    expect(giorniTipici(archivio, ['2027-02-28'])).toEqual([
      { data: '2027-02-28', max: 6, min: 1, pioggia: 1, fonte: 'clima' },
    ])
  })

  it('il 29 febbraio negli anni non bisestili vale il 28', () => {
    // 2028-02-29 → 2027-02-28 (manca), 2026-02-28 (8), 2025-02-28 (6)
    expect(giorniTipici(archivio, ['2028-02-29'])[0]?.max).toBe(7)
    // Con un anno solo di dati vale quello: 2027-03-01 → solo 2026-03-01 c'è.
    expect(giorniTipici(archivio, ['2027-03-01'])[0]?.max).toBe(20)
  })

  it('un giorno senza dati resta fuori', () => {
    expect(giorniTipici(archivio, ['2027-07-01'])).toEqual([])
  })
})

describe('cieloDelGiorno', () => {
  const giorno = (g: Partial<GiornoMeteo>): GiornoMeteo => ({ data: '2026-12-16', max: 10, min: 2, pioggia: 0, fonte: 'clima', ...g })

  it('dal codice per le previsioni', () => {
    expect(cieloDelGiorno(giorno({ codice: 95, fonte: 'previsione' }))).toBe('temporale')
  })

  it('dalla pioggia media per il clima tipico, neve se fa freddo', () => {
    expect(cieloDelGiorno(giorno({ pioggia: 0.2 }))).toBe('sereno')
    expect(cieloDelGiorno(giorno({ pioggia: 2 }))).toBe('nuvoloso')
    expect(cieloDelGiorno(giorno({ pioggia: 6 }))).toBe('pioggia')
    expect(cieloDelGiorno(giorno({ pioggia: 3, max: -2 }))).toBe('neve')
  })
})
