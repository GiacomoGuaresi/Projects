import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Broom, CalendarSync, Circle, CircleCheck, Hourglass, Trash2 } from 'lucide-react'
import { stagione } from '../dominio/ambiente'
import { contoDiOggi, faccendeDiOggi, programmata, prossimoTurno, quandoTorna, ricorrente } from '../dominio/faccende'
import type { Persona } from '../dominio/persone'
import { euro } from '../dominio/premi'
import { Moneta } from './premi/Moneta'
import { oggi } from '../dominio/ricorrenze'
import type { Faccenda, Giorno } from '../dominio/tipi'
import { AggiuntaRapida } from './AggiuntaRapida'
import { Conferma } from './Conferma'
import { Arbusto } from './foresta/Albero'
import { useMenuDiChi } from './MenuDiChi'
import { aChi, BadgePersona, infoPersone } from './Persona'
import type { useFaccende } from './useFaccende'

type Faccende = ReturnType<typeof useFaccende>

/** Quanto vale una faccenda appena fatta, e per chi. */
export interface GuadagnoVisto {
  persona: Persona
  importo: number
}

interface Props {
  faccende: Faccende
  /** Il "+1 €" che vola via con l'arbustino; `null` se non si sa a chi va. */
  guadagnoDi: (faccenda: Faccenda) => GuadagnoVisto | null
  /** Nasconde le faccende già fatte (interruttori della Dashboard). */
  soloDaFare?: boolean
  /** Classi in più, per stare nelle colonne della Dashboard. */
  className?: string
}

/**
 * La card delle faccende (doc/08-interfaccia.md, "Faccende"): attività veloci
 * con solo il titolo. L'icona segna fatta (o di nuovo da fare): le fatte restano
 * barrate in fondo fino a mezzanotte, poi spariscono. Le ricorrenti fatte
 * restano invece in fondo, con il giorno in cui tornano; una programmata già
 * fatta, toccata, chiede se è stata rifatta oggi. Il titolo si modifica
 * toccandolo, e lì compare anche il cestino. In fondo l'aggiunta rapida.
 */
export function CardFaccende({
  faccende: { stato, ricarica, crea, segna, rifai, assegna, rinomina, elimina },
  guadagnoDi,
  soloDaFare = false,
  className = '',
}: Props) {
  const tutte = stato.fase === 'pronto' ? faccendeDiOggi(stato.faccende) : []
  const conto = stato.fase === 'pronto' ? contoDiOggi(stato.faccende) : { fatte: 0, totale: 0 }
  const visibili = soloDaFare ? tutte.filter((f) => !f.completa) : tutte
  const [arbusti, setArbusti] = useState<ArbustoNuovo[]>([])
  const [daRifare, setDaRifare] = useState<{
    faccenda: Faccenda
    punto: Punto
  } | null>(null)
  const giorno = oggi()

  /** La Foresta (doc/08): ogni faccenda fatta è un arbusto, e lo si vede spuntare. */
  const spunta = (f: Faccenda, punto: Punto) =>
    setArbusti((prima) => [...prima, { chiave: Date.now(), seed: f.id, guadagno: guadagnoDi(f), ...punto }])

  return (
    // Un post-it giallo: si distingue subito dalle card bianche dei progetti.
    <section className={`animate-entra rounded-[11px] border border-postit-bordo bg-postit ${className}`}>
      <h3 className="flex min-h-10 items-center gap-2 border-b border-postit-bordo py-1 pr-3 pl-3 font-semibold">
        <Broom className="size-4.5 shrink-0 text-salvia-scura" aria-hidden="true" />
        <span className="min-w-0 flex-1">Faccende</span>
        {conto.totale > 0 && (
          <span className="text-sm font-normal text-testo-tenue" title="Faccende fatte oggi sul totale di oggi">
            {conto.fatte}/{conto.totale}
          </span>
        )}
      </h3>

      {stato.fase === 'caricamento' && <p className="px-3 py-2 text-sm text-testo-tenue">Carico le faccende…</p>}
      {stato.fase === 'errore' && (
        <div className="flex flex-wrap items-center gap-2 px-3 py-2" role="alert">
          <p className="flex-1 text-sm text-pericolo">{stato.messaggio}</p>
          <button
            type="button"
            className="min-h-9 rounded-[11px] bg-salvia px-3 text-sm font-semibold text-panna hover:bg-salvia-scura"
            onClick={() => void ricarica()}
          >
            Riprova
          </button>
        </div>
      )}

      {stato.fase === 'pronto' && (
        <ul className="divide-y divide-postit-bordo">
          {visibili.map((f) => (
            <RigaFaccenda
              key={f.id}
              faccenda={f}
              oggi={giorno}
              onSegna={(completa, punto) => {
                // Una programmata già fatta non torna da fare: si chiede se è stata rifatta.
                if (!completa && programmata(f)) {
                  setDaRifare({ faccenda: f, punto })
                  return
                }
                void segna(f.id, completa)
                if (completa) spunta(f, punto)
              }}
              onAssegna={(di) => void assegna(f.id, di)}
              onRinomina={(titolo) => void rinomina(f.id, titolo)}
              onElimina={() => void elimina(f.id)}
            />
          ))}
          <li>
            <AggiuntaRapida placeholder="Aggiungi faccenda" etichetta="Nuova faccenda" onCrea={crea} />
          </li>
        </ul>
      )}
      {daRifare && (
        <Conferma
          titolo="Rifatta oggi?"
          conferma="Rifatta"
          onAnnulla={() => setDaRifare(null)}
          onConferma={() => {
            void rifai(daRifare.faccenda.id)
            spunta(daRifare.faccenda, daRifare.punto)
            setDaRifare(null)
          }}
        >
          <p>
            <strong>{daRifare.faccenda.titolo}</strong> conta come fatta oggi, e i giorni per la prossima volta
            ripartono da oggi.
          </p>
        </Conferma>
      )}
      {arbusti.map((a) => (
        <ArbustoCheSpunta
          key={a.chiave}
          arbusto={a}
          onFine={() => setArbusti((prima) => prima.filter((b) => b.chiave !== a.chiave))}
        />
      ))}
    </section>
  )
}

