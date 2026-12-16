import { useRef, useState, type ReactNode } from 'react'
import { ChevronDown, CircleCheck, Play, Search, X, type LucideIcon } from 'lucide-react'
import type { Persona } from '../dominio/persone'
import { schedeProgetti } from '../dominio/ordinamento'
import { contieneParole, paroleRicerca } from '../dominio/ricerca'
import type { Attivita, DatiPremi, Faccenda, Modifica, NuovaAttivita } from '../dominio/tipi'
import { AggiuntaRapida } from './AggiuntaRapida'
import { CardFaccende, type GuadagnoVisto } from './CardFaccende'
import { useChiusi, useFissati, useInterruttore, useRilievi } from './preferenze'
import { usePressioneLunga } from './pressioneLunga'
import { ProgettoConIcona } from './ProgettoConIcona'
import { PulsanteDiario } from './PulsanteDiario'
import { PulsanteStato } from './PulsanteStato'
import { PulsanteStella } from './PulsanteStella'
import { RigaPremio } from './RigaPremio'
import { TitoloConTag } from './TitoloConTag'
import type { useFaccende } from './useFaccende'

interface Props {
  attivita: readonly Attivita[]
  /** La card delle faccende, in cima. */
  faccende: ReturnType<typeof useFaccende>
  guadagnoDi: (faccenda: Faccenda) => GuadagnoVisto | null
  /** Il proprio premio attuale, in cima; `null` finché non si sa (o non si sa chi è). */
  premio: { dati: DatiPremi; io: Persona } | null
  /** Apre il modale con tutti i campi dell'attività. */
  onDettagli: (attivita: Attivita) => void
  onDiario: (attivita: Attivita) => void
  /** Il cambio di stato dall'icona; chi riceve chiede conferma per *Completo*. */
  onModifica: (attivita: Attivita, modifica: Modifica) => void
  /** Crea l'attività; se non riesce lancia l'errore. */
  onCrea: (nuova: NuovaAttivita) => Promise<unknown>
}

/**
 * La Dashboard (doc/08-interfaccia.md): una card per progetto con le sue
 * attività, le completate in fondo grigie e barrate. Ogni attività mostra solo
 * stato, titolo e il pulsante del diario; toccando la riga si aprono i
 * dettagli, dove si modifica tutto. In fondo alla card l'aggiunta rapida.
 * Sopra i progetti, la card delle faccende. Il campo di ricerca in alto filtra
 * progetti e attività.
 */
