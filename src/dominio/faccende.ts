// Le faccende (doc/08-interfaccia.md, "Faccende"): attività veloci che, una
// volta fatte, restano barrate fino a fine giornata e poi spariscono. Quelle
// ricorrenti invece restano nei completi finché non tornano da fare.

import type { Persona } from './persone'
import { formattaGiorno } from './ricorrenze'
import type { Faccenda, Giorno } from './tipi'

/** La mezzanotte di oggi, nel fuso del dispositivo: le completate prima sono da eliminare. */
export function inizioGiornata(adesso = new Date()): Date {
  const inizio = new Date(adesso)
  inizio.setHours(0, 0, 0, 0)
  return inizio
}

/** Viene da una ricorrenza (che esiste ancora). */
export function ricorrente(faccenda: Faccenda): boolean {
  return faccenda.ricorrenza_id !== null
}

/** Una ricorrente programmata: torna N giorni dopo l'ultima volta. */
export function programmata(faccenda: Faccenda): boolean {
  return ricorrente(faccenda) && faccenda.ricorrenza?.dal_completamento === true
}

/** Segnata fatta prima della mezzanotte di oggi. */
function fattaPrimaDiOggi(faccenda: Faccenda, adesso: Date): boolean {
  return (
    faccenda.completa &&
    faccenda.completata_il !== null &&
    new Date(faccenda.completata_il) < inizioGiornata(adesso)
  )
}

/**
 * Completata prima di oggi e non ricorrente: l'app la elimina, e intanto non la
 * mostra. Le ricorrenti restano finché la ricorrenza non crea la prossima.
 */
export function scaduta(faccenda: Faccenda, adesso = new Date()): boolean {
  return !ricorrente(faccenda) && fattaPrimaDiOggi(faccenda, adesso)
}

/** Una ricorrente fatta, in attesa di tornare. */
function inAttesa(faccenda: Faccenda): boolean {
  return faccenda.completa && ricorrente(faccenda)
}

/**
 * Le faccende da mostrare: prima quelle da fare, dalla più vecchia; poi le
 * fatte oggi, dalla più recente; in fondo le ricorrenti fatte, da quella che
 * torna prima. Le scadute non ci sono.
 */
export function faccendeDiOggi(faccende: readonly Faccenda[], adesso = new Date()): Faccenda[] {
  const gruppo = (f: Faccenda) => (!f.completa ? 0 : inAttesa(f) ? 2 : 1)
  return faccende
    .filter((f) => !scaduta(f, adesso))
    .sort((a, b) => {
      const ga = gruppo(a)
      const gb = gruppo(b)
      if (ga !== gb) return ga - gb
      if (ga === 0) return a.creata_il.localeCompare(b.creata_il) || a.id - b.id
      if (ga === 2) {
        const pa = a.ricorrenza?.prossima ?? ''
        const pb = b.ricorrenza?.prossima ?? ''
        if (pa !== pb) return pa.localeCompare(pb)
      }
      return (b.completata_il ?? '').localeCompare(a.completata_il ?? '') || b.id - a.id
    })
}

/**
 * Il conto dell'intestazione: le fatte oggi sul totale di oggi (da fare più
 * fatte oggi). Le ricorrenti fatte nei giorni scorsi non contano.
 */
export function contoDiOggi(faccende: readonly Faccenda[], adesso = new Date()): { fatte: number; totale: number } {
  const diOggi = faccende.filter((f) => !fattaPrimaDiOggi(f, adesso))
  return { fatte: diOggi.filter((f) => f.completa).length, totale: diOggi.length }
}

/** La regola del database (supabase/sql/002_faccende.sql), per mostrare subito il risultato. */
export function segnaCompleta(faccenda: Faccenda, completa: boolean, adesso = new Date()): Faccenda {
  if (completa === faccenda.completa) return faccenda
  return { ...faccenda, completa, completata_il: completa ? adesso.toISOString() : null }
}

/** Una programmata rifatta (supabase/sql/012): fatta di nuovo adesso. */
export function rifatta(faccenda: Faccenda, adesso = new Date()): Faccenda {
  return { ...faccenda, completa: true, completata_il: adesso.toISOString() }
}

/**
 * Quando torna da fare una ricorrente fatta: "torna oggi", "torna domani",
 * "torna ven 12 dic"; "in pausa" se la ricorrenza è ferma. `null` se non c'è da
 * dirlo (non ricorrente, da fare o regola non letta).
 */
export function quandoTorna(faccenda: Faccenda, oggi: Giorno): string | null {
  const r = faccenda.ricorrenza
  if (!faccenda.completa || !ricorrente(faccenda) || !r) return null
  if (!r.attiva) return 'in pausa'
  // Arretrata: torna alla prossima lettura.
  return `torna ${formattaGiorno(r.prossima < oggi ? oggi : r.prossima, oggi)}`
}

/**
 * Di una ricorrente a turno già fatta: a chi toccherà la prossima (il turno è
 * già passato, supabase/sql/013). `null` se non è a turno o non è fatta.
 */
export function prossimoTurno(faccenda: Faccenda): Persona | null {
  const r = faccenda.ricorrenza
  if (!faccenda.completa || !ricorrente(faccenda) || r?.di !== 'turno') return null
  return r.turno
}

/** Chi la fa, cambiato: per le "questa volta la faccio io". */
export function assegnata(faccenda: Faccenda, di: Persona | null): Faccenda {
  return { ...faccenda, di }
}
