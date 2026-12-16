-- NON RILANCIARE: dal 2026-12-16 la valigia sta nello schema `adventures`
-- (018_valigia_da_projects.sql di Adventures). Resta come storia.
--
-- Projects · 014 · Risposte del wizard della valigia (doc/04-modello-dati.md, doc/08-interfaccia.md).
--
-- Le risposte sì/no del wizard (bagno, escursioni, estero, auto, aereo, treno,
-- cucina, elegante, sci): ognuna accesa fa comparire le sue voci, come
-- i tipi di viaggio. Condivise in tempo reale come giorni, stagione e tipi;
-- "Nuova valigia" le lascia, come punto di partenza del viaggio dopo.
--
-- Si applica a mano dal SQL Editor, dopo 011. Rilanciabile.

-- Quelle che l'app non conosce le ignora.
alter table projects.valigia
  add column if not exists opzioni text[] not null default '{}';
