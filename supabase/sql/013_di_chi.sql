-- Projects · 013 · Di chi è una faccenda, e quelle a turno (doc/04-modello-dati.md, doc/08-interfaccia.md).
--
-- Una ricorrenza può essere di tutti (`di` NULL), di Jack, di Ale o a turno.
-- Le faccende che crea portano la persona in `faccende.di`; per quelle a turno è
-- `ricorrenze.turno`. Il turno passa all'altro quando la faccenda viene fatta
-- (trigger qui sotto, così vale anche per Nightstand): se si salta una volta
-- resta aperta la stessa, della stessa persona, e non se ne aggiunge un'altra.
--
-- In fondo, una volta sola: le coppie "(Jack) X" / "(Ale) X" diventano una
-- ricorrenza "X" a turno, e i prefissi rimasti diventano `di`.
--
-- Si applica a mano dal SQL Editor, come le altre. Rilanciabile.

alter table projects.ricorrenze
  add column if not exists di text check (di in ('jack', 'ale', 'turno')),
  add column if not exists turno text check (turno in ('jack', 'ale'));

alter table projects.ricorrenze drop constraint if exists ricorrenze_turno_se_a_turno;
alter table projects.ricorrenze add constraint ricorrenze_turno_se_a_turno
  check (case when di = 'turno' then turno is not null else turno is null end);

alter table projects.faccende
  add column if not exists di text check (di in ('jack', 'ale'));

/** Fatta ⇒ il turno passa all'altro; riaperta ⇒ torna a chi ce l'aveva. Rifatta: niente. */
create or replace function projects.passa_turno() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.ricorrenza_id is not null and new.di is not null and new.completa is distinct from old.completa then
    update projects.ricorrenze
    set turno = case when new.completa then (case new.di when 'jack' then 'ale' else 'jack' end) else new.di end
    where id = new.ricorrenza_id and di = 'turno';
  end if;
  return null;
end;
$$;

drop trigger if exists passa_turno on projects.faccende;
create trigger passa_turno
  after update of completa on projects.faccende
  for each row execute function projects.passa_turno();

revoke execute on all functions in schema projects from public, anon;

-- Le coppie fatte a mano ------------------------------------------------------------
--
-- Per ogni "(Jack) X" e "(Ale) X" con la stessa regola e `ogni` pari: una "X" a
-- turno ogni `ogni/2`, dalla prima delle due `prossima`, con il turno di chi
-- l'aveva. Delle loro faccende resta quella aperta (la più vecchia, se lo sono
-- tutte e due: è il doppione da togliere), o altrimenti quella dell'ultima volta.
do $$
declare
  c record;
  nuova bigint;
  tenuta bigint;
begin
  for c in
    select j.id as j_id, a.id as a_id, substring(j.titolo from '^\(Jack\)\s*(.+)$') as titolo,
           j.unita, j.ogni / 2 as ogni, j.giorni,
           least(j.prossima, a.prossima) as prossima,
           case when j.prossima <= a.prossima then 'jack' else 'ale' end as turno,
           greatest(j.ultima, a.ultima) as ultima,
           j.attiva or a.attiva as attiva
    from projects.ricorrenze j
    join projects.ricorrenze a
      on lower(substring(a.titolo from '^\(Ale\)\s*(.+)$')) = lower(substring(j.titolo from '^\(Jack\)\s*(.+)$'))
     and a.unita = j.unita and a.ogni = j.ogni and a.giorni is not distinct from j.giorni
     and a.dal_completamento = j.dal_completamento
    where j.titolo ~ '^\(Jack\)' and j.ogni % 2 = 0 and not j.dal_completamento
  loop
    insert into projects.ricorrenze (titolo, unita, ogni, giorni, inizio, prossima, ultima, attiva, di, turno)
    values (c.titolo, c.unita, c.ogni, c.giorni, c.prossima, c.prossima, c.ultima, c.attiva, 'turno', c.turno)
    returning id into nuova;

    select id into tenuta from projects.faccende
    where ricorrenza_id in (c.j_id, c.a_id)
    order by completa, case when not completa then creata_il end, creata_il desc, id desc
    limit 1;

    delete from projects.faccende where ricorrenza_id in (c.j_id, c.a_id) and id is distinct from tenuta;
    update projects.faccende
    set ricorrenza_id = nuova,
        titolo = c.titolo,
        di = case when ricorrenza_id = c.j_id then 'jack' else 'ale' end
    where id = tenuta;

    delete from projects.ricorrenze where id in (c.j_id, c.a_id);
  end loop;
end;
$$;

-- I prefissi rimasti: la ricorrenza è di quella persona, e le sue faccende anche.
update projects.faccende f
set di = case when r.titolo ~* '^\(jack\)' then 'jack' else 'ale' end,
    titolo = regexp_replace(f.titolo, '^\((jack|ale)\)\s*', '', 'i')
from projects.ricorrenze r
where f.ricorrenza_id = r.id and r.di is null and r.titolo ~* '^\((jack|ale)\)\s*\S';

update projects.ricorrenze
set di = case when titolo ~* '^\(jack\)' then 'jack' else 'ale' end,
    titolo = regexp_replace(titolo, '^\((jack|ale)\)\s*', '', 'i')
where di is null and titolo ~* '^\((jack|ale)\)\s*\S';
