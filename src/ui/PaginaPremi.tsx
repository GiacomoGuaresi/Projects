import { useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, ChevronDown, Gift, Pencil, Sparkles, Star, Trash2, TreePine } from 'lucide-react'
import { altra, type Persona } from '../dominio/persone'
import {
  ULTIMI_GUADAGNI,
  avanzamento,
  emojiDi,
  euro,
  guadagnatoOggi,
  inFila,
  mancaInLavoro,
  mancaPerOgnuno,
  presi,
  sposta,
} from '../dominio/premi'
import type { DatiPremi, Guadagno, Premio } from '../dominio/tipi'
import { Conferma } from './Conferma'
import { infoPersone } from './Persona'
import { Coriandoli } from './premi/Coriandoli'
import { ModaleExtra, ModalePremio, NuovoPremio, primario } from './premi/Moduli'
import { Moneta } from './premi/Moneta'
import { Salvadanaio } from './premi/Salvadanaio'
import { useContatore } from './premi/useContatore'
import { useScivola } from './premi/useScivola'
import { BarraPremio } from './RigaPremio'
import type { usePremi } from './usePremi'

type Premi = ReturnType<typeof usePremi>

const icona =
  'grid size-9 shrink-0 place-items-center rounded-lg text-testo-tenue hover:bg-fondo disabled:opacity-30'
const etichetta = 'text-xs font-semibold tracking-wide text-testo-tenue uppercase'

const giorno = (data: string) => new Date(data).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })
const quante = (n: number, una: string, tante: string) => `${n} ${n === 1 ? una : tante}`

/**
 * La pagina Premi (doc/08-interfaccia.md, "Premi"): una colonna a testa, prima
 * la propria, con il barattolo, il premio attuale e il percorso di quelli dopo.
 */
export function PaginaPremi({ premi, io }: { premi: Premi; io: Persona | null }) {
  const { stato } = premi
  const prima = io ?? 'jack'
  return (
    <div className="flex flex-col gap-3">
      <h2 className="px-1 text-lg font-semibold">Premi</h2>
      {stato.fase === 'caricamento' && <p className="p-2 text-testo-tenue">Carico i premi…</p>}
      {stato.fase === 'errore' && (
        <div className="flex flex-col items-start gap-2 p-2" role="alert">
          <p className="text-pericolo">{stato.messaggio}</p>
          <button type="button" className={primario} onClick={() => void premi.ricarica()}>
            Riprova
          </button>
        </div>
      )}
      {stato.fase === 'pronto' && (
        <div className="grid items-start gap-3 lg:grid-cols-2">
          {[prima, altra(prima)].map((p) => (
            <Colonna key={p} persona={p} dati={stato.dati} premi={premi} />
          ))}
        </div>
      )}
    </div>
  )
}

