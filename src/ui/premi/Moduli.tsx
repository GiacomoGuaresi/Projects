import { useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { emojiDi, emojiPer, euro, leggiEuro } from '../../dominio/premi'
import type { Premio } from '../../dominio/tipi'
import { Modale } from '../Modale'
import { SceltaEmoji } from './SceltaEmoji'

export const campo =
  'min-h-11 min-w-0 rounded-lg border border-bordo bg-white px-2.5 text-base focus:outline-2 focus:-outline-offset-1 focus:outline-salvia'
export const primario =
  'min-h-11 rounded-[11px] bg-salvia px-4 font-semibold text-panna hover:bg-salvia-scura disabled:opacity-50'

/** Un importo come lo si scrive in un campo: "12,5", senza simbolo. */
const daScrivere = (n: number) => String(n).replace('.', ',')

interface NuovoProps {
  nome: string
  onCrea: (titolo: string, costo: number, emoji: string | null) => Promise<boolean>
}

/**
 * L'aggiunta in fondo alla fila: cosa e quanto costa, circa. L'emoji si
 * indovina dal titolo mentre lo si scrive; toccandola se ne sceglie un'altra.
 */
export function NuovoPremio({ nome, onCrea }: NuovoProps) {
  const [titolo, setTitolo] = useState('')
  const [costo, setCosto] = useState('')
  const [scelta, setScelta] = useState<string | null>(null)
  const [griglia, setGriglia] = useState(false)
  const [invio, setInvio] = useState(false)
  const importo = leggiEuro(costo)
  const valido = titolo.trim() !== '' && importo !== null && importo > 0
  const emoji = scelta ?? emojiPer(titolo)

  const crea = async (e: FormEvent) => {
    e.preventDefault()
    if (!valido || invio) return
    setInvio(true)
    if (await onCrea(titolo.trim(), importo, scelta)) {
      setTitolo('')
      setCosto('')
      setScelta(null)
      setGriglia(false)
    }
    setInvio(false)
  }

  return (
    <form className="flex flex-col gap-2 py-1.5 pr-2 pl-3" onSubmit={(e) => void crea(e)}>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="relative z-1 grid size-10 shrink-0 place-items-center rounded-full border-2 border-dashed border-salvia-chiara bg-white text-xl leading-none hover:bg-fondo"
          aria-label={`Immagine del nuovo premio: ${emoji}. Cambia`}
          aria-expanded={griglia}
          onClick={() => setGriglia((g) => !g)}
        >
          {emoji}
        </button>
        <input
          className={`${campo} flex-1`}
          aria-label={`Nuovo premio di ${nome}`}
          placeholder="Aggiungi premio"
          value={titolo}
          onChange={(e) => setTitolo(e.target.value)}
        />
        <input
          className={`${campo} w-20 text-right`}
          aria-label="Prezzo in euro, circa"
          placeholder="€"
          inputMode="decimal"
          value={costo}
          onChange={(e) => setCosto(e.target.value)}
        />
        <button
          type="submit"
          aria-label="Aggiungi"
          disabled={!valido || invio}
          className="grid size-11 shrink-0 place-items-center rounded-[11px] bg-salvia text-panna hover:bg-salvia-scura disabled:opacity-40"
        >
          <Plus className="size-5" aria-hidden="true" />
        </button>
      </div>
      {griglia && (
        <div className="animate-entra relative z-1 rounded-lg border border-bordo bg-white p-1.5">
          <SceltaEmoji
            scelta={emoji}
            onScegli={(e) => {
              setScelta(e)
              setGriglia(false)
            }}
          />
        </div>
      )}
    </form>
  )
}

interface ModalePremioProps {
  titolo: string
  conferma: string
  aiuto?: string
  etichettaCosto: string
  premio: Premio
  /** Si possono cambiare anche il nome e l'immagine. */
  conTitolo?: boolean
  /** Il prezzo può essere zero (preso, ma regalato). */
  ancheZero?: boolean
  onSalva: (titolo: string, costo: number, emoji: string | null) => Promise<boolean>
  onElimina?: () => Promise<boolean>
  onChiudi: () => void
}

/** Nome, immagine e prezzo di un premio: per modificarlo, o per dire quanto è costato davvero. */
export function ModalePremio(props: ModalePremioProps) {
  const { premio, onChiudi } = props
  const [nome, setNome] = useState(premio.titolo)
  const [costo, setCosto] = useState(daScrivere(premio.costo))
  const [scelta, setScelta] = useState(premio.emoji)
  const [invio, setInvio] = useState(false)
  const importo = leggiEuro(costo)
  const valido = nome.trim() !== '' && importo !== null && (importo > 0 || props.ancheZero === true)

  const esegui = async (azione: () => Promise<boolean>) => {
    if (invio) return
    setInvio(true)
    if (await azione()) onChiudi()
    else setInvio(false)
  }

  return (
    <Modale titolo={props.titolo} onChiudi={onChiudi}>
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (valido) void esegui(() => props.onSalva(nome.trim(), importo, scelta))
        }}
      >
        {props.aiuto && <p className="text-testo-tenue">{props.aiuto}</p>}
        {props.conTitolo && (
          <>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-testo-tenue">Premio</span>
              <input className={campo} value={nome} onChange={(e) => setNome(e.target.value)} />
            </label>
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-testo-tenue">Immagine</span>
              <SceltaEmoji scelta={emojiDi({ titolo: nome, emoji: scelta })} onScegli={setScelta} />
            </div>
          </>
        )}
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-testo-tenue">{props.etichettaCosto} (€)</span>
          <input
            className={campo}
            inputMode="decimal"
            value={costo}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setCosto(e.target.value)}
          />
        </label>
        <div className="flex justify-end gap-2">
          {props.onElimina && (
            <button
              type="button"
              className="mr-auto min-h-11 rounded-[11px] px-4 font-semibold text-pericolo hover:bg-fondo"
              disabled={invio}
              onClick={() => void esegui(props.onElimina!)}
            >
              Elimina
            </button>
          )}
          <button type="submit" className={primario} disabled={!valido || invio}>
            {props.conferma}
          </button>
        </div>
      </form>
    </Modale>
  )
}

