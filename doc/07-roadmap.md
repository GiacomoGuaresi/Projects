# 07 · Roadmap

## Fase 0 · Progettazione ✅
- [x] Vecchio progetto spostato in `OLD/`
- [x] Bozza della documentazione
- [x] Quattro giri di Q&A
- [x] Scelta dei tag
- [x] Documentazione senza punti aperti

## Fase 1 · Fondamenta ✅
- [x] `git init`, LICENSE MIT
- [x] Repository pubblico `Projects` su GitHub, variabili impostate, Pages attivo, primo deploy riuscito
- [x] Scaffold Vite + React + TS + Tailwind, Vitest
- [x] `.env.local` con le variabili di produzione di Grocery
- [x] `supabase/sql/001_schema.sql`: schema `projects`, tabelle, viste, trigger, funzione di rinomina, RLS, grant
- [x] Script applicato al progetto di produzione e verificato (RLS, policy, permessi di `anon`)
- [x] Schema `projects` esposto nella Data API
- [x] Accesso con passphrase verificato in locale
- [x] Sessione condivisa con Grocery verificata online (cookie di Grocery portato su `/`)
- [x] **Nel repo Grocery**: cookie di sessione da `/Grocery/` a `/`, per condividere la sessione ([05](05-sicurezza.md))

## Fase 2 · MVP ✅

Step piccoli e incrementali: ognuno si chiude con test verdi, build riuscita, **prova in locale** e un commit. Si passa al successivo solo dopo la prova.

- [x] **2.1 · Dominio puro con test**: tag, icona e suggerimenti del progetto, "solo questa / tutte", ordinamento e sezioni, filtri, paginazione, checklist Markdown (`src/dominio/`)
- [x] **2.2 · Dati**: query tipizzate su `attivita_elenco` (elenco, crea, modifica, elimina, rinomina progetto). Prova: la verifica provvisoria della Fase 1 elenca i titoli veri
- [x] **2.3 · Guscio**: intestazione salvia con ☰ e +, menu laterale (Dashboard, Attività), routing con hash, pagine vuote. Prova: navigazione su mobile e desktop
- [x] **2.4 · Dashboard in sola lettura**: tre sezioni collassabili con conteggio; riga (desktop) e card (mobile) con icona del progetto, titolo con badge dei tag, stato, stelle, barra
- [x] **2.5 · Nuova attività**: modale con titolo, progetto, stato, priorità (tolta il 2026-10-07); dal + e dal menu
- [x] **2.6 · Modifica inline**: titolo, stato (conferma per *Completo*), priorità (tolta il 2026-10-07), avanzamento
- [x] **2.7 · Cambio del progetto**: campo con suggerimenti e dialogo "solo questa / tutte"
- [x] **2.8 · Pagina Attività**: elenco completo, elimina con conferma
- [x] **2.9 · Filtri**: testo, stato, priorità, progetto, "Mostra completate", *Azzera*, paginazione 25/50/100 (e 50 per sezione in dashboard)
- [x] **2.10 · Descrizione**: modale Markdown con checklist, modifica; descrizione e aiuto sintassi nel modale "Nuova attività" (tolta il 2026-09-25, vedi [09](09-decisioni.md))
- [x] **2.11 · Diario, lettura e aggiunta**: modale con le voci in ordine, la più recente evidenziata, Cmd/Ctrl+Invio
- [x] **2.12 · Diario, modifica ed eliminazione** delle voci ("modificata")
- [x] **2.13 · Sfondo doodle** a tema casa (`npm run sfondo`)
- [x] **2.14 · "Installa l'app"** nel menu, come Grocery
- [x] **2.15 · Rifinitura**: colori di stati e tag, animazioni brevi, controllo responsive

## Fase 3 · Pubblicazione ← *prossima*
- [x] Workflow `pubblica.yml`
- [x] PWA: `public/icona.svg` e icone generate con `@vite-pwa/assets-generator`, come Grocery
- [ ] Checklist di sicurezza ([05](05-sicurezza.md)): tutto verificato tranne gli URL di redirect di Auth, da controllare sulla dashboard
- [ ] README con screenshot

## Dopo l'MVP
- [ ] **Dashboard per progetto**: una card per progetto con tutte le attività (completate grigie e barrate) e aggiunta rapida nel progetto, modale dettagli con tutti i campi modificabili; la vecchia dashboard diventa la pagina **Per stato**
- [ ] **Faccende**: tabella `faccende` (`supabase/sql/002_faccende.sql`, da applicare a mano), card in cima alla Dashboard, pagina nel menu, eliminazione delle fatte a fine giornata
- [ ] **Faccende ricorrenti**: tabella `ricorrenze` (`supabase/sql/003_ricorrenze.sql`, da applicare a mano), card "Ricorrenti" nella pagina Faccende, creazione automatica alla lettura

- **Valigia**: dal 2026-12-16 sta in Adventures (`018_valigia_da_projects.sql` di là); i tre punti qui sotto restano come storia
- [ ] **Valigia**: pagina `#/valigia` a wizard con la lista, giorni e tipi di viaggio, caselle per Jack e Ale
- [ ] **Valigia condivisa**: tabelle `valigia` e `valigia_spunte` (`supabase/sql/005_valigia.sql`, da applicare a mano), sincronizzazione in tempo reale
- [ ] **Wizard della valigia**: una domanda per schermata (bagno, escursioni, neve, estero, mezzi, cucina, serate eleganti) e animazioni nella lista (`supabase/sql/014_valigia_opzioni.sql`, da applicare a mano)
- [ ] **Foresta**: pagina `#/foresta` con prato isometrico, alberi dalle attività completate e arbusti dal contatore `contatori.faccende_fatte` (`supabase/sql/006_foresta.sql`, da applicare a mano)
- [ ] **Foresta viva**: terreno in rilievo con laghetti, sentieri e rocce; stagioni, giorno e notte dal calendario e dall'ora veri; meteo reale di Milano da Open-Meteo (pioggia, neve, temporale, nebbia); vento, uccelli, farfalle, lucciole, foglie che cadono, stelle e luna; selettore nascosto per provare tutto
- [ ] **Specie della Foresta**: dodici specie di albero, una per boschetto; la specie si cambia dalla Dashboard tenendo premuto sul progetto, salvata su Supabase (lo sfondo di ProjectsWallpaper non ha i cookie); senza scelta resta quella dal nome
- [ ] **Cestino**: eliminare sposta nel cestino per 30 giorni, pagina `#/cestino` per ripristinare o eliminare per sempre (`supabase/sql/008_cestino.sql`, da applicare a mano)
- [x] **Premi**: guadagni per faccende e attività, fila di acquisti per Jack e Ale, pagina `#/premi` (`supabase/sql/016_premi.sql`, applicato il 2026-12-16)
- [x] **Premi più allegri**: emoji dei premi, barattolo di monete, coriandoli e crediti extra a mano (`supabase/sql/017_premi_emoji_extra.sql`, applicato il 2026-12-16)

## Fase 4 · Assistente IA
- [ ] Scelta del provider con tier gratuito
- [ ] Edge Function con i tool: crea, modifica, elimina attività; aggiungi voce di diario
- [ ] Voce nel menu, pagina chat, tag `<ia>` sulle attività create dall'assistente
