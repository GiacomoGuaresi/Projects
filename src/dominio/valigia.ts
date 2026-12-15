// La lista per fare la valigia (doc/08-interfaccia.md, "Valigia"): nata dalla
// lista di controllo per le vacanze del blog di Action, poi ritagliata su di noi,
// divisa in categorie; tipo di viaggio e stagione decidono quali si vedono, i giorni le quantità.
// Viaggio e spunte stanno nel database, condivisi tra i telefoni (dati/valigia.ts).

import { STAGIONI, stagione, type Stagione } from './ambiente'
import { PERSONE, type Persona } from './persone'

export { PERSONE, type Persona }

export const TIPI_VIAGGIO = [
  'mare',
  'montagna',
  'rifugio',
  'citta',
  'campeggio',
] as const
export type TipoViaggio = (typeof TIPI_VIAGGIO)[number]

/**
 * Di chi è una voce: di tutti e due, una casella a testa (il predefinito, es.
 * le mutande); di uno solo; o comune, una casella sola per la coppia (es. le
 * chiavi di casa, i giochi).
 */
export type Di = 'entrambi' | Persona | 'comune'

export const GIORNI_MIN = 1
export const GIORNI_MAX = 30

export interface Voce {
  /** Stabile e corto: finisce nel cookie delle spunte, solo lettere minuscole, cifre e trattini. */
  id: string
  etichetta: string
  /** Le cose raggruppate nella voce, sotto l'etichetta (es. cosa c'è nel portafogli). */
  dettaglio?: string
  /** Senza: di tutti e due, una casella a testa. */
  di?: Di
  /** Serve se il viaggio ha almeno uno di questi tipi. Senza: serve sempre (se la categoria serve). */
  per?: readonly TipoViaggio[]
  /** Serve solo in queste stagioni, oltre alla regola dei tipi. Senza: in ogni stagione. */
  stagioni?: readonly Stagione[]
  /** Quanti ne servono per la durata del viaggio. */
  quantita?: (giorni: number) => number
}

export interface Categoria {
  id: string
  titolo: string
  /** Come `Voce.per` e `Voce.stagioni`, per tutta la categoria. */
  per?: readonly TipoViaggio[]
  stagioni?: readonly Stagione[]
  voci: readonly Voce[]
}

/**
 * Uno per giorno e niente scorta: il primo giorno (di solito il viaggio) si
 * parte già vestiti, e quel cambio non contato fa da scorta. Oltre la settimana si lava.
 */
const unoAlGiorno = (giorni: number) => Math.min(giorni, 7)
const ogni = (n: number) => (giorni: number) => Math.min(Math.ceil(giorni / n), 4)

/** Montagna e rifugio: le cose da escursione servono in tutti e due. */
const quota: readonly TipoViaggio[] = ['montagna', 'rifugio']

/** Le stagioni fredde. */
const freddo: readonly Stagione[] = ['autunno', 'inverno']