/** Il centro del pulsante che l'ha spuntata, sullo schermo. */
interface Punto {
  x: number
  y: number
}

interface ArbustoNuovo extends Punto {
  chiave: number
  seed: number
  guadagno: GuadagnoVisto | null
}

/**
 * Un arbustino che spunta dal pulsante della faccenda appena fatta e vola via.
 * Accanto, quanto vale per chi l'ha fatta (doc/08, "Premi"). Sta in un portale fisso, così resta anche se la riga sparisce (con "solo da fare").
 */
function ArbustoCheSpunta({ arbusto: { seed, guadagno, x, y }, onFine }: { arbusto: ArbustoNuovo; onFine: () => void }) {
  const fine = useRef(onFine)
  useEffect(() => {
    fine.current = onFine
  })
  useEffect(() => {
    const t = window.setTimeout(() => fine.current(), 1400)
    return () => window.clearTimeout(t)
  }, [])
  return createPortal(
    <div
      className="animate-spunta pointer-events-none fixed z-50 flex items-center"
      style={{ left: x - 20, top: y - 34 }}
      aria-hidden="true"
    >
      <svg viewBox="-10 -13 20 16" className="h-8 w-10">
        <Arbusto seed={seed} stagione={stagione(new Date())} />
      </svg>
      {guadagno && (
        <Moneta className={`size-10 text-xs ring-2 ring-offset-1 ${infoPersone[guadagno.persona].anello}`}>
          +{euro(guadagno.importo)}
        </Moneta>
      )}
    </div>,
    document.body,
  )
}

interface RigaFaccendaProps {
  faccenda: Faccenda
  oggi: Giorno
  /** `punto` è il centro del pulsante, per far spuntare l'arbusto lì. */
  onSegna: (completa: boolean, punto: Punto) => void
  onAssegna: (di: Persona | null) => void
  onRinomina: (titolo: string) => void
  onElimina: () => void
}

/**
 * Una faccenda: l'icona la segna fatta o da fare; il titolo, toccato, diventa un
 * campo (Invio o clic fuori salvano, Esc annulla) con accanto il cestino, che
 * elimina subito. Le ricorrenti hanno accanto al titolo l'icona del tipo e, da
 * fatte, il giorno in cui tornano (e a chi tocca, se sono a turno). Prima del
 * titolo la chip di chi la fa, se è di qualcuno; tenendo premuto il titolo di
 * una da fare si sceglie di chi è (Jack, Ale o tutti).
 */
