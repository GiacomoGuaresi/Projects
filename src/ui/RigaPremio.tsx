import { useEffect, useRef, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import type { Persona } from '../dominio/persone'
import { avanzamento, emojiDi, euro, inFila } from '../dominio/premi'
import type { DatiPremi } from '../dominio/tipi'
import { infoPersone } from './Persona'
import { Moneta } from './premi/Moneta'
import { indirizzi } from './rotta'

interface BarraProps {
  persona: Persona
  percento: number
  nome: string
  /** Più alta, con le tacche a ogni quarto e una moneta sulla punta: nella pagina Premi. */
  grande?: boolean
}

const TACCHE = [25, 50, 75]

/** La barra verso un premio, nel colore della persona; d'oro quando la cifra c'è. Si riempie comparendo. */
export function BarraPremio({ persona, percento, nome, grande = false }: BarraProps) {
  // Parte vuota e si riempie: la larghezza vera arriva un attimo dopo.
  const [largo, setLargo] = useState(0)
  useEffect(() => {
    const giro = requestAnimationFrame(() => setLargo(percento))
    return () => cancelAnimationFrame(giro)
  }, [percento])
  const scorre = 'transition-[width,left] duration-700 ease-out motion-reduce:transition-none'

  return (
    <div
      role="progressbar"
      aria-label={nome}
      aria-valuenow={percento}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`relative rounded-full bg-bordo ${grande ? 'h-4' : 'h-2.5'}`}
    >
      <div
        className={`relative h-full overflow-hidden rounded-full ${scorre} ${percento === 100 ? 'bg-oro' : infoPersone[persona].pallino}`}
        style={{ width: `${largo}%` }}
      >
        {percento > 0 && (
          <span className="animate-riflesso absolute inset-y-0 left-0 w-1/3 bg-linear-to-r from-transparent via-white/45 to-transparent" />
        )}
      </div>
      {grande &&
        TACCHE.map((t) => (
          <span
            key={t}
            className={`absolute top-1/2 size-1.5 -translate-1/2 rounded-full ${percento >= t ? 'bg-white/80' : 'bg-white'}`}
            style={{ left: `${t}%` }}
          />
        ))}
      {grande && (
        <Moneta
          className={`absolute top-1/2 size-6 -translate-1/2 ${scorre}`}
          // Mai mezza fuori dalla barra, né all'inizio né alla fine.
          style={{ left: `clamp(10px, ${largo}%, calc(100% - 10px))` }}
        />
      )}
    </div>
  )
}

/** In cima alla Dashboard: a che punto è il proprio premio attuale. Porta alla pagina Premi. */
export function RigaPremio({ dati, io }: { dati: DatiPremi; io: Persona }) {
  const attuale = inFila(dati.premi, io)[0]
  const saldo = dati.saldi[io]
  const passo = attuale && avanzamento(saldo, attuale.costo)

  // Quando il saldo sale la riga sobbalza: si vede che la spunta è valsa qualcosa.
  const prima = useRef(saldo)
  const [salti, setSalti] = useState(0)
  useEffect(() => {
    if (saldo > prima.current) setSalti((n) => n + 1)
    prima.current = saldo
  }, [saldo])

  return (
    <a
      key={salti}
      href={indirizzi.premi}
      className={`flex min-h-11 items-center gap-2.5 rounded-[11px] border bg-white py-2 pr-2 pl-2.5 hover:bg-fondo ${
        passo?.raggiunto ? 'animate-brillio border-oro bg-oro-chiaro' : 'border-bordo'
      } ${salti ? 'animate-sobbalza' : ''}`}
    >
      <span
        className={`grid size-9 shrink-0 place-items-center rounded-full text-xl leading-none ${
          passo?.raggiunto ? 'animate-saltella bg-white' : infoPersone[io].vuota
        }`}
        aria-hidden="true"
      >
        {attuale ? emojiDi(attuale) : '🎁'}
      </span>
      {attuale && passo ? (
        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="flex items-baseline gap-2">
            <span className="min-w-0 flex-1 truncate font-semibold">{attuale.titolo}</span>
            <span className={`shrink-0 text-sm tabular-nums ${passo.raggiunto ? 'font-semibold text-girasole-scuro' : 'text-testo-tenue'}`}>
              {passo.raggiunto ? 'Puoi comprarlo!' : `${euro(saldo)} di ${euro(attuale.costo)}`}
            </span>
          </span>
          <BarraPremio persona={io} percento={passo.percento} nome={`Verso ${attuale.titolo}`} />
        </span>
      ) : (
        <span className="min-w-0 flex-1">
          Hai <strong>{euro(saldo)}</strong>: scegli il prossimo premio
        </span>
      )}
      <ChevronRight className="size-4 shrink-0 text-testo-tenue" aria-hidden="true" />
    </a>
  )
}
