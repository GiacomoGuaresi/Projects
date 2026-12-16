import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { ListChecks, Menu, Plus, Trees } from 'lucide-react'
import { avanzamento, chiGuadagna, euro, inFila, VALORI } from '../dominio/premi'
import { cambioProgetto, progettiInUso } from '../dominio/progetto'
import { titoloSenzaTag } from '../dominio/tag'
import type { Attivita, Faccenda, Modifica, NuovaAttivita } from '../dominio/tipi'
import { Avviso } from './Avviso'
import { ChiSono } from './ChiSono'
import { Conferma } from './Conferma'
import { Dashboard } from './Dashboard'
import { Installa } from './Installa'
import { installa, useInstallazione } from './installazione'
import { DialogoProgetto } from './DialogoProgetto'
import { AlberoPiantato } from './foresta/AlberoPiantato'
import { PaginaForesta } from './foresta/PaginaForesta'
import { pianta, useArbusti, useDaVedere } from './foresta/visti'
import { MenuLaterale } from './MenuLaterale'
import { ModaleDettagli, type AzioniAttivita } from './ModaleDettagli'
import { ModaleDiario } from './ModaleDiario'
import { ModaleNuova } from './ModaleNuova'
import { PaginaCestino } from './PaginaCestino'
import { PaginaFaccende } from './PaginaFaccende'
import { PaginaPremi } from './PaginaPremi'
import { Coriandoli } from './premi/Coriandoli'
import { Pallino } from './Pallino'
import { useChiSono } from './preferenze'
import { indirizzi, opzioniSfondo, useRotta } from './rotta'
import { useAttivita, type StatoElenco } from './useAttivita'
import { useFaccende } from './useFaccende'
import { usePremi } from './usePremi'

/**
 * Il guscio dell'app, come Grocery (doc/08-interfaccia.md): intestazione salvia
 * da bordo a bordo con ☰ a sinistra e + a destra, menu laterale, contenuto
 * largo al massimo 1200px. Da 1024px il menu è una colonna fissa e ☰ sparisce.
 *
 * Qui stanno anche i dialoghi che partono dalle righe: conferma di "Completo",
 * "solo questa / tutte" sul progetto. Eliminare sposta nel cestino, senza conferma.
 */
