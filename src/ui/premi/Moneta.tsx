import type { CSSProperties, ReactNode } from 'react'

/** Una moneta d'oro; con `children` ha qualcosa scritto dentro ("+1 €"). */
export function Moneta({ className = 'size-4', style, children }: { className?: string; style?: CSSProperties; children?: ReactNode }) {
  return (
    <span
      className={`inline-grid shrink-0 place-items-center rounded-full border-2 border-oro-scuro bg-oro font-bold text-[#5c3d05] shadow-[inset_0_-2px_0_rgb(0_0_0/0.12),inset_0_2px_0_rgb(255_255_255/0.5)] ${className}`}
      style={style}
      aria-hidden={children ? undefined : true}
    >
      {children}
    </span>
  )
}