export function Dashboard({ attivita, faccende, guadagnoDi, premio, onDettagli, onDiario, onModifica, onCrea }: Props) {
  const [soloInCorso, setSoloInCorso] = useInterruttore('projects_in_corso', false)
  const [mostraCompleti, setMostraCompleti] = useInterruttore('projects_completi', true)
  const [rilievi, cambiaRilievo] = useRilievi()
  const [chiusi, alternaChiuso] = useChiusi()
  const [fissati, alternaFissato] = useFissati()
  // La ricerca non si ricorda: a ogni apertura la Dashboard è intera.
  const [ricerca, setRicerca] = useState('')
  const parole = paroleRicerca(ricerca)
  const cercando = parole.length > 0
  // "In corso" vince sugli altri interruttori; e mostra solo le card che ne hanno.
  // I progetti con tutte le attività completate compaiono solo con "Completi" acceso,
  // tranne i fissati: elenchi che si svuotano spesso, restano sempre (anche con "In corso").
  const mostrate = schedeProgetti(attivita, rilievi)
    .filter(
      (scheda) => mostraCompleti || fissati.has(scheda.chiave) || scheda.completate < scheda.attivita.length,
    )
    .map((scheda) => {
      const nome = scheda.progetto ?? ''
      // Se il nome del progetto basta alla ricerca la card resta intera; altrimenti
      // restano le attività che hanno le parole cercate tra nome e titolo.
      const intera = contieneParole(nome, parole)
      const filtrate = soloInCorso
        ? scheda.attivita.filter((a) => a.stato === 'in_corso')
        : mostraCompleti
          ? scheda.attivita
          : scheda.attivita.filter((a) => a.stato !== 'completo')
      return {
        ...scheda,
        intera,
        visibili: intera ? filtrate : filtrate.filter((a) => contieneParole(`${nome} ${a.titolo}`, parole)),
      }
    })
    .filter(
      (scheda) =>
        !(soloInCorso || cercando) || scheda.visibili.length > 0 || (!cercando && fissati.has(scheda.chiave)),
    )
  // La prima card delle colonne, larga come le altre. Gli interruttori valgono
  // anche qui: "In corso" acceso o "Completi" spento nascondono le fatte.
  // Mentre si cerca non c'è: la ricerca riguarda progetti e attività.
  const cardFaccende = cercando ? null : (
    <CardFaccende
      className="mb-3 break-inside-avoid"
      faccende={faccende}
      guadagnoDi={guadagnoDi}
      soloDaFare={soloInCorso || !mostraCompleti}
    />
  )

  return (
    <div className="flex flex-col gap-3">
      {premio && !cercando && <RigaPremio {...premio} />}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-1">
        <h2 className="flex items-baseline gap-2 text-lg font-semibold">
          Progetti <span className="text-sm font-normal text-testo-tenue">({mostrate.length})</span>
        </h2>
        {/* Gli interruttori della vista, ognuno ricordato in un cookie. */}
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Mostra">
          <Interruttore etichetta="In corso" icona={Play} acceso={soloInCorso} onCambia={setSoloInCorso} />
          <Interruttore
            etichetta="Completi"
            icona={CircleCheck}
            acceso={mostraCompleti}
            onCambia={setMostraCompleti}
            ignorato={soloInCorso}
          />
        </div>
        {/* Da telefono una riga tutta sua, da PC a destra degli interruttori. */}
        <label className="flex min-h-9 basis-full items-center gap-1.5 rounded-full border border-bordo bg-white pr-1 pl-3 text-testo-tenue focus-within:outline-2 focus-within:-outline-offset-1 focus-within:outline-salvia sm:ml-auto sm:basis-64">
          <Search className="size-4 shrink-0" aria-hidden="true" />
          <input
            aria-label="Cerca progetti e attività"
            placeholder="Cerca"
            enterKeyHint="search"
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent text-base text-testo outline-none placeholder:text-testo-tenue"
            value={ricerca}
            onChange={(e) => setRicerca(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault()
                setRicerca('')
              }
            }}
          />
          {ricerca && (
            <button
              type="button"
              aria-label="Azzera la ricerca"
              title="Azzera"
              className="grid size-7 shrink-0 place-items-center rounded-full hover:bg-fondo"
              onClick={() => setRicerca('')}
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </label>
      </div>

      {mostrate.length === 0 ? (
        <>
          <div className="gap-3 lg:columns-2">{cardFaccende}</div>
          <p className="px-2 py-3 text-testo-tenue">
            {cercando
              ? `Nessun risultato per "${ricerca.trim()}".`
              : soloInCorso
                ? 'Nessuna attività in corso.'
                : 'Nessuna attività: aggiungine una con il +.'}
          </p>
        </>
      ) : (
        // Da PC due colonne sfalsate (come l'icona `layout-dashboard`): ogni card è alta quanto il suo contenuto.
        <div className="gap-3 lg:columns-2">
          {cardFaccende}
          {mostrate.map((scheda) => {
            // Mentre si cerca le card sono tutte aperte, o i risultati resterebbero nascosti.
            const chiusa = !cercando && chiusi.has(scheda.chiave)
            const idLista = `lista-${encodeURIComponent(scheda.chiave) || 'senza-progetto'}`
            return (
              <section
                key={scheda.chiave}
                className="animate-entra mb-3 break-inside-avoid rounded-[11px] border border-bordo bg-white"
              >
                <h3 className="flex items-center gap-2 py-1 pr-1.5 pl-1.5 font-semibold">
                  {/* Tocco sul nome: chiude o apre la lista, ricordato nel cookie `projects_chiusi`. */}
                  <button
                    type="button"
                    aria-expanded={!chiusa}
                    aria-controls={idLista}
                    title={cercando ? undefined : chiusa ? 'Apri' : 'Chiudi'}
                    disabled={cercando}
                    className="flex min-w-0 flex-1 items-center gap-1 self-stretch rounded-lg px-1 text-left enabled:hover:bg-fondo"
                    onClick={() => alternaChiuso(scheda.chiave)}
                  >
                    <ChevronDown
                      className={`size-4 shrink-0 text-testo-tenue transition-transform duration-200 motion-reduce:transition-none ${chiusa ? '-rotate-90' : ''}`}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      {scheda.progetto === null ? (
                        <span className="text-testo-tenue">Senza progetto</span>
                      ) : (
                        <ProgettoConIcona progetto={scheda.progetto} />
                      )}
                    </span>
                  </button>
                  <span
                    className="text-sm font-normal text-testo-tenue"
                    title="Attività completate sul totale del progetto"
                  >
                    {scheda.completate}/{scheda.attivita.length}
                  </span>
                  {/* Tocco: preferito sì/no; pressione lunga: anche "Accantonato", in fondo alla pagina, e la puntina "Fissato". */}
                  <PulsanteStella
                    rilievo={scheda.rilievo}
                    fissato={fissati.has(scheda.chiave)}
                    onFissa={() => alternaFissato(scheda.chiave)}
                    nome={scheda.progetto ?? 'Senza progetto'}
                    onScegli={(rilievo) => cambiaRilievo(scheda.chiave, rilievo)}
                  />
                </h3>
                <Richiudibile chiusa={chiusa}>
                  <ul id={idLista} className="divide-y divide-bordo border-t border-bordo">
                    {/* Il conto resta sul totale anche con gli interruttori che nascondono attività. */}
                    {scheda.visibili.map((a) => (
                      <RigaAttivita
                        key={a.id}
                        attivita={a}
                        onDettagli={onDettagli}
                        onDiario={onDiario}
                        onModifica={onModifica}
                      />
                    ))}
                    {/* Se la ricerca ha tenuto solo alcune attività, una nuova sparirebbe subito: niente aggiunta. */}
                    {scheda.intera && (
                      <li>
                        {/* Con "In corso" acceso la nuova attività nasce in corso, così resta visibile. */}
                        <AggiuntaRapida
                          placeholder={soloInCorso ? 'Aggiungi attività in corso' : 'Aggiungi attività'}
                          etichetta={
                            scheda.progetto === null ? 'Nuova attività senza progetto' : `Nuova attività in ${scheda.progetto}`
                          }
                          onCrea={(titolo) =>
                            onCrea({
                              titolo,
                              progetto: scheda.progetto,
                              stato: soloInCorso ? 'in_corso' : 'da_fare',
                            })
                          }
                        />
                      </li>
                    )}
                  </ul>
                </Richiudibile>
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}

/**
 * Il contenuto di una card che si chiude e si apre scorrendo: resta montato e la
 * riga della griglia va da 1fr a 0fr. Taglia ciò che sborda solo da chiuso o in
 * movimento, così aperto lascia uscire l'etichetta dell'avanzamento sopra la prima riga.
 */
function Richiudibile({ chiusa, children }: { chiusa: boolean; children: ReactNode }) {
  const [inMovimento, setInMovimento] = useState(false)
  const [precedente, setPrecedente] = useState(chiusa)
  if (precedente !== chiusa) {
    setPrecedente(chiusa)
    // Senza animazioni non arriva la fine della transizione: niente movimento da aspettare.
    setInMovimento(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  }

  return (
    <div
      className={`grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none ${
        chiusa ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]'
      }`}
      inert={chiusa}
      onTransitionEnd={(e) => {
        if (e.target === e.currentTarget) setInMovimento(false)
      }}
    >
      <div className={`min-h-0 ${chiusa || inMovimento ? 'overflow-hidden' : ''}`}>{children}</div>
    </div>
  )
}

/** Ogni tratto del trascinamento vale un multiplo di questo, come il cursore dell'avanzamento. */
const PASSO_AVANZAMENTO = 5

interface RigaAttivitaProps extends Pick<Props, 'onDettagli' | 'onDiario' | 'onModifica'> {
  attivita: Attivita
}

/**
 * Una riga della card. Tenendo premuto il titolo e trascinando in orizzontale
 * si cambia l'avanzamento: tutta la larghezza della riga vale 100%, a passi
 * del 5%, e si salva al rilascio. Non su un'attività completa, ferma al 100%.
 */
function RigaAttivita({ attivita: a, onDettagli, onDiario, onModifica }: RigaAttivitaProps) {
  const [bozza, setBozza] = useState<number | null>(null)
  const inizio = useRef<{ x: number; valore: number; larghezza: number } | null>(null)
  const ultimaBozza = useRef<number | null>(null)

  const aggiorna = (valore: number | null) => {
    ultimaBozza.current = valore
    setBozza(valore)
  }

  const { ref, gestori, clicDaIgnorare } = usePressioneLunga<HTMLButtonElement>({
    disattiva: a.stato === 'completo',
    onInizio: (x) => {
      const larghezza = ref.current?.closest('li')?.getBoundingClientRect().width ?? 0
      if (larghezza <= 0) return
      inizio.current = { x, valore: a.avanzamento, larghezza }
      aggiorna(a.avanzamento)
    },
    onMuovi: (e) => {
      const i = inizio.current
      if (!i) return
      const grezzo = i.valore + ((e.clientX - i.x) / i.larghezza) * 100
      const passo = Math.round(grezzo / PASSO_AVANZAMENTO) * PASSO_AVANZAMENTO
      // Finché il dito non si sposta davvero resta il valore di partenza, anche se non è un multiplo di 5.
      aggiorna(Math.abs(e.clientX - i.x) < 4 ? i.valore : Math.min(100, Math.max(0, passo)))
    },
    onRilascia: () => {
      const valore = ultimaBozza.current
      inizio.current = null
      aggiorna(null)
      if (valore !== null && valore !== a.avanzamento) onModifica(a, { avanzamento: valore })
    },
    onAnnulla: () => {
      inizio.current = null
      aggiorna(null)
    },
  })

  const avanzamento = bozza ?? a.avanzamento

  return (
    // Un'attività che cambia stato si sposta nella card, con un'animazione breve.
    <li className="animate-entra relative flex items-center gap-1 pr-2 pl-1.5">
      {/* Il bordo sotto la riga è l'avanzamento: copre la linea divisoria, sparisce al 100% (non mentre si trascina). */}
      {(avanzamento < 100 || bozza !== null) && (
        <span
          className={`pointer-events-none absolute -bottom-px left-0 z-1 bg-salvia ${
            bozza === null ? 'h-0.5 transition-[width] duration-200 motion-reduce:transition-none' : 'h-1'
          }`}
          style={{ width: `${avanzamento}%` }}
          aria-hidden="true"
        />
      )}
      {bozza !== null && (
        <span
          className="pointer-events-none absolute -top-7 z-10 -translate-x-1/2 rounded-md bg-salvia-scura px-1.5 py-0.5 text-xs font-semibold text-panna shadow"
          style={{ left: `clamp(1.5rem, ${bozza}%, 100% - 1.5rem)` }}
          role="status"
        >
          {bozza}%
        </span>
      )}
      {/* Tocco: stato successivo; pressione lunga: menu degli stati. Completo chiede conferma. */}
      <PulsanteStato stato={a.stato} onScegli={(stato) => onModifica(a, { stato })} />
      {/* Il resto della riga apre i dettagli, tranne il pulsante del diario. */}
      <button
        ref={ref}
        type="button"
        title={a.stato === 'completo' ? 'Dettagli' : "Dettagli (tieni premuto e trascina per l'avanzamento)"}
        className="flex min-w-0 flex-1 touch-manipulation items-center self-stretch rounded-lg px-1 py-1.5 text-left select-none [-webkit-touch-callout:none] hover:bg-fondo active:bg-bordo"
        {...gestori}
        // Android apre il menu contestuale con la pressione lunga, interrompendo il trascinamento.
        onContextMenu={(e) => {
          if (a.stato !== 'completo') e.preventDefault()
        }}
        onClick={() => {
          if (!clicDaIgnorare()) onDettagli(a)
        }}
      >
        {/* Completa: grigia e barrata. I pezzi del titolo sono flex item, quindi la riga va su ognuno. */}
        <span
          className={`min-w-0 flex-1 break-words ${a.stato === 'completo' ? 'text-testo-tenue [&_span]:line-through' : ''}`}
        >
          <TitoloConTag titolo={a.titolo} />
        </span>
      </button>
      <PulsanteDiario pieno={a.ha_diario} onApri={() => onDiario(a)} />
    </li>
  )
}

interface InterruttoreProps {
  etichetta: string
  icona: LucideIcon
  acceso: boolean
  onCambia: (acceso: boolean) => void
  /** Un altro interruttore ha la precedenza: questo resta com'è ma non conta, e si mostra attenuato. */
  ignorato?: boolean
}

/** Un interruttore on/off a pillola: pieno salvia chiaro quando è acceso. */
export function Interruttore({ etichetta, icona: Icona, acceso, onCambia, ignorato = false }: InterruttoreProps) {
  return (
    <button
      type="button"
      aria-pressed={acceso}
      disabled={ignorato}
      title={ignorato ? `Non conta finché "In corso" è acceso` : undefined}
      className={`flex min-h-8 items-center gap-1.5 rounded-full border px-3 text-sm disabled:opacity-50 ${
        acceso
          ? 'border-transparent bg-pastello font-semibold text-salvia-scura'
          : 'border-bordo bg-white text-testo-tenue enabled:hover:bg-fondo'
      }`}
      onClick={() => onCambia(!acceso)}
    >
      <Icona className="size-4" aria-hidden="true" />
      {etichetta}
    </button>
  )
}
