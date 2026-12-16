# 01 · Visione

## Scopo

**Projects** è la lista delle cose da fare in casa: lavori, manutenzioni, acquisti, pratiche. Ogni attività ha:
- uno stato;
- una percentuale di avanzamento;
- un diario che ricorda cosa è stato fatto e quando.

Le attività si raggruppano per **progetto**: un'etichetta libera (es. "Casa", "Bagno", "Auto"), non un'entità da creare e gestire a parte.

## Principi

1. **Semplice**: si apre e si aggiunge un'attività in pochi secondi, da telefono o da PC.
2. **Gratuito**: nessun costo di hosting o database.
3. **Privato**: il codice è pubblico, i dati li vede solo chi accede.
4. **Zero manutenzione**: nessun server, stesso progetto Supabase di Grocery.
5. **Essenziale**: solo ciò che serve davvero. Niente notifiche, allegati o contabilità delle spese (i **premi** contano solo quanto ci si è guadagnati).

## Utenti

Il proprietario e la partner, **allo stesso livello**: vedono e modificano tutto, senza filtri per utente. L'account è uno solo; le faccende possono essere di uno dei due, e ogni dispositivo sa chi lo usa, per i **premi**.

## Volumi attesi

- Attività in corso: **decine**
- Archivio (attività completate): **centinaia**, nel tempo

La Dashboard mostra tutto, raggruppato per progetto.

## Cosa NON è

- Un gestionale con progetti strutturati (niente stati, date o budget sui progetti)
- Un calendario o un sistema di promemoria
- Uno strumento offline: serve la rete
- Un'app multi-utente con permessi differenziati

## Cosa si riprende dal vecchio progetto (solo come idea)

Il vecchio codice è in `OLD/`, solo come riferimento locale.
- Dashboard con una card per progetto
- Tabella su desktop e card su mobile, con modifica inline dei campi
- Barra di avanzamento
- Modale per il diario
- Tag nel titolo (`<urgente>`) mostrati come badge
- Icona del progetto con iniziali e colore ricavato dal nome
