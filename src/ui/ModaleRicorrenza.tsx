import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { ArrowLeftRight, CalendarSync, ChevronRight, Hourglass, Minus, Plus, Trash2, Users } from 'lucide-react'
import { PERSONE, type Persona } from '../dominio/persone'
import {
  daSalvare,
  descrivi,
  formattaGiorno,
  GIORNI_BREVI,
  GIORNI_PER_UNITA,
  giorniProgrammata,
  intervalloProgrammata,
  NOMI_MESI,
  NOMI_UNITA,
  nomeGiorno,
  oggi,
  primeVolte,
  prossimeOccorrenze,
  regolaDa,
  scelteDa,
  ULTIMO,
  type Scelte,
  type UnitaProgrammata,
} from '../dominio/ricorrenze'
import { UNITA, type DatiRicorrenza, type DiChi, type Ricorrenza, type Unita } from '../dominio/tipi'
import { Conferma } from './Conferma'
import { Modale } from './Modale'
import { aChi, infoPersone, PallinoPersona } from './Persona'

interface Props {
  /** Se manca, è una ricorrenza nuova: il modale diventa un wizard. */
  ricorrenza?: Ricorrenza
  onSalva: (dati: DatiRicorrenza) => Promise<void>
  onElimina?: () => void
  onChiudi: () => void
}

type Passo = 'cosa' | 'chi' | 'tipo' | 'frequenza' | 'quando' | 'riepilogo'

/** Le frequenze più comuni, a un tocco; per il resto "Personalizzata". */
const RAPIDE: { etichetta: string; aiuto: string; ogni: number; unita: Unita }[] = [
  { etichetta: 'Ogni giorno', aiuto: 'tutti i giorni', ogni: 1, unita: 'giorno' },
  { etichetta: 'Ogni settimana', aiuto: 'nei giorni che scegli', ogni: 1, unita: 'settimana' },
  { etichetta: 'Ogni 2 settimane', aiuto: 'a settimane alterne', ogni: 2, unita: 'settimana' },
  { etichetta: 'Ogni mese', aiuto: 'in un giorno del mese', ogni: 1, unita: 'mese' },
  { etichetta: 'Ogni anno', aiuto: 'in un giorno dell’anno', ogni: 1, unita: 'anno' },
]

/** Le programmate più comuni, in giorni. */
const RAPIDE_PROGRAMMATE: { etichetta: string; aiuto: string; giorni: number }[] = [
  { etichetta: 'Ogni 2 giorni', aiuto: '2 giorni dopo l’ultima volta', giorni: 2 },
  { etichetta: 'Ogni 3 giorni', aiuto: '3 giorni dopo l’ultima volta', giorni: 3 },
  { etichetta: 'Ogni settimana', aiuto: '7 giorni dopo l’ultima volta', giorni: 7 },
  { etichetta: 'Ogni 2 settimane', aiuto: '14 giorni dopo l’ultima volta', giorni: 14 },
]

/** I due tipi di ricorrente, per il passo "Che tipo?" e la modifica. */
const TIPI = [
  {
    programmata: false,
    etichetta: 'Periodica',
    aiuto: 'Sempre negli stessi giorni, anche se la fai prima o dopo. Es. la plastica il venerdì.',
    Icona: CalendarSync,
  },
  {
    programmata: true,
    etichetta: 'Programmata',
    aiuto: 'Qualche giorno dopo l’ultima volta che la fai. Es. innaffiare le piante.',
    Icona: Hourglass,
  },
] as const

/** Di chi è: le scelte del passo "Di chi?" e della modifica. */
const DI_CHI: { di: DiChi; etichetta: string; aiuto: string }[] = [
  { di: null, etichetta: 'Tutti', aiuto: 'Chi c’è la fa.' },
  { di: 'jack', etichetta: 'Jack', aiuto: 'Sempre di Jack.' },
  { di: 'ale', etichetta: 'Ale', aiuto: 'Sempre di Ale.' },
  { di: 'turno', etichetta: 'A turno', aiuto: 'Una volta a testa: chi la fa passa il turno all’altro.' },
]

/** L'icona di una scelta di "di chi". */
function IconaDiChi({ di }: { di: DiChi }) {
  if (di === 'jack' || di === 'ale') return <span className="grid size-5 shrink-0 place-items-center"><PallinoPersona persona={di} /></span>
  const Icona = di === 'turno' ? ArrowLeftRight : Users
  return <Icona className="size-5 shrink-0 text-salvia-scura" aria-hidden="true" />
}

/** "Di Jack", "A turno, tocca ad Ale": per il riepilogo. */
function descriviDiChi(di: DiChi, turno: Persona, nuova: boolean): string {
  if (di === null) return 'Di tutti'
  if (di !== 'turno') return `Di ${infoPersone[di].nome}`
  return nuova ? `A turno, comincia ${infoPersone[turno].nome}` : `A turno, tocca ${aChi(turno)}`
}

/** Il massimo per "ogni N": 365 giorni, quindi 52 settimane. */
const MASSIMO_PROGRAMMATA: Record<UnitaProgrammata, number> = { giorni: 365, settimane: 52 }

