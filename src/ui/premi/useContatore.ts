import { useEffect, useRef, useState } from 'react'

const DURATA = 700

/**
 * Un numero che sale (o scende) fino a `valore` invece di cambiare di colpo: il
 * saldo dei premi. Con "riduci movimento" cambia subito.
 */
export function useContatore(valore: number): number {
  const [mostrato, setMostrato] = useState(0)
  const da = useRef(0)

  useEffect(() => {
    const partenza = da.current
    if (partenza === valore) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      da.current = valore
      setMostrato(valore)
      return
    }
    const inizio = performance.now()
    let giro = 0
    const passo = (ora: number) => {
      const t = Math.min(1, (ora - inizio) / DURATA)
      // Rallenta arrivando.
      const attuale = partenza + (valore - partenza) * (1 - (1 - t) ** 3)
      da.current = attuale
      setMostrato(t === 1 ? valore : attuale)
      if (t < 1) giro = requestAnimationFrame(passo)
    }
    giro = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(giro)
  }, [valore])

  // Mentre corre si vedono solo euro interi; i centesimi arrivano alla fine.
  return mostrato === valore ? valore : Math.round(mostrato)
}
