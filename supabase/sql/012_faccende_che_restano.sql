-- Projects · 012 · Ricorrenti che restano nei completi (doc/04-modello-dati.md, doc/08-interfaccia.md).
--
-- Due tipi di ricorrente:
-- - periodica (`dal_completamento = false`): segue il calendario, come prima;
-- - programmata (`dal_completamento = true`): torna N giorni dopo l'ultima volta
--   che la si fa. Si salva sempre come `unita = 'giorno'`, `ogni = N`.
--
-- Le faccende fatte di una ricorrenza non si eliminano più a mezzanotte: restano
-- nei completi finché la ricorrenza non crea la prossima (lo fa l'app,
-- src/dati/faccende.ts). Una programmata già fatta si può "rifare": l'app
-- aggiorna `completata_il`, qui diventa `now()` e conta come un arbusto in più.
--
-- Si applica a mano dal SQL Editor, come le altre. Rilanciabile.

-- Le "dal completamento" diventano programmate in giorni.
update projects.ricorrenze
set ogni = least(365, ogni * case unita when 'settimana' then 7 when 'mese' then 30 when 'anno' then 365 else 1 end),
    unita = 'giorno',
    giorni = null
where dal_completamento and unita <> 'giorno';

/**
 * Completa ⇒ completata_il segna quando lo è diventata; riaperta ⇒ NULL.
 * Già completa e con una data nuova ⇒ rifatta adesso.
 */
create or replace function projects.prima_di_salvare_faccenda() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.completa then
    if tg_op = 'INSERT' or not old.completa then
      new.completata_il := now();
    elsif new.completata_il is distinct from old.completata_il then
      new.completata_il := now();
    end if;
  else
    new.completata_il := null;
  end if;
  return new;
end;
$$;

/** Spuntata o rifatta ⇒ +1; spunta tolta ⇒ −1, senza scendere sotto zero. */
create or replace function projects.dopo_aver_segnato_faccenda() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.completa and not old.completa then
    update projects.contatori set valore = valore + 1 where nome = 'faccende_fatte';
  elsif old.completa and not new.completa then
    update projects.contatori set valore = greatest(valore - 1, 0) where nome = 'faccende_fatte';
  elsif old.completa and new.completa and new.completata_il > old.completata_il then
    update projects.contatori set valore = valore + 1 where nome = 'faccende_fatte';
  end if;
  return null;
end;
$$;

drop trigger if exists dopo_aver_segnato on projects.faccende;
create trigger dopo_aver_segnato
  after update of completa, completata_il on projects.faccende
  for each row execute function projects.dopo_aver_segnato_faccenda();

revoke execute on all functions in schema projects from public, anon;
