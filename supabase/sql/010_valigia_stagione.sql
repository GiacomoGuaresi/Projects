-- NON RILANCIARE: dal 2026-12-16 la valigia sta nello schema `adventures`
-- (018_valigia_da_projects.sql di Adventures). Resta come storia.
--
-- Projects · 010 · Stagione della valigia (doc/04-modello-dati.md, doc/08-interfaccia.md).
--
-- La stagione del viaggio, scelta nel primo passo della valigia: insieme ai
-- tipi decide quali voci compaiono. Vuota finché nessuno la sceglie: l'app usa
-- la stagione di oggi. "Nuova valigia" la svuota di nuovo.
--
-- Si applica a mano dal SQL Editor, dopo 005. Rilanciabile.

alter table projects.valigia
  add column if not exists stagione text
  check (stagione in ('primavera', 'estate', 'autunno', 'inverno'));

/** "Nuova valigia": toglie tutte le spunte, torna alla scelta del viaggio e alla stagione di oggi. */
create or replace function projects.nuova_valigia() returns void
language sql
security invoker
set search_path = ''
as $$
  delete from projects.valigia_spunte where true;
  update projects.valigia set in_lista = false, stagione = null where id;
$$;

revoke execute on function projects.nuova_valigia() from public, anon;
grant execute on function projects.nuova_valigia() to authenticated;
