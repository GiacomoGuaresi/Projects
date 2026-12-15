import type { ReactNode } from 'react'
import { Check, MapPin, Minus, Plus, ThumbsDown, ThumbsUp, type LucideIcon } from 'lucide-react'
import {
  conOpzione,
  conTipo,
  giorniValidi,
  GIORNI_MAX,
  GIORNI_MIN,
  opzioniAttive,
  senzaLuogo,
  TIPI_VIAGGIO,
  type Viaggio,
} from '../../dominio/valigia'
import { STAGIONI } from '../../dominio/ambiente'
import { infoOpzioni, infoStagioni, infoTipi } from '../infoValigia'
import { CercaLuogo } from './CercaLuogo'
import { domandaDi, MEZZI, type Domanda, type IdDomanda } from './domande'

/** Le durate più comuni, a portata di dito. */
const GIORNI_RAPIDI = [
  { giorni: 2, etichetta: 'Weekend' },
  { giorni: 4, etichetta: 'Ponte' },
  { giorni: 7, etichetta: 'Settimana' },
  { giorni: 14, etichetta: 'Due settimane' },
]

export interface RisposteProps {
  domanda: Domanda
  viaggio: Viaggio
  voci: number
  onCambia: (viaggio: Viaggio) => void
  /** Salva e passa da soli alla domanda dopo (sì/no, stagione). */
  onRispondiEAvanti: (viaggio: Viaggio) => void
  onVai: (id: IdDomanda) => void
}

/** Le risposte possibili della domanda di adesso. */
export function Risposte({ domanda, viaggio, voci, onCambia, onRispondiEAvanti, onVai }: RisposteProps) {
  if ('opzione' in domanda) {
    const si = viaggio.opzioni.includes(domanda.opzione)
    const rispondi = (accesa: boolean) =>
      onRispondiEAvanti({ ...viaggio, opzioni: conOpzione(viaggio.opzioni, domanda.opzione, accesa) })
    return (
      <div className="grid grid-cols-2 gap-3">
        <SiNo si icona={ThumbsUp} etichetta="Sì" tasto="S" acceso={si} onClick={() => rispondi(true)} />
        <SiNo si={false} icona={ThumbsDown} etichetta="No" tasto="N" acceso={!si} onClick={() => rispondi(false)} />
      </div>
    )
  }

  switch (domanda.id) {
    case 'giorni':
      return <Giorni viaggio={viaggio} onCambia={onCambia} />
    case 'luogo':
      return (
        <CercaLuogo
          luogo={viaggio.luogo}
          onScegli={(luogo) => onRispondiEAvanti({ ...viaggio, luogo })}
          onTogli={() => onCambia(senzaLuogo(viaggio))}
        />
      )
    case 'stagione':
      return (
        <Griglia>
          {STAGIONI.map((s, i) => (
            <Scelta
              key={s}
              ordine={i}
              icona={infoStagioni[s].icona}
              etichetta={infoStagioni[s].etichetta}
              acceso={viaggio.stagione === s}
              onClick={() => onRispondiEAvanti({ ...viaggio, stagione: s })}
            />
          ))}
        </Griglia>
      )
    case 'tipi':
      return (
        <Griglia>
          {TIPI_VIAGGIO.map((tipo, i) => {
            const acceso = viaggio.tipi.includes(tipo)
            return (
              <Scelta
                key={tipo}
                ordine={i}
                icona={infoTipi[tipo].icona}
                etichetta={infoTipi[tipo].etichetta}
                acceso={acceso}
                onClick={() => onCambia(conTipo(viaggio, tipo, !acceso))}
              />
            )
          })}
        </Griglia>
      )
    case 'mezzi':
      return (
        <Griglia tre>
          {MEZZI.map((mezzo, i) => {
            const acceso = viaggio.opzioni.includes(mezzo)
            return (
              <Scelta
                key={mezzo}
                ordine={i}
                icona={infoOpzioni[mezzo].icona}
                etichetta={infoOpzioni[mezzo].etichetta}
                acceso={acceso}
                onClick={() => onCambia({ ...viaggio, opzioni: conOpzione(viaggio.opzioni, mezzo, !acceso) })}
              />
            )
          })}
        </Griglia>
      )
    case 'riepilogo':
      return <Riepilogo viaggio={viaggio} voci={voci} onVai={onVai} />
  }
}

