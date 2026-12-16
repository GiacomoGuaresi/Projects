import { useState } from 'react'
import type { Rilievo } from '../dominio/ordinamento'
import { PERSONE, type Persona } from '../dominio/persone'

// Le preferenze dell'interfaccia (doc/08-interfaccia.md, "Dashboard"), salvate in
// un cookie per ciascuna: restano tra una visita e l'altra sullo stesso dispositivo.

/** Un anno: una preferenza scelta resta finché non la si cambia. */
const DURATA = 60 * 60 * 24 * 365

/** Il valore del cookie `nome` nel testo di `document.cookie`, o null se non c'è. */
export function leggiCookie(testo: string, nome: string): string | null {
  for (const pezzo of testo.split(';')) {
    const uguale = pezzo.indexOf('=')
    if (uguale < 0) continue
    if (pezzo.slice(0, uguale).trim() === nome) return decodeURIComponent(pezzo.slice(uguale + 1).trim())
  }
  return null
}

/**
 * Un interruttore on/off salvato nel cookie `nome`. Il percorso è quello
 * dell'app (`/Projects/`), così non si mescola con i cookie di Grocery.
 */
export function useInterruttore(nome: string, predefinito: boolean): [boolean, (acceso: boolean) => void] {
  const [acceso, setAcceso] = useState(() => {
    const salvato = leggiCookie(document.cookie, nome)
    return salvato === null ? predefinito : salvato === '1'
  })

  const cambia = (nuovo: boolean) => {
    setAcceso(nuovo)
    document.cookie = `${nome}=${nuovo ? '1' : '0'}; path=${import.meta.env.BASE_URL}; max-age=${DURATA}; SameSite=Lax`
  }

  return [acceso, cambia]
}

const COOKIE_CHI_SONO = 'projects_chi_sono'

/** Chi usa questo dispositivo, dal cookie; `null` se non l'ha ancora detto (o è un valore rovinato). */
export function leggiChiSono(testo: string): Persona | null {
  const salvato = leggiCookie(testo, COOKIE_CHI_SONO)
  return PERSONE.find((p) => p === salvato) ?? null
}

/** Chi usa questo dispositivo: suoi i guadagni di quello che si completa da qui (doc/08, "Premi"). */
export function useChiSono(): [Persona | null, (persona: Persona) => void] {
  const [io, setIo] = useState(() => leggiChiSono(document.cookie))

  const cambia = (persona: Persona) => {
    setIo(persona)
    document.cookie = `${COOKIE_CHI_SONO}=${persona}; path=${import.meta.env.BASE_URL}; max-age=${DURATA}; SameSite=Lax`
  }

  return [io, cambia]
}

const COOKIE_RILIEVI = 'projects_rilievi'

/** I rilievi salvati nel cookie (JSON `{chiave: rilievo}`, senza i normali); un valore rovinato vale vuoto. */
export function leggiRilievi(testo: string): Record<string, Rilievo> {
  const salvato = leggiCookie(testo, COOKIE_RILIEVI)
  if (salvato === null) return {}
  try {
    const dati: unknown = JSON.parse(salvato)
    if (typeof dati !== 'object' || dati === null || Array.isArray(dati)) return {}
    return Object.fromEntries(
      Object.entries(dati).filter(([, r]) => r === 'preferito' || r === 'accantonato'),
    ) as Record<string, Rilievo>
  } catch {
    return {}
  }
}

/** Preferiti e accantonati della Dashboard, per chiave del progetto, salvati nel cookie `projects_rilievi`. */
export function useRilievi(): [Record<string, Rilievo>, (chiave: string, rilievo: Rilievo) => void] {
  const [rilievi, setRilievi] = useState(() => leggiRilievi(document.cookie))

  const cambia = (chiave: string, rilievo: Rilievo) => {
    const { [chiave]: _, ...altri } = leggiRilievi(document.cookie)
    const nuovi = rilievo === 'normale' ? altri : { ...altri, [chiave]: rilievo }
    setRilievi(nuovi)
    document.cookie = `${COOKIE_RILIEVI}=${encodeURIComponent(JSON.stringify(nuovi))}; path=${import.meta.env.BASE_URL}; max-age=${DURATA}; SameSite=Lax`
  }

  return [rilievi, cambia]
}

const COOKIE_CHIUSI = 'projects_chiusi'
const COOKIE_FISSATI = 'projects_fissati'

/** Un insieme di chiavi salvato nel cookie `nome` (JSON array di stringhe); un valore rovinato vale vuoto. */
function leggiChiavi(testo: string, nome: string): Set<string> {
  const salvato = leggiCookie(testo, nome)
  if (salvato === null) return new Set()
  try {
    const dati: unknown = JSON.parse(salvato)
    if (!Array.isArray(dati)) return new Set()
    return new Set(dati.filter((c): c is string => typeof c === 'string'))
  } catch {
    return new Set()
  }
}

/** Un insieme di chiavi di progetto nel cookie `nome`, con la funzione che ne mette o toglie una. */
function useChiavi(nome: string): [Set<string>, (chiave: string) => void] {
  const [chiavi, setChiavi] = useState(() => leggiChiavi(document.cookie, nome))

  const alterna = (chiave: string) => {
    const nuove = leggiChiavi(document.cookie, nome)
    if (nuove.has(chiave)) nuove.delete(chiave)
    else nuove.add(chiave)
    setChiavi(nuove)
    document.cookie = `${nome}=${encodeURIComponent(JSON.stringify([...nuove]))}; path=${import.meta.env.BASE_URL}; max-age=${DURATA}; SameSite=Lax`
  }

  return [chiavi, alterna]
}

/** Le chiavi delle card chiuse salvate nel cookie. */
export const leggiChiusi = (testo: string) => leggiChiavi(testo, COOKIE_CHIUSI)
/** Le card della Dashboard chiuse, per chiave del progetto, salvate nel cookie `projects_chiusi`. */
export const useChiusi = () => useChiavi(COOKIE_CHIUSI)

/** Le chiavi dei progetti fissati salvate nel cookie. */
export const leggiFissati = (testo: string) => leggiChiavi(testo, COOKIE_FISSATI)
/**
 * I progetti fissati, per chiave, salvati nel cookie `projects_fissati`: la
 * loro card resta anche con tutte le attività completate. Indipendente dal
 * rilievo (si può essere fissati e preferiti, o fissati e accantonati).
 */
export const useFissati = () => useChiavi(COOKIE_FISSATI)