interface ModaleExtraProps {
  nome: string
  /** L'importo ha già il segno: negativo se si toglie. */
  onSalva: (motivo: string, importo: number) => Promise<boolean>
  onChiudi: () => void
}

/**
 * Credito dato o tolto a mano (doc/08-interfaccia.md, "Premi"): un lavoro
 * grosso che vale più di una spunta, o un conto da sistemare. Il motivo resta
 * scritto tra gli ultimi guadagni.
 */
export function ModaleExtra({ nome, onSalva, onChiudi }: ModaleExtraProps) {
  const [togli, setTogli] = useState(false)
  const [costo, setCosto] = useState('')
  const [motivo, setMotivo] = useState('')
  const [invio, setInvio] = useState(false)
  const importo = leggiEuro(costo)
  const valido = motivo.trim() !== '' && importo !== null && importo > 0
  const verso = (attivo: boolean) =>
    `min-h-11 flex-1 rounded-lg font-semibold ${attivo ? 'bg-white shadow-sm' : 'text-testo-tenue hover:bg-white/60'}`

  const salva = async (e: FormEvent) => {
    e.preventDefault()
    if (!valido || invio) return
    setInvio(true)
    if (await onSalva(motivo.trim(), togli ? -importo : importo)) onChiudi()
    else setInvio(false)
  }

  return (
    <Modale titolo={`Extra per ${nome}`} onChiudi={onChiudi}>
      <form className="flex flex-col gap-3" onSubmit={(e) => void salva(e)}>
        <div role="radiogroup" aria-label="Aggiungi o togli" className="flex gap-1 rounded-[11px] bg-fondo p-1">
          <button type="button" role="radio" aria-checked={!togli} className={verso(!togli)} onClick={() => setTogli(false)}>
            ＋ Aggiungi
          </button>
          <button type="button" role="radio" aria-checked={togli} className={verso(togli)} onClick={() => setTogli(true)}>
            − Togli
          </button>
        </div>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-testo-tenue">Quanto (€)</span>
          <input
            className={campo}
            inputMode="decimal"
            autoFocus
            value={costo}
            onChange={(e) => setCosto(e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-testo-tenue">Perché</span>
          <input
            className={campo}
            placeholder={togli ? 'Es. spesa anticipata' : 'Es. sgombero cantina'}
            maxLength={80}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
          />
        </label>
        <div className="flex justify-end">
          <button
            type="submit"
            className={togli ? primario.replace('bg-salvia', 'bg-pericolo').replace('hover:bg-salvia-scura', 'hover:brightness-90') : primario}
            disabled={!valido || invio}
          >
            {togli ? 'Togli' : 'Aggiungi'}
            {valido ? ` ${euro(importo)}` : ''}
          </button>
        </div>
      </form>
    </Modale>
  )
}