export const CATALOGO: readonly Categoria[] = [
  {
    id: 'mano',
    titolo: 'Bagaglio a mano',
    voci: [
      { id: 'cellulare', etichetta: 'Cellulare' },
      {
        id: 'portafogli',
        etichetta: 'Portafogli',
        dettaglio: "Carta d'identità, patente, tessera sanitaria, bancomat / carta di credito, contanti",
      },
      { id: 'chiavi', di: 'comune', etichetta: 'Chiavi di casa' },
    ],
  },
  {
    id: 'vestiti',
    titolo: 'Abbigliamento, scarpe e accessori',
    voci: [
      { id: 'intimo', etichetta: 'Biancheria intima', quantita: unoAlGiorno },
      { id: 'calzini', etichetta: 'Calzini', quantita: unoAlGiorno },
      { id: 'magliette', etichetta: 'Magliette', quantita: unoAlGiorno },
      { id: 'pantaloni', etichetta: 'Pantaloni / gonne', quantita: ogni(2) },
      { id: 'pigiama', etichetta: 'Pigiama', quantita: ogni(14) },
      {
        id: 'abiti-leggeri',
        etichetta: 'Abiti leggeri, da non stirare',
        per: ['mare', 'citta'],
        stagioni: ['primavera', 'estate'],
      },
      { id: 'maglioncino', etichetta: 'Maglioncino per la sera' },
      { id: 'abiti-pesanti', etichetta: 'Vestiti pesanti / pile', per: quota },
      { id: 'giacca-vento', etichetta: 'Giacca a vento', per: quota },
      { id: 'cappotto', etichetta: 'Cappotto o piumino', stagioni: freddo },
      { id: 'berretto', etichetta: 'Berretto, guanti e sciarpa', stagioni: freddo },
      { id: 'micropile', etichetta: 'Micropile', per: ['rifugio'] },
      { id: 'termica', etichetta: 'Maglia termica', per: ['rifugio'] },
      { id: 'pantaloni-trekking', etichetta: 'Pantaloni lunghi da trekking', per: ['rifugio'] },
      { id: 'calze-trekking', etichetta: 'Calze da trekking', per: ['rifugio'], quantita: unoAlGiorno },
      { id: 'cambio-sera', etichetta: 'Cambio asciutto per la sera', per: ['rifugio'] },
      { id: 'abiti-eleganti', etichetta: 'Vestito per le occasioni eleganti' },
      { id: 'costume', etichetta: 'Costume da bagno', per: ['mare'], quantita: () => 2 },
      { id: 'pareo', di: 'ale', etichetta: 'Pareo o copricostume', per: ['mare'] },
      { id: 'cappello', etichetta: 'Cappello mare', per: ['mare'] },
      { id: 'ciabatte', etichetta: 'Ciabatte' },
      { id: 'impermeabile', etichetta: 'Impermeabile' },
      { id: 'occhiali-vista', di: 'ale', etichetta: 'Occhiali da vista', dettaglio: 'Custodia e panno' },
      { id: 'occhiali-sole', etichetta: 'Occhiali da sole' },
      { id: 'scarpe-comode', etichetta: 'Scarpe comode o sportive' },
      { id: 'scarpe-eleganti', etichetta: 'Scarpe eleganti' },
      { id: 'sandali', etichetta: 'Sandali', per: ['mare'] },
      { id: 'scarponi', etichetta: 'Scarponi da trekking', per: quota },
      { id: 'ciaspole', etichetta: 'Ciaspole o ramponcini', per: quota, stagioni: ['inverno'] },
      { id: 'sacco-sporchi', di: 'comune', etichetta: 'Sacchetto per i panni sporchi' },
    ],
  },
  {
    id: 'beauty',
    titolo: 'Beauty',
    voci: [
      { id: 'spazzolino', etichetta: 'Spazzolino da denti' },
      { id: 'dentifricio', di: 'comune', etichetta: 'Dentifricio' },
      { id: 'deodorante', etichetta: 'Deodorante' },
      { id: 'shampoo', di: 'comune', etichetta: 'Shampoo e balsamo' },
      { id: 'bagnoschiuma', di: 'comune', etichetta: 'Bagnoschiuma' },
      { id: 'spazzola', di: 'comune', etichetta: 'Spazzola / pettine' },
      { id: 'phon', di: 'comune', etichetta: 'Phon (asciugacapelli)' },
      { id: 'rasoio', di: 'jack', etichetta: 'Rasoio' },
      { id: 'tagliaunghie', di: 'comune', etichetta: 'Tagliaunghie' },
      { id: 'profumo', etichetta: 'Profumo' },
      { id: 'trucchi', di: 'ale', etichetta: 'Trucchi', dettaglio: 'Fondotinta, mascara, struccante' },
      { id: 'lenti', di: 'ale', etichetta: 'Lenti a contatto', dettaglio: 'Liquido e custodia' },
      { id: 'assorbenti', di: 'ale', etichetta: 'Assorbenti' },
      { id: 'anello', di: 'ale', etichetta: 'Anello anticoncezionale' },
      {
        id: 'farmaci',
        di: 'comune',
        etichetta: 'Farmaci',
        dettaglio:
          "Medicinali abituali, antidolorifici, crema per le punture d'insetto, cerotti, pinzette, kit di primo soccorso",
      },
      { id: 'antistaminico', di: 'jack', etichetta: 'Antistaminico' },
      { id: 'fazzoletti', di: 'comune', etichetta: 'Fazzoletti' },
      { id: 'solare', di: 'comune', etichetta: 'Protezione solare', per: ['mare', ...quota] },
      { id: 'doposole', di: 'comune', etichetta: 'Doposole', per: ['mare'] },
      { id: 'antizanzare', di: 'comune', etichetta: 'Repellente per zanzare', stagioni: ['estate'] },
    ],
  },
  {
    id: 'tecnologia',
    titolo: 'Tecnologia',
    voci: [
      { id: 'caricatori', etichetta: 'Caricatori' },
      { id: 'power-bank', di: 'comune', etichetta: 'Power bank' },
      { id: 'cuffie', etichetta: 'Cuffie o auricolari' },
    ],
  },
  {
    id: 'relax',
    titolo: 'Giochi e letture',
    voci: [
      { id: 'letture', di: 'comune', etichetta: 'Letture', dettaglio: 'Guida di viaggio, libri, riviste' },
      { id: 'giochi', di: 'comune', etichetta: 'Giochi', dettaglio: 'Carte, palla, palline da ping pong, set da badminton' },
      { id: 'cruciverba', di: 'comune', etichetta: 'Parole crociate', per: ['mare'] },
    ],
  },
  {
    id: 'spiaggia',
    titolo: 'Spiaggia o piscina',
    per: ['mare'],
    voci: [
      { id: 'borsa-spiaggia', di: 'comune', etichetta: 'Borsa da spiaggia' },
      { id: 'telo', etichetta: 'Telo mare' },
      { id: 'infradito', etichetta: 'Infradito' },
      { id: 'snorkeling', etichetta: 'Attrezzatura da snorkeling', dettaglio: 'Maschera, boccaglio, pinne' },
      { id: 'borsa-frigo', di: 'comune', etichetta: 'Borsa frigo', dettaglio: 'Elementi di raffreddamento' },
      { id: 'thermos', di: 'comune', etichetta: 'Thermos' },
    ],
  },
  {
    id: 'escursioni',
    titolo: 'Escursioni',
    per: quota,
    voci: [
      { id: 'zaino', etichetta: 'Zaino da escursione' },
      { id: 'borraccia', etichetta: 'Borraccia' },
      { id: 'bastoncini', etichetta: 'Bastoncini da trekking' },
      { id: 'coltellino', di: 'comune', etichetta: 'Coltellino svizzero' },
    ],
  },
  {
    id: 'rifugio',
    titolo: 'Per dormire in rifugio',
    per: ['rifugio'],
    voci: [
      { id: 'sacco-lenzuolo', etichetta: 'Sacco lenzuolo' },
    ],
  },
  {
    id: 'campeggio',
    titolo: 'Speciale per i campeggiatori',
    per: ['campeggio'],
    voci: [
      { id: 'tenda', di: 'comune', etichetta: 'Tenda' },
      { id: 'montaggio', di: 'comune', etichetta: 'Montaggio tenda', dettaglio: 'Picchetti, martello di gomma, corde, telo per terreno' },
      { id: 'materassino', etichetta: 'Stuoia o materasso ad aria', dettaglio: 'Pompa di gonfiaggio' },
      { id: 'sacco-pelo', etichetta: 'Sacco a pelo' },
      { id: 'pentole', di: 'comune', etichetta: 'Pentole e padelle' },
      { id: 'piatti', di: 'comune', etichetta: 'Piatti, posate e vassoi' },
      { id: 'apriscatole', di: 'comune', etichetta: 'Apriscatole' },
      { id: 'fornello', di: 'comune', etichetta: 'Fornello a gas', dettaglio: 'Ricariche per gas, accendino' },
    ],
  },
]

