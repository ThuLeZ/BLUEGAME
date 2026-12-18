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

  // 5. Mini-giochi autonomi tra un mondo e l'altro
  const mgMap = await page.evaluate(() => ({
    l3: MiniGames.forCompletedLevel(3),
    l6: MiniGames.forCompletedLevel(6),
    l9: MiniGames.forCompletedLevel(9),
    l12: MiniGames.forCompletedLevel(12),
    others: [1, 2, 4, 5].map(l => MiniGames.forCompletedLevel(l))
  }));
  check(mgMap.l3 === 'dance' && mgMap.l6 === 'unicorse' && mgMap.l9 === 'floss' && mgMap.l12 === 'bins' && mgMap.others.every(x => x === null),
    'mini-giochi mappati dopo i livelli 3, 6, 9 e 12 (e null altrove)');

  const mgMenu = await page.evaluate(() => {
    Game.showMenu();
    document.getElementById('minigames-btn').click();
    const shown = !document.getElementById('minigames-menu-screen').classList.contains('hidden');
    const ids = ['dance', 'unicorse', 'floss', 'bins'].map(id => !!document.getElementById('mg-btn-' + id));
    const active = Game.active;
    Menu.closeMiniGames();
    return { shown, count: ids.filter(Boolean).length, active };
  });
  check(mgMenu.shown && mgMenu.count === 4 && mgMenu.active === false,
    `menu mini-giochi aperto da pulsante principale con ${mgMenu.count}/4 giochi (Game.active=${mgMenu.active})`);

  const mgRun = await page.evaluate(() => {
    const snap = () => JSON.stringify({ active: Game.active, score: Game.score, level: Game.level, mode: Game.mode });
    const before = snap();
    const results = [];
    for (const mg of MiniGames.LIST) {
      let cbRes = null;
      MiniGames.open(mg.id, { autoStart: true, fromCampaign: false, onFinish: r => { cbRes = r; } });
      for (let i = 0; i < 6; i++) {
        if (mg.id === 'dance') MiniGames.triggerAction('dance');
        else if (mg.id === 'unicorse') MiniGames.triggerAction('hit');
        else if (mg.id === 'floss') MiniGames.triggerAction(i % 2 === 0 ? 'left' : 'right');
        else if (mg.id === 'bins') MiniGames.triggerAction('bin' + (i % 3));
        MiniGames.step(1 / 60);
        MiniGames.render();
      }
      const fin = MiniGames.finish();
      MiniGames.close(false);
      results.push({ id: mg.id, stars: fin.stars, score: fin.score, cbOk: cbRes && cbRes.stars === fin.stars && !cbRes.skipped });
    }
    return { results, unchanged: before === snap() };
  });
  check(mgRun.unchanged && mgRun.results.length === 4 && mgRun.results.every(r => r.stars > 0 && r.score > 0 && r.cbOk),
    `tutti i 4 mini-giochi funzionano in autonomia senza toccare Game (${mgRun.results.map(r => r.id + ':' + r.stars + '★').join(', ')})`);

  const mgBridge = await page.evaluate(() => {
    Profile.data.totalDots = 0;
    Game.start('BINGO', 3);
    const scoreBefore = Game.score;
    Game.completeLevel();
    const skipShownL3 = !document.getElementById('lvl-skip-mg').classList.contains('hidden');
    Game.nextFromLevelScreen();
    const openedId = MiniGames.activeId;
    MiniGames.startActive();
    MiniGames.triggerAction('dance');
    MiniGames.step(1 / 60);
    const fin = MiniGames.finish();
    MiniGames.close(false);
    return {
      skipShownL3,
      openedId,
      bonusStars: fin.stars,
      scoreDelta: Game.score - scoreBefore,
      dotsAfter: Profile.data.totalDots,
      nextLevel: Game.level,
      nextWorld: Game.world.name,
      mode: Game.mode
    };
  });
  check(mgBridge.skipShownL3 && mgBridge.openedId === 'dance' && mgBridge.bonusStars > 0 &&
    mgBridge.scoreDelta === mgBridge.bonusStars * 25 && mgBridge.dotsAfter === mgBridge.bonusStars &&
    mgBridge.nextLevel === 4 && mgBridge.nextWorld === 'Giardino al tramonto' && mgBridge.mode === 'play',
    `ponte campagna dopo liv 3: ${mgBridge.openedId} -> +${mgBridge.bonusStars}★ -> liv ${mgBridge.nextLevel} (${mgBridge.nextWorld})`);

  const mgSkip = await page.evaluate(() => {
    Game.start('BINGO', 1);
    Game.completeLevel();
    const skipHiddenL1 = document.getElementById('lvl-skip-mg').classList.contains('hidden');
    Game.start('BINGO', 6);
    const dotsBefore = Profile.data.totalDots;
    Game.completeLevel();
    Game.nextFromLevelScreen();
    const openedId = MiniGames.activeId;
    const closed = MiniGames.close(true);
    const dotsAfter = Profile.data.totalDots;
    const nextLevel = Game.level;
    const nextWorld = Game.world.name;
    Game.showMenu();
    return { skipHiddenL1, openedId, skipped: closed.skipped, dotsUnchanged: dotsBefore === dotsAfter, nextLevel, nextWorld };
  });
  check(mgSkip.skipHiddenL1 && mgSkip.openedId === 'unicorse' && mgSkip.skipped && mgSkip.dotsUnchanged &&
    mgSkip.nextLevel === 7 && mgSkip.nextWorld === 'Notte di lucciole',
    `salto mini-gioco dopo liv 6: 0 bonus -> liv ${mgSkip.nextLevel} (${mgSkip.nextWorld}), tasto Salta nascosto al liv 1`);

  check(errors.length === 0, `nessun errore nella console${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await browser.close();
  console.log(failed ? `\n${failed} controlli FALLITI` : '\nTutti i controlli sono passati');
  process.exit(failed ? 1 : 0);
})();
