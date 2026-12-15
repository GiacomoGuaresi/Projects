// La lista per fare la valigia (doc/08-interfaccia.md, "Valigia"): nata dalla
// lista di controllo per le vacanze del blog di Action, poi ritagliata su di noi,
// divisa in categorie; tipo di viaggio, stagione e risposte del wizard (OPZIONI)
// decidono quali si vedono, i giorni le quantità.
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
 * Le risposte sì/no del wizard (e i mezzi con cui si viaggia): ognuna accesa
 * fa comparire le sue voci, come i tipi di viaggio.
 */
export const OPZIONI = [
  'bagno',
  'escursioni',
  'estero',
  'auto',
  'aereo',
  'treno',
  'cucina',
  'elegante',
  'sci',
] as const
export type Opzione = (typeof OPZIONI)[number]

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
  /** Serve se il viaggio ha almeno una di queste risposte, oltre alle altre regole. */
  con?: readonly Opzione[]
  /** Quanti ne servono per la durata del viaggio. */
  quantita?: (giorni: number) => number
}

export interface Categoria {
  id: string
  titolo: string
  /** Come `Voce.per`, `Voce.stagioni` e `Voce.con`, per tutta la categoria. */
  per?: readonly TipoViaggio[]
  stagioni?: readonly Stagione[]
  con?: readonly Opzione[]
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
      { id: 'biglietti', di: 'comune', etichetta: 'Biglietti del treno', con: ['treno'] },
      { id: 'carta-imbarco', di: 'comune', etichetta: "Carte d'imbarco", con: ['aereo'] },
      {
        id: 'liquidi',
        di: 'comune',
        etichetta: 'Bustina trasparente per i liquidi',
        dettaglio: 'Flaconi da 100 ml al massimo',
        con: ['aereo'],
      },
      { id: 'cuscino-viaggio', etichetta: 'Cuscino da viaggio', con: ['aereo'] },
      {
        id: 'documenti-auto',
        di: 'comune',
        etichetta: "Documenti dell'auto",
        dettaglio: 'Libretto, assicurazione, contrassegno',
        con: ['auto'],
      },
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
      { id: 'abiti-eleganti', etichetta: 'Vestito per le occasioni eleganti', con: ['elegante'] },
      { id: 'costume', etichetta: 'Costume da bagno', con: ['bagno'], quantita: () => 2 },
      { id: 'pareo', di: 'ale', etichetta: 'Pareo o copricostume', per: ['mare'] },
      { id: 'cappello', etichetta: 'Cappello mare', per: ['mare'] },
      { id: 'ciabatte', etichetta: 'Ciabatte' },
      { id: 'impermeabile', etichetta: 'Impermeabile' },
      { id: 'occhiali-vista', di: 'ale', etichetta: 'Occhiali da vista', dettaglio: 'Custodia e panno' },
      { id: 'occhiali-sole', etichetta: 'Occhiali da sole' },
      { id: 'scarpe-comode', etichetta: 'Scarpe comode o sportive' },
      { id: 'scarpe-eleganti', etichetta: 'Scarpe eleganti', con: ['elegante'] },
      { id: 'sandali', etichetta: 'Sandali', per: ['mare'] },
      { id: 'scarponi', etichetta: 'Scarponi da trekking', con: ['escursioni'] },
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
      { id: 'adattatore', di: 'comune', etichetta: 'Adattatore per le prese', con: ['estero'] },
      { id: 'caricatore-auto', di: 'comune', etichetta: "Caricatore da auto e cavo", con: ['auto'] },
    ],
  },
  {
    id: 'estero',
    titolo: "Per l'estero",
    con: ['estero'],
    voci: [
      { id: 'passaporto', etichetta: 'Passaporto', dettaglio: 'Controlla la scadenza, e il visto se serve' },
      { id: 'tessera-team', etichetta: 'Tessera sanitaria europea', dettaglio: "O un'assicurazione di viaggio fuori dall'UE" },
      { id: 'valuta', di: 'comune', etichetta: 'Valuta locale', dettaglio: 'Un po\' di contanti per i primi giorni' },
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
    con: ['bagno'],
    voci: [
      { id: 'borsa-spiaggia', di: 'comune', etichetta: 'Borsa da spiaggia' },
      { id: 'telo', etichetta: 'Telo mare' },
      { id: 'infradito', etichetta: 'Infradito' },
      { id: 'snorkeling', etichetta: 'Attrezzatura da snorkeling', dettaglio: 'Maschera, boccaglio, pinne', per: ['mare'] },
      { id: 'borsa-frigo', di: 'comune', etichetta: 'Borsa frigo', dettaglio: 'Elementi di raffreddamento', per: ['mare'] },
      { id: 'thermos', di: 'comune', etichetta: 'Thermos', per: ['mare'] },
    ],
  },
  {
    id: 'escursioni',
    titolo: 'Escursioni',
    con: ['escursioni'],
    voci: [
      { id: 'zaino', etichetta: 'Zaino da escursione' },
      { id: 'borraccia', etichetta: 'Borraccia' },
      { id: 'bastoncini', etichetta: 'Bastoncini da trekking' },
      { id: 'coltellino', di: 'comune', etichetta: 'Coltellino svizzero' },
    ],
  },
  {
    id: 'neve',
    titolo: 'Neve e sci',
    con: ['sci'],
    voci: [
      { id: 'tuta-sci', etichetta: 'Giacca e pantaloni da sci' },
      { id: 'maschera-sci', etichetta: 'Maschera da sci' },
      { id: 'guanti-sci', etichetta: 'Guanti da sci' },
      { id: 'sottocasco', etichetta: 'Sottocasco o fascia' },
      { id: 'calze-sci', etichetta: 'Calze da sci', quantita: ogni(2) },
      { id: 'burrocacao', etichetta: 'Burrocacao con protezione' },
      { id: 'skipass', di: 'comune', etichetta: 'Skipass o prenotazioni' },
    ],
  },
  {
    id: 'cucina',
    titolo: 'Cucina',
    con: ['cucina'],
    voci: [
      { id: 'detersivo-piatti', di: 'comune', etichetta: 'Detersivo per i piatti' },
      { id: 'spugna', di: 'comune', etichetta: 'Spugna e strofinaccio' },
      { id: 'caffe', di: 'comune', etichetta: 'Caffè', dettaglio: 'E la moka, se non la trovate' },
      { id: 'condimenti', di: 'comune', etichetta: 'Sale, olio e spezie' },
      { id: 'sacchetti-spazzatura', di: 'comune', etichetta: 'Sacchetti per la spazzatura' },
      { id: 'contenitori', di: 'comune', etichetta: 'Contenitori e pellicola', dettaglio: 'Per gli avanzi e i pranzi al sacco' },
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

/** Dove si va, cercato con il geocoding di Open-Meteo: serve solo per il meteo. */
export interface Luogo {
  nome: string
  lat: number
  lon: number
}

export const LUOGO_MAX = 120

export interface Viaggio {
  giorni: number
  tipi: readonly TipoViaggio[]
  stagione: Stagione
  /** Le risposte accese del wizard, nell'ordine di OPZIONI. */
  opzioni: readonly Opzione[]
  /** Senza: nessuno l'ha ancora scelto, niente meteo. */
  luogo?: Luogo
}

/** La stagione non ha un predefinito fisso: è quella di oggi (viaggioDaRiga). */
export const VIAGGIO_PREDEFINITO: Omit<Viaggio, 'stagione'> = { giorni: 7, tipi: [], opzioni: [] }

/**
 * Le domande che hanno senso solo in certi viaggi: lo sci in montagna o
 * d'inverno. Una risposta rimasta accesa da un viaggio di prima non conta se
 * la sua domanda ora non si fa.
 */
export function domandaVisibile(opzione: Opzione, viaggio: Omit<Viaggio, 'opzioni'>): boolean {
  if (opzione === 'sci') return viaggio.stagione === 'inverno' || viaggio.tipi.some((t) => quota.includes(t))
  return true
}

/** Le risposte che contano davvero: accese e con la domanda visibile. */
export function opzioniAttive(viaggio: Viaggio): Opzione[] {
  return OPZIONI.filter((o) => viaggio.opzioni.includes(o) && domandaVisibile(o, viaggio))
}

/**
 * Le risposte che conviene accendere quando si sceglie un tipo di viaggio: al
 * mare il bagno, in montagna e in rifugio le escursioni (e d'inverno in
 * montagna lo sci), in campeggio si cucina.
 */
export function opzioniSuggerite(tipo: TipoViaggio, stagioneViaggio: Stagione): Opzione[] {
  switch (tipo) {
    case 'mare':
      return ['bagno']
    case 'montagna':
      return stagioneViaggio === 'inverno' ? ['escursioni', 'sci'] : ['escursioni']
    case 'rifugio':
      return ['escursioni']
    case 'campeggio':
      return ['cucina']
    case 'citta':
      return []
  }
}

/** Accende o spegne una risposta, tenendo l'ordine di OPZIONI. */
export function conOpzione(opzioni: readonly Opzione[], opzione: Opzione, accesa: boolean): Opzione[] {
  return OPZIONI.filter((o) => (o === opzione ? accesa : opzioni.includes(o)))
}

/** Accende o spegne un tipo; accendendolo accende anche le risposte suggerite. */
export function conTipo(viaggio: Viaggio, tipo: TipoViaggio, acceso: boolean): Viaggio {
  const tipi = TIPI_VIAGGIO.filter((t) => (t === tipo ? acceso : viaggio.tipi.includes(t)))
  if (!acceso) return { ...viaggio, tipi }
  const suggerite = opzioniSuggerite(tipo, viaggio.stagione)
  return { ...viaggio, tipi, opzioni: OPZIONI.filter((o) => viaggio.opzioni.includes(o) || suggerite.includes(o)) }
}

export interface VoceDaPrendere {
  id: string
  etichetta: string
  dettaglio?: string
  di: Di
  /** I tipi scelti che l'hanno fatta comparire; vuoto se serve sempre. */
  tipi: TipoViaggio[]
  /** Le risposte del wizard che l'hanno fatta comparire. */
  opzioni: Opzione[]
  /** Solo per le voci che dipendono dai giorni. */
  quantita?: number
}

export interface CategoriaDaPrendere {
  id: string
  titolo: string
  /** Come `VoceDaPrendere.tipi` e `.opzioni`, per tutta la categoria. */
  tipi: TipoViaggio[]
  opzioni: Opzione[]
  voci: VoceDaPrendere[]
}

type Regola = { per?: readonly TipoViaggio[]; stagioni?: readonly Stagione[]; con?: readonly Opzione[] }

/** Servono uno dei tipi (se ne chiede), la stagione (se ne chiede) e una delle risposte (se ne chiede). */
function serve(regola: Regola, viaggio: Viaggio, opzioni: readonly Opzione[]) {
  return (
    (!regola.per || regola.per.some((t) => viaggio.tipi.includes(t))) &&
    (!regola.stagioni || regola.stagioni.includes(viaggio.stagione)) &&
    (!regola.con || regola.con.some((o) => opzioni.includes(o)))
  )
}

/** Le risposte accese che fanno comparire la voce (o la categoria), nell'ordine di OPZIONI. */
function perQuali(regola: Regola, opzioni: readonly Opzione[]): Opzione[] {
  return regola.con ? OPZIONI.filter((o) => opzioni.includes(o) && regola.con?.includes(o)) : []
}

/** I tipi del viaggio che fanno comparire la voce (o la categoria), nell'ordine dei tipi. */
function perche(regola: { per?: readonly TipoViaggio[] }, tipi: readonly TipoViaggio[]): TipoViaggio[] {
  return regola.per ? TIPI_VIAGGIO.filter((t) => tipi.includes(t) && regola.per?.includes(t)) : []
}

/** Le categorie e le voci che servono per il viaggio, con le quantità; le categorie vuote spariscono. */
export function listaPerViaggio(viaggio: Viaggio, catalogo: readonly Categoria[] = CATALOGO): CategoriaDaPrendere[] {
  const opzioni = opzioniAttive(viaggio)
  return catalogo
    .filter((c) => serve(c, viaggio, opzioni))
    .map((c) => ({
      id: c.id,
      titolo: c.titolo,
      tipi: perche(c, viaggio.tipi),
      opzioni: perQuali(c, opzioni),
      voci: c.voci
        .filter((v) => serve(v, viaggio, opzioni))
        .map((v) => ({
          id: v.id,
          etichetta: v.etichetta,
          di: v.di ?? 'entrambi',
          tipi: perche(v, viaggio.tipi),
          opzioni: perQuali(v, opzioni),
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
 * Il viaggio letto dal database; tipi e risposte sconosciuti o ripetuti si
 * scartano, i giorni si riportano tra 1 e 30, la stagione non scelta è quella di oggi.
 */
export function viaggioDaRiga(
  riga: {
    giorni: number
    tipi: readonly string[]
    stagione?: string | null
    opzioni?: readonly string[] | null
    luogo?: string | null
    lat?: number | null
    lon?: number | null
  },
  oggi: Date = new Date(),
): Viaggio {
  const luogo = luogoValido(riga.luogo, riga.lat, riga.lon)
  return {
    giorni: giorniValidi(riga.giorni),
    tipi: TIPI_VIAGGIO.filter((t) => riga.tipi.includes(t)),
    stagione: stagioneValida(riga.stagione, oggi),
    opzioni: OPZIONI.filter((o) => riga.opzioni?.includes(o)),
    ...(luogo && { luogo }),
  }
}

/** Il viaggio senza luogo: nessun meteo. */
export function senzaLuogo({ luogo: _luogo, ...viaggio }: Viaggio): Viaggio {
  return viaggio
}

/** Il luogo letto dal database; null se manca il nome o le coordinate non sono sulla Terra. */
export function luogoValido(
  nome: string | null | undefined,
  lat: number | null | undefined,
  lon: number | null | undefined,
): Luogo | null {
  const pulito = nome?.replace(/\s+/g, ' ').trim().slice(0, LUOGO_MAX).trim()
  if (!pulito || typeof lat !== 'number' || typeof lon !== 'number') return null
  if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) return null
  return { nome: pulito, lat, lon }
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
  return {
    id,
    titolo,
    tipi: [],
    opzioni: [],
    voci: voci.map((v) => ({ id: v.id, etichetta: v.etichetta, di: v.di ?? 'entrambi', tipi: [], opzioni: [] })),
  }
}
