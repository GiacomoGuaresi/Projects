# 04 · Modello dati

Tutte le tabelle stanno nello schema Postgres **`projects`**. Come in Grocery, i nomi sono in italiano.

## Diagramma

```mermaid
erDiagram
  attivita ||--o{ voci_diario : "diario"
  ricorrenze |o--o{ faccende : "crea"
  ricorrenze {
    bigint id PK
    text titolo
    text unita
    smallint ogni
    smallint_array giorni
    date inizio
    date prossima
    date ultima
    boolean attiva
    text di
    text turno
    timestamptz creata_il
  }
  faccende {
    bigint id PK
    text titolo
    boolean completa
    timestamptz creata_il
    timestamptz completata_il
    bigint ricorrenza_id FK
    text di
  }
  attivita {
    bigint id PK
    text titolo
    text progetto
    text stato
    smallint avanzamento
    timestamptz creata_il
    timestamptz modificata_il
    timestamptz completata_il
    timestamptz eliminata_il
  }
  voci_diario {
    bigint id PK
    bigint attivita_id FK
    text testo
    timestamptz creata_il
    timestamptz modificata_il
  }
```

## `projects.attivita`

| Campo | Tipo | Vincoli / default | Note |
|---|---|---|---|
| id | bigint | PK, identity | |
| titolo | text | NOT NULL, non vuoto | può contenere tag `<tag>` |
| progetto | text | NULL ammesso | etichetta libera; `trim`, stringa vuota → NULL (trigger) |
| stato | text | NOT NULL, default `'da_fare'`, check in (`da_fare`, `in_corso`, `bloccato`, `completo`) | |
| avanzamento | smallint | NOT NULL, default `0`, check 0–100 | percentuale |
| creata_il | timestamptz | default `now()` | |
| modificata_il | timestamptz | default `now()`, trigger | |
| completata_il | timestamptz | trigger | ordina le completate dalla più recente |
| eliminata_il | timestamptz | NULL ammesso, indice parziale | nel **cestino** da questo momento; `NULL` = non eliminata |

**Cestino** (script `supabase/sql/008_cestino.sql`): eliminare un'attività scrive `eliminata_il`, ripristinarla lo riporta a `NULL`; nessuna delle due cambia `modificata_il`. Eliminare per sempre (dal cestino) cancella la riga e il diario. **Pulizia**: a ogni lettura delle attività l'app elimina quelle con `eliminata_il` di più di 30 giorni fa. Nessun job nel database.

Indici su `stato` e su `lower(progetto)`.

## `projects.voci_diario`

| Campo | Tipo | Vincoli / default | Note |
|---|---|---|---|
| id | bigint | PK, identity | |
| attivita_id | bigint | FK → attivita, `ON DELETE CASCADE`, indice | |
| testo | text | NOT NULL, non vuoto | Markdown |
| creata_il | timestamptz | default `now()` | |
| modificata_il | timestamptz | default `now()`, trigger | "modificata" se diversa da `creata_il` |

Nessun autore: l'account è condiviso.

## `projects.faccende`

Attività veloci e ripetitive, senza attributi ([08](08-interfaccia.md), "Faccende"). Script `supabase/sql/002_faccende.sql`.

| Campo | Tipo | Vincoli / default | Note |
|---|---|---|---|
| id | bigint | PK, identity | |
| titolo | text | NOT NULL, non vuoto | testo semplice, niente tag |
| completa | boolean | NOT NULL, default `false` | |
| creata_il | timestamptz | default `now()` | ordina le da fare |
| completata_il | timestamptz | trigger | `now()` quando diventa completa (o quando una già completa riceve una data nuova: "rifatta", da `012`), `NULL` se riaperta |
| ricorrenza_id | bigint | FK → `ricorrenze`, `on delete set null` | la ricorrenza che l'ha creata; eliminata la ricorrenza, la faccenda resta |
| di | text | `jack` · `ale` · NULL | chi la fa (da `013`); NULL = chiunque. La mette la ricorrenza che la crea; si cambia tenendo premuto il titolo (menu "Di chi è?") |

