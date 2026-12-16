-- NON RILANCIARE: dal 2026-12-16 la valigia sta nello schema `adventures`
-- (018_valigia_da_projects.sql di Adventures). Resta come storia.
--
-- Projects · 011 · Voci aggiunte a mano alla valigia (doc/04-modello-dati.md, doc/08-interfaccia.md).
--
-- Le voci che non stanno nel catalogo del codice, aggiunte per un viaggio solo
-- e mostrate nella card "Per questo viaggio". Si spuntano come le altre, con
-- le chiavi `extra-<id>` (`_j` / `_a` per quelle personali), e "Nuova valigia"
-- le cancella.
--
-- Si applica a mano dal SQL Editor, dopo 010. Rilanciabile.

create table if not exists projects.valigia_extra (
  id         bigint generated always as identity primary key,
  etichetta  text not null check (char_length(etichetta) between 1 and 80 and etichetta = btrim(etichetta)),
  -- Di chi è: una casella a testa, di uno solo o una comune (come `Di` in src/dominio/valigia.ts).
  di         text not null default 'entrambi' check (di in ('entrambi', 'jack', 'ale', 'comune')),
  creata_il  timestamptz not null default now()
);

/** "Nuova valigia": toglie spunte e voci aggiunte, torna alla scelta del viaggio e alla stagione di oggi. */
create or replace function projects.nuova_valigia() returns void
language sql
security invoker
set search_path = ''
as $$
  delete from projects.valigia_spunte where true;
  delete from projects.valigia_extra where true;
  update projects.valigia set in_lista = false, stagione = null where id;
$$;

-- Accesso: solo la sessione autenticata. Si aggiunge e si toglie, non si modifica.
alter table projects.valigia_extra enable row level security;

drop policy if exists "solo la sessione autenticata" on projects.valigia_extra;
create policy "solo la sessione autenticata" on projects.valigia_extra
  for all to authenticated using (true) with check (true);

revoke all on projects.valigia_extra from public, anon;
grant select, insert, delete on projects.valigia_extra to authenticated;

revoke execute on function projects.nuova_valigia() from public, anon;
grant execute on function projects.nuova_valigia() to authenticated;

-- Tempo reale: le voci aggiunte compaiono subito sugli altri telefoni.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'projects' and tablename = 'valigia_extra'
  ) then
    alter publication supabase_realtime add table projects.valigia_extra;
  end if;
end;
$$;
