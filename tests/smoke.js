// Test automatici di BLUEGAME (Node + Playwright).
// Uso:  node tests/smoke.js        (serve Playwright: npm i -D playwright)
const { chromium } = require('playwright');
const path = require('path');

let failed = 0;
const check = (ok, msg) => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${msg}`); if (!ok) failed++; };

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('file://' + path.resolve(__dirname, '..', 'index.html'));
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(300);

  // 1. Labirinti: 6 layout simmetrici, tutte le caselle raggiungibili, casetta e uscita al loro posto
  const mazes = await page.evaluate(() => HALF_MAZES.map(h => {
    const m = buildMaze(h), W = 19, H = 13;
    const walk = (x, y) => y >= 0 && y < H && x >= 0 && x < W && [0, 2, 3].includes(m[y][x]);
    const seen = new Set(['9,11']), q = [[9, 11]];
    while (q.length) {
      const [x, y] = q.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        let nx = x + dx, ny = y + dy;
        if (ny === 6 && nx < 0) nx = W - 1; else if (ny === 6 && nx >= W) nx = 0;
        if (walk(nx, ny) && !seen.has(nx + ',' + ny)) { seen.add(nx + ',' + ny); q.push([nx, ny]); }
      }
    }
    let open = 0, unreachable = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (walk(x, y)) { open++; if (!seen.has(x + ',' + y)) unreachable++; }
    return {
      unreachable, open,
      symmetric: m.every(r => r.every((c, x) => c === r[18 - x])),
      house: m[4][9] === 5 && m[5][9] === 4 && m[6][8] === 4,
      exit: m[3][8] === 0 && m[3][9] === 0 && m[3][10] === 0,
      startAndBonus: walk(9, 11) && walk(9, 8)
    };
  }));
  mazes.forEach((m, i) => check(m.unreachable === 0 && m.symmetric && m.house && m.exit && m.startAndBonus && m.open > 90,
    `labirinto ${i + 1}: simmetrico, tutto raggiungibile, casetta e uscita ok (${m.open} caselle)`));

  // 2. Velocità indipendente dai fotogrammi al secondo (bug originale: il tempo di gioco dipendeva dal monitor)
  for (const hz of [30, 60, 144]) {
    const dt = await page.evaluate(h => {
      const realRaf = window.requestAnimationFrame;
      window.requestAnimationFrame = () => 1; // guidiamo il ciclo a mano
      Game.start('BLUEY', 1);
      Game.pauseTimer = 0;
      const t0 = Game.time; let now = 1000;
      Game.loop(now); // primo giro: fissa il riferimento
      for (let i = 0; i < h * 5; i++) { now += 1000 / h; Game.loop(now); }
      const elapsed = Game.time - t0;
      window.requestAnimationFrame = realRaf;
      Game.showMenu();
      return elapsed;
    }, hz);
    check(Math.abs(dt - 5) < 0.1, `a ${hz} fps in 5 s reali il gioco avanza di ${dt.toFixed(2)} s (atteso 5.00)`);
  }

  // 3. Difficoltà, pausa, costumi
  const info = await page.evaluate(() => {
    const out = {};
    Profile.data.diff = 'facile'; Game.start('BLUEY', 1); out.facileL1 = Game.enemies.length; out.facileLives = Game.lives;
    Game.start('BLUEY', 3); out.facileL3 = Game.enemies.length;
    Profile.data.diff = 'normale'; Game.start('BLUEY', 1); out.normale = Game.enemies.length; out.normaleLives = Game.lives;
    Game.pauseTimer = 0; Game.togglePause(); const t = Game.time; for (let i = 0; i < 30; i++) Game.loop(2000 + i * 16); out.pausaFerma = Game.time === t;
    Game.togglePause();
    out.costumeBloccato = Profile.costumeUnlocked('crown'); Profile.data.totalDots = 1500; out.costumeSbloccato = Profile.costumeUnlocked('crown');
    Game.showMenu(); localStorage.clear(); Profile.data.totalDots = 0;
    return out;
  });
  check(info.facileL1 === 1 && info.facileL3 === 2 && info.normale === 2, `facile: 1 inseguitore ai livelli 1-2, poi 2 (${info.facileL1}/${info.facileL3}); normale: ${info.normale}`);
  check(info.facileLives === 5 && info.normaleLives === 3, `cuori: facile ${info.facileLives}, normale ${info.normaleLives}`);
  check(info.pausaFerma, 'in pausa il tempo di gioco si ferma');
  check(info.costumeBloccato === false && info.costumeSbloccato === true, 'i costumi si sbloccano con le stelline raccolte');

  // 4. Un giocatore automatico completa tutti i 12 livelli (+1 oltre il finale) in modalità facile
  await page.evaluate(() => {
    window.bot = function () {
      const G = Game, P = G.player, px = Math.round(P.x), py = Math.round(P.y), dirs = [[0, -1], [0, 1], [-1, 0], [1, 0]];
      const danger = new Set();
      G.enemies.forEach(e => { if (e.state !== 'inHouse' && e.mode === 'normal') { const ex = Math.round(e.x), ey = Math.round(e.y);
        for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) if (Math.abs(dx) + Math.abs(dy) <= 3) danger.add((ex + dx) + ',' + (ey + dy)); } });
      const targets = new Set(G.items.map(i => i.x + ',' + i.y));
      const seen = new Set([px + ',' + py]), q = [{ x: px, y: py, d: null }]; let pick = null;
      while (q.length) { const c = q.shift(); if (c.d && targets.has(c.x + ',' + c.y)) { pick = c.d; break; }
        for (const d of dirs) { let nx = c.x + d[0], ny = c.y + d[1]; if (ny === 6 && nx < 0) nx = 18; else if (ny === 6 && nx > 18) nx = 0;
          if (!G.isWalkableForPlayer(nx, ny) || seen.has(nx + ',' + ny) || danger.has(nx + ',' + ny)) continue; seen.add(nx + ',' + ny); q.push({ x: nx, y: ny, d: c.d || d }); } }
      if (!pick) for (const d of dirs) if (G.isWalkableForPlayer(px + d[0], py + d[1]) && !danger.has((px + d[0]) + ',' + (py + d[1]))) { pick = d; break; }
      if (pick) G.requestDirection({ x: pick[0], y: pick[1] });
    };
  });
  await page.evaluate(() => { Profile.data.diff = 'facile'; Game.start('BLUEY', 1); });
  let allDone = true, lastLevel = 0;
  for (let l = 1; l <= 13; l++) {
    const r = await page.evaluate(() => {
      let n = 0; while (n < 60 * 60 * 6 && Game.active && Game.mode === 'play') { if (n % 5 === 0) bot(); Game.update(); n++; }
      return { active: Game.active, mode: Game.mode, level: Game.level };
    });
    if (!r.active || r.mode !== 'levelDone') { allDone = false; break; }
    lastLevel = r.level;
    await page.evaluate(() => Game.advance());
  }
  check(allDone && lastLevel === 13, `il giocatore automatico completa i livelli 1-13 (ultimo: ${lastLevel})`);
  const prof = await page.evaluate(() => Profile.data);
  check(prof.finished === true && prof.unlocked === 13 && Object.keys(prof.stars).length === 12, 'progressi salvati: 12 livelli con stelle, gioco finito');

  check(errors.length === 0, `nessun errore nella console${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await browser.close();
  console.log(failed ? `\n${failed} controlli FALLITI` : '\nTutti i controlli sono passati');
  process.exit(failed ? 1 : 0);
})();