export interface Viaggio {
  giorni: number
  tipi: readonly TipoViaggio[]
  stagione: Stagione
}

/** La stagione non ha un predefinito fisso: è quella di oggi (viaggioDaRiga). */
export const VIAGGIO_PREDEFINITO: Omit<Viaggio, 'stagione'> = { giorni: 7, tipi: [] }

export interface VoceDaPrendere {
  id: string
  etichetta: string
  dettaglio?: string
  di: Di
  /** I tipi scelti che l'hanno fatta comparire; vuoto se serve sempre. */
  tipi: TipoViaggio[]
  /** Solo per le voci che dipendono dai giorni. */
  quantita?: number
}

export interface CategoriaDaPrendere {
  id: string
  titolo: string
  /** Come `VoceDaPrendere.tipi`, per tutta la categoria. */
  tipi: TipoViaggio[]
  voci: VoceDaPrendere[]
}

/** Servono sia uno dei tipi (se ne chiede) sia la stagione (se ne chiede). */
function serve(regola: { per?: readonly TipoViaggio[]; stagioni?: readonly Stagione[] }, viaggio: Viaggio) {
  return (
    (!regola.per || regola.per.some((t) => viaggio.tipi.includes(t))) &&
    (!regola.stagioni || regola.stagioni.includes(viaggio.stagione))
  )
}

