# KS Spese

Webapp per gestire in due le spese di casa, quelle quotidiane e i ricavi. Accesso con account Google, dati sincronizzati in tempo reale, uso anche offline.

- `src/`: codice sorgente
- `.github/workflows/pages.yml`: compila e pubblica il sito a ogni modifica su `main`
- `firestore.rules`: regole di accesso. I due account ammessi si scrivono **solo nella console Firebase**, perché questo repository è pubblico
- `src/config.js`: identificativi pubblici del progetto Firebase

## Aggiornare

Basta modificare i file in `src/`: GitHub esegue i test, compila e pubblica da solo in circa un minuto. In locale: `npm install`, `npm test`, `npm run build` (il risultato va in `docs/`).

Demo con dati di esempio: aggiungere `?demo` all'indirizzo.

## Regole di calcolo

- Importi in centesimi interi. Nella divisione a metà il centesimo dispari resta a chi ha pagato.
- Saldo = pagato meno quota propria, compresi i rimborsi. I ricavi non entrano nel saldo tra le due persone.
- Le foto degli scontrini sono ridotte sul telefono e salvate in Firestore, quindi non serve Firebase Storage.
