// I premi (doc/08-interfaccia.md, "Premi"): ogni cosa fatta vale qualche euro,
// e gli euro si accumulano verso una fila di acquisti, una per persona.

import type { Persona } from './persone'
import type { Guadagno, Premio } from './tipi'

/** Quanto vale una cosa fatta, in euro, per tutti: gli stessi importi del trigger in supabase/sql/016. */
export const VALORI = { faccenda: 1, attivita: 3 } as const

/** Quanti degli ultimi guadagni si leggono per persona. */
export const ULTIMI_GUADAGNI = 20

/** A chi va il guadagno: la persona della faccenda, o chi usa il dispositivo. Come il trigger in supabase/sql/016. */
export function chiGuadagna(di: Persona | null, io: Persona | null): Persona | null {
  return di ?? io
}

/** I premi ancora da comprare di una persona, nell'ordine della fila: il primo è quello attuale. */
export function inFila(premi: readonly Premio[], persona: Persona): Premio[] {
  return premi
    .filter((p) => p.persona === persona && p.acquistato_il === null)
    .sort((a, b) => a.ordine - b.ordine || a.id - b.id)
}

/** I premi già presi di una persona, dal più recente. */
export function presi(premi: readonly Premio[], persona: Persona): Premio[] {
  return premi
    .filter((p) => p.persona === persona && p.acquistato_il !== null)
    .sort((a, b) => b.acquistato_il!.localeCompare(a.acquistato_il!) || b.id - a.id)
}

/** Ai centesimi, per non portarsi dietro gli errori dei decimali. */
const centesimi = (n: number) => Math.round(n * 100) / 100

export interface Avanzamento {
  /** Da 0 a 100, intero; 100 solo quando la cifra c'è davvero. */
  percento: number
  /** Quanto manca, mai sotto zero. */
  manca: number
  raggiunto: boolean
}

/** A che punto è un premio da `costo` con quel saldo, che può anche essere sotto zero. */
export function avanzamento(saldo: number, costo: number): Avanzamento {
  const manca = Math.max(0, centesimi(costo - saldo))
  return {
    percento: manca === 0 ? 100 : Math.min(99, Math.max(0, Math.floor((saldo / costo) * 100))),
    manca,
    raggiunto: manca === 0,
  }
}

/** Per ogni premio in fila, quanto manca per comprarlo dopo tutti quelli prima. */
export function mancaPerOgnuno(fila: readonly Premio[], saldo: number): number[] {
  let totale = 0
  return fila.map((p) => {
    totale += p.costo
    return avanzamento(saldo, totale).manca
  })
}

/**
 * Sposta un premio di un posto nella fila (-1 prima, 1 dopo). Restituisce solo
 * i premi che cambiano `ordine`; vuoto se è già in cima o in fondo.
 */
export function sposta(fila: readonly Premio[], id: number, verso: -1 | 1): Pick<Premio, 'id' | 'ordine'>[] {
  const da = fila.findIndex((p) => p.id === id)
  const a = da + verso
  if (da < 0 || a < 0 || a >= fila.length) return []
  const nuova = [...fila]
  ;[nuova[da], nuova[a]] = [nuova[a], nuova[da]]
  return nuova.map((p, i) => ({ id: p.id, ordine: i + 1, prima: p.ordine }))
    .filter((p) => p.ordine !== p.prima)
    .map(({ id, ordine }) => ({ id, ordine }))
}

/** "5 €", "12,50 €", "−3 €": i centesimi solo se ci sono. */
export function euro(importo: number): string {
  const n = centesimi(importo)
  const cifre = Math.abs(n).toLocaleString('it-IT', {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  })
  return `${n < 0 ? '−' : ''}${cifre} €`
}

/** L'importo scritto a mano ("12,50", "60 €"), o `null` se non è un numero da 0 in su. */
export function leggiEuro(testo: string): number | null {
  const pulito = testo.replace(/[€\s]/g, '').replace(',', '.')
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(pulito)) return null
  return Number(pulito)
}

/** Le emoji tra cui scegliere l'immagine di un premio; la prima è quella di chi non sceglie. */
export const EMOJI = [
  '🎁', '🔧', '💻', '🖥️', '📱', '🎧', '🎮', '📷', '⌚',
  '📚', '👟', '👕', '👜', '💍', '💄', '🚲', '🛴', '🚗',
  '✈️', '🏖️', '⛺', '🎸', '🎨', '🧵', '🪴', '🛋️', '🍽️',
  '🍕', '🍷', '☕', '💆', '🎟️', '🎿', '⚽', '🧸', '⭐',
] as const

