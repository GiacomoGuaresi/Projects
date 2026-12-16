import { PERSONE, type Persona } from '../dominio/persone'
import { Modale } from './Modale'
import { infoPersone } from './Persona'

interface Props {
  io: Persona | null
  onScegli: (persona: Persona) => void
  onChiudi: () => void
}

/**
 * "Chi usa questo dispositivo?" (doc/08-interfaccia.md, "Premi"): l'account è
 * condiviso, quindi lo si dice una volta e resta in un cookie. Serve a sapere di
 * chi sono i guadagni delle attività e delle faccende di tutti.
 */
export function ChiSono({ io, onScegli, onChiudi }: Props) {
  return (
    <Modale titolo="Chi usa questo dispositivo?" onChiudi={onChiudi}>
      <p className="text-testo-tenue">
        Ogni cosa che completi da qui ti avvicina al tuo prossimo premio. Le faccende assegnate a qualcuno valgono
        comunque per quella persona. Si cambia dal menu.
      </p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {PERSONE.map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={io === p}
            className={`min-h-16 rounded-[11px] text-lg font-semibold ${io === p ? infoPersone[p].presa : infoPersone[p].vuota} hover:brightness-95`}
            onClick={() => onScegli(p)}
          >
            {infoPersone[p].nome}
          </button>
        ))}
      </div>
    </Modale>
  )
}
