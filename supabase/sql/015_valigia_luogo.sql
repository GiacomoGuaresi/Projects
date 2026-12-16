-- NON RILANCIARE: dal 2026-12-16 la valigia sta nello schema `adventures`
-- (018_valigia_da_projects.sql di Adventures). Resta come storia.
--
-- Projects · 015 · Dove si va, per il meteo della valigia (doc/04-modello-dati.md, doc/08-interfaccia.md).
--
-- Il luogo scelto nel wizard ("Dove andate?"), cercato con il geocoding di
-- Open-Meteo: il nome da mostrare e le coordinate per le previsioni. Vuoto
-- finché nessuno lo sceglie; condiviso in tempo reale come giorni e stagione;
-- "Nuova valigia" lo svuota, perché è un viaggio nuovo.
--
-- Si applica a mano dal SQL Editor, dopo 014. Rilanciabile.

alter table projects.valigia
  add column if not exists luogo text check (char_length(luogo) between 1 and 120),
  add column if not exists lat double precision check (lat between -90 and 90),
  add column if not exists lon double precision check (lon between -180 and 180);

-- O tutti e tre o nessuno.
alter table projects.valigia drop constraint if exists valigia_luogo_intero;
alter table projects.valigia add constraint valigia_luogo_intero
  check ((luogo is null) = (lat is null) and (lat is null) = (lon is null));

/** "Nuova valigia": toglie spunte e voci aggiunte, torna alla scelta del viaggio, alla stagione di oggi e a nessun luogo. */
create or replace function projects.nuova_valigia() returns void
language sql
security invoker
set search_path = ''
as $$
  delete from projects.valigia_spunte where true;
  delete from projects.valigia_extra where true;
  update projects.valigia set in_lista = false, stagione = null, luogo = null, lat = null, lon = null where id;
$$;

revoke execute on function projects.nuova_valigia() from public, anon;
grant execute on function projects.nuova_valigia() to authenticated;
