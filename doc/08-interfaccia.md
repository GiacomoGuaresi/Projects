# 08 · Interfaccia

Due riferimenti:
- **Contenuti** simili al vecchio progetto: tabelle con modifica inline su desktop, card su mobile, modale per il diario.
- **Stile e navigazione** coerenti con **Grocery**: stessa struttura, stesse icone, stesso font, colori diversi.

Interfaccia solo in italiano, solo tema chiaro, stile con **Tailwind CSS**. Le voci si chiamano **Attività**.

## Coerenza con Grocery

| Aspetto | Grocery | Projects |
|---|---|---|
| Intestazione | terracotta piena, scritte bianche, icona dell'app + titolo | **salvia** piena, scritte bianche, icona dell'app + "Projects" |
| Barra di stato del telefono (`theme-color`) | terracotta | salvia (`#587654`) |
| Fondo | panna | verde pastello chiarissimo |
| Menu laterale | bianco | bianco |
| Icone | disegni Lucide a tratto, colore del testo, mai emoji | uguale (lucide-react) |
| Font | `'Avenir Next', 'Segoe UI', system-ui, -apple-system, sans-serif` | uguale |
| Scala | compatta; campi di testo a 16px (niente zoom su iOS) | uguale |
| Animazioni | brevi (~200ms), rispettano "riduci movimento" | uguale |
| Sfondo | doodle a tema cucina | **doodle a tema casa**, stesso sistema (vedi "Sfondo") |
| Larghezza del contenuto su PC | max 720px | **più larga** (tabelle): max ~1200px, intestazione sempre da bordo a bordo |

## Navigazione

Come Grocery: un **menu laterale a scomparsa**, aperto dal pulsante ☰ nell'intestazione. **Da desktop** (almeno 1024px) il menu è **sempre aperto**, come colonna fissa a sinistra, senza ☰ e senza ✕. Si chiude toccando fuori, con ✕, con Esc o scegliendo una voce.

| Gruppo | Voce | Icona Lucide |
|---|---|---|
| Sezioni | **Dashboard** | `layout-dashboard` |
| Sezioni | **Faccende** | `broom` |
| Sezioni | **Valigia** | `luggage` |
| Sezioni | **Foresta** | `trees` |
| Sezioni | **Cestino** | `trash-2` |
| Azioni (staccate) | **Nuova attività** → apre il modale | `plus` |
| Piede | **Widget Android**: apre in una nuova scheda l'ultima Release di ProjectsWallpaper, con l'APK del widget della Foresta | `smartphone` |
| Piede | **Installa l'app** (sparisce se già installata; apre il prompt del browser o le istruzioni) | `download` |

