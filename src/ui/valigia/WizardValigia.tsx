import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { ArrowLeft, ArrowRight, Luggage, SkipForward } from 'lucide-react'
import { conOpzione, type CategoriaDaPrendere, type Viaggio } from '../../dominio/valigia'
import { domandeDelViaggio, type Domanda, type IdDomanda } from './domande'
import { Risposte } from './Risposte'
import { fondoScena, Scena } from './Scene'

/** Dopo un sì, un no o una stagione si passa da soli alla domanda dopo, giusto il tempo di vedere la scelta. */
const ATTESA_AVANTI = 320
/** Quanto si vede la valigia chiudersi prima di passare alla lista. */
const ATTESA_CHIUSURA = 750
/** Quanti pixel di trascinamento orizzontale fanno cambiare domanda. */
const SOGLIA_SWIPE = 60

const menoMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

interface WizardValigiaProps {
  viaggio: Viaggio
  lista: readonly CategoriaDaPrendere[]
  onCambia: (viaggio: Viaggio) => void
  onPrepara: () => void
}

/**
 * Il primo passo della Valigia (doc/08-interfaccia.md, "Valigia"): una domanda
 * per schermata, con in alto la sua scena animata (Scene.tsx) e sotto il
 * sentiero dei passi, la domanda e le risposte; i pulsanti restano in fondo
 * allo schermo sul telefono. Si va avanti e indietro anche con lo swipe e con
 * le frecce, S e N rispondono sì e no. Ogni risposta si salva subito
 * (condivisa con gli altri telefoni); a che domanda si è resta su questo
 * telefono. Dal riepilogo "Prepara la lista" chiude la valigia e passa alla lista.
 */
export function WizardValigia({ viaggio, lista, onCambia, onPrepara }: WizardValigiaProps) {
  const domande = domandeDelViaggio(viaggio)
  const [passo, setPasso] = useState<IdDomanda>('giorni')
  const [verso, setVerso] = useState<'avanti' | 'indietro'>('avanti')
  const [chiusa, setChiusa] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  // Una domanda che sparisce (la neve d'estate) riporta alla prima.
  const indice = Math.max(
    0,
    domande.findIndex((d) => d.id === passo),
  )
  const domanda = domande[indice]
  const ultima = domanda.id === 'riepilogo'
  const voci = lista.reduce((n, c) => n + c.voci.length, 0)

  const vai = (id: IdDomanda) => {
    const verso = domande.findIndex((d) => d.id === id) >= indice ? 'avanti' : 'indietro'
    window.clearTimeout(timer.current)
    setVerso(verso)
    setPasso(id)
  }
  const avanti = () => {
    const dopo = domande[indice + 1]
    if (dopo) vai(dopo.id)
  }
  const indietro = () => {
    const prima = domande[indice - 1]
    if (prima) vai(prima.id)
  }
  /** Salva la risposta e passa alla domanda dopo, con un attimo per vederla accesa. */
  const rispondiEAvanti = (nuovo: Viaggio) => {
    onCambia(nuovo)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(avanti, ATTESA_AVANTI)
  }
  const prepara = () => {
    if (chiusa) return
    if (menoMovimento()) {
      onPrepara()
      return
    }
    setChiusa(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(onPrepara, ATTESA_CHIUSURA)
  }

  // Tastiera: frecce per muoversi, S e N per rispondere, Invio dal riepilogo prepara.
  const tasti = useRef({ avanti, indietro, prepara, domanda, viaggio, rispondiEAvanti })
  useEffect(() => {
    tasti.current = { avanti, indietro, prepara, domanda, viaggio, rispondiEAvanti }
  })
  useEffect(() => {
    const premuto = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      const bersaglio = e.target as HTMLElement
      if (bersaglio.closest('input, textarea, select, dialog')) return
      const t = tasti.current
      const tasto = e.key.toLowerCase()
      if (tasto === 'arrowright') t.avanti()
      else if (tasto === 'arrowleft') t.indietro()
      else if ('opzione' in t.domanda && (tasto === 's' || tasto === 'n')) {
        t.rispondiEAvanti({ ...t.viaggio, opzioni: conOpzione(t.viaggio.opzioni, t.domanda.opzione, tasto === 's') })
      } else if (tasto === 'enter' && t.domanda.id === 'riepilogo' && bersaglio.tagName !== 'BUTTON') t.prepara()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', premuto)
    return () => window.removeEventListener('keydown', premuto)
  }, [])

  // Swipe: un trascinamento soprattutto orizzontale cambia domanda.
  const inizio = useRef<{ x: number; y: number } | null>(null)
  const giu = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') return
    inizio.current = { x: e.clientX, y: e.clientY }
  }
  const su = (e: PointerEvent) => {
    const da = inizio.current
    inizio.current = null
    if (!da) return
    const dx = e.clientX - da.x
    const dy = e.clientY - da.y
    if (Math.abs(dx) < SOGLIA_SWIPE || Math.abs(dx) < Math.abs(dy) * 1.5) return
    if (dx < 0) avanti()
    else indietro()
  }

  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-3">
      <h2 className="px-1 text-lg font-semibold">Valigia</h2>
      <section
        className="overflow-clip rounded-[18px] border border-bordo bg-white shadow-[0_2px_12px_rgb(46_58_45/0.06)]"
        aria-label="Il viaggio"
      >
        {/* La scena: il fondo sfuma da una domanda all'altra, il disegno entra in dissolvenza. */}
        <div
          className="relative h-40 transition-colors duration-500 sm:h-52"
          style={{ backgroundColor: fondoScena(domanda.id, viaggio) }}
        >
          <div key={domanda.id} className="animate-dissolvi absolute inset-0 px-2 pt-2">
            <Scena id={domanda.id} viaggio={viaggio} chiusa={chiusa} />
          </div>
        </div>

        <div className="flex touch-pan-y flex-col gap-4 p-4" onPointerDown={giu} onPointerUp={su} onPointerCancel={() => (inizio.current = null)}>
          <Sentiero domande={domande} indice={indice} onVai={vai} />
          <div
            key={domanda.id}
            className={`flex min-h-[230px] flex-col gap-4 ${verso === 'avanti' ? 'animate-scorri-avanti' : 'animate-scorri-indietro'}`}
          >
            <div>
              <p className="text-xs font-semibold tracking-wide text-salvia uppercase">
                {ultima ? 'Riepilogo' : `Domanda ${indice + 1} di ${domande.length - 1}`}
              </p>
              <h3 className="text-2xl font-bold" id="domanda-valigia">
                {domanda.titolo}
              </h3>
              <p className="text-testo-tenue">{domanda.sotto}</p>
            </div>
            <div role="group" aria-labelledby="domanda-valigia">
              <Risposte
                domanda={domanda}
                viaggio={viaggio}
                voci={voci}
                onCambia={onCambia}
                onRispondiEAvanti={rispondiEAvanti}
                onVai={vai}
              />
            </div>
          </div>
        </div>

        {/* Sul telefono i pulsanti restano in fondo allo schermo. */}
        <nav
          className="sticky bottom-0 flex items-center gap-2 border-t border-bordo bg-white/95 px-3 pt-2 pb-[calc(8px+env(safe-area-inset-bottom))] backdrop-blur sm:static sm:pb-2"
          aria-label="Domande"
        >
          <button
            type="button"
            className="flex min-h-11 items-center gap-1.5 rounded-[11px] px-3 font-semibold text-testo-tenue transition-[transform,opacity] hover:bg-fondo active:scale-[0.97] disabled:invisible"
            disabled={indice === 0}
            onClick={indietro}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Indietro
          </button>
          <span className="flex-1" />
          {!ultima && (
            <button
              type="button"
              className="flex min-h-11 items-center gap-1 rounded-[11px] px-2 text-sm text-testo-tenue hover:bg-fondo"
              title="Salta al riepilogo"
              onClick={() => vai('riepilogo')}
            >
              <SkipForward className="size-4" aria-hidden="true" />
              <span className="max-sm:sr-only">Riepilogo</span>
            </button>
          )}
          {ultima ? (
            <button
              type="button"
              className="flex min-h-12 items-center gap-2 rounded-[13px] bg-salvia px-5 font-semibold text-panna shadow-[0_4px_14px_rgb(88_118_84/0.35)] transition-transform hover:bg-salvia-scura active:scale-[0.97] disabled:opacity-80"
              disabled={chiusa}
              onClick={prepara}
            >
              <Luggage className={`size-5 ${chiusa ? 'animate-rimbalza' : ''}`} aria-hidden="true" />
              Prepara la lista
            </button>
          ) : (
            <button
              type="button"
              className="flex min-h-12 items-center gap-1.5 rounded-[13px] bg-salvia px-5 font-semibold text-panna transition-transform hover:bg-salvia-scura active:scale-[0.97]"
              onClick={avanti}
            >
              Avanti
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          )}
        </nav>
      </section>
    </div>
  )
}

