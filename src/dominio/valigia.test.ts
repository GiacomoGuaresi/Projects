import { describe, expect, it } from 'vitest'
import {
  CATALOGO,
  caselle,
  categoriaExtra,
  chiaviExtra,
  etichettaExtra,
  extraDaPrendere,
  extraDaRiga,
  giorniValidi,
  listaPerViaggio,
  numeroExtra,
  spunteValide,
  VIAGGIO_PREDEFINITO,
  viaggioDaRiga,
  type Viaggio,
} from './valigia'

const ids = (viaggio: Viaggio) => listaPerViaggio(viaggio).flatMap((c) => c.voci.map((v) => v.id))
const categorie = (viaggio: Viaggio) => listaPerViaggio(viaggio).map((c) => c.id)

describe('CATALOGO', () => {
  it('ha id unici e adatti al cookie', () => {
    const tutti = CATALOGO.flatMap((c) => c.voci.map((v) => v.id))
    expect(new Set(tutti).size).toBe(tutti.length)
    for (const id of tutti) expect(id).toMatch(/^[a-z0-9-]+$/)
  })

  it('non usa il prefisso delle voci aggiunte', () => {
    for (const c of CATALOGO) for (const v of c.voci) expect(v.id.startsWith('extra-')).toBe(false)
  })
})

describe('listaPerViaggio', () => {
  it('senza tipi mostra solo le voci generiche', () => {
    const viaggio: Viaggio = { giorni: 3, tipi: [], stagione: 'estate' }
    expect(ids(viaggio)).toContain('spazzolino')
    expect(ids(viaggio)).not.toContain('sacco-lenzuolo')
    expect(categorie(viaggio)).not.toContain('spiaggia')
    expect(categorie(viaggio)).not.toContain('campeggio')
  })

  it('un tipo aggiunge le sue voci e le sue categorie', () => {
    const viaggio: Viaggio = { giorni: 3, tipi: ['mare'], stagione: 'estate' }
    expect(ids(viaggio)).toContain('costume')
    expect(categorie(viaggio)).toContain('spiaggia')
    expect(ids(viaggio)).not.toContain('scarponi')
  })

  it('basta uno dei tipi della voce', () => {
    expect(categorie({ giorni: 3, tipi: ['rifugio'], stagione: 'estate' })).toContain('escursioni')
    expect(categorie({ giorni: 3, tipi: ['montagna'], stagione: 'estate' })).toContain('escursioni')
    expect(categorie({ giorni: 3, tipi: ['montagna'], stagione: 'estate' })).not.toContain('rifugio')
  })

  it('dice quali tipi scelti hanno fatto comparire voci e categorie', () => {
    const lista = listaPerViaggio({ giorni: 3, tipi: ['mare', 'rifugio'], stagione: 'estate' })
    const voci = lista.flatMap((c) => c.voci)
    expect(voci.find((v) => v.id === 'solare')?.tipi).toEqual(['mare', 'rifugio'])
    expect(voci.find((v) => v.id === 'scarponi')?.tipi).toEqual(['rifugio'])
    expect(voci.find((v) => v.id === 'spazzolino')?.tipi).toEqual([])
    expect(lista.find((c) => c.id === 'spiaggia')?.tipi).toEqual(['mare'])
    expect(lista.find((c) => c.id === 'beauty')?.tipi).toEqual([])
  })

  it('la stagione aggiunge e toglie le sue voci', () => {
    const inverno: Viaggio = { giorni: 3, tipi: [], stagione: 'inverno' }
    const estate: Viaggio = { giorni: 3, tipi: [], stagione: 'estate' }
    expect(ids(inverno)).toContain('cappotto')
    expect(ids(inverno)).toContain('berretto')
    expect(ids(estate)).not.toContain('cappotto')
    expect(ids(estate)).toContain('antizanzare')
    expect(ids(inverno)).not.toContain('antizanzare')
  })

  it('tipo e stagione devono andare bene tutti e due', () => {
    expect(ids({ giorni: 3, tipi: ['montagna'], stagione: 'inverno' })).toContain('ciaspole')
    expect(ids({ giorni: 3, tipi: ['montagna'], stagione: 'estate' })).not.toContain('ciaspole')
    expect(ids({ giorni: 3, tipi: ['citta'], stagione: 'inverno' })).not.toContain('ciaspole')
    expect(ids({ giorni: 3, tipi: ['mare'], stagione: 'estate' })).toContain('abiti-leggeri')
    expect(ids({ giorni: 3, tipi: ['mare'], stagione: 'inverno' })).not.toContain('abiti-leggeri')
  })

  it('porta il dettaglio delle voci raggruppate', () => {
    const portafogli = listaPerViaggio({ giorni: 3, tipi: [], stagione: 'estate' })
      .flatMap((c) => c.voci)
      .find((v) => v.id === 'portafogli')
    expect(portafogli?.dettaglio).toContain('patente')
  })

  it('le quantità seguono i giorni, con un tetto', () => {
    const quantita = (giorni: number, id: string) =>
      listaPerViaggio({ giorni, tipi: [], stagione: 'estate' })
        .flatMap((c) => c.voci)
        .find((v) => v.id === id)?.quantita
    expect(quantita(3, 'calzini')).toBe(3)
    expect(quantita(20, 'calzini')).toBe(7)
    expect(quantita(3, 'pigiama')).toBe(1)
    expect(quantita(5, 'pigiama')).toBe(1)
    expect(quantita(14, 'pigiama')).toBe(1)
    expect(quantita(15, 'pigiama')).toBe(2)
    expect(quantita(5, 'calzini')).toBe(5)
    expect(quantita(5, 'intimo')).toBe(5)
    expect(quantita(5, 'pantaloni')).toBe(3)
    expect(quantita(5, 'magliette')).toBe(5)
    expect(quantita(3, 'spazzolino')).toBeUndefined()
  })
})

