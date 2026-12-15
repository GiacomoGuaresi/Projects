// Noi due: Jack e Ale. Servono alla valigia (le caselle a testa) e alle
// faccende (di chi è, e i turni).

export const PERSONE = ['jack', 'ale'] as const
export type Persona = (typeof PERSONE)[number]

/** L'altra persona: a chi passa il turno. */
export function altra(persona: Persona): Persona {
  return persona === 'jack' ? 'ale' : 'jack'
}
