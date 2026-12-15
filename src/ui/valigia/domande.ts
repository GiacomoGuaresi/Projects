// Le domande del wizard della Valigia (doc/08-interfaccia.md, "Valigia"), una
// per schermata, nell'ordine in cui si fanno.

import { domandaVisibile, type Opzione, type Viaggio } from '../../dominio/valigia'

/** I mezzi, chiesti tutti insieme in "Come viaggiate?". */
export const MEZZI = ['auto', 'aereo', 'treno'] as const satisfies readonly Opzione[]

/** Le risposte chieste con un sì o un no. */
export type OpzioneSiNo = Exclude<Opzione, (typeof MEZZI)[number]>

export type IdDomanda = 'giorni' | 'luogo' | 'stagione' | 'tipi' | 'mezzi' | 'riepilogo' | OpzioneSiNo

export type Domanda =
  | { id: Exclude<IdDomanda, OpzioneSiNo>; titolo: string; sotto: string }
  | { id: OpzioneSiNo; titolo: string; sotto: string; opzione: OpzioneSiNo }

const sino = (opzione: OpzioneSiNo, titolo: string, sotto: string): Domanda => ({ id: opzione, opzione, titolo, sotto })

export const DOMANDE: readonly Domanda[] = [
  { id: 'giorni', titolo: 'Quanti giorni?', sotto: 'Per contare magliette e calzini' },
  { id: 'luogo', titolo: 'Dove andate?', sotto: 'Per vedere che tempo farà, da domani' },
  { id: 'stagione', titolo: 'In che stagione?', sotto: 'Per il cappotto o per il repellente' },
  { id: 'tipi', titolo: 'Che viaggio è?', sotto: "Anche più d'uno" },
  sino('bagno', 'Farete il bagno?', 'Mare, lago, piscina o terme'),
  sino('escursioni', 'Farete escursioni?', 'Camminate in montagna o sui sentieri'),
  sino('sci', 'Andrete sulla neve?', 'Sci, ciaspole, slittino'),
  sino('estero', "Andate all'estero?", 'Passaporto, prese, tessera sanitaria'),
  { id: 'mezzi', titolo: 'Come viaggiate?', sotto: "Anche più d'uno" },
  sino('cucina', 'Cucinerete?', 'In appartamento, in casa o in campeggio'),
  sino('elegante', 'Ci sono serate eleganti?', 'Una cena, una festa, un matrimonio'),
  { id: 'riepilogo', titolo: 'Tutto pronto?', sotto: 'Tocca una risposta per cambiarla' },
]

/** Le domande che si fanno per questo viaggio (la neve solo in montagna, in rifugio o d'inverno). */
export function domandeDelViaggio(viaggio: Viaggio): Domanda[] {
  return DOMANDE.filter((d) => !('opzione' in d) || domandaVisibile(d.opzione, viaggio))
}

/** La domanda che ha fatto accendere una risposta, per tornarci dal riepilogo. */
export function domandaDi(opzione: Opzione): IdDomanda {
  return (MEZZI as readonly Opzione[]).includes(opzione) ? 'mezzi' : (opzione as OpzioneSiNo)
}
