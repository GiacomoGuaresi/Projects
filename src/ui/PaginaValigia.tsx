import { useEffect, useRef, useState, type ReactNode } from 'react'
import { EyeOff, Luggage, MapPin, PartyPopper, RotateCcw, X, Check } from 'lucide-react'
import {
  caselle,
  ETICHETTA_EXTRA_MAX,
  etichettaExtra,
  extraDaPrendere,
  listaPerViaggio,
  numeroExtra,
  opzioniAttive,
  senzaLuogo,
  type Casella,
  type CategoriaDaPrendere,
  type Di,
  type Opzione,
  type TipoViaggio,
  type Viaggio,
  type VoceDaPrendere,
  type VoceExtra,
} from '../dominio/valigia'
import { AggiuntaRapida } from './AggiuntaRapida'
import type { Stagione } from '../dominio/ambiente'
import { Conferma } from './Conferma'
import { infoOpzioni, infoStagioni, infoTipi } from './infoValigia'
import { infoPersone } from './Persona'
import { Interruttore } from './Dashboard'
import { useInterruttore } from './preferenze'
import { useValigia } from './useValigia'
import { CardMeteo } from './valigia/CardMeteo'
import { WizardValigia } from './valigia/WizardValigia'

/** Quanto resta in vista una voce appena presa con "Nascondi prese", prima di richiudersi. */
const ATTESA_USCITA = 650
/** Quanto dura il richiudersi di una riga (animate-richiudi). */
const DURATA_USCITA = 320

/** Nome, sigla e colori delle caselle, come il pulsante dello stato: solo il fondo, chiaro da vuota e pieno da presa. */
const infoCaselle: Record<
  Casella['persona'],
  { nome: string; sigla: string; vuota: string; presa: string; pallino: string }
> = {
  ...infoPersone,
  comune: {
    nome: 'Comuni',
    sigla: 'Com',
    vuota: 'bg-comune-chiaro text-tag-giallo-testo',
    presa: 'bg-comune text-white',
    pallino: 'bg-comune',
  },
}

/** Le scelte di "di chi è" per una voce aggiunta, la prima è il predefinito. */
const sceltaDi: { di: Di; etichetta: string }[] = [
  { di: 'entrambi', etichetta: 'Tutti e due' },
  { di: 'jack', etichetta: 'Jack' },
  { di: 'ale', etichetta: 'Ale' },
  { di: 'comune', etichetta: 'Comune' },
]

/**
 * La pagina Valigia (doc/08-interfaccia.md, "Valigia"), in due passi: prima
 * il wizard di domande (WizardValigia), poi la lista da spuntare, una card per
 * categoria. In fondo alla lista "Nuova valigia" toglie le spunte e riporta al
 * primo passo. Viaggio e spunte stanno nel database, condivisi in tempo reale
 * tra i telefoni; solo "Nascondi prese" resta nel cookie di ciascuno.
 */
export function PaginaValigia({ onAvviso }: { onAvviso: (messaggio: string) => void }) {
  const { stato, ricarica, cambiaViaggio, segna, prepara, ricomincia, aggiungiExtra, togliExtra } = useValigia(onAvviso)

  if (stato.fase === 'caricamento') return <p className="p-2 text-testo-tenue">Carico la valigia…</p>
  if (stato.fase === 'errore') {
    return (
      <div className="flex flex-col items-start gap-2 p-2" role="alert">
        <p className="text-pericolo">{stato.messaggio}</p>
        <button
          type="button"
          className="min-h-11 rounded-[11px] bg-salvia px-4 font-semibold text-panna hover:bg-salvia-scura"
          onClick={() => void ricarica()}
        >
          Riprova
        </button>
      </div>
    )
  }

  const { viaggio, spunte, inLista, extra } = stato
  // Le voci aggiunte a mano in fondo, in una card sempre presente.
  const lista = [...listaPerViaggio(viaggio), extraDaPrendere(extra)]

  // Passando da un passo all'altro la pagina nuova compare, non salta.
  return inLista ? (
    <div key="lista" className="animate-compari">
    <PassoLista
      viaggio={viaggio}
      lista={lista}
      spunte={spunte}
      extra={extra}
      onSegna={segna}
      onCambiaViaggio={cambiaViaggio}
      onAggiungiExtra={aggiungiExtra}
      onTogliExtra={togliExtra}
      onRicomincia={ricomincia}
    />
    </div>
  ) : (
    <div key="wizard" className="animate-compari">
      <WizardValigia viaggio={viaggio} lista={lista} onCambia={cambiaViaggio} onPrepara={prepara} />
    </div>
  )
}