/** I tipi del viaggio che fanno comparire la voce (o la categoria), nell'ordine dei tipi. */
function perche(regola: { per?: readonly TipoViaggio[] }, tipi: readonly TipoViaggio[]): TipoViaggio[] {
  return regola.per ? TIPI_VIAGGIO.filter((t) => tipi.includes(t) && regola.per?.includes(t)) : []
}

/** Le categorie e le voci che servono per il viaggio, con le quantità; le categorie vuote spariscono. */
export function listaPerViaggio(viaggio: Viaggio, catalogo: readonly Categoria[] = CATALOGO): CategoriaDaPrendere[] {
  return catalogo
    .filter((c) => serve(c, viaggio))
    .map((c) => ({
      id: c.id,
      titolo: c.titolo,
      tipi: perche(c, viaggio.tipi),
      voci: c.voci
        .filter((v) => serve(v, viaggio))
        .map((v) => ({
          id: v.id,
          etichetta: v.etichetta,
          di: v.di ?? 'entrambi',
          tipi: perche(v, viaggio.tipi),
          ...(v.dettaglio && { dettaglio: v.dettaglio }),
          ...(v.quantita && { quantita: v.quantita(viaggio.giorni) }),
        })),
    }))
    .filter((c) => c.voci.length > 0)
}

/** I giorni riportati tra il minimo e il massimo; un valore non numerico vale il predefinito. */
export function giorniValidi(giorni: number): number {
  if (!Number.isFinite(giorni)) return VIAGGIO_PREDEFINITO.giorni
  return Math.min(GIORNI_MAX, Math.max(GIORNI_MIN, Math.round(giorni)))
}

export interface Casella {
  persona: Persona | 'comune'
  /** La chiave nel cookie delle spunte: l'id per le voci comuni, `id_j` / `id_a` per quelle personali. */
  chiave: string
}

const SUFFISSI: Record<Persona, string> = { jack: 'j', ale: 'a' }

/**
 * Le caselle di una voce, nell'ordine delle colonne: una per persona, o una
 * sola se è comune. La chiave dipende solo da voce e persona, così passare una
 * voce da "entrambi" a una persona sola non perde la spunta.
 */
export function caselle(voce: { id: string; di: Di }): Casella[] {
  if (voce.di === 'comune') return [{ persona: 'comune', chiave: voce.id }]
  return PERSONE.filter((p) => voce.di === 'entrambi' || voce.di === p).map((persona) => ({
    persona,
    chiave: `${voce.id}_${SUFFISSI[persona]}`,
  }))
}

/** Tutte le chiavi delle caselle del catalogo, qualunque sia il viaggio. */
function chiaviNote(catalogo: readonly Categoria[]): Set<string> {
  return new Set(
    catalogo.flatMap((c) => c.voci.flatMap((v) => caselle({ id: v.id, di: v.di ?? 'entrambi' }).map((k) => k.chiave))),
  )
}