function Griglia({ children, tre = false }: { children: ReactNode; tre?: boolean }) {
  return <div className={`grid grid-cols-2 gap-2 ${tre ? 'sm:grid-cols-3' : ''}`}>{children}</div>
}

interface SiNoProps {
  si: boolean
  icona: LucideIcon
  etichetta: string
  /** Il tasto da tastiera, mostrato in piccolo sui computer. */
  tasto: string
  acceso: boolean
  onClick: () => void
}

/** Un sì o un no, grande: acceso si riempie (salvia il sì, grigio il no) e l'icona salta. */
function SiNo({ si, icona: Icona, etichetta, tasto, acceso, onClick }: SiNoProps) {
  const pieno = si ? 'border-salvia bg-salvia text-panna shadow-[0_4px_14px_rgb(88_118_84/0.35)]' : 'border-testo-tenue bg-tag-neutro text-testo'
  return (
    <button
      type="button"
      aria-pressed={acceso}
      aria-keyshortcuts={tasto}
      className={`group relative flex min-h-28 flex-col items-center justify-center gap-2 rounded-[18px] border-2 text-xl font-semibold transition-[background-color,border-color,color,box-shadow,transform] duration-200 active:scale-[0.95] ${
        acceso ? pieno : 'border-bordo bg-white text-testo hover:border-salvia-chiara hover:bg-fondo'
      }`}
      onClick={onClick}
    >
      <span key={String(acceso)} className={acceso ? 'animate-schiocco' : ''}>
        <Icona className={`size-9 transition-transform duration-200 group-hover:-rotate-6 ${acceso ? 'scale-110' : ''}`} aria-hidden="true" />
      </span>
      {etichetta}
      <kbd
        className={`absolute top-2 right-2 hidden rounded border px-1.5 text-xs font-normal pointer-fine:block ${acceso ? 'border-current/40 opacity-70' : 'border-bordo text-testo-tenue'}`}
      >
        {tasto}
      </kbd>
    </button>
  )
}

interface SceltaProps {
  icona: LucideIcon
  etichetta: string
  acceso: boolean
  onClick: () => void
  /** La posizione nella griglia: le card entrano una dopo l'altra. */
  ordine: number
}

/** Una risposta come card da toccare: l'icona in una bolla, che si accende di verde con una spunta che si disegna. */
function Scelta({ icona: Icona, etichetta, acceso, onClick, ordine }: SceltaProps) {
  return (
    <button
      type="button"
      aria-pressed={acceso}
      className={`animate-entra group relative flex min-h-16 items-center gap-3 rounded-[16px] border-2 py-2 pr-3 pl-2 text-left transition-[background-color,border-color,color,box-shadow,transform] duration-200 active:scale-[0.96] ${
        acceso
          ? 'border-salvia bg-pastello font-semibold text-salvia-scura shadow-[0_3px_10px_rgb(88_118_84/0.2)]'
          : 'border-bordo bg-white text-testo hover:border-salvia-chiara hover:bg-fondo'
      }`}
      style={{ animationDelay: `${ordine * 45}ms`, animationFillMode: 'both' }}
      onClick={onClick}
    >
      <span
        className={`grid size-11 shrink-0 place-items-center rounded-full transition-[background-color,color,transform] duration-300 ${
          acceso ? 'scale-105 bg-salvia text-panna' : 'bg-fondo text-salvia group-hover:scale-105'
        }`}
      >
        <Icona className="size-6" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">{etichetta}</span>
      {acceso && (
        <span className="animate-schiocco grid size-6 shrink-0 place-items-center rounded-full bg-salvia text-white">
          <Check className="spunta-disegnata size-4" strokeWidth={3} aria-hidden="true" />
        </span>
      )}
    </button>
  )
}

