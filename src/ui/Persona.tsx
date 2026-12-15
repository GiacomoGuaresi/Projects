// Jack e Ale nell'interfaccia: nome, sigla e colori (src/index.css), per le
// caselle della valigia e la chip "di chi è" delle faccende.

import { altra, type Persona } from '../dominio/persone'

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

/** La chip col nome, piena nel colore della persona (chiara con `tenue`). */
export function BadgePersona({ persona, tenue = false }: { persona: Persona; tenue?: boolean }) {
  const { nome, vuota, presa } = infoPersone[persona]
  return (
    <span
      className={`inline-flex h-6 shrink-0 items-center justify-center rounded-full px-2.5 text-xs leading-none font-semibold ${
        tenue ? vuota : presa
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

/**
 * La chip di una faccenda: da fare, toccato passa all'altro ("questa volta
 * la faccio io"); fatta, è solo da vedere.
 */
export function PersonaDellaFaccenda({
  persona,
  fatta,
  onCambia,
}: {
  persona: Persona
  fatta: boolean
  onCambia: (persona: Persona) => void
}) {
  const { nome } = infoPersone[persona]
  if (fatta) {
    return (
      <span className="flex min-h-8 shrink-0 items-center px-0.5" title={`L'ha fatta ${nome}`}>
        <BadgePersona persona={persona} tenue />
        <span className="sr-only">{nome}</span>
      </span>
    )
  }
  const altro = infoPersone[altra(persona)].nome
  return (
    <button
      type="button"
      className="flex min-h-8 shrink-0 touch-manipulation items-center rounded-lg px-0.5 hover:bg-postit-scuro"
      title={`Tocca a ${nome}: toccala per darla a ${altro}`}
      aria-label={`Di ${nome}, passala a ${altro}`}
      onClick={() => onCambia(altra(persona))}
    >
      <BadgePersona persona={persona} />
    </button>
  )
}