/**
 * Vero solo dal momento in cui `valore` diventa vero, non se lo era già
 * all'apertura: per far partire un'animazione a un cambio, e non a ogni
 * caricamento.
 */
function useAppenaAcceso(valore: boolean): boolean {
  const [prima, setPrima] = useState(valore)
  const [acceso, setAcceso] = useState(false)
  if (prima !== valore) {
    setPrima(valore)
    setAcceso(valore)
  }
  return acceso
}

interface PassoListaProps {
  viaggio: Viaggio
  lista: readonly CategoriaDaPrendere[]
  spunte: ReadonlySet<string>
  extra: readonly VoceExtra[]
  onSegna: (chiave: string, presa: boolean) => void
  onCambiaViaggio: (viaggio: Viaggio) => void
  onAggiungiExtra: (etichetta: string, di: Di) => Promise<void>
  onTogliExtra: (voce: VoceExtra) => void
  onRicomincia: () => void
}

/**
 * Secondo passo: in cima il riepilogo del viaggio, l'avanzamento e la legenda;
 * poi le card delle categorie; in fondo "Nuova valigia", con conferma.
 */
function PassoLista({
  viaggio,
  lista,
  spunte,
  extra,
  onSegna,
  onCambiaViaggio,
  onAggiungiExtra,
  onTogliExtra,
  onRicomincia,
}: PassoListaProps) {
  const [nascondiPrese, setNascondiPrese] = useInterruttore('projects_valigia_nascondi', false)
  const [conferma, setConferma] = useState(false)

  const togli = (id: string) => {
    const voce = extra.find((v) => v.id === numeroExtra(id))
    if (voce) onTogliExtra(voce)
  }

  // Si conta per casella: una voce di tutti e due vale due spunte.
  const tutte = lista.flatMap((c) => c.voci.flatMap(caselle))
  const totale = tutte.length
  const prese = tutte.filter((k) => spunte.has(k.chiave)).length
  const pronta = totale > 0 && prese === totale
  const appenaPronta = useAppenaAcceso(pronta)
  const conteggi = (['jack', 'ale', 'comune'] as const).map((persona) => {
    const sue = tutte.filter((k) => k.persona === persona)
    return {
      persona,
      prese: sue.filter((k) => spunte.has(k.chiave)).length,
      totale: sue.length,
    }
  })

  return (
    <div className="flex flex-col gap-3">
      <h2 className="flex items-baseline gap-2 px-1 text-lg font-semibold">
        Valigia{' '}
        <span
          // Il conteggio schiocca a ogni spunta.
          key={prese}
          className="animate-schiocco inline-block text-sm font-normal text-testo-tenue tabular-nums"
          title="Caselle spuntate sul totale"
        >
          {prese}/{totale}
        </span>
      </h2>

      <section
        className="animate-entra flex flex-col gap-3 rounded-[11px] border border-bordo bg-white p-3"
        aria-label="Il viaggio"
      >
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-semibold">{viaggio.giorni === 1 ? '1 giorno' : `${viaggio.giorni} giorni`}</span>
          {viaggio.luogo && (
            <span className="flex items-center gap-1 font-semibold">
              <MapPin className="size-4 text-salvia" aria-hidden="true" />
              {viaggio.luogo.nome}
            </span>
          )}
          <StagioneViaggio stagione={viaggio.stagione} />
          {[...viaggio.tipi.map((t) => infoTipi[t]), ...opzioniAttive(viaggio).map((o) => infoOpzioni[o])].map(
            ({ etichetta, icona: Icona }) => (
              <span key={etichetta} className="flex items-center gap-1 text-testo-tenue">
                <Icona className="size-4" aria-hidden="true" />
                {etichetta}
              </span>
            ),
          )}
        </p>
        <div className="flex items-center gap-3">
          <div
            className="h-2 flex-1 overflow-hidden rounded-full bg-bordo"
            role="progressbar"
            aria-label="Voci prese"
            aria-valuemin={0}
            aria-valuemax={totale}
            aria-valuenow={prese}
          >
            <div
              className={`h-full rounded-full transition-[width,background-color] duration-500 ease-out ${pronta ? 'bg-completo' : 'bg-salvia'}`}
              style={{ width: `${totale ? (prese / totale) * 100 : 0}%` }}
            />
          </div>
          <Interruttore etichetta="Nascondi prese" icona={EyeOff} acceso={nascondiPrese} onCambia={setNascondiPrese} />
        </div>
        {/* La legenda dei colori, con quante caselle ha preso ciascuno. */}
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-testo-tenue">
          {conteggi.map(({ persona, prese, totale }) => (
            <li key={persona} className="flex items-center gap-1.5">
              <span className={`size-3 rounded-full ${infoCaselle[persona].pallino}`} aria-hidden="true" />
              <span className="font-semibold text-testo">{infoCaselle[persona].nome}</span>
              <span key={prese} className={`tabular-nums ${prese === totale && totale > 0 ? 'font-semibold text-completo' : ''}`}>
                {prese}/{totale}
              </span>
            </li>
          ))}
        </ul>
        {pronta && <ValigiaPronta festa={appenaPronta} />}
      </section>

      <CardMeteo
        luogo={viaggio.luogo}
        giorni={viaggio.giorni}
        onCambiaLuogo={(luogo) => onCambiaViaggio(luogo ? { ...viaggio, luogo } : senzaLuogo(viaggio))}
      />

      <div className="columns-1 gap-3 md:columns-2">
        {lista.map((categoria, i) => (
          <CardCategoria
            key={categoria.id}
            ordine={i}
            categoria={categoria}
            spunte={spunte}
            nascondiPrese={nascondiPrese}
            onSegna={onSegna}
            {...(categoria.id === 'extra' && {
              onTogli: togli,
              piede: <AggiuntaExtra onAggiungi={onAggiungiExtra} />,
            })}
          />
        ))}
      </div>

      <button
        type="button"
        // Molto evidente: largo quanto la lista, pieno e alto, come l'azione principale della pagina.
        className="mt-2 flex min-h-14 w-full items-center justify-center gap-2 rounded-[11px] bg-salvia px-4 text-lg font-semibold text-panna shadow-[0_2px_8px_rgb(46_58_45/0.2)] transition-transform hover:bg-salvia-scura active:scale-[0.98] active:bg-salvia-scura"
        onClick={() => setConferma(true)}
      >
        <RotateCcw className="size-5" aria-hidden="true" />
        Nuova valigia
      </button>

      {conferma && (
        <Conferma
          titolo="Preparare una nuova valigia?"
          conferma="Nuova valigia"
          pericolo
          onAnnulla={() => setConferma(false)}
          onConferma={() => {
            setConferma(false)
            onRicomincia()
            window.scrollTo({ top: 0 })
          }}
        >
          <p>
            Si tolgono tutte le spunte, si cancellano le voci aggiunte e il luogo di questo viaggio e si torna alle
            domande, con le altre risposte di questo viaggio già date.
          </p>
        </Conferma>
      )}
    </div>
  )
}

