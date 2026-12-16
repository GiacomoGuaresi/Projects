import type { Faccenda } from '../dominio/tipi'
import { CardFaccende, type GuadagnoVisto } from './CardFaccende'
import { CardRicorrenze } from './CardRicorrenze'
import type { useFaccende } from './useFaccende'
import { useRicorrenze } from './useRicorrenze'

interface Props {
  faccende: ReturnType<typeof useFaccende>
  guadagnoDi: (faccenda: Faccenda) => GuadagnoVisto | null
  onAvviso: (messaggio: string) => void
}

/**
 * La pagina Faccende (doc/08-interfaccia.md): la stessa card della Dashboard,
 * da sola, e sotto le faccende ricorrenti.
 */
export function PaginaFaccende({ faccende, guadagnoDi, onAvviso }: Props) {
  const ricorrenze = useRicorrenze(faccende.ricarica, onAvviso)
  // Spuntare (o rifare) una programmata sposta la sua prossima: si rilegge.
  const conRicorrenze = {
    ...faccende,
    segna: (id: number, completa: boolean) => faccende.segna(id, completa).then(ricorrenze.ricarica),
    rifai: (id: number) => faccende.rifai(id).then(ricorrenze.ricarica),
  }

  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-3">
      <h2 className="px-1 text-lg font-semibold">Faccende</h2>
      <CardFaccende faccende={conRicorrenze} guadagnoDi={guadagnoDi} />
      <p className="px-2 text-sm text-testo-tenue">
        Tocca l'icona per segnarla fatta, il titolo per modificarla, il cestino per eliminarla. Le fatte restano barrate fino a
        mezzanotte, poi spariscono; le ricorrenti fatte restano in fondo, con il giorno in cui tornano.
      </p>
      <h2 className="mt-3 px-1 text-lg font-semibold">Ricorrenti</h2>
      <CardRicorrenze ricorrenze={ricorrenze} />
      <p className="px-2 text-sm text-testo-tenue">
        Le <strong>periodiche</strong> tornano sempre negli stessi giorni, anche se le fai prima o dopo. Le{' '}
        <strong>programmate</strong> tornano un certo numero di giorni dopo l'ultima volta: se ne rifai una in anticipo,
        toccala nei completi e il conto riparte da oggi. Se quella precedente non è ancora fatta, non se ne aggiunge
        un'altra. Quelle <strong>a turno</strong> passano all'altro quando le fai: se una volta si salta, resta di chi
        la doveva fare. Tieni premuta una faccenda per dire di chi è.
      </p>
    </div>
  )
}
