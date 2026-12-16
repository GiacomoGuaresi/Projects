/** Quante monete ci stanno, a barattolo pieno: 7 file da 5. */
const FILE = 7
const PER_FILA = 5
const PIENO = FILE * PER_FILA

/** Uno spostamento piccolo e sempre uguale per la moneta `i`: le pile non sono perfette. */
const storta = (i: number) => (((i * 37) % 7) - 3) * 0.55

/**
 * Il barattolo di monete di una persona (doc/08-interfaccia.md, "Premi"): si
 * riempie in proporzione al premio attuale. Ogni moneta nuova ci cade dentro.
 * Sta su un fondo colorato: il vetro è bianco trasparente.
 */
export function Salvadanaio({ percento, raggiunto = false, className = '' }: { percento: number; raggiunto?: boolean; className?: string }) {
  const monete = percento <= 0 ? 0 : Math.max(1, Math.round((percento / 100) * PIENO))
  return (
    <svg viewBox="0 0 80 96" className={className} aria-hidden="true">
      <defs>
        <clipPath id="vetro-barattolo">
          <rect x="11" y="23" width="58" height="66" rx="11" />
        </clipPath>
      </defs>
      {/* Il vetro. */}
      <rect x="10" y="22" width="60" height="68" rx="12" fill="rgb(255 255 255 / 0.22)" />
      <g clipPath="url(#vetro-barattolo)">
        {Array.from({ length: monete }, (_, i) => {
          const fila = Math.floor(i / PER_FILA)
          const posto = i % PER_FILA
          // Le file dispari sono sfalsate, come monete buttate dentro.
          const x = 18 + posto * 11 + (fila % 2 ? 5.5 : 0) + storta(i)
          const y = 84 - fila * 8.6
          return (
            <g key={i} className="animate-moneta-cade" style={{ animationDelay: `${Math.min(i, PIENO) * 28}ms` }}>
              <ellipse cx={x} cy={y + 1.6} rx="6.6" ry="3.4" fill="var(--color-oro-scuro)" />
              <ellipse cx={x} cy={y} rx="6.6" ry="3.4" fill="var(--color-oro)" />
              <ellipse cx={x - 1.5} cy={y - 0.8} rx="3" ry="1.1" fill="rgb(255 255 255 / 0.55)" />
            </g>
          )
        })}
      </g>
      <rect x="10" y="22" width="60" height="68" rx="12" fill="none" stroke="rgb(255 255 255 / 0.85)" strokeWidth="2" />
      {/* Il riflesso sul vetro. */}
      <path d="M17 34 v38" stroke="rgb(255 255 255 / 0.6)" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      {/* Il tappo, con la fessura. */}
      <rect x="16" y="9" width="48" height="13" rx="4" fill="rgb(255 255 255 / 0.9)" />
      <rect x="31" y="13.5" width="18" height="3.5" rx="1.75" fill="rgb(0 0 0 / 0.35)" />
      {raggiunto && (
        <g fill="var(--color-oro)">
          <path className="animate-scintilla" d="M70 8 l1.6 4.4 4.4 1.6 -4.4 1.6 -1.6 4.4 -1.6 -4.4 -4.4 -1.6 4.4 -1.6z" />
          <path className="animate-scintilla" style={{ animationDelay: '0.8s' }} d="M7 30 l1.2 3.3 3.3 1.2 -3.3 1.2 -1.2 3.3 -1.2 -3.3 -3.3 -1.2 3.3 -1.2z" />
        </g>
      )}
    </svg>
  )
}
