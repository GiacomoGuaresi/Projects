-- Premi più allegri (doc/08-interfaccia.md, "Premi"): ogni premio ha la sua
-- emoji, e dal pannello si può dare o togliere credito a mano ("extra"), per un
-- lavoro grosso che vale più di una spunta o per rimediare a un errore.
--
-- Gli extra stanno tra i guadagni, con `tipo = 'extra'` e un importo che può
-- essere negativo. L'app può scrivere ed eliminare solo quelli: i guadagni da
-- faccende e attività restano dei trigger di 016.
--
-- Si applica a mano dal SQL Editor, dopo 016. Rilanciabile.

alter table projects.premi
  add column if not exists emoji text check (char_length(emoji) <= 16);

alter table projects.guadagni drop constraint if exists guadagni_tipo_check;
alter table projects.guadagni
  add constraint guadagni_tipo_check check (tipo in ('faccenda', 'attivita', 'extra'));

alter table projects.guadagni drop constraint if exists guadagni_importo_check;
alter table projects.guadagni
  add constraint guadagni_importo_check
  check (case when tipo = 'extra' then importo <> 0 else importo >= 0 end);

-- Accesso ---------------------------------------------------------------------------
-- Un extra non è legato a una faccenda o a un'attività, e solo un extra si elimina.

drop policy if exists "extra a mano" on projects.guadagni;
create policy "extra a mano" on projects.guadagni
  for insert to authenticated
  with check (tipo = 'extra' and faccenda_id is null and attivita_id is null);

drop policy if exists "via solo gli extra" on projects.guadagni;
create policy "via solo gli extra" on projects.guadagni
  for delete to authenticated using (tipo = 'extra');

grant insert (persona, tipo, titolo, importo) on projects.guadagni to authenticated;
grant delete on projects.guadagni to authenticated;
