import { useLayoutEffect, useRef } from 'react'

/**
 * Le righe di un elenco scivolano al nuovo posto quando cambia l'ordine,
 * invece di saltarci. Restituisce il `ref` da dare a ogni riga, per id.
 */
export function useScivola() {
  const nodi = useRef(new Map<number, HTMLElement>())
  const prima = useRef(new Map<number, number>())

  useLayoutEffect(() => {
    const fermo = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const ora = new Map<number, number>()
    nodi.current.forEach((nodo, id) => {
      const alto = nodo.offsetTop
      ora.set(id, alto)
      const era = prima.current.get(id)
      if (era !== undefined && era !== alto && !fermo) {
        nodo.animate([{ transform: `translateY(${era - alto}px)` }, { transform: 'none' }], {
          duration: 260,
          easing: 'ease-out',
        })
      }
    })
    prima.current = ora
  })

  return (id: number) => (nodo: HTMLElement | null) => {
    if (nodo) nodi.current.set(id, nodo)
    else nodi.current.delete(id)
  }
}
