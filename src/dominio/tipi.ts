// Le forme dei dati (doc/04-modello-dati.md), come arrivano dallo schema `projects`.

import type { Persona } from './persone'

export const STATI = ['da_fare', 'in_corso', 'bloccato', 'completo'] as const

export type Stato = (typeof STATI)[number]

/** Una riga della vista `attivita_elenco`: la tabella più `ha_diario`. */
export interface Attivita {
  id: number
  titolo: string
  /** Etichetta libera; mai stringa vuota (il trigger la porta a NULL). */
  progetto: string | null
  stato: Stato
  /** Da 0 a 100; 100 quando l'attività è completa. */
  avanzamento: number
  creata_il: string
  modificata_il: string
  completata_il: string | null
  /** Nel cestino da questo momento; `null` se non è stata eliminata. */
  eliminata_il: string | null
  ha_diario: boolean
  /** Chi l'ha completata: riceve il guadagno (supabase/sql/016). */
  fatta_da?: Persona | null
}

/** I campi che l'interfaccia cambia; il resto lo gestisce il database. */
export type Modifica = Partial<
  Pick<Attivita, 'titolo' | 'progetto' | 'stato' | 'avanzamento' | 'fatta_da'>
>

export type NuovaAttivita = Pick<Attivita, 'titolo' | 'progetto' | 'stato' | 'fatta_da'>

/**
 * Un'attività veloce e ripetitiva (tabella `faccende`): solo il titolo e se è
 * fatta. Le completate spariscono a fine giornata.
 */
export interface Faccenda {
  id: number
  titolo: string
  completa: boolean
  creata_il: string
  completata_il: string | null
  /** La ricorrenza che l'ha creata, se c'è. */
  ricorrenza_id: number | null
  /** Chi la fa; `null` = chiunque. */
  di: Persona | null
  /** La sua regola, letta insieme alla faccenda: dice il tipo e quando torna. */
  ricorrenza?: RegolaDiFaccenda | null
}

export const UNITA = ['giorno', 'settimana', 'mese', 'anno'] as const

export type Unita = (typeof UNITA)[number]

/** Le date di calendario, senza ora: `YYYY-MM-DD`. */
export type Giorno = string

/**
 * Una regola che crea da sola una faccenda (tabella `ricorrenze`): ogni `ogni`
 * giorni, settimane, mesi o anni a partire da `inizio`.
 */
export interface Ricorrenza {
  id: number
  titolo: string
  unita: Unita
  /** Ogni quante unità: 1 = ogni settimana, 2 = ogni due settimane… */
  ogni: number
  /** 1 = lunedì … 7 = domenica. Solo per le settimanali, e lì mai vuoto. */
  giorni: number[] | null
  inizio: Giorno
  /** Il giorno in cui creerà la prossima faccenda. */
  prossima: Giorno
  /** L'ultimo giorno in cui ha creato una faccenda. */
  ultima: Giorno | null
  /** In pausa non crea niente. */
  attiva: boolean
  /**
   * Programmata: torna `ogni` giorni dopo l'ultima volta che la si fa (sempre
   * `unita = 'giorno'`). Altrimenti periodica: segue il calendario.
   */
  dal_completamento: boolean
  /** Di chi sono le sue faccende: una persona, a turno, o di tutti (`null`). */
  di: DiChi
  /** A turno: chi farà la prossima. Passa all'altro quando la si fa (supabase/sql/013). */
  turno: Persona | null
  creata_il: string
}

/** Di chi è una ricorrenza. */
export type DiChi = Persona | 'turno' | null

/** Della ricorrenza, quello che serve alla riga della faccenda. */
export type RegolaDiFaccenda = Pick<
  Ricorrenza,
  'dal_completamento' | 'prossima' | 'attiva' | 'unita' | 'ogni' | 'giorni' | 'inizio' | 'di' | 'turno'
>

/** Quello che decide le date. */
export type Regola = Pick<Ricorrenza, 'unita' | 'ogni' | 'giorni' | 'inizio'>

/** Quello che si sceglie nel modale; `prossima` e `ultima` le calcola l'app. */
export type DatiRicorrenza = Pick<
  Ricorrenza,
  'titolo' | 'unita' | 'ogni' | 'giorni' | 'inizio' | 'attiva' | 'dal_completamento' | 'di' | 'turno'
>

export interface VoceDiario {
  id: number
  attivita_id: number
  /** Markdown. */
  testo: string
  creata_il: string
  modificata_il: string
}

/** Un acquisto in fila, o già fatto (tabella `premi`). */
export interface Premio {
  id: number
  persona: Persona
  titolo: string
  /** Il prezzo stimato, in euro. */
  costo: number
  /** L'immagine scelta; `null` se la si indovina dal titolo. */
  emoji: string | null
  /** Il posto nella fila, dal più piccolo. */
  ordine: number
  /** Il prezzo vero; `null` finché non è comprato. */
  pagato: number | null
  acquistato_il: string | null
  creato_il: string
}

/** Guadagnato meno speso (vista `saldi`); può andare sotto zero. */
export interface Saldo {
  persona: Persona
  saldo: number
}

/** Una cosa fatta, con quanto è valsa in quel momento (tabella `guadagni`). */
export interface Guadagno {
  id: number
  persona: Persona
  /** `extra` è credito dato o tolto a mano, e solo lui può essere negativo. */
  tipo: 'faccenda' | 'attivita' | 'extra'
  /** Per un extra, il motivo. */
  titolo: string
  importo: number
  creato_il: string
}

export interface DatiPremi {
  premi: Premio[]
  saldi: Record<Persona, number>
  /** Solo gli ultimi di ognuno, dal più recente. */
  guadagni: Guadagno[]
}
