import { EMOJI } from '../../dominio/premi'

/** La griglia delle emoji per l'immagine di un premio. */
export function SceltaEmoji({ scelta, onScegli }: { scelta: string; onScegli: (emoji: string) => void }) {
  return (
    <div role="radiogroup" aria-label="Immagine del premio" className="grid grid-cols-9 gap-0.5">
      {EMOJI.map((e) => (
        <button
          key={e}
          type="button"
          role="radio"
          aria-checked={e === scelta}
          aria-label={e}
          className={`grid aspect-square place-items-center rounded-lg text-xl leading-none hover:bg-fondo ${
            e === scelta ? 'bg-oro-chiaro ring-2 ring-oro' : ''
          }`}
          onClick={() => onScegli(e)}
        >
          {e}
        </button>
      ))}
    </div>
  )
}