/** La stagione letta dal database; vuota (mai scelta) o sconosciuta vale quella di oggi. */
export function stagioneValida(valore: string | null | undefined, oggi: Date = new Date()): Stagione {
  return STAGIONI.find((s) => s === valore) ?? stagione(oggi)
}

/**
 * Il viaggio letto dal database; tipi sconosciuti o ripetuti si scartano, i
 * giorni si riportano tra 1 e 30, la stagione non scelta è quella di oggi.
 */
export function viaggioDaRiga(
  riga: { giorni: number; tipi: readonly string[]; stagione?: string | null },
  oggi: Date = new Date(),
): Viaggio {
  return {
    giorni: giorniValidi(riga.giorni),
    tipi: TIPI_VIAGGIO.filter((t) => riga.tipi.includes(t)),
    stagione: stagioneValida(riga.stagione, oggi),
  }
}

/** Le spunte lette dal database; le chiavi che non sono più nel catalogo si scartano. */
export function spunteValide(chiavi: Iterable<string>, catalogo: readonly Categoria[] = CATALOGO): Set<string> {
  const note = chiaviNote(catalogo)
  return new Set([...chiavi].filter((k) => note.has(k)))
}

// Voci aggiunte a mano -------------------------------------------------------------

/** Una voce aggiunta a mano per questo viaggio (tabella `valigia_extra`), cancellata da "Nuova valigia". */
export interface VoceExtra {
  id: number
  etichetta: string
  di: Di
}

export const ETICHETTA_EXTRA_MAX = 80
const PREFISSO_EXTRA = 'extra-'
const DI_VALIDI: readonly Di[] = ['entrambi', ...PERSONE, 'comune']

/** L'etichetta di una voce aggiunta, ripulita dagli spazi e tagliata al massimo; null se è vuota. */
export function etichettaExtra(testo: string): string | null {
  const pulita = testo.replace(/\s+/g, ' ').trim().slice(0, ETICHETTA_EXTRA_MAX).trim()
  return pulita || null
}

/** Una voce aggiunta letta dal database; null se l'etichetta non va, `di` sconosciuto vale "di tutti e due". */
export function extraDaRiga(riga: { id: number; etichetta: string; di: string }): VoceExtra | null {
  const etichetta = etichettaExtra(riga.etichetta)
  if (etichetta === null) return null
  return { id: riga.id, etichetta, di: DI_VALIDI.find((d) => d === riga.di) ?? 'entrambi' }
}

/** L'id da voce di catalogo: ci finiscono le chiavi delle spunte. */
function idExtra(id: number): string {
  return `${PREFISSO_EXTRA}${id}`
}

/** Le voci aggiunte come una categoria in più, in fondo: servono in ogni viaggio. */
export function categoriaExtra(extra: readonly VoceExtra[]): Categoria {
  return {
    id: 'extra',
    titolo: 'Per questo viaggio',
    voci: extra.map((v) => ({ id: idExtra(v.id), etichetta: v.etichetta, di: v.di })),
  }
}

/** Le chiavi delle caselle di una voce aggiunta, per toglierne le spunte quando si toglie. */
export function chiaviExtra(voce: VoceExtra): string[] {
  return caselle({ id: idExtra(voce.id), di: voce.di }).map((k) => k.chiave)
}

/** Il numero della voce aggiunta da un id della lista, o null se è una voce del catalogo. */
export function numeroExtra(id: string): number | null {
  if (!id.startsWith(PREFISSO_EXTRA)) return null
  const n = Number(id.slice(PREFISSO_EXTRA.length))
  return Number.isSafeInteger(n) ? n : null
}

/** La card delle voci aggiunte, pronta per la lista; c'è anche da vuota, per aggiungerne. */
export function extraDaPrendere(extra: readonly VoceExtra[]): CategoriaDaPrendere {
  const { id, titolo, voci } = categoriaExtra(extra)
  return { id, titolo, tipi: [], voci: voci.map((v) => ({ id: v.id, etichetta: v.etichetta, di: v.di ?? 'entrambi', tipi: [] })) }
}