/** Le parole che fanno indovinare l'emoji dal titolo; vince la prima che c'è. */
const INDIZI: readonly (readonly [RegExp, string])[] = [
  [/fotocamer|fotografic|obiettivo|reflex|gopro/, '📷'],
  [/saldator|trapano|avvitator|attrezz|utensil|pinza|cacciavit|sega\b/, '🔧'],
  [/\bpc\b|computer|portatile|laptop|macbook|notebook/, '💻'],
  [/monitor|schermo|\btv\b|televis/, '🖥️'],
  [/telefono|iphone|smartphone|cellulare/, '📱'],
  [/cuffi|auricolar|airpods|\bcassa\b|speaker/, '🎧'],
  [/gioco|videogioc|playstation|\bps5\b|switch|xbox|nintendo|steam/, '🎮'],
  [/orologio|watch/, '⌚'],
  [/libr|kindle|fumett/, '📚'],
  [/scarp|sneaker|stivali/, '👟'],
  [/magli|felpa|giacc|vestit|pantalon|camici|jeans|cappott/, '👕'],
  [/bors|zaino/, '👜'],
  [/anello|collana|orecchin|gioiell|braccial/, '💍'],
  [/trucc|profum|crema|skincare|rossetto/, '💄'],
  [/monopattino/, '🛴'],
  [/bici/, '🚲'],
  [/\bauto\b|macchina/, '🚗'],
  [/viaggi|\bvolo\b|vacanz|weekend/, '✈️'],
  [/\bmare\b|spiaggia/, '🏖️'],
  [/tenda|campeggio/, '⛺'],
  [/chitarr|pianoforte|ukulele|strument/, '🎸'],
  [/pennell|colori|\btela\b|disegn/, '🎨'],
  [/stoffa|cucit|\blana\b|uncinett/, '🧵'],
  [/piant|\bvaso\b|giardin/, '🪴'],
  [/divano|poltrona|mobile|lampada|sedia|scrivania/, '🛋️'],
  [/pizza/, '🍕'],
  [/ristorante|\bcena\b|sushi/, '🍽️'],
  [/\bvino\b|birra|whisky|\bgin\b/, '🍷'],
  [/caff|moka|espresso/, '☕'],
  [/massaggio|\bspa\b|terme/, '💆'],
  [/concerto|bigliett|cinema|teatro|museo/, '🎟️'],
  [/\bsci\b|snowboard/, '🎿'],
  [/pallone|calcio|palestra|racchett/, '⚽'],
  [/peluche|lego|giocattol/, '🧸'],
]

/** L'emoji proposta per un premio dal suo titolo ("Saldatore" → 🔧); 🎁 se non si indovina. */
export function emojiPer(titolo: string): string {
  const testo = titolo.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  return INDIZI.find(([indizio]) => indizio.test(testo))?.[1] ?? EMOJI[0]
}

/** L'immagine di un premio: quella scelta, o quella indovinata dal titolo. */
export function emojiDi(premio: Pick<Premio, 'titolo' | 'emoji'>): string {
  return premio.emoji || emojiPer(premio.titolo)
}

/** Quante faccende, oppure quante attività, servono per mettere insieme quella cifra. */
export function mancaInLavoro(manca: number): { faccende: number; attivita: number } {
  const quante = (valore: number) => Math.max(0, Math.ceil(centesimi(manca) / valore))
  return { faccende: quante(VALORI.faccenda), attivita: quante(VALORI.attivita) }
}

/**
 * Quanto ha messo da parte oggi una persona, extra compresi. `ultimi` sono i
 * suoi guadagni letti, al più `limite`: se sono tutti di oggi potrebbero
 * essercene altri non letti, e allora non si sa (`null`).
 */
export function guadagnatoOggi(ultimi: readonly Guadagno[], limite: number, adesso: Date): number | null {
  const oggi = adesso.toDateString()
  const diOggi = ultimi.filter((g) => new Date(g.creato_il).toDateString() === oggi)
  if (ultimi.length >= limite && diOggi.length === ultimi.length) return null
  return centesimi(diOggi.reduce((somma, g) => somma + g.importo, 0))
}