/** Tutto in valigia: la valigia rimbalza e, appena finita, brillano due scintille. */
function ValigiaPronta({ festa }: { festa: boolean }) {
  return (
    <div className="animate-compari relative flex items-center gap-3 rounded-[11px] bg-pastello px-3 py-2 text-salvia-scura">
      <Luggage className={`size-7 shrink-0 ${festa ? 'animate-rimbalza' : ''}`} aria-hidden="true" />
      <p className="flex-1 font-semibold">Valigia pronta! Buon viaggio.</p>
      {festa && (
        <PartyPopper className="animate-schiocco size-6 shrink-0 text-girasole-scuro" aria-hidden="true" />
      )}
    </div>
  )
}

function StagioneViaggio({ stagione }: { stagione: Stagione }) {
  const { etichetta, icona: Icona } = infoStagioni[stagione]
  return (
    <span className="flex items-center gap-1 text-testo-tenue">
      <Icona className="size-4" aria-hidden="true" />
      {etichetta}
    </span>
  )
}

interface CardCategoriaProps {
  /** La posizione nella lista: le card entrano una dopo l'altra. */
  ordine: number
  categoria: CategoriaDaPrendere
  spunte: ReadonlySet<string>
  nascondiPrese: boolean
  onSegna: (chiave: string, presa: boolean) => void
  /** Solo per le voci aggiunte a mano: il pulsante per toglierne una, a fine riga. */
  onTogli?: (id: string) => void
  /** In fondo alla card, dopo le righe (il campo per aggiungere). */
  piede?: ReactNode
}