/** Quante "prima volta" mostrare al massimo per una programmata (che ne avrebbe N). */
const PRIME_PROGRAMMATA = 7

const MESI_BREVI = NOMI_MESI.map((m) => m.slice(0, 3))

const campo =
  'min-h-11 w-full rounded-[11px] border border-bordo bg-white px-3 focus:outline-2 focus:-outline-offset-1 focus:outline-salvia'

/** Un pulsante che si accende quando è scelto: chip, giorni, mesi. */
function scelta(acceso: boolean, forma = 'rounded-full px-3') {
  return `min-h-10 border text-sm touch-manipulation ${forma} ${
    acceso ? 'border-transparent bg-salvia font-semibold text-panna' : 'border-bordo bg-white hover:bg-fondo'
  }`
}

function rapidaDi(s: Scelte) {
  return RAPIDE.find((r) => r.unita === s.unita && r.ogni === s.ogni)
}

function rapidaProgrammataDi(s: Scelte) {
  return RAPIDE_PROGRAMMATE.find((r) => r.giorni === s.ogni)
}

/** Con "ogni N" si propone come prima volta la data più vicina. */
function conPrimaVicina(s: Scelte, giorno: string): Scelte {
  const date = primeVolte(s, giorno)
  const vicina = [...date].sort()[0]
  return { ...s, sfasamento: date.indexOf(vicina) }
}

/**
 * Il modale di una faccenda ricorrente (doc/08-interfaccia.md, "Faccende
 * ricorrenti").
 *
 * Nuova: un wizard a passi, una domanda per volta — cosa, di chi, che tipo,
 * ogni quanto, quando, riepilogo. Il tipo e le frequenze comuni passano avanti da
 * soli al tocco; "quando" si salta se non c'è niente da scegliere (ogni giorno).
 * Le periodiche scelgono giorni del calendario; le programmate solo ogni quanti
 * giorni o settimane, contati dall'ultima volta (si salvano in giorni).
 * In modifica: le stesse sezioni tutte insieme, più la pausa e l'eliminazione.
 */