function Colonna({ persona, dati, premi }: { persona: Persona; dati: DatiPremi; premi: Premi }) {
  const { nome, vuota, sfumatura } = infoPersone[persona]
  const saldo = dati.saldi[persona]
  const fila = inFila(dati.premi, persona)
  const manca = mancaPerOgnuno(fila, saldo)
  const comprati = presi(dati.premi, persona)
  const guadagni = dati.guadagni.filter((g) => g.persona === persona)
  const oggi = guadagnatoOggi(guadagni, ULTIMI_GUADAGNI, new Date())
  const attuale = fila[0]
  const passo = attuale && avanzamento(saldo, attuale.costo)
  const contato = useContatore(saldo)
  const scivola = useScivola()
  const [daComprare, setDaComprare] = useState<Premio | null>(null)
  const [daModificare, setDaModificare] = useState<Premio | null>(null)
  const [daRimettere, setDaRimettere] = useState<Premio | null>(null)
  const [daTogliere, setDaTogliere] = useState<Guadagno | null>(null)
  const [extra, setExtra] = useState(false)
  const [festa, setFesta] = useState<Premio | null>(null)

  const muovi = (p: Premio, verso: -1 | 1) => void premi.riordina(sposta(fila, p.id, verso))

  return (
    <section
      aria-label={`Premi di ${nome}`}
      className="animate-entra min-w-0 overflow-hidden rounded-2xl border border-bordo bg-white shadow-sm"
    >
      {/* Il barattolo e il saldo. */}
      <header className={`flex items-center gap-3 py-3 pr-3 pl-4 text-white ${sfumatura}`}>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold tracking-wide uppercase opacity-90">{nome}</h3>
          <p className="text-4xl leading-tight font-bold tabular-nums" title="Guadagnato meno speso">
            {euro(contato)}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="min-h-9 rounded-full bg-white/20 px-3.5 text-sm font-semibold hover:bg-white/30"
              aria-label={`Aggiungi o togli credito a ${nome}`}
              onClick={() => setExtra(true)}
            >
              ± Extra
            </button>
            {oggi !== null && oggi !== 0 && (
              <span className="text-sm tabular-nums opacity-90">
                oggi {oggi > 0 ? '+' : ''}
                {euro(oggi)}
              </span>
            )}
          </div>
        </div>
        <Salvadanaio className="h-24 w-20 shrink-0" percento={passo ? passo.percento : saldo > 0 ? 100 : 0} raggiunto={passo?.raggiunto} />
      </header>

      {/* Il premio attuale, in grande. */}
      {attuale && passo ? (
        <div
          className={`m-3 flex flex-col gap-3 rounded-xl border p-3 ${
            passo.raggiunto ? 'animate-brillio border-oro bg-oro-chiaro' : 'border-bordo bg-fondo/70'
          }`}
        >
          <div className="flex items-center gap-3">
            <span
              className={`grid size-14 shrink-0 place-items-center rounded-full text-3xl leading-none ${
                passo.raggiunto ? 'animate-saltella bg-white' : vuota
              }`}
              aria-hidden="true"
            >
              {emojiDi(attuale)}
            </span>
            <div className="min-w-0 flex-1">
              <p className={etichetta}>{passo.raggiunto ? 'Te lo sei guadagnato' : 'Prossimo premio'}</p>
              <p className="text-lg leading-tight font-semibold break-words">{attuale.titolo}</p>
            </div>
            <button type="button" className={icona} aria-label={`Modifica ${attuale.titolo}`} onClick={() => setDaModificare(attuale)}>
              <Pencil className="size-4" aria-hidden="true" />
            </button>
          </div>
          <BarraPremio persona={persona} percento={passo.percento} nome={`Verso ${attuale.titolo}`} grande />
          {passo.raggiunto ? (
            <button
              type="button"
              className="animate-richiamo flex min-h-12 items-center justify-center gap-2 rounded-[11px] bg-girasole px-4 text-base font-bold text-testo shadow-sm hover:brightness-95"
              onClick={() => setDaComprare(attuale)}
            >
              <Gift className="size-5" aria-hidden="true" />
              Comprato!
            </button>
          ) : (
            <div className="flex flex-col gap-0.5">
              <p className="flex items-baseline justify-between gap-2 tabular-nums">
                <span>
                  <strong className="text-base">{euro(saldo)}</strong> di {euro(attuale.costo)}
                </span>
                <span className="font-semibold">{passo.percento}%</span>
              </p>
              <p className="text-sm text-testo-tenue">
                {passo.manca === 1 ? 'Manca' : 'Mancano'} {euro(passo.manca)}:{' '}
                {quante(mancaInLavoro(passo.manca).faccende, 'faccenda', 'faccende')}, oppure{' '}
                {quante(mancaInLavoro(passo.manca).attivita, 'attività', 'attività')}
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-1 px-4 pt-6 pb-3 text-center">
          <span className="animate-dondola text-5xl leading-none" aria-hidden="true">
            🎁
          </span>
          <p className="mt-2 text-base font-semibold">Cosa ti regali per primo?</p>
          <p className="text-testo-tenue">Scrivi qui sotto il premio e quanto costa, circa.</p>
        </div>
      )}

      {/* Il percorso: i premi dopo, uniti da un sentiero, e in fondo il posto per il prossimo. */}
      <div className="relative">
        <span className="absolute top-0 bottom-6 left-[31px] border-l-2 border-dashed border-bordo" aria-hidden="true" />
        {fila.length > 1 && <p className={`${etichetta} relative bg-white pt-1 pb-1.5 pl-3`}>Poi</p>}
        <ol>
          {fila.slice(1).map((p, i) => (
            <li key={p.id} ref={scivola(p.id)} className="relative flex min-h-11 items-center gap-3 py-1.5 pr-1.5 pl-3">
              <span
                className="grid size-10 shrink-0 place-items-center rounded-full border-2 border-bordo bg-white text-xl leading-none"
                aria-hidden="true"
              >
                {emojiDi(p)}
              </span>
              <span className="min-w-0 flex-1 break-words">
                {p.titolo}
                <span className="block text-sm text-testo-tenue tabular-nums">
                  {euro(p.costo)}
                  {manca[i + 1] > 0 && ` · tra ${euro(manca[i + 1])}`}
                </span>
              </span>
              <button type="button" className={icona} aria-label={`Sposta prima ${p.titolo}`} onClick={() => muovi(p, -1)}>
                <ArrowUp className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                className={icona}
                aria-label={`Sposta dopo ${p.titolo}`}
                disabled={i === fila.length - 2}
                onClick={() => muovi(p, 1)}
              >
                <ArrowDown className="size-4" aria-hidden="true" />
              </button>
              <button type="button" className={icona} aria-label={`Modifica ${p.titolo}`} onClick={() => setDaModificare(p)}>
                <Pencil className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ol>
        <NuovoPremio
          nome={nome}
          onCrea={(titolo, costo, emoji) =>
            premi.crea({ persona, titolo, costo, emoji, ordine: Math.max(0, ...fila.map((p) => p.ordine)) + 1 })
          }
        />
      </div>

      {/* La bacheca dei premi presi: toccandone uno lo si rimette in fila. */}
      {comprati.length > 0 && (
        <div className="border-t border-bordo px-3 pt-2.5 pb-3">
          <p className={etichetta}>🏆 Già presi ({comprati.length})</p>
          <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {comprati.map((p) => (
              <li key={p.id} className="min-w-0">
                <button
                  type="button"
                  className="flex w-full flex-col items-center gap-1 rounded-xl p-1.5 text-center hover:bg-fondo"
                  aria-label={`${p.titolo}, preso il ${giorno(p.acquistato_il!)} a ${euro(p.pagato!)}. Rimetti in fila`}
                  onClick={() => setDaRimettere(p)}
                >
                  <span className="grid size-12 place-items-center rounded-full border-2 border-oro bg-oro-chiaro text-2xl leading-none shadow-sm">
                    {emojiDi(p)}
                  </span>
                  <span className="w-full truncate text-sm leading-tight font-semibold">{p.titolo}</span>
                  <span className="text-xs text-testo-tenue tabular-nums">
                    {giorno(p.acquistato_il!)} · {euro(p.pagato!)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {guadagni.length > 0 && (
        <Elenco titolo="Ultimi guadagni">
          {guadagni.map((g) => (
            <RigaGuadagno key={g.id} guadagno={g} onTogli={() => setDaTogliere(g)} />
          ))}
        </Elenco>
      )}

      {daComprare && (
        <ModalePremio
          titolo={`Comprato: ${daComprare.titolo}`}
          conferma="Comprato!"
          aiuto="Scrivi quanto l'hai pagato davvero: si scala dal saldo, e quello che avanza va al prossimo premio."
          etichettaCosto="Prezzo pagato"
          premio={daComprare}
          ancheZero
          onChiudi={() => setDaComprare(null)}
          onSalva={async (_, pagato) => {
            const fatto = await premi.acquista(daComprare.id, pagato)
            if (fatto) setFesta(daComprare)
            return fatto
          }}
        />
      )}
      {daModificare && (
        <ModalePremio
          titolo="Modifica premio"
          conferma="Salva"
          etichettaCosto="Prezzo, circa"
          premio={daModificare}
          conTitolo
          onChiudi={() => setDaModificare(null)}
          onSalva={(titolo, costo, emoji) => premi.modifica(daModificare.id, { titolo, costo, emoji })}
          onElimina={() => premi.elimina(daModificare.id)}
        />
      )}
      {daRimettere && (
        <Conferma
          titolo={`Rimettere in fila ${daRimettere.titolo}?`}
          conferma="Rimetti in fila"
          onAnnulla={() => setDaRimettere(null)}
          onConferma={() => {
            void premi.rimetti(daRimettere.id)
            setDaRimettere(null)
          }}
        >
          <p>
            Torna tra i premi da comprare, e {euro(daRimettere.pagato!)} tornano nel saldo di {nome}.
          </p>
        </Conferma>
      )}
      {daTogliere && (
        <Conferma
          titolo="Eliminare questo extra?"
          conferma="Elimina"
          pericolo
          onAnnulla={() => setDaTogliere(null)}
          onConferma={() => {
            void premi.eliminaExtra(daTogliere.id)
            setDaTogliere(null)
          }}
        >
          <p>
            «{daTogliere.titolo}», {importoConSegno(daTogliere.importo)}: il saldo di {nome} torna come prima.
          </p>
        </Conferma>
      )}
      {extra && (
        <ModaleExtra
          nome={nome}
          onChiudi={() => setExtra(false)}
          onSalva={(motivo, importo) => premi.aggiungiExtra(persona, motivo, importo)}
        />
      )}
      {festa && (
        <Coriandoli
          emoji={emojiDi(festa)}
          titolo={`${festa.titolo} è tuo!`}
          sotto="Te lo sei meritato 🎉"
          onFine={() => setFesta(null)}
        />
      )}
    </section>
  )
}

/** "+3 €", "−5 €". */
const importoConSegno = (importo: number) => `${importo > 0 ? '+' : ''}${euro(importo)}`

/** Un elenco che si chiude, aperto all'inizio. */
function Elenco({ titolo, children }: { titolo: string; children: ReactNode }) {
  const [aperto, setAperto] = useState(true)
  return (
    <details className="group border-t border-bordo" open={aperto} onToggle={(e) => setAperto(e.currentTarget.open)}>
      <summary className={`${etichetta} flex min-h-11 cursor-pointer items-center gap-1 px-3 hover:bg-fondo`}>
        <ChevronDown
          className="size-4 -rotate-90 transition-transform group-open:rotate-0 motion-reduce:transition-none"
          aria-hidden="true"
        />
        {titolo}
      </summary>
      <ul className="pb-2">{children}</ul>
    </details>
  )
}

const tipi = {
  faccenda: { Icona: Sparkles, nome: 'Faccenda', colori: 'bg-postit-scuro text-girasole-scuro' },
  attivita: { Icona: TreePine, nome: 'Attività', colori: 'bg-incorso text-incorso-testo' },
  extra: { Icona: Star, nome: 'Extra', colori: 'bg-oro-chiaro text-oro-scuro' },
} as const

/** Un guadagno: cos'era, quando e quanto. Solo un extra si può togliere. */
function RigaGuadagno({ guadagno: g, onTogli }: { guadagno: Guadagno; onTogli: () => void }) {
  const { Icona, nome, colori } = tipi[g.tipo]
  return (
    <li className="flex min-h-9 items-center gap-2 py-0.5 pr-1.5 pl-3">
      <span className={`grid size-7 shrink-0 place-items-center rounded-full ${colori}`} title={nome}>
        <Icona className="size-3.5" aria-hidden="true" />
        <span className="sr-only">{nome}:</span>
      </span>
      <span className="min-w-0 flex-1 break-words">{g.titolo}</span>
      <span className="text-sm text-testo-tenue">{giorno(g.creato_il)}</span>
      <span className={`flex items-center gap-1 font-semibold tabular-nums ${g.importo < 0 ? 'text-pericolo' : 'text-completo'}`}>
        {importoConSegno(g.importo)}
        <Moneta className="size-3.5 border" />
      </span>
      {g.tipo === 'extra' ? (
        <button type="button" className={icona} aria-label={`Elimina l'extra ${g.titolo}`} onClick={onTogli}>
          <Trash2 className="size-4" aria-hidden="true" />
        </button>
      ) : (
        <span className="size-9 shrink-0" />
      )}
    </li>
  )
}
