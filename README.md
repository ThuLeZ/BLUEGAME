# BLUEY: PAC-CHASE IN GIARDINO (`BLUEGAME`)

Gioco arcade in stile **Pac-Man** ambientato nel giardino di casa Heeler, con grafica vettoriale 2.5D su HTML5 Canvas e musica sintetizzata con Web Audio. Pensato per bambini piccoli (dai 6 anni): partenza facile, niente morti "cattive", premi che invogliano a rigiocare.

## Come giocare
Apri [`index.html`](index.html) in un browser moderno (nessuna installazione). Funziona anche su tablet e telefono.

- **Muoversi**: frecce o **W A S D**; su schermo touch scorri con il dito o usa le frecce a schermo.
- **Pausa**: tasto **P**, **Esc** o il pulsante ⏸. Il gioco si mette in pausa da solo se esci dalla scheda.
- **Obiettivo**: raccogli tutte le **stelline** del labirinto. Gli **Xilofoni Magici** (negli angoli) fanno scappare Papà Bandit e Mamma Chilli: toccali per mandarli a casa. La **Mega Pavlova** dà punti extra.

## Novità di questa versione
- **12 livelli** in 4 mondi che cambiano atmosfera: giorno, tramonto, notte di lucciole (con lanterna intorno al giocatore) e primavera. 6 labirinti diversi; dopo il livello 12 si continua senza fine.
- **Difficoltà Facile (predefinita) e Normale.** In Facile: 5 cuori, inseguitori più lenti e a volte distratti, potere dello xilofono più lungo, un solo inseguitore nei primi 2 livelli, 3 secondi di protezione dopo essere stati presi.
- **Stelle per livello** (3 = nessun cuore perso), **cuore in regalo** a fine livello, selezione dei livelli sbloccati.
- **Costumi da sbloccare** raccogliendo stelline in tutte le partite: cappello da festa, corona di fiori, occhiali da sole, fiocco, corona.
- **Progressi salvati** nel browser (livelli, stelle, costume, difficoltà).
- Gli inseguitori alternano fasi di **inseguimento e di pausa** (vanno ai loro angoli), così il gioco respira.

## Correzioni
- La velocità del gioco dipendeva dai fotogrammi al secondo: su un monitor a 144 Hz andava circa 2,4 volte più veloce, su un dispositivo lento rallentava. Ora gira alla stessa velocità ovunque.
- Su finestre larghe e basse (telefono in orizzontale) il gioco si deformava: ora la finestra si ridimensiona senza stirarsi.
- Scosse dello schermo più leggere.

## Test
```bash
npm i -D playwright     # una volta sola
node tests/smoke.js
```
Controlla labirinti, velocità a 30/60/144 fps, difficoltà, pausa, costumi e fa giocare un giocatore automatico dal livello 1 al 13.

## File
`index.html` (logica, menu, audio) · `engine.js` (grafica) · `tests/smoke.js`.

---
*Gioco amatoriale ispirato a Bluey, senza strumenti di build.*
