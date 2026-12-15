import { describe, expect, it } from 'vitest'
import {
  CATALOGO,
  caselle,
  categoriaExtra,
  conOpzione,
  conTipo,
  domandaVisibile,
  chiaviExtra,
  etichettaExtra,
  extraDaPrendere,
  extraDaRiga,
  giorniValidi,
  listaPerViaggio,
  numeroExtra,
  opzioniAttive,
  opzioniSuggerite,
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
    const viaggio: Viaggio = { giorni: 3, tipi: [], stagione: 'estate', opzioni: [] }
    expect(ids(viaggio)).toContain('spazzolino')
    expect(ids(viaggio)).not.toContain('sacco-lenzuolo')
    expect(categorie(viaggio)).not.toContain('spiaggia')
    expect(categorie(viaggio)).not.toContain('campeggio')
  })

  it('un tipo aggiunge le sue voci e le sue categorie', () => {
    const viaggio: Viaggio = { giorni: 3, tipi: ['mare'], stagione: 'estate', opzioni: [] }
    expect(ids(viaggio)).toContain('pareo')
    expect(ids(viaggio)).toContain('sandali')
    expect(ids(viaggio)).not.toContain('micropile')
    expect(categorie({ giorni: 3, tipi: ['rifugio'], stagione: 'estate', opzioni: [] })).toContain('rifugio')
  })

  it('basta uno dei tipi della voce', () => {
    expect(ids({ giorni: 3, tipi: ['rifugio'], stagione: 'estate', opzioni: [] })).toContain('giacca-vento')
    expect(ids({ giorni: 3, tipi: ['montagna'], stagione: 'estate', opzioni: [] })).toContain('giacca-vento')
    expect(categorie({ giorni: 3, tipi: ['montagna'], stagione: 'estate', opzioni: [] })).not.toContain('rifugio')
  })

  it('le risposte del wizard aggiungono le loro voci e categorie', () => {
    const senza: Viaggio = { giorni: 3, tipi: ['mare'], stagione: 'estate', opzioni: [] }
    expect(ids(senza)).not.toContain('costume')
    expect(categorie(senza)).not.toContain('spiaggia')
    expect(categorie(senza)).not.toContain('cucina')
    expect(ids(senza)).not.toContain('abiti-eleganti')
    expect(ids(senza)).not.toContain('passaporto')

    const con: Viaggio = { ...senza, opzioni: ['bagno', 'estero', 'aereo', 'cucina', 'elegante'] }
    expect(ids(con)).toContain('costume')
    expect(categorie(con)).toContain('spiaggia')
    expect(categorie(con)).toContain('cucina')
    expect(categorie(con)).toContain('estero')
    expect(ids(con)).toContain('liquidi')
    expect(ids(con)).toContain('abiti-eleganti')
    expect(ids(con)).not.toContain('documenti-auto')
  })

  it('bagno senza mare: piscina sì, snorkeling no', () => {
    const piscina: Viaggio = { giorni: 3, tipi: ['citta'], stagione: 'estate', opzioni: ['bagno'] }
    expect(ids(piscina)).toContain('telo')
    expect(ids(piscina)).not.toContain('snorkeling')
  })

  it('le escursioni non dipendono più dal tipo', () => {
    expect(categorie({ giorni: 3, tipi: ['montagna'], stagione: 'estate', opzioni: [] })).not.toContain('escursioni')
    expect(categorie({ giorni: 3, tipi: [], stagione: 'estate', opzioni: ['escursioni'] })).toContain('escursioni')
  })

  it('una risposta la cui domanda non si fa non conta (la neve al mare d\'estate)', () => {
    const mare: Viaggio = { giorni: 3, tipi: ['mare'], stagione: 'estate', opzioni: ['sci'] }
    expect(categorie(mare)).not.toContain('neve')
    expect(opzioniAttive(mare)).toEqual([])
    expect(categorie({ ...mare, tipi: ['montagna'] })).toContain('neve')
    expect(categorie({ ...mare, stagione: 'inverno' })).toContain('neve')
  })

  it('dice quali tipi e risposte hanno fatto comparire voci e categorie', () => {
    const lista = listaPerViaggio({ giorni: 3, tipi: ['mare', 'rifugio'], stagione: 'estate', opzioni: ['bagno', 'escursioni'] })
    const voci = lista.flatMap((c) => c.voci)
    expect(voci.find((v) => v.id === 'solare')?.tipi).toEqual(['mare', 'rifugio'])
    expect(voci.find((v) => v.id === 'scarponi')?.opzioni).toEqual(['escursioni'])
    expect(voci.find((v) => v.id === 'spazzolino')?.tipi).toEqual([])
    expect(voci.find((v) => v.id === 'spazzolino')?.opzioni).toEqual([])
    expect(lista.find((c) => c.id === 'spiaggia')?.opzioni).toEqual(['bagno'])
    expect(lista.find((c) => c.id === 'beauty')?.tipi).toEqual([])
  })

  it('la stagione aggiunge e toglie le sue voci', () => {
    const inverno: Viaggio = { giorni: 3, tipi: [], stagione: 'inverno', opzioni: [] }
    const estate: Viaggio = { giorni: 3, tipi: [], stagione: 'estate', opzioni: [] }
    expect(ids(inverno)).toContain('cappotto')
    expect(ids(inverno)).toContain('berretto')
    expect(ids(estate)).not.toContain('cappotto')
    expect(ids(estate)).toContain('antizanzare')
    expect(ids(inverno)).not.toContain('antizanzare')
  })

  it('tipo e stagione devono andare bene tutti e due', () => {
    expect(ids({ giorni: 3, tipi: ['montagna'], stagione: 'inverno', opzioni: [] })).toContain('ciaspole')
    expect(ids({ giorni: 3, tipi: ['montagna'], stagione: 'estate', opzioni: [] })).not.toContain('ciaspole')
    expect(ids({ giorni: 3, tipi: ['citta'], stagione: 'inverno', opzioni: [] })).not.toContain('ciaspole')
    expect(ids({ giorni: 3, tipi: ['mare'], stagione: 'estate', opzioni: [] })).toContain('abiti-leggeri')
    expect(ids({ giorni: 3, tipi: ['mare'], stagione: 'inverno', opzioni: [] })).not.toContain('abiti-leggeri')
  })

  it('porta il dettaglio delle voci raggruppate', () => {
    const portafogli = listaPerViaggio({ giorni: 3, tipi: [], stagione: 'estate', opzioni: [] })
      .flatMap((c) => c.voci)
      .find((v) => v.id === 'portafogli')
    expect(portafogli?.dettaglio).toContain('patente')
  })

  it('le quantità seguono i giorni, con un tetto', () => {
    const quantita = (giorni: number, id: string) =>
      listaPerViaggio({ giorni, tipi: [], stagione: 'estate', opzioni: [] })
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
    const voci = listaPerViaggio({ giorni: 3, tipi: [], stagione: 'estate', opzioni: [] }).flatMap((c) => c.voci)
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
      opzioni: [],
    })
    expect(viaggioDaRiga({ giorni: 500, tipi: [], stagione: 'inverno' })).toEqual({
      giorni: 30,
      tipi: [],
      stagione: 'inverno',
      opzioni: [],
    })
  })

  it('tiene il luogo solo intero e con coordinate valide', () => {
    const riga = { giorni: 3, tipi: [], stagione: 'estate' }
    expect(viaggioDaRiga({ ...riga, luogo: '  Cortina   d\'Ampezzo ', lat: 46.54, lon: 12.14 }).luogo).toEqual({
      nome: "Cortina d'Ampezzo",
      lat: 46.54,
      lon: 12.14,
    })
    expect(viaggioDaRiga({ ...riga, luogo: 'Cortina', lat: null, lon: 12.14 }).luogo).toBeUndefined()
    expect(viaggioDaRiga({ ...riga, luogo: '   ', lat: 46, lon: 12 }).luogo).toBeUndefined()
    expect(viaggioDaRiga({ ...riga, luogo: 'Marte', lat: 120, lon: 12 }).luogo).toBeUndefined()
    expect('luogo' in viaggioDaRiga(riga)).toBe(false)
  })

  it('tiene le risposte note, nell\'ordine, anche senza colonna', () => {
    expect(viaggioDaRiga({ giorni: 3, tipi: [], stagione: 'estate', opzioni: ['sci', 'boh', 'bagno', 'bagno'] }).opzioni).toEqual([
      'bagno',
      'sci',
    ])
    expect(viaggioDaRiga({ giorni: 3, tipi: [], stagione: 'estate', opzioni: null }).opzioni).toEqual([])
    expect(viaggioDaRiga({ giorni: 3, tipi: [], stagione: 'estate' }).opzioni).toEqual([])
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

describe('risposte del wizard', () => {
  const base: Viaggio = { giorni: 3, tipi: [], stagione: 'estate', opzioni: [] }

  it('accendere un tipo accende le risposte suggerite, spegnerlo non le spegne', () => {
    expect(conTipo(base, 'mare', true)).toMatchObject({ tipi: ['mare'], opzioni: ['bagno'] })
    expect(conTipo(base, 'campeggio', true).opzioni).toEqual(['cucina'])
    expect(conTipo(base, 'montagna', true).opzioni).toEqual(['escursioni'])
    expect(conTipo({ ...base, stagione: 'inverno' }, 'montagna', true).opzioni).toEqual(['escursioni', 'sci'])
    expect(conTipo(base, 'citta', true).opzioni).toEqual([])
    const alMare = conTipo(base, 'mare', true)
    expect(conTipo(alMare, 'mare', false)).toMatchObject({ tipi: [], opzioni: ['bagno'] })
  })

  it('conOpzione tiene l\'ordine e non ripete', () => {
    expect(conOpzione(['sci'], 'bagno', true)).toEqual(['bagno', 'sci'])
    expect(conOpzione(['bagno', 'sci'], 'bagno', true)).toEqual(['bagno', 'sci'])
    expect(conOpzione(['bagno', 'sci'], 'bagno', false)).toEqual(['sci'])
  })

  it('la domanda sulla neve si fa in montagna, in rifugio o d\'inverno', () => {
    expect(domandaVisibile('sci', base)).toBe(false)
    expect(domandaVisibile('sci', { ...base, tipi: ['rifugio'] })).toBe(true)
    expect(domandaVisibile('sci', { ...base, stagione: 'inverno' })).toBe(true)
    expect(domandaVisibile('bagno', base)).toBe(true)
  })

  it('suggerisce per ogni tipo', () => {
    expect(opzioniSuggerite('mare', 'estate')).toEqual(['bagno'])
    expect(opzioniSuggerite('rifugio', 'inverno')).toEqual(['escursioni'])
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
    expect(extraDaPrendere([])).toEqual({ id: 'extra', titolo: 'Per questo viaggio', tipi: [], opzioni: [], voci: [] })
    expect(extraDaPrendere([regalo]).voci).toEqual([
      { id: 'extra-3', etichetta: 'Regalo per la nonna', di: 'comune', tipi: [], opzioni: [] },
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