/**
 * Le voci di una card che restano in vista per richiudersi con "Nascondi
 * prese": quelle appena prese (dopo un attimo, per vedere la spunta) e,
 * accendendo l'interruttore, tutte le prese (subito). Lo stato si aggiorna
 * mentre si disegna, quando cambiano le prese o l'interruttore, così la riga
 * non sparisce per un fotogramma prima di animarsi.
 */
function useUscite(righe: readonly { voce: VoceDaPrendere; presa: boolean }[], nascondiPrese: boolean) {
  const idPrese = righe.filter((r) => r.presa).map((r) => r.voce.id)
  const firma = `${nascondiPrese}|${idPrese.join(',')}`
  const [vista, setVista] = useState(() => ({
    firma,
    nascondi: nascondiPrese,
    prese: new Set(idPrese),
    /** Le voci che si stanno richiudendo, con quanto aspettare prima. */
    uscite: new Map<string, number>(),
  }))

  let uscite = vista.uscite
  if (vista.firma !== firma) {
    // Le voci che non sono più prese (spunta tolta a metà) restano in vista.
    uscite = new Map([...vista.uscite].filter(([id]) => idPrese.includes(id)))
    if (nascondiPrese && !vista.nascondi) {
      for (const id of idPrese) uscite.set(id, 0)
    } else if (!nascondiPrese) {
      uscite.clear()
    } else {
      for (const id of idPrese) if (!vista.prese.has(id)) uscite.set(id, ATTESA_USCITA)
    }
    setVista({ firma, nascondi: nascondiPrese, prese: new Set(idPrese), uscite })
  }

  const uscita = (id: string) =>
    setVista((v) => {
      const altre = new Map(v.uscite)
      altre.delete(id)
      return { ...v, uscite: altre }
    })

  return { uscite, uscita }
}

/**
 * Una categoria: titolo con le caselle spuntate sul totale e una riga per voce.
 * A sinistra due colonne di caselle, Jack e Ale, allineate tra le righe: una
 * voce di uno solo lascia vuoto il posto dell'altro, una voce comune ha una
 * casella sola, larga quanto le due. Una voce è presa quando lo sono tutte le
 * sue caselle.
 */
function CardCategoria({ ordine, categoria, spunte, nascondiPrese, onSegna, onTogli, piede }: CardCategoriaProps) {
  const righe = categoria.voci.map((voce) => {
    const sue = caselle(voce)
    return {
      voce,
      caselle: sue,
      presa: sue.every((k) => spunte.has(k.chiave)),
    }
  })
  const tutte = righe.flatMap((r) => r.caselle)
  const prese = tutte.filter((k) => spunte.has(k.chiave)).length
  const completa = tutte.length > 0 && prese === tutte.length
  const appenaCompleta = useAppenaAcceso(completa)
  const { uscite, uscita } = useUscite(righe, nascondiPrese)
  const visibili = nascondiPrese ? righe.filter((r) => !r.presa || uscite.has(r.voce.id)) : righe

  // Le righe che compaiono dopo la prima volta (rimesse in vista, aggiunte) si aprono.
  const montata = useRef(false)
  useEffect(() => {
    montata.current = true
  }, [])

  return (
    <section
      className="animate-entra mb-3 break-inside-avoid rounded-[11px] border border-bordo bg-white transition-colors duration-500"
      style={{ animationDelay: `${Math.min(ordine, 10) * 45}ms`, animationFillMode: 'both' }}
    >
      <h3 className="flex min-h-10 items-center gap-2 border-b border-bordo px-3 py-1 font-semibold">
        <span className="min-w-0 flex-1">
          {categoria.titolo}
          <IconeMotivi tipi={categoria.tipi} opzioni={categoria.opzioni} />
        </span>
        {tutte.length > 0 && (
          <span
            className={`inline-flex items-center gap-1 text-sm tabular-nums transition-colors duration-300 ${completa ? 'font-semibold text-completo' : 'font-normal text-testo-tenue'} ${appenaCompleta ? 'animate-schiocco' : ''}`}
          >
            {completa && <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />}
            {prese}/{tutte.length}
          </span>
        )}
      </h3>
      {visibili.length === 0 ? (
        <p className="animate-entra flex items-center gap-1.5 px-3 py-2 text-sm text-testo-tenue">
          {righe.length === 0 ? (
            'Niente di aggiunto.'
          ) : (
            <>
              <Luggage className="animate-rimbalza size-4 text-completo" aria-hidden="true" />
              Tutto in valigia.
            </>
          )}
        </p>
      ) : (
        <ul className="divide-y divide-bordo">
          {visibili.map(({ voce, caselle: sue, presa }) => (
            <RigaVoce
              key={voce.id}
              voce={voce}
              caselle={sue}
              presa={presa}
              spunte={spunte}
              entra={montata.current}
              uscita={nascondiPrese && presa ? uscite.get(voce.id) : undefined}
              onUscita={() => uscita(voce.id)}
              onSegna={onSegna}
              onTogli={onTogli}
            />
          ))}
        </ul>
      )}
      {piede && <div className="border-t border-bordo">{piede}</div>}
    </section>
  )
}