**Pallino della Foresta**: come Catena e Passaporto in Adventures, finché ci sono piante nuove o cambiate (`id:stato` non ancora visti) o arbusti nuovi (faccende fatte dall'ultima visita), accanto a **Foresta** nel menu c'è un **pallino rosso col numero** di quante ne cresceranno, e sul ☰ dell'intestazione (sul telefono) lo stesso numero; batte piano ogni tanto. Sparisce aprendo la Foresta. Il ricordo di cosa è già stato visto sta in `localStorage` (`src/ui/foresta/visti.ts`), per dispositivo.

**"Vai alla foresta"**: nell'intestazione, subito a sinistra del **+**, un pulsante con l'icona `trees` che apre `#/foresta`; su mobile solo l'icona, da desktop anche l'etichetta. Sulla Foresta non c'è.

**Scorciatoia "Nuova attività"**: un pulsante **+** (`plus`) **a destra nell'intestazione**, sempre visibile, così su mobile non serve aprire il menu. Su mobile mostra solo l'icona, da desktop anche l'etichetta "Nuova attività".

## Sfondo

Come Grocery: uno sfondo "doodle" dietro il contenuto.
- Poche icone grandi, **bianche**, sparse e ruotate sul fondo verde pastello, su un riquadro che si ripete senza giunture.
- Icone a tema casa, dallo stesso set Lucide dell'app: `house`, `hammer`, `wrench`, `lightbulb`, `paint-roller`, `key-round`.
- Generato da `scripts/genera-sfondo.ts` (`npm run sfondo`), sul modello dello script di Grocery: seed fisso quindi risultato riproducibile, riquadro 480px, 12 icone, 64–104px, rotazione ±25°, tratto 3px, distanza minima tra le icone. Il risultato è `src/ui/sfondo-casa.svg`, versionato.
- Tabelle, card e modali restano su superficie bianca piena, quindi lo sfondo si vede solo ai margini e non disturba la lettura.

## Accesso

Stessa schermata di Grocery:
- icona dell'app, titolo "Projects", campo **Passphrase**, pulsante **Entra**;
- messaggi distinti per "Passphrase sbagliata" e per l'errore di connessione;
- se Supabase non è raggiungibile per mancanza di configurazione, un avviso dedicato;
- con la sessione condivisa, chi è già entrato in Grocery non vede questa schermata.

## Dashboard

La pagina iniziale (`#/`).

- In alto il titolo **"Progetti"** con il numero di card e, accanto, una fila di **interruttori on/off** a pillola (acceso: salvia chiaro; spento: bianco con bordo). Ognuno è ricordato in un **cookie** (percorso `/Projects/`, durata un anno).
  - **In corso** (`play`, cookie `projects_in_corso`, spento di default): acceso mostra **solo** le attività in corso e **ha la precedenza** sugli altri interruttori, che restano com'erano ma attenuati e non toccabili. Le card senza attività in corso spariscono; l'aggiunta rapida crea l'attività già *In corso* ("Aggiungi attività in corso"). Spento, la vista torna normale.
  - **Completi** (`circle-check`, cookie `projects_completi`, acceso di default): spento nasconde le attività completate dalle card; il conto `completate/totale` non cambia e le card restano, con l'aggiunta rapida. Fanno eccezione i progetti con **tutte** le attività completate: la loro card compare solo con *Completi* acceso.
- Sulla stessa riga il campo **Cerca** (`search`; da telefono su una riga sua, da PC a destra): filtra mentre si scrive, senza distinguere maiuscole, minuscole e accenti, anche a metà parola. Ogni parola scritta deve stare nel **nome del progetto** o nel **titolo** dell'attività (tag compresi). Se il nome del progetto le contiene tutte la card resta **intera** ("software" mostra "Software / Grocery", "Software / Projects"…); altrimenti restano solo le attività trovate, senza aggiunta rapida, e le card senza risultati spariscono. Si somma agli interruttori. Mentre si cerca le card sono **tutte aperte** (il nome non le chiude) e la card delle Faccende non c'è. La ✕ o **Esc** azzerano; la ricerca **non** è ricordata.

- Una **card per progetto** con **tutte** le sue attività, completate comprese.
- Card in tre gruppi: prima i **preferiti**, poi gli altri, poi gli **accantonati**; in ogni gruppo ordine di progetto (A→Z, senza distinguere maiuscole e minuscole), la card **"Senza progetto"** in fondo al suo gruppo.
- **Card collassabili**: toccando il **nome del progetto** nell'intestazione (con un chevron `chevron-down`, ruotato a destra quando chiusa) la card si chiude scorrendo (~200ms, niente animazione con "riduci movimento") lasciando solo l'intestazione, con il conto e la stellina; ritoccandolo si riapre. Di default sono aperte; le chiuse sono ricordate per progetto nel cookie `projects_chiusi` (percorso `/Projects/`, durata un anno), quindi solo su quel dispositivo. Restano chiuse anche con gli interruttori attivi.
- **Stellina** a destra nell'intestazione della card: piena (`star`, colore stella) se preferito, vuota se normale, `star-off` se accantonato. **Toccarla** mette o toglie il progetto dai preferiti (un accantonato diventa preferito). **Tenerla premuta** (~400ms) apre un menu *Preferito* / *Normale* / *Accantonato*, e sotto una riga la voce a parte *Fissato*, che si usa come quello dello stato. La scelta è per progetto (senza distinguere maiuscole e minuscole) e ricordata nel cookie `projects_rilievi` (percorso `/Projects/`, durata un anno), quindi vale solo su quel dispositivo. Da PC (almeno 1024px) **due colonne sfalsate**, come il disegno di `layout-dashboard`: ogni card è alta quanto il suo contenuto e quella sotto le sta subito sotto, senza allinearsi alle righe dell'altra colonna. Sotto, una colonna sola.
- **Fissato**: una puntina che si accende e spegne a parte dal menu della stellina, **indipendente dal rilievo** (fissato e preferito, fissato e accantonato…): l'ordine delle card non cambia. Serve agli elenchi che si svuotano e si riempiono spesso: la card resta **sempre visibile**, anche con tutte le attività completate e "Completi" spento, e anche con "In corso" acceso; resta l'intestazione col campo *Aggiungi attività*. Mentre si cerca vale la ricerca come per le altre. Si vede come una puntina piccola sull'angolo della stellina. Ricordato nel cookie `projects_fissati` (per dispositivo). La card esiste finché il progetto ha almeno un'attività, anche completata: eliminandole tutte sparisce.
- Intestazione della card: icona e nome del progetto, attività **completate sul totale** del progetto (es. `4/10`).
- Dentro la card: prima *In corso*, poi *Da fare*, poi *Bloccate*; a parità di stato la scadenza più vicina (quelle senza dopo), poi titolo.
- **Toccare l'icona dello stato** a inizio riga lo fa avanzare: *Da fare* → *In corso* → *Completo* (con la solita conferma); *Completo* e *Bloccato* → *In corso*.
- **Tenere premuta l'icona dello stato** (~400ms, con una breve vibrazione dove supportata) apre un **menu con tutti gli stati** sopra l'icona (sotto, se in alto non c'è spazio): facendo scorrere il dito sullo stato voluto questo si evidenzia, e **rilasciando lo si imposta** (*Completo* con la solita conferma). Rilasciato fuori dal menu o sullo stato attuale non cambia nulla; rilasciato senza muovere il dito il menu resta aperto e si sceglie con un tocco. Si chiude toccando fuori, con Esc o scorrendo la pagina. Da desktop si apre anche con il tasto destro.
- Ogni attività mostra **solo** l'icona dello stato (con i colori dello stato), il titolo con i badge e il pulsante **Diario** (`book-open`, con un pallino di notifica se ha voci; apre il modale diario); **toccare un punto qualsiasi della riga** fuori dal pulsante apre il modale dettagli; ogni modifica, stato compreso, si fa nel modale dettagli.
- Il **bordo inferiore** di ogni riga è l'**avanzamento**: una linea salvia larga quanto la percentuale, sopra la linea divisoria; al 100% non si mostra.
- **Tenere premuto il titolo** (~400ms) e poi **trascinare in orizzontale** cambia l'avanzamento: si parte dal valore attuale, tutta la larghezza della riga vale 100%, a passi del 5%. Mentre si trascina la linea si ingrossa e sopra la riga compare la percentuale; al rilascio si salva, e non si aprono i dettagli. Non vale per le attività completate, ferme al 100%.
- Le **completate** stanno in fondo alla card, dalla più recente, con il titolo **grigio e barrato**.
- **Aggiunta rapida** come ultima riga di ogni card: campo "Aggiungi attività" (`plus`); Invio (o il pulsante + che compare scrivendo) crea un'attività *Da fare*, 3 stelle, nel **progetto della card** (nessun progetto nella card "Senza progetto"). Il campo si svuota e resta pronto per la successiva; Esc lo svuota. Un errore di salvataggio compare sotto il campo, con il testo conservato.

## Faccende

Attività veloci e ripetitive che si spiegano da sole ("Passare l'aspirapolvere"): **solo il titolo** e **da fare / fatta**. Niente progetto, avanzamento, diario o tag.

- Una **card "Faccende"** (`broom`) nella **Dashboard**: è la **prima card delle colonne**, larga come quelle dei progetti (mezza pagina da PC). La stessa card, da sola, nella pagina **Faccende** (`#/faccende`).
- Colore **post-it giallo**: fondo `#FFFBE3` (molto chiaro), bordi e divisori `#EFE4B0`, così si distingue dalle card bianche dei progetti.
- Intestazione con le faccende **fatte oggi sul totale di oggi** (es. `2/5`): le ricorrenti fatte nei giorni scorsi non contano.
- Prima le **da fare**, dalla più vecchia; poi le **fatte** oggi, dalla più recente, **grigie e barrate**; in fondo le **ricorrenti fatte**, da quella che torna prima.
- **Toccare l'icona** a inizio riga (`circle` / `circle-check`) la segna fatta, senza conferma; toccarla di nuovo la riporta da fare.
- **Toccare il titolo** lo rende modificabile: Invio o clic fuori salvano, Esc annulla; un titolo svuotato non si salva.
- A fine riga il **cestino** (`trash-2`), **sempre visibile** come il pulsante Diario delle attività: elimina subito la faccenda, **senza conferma** (è un'attività usa e getta).
- Le fatte restano visibili **fino a mezzanotte**, poi si **eliminano da sole** (all'apertura dell'app o al ritorno in primo piano). Le **ricorrenti** fatte invece **restano nei completi** finché non tornano da fare, con sotto il titolo, in piccolo, **quando tornano** ("torna domani", "torna ven 12 dic", "in pausa").
- Gli interruttori della Dashboard valgono anche qui: con **In corso** acceso o **Completi** spento le fatte si nascondono. Nella pagina Faccende si vedono sempre.
- **Aggiunta rapida** come ultima riga, uguale a quella delle card dei progetti: "Aggiungi faccenda".
- Le faccende non compaiono nel modale "Nuova attività".
- Una faccenda creata da una ricorrenza ha accanto al titolo una piccola icona del tipo: `calendar-sync` per le **periodiche**, `hourglass` per le **programmate**.
- Una faccenda **di qualcuno** ha prima del titolo una **chip col nome per esteso**, nei colori della valigia: **Jack** blu, **Ale** rossa. Fatta, è più chiara. **Tenendo premuto il titolo** di una faccenda da fare (o col tasto destro) si apre il menu **"Di chi è?"**: *Jack*, *Ale* e *Tutti* (per quelle a turno solo Jack o Ale): "questa volta la faccio io". Vale anche per le faccende normali. Le ricorrenti fatte **a turno** dicono sotto anche a chi tocca la prossima: "torna lun 21 dic · tocca ad Ale".
- Toccare l'icona di una **periodica** fatta la riporta da fare, come le altre. Toccare quella di una **programmata** fatta chiede **"Rifatta oggi?"**: confermando conta come fatta oggi (spunta l'arbustino) e i giorni per la prossima volta ripartono da oggi.

## Faccende ricorrenti

Pulizie e attività periodiche che si aggiungono da sole alle faccende ([04](04-modello-dati.md), `ricorrenze`). Di due tipi:

- **Periodica** (`calendar-sync`): torna sempre negli stessi giorni del calendario, anche se fatta prima o dopo. Es. la plastica il venerdì, quando passa il camion.
- **Programmata** (`hourglass`): torna N giorni (o settimane) dopo l'ultima volta che la si fa. Es. innaffiare le piante: se si fa tardi, meglio aspettare qualche giorno che innaffiarle troppo spesso.

- Nella pagina **Faccende**, sotto la card, una card bianca **"Ricorrenti"** (`repeat`): una riga per regola con l'icona del tipo, titolo, frequenza a parole ("Ogni 2 settimane, lunedì e giovedì", "Ogni mese il 15", "Ogni anno l'8 dicembre"; per le programmate "Ogni 3 giorni dall'ultima volta") e **prossima** data ("oggi", "domani", "ven 3 ott"), più "· tocca a Jack" per quelle a turno; a destra la chip della persona, o `arrow-left-right` per quelle a turno; quelle in pausa grigie con `pause`. Ultima riga **"Nuova ricorrente"**.
- **"Nuova ricorrente"** apre un **wizard** (a schermo intero su mobile), una domanda per passo, con la barra di avanzamento e *Indietro* / *Avanti*:
  1. **Cosa c'è da fare?** il titolo (Invio passa avanti);
  2. **Di chi è?** quattro righe grandi: *Tutti* (`users`), *Jack*, *Ale* (col pallino del loro colore), che al tocco passano avanti, e *A turno* (`arrow-left-right`), che chiede prima **Chi comincia?** Jack o Ale;
  3. **Che tipo di faccenda è?** due righe grandi, *Periodica* e *Programmata*, con un esempio; al tocco passano avanti;
  4. **Ogni quanto?** per le periodiche righe grandi *Ogni giorno · Ogni settimana · Ogni 2 settimane · Ogni mese · Ogni anno*, che al tocco passano avanti da sole; *Personalizzata* apre "Ogni [− N +]" con *giorni / settimane / mesi / anni*. Per le programmate *Ogni 2 giorni · Ogni 3 giorni · Ogni settimana · Ogni 2 settimane*, e *Personalizzata* con "Ogni [− N +]" *giorni / settimane*;
  5. **Quando?** per le periodiche i giorni della settimana (L M M G V S D, con *Lun–ven*, *Weekend*, *Tutti*), il giorno del mese (1–30 o *L'ultimo del mese*) o mese e giorno dell'anno; con "ogni N" anche **la prima volta**, tra le prossime N date (per le programmate solo questa, tra le prime 7). Si salta per *Ogni giorno*;
  6. **Tutto giusto?** titolo, regola a parole, di chi ("A turno, comincia Jack"), prima volta e le due dopo (per le programmate "poi N giorni dopo ogni volta che la fai"); *Crea*.
- Toccare una riga apre **lo stesso wizard**, titolo *Modifica ricorrente*, già compilato con le scelte della ricorrenza: ogni passo mostra evidenziata la scelta attuale (toccarla passa avanti), e i segmenti della barra si toccano per **saltare dritti al passo** da cambiare. *Chi comincia* diventa *Adesso tocca a*, *La prima volta* diventa *La prossima volta*. L'ultimo passo ha, sotto il riepilogo, **In pausa** ed **Elimina la ricorrenza** (rosso, con conferma: la faccenda già in elenco resta), e il pulsante **Salva**. Cambiare tipo riparte dalla regola di quel tipo; una periodica che diventa programmata tiene più o meno la sua frequenza, in giorni.
- Non si sceglie una data di inizio: la ricava l'app dalle scelte, e in modifica ritrova quella che dà le stesse date.
- Arrivato il giorno, la faccenda compare nella card (all'apertura dell'app o al ritorno in primo piano). Se quella precedente è ancora da fare **non se ne aggiunge un'altra**; se è fatta, lascia il posto alla nuova. Le programmate, spuntate, ripartono da quel giorno: fatte in ritardo, la volta dopo arriva N giorni dopo. Quelle **a turno** passano all'altro quando si fanno: saltata una volta, resta di chi la doveva fare.

## Valigia

La lista delle cose da mettere in valigia (`#/valigia`), nata dalla [lista di controllo per le vacanze di Action](https://www.action.com/it-it/blog/vacanza/lista-di-controllo-per-le-vacanze/) e poi ritagliata su di noi. Le voci stanno nel codice (`src/dominio/valigia.ts`); viaggio, passo e spunte stanno nel **database**, condivisi tra i telefoni ([04](04-modello-dati.md), `valigia`).

Un **wizard in due passi**, lo stesso su tutti i telefoni: se uno prepara la lista, anche gli altri passano alla lista. Riaprendo l'app a metà valigia si torna lì.

1. **Il viaggio**, un wizard (`src/ui/valigia/`) con **una domanda per schermata** in una card bianca stretta e arrotondata. In alto il riquadro della **scena** della domanda (`Scene.tsx`): un piccolo paesaggio SVG piatto e pastello, disegnato nel codice, che si muove piano; il fondo del riquadro sfuma da una domanda all'altra. Sotto, il **sentiero** dei passi: una linea tratteggiata con un pallino per domanda (toccandolo ci si va) e una **valigetta** che cammina fino a quella di adesso. Poi "Domanda N di M", la domanda e le risposte. In fondo **Indietro**, **Riepilogo** (salta lì) e **Avanti**; sul telefono restano fissi in basso allo schermo. Ci si muove anche con lo **swipe** orizzontale e con le frecce; **S** e **N** rispondono sì e no. Le risposte sono card grandi con l'icona in una bolla, che si accendono di verde con una spunta che si disegna; il sì e il no sono due pulsanti grandi (pieno salvia il sì, grigio il no).
   - Le scene: il **calendario** che sfoglia al numero dei giorni con un sole per giorno (oltre la settimana, una pila di vestiti); la **mappa** piegata in tre dove cade la puntina rossa del luogo scelto (senza luogo, un punto di domanda che galleggia); l'**albero della stagione** scelta (fiori e petali, sole, foglie che cadono, rami spogli e neve); il **panorama** che si compone con i tipi accesi (montagne, rifugio, città, mare, tenda col fuoco; vuoto, una valigetta col punto di domanda); il **mare** col pallone (col sì gli schizzi e l'ombrellone aperto, col no chiuso); il **sentiero** con le impronte e la bandierina; la **neve** con gli sci; il **mappamondo** con l'aereo in orbita; **cielo, binari e strada** dove i mezzi scelti si colorano e passano; la **moka** col vapore; il **papillon** col calice; nel riepilogo la **valigia aperta** con dentro le risposte date, che si chiude premendo **Prepara la lista** prima di passare alla lista. Le domande:
   - **Quanti giorni?**: − N + (da 1 a 30) e le durate rapide *Weekend 2*, *Ponte 4*, *Una settimana 7*, *Due settimane 14*.
   - **Dove andate?** (facoltativa, si salta con Avanti): un campo che cerca mentre si scrive (da 2 lettere, dopo un attimo di pausa) col geocoding di Open-Meteo, in italiano; i luoghi trovati, al massimo cinque, sono card col nome e sotto regione e paese. Toccandone uno (o Invio per il primo) si salva e si passa da soli alla domanda dopo. Un luogo già scelto si vede in una pillola salvia con `map-pin`, **Cambia** e la ✕ per toglierlo. Serve solo per il meteo.
   - **In che stagione?**: *Primavera* (`flower-2`), *Estate* (`sun`), *Autunno* (`leaf`), *Inverno* (`snowflake`); se nessuno l'ha scelta è quella di oggi.
   - **Che viaggio è?**, anche più d'uno: *Mare* (`sun`), *Montagna* (`mountain`), *Rifugio* (`house`), *Città* (`landmark`), *Campeggio* (`tent`). Accendere un tipo accende anche le risposte che di solito vanno con lui: al mare il bagno, in montagna e in rifugio le escursioni (d'inverno in montagna anche la neve), in campeggio la cucina.
   - Sì / No: **Farete il bagno?** (`waves`), **Farete escursioni?** (`footprints`), **Andrete sulla neve?** (`mountain-snow`, solo in montagna, in rifugio o d'inverno), **Andate all'estero?** (`globe`), **Cucinerete?** (`cooking-pot`), **Ci sono serate eleganti?** (`sparkles`). Toccando una risposta (e una stagione) si passa da soli alla domanda dopo.
   - **Come viaggiate?**, anche più d'uno: *Auto* (`car`), *Aereo* (`plane`), *Treno* (`train-front`).
   - **Riepilogo**: le risposte come pillole (toccandone una si torna alla sua domanda), quante voci avrà la lista e il pulsante salvia **Prepara la lista** (`arrow-right`).

   Ogni risposta si salva subito ed è condivisa (`valigia.opzioni`); a che domanda si è resta sul telefono. Le risposte partono da quelle dell'ultimo viaggio, la stagione da quella di oggi.
2. **La lista**: intestazione "Valigia" con le **caselle spuntate sul totale** (es. `12/80`); una card col riepilogo del viaggio (giorni, luogo con `map-pin`, stagione, tipi e risposte del wizard con le loro icone: `flower-2`, `sun`, `leaf`, `snowflake` per le stagioni), la barra di avanzamento, l'interruttore **Nascondi prese** (`eye-off`) e la legenda dei colori con le caselle prese da ciascuno: **Jack** (blu), **Ale** (rossa), **Comuni** (arancioni). Poi le card delle categorie e **in fondo** il pulsante **Nuova valigia** (`rotate-ccw`), molto evidente: pieno salvia, alto e largo quanto la lista. Chiede conferma con un modale, toglie tutte le spunte, cancella le voci aggiunte e torna al passo 1.

- Sotto il riepilogo la card **Meteo** (`cloud-sun`), **solo informativa**: la lista non cambia. La valigia si prepara a ridosso della partenza, quindi il viaggio vale sempre **da domani** per i suoi giorni. Titolo "Meteo a ‹luogo›" con "da domani, N giorni" e **Cambia** (riapre la ricerca del luogo). Sotto una riga di riassunto (da minima a massima, quanti giorni di pioggia) e un **riquadro per giorno** che scorre in orizzontale: giorno della settimana e data, l'icona del cielo (`sun`, `cloud`, `cloud-fog`, `cloud-rain`, `cloud-lightning`, `cloud-snow`), massima, minima e la probabilità di pioggia (`droplets`). Le previsioni di Open-Meteo arrivano a 16 giorni da oggi compreso; i giorni oltre sono il **clima tipico**, la media degli stessi giorni negli ultimi 3 anni (archivio di Open-Meteo): riquadri chiari col bordo tratteggiato e la scritta "tipico", e una nota sotto che lo spiega. Le letture restano un'ora nella memoria del browser e si rifanno al cambio di luogo o di giorni e al ritorno in primo piano. Senza luogo la card mostra il campo per sceglierlo; se Open-Meteo non risponde dice "Meteo non disponibile adesso" e la lista va bene lo stesso. Il luogo è condiviso in tempo reale come il resto del viaggio, e "Nuova valigia" lo svuota.
- Una card per **categoria**, in colonne (1 su mobile, 2 da tablet e PC), con le prese sul totale nel titolo (verde quando è completa): bagaglio a mano, abbigliamento, beauty, tecnologia, giochi e letture, spiaggia, escursioni, per dormire in rifugio, campeggio. Le voci senza tipo servono sempre; le altre se il viaggio ha almeno uno dei loro tipi (quelle da escursione valgono per *Montagna* e per *Rifugio*). Alcune voci dipendono anche dalla **stagione** (es. cappotto e berretto in autunno e inverno, abiti leggeri in primavera ed estate, repellente per zanzare d'estate): devono andare bene sia il tipo sia la stagione, quindi le ciaspole compaiono solo in *Montagna* o *Rifugio* d'inverno. Le categorie senza voci spariscono. Le risposte del wizard fanno comparire le loro voci: il bagno la card **Spiaggia o piscina** e il costume (snorkeling, borsa frigo e thermos solo al mare), le escursioni la card **Escursioni** e gli scarponi, la neve la card **Neve e sci**, l'estero la card **Per l'estero** e l'adattatore, la cucina la card **Cucina**, le serate eleganti vestito e scarpe eleganti, l'aereo carte d'imbarco, bustina dei liquidi e cuscino, il treno i biglietti, l'auto documenti e caricatore da auto. Una risposta rimasta accesa la cui domanda ora non si fa (la neve al mare d'estate) non conta.
- Accanto al nome di una voce, i **simbolini dei tipi** scelti che l'hanno fatta comparire, piccoli e grigi, con le stesse icone delle pillole: uno per tipo (la protezione solare con *Mare* e *Rifugio* accesi ne ha due). Le categorie che dipendono per intero da un tipo (spiaggia, escursioni, rifugio, campeggio) hanno il simbolino nel titolo della card, non su ogni riga.
- L'ultima card, **Per questo viaggio**, c'è sempre e raccoglie le **voci aggiunte a mano**, valide solo per questa valigia. In fondo alla card il campo con il `+` (come l'aggiunta rapida della Dashboard), con accanto una select per scegliere **di chi è**: *Tutti e due* (predefinito), *Jack*, *Ale*, *Comune*; Invio aggiunge e il campo resta pronto per la voce successiva. Ogni voce aggiunta ha in fondo alla riga una `x` per toglierla, senza conferma. Da vuota la card dice "Niente di aggiunto." e non mostra il conteggio. Le voci aggiunte contano nei totali come le altre e compaiono subito sugli altri telefoni.
- Alcune voci **raggruppano** più cose e le elencano sotto l'etichetta, in piccolo (es. **Portafogli**: carta d'identità, patente, tessera sanitaria, bancomat / carta di credito, contanti; **Farmaci**; **Trucchi**; **Letture**; **Giochi**). Si spuntano con un tocco solo.
- Le voci che dipendono dalla durata mostrano la **quantità** (`×4`): intimo, calzini, magliette e calze da trekking uno al giorno, fino a 7 (oltre si lava), senza scorta perché il cambio del primo giorno, di solito il viaggio, si parte già indossandolo e fa da scorta; pantaloni uno ogni 2 giorni, pigiama uno ogni 2 settimane.
- **Di chi è ogni voce**: di tutti e due, una casella a testa (il predefinito, es. le mutande); di uno solo (es. il rasoio è di Jack, le lenti di Ale); oppure **comune**, una casella sola per la coppia (es. le chiavi di casa, i giochi, la tenda).
- A inizio riga **due colonne di caselle**, allineate tra le righe: a sinistra **Jack** (blu), a destra **Ale** (rossa). Una voce di uno solo lascia vuoto il posto dell'altro; una voce comune ha una **casella rettangolare larga quanto le due**, gialla da vuota e arancione da presa. Ogni casella porta la sigla **J**, **A** o **Com**; come il pulsante dello stato hanno **solo il fondo, senza bordo**: chiaro con la sigla colorata da vuote, pieno con solo `check` bianco, senza sigla, da prese.
- Una voce è **presa** quando lo sono tutte le sue caselle: allora il testo diventa grigio e barrato, e "Nascondi prese" la toglie. I conteggi, delle card e in cima, sono per casella.
- **Animazioni** (solo CSS, `src/index.css`): le domande del wizard scorrono avanti e indietro; spuntando una casella fa uno **schiocco** e la spunta si **disegna**, il testo si **barra** da sinistra a destra; con "Nascondi prese" una voce appena presa resta in vista un attimo e poi **si richiude** (accendendo l'interruttore si richiudono tutte le prese, spegnendolo si riaprono); una voce aggiunta tolta con la `x` si richiude prima di sparire; le card entrano una dopo l'altra; il conteggio di una card completa diventa verde con una spunta e schiocca, una card vuota per "Nascondi prese" dice "Tutto in valigia." con la valigia che rimbalza; con tutto preso la barra diventa verde e compare **"Valigia pronta! Buon viaggio."**. Con "riduci movimento" tutto cambia di colpo.
- **Sincronizzata in tempo reale**: una spunta, un cambio di giorni, stagione o tipi, "Prepara la lista" e "Nuova valigia" compaiono subito sugli altri telefoni aperti (Supabase Realtime). La pagina rilegge tutto anche all'apertura, al ritorno in primo piano e quando la connessione torna.
- Ogni modifica si vede subito; se il salvataggio non riesce compare l'avviso e la valigia si rilegge. Durante il primo caricamento "Carico la valigia…", in caso di errore il messaggio e **Riprova**.
- Solo **"Nascondi prese"** resta sul telefono, nel cookie `projects_valigia_nascondi`. Una voce tolta dal catalogo sparisce anche dalle spunte.

## Foresta

Una piccola gamification (`#/foresta`), ispirata a Forest e Treedom: un'**isola isometrica in rilievo** sospesa nel cielo, grande quanto tutta la pagina, che cresce con quello che si completa e **vive col tempo vero**: stagione, ora del giorno e meteo di Milano. In alto a sinistra un pannello col titolo e i numeri ("Foresta · 32 alberi · 10 boschetti · 1 arbusto"), in alto a destra **+** e **−**.

- Ogni **attività** è una pianta che cresce col suo stato: **da fare** un germoglio, **in corso** o **bloccata** un alberello, **completa** un albero. Le attività dello stesso progetto formano un **boschetto** su una zolla di un **verde suo** (dall'oliva al verde acqua, ricavato dal nome con `verdeZolla()`, sempre lo stesso per lo stesso progetto); il **nome** del boschetto non si vede sempre, compare sotto la zolla solo passandoci sopra col mouse o toccandolo. Quelle senza progetto stanno nel boschetto **Sparsi**. I progetti con lo stesso nome prima dello `/` ("Software / Projects", "Software / Grocery", e anche "Software" da solo) sono una **famiglia**: ognuno resta un boschetto con la sua zolla e i suoi numeri, ma stanno **uno accanto all'altro**, con verdi vicini alla tonalità della famiglia. La famiglia si ricava dal nome con `famigliaProgetto()`, niente nel database. La foresta si legge sempre da `attivita`: se un'attività si riapre, il suo albero torna alberello; se si elimina, la pianta sparisce. Le piante stanno in ordine di creazione, quindi crescendo restano al loro posto.
- Ogni **faccenda fatta** è un **arbusto** di sottobosco, più fitti al margine della foresta, dal conto `contatori.faccende_fatte` ([04](04-modello-dati.md)).
- Gli alberi sono **SVG disegnati nel codice** (`src/ui/foresta/Albero.tsx`): dodici specie: abete, chioma tonda, betulla, cipresso, **quercia** (larga e bassa), **salice** piangente (d'inverno restano i rametti gialli), **pioppo** colonnare, **pino** domestico a ombrello (sempreverde), **acero** (d'autunno sempre rosso acceso), **larice** (conifera che d'autunno si fa d'oro e d'inverno perde gli aghi), **ciliegio** (in primavera sempre in fiore, d'estate con le ciliegie) e **ulivo** (grigio-verde, sempreverde, con le olive). Ogni **famiglia** di boschetti ha **la sua specie** (tutti i "Software / …" lo stesso albero; un progetto senza `/` è una famiglia da solo), scelta dal nome della famiglia con `specieBoschetti()`: tutte diverse finché bastano, poi ripetute il meno possibile; si sceglie dalla famiglia più vecchia, quindi un progetto nuovo non cambia la specie degli altri. Gli Sparsi restano misti, con la specie dall'id. Altezza e verde vengono dall'id dell'attività, quindi l'alberello diventa proprio quell'albero. Circa un albero completo su tre, scelto dall'id, porta qualche frutto (d'estate e d'autunno). Nel pannello del titolo, sotto i numeri, quante piante sono in crescita e quante bloccate.
- La disposizione è nella logica pura (`src/dominio/foresta.ts`): è **una foresta sola e fitta**. Il primo boschetto parte dal centro e ognuno cresce prendendo sempre la casella libera attaccata più vicina al suo punto di partenza, così si incastra tra quelli già messi. I boschetti di una **famiglia si toccano** (il secondo parte dal bordo della famiglia); tra **famiglie diverse** resta sempre **una casella di sentiero**, anche negli angoli: una famiglia nuova parte appena oltre il sentiero, il più vicino possibile al centro. Gli alberi di un boschetto vanno in ordine di creazione, quindi un albero nuovo non sposta gli altri; i boschetti più vecchi stanno al centro.
- **Terreno** (`src/dominio/terreno.ts`): colline a gradini (4 livelli) da un rumore con seed fisso sulle coordinate, quindi allargandosi la foresta non cambia le colline che c'erano; **laghetti** nelle conche, **sentieri** tra una famiglia e l'altra (le caselle libere che ne toccano due): la casella resta prato e sopra corre una striscia di terra battuta larga mezza casella verso le caselle di sentiero accanto (in diagonale solo se non ci si arriva per lato), che dentro la casella ondeggia un po' a S (verso e ampiezza fissi per casella) e ai bordi esce dritta, così le caselle si raccordano, qualche **roccia** in alto. Tutta la foresta sta su un **pianoro** alla quota della prima zolla, raccordato al resto di un livello al massimo, senza acqua attorno; al margine il sottobosco è piano e senza rocce. Caselle e oggetti si disegnano in un solo ordine di profondità (`src/ui/foresta/Scena.tsx`), così una collina davanti copre la base di un albero dietro.
- Toccando un albero (o la sua zolla) si **illumina il suo boschetto**, il resto si spegne, e in basso compare un pannello col nome del progetto, la barra delle completate e le attività per stato (completate, in corso, da fare, bloccate), con la data del primo e dell'ultimo albero. Toccando il prato vuoto o ✕ si torna a tutta la foresta.
- **Gesti** (`src/ui/foresta/useGesti.ts`): un dito o il mouse **trascinano** il prato, con un po' di inerzia; **due dita** (pinch) ingrandiscono e rimpiccioliscono attorno al punto tra le dita, da 1× a 4×; da PC lo stesso con la **rotella del mouse** o il **pinch del trackpad**, attorno al puntatore (la rotella non scorre il prato: si trascina); **+** e **−** ingrandiscono di 1,5× attorno al centro. Sulla Foresta il browser **non ingrandisce la pagina** (`touch-action: none` e, su Safari, gli eventi `gesture` bloccati); nel resto dell'app lo zoom del browser resta, per l'accessibilità. Su telefono in verticale si parte da 1,5×.
- Le piante nuove o cambiate di stato dall'ultima visita **spuntano** con una breve animazione (le coppie id e stato già viste stanno in `localStorage`).
- Le piante create o modificate **oggi** (`modificata_il` di oggi) hanno per tutta la giornata un **alone chiaro che pulsa** e **scintille dorate** che brillano a turno attorno alla chioma; ferme con meno movimento, non nello sfondo.
- Confermando *Completo* compare per circa 3 secondi una card **"Albero piantato"** (`src/ui/foresta/AlberoPiantato.tsx`): sulla zolla del boschetto (il suo verde) la pianta di quell'attività, la stessa della Foresta (seed, specie della famiglia, stagione e festa di oggi), cresce da com'era (germoglio o alberello) ad albero, con un rimbalzo, foglioline che saltano via e scintille; sotto "N° albero in *progetto*" e **Vedi nella Foresta**. Si chiude da sola, con un tocco o con Esc. La pianta resta "nuova" per il pallino rosso: aprendo la Foresta la si vede crescere di nuovo lì.
- Spuntando una **faccenda** un **arbustino** (lo stesso disegno del sottobosco) spunta dal pulsante e vola via in poco più di un secondo; sta in un portale, così si vede anche se la riga sparisce con "solo da fare". Togliendo la spunta, niente.

### Tempo e stagioni

L'ambiente (`src/dominio/ambiente.ts`, `src/ui/foresta/useAmbiente.ts`) segue il **calendario e l'ora del telefono** e il **meteo vero** di Milano (costante `CASA`), letto da [Open-Meteo](https://open-meteo.com/) (gratis, senza chiave, nessun dato personale: solo le coordinate fisse), tenuto mezz'ora in `localStorage` e riletto ogni mezz'ora e quando l'app torna in primo piano. Se Open-Meteo non risponde: sereno, alba e tramonto calcolati con la formula del sole. Nel pannello del titolo l'ultima riga dice stagione e meteo ("Autunno · pioggia a Milano").

- **Stagioni** (astronomiche: 21/3, 21/6, 23/9, 21/12): **primavera** verde tenero, qualche ciliegio rosa, fiorellini sul prato e petali che volano; **estate** come d'origine, lucciole di notte; **autunno** chiome dal rosso all'ambra (per lo più arancio), prato verde muschio smorzato con pareti bruno-oliva, boschetti dall'arancio all'oro, foglie a terra e foglie che cadono; **inverno** neve sul prato, laghetti ghiacciati, latifoglie spoglie con la neve sui rami, abeti, cipressi, rocce e arbusti innevati.
- **Giorno e notte** dall'alba e dal tramonto veri: transizioni di 50 minuti con cielo rosa, sole di giorno, di notte cielo blu con **stelle** che brillano e la **luna nella sua fase reale**; un velo blu sull'isola in proporzione al buio.
- **Meteo**: nuvole quante ne vuole il cielo (grigie con pioggia e temporale), **pioggia** obliqua col vento, **neve**, **lampi** col temporale, velo di **nebbia**; col brutto tempo l'isola si scurisce un po'.
- **Vento**: alberi e arbusti ondeggiano dalla base, ognuno col suo ritmo; l'ampiezza e la velocità delle nuvole vengono dal vento vero (`--vento`, 0–1).
- **Animaletti**: stormi di uccelli che attraversano il cielo di giorno quando non piove; farfalle attorno ai boschetti (una per famiglia) in primavera ed estate.
- Pioggia, neve, foglie, petali, lucciole e lampi sono un solo `<canvas>` (`src/ui/foresta/Particelle.tsx`); il resto sono animazioni CSS e SVG. Con **"riduci movimento"** il canvas non parte, nuvole e stelle stanno ferme, uccelli e farfalle spariscono.
- **Prova la foresta** (override temporaneo, mai inviato al server): tenendo premuto il pannello del titolo, o con **Alt+Shift+F**, si apre un selettore con stagione, ora (alba, giorno, tramonto, notte), meteo, vento (calma, brezza, forte) e festa (le sette, o *Nessuna* per vederla senza decorazioni) da forzare; "Vero" torna al reale. Dalla **console dei DevTools**, finché la Foresta è aperta: `foresta.stagione('inverno')`, `foresta.ora('notte')`, `foresta.meteo('temporale')`, `foresta.vento(0.8)` (da 0 a 1), `foresta.festa('natale')` (o `'nessuna'`); senza argomento un comando torna al vero, `foresta.reset()` toglie tutto, `foresta.stato()` mostra l'ambiente attuale. Un valore sbagliato è segnalato in console con quelli ammessi. L'override sta in `sessionStorage`: sopravvive al ricaricamento ma finisce chiudendo la scheda.

### Feste

Nei giorni di festa la foresta si decora (`src/dominio/feste.ts` per il calendario, `src/ui/foresta/Feste.tsx` per il disegno). La festa si ricava dalla data del dispositivo, quindi vale anche nello **sfondo** di ProjectsWallpaper; se due feste si sovrappongono **vince la più breve**.

| Festa | Quando | Decorazioni |
|---|---|---|
| **Natale** | 8 dicembre – 6 gennaio | palline e lucine su circa due alberi su cinque (di notte le lucine brillano), una **stella** in cima al primo albero completo di ogni famiglia, **pacchi** sul prato |
| **Capodanno** | 31 dicembre – 1 gennaio (vince su Natale) | **fuochi d'artificio** di notte, **coriandoli dorati** di giorno |
| **Epifania** | 6 gennaio (vince su Natale) | la **Befana** sulla scopa in cielo, **calze** appese a qualche albero |
| **Carnevale** (ambrosiano) | i dieci giorni fino al sabato dopo le Ceneri (da Pasqua − 52 a Pasqua − 43) | **coriandoli** che cadono, **stelle filanti** tra le chiome |
| **San Valentino** | 14 febbraio (vince sul Carnevale) | **cuoricini** che salgono, cuori tra le chiome |
| **Pasqua** | dalla Domenica delle Palme a Pasquetta | **uova** colorate sul prato e un **coniglietto** |
| **Halloween** | 24 – 31 ottobre | **zucche** intagliate sul prato (accese di notte), **ragnatele** su qualche albero, **pipistrelli** dalla sera |

La Pasqua si calcola con l'algoritmo di Meeus. Quali alberi e quali caselle si decorano lo sceglie il seed: le caselle sono quelle di prato libere a due passi dalla foresta, una ogni otto alberi (da 3 a 24), quindi la foto dello sfondo non cambia da un'ora all'altra. Con meno movimento (lo sfondo) fuochi, Befana, pipistrelli, coriandoli e cuori restano fermi dove sono, ma si vedono.

### Modalità sfondo

`#/foresta?sfondo` mostra **solo la scena**, a tutto schermo e senza intestazione, menu, pannelli né pulsanti; le piante sono tutte già cresciute (niente animazione) e lo zoom parte da 1×. Quando attività, arbusti e meteo sono arrivati segna `data-sfondo-pronto` su `<html>`. Serve al repo **ProjectsWallpaper**, che ogni ora la fotografa (con "riduci movimento" e l'ora di Roma) e pubblica la PNG usata come sfondo da PC e telefono. Senza sessione chiede la passphrase come il resto dell'app.

**Overlay** (`src/ui/foresta/OverlaySfondo.tsx`): con `pannelli=oggi,numeri` sopra la scena c'è una card a vetro scuro, in una delle quattro posizioni (`posizione=basso-sinistra`, il valore predefinito, oppure `alto-sinistra`, `basso-destra`, `alto-destra`), staccata dai bordi per non finire sotto la barra dei menu, il Dock o la barra di Windows. Senza `pannelli` c'è solo la scena.
- **oggi**: giorno e stagione; icona del cielo, temperatura e meteo di Milano (la temperatura è `temperature_2m` di Open-Meteo); alba, tramonto e fase della luna col suo nome (`nomeFaseLunare`).
- **numeri**: alberi, boschetti e arbusti; la barra delle completate su tutte le attività; gli alberi piantati negli ultimi 7 giorni, le piante in crescita e quelle bloccate, quando è stato piantato l'ultimo albero ("ieri", "3 giorni fa"). I numeri vengono da `numeriForesta()`, la stessa funzione del pannello del titolo.
- In fondo, "aggiornato alle": la foto cambia ogni ora, quindi **niente orologio**.
- La PNG è pubblica: **solo numeri, meteo e date**, mai titoli di attività o faccende né nomi di progetti.

## Modale dettagli

Aperto toccando una riga della Dashboard; titolo del modale = titolo senza tag.
- Campi modificabili con le regole descritte in "Campi di un'attività": **Titolo** (con sotto la scritta "Scrivi < per aggiungere un tag", come in "Nuova attività"), **Progetto** (con "solo questa / tutte"), **Stato** (conferma per *Completo*), **Avanzamento**.
- Date di creazione, modifica e completamento; pulsante **Diario** (con un pallino di notifica se ha voci) che apre il modale diario sopra.
- In fondo, pulsante **Elimina** (`trash-2`, rosso): senza conferma sposta l'attività nel **Cestino** e chiude il modale, con l'avviso "Spostata nel cestino".

## Cestino

Pagina `#/cestino`, dal menu. Le attività eliminate negli **ultimi 30 giorni**, dalla più recente, ciascuna con titolo senza tag, progetto e i giorni che le restano ("ancora 12 giorni", "sparisce domani"; la data di eliminazione nel tooltip).
- **Ripristina** (`rotate-ccw`): torna dov'era, con stato, avanzamento e diario.
- **✕**: elimina per sempre, con conferma, diario compreso. **Svuota** in alto fa lo stesso con tutte.
- Le cestinate non compaiono altrove: né Dashboard, né Foresta, né suggerimenti del progetto.
- Dopo 30 giorni l'app le elimina da sola alla lettura delle attività, come le faccende fatte.

## Campi di un'attività

| Campo | Visualizzazione | Modifica |
|---|---|---|
| Progetto | icona (iniziali e colore) + nome | clic → campo con suggerimenti; vedi "Cambio del progetto" |
| Titolo | testo con tag come badge | clic → campo di testo, Invio salva, Esc annulla |
| Stato | gruppo di pulsanti con icona e colore | clic sul pulsante; passare a *Completo* chiede conferma |
| Avanzamento | barra + % | clic → slider / numero |
| Azioni | `book-open` diario · `trash-2` elimina (nel modale dettagli) | pallino di notifica sul diario se ha voci |

Icone degli stati: *Da fare* `circle` · *In corso* `play` · *Bloccato* `ban` · *Completo* `circle-check`.

## Cambio del progetto

Quando si modifica il progetto di un'attività **esistente**:

1. Se il progetto di partenza è vuoto, oppure nessun'altra attività lo usa → si salva e basta.
2. Altrimenti compare un dialogo:

   > Cambiare il progetto da **Bagnio** a **Bagno**?
   > **[Solo questa attività]** · **[Tutte le 12 attività di "Bagnio"]** · [Annulla]

   - *Solo questa*: l'attività **passa a un altro progetto**.
   - *Tutte*: è una **rinomina** (o la correzione di un errore di battitura). Chiama `rinomina_progetto` e aggiorna tutte le attività, completate comprese. Se il nuovo nome esiste già, i due progetti si uniscono.
3. Svuotare il campo segue la stessa logica: *Solo questa* toglie il progetto all'attività, *Tutte* lo toglie a tutte.

Nel modale "Nuova attività" non c'è nessun dialogo.

## Modale "Nuova attività"

Campi: **Titolo** (obbligatorio, con i suggerimenti dei tag e sotto la sola scritta "Scrivi < per aggiungere un tag"), **Progetto** (facoltativo, con suggerimenti), **Stato** (default *Da fare*). Invio nel titolo crea l'attività. A schermo intero su mobile.

## Modale diario

- Elenco cronologico, la voce più recente in basso ed evidenziata; le precedenti attenuate.
- Ogni voce mostra data e ora (formato italiano), più "modificata" se è stata cambiata. Nessun autore.
- Azioni sulla voce: **modifica** (inline, Salva/Annulla) ed **elimina** (con conferma).
- In basso: textarea e pulsante *Invia*; Cmd/Ctrl+Invio invia.
- Chiudere (X, Esc, tocco fuori) con una voce scritta e non inviata, o una modifica non salvata, chiede conferma (*Chiudi senza salvare*).

## Icona del progetto

- **Iniziali**: i primi due caratteri del nome, in maiuscolo ("Casa" → **CA**).
- **Colore**: tonalità ricavata da un hash del nome in minuscolo, quindi sempre uguale per lo stesso progetto.
- Saturazione e luminosità adattate alla palette pastello, con testo scuro leggibile.
- Nessun progetto → nessuna icona, testo "—".

## Icona dell'app (PWA)

Stesso sistema di Grocery, colori diversi:
- `public/icona.svg` 512×512, rettangolo con angoli arrotondati (`rx="112"`) pieno;
- disegno Lucide a tratto al centro, color panna `#fffbf6`, spessore 1.8, stessa trasformazione di Grocery;
- **sfondo salvia `#587654`**, disegno **`list-checks`** (lista con spunte), con le due spunte color girasole `#f0c869`;
- stesso disegno, in piccolo e tutto color girasole, nell'intestazione accanto al titolo;
- icone PWA generate con `@vite-pwa/assets-generator` (`npm run icone`), sfondo salvia per le versioni maskable e Apple.

## Tag

Lista fissa nel codice (`src/dominio/tag.ts`).
- Nel titolo si scrivono tra parentesi angolari (`<urgente> Chiamare l'idraulico`) e compaiono come badge con icona e colore.
- Il riconoscimento ignora maiuscole e minuscole; più tag nello stesso titolo sono ammessi.
- I badge si mostrano sempre in **maiuscolo**, e il modale "Nuova attività" inserisce il tag in maiuscolo (`<URGENTE>`).

| Tag | Icona Lucide | Colore | Uso |
|---|---|---|---|
| `urgente` | `flame` | rosso tenue | va fatto presto |
| `fai da te` | `hammer` | sabbia | lavoro manuale da fare in autonomia |
| `guasto` | `wrench` | terracotta tenue | qualcosa da riparare o far riparare |
| `idea` | `lightbulb` | giallo | da valutare, nessun impegno |
| `progetto` | `drafting-compass` | ardesia | non ancora definito, da finire di pensare |
| `inverno` | `snowflake` | blu | da fare d'inverno |
| `estate` | `sun` | arancio | da fare d'estate |
| `cucito` | `scissors` | rosa | lavoro di cucito |
| `natalizio` | `tree-pine` | verde | per Natale |
| `cucina` | `chef-hat` | pesca | ricette e cose da cucinare |
| `bug` | `bug` | acqua | un difetto in un programma o in un'app |
| `scadenza gg/mm/aa` | `calendar-clock` | indaco, **arancio** nei 3 giorni prima, **rosso** il giorno stesso, **allarme** dopo | entro una data |
| `attesa gg/mm/aa` | `hourglass` | lavanda, **allarme** dopo | si aspetta qualcosa per una data |
| `acquisto` | `shopping-cart` | lime | cose da comprare per finire il lavoro |
| `chiamare` | `phone` | cielo | si risolve con una telefonata |
| `pratica` | `file-text` | ocra | burocrazia, bollettini, rinnovi |
| `veloce` | `zap` | corallo | meno di 15 minuti |
| `giardino` | `sprout` | muschio | piante, prato e orto |
| `auto` | `car` | grafite | per l'auto |
| `moto` | `motorbike` | bronzo | per la moto |
| `insieme` | `users` | lampone | da fare in coppia |
| `regalo` | `gift` | malva | compleanni e regali |
| `ia` | `sparkles` | viola | *riservato*: lo aggiungerà l'assistente IA (fase 4) |

- Un tag non in elenco appare come badge neutro (`tag`, grigio).
- **Scadenza** e **attesa** si scrivono con la data dopo il nome, `<scadenza 31/12/26>` o `<attesa 31/12/2026>` (anno a 2 cifre = 2000+). Il badge mostra la data come scritta e, passandoci sopra, "Scade ven 31 ott", "Scaduta ieri", "Atteso per domani" o "Attesa scaduta ieri". Con una data che non esiste (`31/02/26`) il badge è neutro. Scegliendoli dai suggerimenti si inserisce `<SCADENZA >` con il cursore prima del `>`, pronto per la data; mentre la si scrive i suggerimenti tacciono.
- **Date passate** (scadenze e attese): badge **allarme**, fondo rosso acceso `#D62828`, testo bianco in grassetto, da vedere subito. Niente avvisi a parte.
- Nella card, a parità di stato, vengono **prima le attività con la scadenza più vicina** (conta la prima, se ce n'è più d'una), poi le altre; dopo, come sempre, il titolo. L'attesa non cambia l'ordine.
- **Suggerimenti**: in ogni campo del titolo (modale "Nuova attività", modifica inline, modale dettagli), scrivendo `<` compare l'elenco dei tag (badge e uso), filtrato da ciò che segue, prima quelli che iniziano così; mai i riservati. Frecce per scorrere, Invio, Tab o tocco per scegliere, Esc per chiudere l'elenco. Il tag scelto sostituisce quello in corso, in maiuscolo e seguito da uno spazio.
- Scartati: tag che duplicano uno stato (bloccato) o un progetto (casa), e appuntamento, pagamento. Giardino, auto, moto, acquisto e pratica, scartati all'inizio, sono stati ripresi il 2026-10-06.

## Palette *(colori del tema Tailwind, da rifinire in fase di UI)*

| Ruolo | Colore | Note |
|---|---|---|
| Salvia (intestazione, pulsanti principali, icona dell'app) | `#587654` | testo panna/bianco con contrasto ≥ 4.5:1 |
| Salvia scura (hover, testo attivo nel menu) | `#445D41` | |
| Salvia chiara (stati selezionati) | `#7E9F7A` | |
| Girasole (accento sulla salvia: icona dell'intestazione, spunte dell'icona dell'app) | `#F0C869` | l'oro delle altre app di casa |
| Girasole scuro (accento sui fondi chiari: barretta della voce corrente nel menu, icona dell'accesso) | `#8F6A10` | |
| Verde pastello (evidenziazioni, badge) | `#D6E8CF` | |
| Fondo (verde pastello chiarissimo) | `#F3F8F0` | |
| Superficie (card, tabelle, menu) | `#FFFFFF` | |
| Panna (testo su salvia, disegno dell'icona) | `#FFFBF6` | come Grocery |
| Testo | `#2E3A2D` | |
| Testo secondario | `#63725F` | contrasto ≥ 4.5:1 anche sul fondo |
| Bordi | `#DDE6D8` | |
| Pericolo (elimina) | `#A8333A` | lo stesso "pomodoro" di Grocery |

Colori degli stati:

| Stato | Colore |
|---|---|
| Da fare | grigio-azzurro tenue |
| In corso | salvia chiara |
| Bloccato | terracotta tenue |
| Completo | verde pieno |
