import { useState } from 'react'
import {
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  Sun,
  type LucideIcon,
} from 'lucide-react'
import type { Cielo } from '../../dominio/ambiente'
import { cieloDelGiorno, daIso, ORIZZONTE, type GiornoMeteo } from '../../dominio/meteoViaggio'
import type { Luogo } from '../../dominio/valigia'
import { CercaLuogo } from './CercaLuogo'
import { useMeteoViaggio } from './useMeteoViaggio'

const infoCieli: Record<Cielo, { etichetta: string; icona: LucideIcon; colore: string }> = {
  sereno: { etichetta: 'Sereno', icona: Sun, colore: 'text-girasole-scuro' },
  nuvoloso: { etichetta: 'Nuvoloso', icona: Cloud, colore: 'text-testo-tenue' },
  nebbia: { etichetta: 'Nebbia', icona: CloudFog, colore: 'text-testo-tenue' },
  pioggia: { etichetta: 'Pioggia', icona: CloudRain, colore: 'text-[#5b9bc2]' },
  temporale: { etichetta: 'Temporale', icona: CloudLightning, colore: 'text-[#2f5a8a]' },
  neve: { etichetta: 'Neve', icona: CloudSnow, colore: 'text-[#7fb8d8]' },
}

const giornoSettimana = new Intl.DateTimeFormat('it-IT', { weekday: 'short' })
const giornoMese = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short' })

const gradi = (t: number | null) => (t === null ? '–' : `${Math.round(t)}°`)

interface CardMeteoProps {
  luogo?: Luogo
  giorni: number
  /** Senza luogo: lo si toglie. */
  onCambiaLuogo: (luogo: Luogo | undefined) => void
}

/**
 * Il meteo di dove si va, nella lista della Valigia (doc/08-interfaccia.md,
 * "Valigia"): da domani per i giorni del viaggio, un riquadro per giorno che
 * scorre in orizzontale. Oltre le previsioni il clima tipico, più chiaro. Solo
 * informativo: la lista non cambia. Senza luogo, il campo per sceglierlo.
 */
export function CardMeteo({ luogo, giorni, onCambiaLuogo }: CardMeteoProps) {
  const meteo = useMeteoViaggio(luogo, giorni)
  const [cambia, setCambia] = useState(false)

  return (
    <section
      className="animate-entra flex flex-col gap-3 rounded-[11px] border border-bordo bg-white p-3"
      aria-label="Meteo"
      style={{ animationDelay: '60ms', animationFillMode: 'both' }}
    >
      <div className="flex items-baseline gap-2">
        <h3 className="flex min-w-0 items-center gap-1.5 font-semibold">
          <CloudSun className="size-5 shrink-0 text-salvia" aria-hidden="true" />
          <span className="truncate">{luogo ? `Meteo a ${luogo.nome}` : 'Meteo'}</span>
        </h3>
        {luogo && (
          <>
            <span className="shrink-0 text-sm text-testo-tenue">
              da domani, {giorni === 1 ? '1 giorno' : `${giorni} giorni`}
            </span>
            <span className="flex-1" />
            <button
              type="button"
              className="shrink-0 rounded-[8px] px-2 py-1 text-sm text-testo-tenue hover:bg-fondo"
              aria-expanded={cambia}
              onClick={() => setCambia((c) => !c)}
            >
              {cambia ? 'Fatto' : 'Cambia'}
            </button>
          </>
        )}
      </div>

      {!luogo || cambia ? (
        <>
          {!luogo && <p className="text-sm text-testo-tenue">Dove andate? Scegli il posto per vedere che tempo farà.</p>}
          <CercaLuogo
            luogo={luogo}
            onScegli={(l) => {
              setCambia(false)
              onCambiaLuogo(l)
            }}
            onTogli={() => {
              setCambia(false)
              onCambiaLuogo(undefined)
            }}
          />
        </>
      ) : meteo.fase === 'caricamento' ? (
        <div className="flex gap-2 overflow-hidden" aria-label="Carico il meteo…">
          {Array.from({ length: Math.min(giorni, 7) }, (_, i) => (
            <div key={i} className="h-[118px] w-[68px] shrink-0 animate-pulse rounded-[10px] bg-fondo" />
          ))}
        </div>
      ) : meteo.fase === 'errore' ? (
        <p className="text-sm text-testo-tenue">Meteo non disponibile adesso: la lista va bene lo stesso.</p>
      ) : meteo.fase === 'pronto' ? (
        <Giorni giorni={meteo.giorni} />
      ) : null}
    </section>
  )
}