/** Quanti giorni: − N + grandi e le durate più comuni. */
function Giorni({ viaggio, onCambia }: { viaggio: Viaggio; onCambia: (viaggio: Viaggio) => void }) {
  const cambia = (giorni: number) => onCambia({ ...viaggio, giorni: giorniValidi(giorni) })
  const pulsante =
    'grid size-14 place-items-center rounded-full border-2 border-bordo bg-white text-salvia transition-[transform,background-color,border-color] enabled:hover:border-salvia-chiara enabled:hover:bg-fondo enabled:active:scale-90 disabled:opacity-40'
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex items-center gap-5">
        <button
          type="button"
          className={pulsante}
          aria-label="Un giorno in meno"
          disabled={viaggio.giorni <= GIORNI_MIN}
          onClick={() => cambia(viaggio.giorni - 1)}
        >
          <Minus className="size-6" aria-hidden="true" />
        </button>
        <label className="flex w-24 flex-col items-center">
          <input
            type="number"
            inputMode="numeric"
            min={GIORNI_MIN}
            max={GIORNI_MAX}
            // Uno schiocco a ogni cambio: la chiave rimonta il campo.
            key={viaggio.giorni}
            className="animate-schiocco w-full rounded-[11px] bg-transparent text-center text-5xl! font-bold text-salvia-scura tabular-nums focus:outline-2 focus:outline-salvia [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
            defaultValue={viaggio.giorni}
            onBlur={(e) => {
              if (e.target.value !== '') cambia(Number(e.target.value))
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur()
            }}
          />
          <span className="text-sm text-testo-tenue">{viaggio.giorni === 1 ? 'giorno' : 'giorni'}</span>
        </label>
        <button
          type="button"
          className={pulsante}
          aria-label="Un giorno in più"
          disabled={viaggio.giorni >= GIORNI_MAX}
          onClick={() => cambia(viaggio.giorni + 1)}
        >
          <Plus className="size-6" aria-hidden="true" />
        </button>
      </div>
      <div className="flex flex-wrap justify-center gap-1.5">
        {GIORNI_RAPIDI.map(({ giorni, etichetta }) => (
          <button
            key={giorni}
            type="button"
            aria-pressed={viaggio.giorni === giorni}
            className={`min-h-9 rounded-full border px-3 text-sm transition-[background-color,border-color,transform] duration-200 active:scale-95 ${
              viaggio.giorni === giorni
                ? 'border-transparent bg-salvia font-semibold text-panna'
                : 'border-bordo bg-white text-testo-tenue hover:bg-fondo'
            }`}
            onClick={() => cambia(giorni)}
          >
            {etichetta} · {giorni}
          </button>
        ))}
      </div>
    </div>
  )
}

/** Tutte le risposte in pillole: toccandone una si torna alla sua domanda. */
function Riepilogo({ viaggio, voci, onVai }: { viaggio: Viaggio; voci: number; onVai: (id: IdDomanda) => void }) {
  const StagioneIcona = infoStagioni[viaggio.stagione].icona
  const pillole: { chiave: string; id: IdDomanda; icona?: LucideIcon; testo: string }[] = [
    { chiave: 'giorni', id: 'giorni', testo: viaggio.giorni === 1 ? '1 giorno' : `${viaggio.giorni} giorni` },
    ...(viaggio.luogo ? [{ chiave: 'luogo', id: 'luogo' as const, icona: MapPin, testo: viaggio.luogo.nome }] : []),
    { chiave: 'stagione', id: 'stagione', icona: StagioneIcona, testo: infoStagioni[viaggio.stagione].etichetta },
    ...viaggio.tipi.map((t) => ({ chiave: t, id: 'tipi' as const, icona: infoTipi[t].icona, testo: infoTipi[t].etichetta })),
    ...opzioniAttive(viaggio).map((o) => ({
      chiave: o,
      id: domandaDi(o),
      icona: infoOpzioni[o].icona,
      testo: infoOpzioni[o].etichetta,
    })),
  ]
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-1.5">
        {pillole.map(({ chiave, id, icona: Icona, testo }, i) => (
          <button
            key={chiave}
            type="button"
            className="animate-entra flex min-h-9 items-center gap-1.5 rounded-full bg-pastello px-3 text-sm font-semibold text-salvia-scura transition-transform hover:bg-[#c9dfc0] active:scale-95"
            style={{ animationDelay: `${i * 40}ms`, animationFillMode: 'both' }}
            onClick={() => onVai(id)}
          >
            {Icona && <Icona className="size-4" aria-hidden="true" />}
            {testo}
          </button>
        ))}
      </div>
      <p className="text-testo-tenue">
        <span className="text-lg font-bold text-testo">{voci}</span> voci in lista
      </p>
    </div>
  )
}