Indice univoco parziale **`faccende_una_aperta_per_ricorrenza`** su `ricorrenza_id` `where not completa`: al massimo una faccenda da fare per ricorrenza.

**Pulizia**: a ogni lettura (apertura dell'app e ritorno in primo piano) l'app elimina le faccende completate prima della mezzanotte locale del dispositivo **senza `ricorrenza_id`**. Quelle di una ricorrenza restano nei completi finché la ricorrenza non crea la prossima (vedi sotto). Nessun job nel database.

L'app legge ogni faccenda **con la regola della sua ricorrenza** (embed PostgREST `ricorrenza:ricorrenze(...)`): serve per l'icona del tipo e per dire quando torna.

## `projects.ricorrenze`

Le regole delle faccende ricorrenti ([08](08-interfaccia.md), "Faccende ricorrenti"). Script `supabase/sql/003_ricorrenze.sql`, più `009_dal_completamento.sql`, `012_faccende_che_restano.sql` e `013_di_chi.sql`.

Due tipi: **periodica** (`dal_completamento = false`), che segue il calendario, e **programmata** (`dal_completamento = true`), che torna N giorni dopo l'ultima volta che la si fa. Le programmate si salvano **sempre** come `unita = 'giorno'`, `ogni = N` (le settimane sono solo come le mostra il modale); `012` ha convertito quelle esistenti (settimana = 7, mese = 30, anno = 365 giorni).

| Campo | Tipo | Vincoli / default | Note |
|---|---|---|---|
| id | bigint | PK, identity | |
| titolo | text | NOT NULL, non vuoto | il titolo delle faccende create |
| unita | text | `giorno` · `settimana` · `mese` · `anno` | |
| ogni | smallint | 1–365, default 1 | ogni quante unità |
| giorni | smallint[] | solo per `settimana`, lì non vuoto, valori 1–7 | 1 = lunedì … 7 = domenica; `NULL` per le altre unità |
| inizio | date | NOT NULL | prima occorrenza possibile; per mese e anno dà anche il giorno (e il mese) |
| prossima | date | NOT NULL | il giorno in cui creerà la prossima faccenda; la calcola l'app |
| ultima | date | | l'ultimo giorno in cui ha creato una faccenda |
| attiva | boolean | NOT NULL, default `true` | `false` = in pausa |
| dal_completamento | boolean | NOT NULL, default `false` | `true` = programmata: vedi sotto |
| di | text | `jack` · `ale` · `turno` · NULL | di chi sono le sue faccende; NULL = di tutti |
| turno | text | `jack` · `ale`; non NULL solo se `di = 'turno'` | a chi toccherà la prossima faccenda: vedi sotto |
| creata_il | timestamptz | default `now()` | |

**Occorrenze** (`src/dominio/ricorrenze.ts`): *giorno* ogni N giorni dall'inizio; *settimana* nei giorni scelti, una settimana (da lunedì) ogni N a partire da quella dell'inizio; *mese* e *anno* lo stesso giorno dell'inizio ogni N mesi o anni, o l'ultimo del mese se è più corto (31 → 30 aprile, 29 febbraio → 28).

**Creazione delle faccende**: a ogni lettura delle faccende, dopo la pulizia, per ogni ricorrenza attiva con `prossima` ≤ oggi (data locale del dispositivo) l'app
1. sposta `prossima` alla prima occorrenza dopo oggi e segna `ultima = oggi`, **solo se `prossima` è ancora quella letta** (due dispositivi aperti insieme: vince uno solo);
2. elimina le faccende **fatte** di quella ricorrenza, che aspettavano nei completi;
3. inserisce la faccenda con `ricorrenza_id` e `di` (la persona della ricorrenza, o quella di `turno`); se ce n'è già una da fare l'indice univoco la rifiuta, e va bene così.

Le occorrenze saltate (app non aperta per giorni) non si recuperano: si crea una sola faccenda. Salvare una regola ricalcola `prossima` da oggi, senza ripetere il giorno di `ultima`.

**Periodiche**: spuntarle non cambia la regola; tornano nel loro giorno anche se fatte prima o dopo.

**Programmate**: quando si spunta una faccenda di una ricorrenza con `dal_completamento`, l'app (e Nightstand) sposta `inizio` al giorno in cui è fatta e ricalcola `prossima` = quel giorno + N (`dopoCompletamento`). Togliere la spunta non la riporta indietro. Una programmata **già fatta** si può **rifare**: l'app aggiorna `completata_il` (il trigger lo porta a `now()` e conta un arbusto) e la ricorrenza riparte da oggi allo stesso modo.

**A turno** (`di = 'turno'`): la faccenda creata è di chi ha il `turno`. Il turno **passa all'altro quando la faccenda viene fatta** (trigger `passa_turno`, anche da Nightstand) e torna indietro se la si riapre; una rifatta non lo tocca. Se si salta una volta, resta aperta la stessa faccenda, della stessa persona, e non se ne aggiunge un'altra. Cambiare chi fa una faccenda aperta ("questa volta la faccio io") cambia `faccende.di`: chi la fa passa il turno all'altro. Cambiando `di` di una ricorrenza, l'app riassegna anche la sua faccenda aperta. `013` ha unito le coppie fatte a mano "(Jack) X" / "(Ale) X" in una "X" a turno ogni metà del tempo, e trasformato gli altri prefissi in `di`.

## `projects.valigia`, `projects.valigia_spunte` e `projects.valigia_extra`

La valigia condivisa tra i telefoni ([08](08-interfaccia.md), "Valigia"). Le voci stanno nel codice (`src/dominio/valigia.ts`); qui solo il viaggio scelto e le caselle spuntate. Le voci aggiunte a mano per un viaggio stanno in `valigia_extra`. Script `supabase/sql/005_valigia.sql`, più `010_valigia_stagione.sql`, `011_valigia_extra.sql`, `014_valigia_opzioni.sql` e `015_valigia_luogo.sql`.

`valigia`: **una riga sola** (creata dallo script), si legge e si modifica soltanto.

| Campo | Tipo | Vincoli / default | Note |
|---|---|---|---|
| id | boolean | PK, default `true`, sempre `true` | garantisce la riga unica |
| giorni | smallint | 1–30, default 7 | |
| tipi | text[] | NOT NULL, default `{}` | `mare`, `montagna`, `rifugio`, `citta`, `campeggio`; l'app ignora quelli che non conosce |
| stagione | text | `primavera`, `estate`, `autunno`, `inverno` o NULL | NULL finché nessuno la sceglie: l'app usa la stagione di oggi |
| opzioni | text[] | NOT NULL, default `{}` | le risposte accese del wizard: `bagno`, `escursioni`, `estero`, `auto`, `aereo`, `treno`, `cucina`, `elegante`, `sci`; l'app ignora quelle che non conosce. "Nuova valigia" le lascia |
| luogo | text | 1–120 caratteri o NULL | dove si va, il nome scelto dalla ricerca di Open-Meteo; serve solo per il meteo. "Nuova valigia" lo svuota |
| lat, lon | double precision | −90…90, −180…180 o NULL | le coordinate del luogo; `luogo`, `lat` e `lon` sono o tutti pieni o tutti NULL |
| in_lista | boolean | NOT NULL, default `false` | passo del wizard: `false` scelta del viaggio, `true` lista |
| modificata_il | timestamptz | trigger | |

`valigia_spunte`: una riga per **casella spuntata**; spuntare inserisce, togliere la spunta elimina, così due telefoni che spuntano insieme non si sovrascrivono.

| Campo | Tipo | Vincoli / default | Note |
|---|---|---|---|
| chiave | text | PK, `^[a-z0-9-]+(_[ja])?$` | l'id della voce per le comuni, `id_j` / `id_a` per Jack e Ale (`extra-<id>` per le voci aggiunte); l'app ignora quelle di voci che non ci sono più |
| presa_il | timestamptz | default `now()` | |

`valigia_extra`: una riga per **voce aggiunta a mano**, valida solo per questa valigia: "Nuova valigia" le cancella. Si aggiunge e si toglie, non si modifica; togliendola l'app toglie anche le sue spunte.

| Campo | Tipo | Vincoli / default | Note |
|---|---|---|---|
| id | bigint | PK, identity | nelle spunte diventa `extra-<id>` |
| etichetta | text | 1–80 caratteri, senza spazi in testa e in coda | |
| di | text | `entrambi`, `jack`, `ale`, `comune`; default `entrambi` | di chi è, come le voci del catalogo |
| creata_il | timestamptz | default `now()` | |

Le tre tabelle sono nella pubblicazione **`supabase_realtime`**: i telefoni aperti ricevono subito spunte, voci aggiunte e cambi di viaggio.

## `projects.contatori`

I conti che non hanno bisogno di uno storico. Per ora uno solo, `faccende_fatte`: gli **arbusti della Foresta** ([08](08-interfaccia.md), "Foresta"). Le faccende fatte si eliminano a fine giornata, quindi non si possono contare dopo: le conta un trigger mentre succede. Script `supabase/sql/006_foresta.sql`, che parte dalle faccende spuntate al momento.

| Campo | Tipo | Vincoli / default | Note |
|---|---|---|---|
| nome | text | PK | `faccende_fatte` |
| valore | integer | NOT NULL, ≥ 0, default 0 | |

Il conto è **approssimato per scelta**: togliere la spunta lo abbassa, eliminare una faccenda fatta no. La sessione lo legge e basta; lo scrive solo il trigger. Gli alberi invece non hanno tabella: sono le righe di `attivita` con `stato = 'completo'`.

## Viste

- **`projects.attivita_elenco`** (`security_invoker = true`): le colonne di `attivita` più `ha_diario boolean`, usata da tutte le pagine. Comprende le cestinate: le separa l'app.
- **`projects.progetti`** (`security_invoker = true`): `progetto` e numero di attività, raggruppati senza distinzione tra maiuscole e minuscole, senza le cestinate. Alimenta suggerimenti, filtro e domanda "solo questa / tutte".

## Funzioni

| Funzione | Cosa fa |
|---|---|
| `projects.rinomina_progetto(vecchio text, nuovo text)` | aggiorna `progetto` su **tutte** le attività (completate comprese) il cui progetto corrisponde a `vecchio`, senza distinzione di maiuscole e minuscole. Una sola istruzione, quindi tutto o niente. `security invoker`, eseguibile solo da `authenticated`. Se `nuovo` coincide con un progetto esistente, i due progetti si uniscono. |
| `projects.nuova_valigia()` | toglie tutte le spunte e cancella le voci aggiunte e riporta la valigia alla scelta del viaggio (`in_lista = false`) con la stagione di oggi (`stagione = null`) e senza luogo, in una sola chiamata. `security invoker`, eseguibile solo da `authenticated`. |

## Regole nel database (trigger)

| Evento | Effetto |
|---|---|
| insert/update di `attivita` con `stato = 'completo'` | `avanzamento = 100`; `completata_il = now()` se prima non era completa |
| update di `attivita` da `completo` a un altro stato | `completata_il = NULL`; l'avanzamento resta modificabile a mano |
| insert/update di `attivita` | `progetto`: spazi rimossi, stringa vuota → NULL |
| update di `attivita`, `voci_diario` o `valigia` | `modificata_il = now()`; per `attivita` solo se cambia qualcosa oltre a `eliminata_il` |
| update di `faccende` da non fatta a fatta (o viceversa) | `contatori.faccende_fatte` +1 (o −1, mai sotto zero) |
| update di `faccende` già fatta con `completata_il` più recente (rifatta) | `contatori.faccende_fatte` +1 |
| update di `faccende` con `di` da non fatta a fatta (o viceversa), di una ricorrenza a turno | `ricorrenze.turno` all'altra persona (o di nuovo a `di`) |

## Permessi

RLS attiva su tutte le tabelle. Policy "solo la sessione autenticata" (`to authenticated using (true) with check (true)`), come in Grocery. Accesso revocato a `anon`, funzioni comprese. Dettagli in [05](05-sicurezza.md).

## Suggerimenti del progetto

Quando si digita il progetto, l'app propone i valori della vista `progetti`. Se il testo corrisponde a un progetto esistente, a meno di maiuscole e minuscole, si usa la grafia già presente: così "casa" e "Casa" non diventano due progetti.