function RigaFaccenda({ faccenda: f, oggi, onSegna, onAssegna, onRinomina, onElimina }: RigaFaccendaProps) {
  const [bozza, setBozza] = useState<string | null>(null)
  // Invio chiude il campo, e il campo che sparisce può perdere il fuoco:
  // senza questo il titolo si salverebbe due volte (come CampoTitolo).
  const aperto = useRef(false)
  const Icona = f.completa ? CircleCheck : Circle
  const turno = prossimoTurno(f)
  const torna = [quandoTorna(f, oggi), turno && `tocca ${aChi(turno)}`].filter(Boolean).join(' · ')
  const daRifare = f.completa && programmata(f)
  // Tenendo premuto il titolo di una da fare: "Di chi è?" (a turno solo Jack o Ale).
  const diChi = useMenuDiChi({
    di: f.di,
    soloPersone: f.ricorrenza?.di === 'turno',
    disattiva: f.completa,
    onScegli: onAssegna,
  })

  const apri = () => {
    aperto.current = true
    setBozza(f.titolo)
  }

  const chiudi = (salva: boolean) => {
    if (!aperto.current || bozza === null) return
    aperto.current = false
    const nuovo = bozza.trim()
    setBozza(null)
    // Un titolo svuotato non si salva: per togliere la faccenda c'è il cestino.
    if (salva && nuovo && nuovo !== f.titolo) onRinomina(nuovo)
  }

  return (
    <li className="animate-entra flex min-h-11 items-center gap-1 py-1 pr-2 pl-1.5">
      <button
        type="button"
        role="checkbox"
        aria-checked={f.completa}
        aria-label={f.titolo}
        title={daRifare ? 'Rifatta oggi' : f.completa ? 'Segna da fare' : 'Segna fatta'}
        className={`grid size-8 shrink-0 touch-manipulation place-items-center rounded-lg ${
          f.completa ? 'bg-completo text-completo-testo' : 'bg-dafare text-dafare-testo'
        }`}
        onClick={(e) => {
          const b = e.currentTarget.getBoundingClientRect()
          onSegna(!f.completa, {
            x: b.left + b.width / 2,
            y: b.top + b.height / 2,
          })
        }}
      >
        <Icona className="size-4" aria-hidden="true" />
      </button>

      {bozza === null ? (
        <button
          ref={diChi.ref}
          type="button"
          title={f.completa ? 'Modifica' : 'Modifica (tieni premuto per dire di chi è)'}
          aria-haspopup={f.completa ? undefined : 'menu'}
          className={`flex min-w-0 flex-1 items-center gap-2 self-stretch rounded-lg px-1 text-left break-words select-none [-webkit-touch-callout:none] hover:bg-postit-scuro active:bg-postit-bordo ${
            f.completa ? 'text-testo-tenue' : ''
          }`}
          {...diChi.gestori}
          onClick={() => {
            if (diChi.clicDaIgnorare()) return
            apri()
          }}
        >
          {f.di && (
            <>
              <BadgePersona persona={f.di} tenue={f.completa} />
              <span className="sr-only">di {infoPersone[f.di].nome}:</span>
            </>
          )}
          <span className="min-w-0 flex-1">
            {/* La barra solo sul titolo: il "torna …" sotto resta leggibile. */}
            <span className={f.completa ? 'line-through' : ''}>{f.titolo}</span>
            {ricorrente(f) &&
              (programmata(f) ? (
                <Hourglass className="ml-1.5 inline size-3.5 align-[-2px] text-testo-tenue" aria-label="programmata" />
              ) : (
                <CalendarSync className="ml-1.5 inline size-3.5 align-[-2px] text-testo-tenue" aria-label="periodica" />
              ))}
            {torna && <span className="block text-sm">{torna}</span>}
          </span>
        </button>
      ) : (
        <input
          aria-label="Titolo della faccenda"
          autoFocus
          enterKeyHint="done"
          className="min-h-9 min-w-0 flex-1 rounded-lg border border-bordo bg-white px-2 text-base focus:outline-2 focus:-outline-offset-1 focus:outline-salvia"
          value={bozza}
          onChange={(e) => setBozza(e.target.value)}
          onBlur={() => chiudi(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              chiudi(true)
            }
            if (e.key === 'Escape') {
              e.preventDefault()
              chiudi(false)
            }
          }}
        />
      )}
      {/* Sempre visibile, come il diario nelle righe delle attività. */}
      <button
        type="button"
        aria-label={`Elimina ${f.titolo}`}
        title="Elimina"
        className="grid size-8 shrink-0 place-items-center rounded-lg text-testo-tenue hover:bg-postit-scuro hover:text-pericolo"
        // Se il titolo è in modifica, il campo non deve perdere il fuoco (e salvare) prima dell'eliminazione.
        onPointerDown={(e) => {
          if (bozza !== null) e.preventDefault()
        }}
        onClick={() => {
          aperto.current = false
          setBozza(null)
          onElimina()
        }}
      >
        <Trash2 className="size-4" aria-hidden="true" />
      </button>
      {diChi.menu}
    </li>
  )
}
