# CLAUDE.md — regole di lavoro (BLUEGAME)

LINGUA: rispondi al proprietario SEMPRE e SOLO in italiano, con un linguaggio chiaro e senza gergo inutile.
Le istruzioni per Antigravity vanno sempre in un riquadro di codice (con il tasto «copia»).

## Progetto
Gioco HTML5 statico per un bambino di 6 anni: testi semplici in italiano, niente punizioni dure, difficoltà Facile
come predefinita. Si apre `index.html` nel browser; non c'è un server.
* `index.html`: logica, menu, audio, progressi (`Game`, `Menu`, `Profile`, `AudioSys`).
* `engine.js`: grafica (`GfxEngine`). `minigames.js`: i 4 mini-giochi (`MiniGames`).
* `assets_bundle.js` e `minigame_assets_bundle.js`: **file generati** da `scripts/*.js` (immagini in formato testo).
  Non modificarli a mano e non leggerli per intero (sono enormi): si rigenerano con gli script, che richiedono
  Playwright e le immagini sorgente in `assets/` (non sono nel repository).
* `tests/smoke.js`: test automatici.
* La logica gira a passo fisso di 1/60 s: non legare mai la velocità ai fotogrammi al secondo.

## Ruoli
* Claude Code: analizza, scrive il codice e i test, apre le PR e, con l'ok del proprietario, le unisce.
* Antigravity: genera le illustrazioni e può fare operazioni sul cloud (pubblicazione). Come si pubblica il gioco: n/d,
  GitHub Pages non è attivo. Opera solo con i prompt preparati da Claude Code (sempre in un riquadro di codice).
* Il proprietario: decide e approva. Le proposte entrano solo dopo il suo «sì».

## Come lavorare
* Prima di scrivere codice: verifica la causa (gioca la partita nel browser, leggi gli errori della console).
  Se la richiesta è ambigua, presenta le letture possibili con una raccomandazione e chiudi con una sola domanda.
* Il minimo codice che risolve il problema; niente funzioni non richieste.
* Ogni correzione ha un test che la riproduce (in `tests/smoke.js`).
* Se cambiano le immagini sorgente, rigenera i bundle con gli script e dillo nella PR.

## Ciclo su Git
1. Solo sul branch della sessione (`claude/...`). Mai commit su `main`, mai force push, mai riscrivere la storia.
2. Prima del commit: `node tests/smoke.js` tutto verde (richiede Playwright; ~3 minuti).
3. Revisione delle modifiche; correggi i problemi veri e riporta l'esito.
4. Commit e PR in italiano, senza nomi di modelli.
5. Autorizzazione permanente del proprietario (dal 2026-12-21): dopo i test verdi apri la PR e fai lo squash merge
   da solo, con lo SHA atteso, senza chiedere conferma; poi riallinea il branch a `main`
   (`git merge -s ours origin/main`) senza force push. Resta vietato: commit diretti su `main`, force push,
   riscrivere la storia, unire con test non verdi. Riassumi sempre al proprietario cosa è stato unito e cosa non è stato provato.
6. Dopo l'unione, prepara per Antigravity un prompt solo se serve un'operazione sul cloud.

## Sicurezza e onestà
* Mai segreti in file, commit, log o chat.
* Le immagini richiamano la serie Bluey: non pubblicare il gioco online finché il proprietario non ha deciso sui diritti.
* Nessun dato inventato: se manca, «n/d». «Test verdi» non vuol dire «funziona su tutti i dispositivi»: di' sempre che
  cosa non è stato provato (audio, touch su un dispositivo vero, prestazioni su tablet lenti, aspetto della grafica).
