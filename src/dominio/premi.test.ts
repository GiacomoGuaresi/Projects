import { describe, expect, it } from 'vitest'
import {
  avanzamento,
  chiGuadagna,
  emojiDi,
  emojiPer,
  euro,
  guadagnatoOggi,
  inFila,
  leggiEuro,
  mancaInLavoro,
  mancaPerOgnuno,
  presi,
  sposta,
} from './premi'
import type { Premio } from './tipi'

const premio = (campi: Partial<Premio>): Premio => ({
  id: 1,
  persona: 'jack',
  titolo: 'Saldatore',
  costo: 60,
  emoji: null,
  ordine: 1,
  pagato: null,
  acquistato_il: null,
  creato_il: '2026-12-16T10:00:00Z',
  ...campi,
})

describe('chiGuadagna', () => {
  it('la persona della faccenda vince su chi usa il dispositivo', () => {
    expect(chiGuadagna('ale', 'jack')).toBe('ale')
    expect(chiGuadagna(null, 'jack')).toBe('jack')
    expect(chiGuadagna(null, null)).toBeNull()
  })
})

describe('la fila', () => {
  const premi = [
    premio({ id: 1, ordine: 2 }),
    premio({ id: 2, ordine: 1 }),
    premio({ id: 3, persona: 'ale' }),
    premio({ id: 4, pagato: 10, acquistato_il: '2026-12-01T10:00:00Z' }),
    premio({ id: 5, pagato: 10, acquistato_il: '2026-12-10T10:00:00Z' }),
  ]

  it('separa le persone e i già presi', () => {
    expect(inFila(premi, 'jack').map((p) => p.id)).toEqual([2, 1])
    expect(inFila(premi, 'ale').map((p) => p.id)).toEqual([3])
    expect(presi(premi, 'jack').map((p) => p.id)).toEqual([5, 4])
  })

  it('dice quanto manca contando anche i premi prima', () => {
    const fila = [premio({ id: 1, costo: 60 }), premio({ id: 2, costo: 300 })]
    expect(mancaPerOgnuno(fila, 23)).toEqual([37, 337])
    expect(mancaPerOgnuno(fila, 70)).toEqual([0, 290])
  })

  it('sposta di un posto, e non oltre i bordi', () => {
    const fila = [premio({ id: 1, ordine: 1 }), premio({ id: 2, ordine: 2 }), premio({ id: 3, ordine: 3 })]
    expect(sposta(fila, 2, -1)).toEqual([
      { id: 2, ordine: 1 },
      { id: 1, ordine: 2 },
    ])
    expect(sposta(fila, 1, -1)).toEqual([])
    expect(sposta(fila, 3, 1)).toEqual([])
  })
})

describe('avanzamento', () => {
  it('percento, quanto manca e raggiunto', () => {
    expect(avanzamento(23, 60)).toEqual({ percento: 38, manca: 37, raggiunto: false })
    expect(avanzamento(60, 60)).toEqual({ percento: 100, manca: 0, raggiunto: true })
    expect(avanzamento(80, 60)).toEqual({ percento: 100, manca: 0, raggiunto: true })
  })

  it('mai 100% se manca qualcosa, mai sotto lo 0%', () => {
    expect(avanzamento(59.99, 60)).toEqual({ percento: 99, manca: 0.01, raggiunto: false })
    expect(avanzamento(-10, 60)).toEqual({ percento: 0, manca: 70, raggiunto: false })
  })
})

describe('euro', () => {
  it('scrive i centesimi solo se servono', () => {
    expect(euro(5)).toBe('5 €')
    expect(euro(12.5)).toBe('12,50 €')
    expect(euro(-3)).toBe('−3 €')
  })

  it('legge quello che si scrive a mano', () => {
    expect(leggiEuro('60')).toBe(60)
    expect(leggiEuro(' 12,50 €')).toBe(12.5)
    expect(leggiEuro('0')).toBe(0)
    expect(leggiEuro('')).toBeNull()
    expect(leggiEuro('-5')).toBeNull()
    expect(leggiEuro('abc')).toBeNull()
  })
})

describe('emoji', () => {
  it('la indovina dal titolo, senza badare a maiuscole e accenti', () => {
    expect(emojiPer('Saldatore')).toBe('🔧')
    expect(emojiPer('PC nuovo')).toBe('💻')
    expect(emojiPer('Macchina fotografica')).toBe('📷')
    expect(emojiPer('Caffè buono')).toBe('☕')
    expect(emojiPer('Qualcosa')).toBe('🎁')
  })

  it('quella scelta vince su quella indovinata', () => {
    expect(emojiDi({ titolo: 'Saldatore', emoji: '⭐' })).toBe('⭐')
    expect(emojiDi({ titolo: 'Saldatore', emoji: null })).toBe('🔧')
  })
})

describe('mancaInLavoro', () => {
  it('quante faccende o quante attività servono, arrotondando in su', () => {
    expect(mancaInLavoro(37)).toEqual({ faccende: 37, attivita: 13 })
    expect(mancaInLavoro(0.5)).toEqual({ faccende: 1, attivita: 1 })
    expect(mancaInLavoro(0)).toEqual({ faccende: 0, attivita: 0 })
  })
})

describe('guadagnatoOggi', () => {
  const adesso = new Date(2026, 11, 16, 18)
  const g = (importo: number, giorno: number) =>
    ({ id: 1, persona: 'jack', tipo: 'extra', titolo: 'x', importo, creato_il: new Date(2026, 11, giorno, 9).toISOString() }) as const

  it('somma solo quelli di oggi, extra negativi compresi', () => {
    expect(guadagnatoOggi([g(3, 16), g(-1, 16), g(5, 15)], 20, adesso)).toBe(2)
    expect(guadagnatoOggi([], 20, adesso)).toBe(0)
  })

  it('non si sa, se quelli letti sono tutti di oggi e potrebbero essercene altri', () => {
    expect(guadagnatoOggi([g(1, 16), g(1, 16)], 2, adesso)).toBeNull()
    expect(guadagnatoOggi([g(1, 16), g(1, 15)], 2, adesso)).toBe(1)
  })
})
