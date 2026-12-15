import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { Users } from 'lucide-react'
import { PERSONE, type Persona } from '../dominio/persone'
import { infoPersone, PallinoPersona } from './Persona'
import { usePressioneLunga } from './pressioneLunga'

const MARGINE_PX = 8

/** Le voci del menu: una persona, o di tutti. */
type Voce = Persona | 'tutti'

interface Opzioni {
  di: Persona | null
  /** Senza "Tutti": le faccende a turno sono sempre di qualcuno. */
  soloPersone: boolean
  disattiva: boolean
  onScegli: (di: Persona | null) => void
}

/**
 * Il menu "Di chi è?" di una faccenda, che si apre tenendo premuto il suo
 * titolo (come la stellina della Dashboard): si scorre sulla voce e si
 * rilascia, oppure si rilascia e si sceglie con un tocco. Restituisce i
 * gestori da mettere sul pulsante del titolo e il menu da mostrare.
 */
export function useMenuDiChi({ di, soloPersone, disattiva, onScegli }: Opzioni) {
  const menu = useRef<HTMLDivElement>(null)
  const [aperto, setAperto] = useState(false)
  const [sotto, setSotto] = useState<Voce | null>(null)

  const chiudi = () => {
    setAperto(false)
    setSotto(null)
  }

  const scegli = (voce: Voce) => {
    chiudi()
    const nuovo = voce === 'tutti' ? null : voce
    if (nuovo !== di) onScegli(nuovo)
  }

  const voceNelPunto = (x: number, y: number): Voce | null => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-di]')
    return el && menu.current?.contains(el) ? (el.dataset.di as Voce) : null
  }

  const { ref, gestori, inCorso, clicDaIgnorare } = usePressioneLunga<HTMLButtonElement>({
    disattiva,
    onInizio: () => setAperto(true),
    onMuovi: (e) => setSotto(voceNelPunto(e.clientX, e.clientY)),
    onRilascia: (e) => {
      const scelta = voceNelPunto(e.clientX, e.clientY)
      const punto = document.elementFromPoint(e.clientX, e.clientY)
      if (scelta) scegli(scelta)
      // Rilasciato senza scegliere: il menu resta aperto per scegliere con un tocco.
      else if (menu.current?.contains(punto) || ref.current?.contains(punto)) setSotto(null)
      else chiudi()
    },
  })

  const voci: Voce[] = soloPersone ? [...PERSONE] : [...PERSONE, 'tutti']
  const elemento = aperto && (
    <MenuFluttuante
      menu={menu}
      ancora={ref}
      inCorso={inCorso}
      onChiudi={chiudi}
      voci={voci}
      attuale={di ?? 'tutti'}
      sotto={sotto}
      onScegli={scegli}
    />
  )

  return {
    ref,
    gestori: {
      ...gestori,
      onContextMenu: (e: React.MouseEvent) => {
        e.preventDefault()
        if (!disattiva) setAperto(true)
      },
    },
    clicDaIgnorare,
    menu: elemento,
  }
}

function MenuFluttuante({
  menu,
  ancora,
  inCorso,
  onChiudi,
  voci,
  attuale,
  sotto,
  onScegli,
}: {
  menu: RefObject<HTMLDivElement | null>
  ancora: RefObject<HTMLButtonElement | null>
  inCorso: RefObject<boolean>
  onChiudi: () => void
  voci: Voce[]
  attuale: Voce
  sotto: Voce | null
  onScegli: (voce: Voce) => void
}) {
  const [posizione, setPosizione] = useState<{
    left: number
    top: number
  } | null>(null)
  const chiudi = useRef(onChiudi)
  useEffect(() => {
    chiudi.current = onChiudi
  })

  // Sotto il titolo, allineato a sinistra; sopra se in basso non c'è spazio.
  useLayoutEffect(() => {
    if (!ancora.current || !menu.current) return
    const b = ancora.current.getBoundingClientRect()
    const m = menu.current.getBoundingClientRect()
    const giu = b.bottom + MARGINE_PX
    setPosizione({
      left: Math.max(MARGINE_PX, Math.min(b.left, window.innerWidth - m.width - MARGINE_PX)),
      top:
        giu + m.height <= window.innerHeight - MARGINE_PX ? giu : Math.max(MARGINE_PX, b.top - m.height - MARGINE_PX),
    })
  }, [ancora, menu])

  // Si chiude con Esc, toccando fuori o scorrendo la pagina.
  useEffect(() => {
    const tasto = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        chiudi.current()
        ancora.current?.focus()
      }
    }
    const fuori = (e: PointerEvent) => {
      const t = e.target as Node
      if (!menu.current?.contains(t) && !ancora.current?.contains(t)) chiudi.current()
    }
    const scorri = () => {
      if (!inCorso.current) chiudi.current()
    }
    const ridimensiona = () => chiudi.current()
    document.addEventListener('keydown', tasto)
    document.addEventListener('pointerdown', fuori)
    window.addEventListener('scroll', scorri, true)
    window.addEventListener('resize', ridimensiona)
    return () => {
      document.removeEventListener('keydown', tasto)
      document.removeEventListener('pointerdown', fuori)
      window.removeEventListener('scroll', scorri, true)
      window.removeEventListener('resize', ridimensiona)
    }
  }, [ancora, menu, inCorso])

  return createPortal(
    <div
      ref={menu}
      role="menu"
      aria-label="Di chi è"
      className="animate-compari fixed z-50 flex w-44 flex-col gap-0.5 rounded-[11px] border border-bordo bg-white p-1 font-normal shadow-lg select-none [-webkit-touch-callout:none]"
      style={posizione ?? { left: 0, top: 0, visibility: 'hidden' }}
    >
      <span className="px-2 pt-1 pb-0.5 text-xs text-testo-tenue">Di chi è?</span>
      {voci.map((v) => {
        const scelta = v === attuale
        return (
          <button
            key={v}
            type="button"
            role="menuitemradio"
            aria-checked={scelta}
            data-di={v}
            className={`flex min-h-11 items-center gap-2 rounded-lg px-2 text-left ${
              sotto === v ? 'bg-pastello' : 'hover:bg-fondo'
            } ${scelta ? 'font-semibold' : ''}`}
            onClick={() => {
              onScegli(v)
              ancora.current?.focus()
            }}
          >
            {v === 'tutti' ? (
              <Users className="size-4.5 shrink-0 text-testo-tenue" aria-hidden="true" />
            ) : (
              <span className="grid size-4.5 shrink-0 place-items-center">
                <PallinoPersona persona={v} />
              </span>
            )}
            {v === 'tutti' ? 'Tutti' : infoPersone[v].nome}
          </button>
        )
      })}
    </div>,
    document.body,
  )
}