describe('caselle', () => {
  it('una a testa, una sola per chi ce l\'ha, una comune', () => {
    expect(caselle({ id: 'calzini', di: 'entrambi' })).toEqual([
      { persona: 'jack', chiave: 'calzini_j' },
      { persona: 'ale', chiave: 'calzini_a' },
    ])
    expect(caselle({ id: 'anello', di: 'ale' })).toEqual([{ persona: 'ale', chiave: 'anello_a' }])
    expect(caselle({ id: 'chiavi', di: 'comune' })).toEqual([{ persona: 'comune', chiave: 'chiavi' }])
  })

  it('la lista porta di chi è ogni voce', () => {
    const voci = listaPerViaggio({ giorni: 3, tipi: [], stagione: 'estate' }).flatMap((c) => c.voci)
    expect(voci.find((v) => v.id === 'calzini')?.di).toBe('entrambi')
    expect(voci.find((v) => v.id === 'rasoio')?.di).toBe('jack')
    expect(voci.find((v) => v.id === 'chiavi')?.di).toBe('comune')
  })
})

describe('giorniValidi', () => {
  it('resta tra 1 e 30, intero', () => {
    expect(giorniValidi(0)).toBe(1)
    expect(giorniValidi(99)).toBe(30)
    expect(giorniValidi(4.4)).toBe(4)
    expect(giorniValidi(Number.NaN)).toBe(VIAGGIO_PREDEFINITO.giorni)
  })
})

describe('viaggioDaRiga', () => {
  it('tiene i tipi noti, nell\'ordine dei tipi, e riporta i giorni tra 1 e 30', () => {
    expect(viaggioDaRiga({ giorni: 4, tipi: ['rifugio', 'boh', 'mare', 'mare'], stagione: 'estate' })).toEqual({
      giorni: 4,
      tipi: ['mare', 'rifugio'],
      stagione: 'estate',
    })
    expect(viaggioDaRiga({ giorni: 500, tipi: [], stagione: 'inverno' })).toEqual({
      giorni: 30,
      tipi: [],
      stagione: 'inverno',
    })
  })

  it('senza stagione scelta, o sconosciuta, usa quella di oggi', () => {
    const natale = new Date(2026, 11, 25)
    const ferragosto = new Date(2026, 7, 15)
    expect(viaggioDaRiga({ giorni: 3, tipi: [], stagione: null }, natale).stagione).toBe('inverno')
    expect(viaggioDaRiga({ giorni: 3, tipi: [] }, ferragosto).stagione).toBe('estate')
    expect(viaggioDaRiga({ giorni: 3, tipi: [], stagione: 'boh' }, ferragosto).stagione).toBe('estate')
    expect(viaggioDaRiga({ giorni: 3, tipi: [], stagione: 'autunno' }, ferragosto).stagione).toBe('autunno')
  })
})

