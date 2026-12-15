import { describe, expect, it } from 'vitest'
import {
  contoDiOggi,
  faccendeDiOggi,
  inizioGiornata,
  programmata,
  prossimoTurno,
  quandoTorna,
  rifatta,
  scaduta,
  segnaCompleta,
} from './faccende'
import type { Faccenda, RegolaDiFaccenda } from './tipi'

const adesso = new Date(2026, 8, 14, 15, 30)
const oggi = (ore: number) => new Date(2026, 8, 14, ore).toISOString()
const ieri = (ore: number) => new Date(2026, 8, 13, ore).toISOString()

let prossimoId = 1
const faccenda = (campi: Partial<Faccenda> = {}): Faccenda => ({
  id: prossimoId++,
  titolo: 'Passare l’aspirapolvere',
  completa: false,
  creata_il: ieri(9),
  completata_il: null,
  ricorrenza_id: null,
  di: null,
  ...campi,
})

const regola = (campi: Partial<RegolaDiFaccenda> = {}): RegolaDiFaccenda => ({
  dal_completamento: false,
  prossima: '2026-09-18',
  attiva: true,
  unita: 'settimana',
  ogni: 1,
  giorni: [5],
  inizio: '2026-09-11',
  di: null,
  turno: null,
  ...campi,
})

/** Una ricorrente fatta ieri, che aspetta nei completi. */
const ricorrenteFatta = (campi: Partial<RegolaDiFaccenda> = {}, titolo = 'plastica') =>
  faccenda({ titolo, completa: true, completata_il: ieri(10), ricorrenza_id: 1, ricorrenza: regola(campi) })

describe('inizioGiornata', () => {
  it('è la mezzanotte locale dello stesso giorno', () => {
    expect(inizioGiornata(adesso)).toEqual(new Date(2026, 8, 14, 0, 0, 0, 0))
  })
})

describe('scaduta', () => {
  it('solo se completata prima di oggi', () => {
    expect(scaduta(faccenda({ completa: true, completata_il: ieri(23) }), adesso)).toBe(true)
    expect(scaduta(faccenda({ completa: true, completata_il: oggi(0) }), adesso)).toBe(false)
    expect(scaduta(faccenda({ creata_il: ieri(1) }), adesso)).toBe(false)
  })
})

describe('faccendeDiOggi', () => {
  it('da fare dalla più vecchia, poi le fatte oggi dalla più recente, senza le scadute', () => {
    const nuova = faccenda({ titolo: 'nuova', creata_il: oggi(10) })
    const vecchia = faccenda({ titolo: 'vecchia', creata_il: ieri(8) })
    const fattaPresto = faccenda({ titolo: 'fatta presto', completa: true, completata_il: oggi(8) })
    const fattaTardi = faccenda({ titolo: 'fatta tardi', completa: true, completata_il: oggi(14) })
    const fattaIeri = faccenda({ titolo: 'fatta ieri', completa: true, completata_il: ieri(20) })

    const titoli = faccendeDiOggi([fattaPresto, nuova, fattaIeri, fattaTardi, vecchia], adesso).map((f) => f.titolo)
    expect(titoli).toEqual(['vecchia', 'nuova', 'fatta tardi', 'fatta presto'])
  })
})

describe('segnaCompleta', () => {
  it('fatta segna quando; riaperta perde la data', () => {
    const fatta = segnaCompleta(faccenda(), true, adesso)
    expect(fatta).toMatchObject({ completa: true, completata_il: adesso.toISOString() })
    expect(segnaCompleta(fatta, false, adesso)).toMatchObject({ completa: false, completata_il: null })
  })

  it('già fatta resta con la sua data', () => {
    const fatta = faccenda({ completa: true, completata_il: oggi(8) })
    expect(segnaCompleta(fatta, true, adesso)).toBe(fatta)
  })
})

describe('ricorrenti fatte', () => {
  it('non scadono a mezzanotte', () => {
    expect(scaduta(ricorrenteFatta(), adesso)).toBe(false)
    // Rimasta orfana (ricorrenza eliminata): torna una faccenda normale.
    expect(scaduta(faccenda({ completa: true, completata_il: ieri(10), ricorrenza_id: null }), adesso)).toBe(true)
  })

  it('stanno in fondo, da quella che torna prima', () => {
    const daFare = faccenda({ titolo: 'da fare' })
    const fattaOggi = faccenda({ titolo: 'fatta oggi', completa: true, completata_il: oggi(9) })
    const tardi = ricorrenteFatta({ prossima: '2026-09-25' }, 'tardi')
    const presto = ricorrenteFatta({ prossima: '2026-09-16' }, 'presto')

    const titoli = faccendeDiOggi([tardi, fattaOggi, presto, daFare], adesso).map((f) => f.titolo)
    expect(titoli).toEqual(['da fare', 'fatta oggi', 'presto', 'tardi'])
  })

  it('il conto di oggi non conta quelle fatte nei giorni scorsi', () => {
    const elenco = [
      faccenda(),
      faccenda({ completa: true, completata_il: oggi(9) }),
      ricorrenteFatta(),
      faccenda({ completa: true, completata_il: oggi(10), ricorrenza_id: 2, ricorrenza: regola() }),
    ]
    expect(contoDiOggi(elenco, adesso)).toEqual({ fatte: 2, totale: 3 })
  })

  it('dicono quando tornano', () => {
    expect(quandoTorna(ricorrenteFatta({ prossima: '2026-09-15' }), '2026-09-14')).toBe('torna domani')
    // Arretrata: torna alla prossima lettura, cioè oggi.
    expect(quandoTorna(ricorrenteFatta({ prossima: '2026-09-10' }), '2026-09-14')).toBe('torna oggi')
    expect(quandoTorna(ricorrenteFatta({ attiva: false }), '2026-09-14')).toBe('in pausa')
    expect(quandoTorna(faccenda({ completa: true, completata_il: oggi(9) }), '2026-09-14')).toBeNull()
    expect(quandoTorna(faccenda({ ricorrenza_id: 1, ricorrenza: regola() }), '2026-09-14')).toBeNull()
  })

  it('programmata solo con la regola "dal completamento"', () => {
    expect(programmata(ricorrenteFatta({ dal_completamento: true }))).toBe(true)
    expect(programmata(ricorrenteFatta())).toBe(false)
    expect(programmata(faccenda())).toBe(false)
  })

  it('rifatta: fatta di nuovo adesso', () => {
    expect(rifatta(ricorrenteFatta({ dal_completamento: true }), adesso)).toMatchObject({
      completa: true,
      completata_il: adesso.toISOString(),
    })
  })
})

describe('prossimoTurno', () => {
  it('di una a turno fatta è chi la farà la prossima volta', () => {
    expect(prossimoTurno(ricorrenteFatta({ di: 'turno', turno: 'ale' }))).toBe('ale')
  })

  it('non c\'è se non è a turno o non è fatta', () => {
    expect(prossimoTurno(ricorrenteFatta({ di: 'jack' }))).toBeNull()
    expect(prossimoTurno(faccenda({ ricorrenza_id: 1, di: 'jack', ricorrenza: regola({ di: 'turno', turno: 'jack' }) }))).toBeNull()
  })
})