interface RigaVoceProps {
  voce: VoceDaPrendere
  caselle: readonly Casella[]
  presa: boolean
  spunte: ReadonlySet<string>
  /** Se è comparsa dopo il primo disegno della card: allora si apre. */
  entra: boolean
  /** Se si sta per richiudere ("Nascondi prese"), dopo quanti millisecondi. */
  uscita: number | undefined
  onUscita: () => void
  onSegna: (chiave: string, presa: boolean) => void
  onTogli?: (id: string) => void
}

/**
 * Una riga della card. Si apre quando compare e si richiude prima di
 * sparire: dopo `uscita` con "Nascondi prese", subito togliendo una voce
 * aggiunta. La riga è una griglia a una riga che passa da 1fr a 0fr.
 */
function RigaVoce({ voce, caselle: sue, presa, spunte, entra, uscita, onUscita, onSegna, onTogli }: RigaVoceProps) {
  const [apri] = useState(entra)
  const [chiude, setChiude] = useState(false)
  const [tolta, setTolta] = useState(false)
  // Le funzioni cambiano a ogni disegno: i timer usano sempre le ultime.
  const fine = useRef(onUscita)
  const togli = useRef(onTogli)
  useEffect(() => {
    fine.current = onUscita
    togli.current = onTogli
  })

  useEffect(() => {
    if (uscita === undefined) {
      setChiude(false)
      return
    }
    const inizio = window.setTimeout(() => setChiude(true), uscita)
    const termine = window.setTimeout(() => fine.current(), uscita + DURATA_USCITA)
    return () => {
      window.clearTimeout(inizio)
      window.clearTimeout(termine)
    }
  }, [uscita])

  useEffect(() => {
    if (!tolta) return
    const t = window.setTimeout(() => togli.current?.(voce.id), DURATA_USCITA)
    return () => window.clearTimeout(t)
  }, [tolta, voce.id])

  const animazione = chiude || tolta ? 'animate-richiudi' : apri ? 'animate-apri' : ''

  return (
    <li className={`grid grid-rows-[1fr] ${animazione}`}>
      <div className="min-h-0 overflow-hidden">
        <div className="flex min-h-11 w-full items-center gap-2 px-1.5 py-1">
          <div className="grid shrink-0 grid-cols-[repeat(2,--spacing(8))] gap-1">
            {sue.map((casella) => (
              <CasellaVoce
                key={casella.chiave}
                casella={casella}
                etichetta={voce.etichetta}
                presa={spunte.has(casella.chiave)}
                onSegna={(nuova) => onSegna(casella.chiave, nuova)}
              />
            ))}
          </div>
          <span className="min-w-0 flex-1 break-words">
            <span className={`barrabile ${presa ? 'barrata text-testo-tenue' : ''}`}>{voce.etichetta}</span>
            <IconeMotivi tipi={voce.tipi} opzioni={voce.opzioni} />
            {voce.dettaglio && <span className="block text-sm text-testo-tenue">{voce.dettaglio}</span>}
          </span>
          {voce.quantita !== undefined && (
            <span className="shrink-0 pr-1.5 text-sm font-semibold text-testo-tenue">×{voce.quantita}</span>
          )}
          {onTogli && (
            <button
              type="button"
              className="grid size-8 shrink-0 place-items-center rounded-lg text-testo-tenue transition-transform hover:bg-fondo hover:text-pericolo active:scale-90"
              aria-label={`Togli ${voce.etichetta}`}
              title="Togli"
              disabled={tolta}
              onClick={() => setTolta(true)}
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </li>
  )
}

/** Il campo per aggiungere una voce per questo viaggio, con accanto di chi è; la scelta resta per la prossima. */
function AggiuntaExtra({ onAggiungi }: { onAggiungi: (etichetta: string, di: Di) => Promise<void> }) {
  const [di, setDi] = useState<Di>('entrambi')
  return (
    <AggiuntaRapida
      placeholder="Aggiungi qualcosa per questo viaggio"
      etichetta="Nuova voce per questo viaggio"
      lunghezzaMax={ETICHETTA_EXTRA_MAX}
      onCrea={async (testo) => {
        const etichetta = etichettaExtra(testo)
        if (etichetta) await onAggiungi(etichetta, di)
      }}
      accanto={
        <select
          aria-label="Di chi è"
          className="mr-2 min-h-9 shrink-0 rounded-lg border border-bordo bg-white px-2 text-sm focus:outline-2 focus:-outline-offset-1 focus:outline-salvia"
          value={di}
          onChange={(e) => setDi(e.target.value as Di)}
        >
          {sceltaDi.map(({ di, etichetta }) => (
            <option key={di} value={di}>
              {etichetta}
            </option>
          ))}
        </select>
      }
    />
  )
}

/** I simbolini dei tipi di viaggio e delle risposte che hanno fatto comparire una voce o una categoria. */
function IconeMotivi({ tipi, opzioni }: { tipi: readonly TipoViaggio[]; opzioni: readonly Opzione[] }) {
  return [...tipi.map((t) => infoTipi[t]), ...opzioni.map((o) => infoOpzioni[o])].map(({ etichetta, icona: Icona }) => (
    <Icona
      key={etichetta}
      className="ml-1.5 inline size-3.5 align-[-2px] text-testo-tenue"
      aria-label={etichetta}
      role="img"
    >
      <title>{etichetta}</title>
    </Icona>
  ))
}

interface CasellaVoceProps {
  casella: Casella
  etichetta: string
  presa: boolean
  onSegna: (presa: boolean) => void
}

/**
 * Una casella nel colore di chi la spunta, con la sigla (J, A, Com) da vuota e
 * la spunta da presa; quella comune occupa le due colonne. Jack sta a sinistra,
 * Ale a destra. Spuntandola fa uno schiocco e la spunta si disegna.
 */
function CasellaVoce({ casella, etichetta, presa, onSegna }: CasellaVoceProps) {
  const { nome, sigla, vuota, presa: piena } = infoCaselle[casella.persona]
  const appenaPresa = useAppenaAcceso(presa)
  const posto = {
    jack: 'col-start-1',
    ale: 'col-start-2',
    comune: 'col-span-2',
  }[casella.persona]
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={presa}
      aria-label={casella.persona === 'comune' ? etichetta : `${etichetta}, ${nome}`}
      title={nome}
      className={`flex h-8 touch-manipulation items-center justify-center rounded-lg text-xs font-bold transition-[background-color,color,transform] duration-200 active:scale-90 ${posto} ${presa ? piena : vuota} ${presa && appenaPresa ? 'animate-schiocco' : ''}`}
      onClick={() => onSegna(!presa)}
    >
      {presa ? (
        <Check
          className={`size-4 shrink-0 ${appenaPresa ? 'spunta-disegnata' : ''}`}
          strokeWidth={3}
          aria-hidden="true"
        />
      ) : (
        <span aria-hidden="true">{sigla}</span>
      )}
    </button>
  )
}
