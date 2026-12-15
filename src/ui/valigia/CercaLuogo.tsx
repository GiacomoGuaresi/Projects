import { useEffect, useRef, useState } from 'react'
import { LoaderCircle, MapPin, Search, X } from 'lucide-react'
import { cercaLuoghi, type LuogoTrovato } from '../../dati/meteo'
import { LUOGO_MAX, type Luogo } from '../../dominio/valigia'

/** Quanto si aspetta dopo l'ultimo tasto prima di cercare. */
const ATTESA_RICERCA = 300

type Ricerca =
  | { fase: 'ferma' }
  | { fase: 'cerco' }
  | { fase: 'errore' }
  | { fase: 'trovati'; luoghi: LuogoTrovato[] }

interface CercaLuogoProps {
  /** Il luogo già scelto: si vede al posto del campo, con "Cambia" e la ✕ per toglierlo. */
  luogo?: Luogo
  onScegli: (luogo: Luogo) => void
  onTogli: () => void
  /** Il campo prende subito il cursore. */
  autoFocus?: boolean
}

/**
 * Dove si va (doc/08-interfaccia.md, "Valigia"): un campo che cerca mentre si
 * scrive, col geocoding di Open-Meteo, e i luoghi trovati come card da toccare.
 * Lo stesso nel wizard e nella card del meteo.
 */
export function CercaLuogo({ luogo, onScegli, onTogli, autoFocus = false }: CercaLuogoProps) {
  const [cambia, setCambia] = useState(false)
  const [testo, setTesto] = useState('')
  const [ricerca, setRicerca] = useState<Ricerca>({ fase: 'ferma' })
  // Solo l'ultima ricerca partita può scrivere i risultati.
  const ultima = useRef(0)

  useEffect(() => {
    const numero = ++ultima.current
    if (testo.trim().length < 2) {
      setRicerca({ fase: 'ferma' })
      return
    }
    setRicerca({ fase: 'cerco' })
    const timer = window.setTimeout(() => {
      void cercaLuoghi(testo).then((luoghi) => {
        if (numero !== ultima.current) return
        setRicerca(luoghi ? { fase: 'trovati', luoghi } : { fase: 'errore' })
      })
    }, ATTESA_RICERCA)
    return () => window.clearTimeout(timer)
  }, [testo])

  if (luogo && !cambia) {
    return (
      <div className="flex items-center gap-3 rounded-[16px] border-2 border-salvia bg-pastello py-2 pr-2 pl-3 text-salvia-scura">
        <MapPin className="animate-schiocco size-6 shrink-0" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate text-lg font-semibold">{luogo.nome}</span>
        <button
          type="button"
          className="min-h-10 rounded-[11px] px-3 text-sm font-semibold hover:bg-white/60"
          onClick={() => {
            setTesto('')
            setCambia(true)
          }}
        >
          Cambia
        </button>
        <button
          type="button"
          className="grid size-10 place-items-center rounded-[11px] hover:bg-white/60"
          aria-label="Togli il luogo"
          onClick={onTogli}
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>
    )
  }

  const scegli = (trovato: LuogoTrovato) => {
    setCambia(false)
    setTesto('')
    onScegli({ nome: trovato.nome.slice(0, LUOGO_MAX), lat: trovato.lat, lon: trovato.lon })
  }

  return (
    <div className="flex flex-col gap-2">
      <label className="flex min-h-12 items-center gap-2 rounded-[14px] border-2 border-bordo bg-white px-3 focus-within:border-salvia">
        <Search className="size-5 shrink-0 text-testo-tenue" aria-hidden="true" />
        <input
          type="search"
          className="min-w-0 flex-1 bg-transparent py-2 text-lg outline-none"
          placeholder="Città, paese o località"
          aria-label="Dove andate"
          autoComplete="off"
          enterKeyHint="search"
          // Il cursore nel campo solo quando lo si apre apposta: sul telefono aprirebbe la tastiera a ogni domanda.
          autoFocus={autoFocus || cambia}
          maxLength={LUOGO_MAX}
          value={testo}
          onChange={(e) => setTesto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && ricerca.fase === 'trovati' && ricerca.luoghi[0]) scegli(ricerca.luoghi[0])
            if (e.key === 'Escape' && luogo) setCambia(false)
          }}
        />
        {ricerca.fase === 'cerco' && <LoaderCircle className="size-5 shrink-0 animate-spin text-testo-tenue" aria-hidden="true" />}
      </label>

      <div aria-live="polite">
        {ricerca.fase === 'errore' && <p className="px-1 text-sm text-pericolo">Ricerca non riuscita: riprova tra poco.</p>}
        {ricerca.fase === 'trovati' && ricerca.luoghi.length === 0 && (
          <p className="px-1 text-sm text-testo-tenue">Nessun luogo con questo nome.</p>
        )}
        {ricerca.fase === 'trovati' && ricerca.luoghi.length > 0 && (
          <ul className="flex flex-col gap-1.5">
            {ricerca.luoghi.map((l, i) => (
              <li key={`${l.lat},${l.lon}`}>
                <button
                  type="button"
                  className="animate-entra flex min-h-12 w-full items-center gap-3 rounded-[14px] border-2 border-bordo bg-white px-3 py-1.5 text-left transition-[background-color,border-color,transform] hover:border-salvia-chiara hover:bg-fondo active:scale-[0.98]"
                  style={{ animationDelay: `${i * 40}ms`, animationFillMode: 'both' }}
                  onClick={() => scegli(l)}
                >
                  <MapPin className="size-5 shrink-0 text-salvia" aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{l.nome}</span>
                    {l.dove && <span className="block truncate text-sm text-testo-tenue">{l.dove}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {luogo && (
        <button type="button" className="self-start px-1 text-sm text-testo-tenue underline" onClick={() => setCambia(false)}>
          Lascia {luogo.nome}
        </button>
      )}
    </div>
  )
}
