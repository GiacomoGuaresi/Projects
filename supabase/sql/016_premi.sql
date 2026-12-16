-- Projects · 016 · Premi (doc/04-modello-dati.md, doc/08-interfaccia.md, "Premi").
--
-- Ogni faccenda fatta vale 1 € e ogni attività 3 €, per tutti (gli stessi importi
-- stanno in src/dominio/premi.ts), per chi l'ha fatta; gli
-- euro si accumulano verso una fila di premi da comprare, una per persona.
--
-- L'account è condiviso, quindi chi ha fatto cosa lo scrive l'app in `fatta_da`
-- (la persona di quel dispositivo). Per le faccende di qualcuno vince `di`.
-- Se non si sa chi è stato, niente guadagno. I guadagni li scrive solo il
-- trigger: valgono anche per Nightstand e mai due volte con due telefoni aperti.
-- Si parte da zero: quello già fatto non conta.
--
-- Si applica a mano dal SQL Editor, come le altre. Rilanciabile.

alter table projects.attivita
  add column if not exists fatta_da text check (fatta_da in ('jack', 'ale'));
alter table projects.faccende
  add column if not exists fatta_da text check (fatta_da in ('jack', 'ale'));

-- Tabelle ---------------------------------------------------------------------------

/** La fila dei premi; con `acquistato_il` è già preso, e `pagato` è il prezzo vero. */
create table if not exists projects.premi (
  id             bigint generated always as identity primary key,
  persona        text not null check (persona in ('jack', 'ale')),
  titolo         text not null check (btrim(titolo) <> ''),
  costo          numeric(8, 2) not null check (costo > 0),
  ordine         integer not null default 0,
  pagato         numeric(8, 2) check (pagato >= 0),
  acquistato_il  timestamptz,
  creato_il      timestamptz not null default now(),
  constraint premi_pagato_se_acquistato check ((pagato is null) = (acquistato_il is null))
);

/**
 * Una riga per cosa fatta, con l'importo di quel momento. Titolo copiato e
 * riferimenti che possono sparire: le faccende fatte si eliminano, il guadagno no.
 */
create table if not exists projects.guadagni (
  id           bigint generated always as identity primary key,
  persona      text not null check (persona in ('jack', 'ale')),
  tipo         text not null check (tipo in ('faccenda', 'attivita')),
  faccenda_id  bigint references projects.faccende (id) on delete set null,
  attivita_id  bigint references projects.attivita (id) on delete set null,
  titolo       text not null,
  importo      numeric(8, 2) not null check (importo >= 0),
  creato_il    timestamptz not null default now()
);

create index if not exists guadagni_persona on projects.guadagni (persona, creato_il desc);
create index if not exists guadagni_faccenda on projects.guadagni (faccenda_id);
create index if not exists guadagni_attivita on projects.guadagni (attivita_id);

/** Guadagnato meno speso: sotto zero se un premio è costato più del previsto. */
create or replace view projects.saldi with (security_invoker = true) as
select v.persona,
       coalesce(g.totale, 0) as guadagnato,
       coalesce(p.totale, 0) as speso,
       coalesce(g.totale, 0) - coalesce(p.totale, 0) as saldo
from (values ('jack'), ('ale')) as v (persona)
left join (select persona, sum(importo) as totale from projects.guadagni group by persona) g using (persona)
left join (select persona, sum(pagato) as totale from projects.premi group by persona) p using (persona);

-- La prima versione aveva i valori configurabili: via.
drop table if exists projects.premi_valori;

-- Trigger ---------------------------------------------------------------------------

/** Riaperta ⇒ non l'ha più fatta nessuno. */
create or replace function projects.azzera_fatta_da_faccenda() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not new.completa then new.fatta_da := null; end if;
  return new;
end;
$$;

drop trigger if exists azzera_fatta_da on projects.faccende;
create trigger azzera_fatta_da
  before insert or update on projects.faccende
  for each row execute function projects.azzera_fatta_da_faccenda();

create or replace function projects.azzera_fatta_da_attivita() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.stato <> 'completo' then new.fatta_da := null; end if;
  return new;
end;
$$;

drop trigger if exists azzera_fatta_da on projects.attivita;
create trigger azzera_fatta_da
  before insert or update on projects.attivita
  for each row execute function projects.azzera_fatta_da_attivita();

/**
 * Fatta o rifatta ⇒ un guadagno per la persona della faccenda, o per chi l'ha
 * fatta se è di tutti. Riaperta ⇒ si toglie il suo ultimo guadagno, ma solo se è
 * di oggi: riaprire una ricorrente di ieri è rifarla, non averla sbagliata.
 */
create or replace function projects.guadagno_da_faccenda() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.completa and (not old.completa or new.completata_il > old.completata_il) then
    insert into projects.guadagni (persona, tipo, faccenda_id, titolo, importo)
    select coalesce(new.di, new.fatta_da), 'faccenda', new.id, new.titolo, 1
    where coalesce(new.di, new.fatta_da) is not null;
  elsif old.completa and not new.completa then
    delete from projects.guadagni
    where id = (select max(g.id) from projects.guadagni g where g.faccenda_id = new.id)
      and (creato_il at time zone 'Europe/Rome')::date = (now() at time zone 'Europe/Rome')::date;
  end if;
  return null;
end;
$$;

drop trigger if exists guadagno on projects.faccende;
create trigger guadagno
  after update of completa, completata_il on projects.faccende
  for each row execute function projects.guadagno_da_faccenda();

/** Completata (anche appena creata) ⇒ un guadagno per chi l'ha fatta; riaperta ⇒ si toglie. */
create or replace function projects.guadagno_da_attivita() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.stato = 'completo' and (tg_op = 'INSERT' or old.stato <> 'completo') then
    insert into projects.guadagni (persona, tipo, attivita_id, titolo, importo)
    select new.fatta_da, 'attivita', new.id, new.titolo, 3
    where new.fatta_da is not null;
  elsif tg_op = 'UPDATE' and old.stato = 'completo' and new.stato <> 'completo' then
    delete from projects.guadagni where attivita_id = new.id;
  end if;
  return null;
end;
$$;

drop trigger if exists guadagno on projects.attivita;
create trigger guadagno
  after insert or update of stato on projects.attivita
  for each row execute function projects.guadagno_da_attivita();

-- Accesso ---------------------------------------------------------------------------
-- I guadagni si leggono e basta.

alter table projects.premi enable row level security;
alter table projects.guadagni enable row level security;

drop policy if exists "solo la sessione autenticata" on projects.premi;
create policy "solo la sessione autenticata" on projects.premi
  for all to authenticated using (true) with check (true);

drop policy if exists "solo la sessione autenticata" on projects.guadagni;
create policy "solo la sessione autenticata" on projects.guadagni
  for select to authenticated using (true);

revoke all on projects.premi, projects.guadagni, projects.saldi from public, anon, authenticated;
grant select on projects.guadagni, projects.saldi to authenticated;
grant select, insert, update, delete on projects.premi to authenticated;

revoke all on all sequences in schema projects from public, anon;
grant usage, select on sequence projects.premi_id_seq to authenticated;

revoke execute on all functions in schema projects from public, anon;