function Giorni({ giorni }: { giorni: readonly GiornoMeteo[] }) {
  if (giorni.length === 0) return <p className="text-sm text-testo-tenue">Nessun dato per questi giorni.</p>
  const massime = giorni.flatMap((g) => (g.max === null ? [] : [g.max]))
  const minime = giorni.flatMap((g) => (g.min === null ? [] : [g.min]))
  const bagnati = giorni.filter((g) => ['pioggia', 'temporale', 'neve'].includes(cieloDelGiorno(g))).length
  const tipici = giorni.some((g) => g.fonte === 'clima')
  return (
    <>
      <p className="text-sm text-testo-tenue">
        {minime.length > 0 && massime.length > 0 && (
          <>
            Da <span className="font-semibold text-testo">{gradi(Math.min(...minime))}</span> a{' '}
            <span className="font-semibold text-testo">{gradi(Math.max(...massime))}</span>
          </>
        )}
        {' · '}
        {bagnati === 0 ? 'niente pioggia' : bagnati === 1 ? '1 giorno di pioggia' : `${bagnati} giorni di pioggia`}
        {tipici && ' (in parte clima tipico)'}
      </p>
      <ol className="-mx-3 flex snap-x gap-2 overflow-x-auto px-3 pb-1">
        {giorni.map((g, i) => (
          <Giorno key={g.data} giorno={g} ordine={i} />
        ))}
      </ol>
      {tipici && (
        <p className="text-xs text-testo-tenue">
          Oltre {ORIZZONTE} giorni non ci sono previsioni: i riquadri chiari sono le medie degli ultimi 3 anni.
        </p>
      )}
    </>
  )
}

function Giorno({ giorno, ordine }: { giorno: GiornoMeteo; ordine: number }) {
  const data = daIso(giorno.data)
  const { etichetta, icona: Icona, colore } = infoCieli[cieloDelGiorno(giorno)]
  const tipico = giorno.fonte === 'clima'
  const pioggia = giorno.probPioggia !== undefined ? `${giorno.probPioggia}%` : giorno.pioggia !== null && giorno.pioggia >= 0.1 ? `${giorno.pioggia.toFixed(1)} mm` : null
  return (
    <li
      className={`animate-entra flex w-[68px] shrink-0 snap-start flex-col items-center gap-0.5 rounded-[10px] px-1 py-2 text-center ${
        tipico ? 'border border-dashed border-bordo bg-white opacity-75' : 'bg-fondo'
      }`}
      style={{ animationDelay: `${Math.min(ordine, 10) * 30}ms`, animationFillMode: 'both' }}
      title={`${etichetta}${tipico ? ' (clima tipico)' : ''}${giorno.pioggia !== null ? `, ${giorno.pioggia.toFixed(1)} mm di pioggia` : ''}`}
    >
      <span className="text-xs font-semibold capitalize">{giornoSettimana.format(data)}</span>
      <span className="text-[11px] text-testo-tenue">{giornoMese.format(data)}</span>
      <Icona className={`my-1 size-7 ${colore}`} aria-label={etichetta} />
      <span className="text-sm font-semibold tabular-nums">{gradi(giorno.max)}</span>
      <span className="text-xs text-testo-tenue tabular-nums">{gradi(giorno.min)}</span>
      <span className="flex h-4 items-center gap-0.5 text-[11px] text-[#5b9bc2] tabular-nums">
        {pioggia && (
          <>
            <Droplets className="size-3" aria-hidden="true" />
            {pioggia}
          </>
        )}
      </span>
      {tipico && <span className="text-[10px] text-testo-tenue">tipico</span>}
    </li>
  )
}