/**
 * I passi come un sentiero tratteggiato: un pallino per domanda (pieni quelli
 * fatti, toccandone uno ci si va) e la valigetta che cammina fino a quella di adesso.
 */
function Sentiero({
  domande,
  indice,
  onVai,
}: {
  domande: readonly Domanda[]
  indice: number
  onVai: (id: IdDomanda) => void
}) {
  const quota = domande.length > 1 ? indice / (domande.length - 1) : 0
  return (
    // Solo un aiuto visivo: per muoversi ci sono Indietro e Avanti.
    <div className="relative mx-3 h-8" aria-hidden="true">
      <div className="absolute inset-x-0 top-1/2 border-t-2 border-dashed border-bordo" />
      <div
        className="absolute top-1/2 left-0 border-t-2 border-salvia transition-[width] duration-500 ease-out"
        style={{ width: `${quota * 100}%` }}
      />
      {domande.map((d, i) => (
        <button
          key={d.id}
          type="button"
          tabIndex={-1}
          title={d.titolo}
          className={`absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full transition-[background-color,transform] duration-300 hover:scale-150 ${
            i <= indice ? 'bg-salvia' : 'bg-bordo'
          }`}
          style={{ left: `${(i / Math.max(1, domande.length - 1)) * 100}%` }}
          onClick={() => onVai(d.id)}
        />
      ))}
      <div
        className="pointer-events-none absolute top-1/2 grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-salvia text-panna shadow-[0_2px_8px_rgb(88_118_84/0.4)] transition-[left] duration-500 ease-[cubic-bezier(0.3,1.4,0.5,1)]"
        style={{ left: `${quota * 100}%` }}
      >
        <Luggage key={indice} className="animate-schiocco size-4" aria-hidden="true" />
      </div>
    </div>
  )
}