describe('spunteValide', () => {
  it('scarta le chiavi non più nel catalogo', () => {
    expect(spunteValide(['calzini_j', 'calzini_a', 'tenda', 'tolta_j'])).toEqual(
      new Set(['calzini_j', 'calzini_a', 'tenda']),
    )
  })

  it('scarta le chiavi di chi non ha la voce, e quelle senza persona', () => {
    // Il rasoio è solo di Jack, le chiavi di casa sono comuni, i calzini di tutti e due.
    expect(spunteValide(['rasoio_j', 'rasoio_a', 'chiavi_j', 'calzini'])).toEqual(new Set(['rasoio_j']))
  })
})

describe('voci aggiunte', () => {
  const regalo = { id: 3, etichetta: 'Regalo per la nonna', di: 'comune' as const }
  const libro = { id: 12, etichetta: 'Libro', di: 'entrambi' as const }

  it('diventano una categoria con id extra-<n> e le caselle di chi sono', () => {
    const categoria = categoriaExtra([regalo, libro])
    expect(categoria.voci.map((v) => v.id)).toEqual(['extra-3', 'extra-12'])
    expect(chiaviExtra(regalo)).toEqual(['extra-3'])
    expect(chiaviExtra(libro)).toEqual(['extra-12_j', 'extra-12_a'])
    expect(chiaviExtra({ id: 5, etichetta: 'x', di: 'jack' })).toEqual(['extra-5_j'])
    expect(chiaviExtra({ id: 5, etichetta: 'x', di: 'ale' })).toEqual(['extra-5_a'])
    // Lo stesso check della tabella valigia_spunte.
    for (const k of [...chiaviExtra(regalo), ...chiaviExtra(libro)]) expect(k).toMatch(/^[a-z0-9-]+(_[ja])?$/)
  })

  it('la card c\'è anche da vuota', () => {
    expect(extraDaPrendere([])).toEqual({ id: 'extra', titolo: 'Per questo viaggio', tipi: [], voci: [] })
    expect(extraDaPrendere([regalo]).voci).toEqual([
      { id: 'extra-3', etichetta: 'Regalo per la nonna', di: 'comune', tipi: [] },
    ])
  })

  it('le loro spunte restano solo se la voce c\'è', () => {
    const chiavi = ['extra-12_j', 'extra-3', 'extra-99_j', 'calzini_j']
    expect(spunteValide(chiavi, [...CATALOGO, categoriaExtra([regalo, libro])])).toEqual(
      new Set(['extra-12_j', 'extra-3', 'calzini_j']),
    )
    expect(spunteValide(chiavi)).toEqual(new Set(['calzini_j']))
  })

  it('l\'etichetta si ripulisce e si taglia a 80 caratteri', () => {
    expect(etichettaExtra('  Regalo   per  la nonna ')).toBe('Regalo per la nonna')
    expect(etichettaExtra('   ')).toBeNull()
    expect(etichettaExtra('a'.repeat(100))).toHaveLength(80)
  })

  it('dal database: di sconosciuto vale tutti e due, etichetta vuota si scarta', () => {
    expect(extraDaRiga({ id: 1, etichetta: 'Ombrello', di: 'boh' })).toEqual({ id: 1, etichetta: 'Ombrello', di: 'entrambi' })
    expect(extraDaRiga({ id: 2, etichetta: 'Tenda', di: 'comune' })?.di).toBe('comune')
    expect(extraDaRiga({ id: 3, etichetta: ' ', di: 'jack' })).toBeNull()
  })

  it('dall\'id della lista si risale al numero', () => {
    expect(numeroExtra('extra-12')).toBe(12)
    expect(numeroExtra('calzini')).toBeNull()
  })
})
