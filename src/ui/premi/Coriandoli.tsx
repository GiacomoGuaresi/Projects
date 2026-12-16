import { useEffect, useMemo, useRef } from 'react'
import { createPortal } from 'react-dom'

const COLORI = ['#f6c445', '#2f5a8a', '#a8333a', '#587654', '#e98a3c', '#7e9f7a', '#c86aa0']

/** Un numero tra 0 e 1 sempre uguale per lo stesso `i`: i coriandoli non cambiano a ogni disegno. */
const caso = (i: number, sale: number) => {
  const x = Math.sin(i * 12.9898 + sale * 78.233) * 43758.5453
  return x - Math.floor(x)
}

interface Props {
  /** Il cartello al centro: "Saldatore è tuo!". */
  emoji: string
  titolo: string
  sotto?: string
  /** Meno coriandoli, per un traguardo e non per un acquisto. */
  piccola?: boolean
  onFine: () => void
}

/**
 * La festa dei premi (doc/08-interfaccia.md, "Premi"): coriandoli che cadono su
 * tutta la pagina e un cartello, per qualche secondo. Non blocca i tocchi.
 */
export function Coriandoli({ emoji, titolo, sotto, piccola = false, onFine }: Props) {
  const fine = useRef(onFine)
  useEffect(() => {
    fine.current = onFine
  })
  useEffect(() => {
    const t = window.setTimeout(() => fine.current(), 3400)
    return () => window.clearTimeout(t)
  }, [])

  const pezzi = useMemo(
    () =>
      Array.from({ length: piccola ? 36 : 90 }, (_, i) => ({
        left: `${caso(i, 1) * 100}%`,
        colore: COLORI[i % COLORI.length],
        ritardo: `${caso(i, 2) * 700}ms`,
        durata: `${1900 + caso(i, 3) * 1300}ms`,
        dx: `${(caso(i, 4) - 0.5) * 30}vw`,
        giri: `${(caso(i, 5) - 0.5) * 1400}deg`,
        largo: 6 + caso(i, 6) * 6,
        tondo: i % 4 === 0,
      })),
    [piccola],
  )

  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      <div aria-hidden="true">
        {pezzi.map((p, i) => (
          <span
            key={i}
            className="animate-coriandolo absolute top-0 block"
            style={
              {
                left: p.left,
                width: p.largo,
                height: p.tondo ? p.largo : p.largo * 1.7,
                borderRadius: p.tondo ? '50%' : 2,
                background: p.colore,
                animationDelay: p.ritardo,
                animationDuration: p.durata,
                '--dx': p.dx,
                '--giri': p.giri,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
      <div className="absolute inset-0 grid place-items-center p-6">
        <div
          role="status"
          className="animate-compari flex max-w-xs flex-col items-center gap-1 rounded-2xl border-2 border-oro bg-white px-6 py-5 text-center shadow-xl"
        >
          <span className="animate-saltella text-5xl leading-none">{emoji}</span>
          <strong className="mt-2 text-lg break-words">{titolo}</strong>
          {sotto && <span className="text-testo-tenue">{sotto}</span>}
        </div>
      </div>
    </div>,
    document.body,
  )
}
