# BLUEY: PAC-CHASE IN GIARDINO (`BLUEGAME`)

Gioco arcade in stile **Pac-Man** ambientato nel giardino di casa Heeler, con illustrazioni ad acquerello su HTML5 Canvas, 4 mini-giochi e musica sintetizzata con Web Audio. Pensato per bambini piccoli (dai 6 anni): partenza facile, niente sconfitte "cattive", premi che invogliano a rigiocare.

## Come giocare
Apri [`index.html`](index.html) in un browser moderno (nessuna installazione). Funziona anche su tablet e telefono.

- **Muoversi**: frecce o **W A S D**; su schermo touch scorri con il dito o usa le frecce a schermo.
- **Pausa**: tasto **P**, **Esc** o il pulsante ⏸. Il gioco si mette in pausa da solo se esci dalla scheda.
- **Obiettivo**: raccogli tutte le **stelline** del labirinto. Gli **Xilofoni Magici** (negli angoli) fanno scappare Papà Bandit e Mamma Chilli: toccali per mandarli a casa. Due volte a livello compare un **cibo bonus** al centro: più è raro, più punti vale (edamame 100, pane di fata 150, pavlova 200, lamington 300, torta anatra 500). I cibi rari restano meno tempo e hanno un alone dorato. Finché non ci sono le illustrazioni dipinte, ogni cibo ha un piatto con la sua icona.

## Cosa c'è nel gioco
- **12 livelli** in 4 mondi (giorno, tramonto, notte di lucciole con lanterna, primavera) e 12 labirinti diversi (uno per livello); dopo il livello 12 si continua senza fine. Stelle per livello (3 = nessun cuore perso), cuore in regalo a fine livello, scelta dei livelli sbloccati.
- **Personaggio = difficoltà**: **Bingo** è più facile (inseguitori più lenti, xilofono più lungo, più protezione); **Bluey** è la sfida (+50% punti). In più la difficoltà **Facile** (predefinita, 5 cuori, un solo inseguitore nei primi 2 livelli) o **Normale** (4 cuori). In Facile gli inseguitori sono lenti nei primi livelli e accelerano piano fino al 12; i personaggi si muovono in modo fluido, a qualunque frequenza dello schermo.
- **4 mini-giochi** degli episodi, che compaiono dopo i livelli 3, 6, 9 e 12 (con tasto «Salta») e si aprono anche dal menu: **Modalità Ballo**, **Unicorse**, **Floss Dance** (Le Nonne), **Notte dei Bidoni**. Danno stelle bonus alla campagna.
- **Costumi da sbloccare** raccogliendo stelline in tutte le partite: cappello da festa, corona di fiori, occhiali da sole, fiocco, corona.
- **Progressi salvati** nel browser (livelli, stelle, costume, difficoltà).
- Gli inseguitori alternano fasi di **inseguimento e di pausa**, così il gioco respira.

## File
| File | A cosa serve |
|---|---|
| `index.html` | logica del gioco, menu, audio, progressi |
| `engine.js` | grafica del labirinto, personaggi, effetti |
| `minigames.js` | i 4 mini-giochi |
| `assets_bundle.js`, `minigame_assets_bundle.js` | immagini incorporate (WebP in formato testo), **generate**: non modificarle a mano |
| `scripts/build_assets.js`, `scripts/process_ai_assets.js` | creano i due file «bundle» (servono Playwright e le immagini sorgente in `assets/`, che non sono nel repository) |
| `tests/smoke.js` | test automatici |

## Test
```bash
npm i -D playwright     # una volta sola
node tests/smoke.js
```
Controlla labirinti, velocità a 30/60/144 fps (la velocità non dipende dal monitor), difficoltà, pausa, costumi, i 4 mini-giochi, il collegamento con la campagna e fa giocare un giocatore automatico dal livello 1 al 13.
**Non coperti dai test**: audio, touch su un dispositivo vero, prestazioni su tablet lenti, come appare la grafica.

## Diritti delle immagini
Personaggi, case e ambienti richiamano la serie *Bluey* (Ludo Studio / BBC Studios). Il gioco è un progetto amatoriale, non ufficiale e senza scopo di lucro. Prima di pubblicarlo online va verificato se si possono usare queste immagini: finché non è chiarito, meglio non renderlo pubblico.
