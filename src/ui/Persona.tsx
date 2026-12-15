// Jack e Ale nell'interfaccia: nome, sigla e colori (src/index.css), per le
// caselle della valigia e il pallino "di chi è" delle faccende.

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

/** Il pallino con la sigla, pieno nel colore della persona. */
export function BadgePersona({ persona, tenue = false }: { persona: Persona; tenue?: boolean }) {
  const { sigla, vuota, presa } = infoPersone[persona]
  return (
    <span
      className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold ${tenue ? vuota : presa}`}
      aria-hidden="true"
    >
      {sigla}
    </span>
  )
}

/**
 * Il pallino di una faccenda: da fare, toccato passa all'altro ("questa volta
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
      <span className="grid size-8 shrink-0 place-items-center" title={`L'ha fatta ${nome}`}>
        <BadgePersona persona={persona} tenue />
        <span className="sr-only">{nome}</span>
      </span>
    )
  }
  const altro = infoPersone[altra(persona)].nome
  return (
    <button
      type="button"
      className="grid size-8 shrink-0 touch-manipulation place-items-center rounded-lg hover:bg-postit-scuro"
      title={`Tocca a ${nome}: toccala per darla a ${altro}`}
      aria-label={`Di ${nome}, passala a ${altro}`}
      onClick={() => onCambia(altra(persona))}
    >
      <BadgePersona persona={persona} />
    </button>
  )
}