export function ModaleRicorrenza({ ricorrenza, onSalva, onElimina, onChiudi }: Props) {
  const [giorno] = useState(oggi)
  const [titolo, setTitolo] = useState(ricorrenza?.titolo ?? '')
  const [scelte, setScelte] = useState(() => {
    const iniziali = scelteDa(ricorrenza ?? null, giorno)
    return ricorrenza ? iniziali : conPrimaVicina(iniziali, giorno)
  })
  const [ogniTesto, setOgniTesto] = useState(String(scelte.ogni))
  const [programmata, setProgrammata] = useState(ricorrenza?.dal_completamento ?? false)
  const [personalizzata, setPersonalizzata] = useState(
    ricorrenza !== undefined && !(ricorrenza.dal_completamento ? rapidaProgrammataDi(scelte) : rapidaDi(scelte)),
  )
  // Le programmate: "ogni N giorni / settimane", che diventa `scelte.ogni` in giorni.
  const [unitaProgrammata, setUnitaProgrammata] = useState<UnitaProgrammata>(
    () => intervalloProgrammata(scelte.ogni).unita,
  )
  const [quantiTesto, setQuantiTesto] = useState(() => String(intervalloProgrammata(scelte.ogni).quanti))
  const [attiva, setAttiva] = useState(ricorrenza?.attiva ?? true)
  const [di, setDi] = useState<DiChi>(ricorrenza?.di ?? null)
  const [turno, setTurno] = useState<Persona>(ricorrenza?.turno ?? 'jack')
  const [passo, setPasso] = useState(0)
  const [inCorso, setInCorso] = useState(false)
  const [errore, setErrore] = useState<string | null>(null)
  const [eliminando, setEliminando] = useState(false)
  const id = useId()

  const wizard = ricorrenza === undefined
  const serveQuando = scelte.unita !== 'giorno' || scelte.ogni > 1
  const passi: Passo[] = ['cosa', 'chi', 'tipo', 'frequenza', ...(serveQuando ? (['quando'] as const) : []), 'riepilogo']
  const attuale = passi[Math.min(passo, passi.length - 1)]

  const quanti = Number.parseInt(quantiTesto, 10)
  const ogniValido = programmata
    ? quanti >= 1 &&
      quanti <= MASSIMO_PROGRAMMATA[unitaProgrammata] &&
      String(quanti) === quantiTesto.trim() &&
      scelte.unita === 'giorno' &&
      scelte.ogni === giorniProgrammata(quanti, unitaProgrammata)
    : scelte.ogni >= 1 && scelte.ogni <= 365 && String(scelte.ogni) === ogniTesto.trim()
  const valido = titolo.trim() !== '' && ogniValido
  const passoValido =
    attuale === 'cosa' ? titolo.trim() !== '' : attuale === 'tipo' || attuale === 'chi' ? true : attuale === 'frequenza' ? ogniValido : valido

  const regola = regolaDa(scelte, giorno)
  const dati: DatiRicorrenza = { titolo, ...regola, attiva, dal_completamento: programmata, di, turno }
  const anteprima = daSalvare(dati, giorno, ricorrenza?.ultima ?? null)
  const prossime = prossimeOccorrenze(anteprima, anteprima.prossima, 3)

  /** Ogni cambio della regola riparte dalla prima volta più vicina. */
  const cambia = (campi: Partial<Scelte>) => setScelte((prima) => conPrimaVicina({ ...prima, ...campi }, giorno))

  const scegliRapida = (r: (typeof RAPIDE)[number]) => {
    setPersonalizzata(false)
    setOgniTesto(String(r.ogni))
    cambia({ ogni: r.ogni, unita: r.unita })
    if (wizard) setPasso((p) => p + 1)
  }

  const cambiaOgni = (testo: string) => {
    setOgniTesto(testo)
    const n = Number.parseInt(testo, 10)
    if (n >= 1 && n <= 365) cambia({ ogni: n })
  }

  /** Il numero o l'unità di una programmata: `scelte` resta "ogni N giorni". */
  const cambiaQuanti = (testo: string, unita: UnitaProgrammata = unitaProgrammata) => {
    setQuantiTesto(testo)
    setUnitaProgrammata(unita)
    const n = Number.parseInt(testo, 10)
    if (n >= 1 && n <= MASSIMO_PROGRAMMATA[unita]) cambia({ unita: 'giorno', ogni: giorniProgrammata(n, unita) })
  }

  const scegliRapidaProgrammata = (r: (typeof RAPIDE_PROGRAMMATE)[number]) => {
    setPersonalizzata(false)
    const { quanti: q, unita } = intervalloProgrammata(r.giorni)
    cambiaQuanti(String(q), unita)
    if (wizard) setPasso((p) => p + 1)
  }

  /**
   * In modifica, cambiando tipo, la prossima volta resta quella che era se è tra
   * le date possibili; altrimenti la più vicina.
   */
  const conStessaProssima = (s: Scelte): Scelte => {
    const k = ricorrenza ? primeVolte(s, giorno).indexOf(ricorrenza.prossima) : -1
    return k >= 0 ? { ...s, sfasamento: k } : conPrimaVicina(s, giorno)
  }

  /**
   * Cambiare tipo riparte dalla regola di quel tipo: quella salvata, se la
   * ricorrenza era già così, altrimenti una nuova. Una periodica che diventa
   * programmata tiene più o meno la sua frequenza, in giorni.
   */
  const scegliTipo = (nuovo: boolean) => {
    if (nuovo !== programmata) {
      setProgrammata(nuovo)
      const dello = ricorrenza && ricorrenza.dal_completamento === nuovo ? ricorrenza : null
      let prossime: Scelte
      if (nuovo) {
        const giorni = dello
          ? dello.ogni
          : ricorrenza
            ? Math.min(365, scelte.ogni * GIORNI_PER_UNITA[scelte.unita])
            : 3
        const { quanti: q, unita } = intervalloProgrammata(giorni)
        setQuantiTesto(String(q))
        setUnitaProgrammata(unita)
        prossime = dello ? scelteDa(dello, giorno) : conStessaProssima({ ...scelte, unita: 'giorno', ogni: giorni })
        setPersonalizzata(ricorrenza !== undefined && !rapidaProgrammataDi(prossime))
      } else {
        const iniziali = scelteDa(dello, giorno)
        setOgniTesto(String(iniziali.ogni))
        prossime = dello ? iniziali : conPrimaVicina(iniziali, giorno)
        setPersonalizzata(ricorrenza !== undefined && !rapidaDi(prossime))
      }
      setScelte(prossime)
    }
    if (wizard) setPasso((p) => p + 1)
  }

  /** Una persona o tutti passano avanti; "a turno" chiede prima chi comincia. */
  const scegliDi = (nuovo: DiChi) => {
    setDi(nuovo)
    if (wizard && nuovo !== 'turno') setPasso((p) => p + 1)
  }

  const scegliTurno = (persona: Persona) => {
    setTurno(persona)
    if (wizard) setPasso((p) => p + 1)
  }

  const salva = async () => {
    if (!valido || inCorso) return
    setInCorso(true)
    setErrore(null)
    try {
      await onSalva(dati)
      onChiudi()
    } catch (e) {
      setErrore((e as Error).message)
      setInCorso(false)
    }
  }

  const invia = (evento: FormEvent) => {
    evento.preventDefault()
    if (!passoValido) return
    if (wizard && attuale !== 'riepilogo') setPasso((p) => p + 1)
    else void salva()
  }

  // Le sezioni ------------------------------------------------------------------

  const sezioneCosa = (
    <input
      id={`${id}-titolo`}
      className={campo}
      autoFocus={wizard}
      enterKeyHint={wizard ? 'next' : 'done'}
      placeholder="Es. Pulire il bagno"
      value={titolo}
      onChange={(e) => setTitolo(e.target.value)}
    />
  )

  const chiComincia = di === 'turno' && (
    <div className="flex flex-col gap-1.5 rounded-[11px] bg-fondo p-3">
      <span className="text-sm font-semibold">{wizard ? 'Chi comincia?' : 'Adesso tocca a'}</span>
      <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label={wizard ? 'Chi comincia' : 'Tocca a'}>
        {PERSONE.map((p) => (
          <button
            key={p}
            type="button"
            role="radio"
            aria-checked={turno === p}
            className={`inline-flex items-center justify-center gap-2 ${scelta(turno === p, 'rounded-[11px] px-2')}`}
            onClick={() => scegliTurno(p)}
          >
            <PallinoPersona persona={p} />
            {infoPersone[p].nome}
          </button>
        ))}
      </div>
    </div>
  )

  // Nel wizard: righe grandi, e la scelta passa avanti. In modifica: chip.
  const sezioneChi = wizard ? (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col gap-1.5" role="radiogroup" aria-label="Di chi">
        {DI_CHI.map((c) => (
          <li key={c.etichetta}>
            <button
              type="button"
              role="radio"
              aria-checked={di === c.di}
              className={`flex min-h-13 w-full items-center gap-3 rounded-[11px] border px-3 py-2 text-left ${
                di === c.di ? 'border-salvia bg-pastello' : 'border-bordo bg-white hover:bg-fondo'
              }`}
              onClick={() => scegliDi(c.di)}
            >
              <IconaDiChi di={c.di} />
              <span className="flex-1">
                <span className="block font-semibold">{c.etichetta}</span>
                <span className="block text-sm text-testo-tenue">{c.aiuto}</span>
              </span>
              {c.di !== 'turno' && <ChevronRight className="size-4 text-testo-tenue" aria-hidden="true" />}
            </button>
          </li>
        ))}
      </ul>
      {chiComincia}
    </div>
  ) : (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Di chi">
        {DI_CHI.map((c) => (
          <button
            key={c.etichetta}
            type="button"
            role="radio"
            aria-checked={di === c.di}
            className={`inline-flex items-center gap-1.5 ${scelta(di === c.di)}`}
            onClick={() => scegliDi(c.di)}
          >
            {c.etichetta}
          </button>
        ))}
      </div>
      <p className="text-sm text-testo-tenue">{DI_CHI.find((c) => c.di === di)?.aiuto}</p>
      {chiComincia}
    </div>
  )

  const controlliPersonalizzata = (
    <div className="flex flex-col gap-3 rounded-[11px] bg-fondo p-3">
      <div className="flex items-center gap-2">
        <label htmlFor={`${id}-ogni`}>Ogni</label>
        <button
          type="button"
          aria-label="Meno"
          disabled={scelte.ogni <= 1}
          className="grid size-11 place-items-center rounded-[11px] border border-bordo bg-white hover:bg-fondo disabled:opacity-40"
          onClick={() => cambiaOgni(String(scelte.ogni - 1))}
        >
          <Minus className="size-4" aria-hidden="true" />
        </button>
        <input
          id={`${id}-ogni`}
          type="number"
          inputMode="numeric"
          min={1}
          max={365}
          className="min-h-11 w-16 rounded-[11px] border border-bordo bg-white text-center focus:outline-2 focus:-outline-offset-1 focus:outline-salvia"
          value={ogniTesto}
          onChange={(e) => cambiaOgni(e.target.value)}
        />
        <button
          type="button"
          aria-label="Più"
          disabled={scelte.ogni >= 365}
          className="grid size-11 place-items-center rounded-[11px] border border-bordo bg-white hover:bg-fondo disabled:opacity-40"
          onClick={() => cambiaOgni(String(scelte.ogni + 1))}
        >
          <Plus className="size-4" aria-hidden="true" />
        </button>
      </div>
      <div className="grid grid-cols-4 gap-1" role="radiogroup" aria-label="Unità">
        {UNITA.map((u) => (
          <button
            key={u}
            type="button"
            role="radio"
            aria-checked={scelte.unita === u}
            className={scelta(scelte.unita === u, 'rounded-[11px] px-1')}
            onClick={() => cambia({ unita: u })}
          >
            {scelte.ogni === 1 ? NOMI_UNITA[u].una : NOMI_UNITA[u].tante}
          </button>
        ))}
      </div>
      {!ogniValido && <p className="text-sm text-pericolo">Scrivi un numero da 1 a 365.</p>}
    </div>
  )

  // Nel wizard: righe grandi, e la scelta passa avanti. In modifica: chip.
  const sezioneTipo = wizard ? (
    <ul className="flex flex-col gap-1.5" role="radiogroup" aria-label="Che tipo">
      {TIPI.map((t) => (
        <li key={t.etichetta}>
          <button
            type="button"
            role="radio"
            aria-checked={programmata === t.programmata}
            className={`flex min-h-13 w-full items-center gap-3 rounded-[11px] border px-3 py-2 text-left ${
              programmata === t.programmata ? 'border-salvia bg-pastello' : 'border-bordo bg-white hover:bg-fondo'
            }`}
            onClick={() => scegliTipo(t.programmata)}
          >
            <t.Icona className="size-5 shrink-0 text-salvia-scura" aria-hidden="true" />
            <span className="flex-1">
              <span className="block font-semibold">{t.etichetta}</span>
              <span className="block text-sm text-testo-tenue">{t.aiuto}</span>
            </span>
            <ChevronRight className="size-4 text-testo-tenue" aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  ) : (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Che tipo">
        {TIPI.map((t) => (
          <button
            key={t.etichetta}
            type="button"
            role="radio"
            aria-checked={programmata === t.programmata}
            className={`inline-flex items-center gap-1.5 ${scelta(programmata === t.programmata)}`}
            onClick={() => scegliTipo(t.programmata)}
          >
            <t.Icona className="size-4" aria-hidden="true" />
            {t.etichetta}
          </button>
        ))}
      </div>
      <p className="text-sm text-testo-tenue">{TIPI.find((t) => t.programmata === programmata)?.aiuto}</p>
    </div>
  )

  const massimo = MASSIMO_PROGRAMMATA[unitaProgrammata]
  const controlliProgrammata = (
    <div className="flex flex-col gap-3 rounded-[11px] bg-fondo p-3">
      <div className="flex items-center gap-2">
        <label htmlFor={`${id}-quanti`}>Ogni</label>
        <button
          type="button"
          aria-label="Meno"
          disabled={!(quanti > 1)}
          className="grid size-11 place-items-center rounded-[11px] border border-bordo bg-white hover:bg-fondo disabled:opacity-40"
          onClick={() => cambiaQuanti(String(quanti - 1))}
        >
          <Minus className="size-4" aria-hidden="true" />
        </button>
        <input
          id={`${id}-quanti`}
          type="number"
          inputMode="numeric"
          min={1}
          max={massimo}
          className="min-h-11 w-16 rounded-[11px] border border-bordo bg-white text-center focus:outline-2 focus:-outline-offset-1 focus:outline-salvia"
          value={quantiTesto}
          onChange={(e) => cambiaQuanti(e.target.value)}
        />
        <button
          type="button"
          aria-label="Più"
          disabled={!(quanti < massimo)}
          className="grid size-11 place-items-center rounded-[11px] border border-bordo bg-white hover:bg-fondo disabled:opacity-40"
          onClick={() => cambiaQuanti(String(quanti + 1))}
        >
          <Plus className="size-4" aria-hidden="true" />
        </button>
      </div>
      <div className="grid grid-cols-2 gap-1" role="radiogroup" aria-label="Unità">
        {(['giorni', 'settimane'] as const).map((u) => (
          <button
            key={u}
            type="button"
            role="radio"
            aria-checked={unitaProgrammata === u}
            className={scelta(unitaProgrammata === u, 'rounded-[11px] px-1')}
            onClick={() => cambiaQuanti(String(Math.min(quanti || 1, MASSIMO_PROGRAMMATA[u])), u)}
          >
            {quanti === 1 ? (u === 'giorni' ? 'giorno' : 'settimana') : u}
          </button>
        ))}
      </div>
      <p className="text-sm text-testo-tenue">dall’ultima volta che la fai</p>
      {!ogniValido && <p className="text-sm text-pericolo">Scrivi un numero da 1 a {massimo}.</p>}
    </div>
  )

  const frequenzaProgrammata = wizard ? (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col gap-1.5" role="radiogroup" aria-label="Ogni quanto">
        {RAPIDE_PROGRAMMATE.map((r) => {
          const acceso = !personalizzata && rapidaProgrammataDi(scelte) === r
          return (
            <li key={r.etichetta}>
              <button
                type="button"
                role="radio"
                aria-checked={acceso}
                className={`flex min-h-13 w-full items-center gap-3 rounded-[11px] border px-3 text-left ${
                  acceso ? 'border-salvia bg-pastello' : 'border-bordo bg-white hover:bg-fondo'
                }`}
                onClick={() => scegliRapidaProgrammata(r)}
              >
                <span className="flex-1">
                  <span className="block font-semibold">{r.etichetta}</span>
                  <span className="block text-sm text-testo-tenue">{r.aiuto}</span>
                </span>
                <ChevronRight className="size-4 text-testo-tenue" aria-hidden="true" />
              </button>
            </li>
          )
        })}
        <li>
          <button
            type="button"
            role="radio"
            aria-checked={personalizzata}
            className={`flex min-h-13 w-full items-center gap-3 rounded-[11px] border px-3 text-left ${
              personalizzata ? 'border-salvia bg-pastello' : 'border-bordo bg-white hover:bg-fondo'
            }`}
            onClick={() => setPersonalizzata(true)}
          >
            <span className="flex-1">
              <span className="block font-semibold">Personalizzata</span>
              <span className="block text-sm text-testo-tenue">ogni 10 giorni, ogni 3 settimane…</span>
            </span>
          </button>
        </li>
      </ul>
      {personalizzata && controlliProgrammata}
    </div>
  ) : (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-1.5">
        {RAPIDE_PROGRAMMATE.map((r) => (
          <button
            key={r.etichetta}
            type="button"
            aria-pressed={!personalizzata && rapidaProgrammataDi(scelte) === r}
            className={scelta(!personalizzata && rapidaProgrammataDi(scelte) === r)}
            onClick={() => scegliRapidaProgrammata(r)}
          >
            {r.etichetta}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={personalizzata}
          className={scelta(personalizzata)}
          onClick={() => setPersonalizzata(true)}
        >
          Personalizzata
        </button>
      </div>
      {personalizzata && controlliProgrammata}
    </div>
  )

  const frequenzaPeriodica = wizard ? (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col gap-1.5" role="radiogroup" aria-label="Ogni quanto">
        {RAPIDE.map((r) => {
          const acceso = !personalizzata && rapidaDi(scelte) === r
          return (
            <li key={r.etichetta}>
              <button
                type="button"
                role="radio"
                aria-checked={acceso}
                className={`flex min-h-13 w-full items-center gap-3 rounded-[11px] border px-3 text-left ${
                  acceso ? 'border-salvia bg-pastello' : 'border-bordo bg-white hover:bg-fondo'
                }`}
                onClick={() => scegliRapida(r)}
              >
                <span className="flex-1">
                  <span className="block font-semibold">{r.etichetta}</span>
                  <span className="block text-sm text-testo-tenue">{r.aiuto}</span>
                </span>
                <ChevronRight className="size-4 text-testo-tenue" aria-hidden="true" />
              </button>
            </li>
          )
        })}
        <li>
          <button
            type="button"
            role="radio"
            aria-checked={personalizzata}
            className={`flex min-h-13 w-full items-center gap-3 rounded-[11px] border px-3 text-left ${
              personalizzata ? 'border-salvia bg-pastello' : 'border-bordo bg-white hover:bg-fondo'
            }`}
            onClick={() => setPersonalizzata(true)}
          >
            <span className="flex-1">
              <span className="block font-semibold">Personalizzata</span>
              <span className="block text-sm text-testo-tenue">ogni 3 giorni, ogni 6 mesi…</span>
            </span>
          </button>
        </li>
      </ul>
      {personalizzata && controlliPersonalizzata}
    </div>
  ) : (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-1.5">
        {RAPIDE.map((r) => (
          <button
            key={r.etichetta}
            type="button"
            aria-pressed={!personalizzata && rapidaDi(scelte) === r}
            className={scelta(!personalizzata && rapidaDi(scelte) === r)}
            onClick={() => scegliRapida(r)}
          >
            {r.etichetta}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={personalizzata}
          className={scelta(personalizzata)}
          onClick={() => setPersonalizzata(true)}
        >
          Personalizzata
        </button>
      </div>
      {personalizzata && controlliPersonalizzata}
    </div>
  )

  const sezioneFrequenza = programmata ? frequenzaProgrammata : frequenzaPeriodica

  const giorniSettimana = (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-7 gap-1" role="group" aria-label="Giorni della settimana">
        {GIORNI_BREVI.map((breve, i) => {
          const g = i + 1
          const acceso = scelte.giorni.includes(g)
          return (
            <button
              key={g}
              type="button"
              aria-pressed={acceso}
              aria-label={nomeGiorno(g)}
              title={nomeGiorno(g)}
              className={scelta(acceso, 'aspect-square rounded-full')}
              onClick={() =>
                // L'ultimo giorno scelto non si toglie: una settimanale ne ha almeno uno.
                cambia({
                  giorni: acceso
                    ? scelte.giorni.length > 1
                      ? scelte.giorni.filter((x) => x !== g)
                      : scelte.giorni
                    : [...scelte.giorni, g].sort((a, b) => a - b),
                })
              }
            >
              {breve}
            </button>
          )
        })}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {[
          { etichetta: 'Lun–ven', giorni: [1, 2, 3, 4, 5] },
          { etichetta: 'Weekend', giorni: [6, 7] },
          { etichetta: 'Tutti', giorni: [1, 2, 3, 4, 5, 6, 7] },
        ].map((r) => (
          <button
            key={r.etichetta}
            type="button"
            className="min-h-9 rounded-full border border-bordo bg-white px-3 text-sm text-testo-tenue hover:bg-fondo"
            onClick={() => cambia({ giorni: r.giorni })}
          >
            {r.etichetta}
          </button>
        ))}
      </div>
    </div>
  )

  const giorniMese = (
    <div className="grid grid-cols-7 gap-1" role="radiogroup" aria-label="Giorno del mese">
      {Array.from({ length: 30 }, (_, i) => i + 1).map((g) => (
        <button
          key={g}
          type="button"
          role="radio"
          aria-checked={scelte.giornoMese === g}
          className={scelta(scelte.giornoMese === g, 'rounded-[11px] px-0')}
          onClick={() => cambia({ giornoMese: g })}
        >
          {g}
        </button>
      ))}
      <button
        type="button"
        role="radio"
        aria-checked={scelte.giornoMese === ULTIMO}
        className={`col-span-5 ${scelta(scelte.giornoMese === ULTIMO, 'rounded-[11px] px-2')}`}
        onClick={() => cambia({ giornoMese: ULTIMO })}
      >
        L’ultimo del mese
      </button>
    </div>
  )

  const giorniNelMeseScelto = scelte.mese === 2 ? 29 : new Date(Date.UTC(2001, scelte.mese, 0)).getUTCDate()
  const giornoAnno = (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-4 gap-1 sm:grid-cols-6" role="radiogroup" aria-label="Mese">
        {MESI_BREVI.map((breve, i) => (
          <button
            key={breve}
            type="button"
            role="radio"
            aria-checked={scelte.mese === i + 1}
            aria-label={NOMI_MESI[i]}
            className={scelta(scelte.mese === i + 1, 'rounded-[11px] px-1 capitalize')}
            onClick={() => {
              const n = i === 1 ? 29 : new Date(Date.UTC(2001, i + 1, 0)).getUTCDate()
              cambia({ mese: i + 1, giornoMese: Math.min(scelte.giornoMese, n) })
            }}
          >
            {breve}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1" role="radiogroup" aria-label="Giorno">
        {Array.from({ length: giorniNelMeseScelto }, (_, i) => i + 1).map((g) => (
          <button
            key={g}
            type="button"
            role="radio"
            aria-checked={scelte.giornoMese === g}
            className={scelta(scelte.giornoMese === g, 'rounded-[11px] px-0')}
            onClick={() => cambia({ giornoMese: g })}
          >
            {g}
          </button>
        ))}
      </div>
    </div>
  )

  // Con "ogni N" si sceglie quale delle prossime N date è la prima; in ordine di data.
  // Le programmate ne mostrano solo le prime (più quella scelta, se è oltre).
  const prime = primeVolte(scelte, giorno)
    .map((data, k) => ({ data, k }))
    .sort((a, b) => a.data.localeCompare(b.data))
    .filter(({ k }, i) => !programmata || i < PRIME_PROGRAMMATA || k === scelte.sfasamento)
  const primaVolta = scelte.ogni > 1 && (
    <div className="flex flex-col gap-1.5">
      {/* Per le programmate la data è tutta la domanda: il titolo c'è già sopra. */}
      {!programmata && <span className="text-sm font-semibold">La prima volta</span>}
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="La prima volta">
        {prime.map(({ data, k }) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={scelte.sfasamento === k}
            className={scelta(scelte.sfasamento === k)}
            onClick={() => setScelte((prima) => ({ ...prima, sfasamento: k }))}
          >
            {formattaGiorno(data, giorno)}
          </button>
        ))}
      </div>
    </div>
  )

  const sezioneQuando = (
    <div className="flex flex-col gap-4">
      {scelte.unita === 'settimana' && giorniSettimana}
      {scelte.unita === 'mese' && giorniMese}
      {scelte.unita === 'anno' && giornoAnno}
      {primaVolta}
    </div>
  )

  const riepilogo = (
    <div className="flex flex-col gap-1 rounded-[11px] bg-fondo px-3 py-2.5" aria-live="polite">
      {wizard && <p className="text-lg font-semibold break-words">{titolo.trim()}</p>}
      <p className="font-semibold">{descrivi({ ...regola, dal_completamento: programmata })}</p>
      <p className="text-sm">{descriviDiChi(di, turno, wizard)}</p>
      <p className="text-sm text-testo-tenue">
        {attiva && programmata ? (
          <>
            {wizard ? 'La prima volta' : 'La prossima'}: <strong>{formattaGiorno(prossime[0], giorno)}</strong>, poi{' '}
            {intervalloProgrammata(scelte.ogni).unita === 'settimane'
              ? `${scelte.ogni / 7 === 1 ? 'una settimana' : `${scelte.ogni / 7} settimane`}`
              : `${scelte.ogni === 1 ? 'un giorno' : `${scelte.ogni} giorni`}`}{' '}
            dopo ogni volta che la fai.
          </>
        ) : attiva ? (
          <>
            {wizard ? 'La prima volta' : 'La prossima'}: <strong>{formattaGiorno(prossime[0], giorno)}</strong>, poi{' '}
            {prossime
              .slice(1)
              .map((g) => formattaGiorno(g, giorno))
              .join(', ')}
            …
          </>
        ) : (
          'In pausa: non aggiunge faccende.'
        )}
      </p>
    </div>
  )

  // Il modale ---------------------------------------------------------------------

  const domande: Record<Passo, { titolo: string; aiuto?: string; contenuto: ReactNode }> = {
    cosa: { titolo: 'Cosa c’è da fare?', contenuto: sezioneCosa },
    chi: { titolo: 'Di chi è?', contenuto: sezioneChi },
    tipo: { titolo: 'Che tipo di faccenda è?', contenuto: sezioneTipo },
    frequenza: {
      titolo: 'Ogni quanto?',
      aiuto: programmata ? 'Contando dall’ultima volta che la fai.' : undefined,
      contenuto: sezioneFrequenza,
    },
    quando: {
      titolo: programmata
        ? 'Quando la prima volta?'
        : scelte.unita === 'settimana'
          ? 'In quali giorni?'
          : scelte.unita === 'mese'
            ? 'Che giorno del mese?'
            : scelte.unita === 'anno'
              ? 'Che giorno dell’anno?'
              : 'Quando si comincia?',
      contenuto: sezioneQuando,
    },
    riepilogo: {
      titolo: 'Tutto giusto?',
      aiuto: 'Arrivato il giorno, la faccenda compare da sola nell’elenco.',
      contenuto: riepilogo,
    },
  }

  const secondario = 'min-h-11 rounded-[11px] px-4 font-semibold text-testo-tenue hover:bg-fondo'
  const primario =
    'min-h-11 rounded-[11px] bg-salvia px-4 font-semibold text-panna hover:bg-salvia-scura disabled:opacity-50'

  const piede = wizard ? (
    <>
      <button
        type="button"
        className={`mr-auto ${secondario}`}
        onClick={() => (passo === 0 ? onChiudi() : setPasso((p) => Math.min(p, passi.length - 1) - 1))}
      >
        {passo === 0 ? 'Annulla' : 'Indietro'}
      </button>
      <button type="submit" form={id} disabled={!passoValido || inCorso} className={primario}>
        {attuale === 'riepilogo' ? (inCorso ? 'Creo…' : 'Crea') : 'Avanti'}
      </button>
    </>
  ) : (
    <>
      {onElimina && (
        <button
          type="button"
          className="mr-auto flex min-h-11 items-center gap-1.5 rounded-[11px] px-3 font-semibold text-pericolo hover:bg-fondo"
          onClick={() => setEliminando(true)}
        >
          <Trash2 className="size-4" aria-hidden="true" />
          Elimina
        </button>
      )}
      <button type="button" className={secondario} onClick={onChiudi}>
        Annulla
      </button>
      <button type="submit" form={id} disabled={!valido || inCorso} className={primario}>
        {inCorso ? 'Salvo…' : 'Salva'}
      </button>
    </>
  )

  const indice = passi.indexOf(attuale)

  return (
    <>
      <Modale
        titolo={wizard ? 'Nuova faccenda ricorrente' : 'Faccenda ricorrente'}
        onChiudi={onChiudi}
        schermoInteroMobile
        piede={piede}
      >
        <form id={id} className="flex flex-col gap-5" onSubmit={invia}>
          {wizard ? (
            <>
              <div className="flex flex-col gap-2">
                <div className="flex gap-1" aria-hidden="true">
                  {passi.map((p, i) => (
                    <span key={p} className={`h-1 flex-1 rounded-full ${i <= indice ? 'bg-salvia' : 'bg-bordo'}`} />
                  ))}
                </div>
                <p className="text-xs text-testo-tenue">
                  Passo {indice + 1} di {passi.length}
                </p>
              </div>
              <div key={attuale} className="animate-entra flex flex-col gap-3">
                <h3 className="text-lg font-semibold">
                  {attuale === 'cosa' ? (
                    <label htmlFor={`${id}-titolo`}>{domande.cosa.titolo}</label>
                  ) : (
                    domande[attuale].titolo
                  )}
                </h3>
                {domande[attuale].aiuto && <p className="-mt-2 text-sm text-testo-tenue">{domande[attuale].aiuto}</p>}
                {domande[attuale].contenuto}
              </div>
            </>
          ) : (
            <>
              <Sezione titolo={<label htmlFor={`${id}-titolo`}>Titolo</label>}>{sezioneCosa}</Sezione>
              <Sezione titolo="Di chi">{sezioneChi}</Sezione>
              <Sezione titolo="Tipo">{sezioneTipo}</Sezione>
              <Sezione titolo={programmata ? 'Ogni quanto, dall’ultima volta' : 'Ogni quanto'}>{sezioneFrequenza}</Sezione>
              {serveQuando && (
                <Sezione titolo={programmata ? 'La prossima volta' : domande.quando.titolo}>{sezioneQuando}</Sezione>
              )}
              <label className="flex min-h-11 items-center gap-3">
                <input
                  type="checkbox"
                  className="size-5 accent-salvia"
                  checked={!attiva}
                  onChange={(e) => setAttiva(!e.target.checked)}
                />
                <span>
                  In pausa <span className="text-sm text-testo-tenue">(non aggiunge faccende finché non la riattivi)</span>
                </span>
              </label>
              {valido && riepilogo}
            </>
          )}

          {errore && (
            <p className="text-pericolo" role="alert">
              {errore}
            </p>
          )}
        </form>
      </Modale>
      {eliminando && onElimina && (
        <Conferma
          titolo="Eliminare la ricorrenza?"
          conferma="Elimina"
          pericolo
          onAnnulla={() => setEliminando(false)}
          onConferma={() => {
            onElimina()
            onChiudi()
          }}
        >
          <p>
            <strong>{ricorrenza?.titolo}</strong> non verrà più aggiunta alle faccende. Quella già in elenco resta.
          </p>
        </Conferma>
      )}
    </>
  )
}

function Sezione({ titolo, children }: { titolo: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs text-testo-tenue">{titolo}</span>
      {children}
    </div>
  )
}
