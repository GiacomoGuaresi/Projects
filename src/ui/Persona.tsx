// Jack e Ale nell'interfaccia: nome, sigla e colori (src/index.css), per le
// caselle della valigia e la chip "di chi è" delle faccende.

import type { Persona } from '../dominio/persone'

export const infoPersone: Record<
  Persona,
  { nome: string; sigla: string; vuota: string; presa: string; pallino: string }
> = {
  jack: {
    nome: 'Jack',
    sigla: 'J',
    vuota: 'bg-jack-chiaro text-jack',
    presa: 'bg-jack text-white',
    pallino: 'bg-jack',
  },
  ale: {
    nome: 'Ale',
    sigla: 'A',
    vuota: 'bg-ale-chiaro text-ale',
    presa: 'bg-ale text-white',
    pallino: 'bg-ale',
  },
}

/** "a Jack", "ad Ale": per "tocca a …". */
export function aChi(persona: Persona): string {
  return `${persona === 'ale' ? 'ad' : 'a'} ${infoPersone[persona].nome}`
}

/**
 * La chip col nome, delicata come le caselle vuote della valigia: fondo chiaro
 * e nome nel colore della persona. `tenue` la sbiadisce (faccenda già fatta).
 */
export function BadgePersona({ persona, tenue = false }: { persona: Persona; tenue?: boolean }) {
  const { nome, vuota } = infoPersone[persona]
  return (
    <span
      className={`inline-flex h-5 shrink-0 items-center justify-center rounded-full px-2 text-[11px] leading-none ${vuota} ${
        tenue ? 'opacity-60' : ''
      }`}
      aria-hidden="true"
    >
      {nome}
    </span>
  )
}

/** Solo il pallino del colore, dove il nome è già scritto accanto. */
export function PallinoPersona({ persona }: { persona: Persona }) {
  return <span className={`size-3 shrink-0 rounded-full ${infoPersone[persona].pallino}`} aria-hidden="true" />
}
