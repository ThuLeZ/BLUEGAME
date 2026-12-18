# CLAUDE.md — regole di lavoro (BLUEGAME)

LINGUA: rispondi al proprietario SEMPRE e SOLO in italiano, con un linguaggio chiaro e senza gergo inutile.
Le istruzioni per Antigravity vanno sempre in un riquadro di codice (con il tasto «copia»).

## Progetto
Gioco HTML5 statico: `index.html` (logica, menu, audio), `engine.js` (grafica), `tests/smoke.js` (test).
Nessuna build: si apre `index.html` nel browser. Il pubblico è un bambino di 6 anni: testi semplici in italiano,
niente punizioni dure, difficoltà Facile come predefinita.

## Ruoli
* Claude Code: analizza, scrive il codice e i test, apre le PR e, con l'ok del proprietario, le unisce.
* Antigravity: pubblicazione e operazioni sul cloud, solo con i prompt preparati da Claude Code. Come si pubblica il gioco: n/d (da concordare).
* Il proprietario: decide e approva. Le proposte entrano solo dopo il suo «sì».

## Come lavorare
* Prima di scrivere codice: verifica la causa (gioca la partita, leggi gli errori della console). Se la richiesta è ambigua, presenta le letture possibili con una raccomandazione e chiudi con una sola domanda.
* Il minimo codice che risolve il problema; niente funzioni non richieste.
* Ogni correzione ha un test che la riproduce (in `tests/smoke.js`).

## Ciclo su Git
1. Solo sul branch della sessione (`claude/...`). Mai commit su `main`, mai force push, mai riscrivere la storia.
2. Prima del commit: `node tests/smoke.js` tutto verde (richiede Playwright).
3. Revisione delle modifiche; correggi i problemi veri e riporta l'esito.
4. Commit e PR in italiano, senza nomi di modelli.
5. Squash merge solo con l'ok del proprietario; poi riallinea il branch a `main` senza force push.

## Sicurezza e onestà
* Mai segreti in file, commit, log o chat.
* Nessun dato inventato: se manca, «n/d». «Test verdi» non vuol dire «funziona su tutti i dispositivi»: di' sempre che cosa non è stato provato (audio, touch su un dispositivo vero, prestazioni su tablet lenti).