export function App() {
  const rotta = useRotta()
  const [menuAperto, setMenuAperto] = useState(false)
  const [nuovaAperta, setNuovaAperta] = useState(false)
  const [daCompletare, setDaCompletare] = useState<{ attivita: Attivita; modifica: Modifica } | null>(null)
  /** L'attività appena completata: il suo albero cresce sopra la pagina. */
  const [piantata, setPiantata] = useState<{ attivita: Attivita; guadagno: string | null } | null>(null)
  const [io, setIo] = useChiSono()
  /** La domanda "Chi usa questo dispositivo?": da sola finché non si risponde, poi dal menu. */
  const [chiediChi, setChiediChi] = useState(io === null)
  const [cambio, setCambio] = useState<{ attivita: Attivita; da: string; a: string | null; quante: number } | null>(
    null,
  )
  const chiudiMenu = useCallback(() => setMenuAperto(false), [])
  const statoInstallazione = useInstallazione()
  const {
    stato,
    ricarica,
    crea: creaAttivita,
    modifica: salvaModifica,
    rinominaProgetto,
    cestino,
    cestina,
    elimina,
    segnaDiario,
    avviso,
    mostraAvviso,
    chiudiAvviso,
  } = useAttivita()
  const premi = usePremi(mostraAvviso, io)
  const faccende = useFaccende(mostraAvviso, io, premi.ricarica)
  const datiPremi = premi.stato.fase === 'pronto' ? premi.stato.dati : null

  /** Chi completa riceve il guadagno (doc/08, "Premi"): lo scrive il database, qui si dice chi è e si rilegge. */
  const modifica = async (id: number, cambi: Modifica) => {
    await salvaModifica(id, cambi.stato === 'completo' ? { ...cambi, fatta_da: io } : cambi)
    if (cambi.stato) void premi.ricarica()
  }
  const crea = async (nuova: NuovaAttivita) => {
    if (nuova.stato !== 'completo') return creaAttivita(nuova)
    const creata = await creaAttivita({ ...nuova, fatta_da: io })
    void premi.ricarica()
    return creata
  }

  const guadagnoDi = (faccenda: Faccenda) => {
    const persona = chiGuadagna(faccenda.di, io)
    return persona && { persona, importo: VALORI.faccenda }
  }
  /** "+3 € · Saldatore 28 € di 60 €", per la card dell'albero: com'è appena completata, senza aspettare il database. */
  const guadagnoAttivita = (): string | null => {
    if (!io || !datiPremi) return null
    const importo = VALORI.attivita
    const saldo = datiPremi.saldi[io] + importo
    const attuale = inFila(datiPremi.premi, io)[0]
    if (!attuale) return `+${euro(importo)} · hai ${euro(saldo)}`
    const { raggiunto } = avanzamento(saldo, attuale.costo)
    return `+${euro(importo)} · ${attuale.titolo} ${raggiunto ? 'raggiunto! 🎁' : `${euro(saldo)} di ${euro(attuale.costo)}`}`
  }
  const progetti = stato.fase === 'pronto' ? progettiInUso(stato.attivita) : []
  const arbusti = useArbusti(faccende.stato)
  /**
   * Le piante e gli arbusti che cresceranno alla prossima visita della Foresta:
   * il pallino rosso nel menu e sul ☰ (doc/08, "Navigazione"), finché non la si apre.
   */
  const piante = useMemo(() => (stato.fase === 'pronto' ? stato.attivita.map(pianta) : []), [stato])
  const daVedere = useDaVedere(piante, arbusti.quanti)
  // I modali seguono l'attività per id, così mostrano sempre la versione aggiornata.
  const [diarioDi, setDiarioDi] = useState<number | null>(null)
  const [dettagliDi, setDettagliDi] = useState<number | null>(null)
  const trova = (id: number | null) =>
    stato.fase === 'pronto' && id !== null ? (stato.attivita.find((a) => a.id === id) ?? null) : null
  const diarioAperto = trova(diarioDi)
  const dettagliAperti = trova(dettagliDi)

  const azioni: AzioniAttivita = {
    /** Passare a "Completo" chiede conferma; il resto si salva subito. */
    modifica: (attivita, cambi) => {
      if (cambi.stato === 'completo' && attivita.stato !== 'completo') {
        setDaCompletare({ attivita, modifica: cambi })
      } else {
        void modifica(attivita.id, cambi)
      }
    },
    /** Salva subito, oppure chiede "solo questa / tutte" (doc/08, "Cambio del progetto"). */
    cambiaProgetto: (attivita, testo) => {
      const esito = cambioProgetto(attivita.progetto, testo, progetti)
      if (esito.tipo === 'salva') void modifica(attivita.id, { progetto: esito.progetto })
      if (esito.tipo === 'chiedi') setCambio({ attivita, da: esito.da, a: esito.a, quante: esito.quante })
    },
    /** Si recupera dal cestino per 30 giorni (doc/08, "Cestino"). */
    elimina: (attivita) => {
      void cestina(attivita.id, true)
      if (dettagliDi === attivita.id) setDettagliDi(null)
      mostraAvviso('🗑️ Spostata nel cestino')
    },
    apriDiario: (attivita) => setDiarioDi(attivita.id),
  }

  // La foto per lo sfondo dei dispositivi (doc/08, "Foresta"): solo la scena, a tutto schermo.
  const sfondo = rotta === 'foresta' ? opzioniSfondo() : null
  if (sfondo) {
    return (
      <ConAttivita stato={stato} onRiprova={ricarica}>
        {(attivita) => <PaginaForesta attivita={attivita} arbusti={arbusti} sfondo={sfondo} />}
      </ConAttivita>
    )
  }

  return (
    <div className="sfondo-casa flex min-h-dvh flex-col lg:grid lg:grid-cols-[256px_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
      <header className="sticky top-0 z-1 flex items-center gap-1 border-b border-salvia-scura bg-salvia pt-[env(safe-area-inset-top)] pr-2 pl-1 text-white lg:col-span-full lg:min-h-11 lg:pl-3">
        <button
          className="relative grid size-11 place-items-center rounded-[11px] active:bg-salvia-scura lg:hidden"
          type="button"
          aria-label={daVedere > 0 ? `Apri il menu: ${daVedere} piante nuove nella foresta` : 'Apri il menu'}
          aria-expanded={menuAperto}
          aria-controls="menu"
          onClick={() => setMenuAperto(true)}
        >
          <Menu className="size-[22px]" aria-hidden="true" />
          {daVedere > 0 && <Pallino numero={daVedere} className="absolute top-1 right-0.5" />}
        </button>
        <ListChecks className="size-[22px] shrink-0 text-girasole" aria-hidden="true" />
        <h1 className="ml-1 text-lg font-semibold tracking-[0.01em]">Projects</h1>
        {/* Sulla Foresta ci si è già: il pulsante sparisce. */}
        {rotta !== 'foresta' && (
          <a
            href={indirizzi.foresta}
            className="ml-auto flex min-h-9 items-center gap-1.5 rounded-[11px] px-2.5 font-semibold hover:bg-salvia-scura active:bg-salvia-scura"
            aria-label="Vai alla foresta"
          >
            <Trees className="size-[22px]" aria-hidden="true" />
            <span className="hidden lg:inline">Vai alla foresta</span>
          </a>
        )}
        <button
          className={`${rotta === 'foresta' ? 'ml-auto ' : ''}flex min-h-9 items-center gap-1.5 rounded-[11px] px-2.5 font-semibold hover:bg-salvia-scura active:bg-salvia-scura`}
          type="button"
          aria-label="Nuova attività"
          onClick={() => setNuovaAperta(true)}
        >
          <Plus className="size-[22px]" aria-hidden="true" />
          <span className="hidden lg:inline">Nuova attività</span>
        </button>
      </header>
      <MenuLaterale
        aperto={menuAperto}
        corrente={rotta}
        avvisi={{ foresta: daVedere }}
        onChiudi={chiudiMenu}
        onNuova={() => {
          setMenuAperto(false)
          setNuovaAperta(true)
        }}
        io={io}
        onChiSono={() => {
          setMenuAperto(false)
          setChiediChi(true)
        }}
        onInstalla={
          statoInstallazione === 'installata'
            ? undefined
            : () => {
                setMenuAperto(false)
                // Con il prompt del browser basta un tocco; altrimenti le istruzioni.
                if (statoInstallazione === 'pronta') void installa()
                else window.location.hash = indirizzi.installa
              }
        }
      />
      <main
        className={
          // La Foresta va da bordo a bordo: niente margini né larghezza massima.
          rotta === 'foresta'
            ? 'min-w-0 flex-1 lg:col-start-2'
            : 'mx-auto w-full max-w-[1200px] flex-1 p-3 pb-[calc(12px+env(safe-area-inset-bottom))] lg:col-start-2'
        }
      >
        {rotta === 'dashboard' && (
          <ConAttivita stato={stato} onRiprova={ricarica}>
            {(attivita) => (
              <Dashboard
                attivita={attivita}
                faccende={faccende}
                guadagnoDi={guadagnoDi}
                premio={io && datiPremi ? { dati: datiPremi, io } : null}
                onDettagli={(a) => setDettagliDi(a.id)}
                onDiario={azioni.apriDiario}
                onModifica={azioni.modifica}
                onCrea={crea}
              />
            )}
          </ConAttivita>
        )}
        {rotta === 'faccende' && <PaginaFaccende faccende={faccende} guadagnoDi={guadagnoDi} onAvviso={mostraAvviso} />}
        {rotta === 'premi' && <PaginaPremi premi={premi} io={io} />}
        {rotta === 'foresta' && (
          <ConAttivita stato={stato} onRiprova={ricarica}>
            {(attivita) => <PaginaForesta attivita={attivita} arbusti={arbusti} />}
          </ConAttivita>
        )}
        {rotta === 'cestino' && (
          <ConAttivita stato={stato} onRiprova={ricarica}>
            {() => (
              <PaginaCestino
                cestino={cestino}
                onRipristina={(a) => {
                  void cestina(a.id, false)
                  mostraAvviso('Attività ripristinata')
                }}
                onElimina={(ids) => void elimina(ids)}
              />
            )}
          </ConAttivita>
        )}
        {rotta === 'installa' && <Installa stato={statoInstallazione} />}
      </main>
      {nuovaAperta && <ModaleNuova progetti={progetti} onCrea={crea} onChiudi={() => setNuovaAperta(false)} />}
      {/* Diario e conferme si aprono dopo, quindi sopra i dettagli. */}
      {dettagliAperti && (
        <ModaleDettagli
          key={dettagliAperti.id}
          attivita={dettagliAperti}
          progetti={progetti}
          azioni={azioni}
          onChiudi={() => setDettagliDi(null)}
        />
      )}
      {daCompletare && (
        <Conferma
          titolo="Attività completa?"
          conferma="Completa"
          onAnnulla={() => setDaCompletare(null)}
          onConferma={() => {
            void modifica(daCompletare.attivita.id, daCompletare.modifica)
            // La Foresta (doc/08): ogni attività completata pianta un albero, e lo si vede crescere.
            setPiantata({ attivita: daCompletare.attivita, guadagno: guadagnoAttivita() })
            setDaCompletare(null)
          }}
        >
          <p>
            Segnare <strong>{titoloSenzaTag(daCompletare.attivita.titolo) || daCompletare.attivita.titolo}</strong>{' '}
            come completa? L'avanzamento va al 100%.
          </p>
        </Conferma>
      )}
      {piantata && (
        <AlberoPiantato
          key={piantata.attivita.id}
          attivita={piantata.attivita}
          guadagno={piantata.guadagno}
          tutte={stato.fase === 'pronto' ? stato.attivita : []}
          onChiudi={() => setPiantata(null)}
        />
      )}
      {cambio && (
        <DialogoProgetto
          da={cambio.da}
          a={cambio.a}
          quante={cambio.quante}
          onAnnulla={() => setCambio(null)}
          onSoloQuesta={() => {
            void modifica(cambio.attivita.id, { progetto: cambio.a })
            setCambio(null)
          }}
          onTutte={() => {
            void rinominaProgetto(cambio.da, cambio.a)
            setCambio(null)
          }}
        />
      )}
      {diarioAperto && (
        <ModaleDiario
          key={diarioAperto.id}
          attivita={diarioAperto}
          onDiarioCambiato={(haVoci) => segnaDiario(diarioAperto.id, haVoci)}
          onChiudi={() => setDiarioDi(null)}
        />
      )}
      {chiediChi && (
        <ChiSono
          io={io}
          onScegli={(persona) => {
            setIo(persona)
            setChiediChi(false)
          }}
          onChiudi={() => setChiediChi(false)}
        />
      )}
      {avviso && <Avviso messaggio={avviso} onChiudi={chiudiAvviso} />}
      {premi.traguardo && (
        <Coriandoli
          piccola
          emoji={premi.traguardo.emoji}
          titolo={`Puoi comprare: ${premi.traguardo.titolo}`}
          sotto="Hai messo da parte tutta la cifra"
          onFine={premi.chiudiTraguardo}
        />
      )}
    </div>
  )
}

interface ConAttivitaProps {
  stato: StatoElenco
  onRiprova: () => void
  children: (attivita: Attivita[]) => ReactNode
}

/** Caricamento ed errore, uguali per ogni pagina; poi la pagina con le attività. */
function ConAttivita({ stato, onRiprova, children }: ConAttivitaProps) {
  if (stato.fase === 'caricamento') return <p className="p-2 text-testo-tenue">Carico le attività…</p>
  if (stato.fase === 'errore') {
    return (
      <div className="flex flex-col items-start gap-2 p-2" role="alert">
        <p className="text-pericolo">{stato.messaggio}</p>
        <button
          type="button"
          className="min-h-11 rounded-[11px] bg-salvia px-4 font-semibold text-panna hover:bg-salvia-scura"
          onClick={onRiprova}
        >
          Riprova
        </button>
      </div>
    )
  }
  return children(stato.attivita)
}
