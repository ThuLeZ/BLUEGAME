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
      startAndBonus: walk(9, 11) && walk(9, 8),
      // anti soft-lock: nessun vicolo cieco (1 sola uscita), tunnel aperto, angoli dei nemici percorribili,
      // 4 xilofoni, tutti entro 35 passi dalla partenza (un bambino non deve vagare a lungo per trovarli)
      deadEnds: (() => { let n = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (walk(x, y)) {
        let c = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy;
          if (walk(nx, ny) || (ny === 6 && (nx < 0 || nx >= W))) c++; } if (c < 2) n++; } return n; })(),
      tunnel: walk(0, 6) && walk(18, 6),
      corners: walk(17, 1) && walk(1, 11),
      xylophones: m.flat().filter(c => c === 3).length
    };
  }));
  const xylDist = await page.evaluate(() => HALF_MAZES.map(h => {
    const m = buildMaze(h), W = 19, d = { '9,11': 0 }, q = [[9, 11]]; let far = 0;
    while (q.length) { const [x, y] = q.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { let nx = x + dx, ny = y + dy;
        if (ny === 6 && nx < 0) nx = W - 1; else if (ny === 6 && nx >= W) nx = 0;
        if (ny < 0 || ny > 12 || nx < 0 || nx >= W || ![0, 2, 3].includes(m[ny][nx]) || d[nx + ',' + ny] !== undefined) continue;
        d[nx + ',' + ny] = d[x + ',' + y] + 1; if (m[ny][nx] === 3) far = Math.max(far, d[nx + ',' + ny]); q.push([nx, ny]); } }
    return far;
  }));
  mazes.forEach((m, i) => check(m.deadEnds === 0 && m.tunnel && m.corners && m.xylophones === 4 && xylDist[i] <= 28,
    `labirinto ${i + 1}: senza vicoli ciechi, tunnel e angoli aperti, 4 xilofoni (il piu lontano a ${xylDist[i]} passi, max 28)`));
  mazes.forEach((m, i) => check(m.unreachable === 0 && m.symmetric && m.house && m.exit && m.startAndBonus && m.open > 90,
    `labirinto ${i + 1}: simmetrico, tutto raggiungibile, casetta e uscita ok (${m.open} caselle)`));

  // Inseguitore appena rientrato dalla casetta: per un attimo non puo' prendere il giocatore
  const safe = await page.evaluate(() => {
    Profile.data.diff = 'facile'; Game.start('BLUEY', 1); Game.pauseTimer = 0; Game.invuln = 0;
    const en = Game.enemies[0];
    en.mode = 'eaten'; en.state = 'active'; en.x = 9; en.y = 5; en.tx = 9; en.ty = 5;
    Game.update();
    const safeSet = en.safe > 0;
    en.mode = 'normal'; en.state = 'active'; en.x = en.tx = Game.player.x; en.y = en.ty = Game.player.y;
    const lives0 = Game.lives; Game.update();
    const keptLife = Game.lives === lives0;
    en.safe = 0; Game.invuln = 0; en.x = en.tx = Game.player.x; en.y = en.ty = Game.player.y; Game.update();
    const caughtAfter = Game.lives < lives0;
    Game.showMenu();
    return { safeSet, keptLife, caughtAfter };
  });
  check(safe.safeSet && safe.keptLife && safe.caughtAfter,
    `inseguitore appena rientrato non prende il giocatore (${JSON.stringify(safe)}), poi torna normale`);

  // Difficolta' adatta ai bambini: in Facile la velocita' degli inseguitori sale piano, mai in discesa
  const ramp = await page.evaluate(() => {
    const v = [];
    for (let l = 1; l <= 12; l++) { Profile.data.diff = 'facile'; Game.start('BLUEY', l); v.push(Game.enemies[0].baseSpeed); }
    Profile.data.diff = 'facile'; Game.start('BLUEY', 1); const rel1 = Game.enemies[0].releaseTimer;
    Profile.data.diff = 'facile'; Game.start('BLUEY', 2); const rel2 = Game.enemies[0].releaseTimer;
    Game.showMenu();
    return { v, rel1, rel2 };
  });
  check(ramp.v.every((x, i) => i === 0 || x >= ramp.v[i - 1]) && ramp.v[0] < ramp.v[11] * 0.85 && ramp.rel1 > ramp.rel2 + 2,
    `Facile: inseguitori da ${ramp.v[0].toFixed(3)} (liv 1) a ${ramp.v[11].toFixed(3)} (liv 12), sempre in salita; liv 1 con ${ramp.rel1.toFixed(1)} s di respiro`);

  // Movimento fluido: il disegno interpola tra due passi logici, il giro e' graduale, il tunnel non si "attraversa"
  const smooth = await page.evaluate(() => {
    Profile.data.diff = 'facile'; Game.start('BLUEY', 1); Game.pauseTimer = 0; Game.invuln = 99;
    const P = Game.player; P.x = P.tx = 3; P.y = P.ty = 1; P.px = 3; P.py = 1; P.facing = 1; P.faceR = 1; P.isMoving = true;
    P.x = 3.4; // dopo un passo logico
    const seen = []; const orig = GfxEngine.renderFrame;
    GfxEngine.renderFrame = (c, st) => { seen.push({ x: st.player.x, f: st.player.faceR, t: st.time }); };
    const t0 = Game.time; Game.frameDt = 1 / 144;
    Game.acc = 0; Game.render(); Game.acc = STEP / 2; Game.render(); Game.acc = STEP * 0.99; Game.render();
    P.facing = -1; Game.acc = STEP / 2; Game.render(); const turn1 = seen[3].f;
    // salto di piu' di una casella (tunnel): disegnato dove e' davvero
    P.px = 0; P.x = 18; Game.acc = STEP / 2; Game.render(); const tunnelX = seen[4].x;
    GfxEngine.renderFrame = orig;
    const restored = P.x === 18 && Game.time === t0;
    Game.showMenu();
    return { xs: seen.slice(0, 3).map(v => v.x), turn1, tunnelX, restored };
  });
  check(smooth.xs[0] === 3 && Math.abs(smooth.xs[1] - 3.2) < 1e-6 && smooth.xs[2] > 3.39 && smooth.xs[2] < 3.4 + 1e-9,
    `movimento fluido: tra due passi il personaggio e' disegnato a ${smooth.xs.map(v => v.toFixed(2)).join(' -> ')} (non a scatti)`);
  check(smooth.turn1 < 1 && smooth.turn1 > -1 && smooth.tunnelX === 18 && smooth.restored,
    `il giro e' graduale (${smooth.turn1.toFixed(2)}), il tunnel non e' attraversato in dissolvenza, la posizione vera resta intatta`);

  // Mini-giochi: passo articolato (gambe a turno) e ballo continuo senza scatti
  const rigT = await page.evaluate(() => {
    const img = new Image(); img.src = (window.BLUEY_ASSETS || {}).bluey;
    return new Promise(res => img.onload = () => {
      const snap = (t, move) => { const c = document.createElement('canvas'); c.width = c.height = 200; const x = c.getContext('2d');
        const o = GfxEngine.drawRigged(x, img, 20, 10, 160, 160, { t, move }); return { d: x.getImageData(0, 0, 200, 200).data, o }; };
      const diff = (a, b) => { let n = 0; for (let i = 3; i < a.length; i += 4) if (Math.abs(a[i - 3] - b[i - 3]) > 24) n++; return n; };
      const a = snap(0.1, 1), b = snap(0.1 + Math.PI / 9.5, 1), idle1 = snap(0.1, 0), idle2 = snap(0.1, 0);
      res({ walk: diff(a.d, b.d), idle: diff(idle1.d, idle2.d), off: typeof a.o.x === 'number' });
    });
  });
  check(rigT.walk > 150 && rigT.idle === 0 && rigT.off, `passo articolato: tra due fasi del passo cambiano ${rigT.walk} pixel, da fermo nessuno`);
  const danceSm = await page.evaluate(() => {
    MiniGames.open('dance', {}); MiniGames.startActive();
    const g = MiniGames.instance; g.light = 'green'; g.phaseTimer = 99;
    for (let i = 0; i < 240; i++) g.step(1 / 60, 30);
    const grooveOn = g.groove;
    g.light = 'red'; g.step(1 / 60, 30); const s1 = g.statue, g1 = g.groove;
    for (let i = 0; i < 90; i++) g.step(1 / 60, 30);
    const ctx = document.createElement('canvas').getContext('2d'); ctx.canvas.width = 1026; ctx.canvas.height = 702;
    let err = null; try { g.render(ctx); } catch (e) { err = String(e); }
    return { grooveOn, s1, g1, sEnd: g.statue, gEnd: g.groove, err };
  });
  check(danceSm.grooveOn > 0.95 && danceSm.s1 > 0 && danceSm.s1 < 0.3 && danceSm.g1 > 0.9 && danceSm.sEnd > 0.95 && danceSm.gEnd < 0.05 && !danceSm.err,
    `ballo: passaggio ballo -> statua graduale (dopo 1 passo ${danceSm.s1.toFixed(2)}, poi ${danceSm.sEnd.toFixed(2)}), disegno senza errori ${danceSm.err || ''}`);
  await page.evaluate(() => MiniGames.close(true));

  // Cibi bonus: piu' sono rari, piu' valgono; ogni cibo da' i suoi punti
  const food = await page.evaluate(() => {
    const order = ['comune', 'non comune', 'raro'];
    const byRar = FOODS.map(f => [order.indexOf(f.rarity), f.pts, f.weight]);
    const sorted = byRar.every((v, i) => i === 0 || v[1] >= byRar[i - 1][1]);
    const rarerLessLikely = ['comune', 'non comune', 'raro'].map(r => FOODS.filter(f => f.rarity === r).reduce((n, f) => n + f.weight / FOODS.filter(g => g.rarity === r).length, 0));
    const seen = new Set(); for (let i = 0; i < 400; i++) seen.add(pickFood(i / 400).id);
    const gains = {};
    FOODS.forEach(f => {
      Profile.data.diff = 'facile'; Game.start('BINGO', 1); Game.pauseTimer = 0; Game.invuln = 99;
      Game.bonus = { active: true, x: 9, y: 8, timer: 5, food: f };
      Game.player.x = Game.player.tx = 9; Game.player.y = Game.player.ty = 8;
      const s0 = Game.score; Game.update();
      gains[f.id] = Game.score - s0;
    });
    Game.showMenu();
    return { n: FOODS.length, sorted, rarerLessLikely, seen: seen.size, gains, pts: Object.fromEntries(FOODS.map(f => [f.id, f.pts])) };
  });
  check(food.n >= 5 && food.sorted && food.rarerLessLikely[0] > food.rarerLessLikely[2] && food.seen === food.n &&
    Object.keys(food.gains).every(id => food.gains[id] >= food.pts[id]),
    `cibi bonus: ${food.n} cibi, punti crescenti con la rarita' (${Object.entries(food.pts).map(([k, v]) => k + ' ' + v).join(', ')}), il raro e' il meno frequente, ognuno da' i suoi punti`);

  // Campagna: ogni livello 1-12 ha un labirinto diverso
  const distinct = await page.evaluate(() => new Set(HALF_MAZES.map(h => h.join('|'))).size);
  check(distinct >= 12, `12 labirinti diversi per i 12 livelli (${distinct})`);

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
  check(info.facileLives === 5 && info.normaleLives === 4, `cuori: facile ${info.facileLives}, normale ${info.normaleLives}`);
  check(info.pausaFerma, 'in pausa il tempo di gioco si ferma');
  check(info.costumeBloccato === false && info.costumeSbloccato === true, 'i costumi si sbloccano con le stelline raccolte');

  // 3b. Tunnel: se parte lo xilofono mentre un inseguitore attraversa il tunnel, non deve uscire dal labirinto
  const tun = await page.evaluate(() => {
    const res = [];
    for (const side of ['R', 'L']) {
      Profile.data.diff = 'normale'; Game.start('BLUEY', 1); Game.pauseTimer = 0;
      const e = Game.enemies[0], T = Game.tunnelRow;
      e.state = 'active'; e.mode = 'normal'; e.y = T; e.ty = T;
      if (side === 'R') { e.x = 18.3; e.tx = 18; e.dir = { x: -1, y: 0 }; } else { e.x = 0.3; e.tx = 0; e.dir = { x: 1, y: 0 }; }
      Game.triggerPowerMode();
      let min = 99, max = -99;
      for (let i = 0; i < 300; i++) { Game.updateEnemies(1 / 60); min = Math.min(min, e.x); max = Math.max(max, e.x); }
      res.push({ min, max });
    }
    Game.showMenu();
    return res;
  });
  check(tun.every(r => r.min >= -0.51 && r.max <= 18.51), `tunnel: inseguitore con xilofono resta nel labirinto (x da ${Math.min(...tun.map(r => r.min)).toFixed(2)} a ${Math.max(...tun.map(r => r.max)).toFixed(2)})`);

  // 3c. Nessun inseguitore resta fermo oltre 2 s (livelli 1-12, facile e normale, con xilofono ogni 20 s)
  const stuck = await page.evaluate(() => {
    let worst = 0, off = 0;
    for (const diff of ['facile', 'normale']) for (let lvl = 1; lvl <= 12; lvl += 3) {
      Profile.data.diff = diff; Game.start('BLUEY', lvl); Game.pauseTimer = 0;
      const st = Game.enemies.map(() => ({ k: null, n: 0 }));
      for (let n = 0; n < 60 * 90 && Game.mode === 'play'; n++) {
        if (n % 1200 === 300) Game.triggerPowerMode();
        if (n % 15 === 0) { const d = [[0, -1], [0, 1], [-1, 0], [1, 0]][n / 15 % 4]; Game.requestDirection({ x: d[0], y: d[1] }); }
        Game.invuln = 1e9; Game.update();
        Game.items.length || Game.items.push({ x: 9, y: 11, type: 'dot' });
        Game.enemies.forEach((e, i) => { const k = e.x + ',' + e.y + e.state + e.mode, s = st[i];
          if (e.state === 'inHouse') s.n = 0; else if (s.k === k) s.n++; else s.n = 0; s.k = k; worst = Math.max(worst, s.n);
          if (e.x < -0.6 || e.x > 18.6) off++; });
      }
    }
    Game.showMenu();
    return { worst, off };
  });
  check(stuck.worst < 120 && stuck.off === 0, `inseguitori mai fermi oltre 2 s (peggiore: ${stuck.worst} passi) e mai fuori dal labirinto (${stuck.off})`);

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
  let allDone = true, lastLevel = 0; const levelSecs = [];
  for (let l = 1; l <= 13; l++) {
    const r = await page.evaluate(() => {
      const t0 = Game.time; let n = 0; while (n < 60 * 60 * 6 && Game.active && Game.mode === 'play') { if (n % 5 === 0) bot(); Game.update(); n++; }
      return { active: Game.active, mode: Game.mode, level: Game.level, secs: Game.time - t0 };
    });
    levelSecs.push(r.secs);
    if (!r.active || r.mode !== 'levelDone') { allDone = false; break; }
    lastLevel = r.level;
    await page.evaluate(() => Game.advance());
  }
  check(allDone && lastLevel === 13, `il giocatore automatico completa i livelli 1-13 (ultimo: ${lastLevel})`);
  // durata: con il giocatore automatico ogni livello resta sotto i 120 s (il bot e' casuale: 30-50 s tipici, qualche picco a 93 s; un bambino ne impiega di piu)
  check(levelSecs.length === 13 && Math.max(...levelSecs) < 120, `durata livelli col giocatore automatico: min ${Math.min(...levelSecs).toFixed(0)} s, max ${Math.max(...levelSecs).toFixed(0)} s (limite 120)`);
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

  // 9. Comandi: AZERTY, pausa con Spazio dopo il pulsante, perdita del focus, gamepad
  await page.evaluate(() => { Game.showMenu(); Game.start('BLUEY', 1); });
  const kd = (key, code) => page.evaluate(([k, c]) => window.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: c })), [key, code]);
  const nd = () => page.evaluate(() => Game.player.nextDir);
  await kd('z', 'KeyW'); const up = await nd();
  await kd('q', 'KeyA'); const lf = await nd();
  await kd('s', 'KeyS'); const dn = await nd();
  await kd('d', 'KeyD'); const rt = await nd();
  await kd('w', 'KeyZ'); const stray = await nd(); // 'w' spostata di posto: non deve muovere
  check(up.y === -1 && lf.x === -1 && dn.y === 1 && rt.x === 1 && stray.x === 1 && stray.y === 0,
    'tastiera AZERTY: WASD per posizione del tasto (ZQSD), lettera spostata ignorata');
  await page.click('#pause-btn');
  await page.keyboard.press('Space');
  check(await page.evaluate(() => !Game.paused), 'Spazio dopo il pulsante pausa riprende il gioco (non si ri-mette in pausa)');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  check(await page.evaluate(() => Game.paused), 'perdendo il focus della finestra il gioco va in pausa');
  await page.evaluate(() => Game.togglePause());
  await page.evaluate(() => {
    window.__pad = { connected: true, axes: [0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false })) };
    navigator.getGamepads = () => [window.__pad];
    Game.player.nextDir = { x: 0, y: 0 };
    window.__pad.buttons[14].pressed = true;
  });
  await page.waitForTimeout(150);
  check((await nd()).x === -1, 'gamepad: croce direzionale sinistra cambia direzione');
  await page.evaluate(() => { window.__pad.buttons[14].pressed = false; window.__pad.buttons[9].pressed = true; });
  await page.waitForTimeout(150);
  check(await page.evaluate(() => Game.paused), 'gamepad: Start mette in pausa');
  // 6. Sensazione di gioco: scossa dolce, scaletta di note, comando che scade
  const feel = await page.evaluate(() => {
    const C = GfxEngine.camera;
    C.shake(8, 0.3); // anche una richiesta forte viene limitata
    let maxAmp = 0, maxStep = 0, px = 0, py = 0;
    for (let i = 0; i < 20; i++) { C.update(1 / 60, null, 64); maxAmp = Math.max(maxAmp, Math.abs(C.shakeX), Math.abs(C.shakeY));
      if (i) maxStep = Math.max(maxStep, Math.abs(C.shakeX - px), Math.abs(C.shakeY - py)); px = C.shakeX; py = C.shakeY; }
    Profile.data.diff = 'facile'; Game.start('BLUEY', 1); Game.pauseTimer = 0;
    // stelline di fila: la nota sale; dopo una pausa riparte dalla prima
    const dot = () => { const it = Game.items.find(i => i.type === 'dot'); Game.player.x = Game.player.tx = it.x; Game.player.y = Game.player.ty = it.y; Game.update(); };
    dot(); dot(); dot(); const streak = Game.dotStreak;
    Game.time += 2; dot(); const afterPause = Game.dotStreak;
    // un comando vecchio non deve far girare il giocatore a sorpresa
    Game.requestDirection({ x: 1, y: 0 });
    for (let i = 0; i < 90; i++) Game.updatePlayer(1 / 60);
    const nd = Game.player.nextDir;
    Game.showMenu();
    return { maxAmp, maxStep, streak, afterPause, ndGone: nd.x === 0 && nd.y === 0 };
  });
  check(feel.maxAmp <= 4.01 && feel.maxStep < 3, `scossa dolce: massimo ${feel.maxAmp.toFixed(1)} px, salto tra fotogrammi ${feel.maxStep.toFixed(1)} px`);
  check(feel.streak >= 2 && feel.afterPause === 0, `stelline di fila: scaletta di note (${feel.streak}), riparte dopo la pausa (${feel.afterPause})`);
  check(feel.ndGone, 'il comando di direzione scade dopo circa 1 secondo');
  // Audio: uscita unica con limitatore, muto che resta, mini-giochi collegati allo stesso muto
  const aud = await page.evaluate(() => {
    const r = {};
    r.esposto = window.AudioSys === AudioSys;
    AudioSys.init();
    const out = AudioSys.out();
    r.master = !!out && out.gain.value <= 0.8;
    r.stessaUscita = AudioSys.out() === out;
    // ogni nodo creato dopo questo punto deve finire nell'uscita unica, mai direttamente alle casse
    const dest = AudioSys.ctx.destination;
    let diretti = 0;
    const orig = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (t, ...a) { if (t === dest) diretti++; return orig.call(this, t, ...a); };
    ['POP', 'POWER', 'TAG', 'BONUS', 'WIN', 'LOSE', 'UNLOCK'].forEach(t => AudioSys.sfx(t));
    MiniGames.Sfx.pop(); MiniGames.Sfx.honk();
    r.sfxMiniStessoCtx = MiniGames.Sfx.ctx === null;
    AudioNode.prototype.connect = orig;
    r.diretti = diretti;
    AudioSys.isOn = true; AudioSys.toggle();
    r.muto = localStorage.getItem('bluey_audio_muted');
    r.mutoLabel = document.getElementById('vol-el').innerText;
    AudioSys.isOn = true; AudioSys.loadMute();
    r.ricaricato = AudioSys.isOn;
    AudioSys.toggle();
    r.riacceso = AudioSys.isOn && localStorage.getItem('bluey_audio_muted') === '0';
    return r;
  });
  check(aud.esposto && aud.master && aud.stessaUscita && aud.diretti === 0 && aud.sfxMiniStessoCtx, `audio: uscita unica con volume generale e limitatore (collegamenti diretti alle casse: ${aud.diretti}; mini-giochi sullo stesso audio: ${aud.sfxMiniStessoCtx})`);
  check(aud.muto === '1' && aud.mutoLabel === 'OFF' && aud.ricaricato === false && aud.riacceso, 'audio: il muto viene salvato e ripristinato');

  // Audio: brani originali con timbri caldi (ukulele, marimba, basso, shaker), niente onde quadre/dente di sega
  const mus = await page.evaluate(() => {
    const r = { bars: true, cicli: {}, tipi: new Set() };
    Object.entries(AudioSys.songs).forEach(([n, sg]) => {
      sg.form.forEach(([p]) => {
        const part = sg.parts[p];
        if (part.mel.length !== part.prog.length || part.mel.some(b => b.trim().split(/\s+/).length !== 8)) r.bars = false;
      });
      r.cicli[n] = AudioSys.compile(sg).seconds;
    });
    r.mondi = ['day', 'sunset', 'night', 'spring'].map(n => AudioSys.songs[n].lb + '/' + AudioSys.songs[n].bpm);
    r.tipi = [];
    return r;
  });
  const cicliMondo = ['day', 'sunset', 'night', 'spring'].map(n => mus.cicli[n]);
  check(mus.bars, 'musica: ogni battuta ha 8 note da croma e ogni parte ha melodia e accordi della stessa lunghezza');
  check(cicliMondo.every(c => c >= 24) && new Set(mus.mondi).size === 4,
    `musica: 4 brani diversi per i 4 mondi, ciclo ${cicliMondo.map(c => c.toFixed(0)).join('/')} s (minimo 24 s)`);
  const qa = await page.evaluate(async () => {
    const SR = 22050, out = [], tipi = new Set();
    const orig = BaseAudioContext.prototype.createOscillator;
    BaseAudioContext.prototype.createOscillator = function () { const o = orig.call(this); const d = Object.getOwnPropertyDescriptor(OscillatorNode.prototype, 'type'); Object.defineProperty(o, 'type', { set(v) { tipi.add(v); d.set.call(o, v); }, get() { return d.get.call(o); } }); return o; };
    const fftHi = (d) => {
      const N = 2048, re = new Float32Array(N), im = new Float32Array(N); let hi = 0, tot = 0;
      const fft = () => { for (let i = 1, j = 0; i < N; i++) { let bit = N >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
        for (let len = 2; len <= N; len <<= 1) { const a = -2 * Math.PI / len; for (let i = 0; i < N; i += len) for (let k = 0; k < len / 2; k++) { const wr = Math.cos(a * k), wi = Math.sin(a * k), x = i + k, y = x + len / 2; const vr = re[y] * wr - im[y] * wi, vi = re[y] * wi + im[y] * wr; re[y] = re[x] - vr; im[y] = im[x] - vi; re[x] += vr; im[x] += vi; } } };
      const k4 = Math.floor(4000 / SR * N);
      for (let s = 0; s + N <= d.length; s += N * 2) { for (let i = 0; i < N; i++) { re[i] = d[s + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N)); im[i] = 0; } fft(); for (let k = 1; k < N / 2; k++) { const e = re[k] * re[k] + im[k] * im[k]; tot += e; if (k >= k4) hi += e; } }
      return hi / (tot || 1);
    };
    const render = async (secs, fill, bpm) => {
      const oc = new OfflineAudioContext(2, Math.ceil((secs + 1.5) * SR), SR);
      const o = Object.create(AudioSys); o.ctx = oc; o._c = {}; o.master = null; o.isOn = true;
      fill(o, o.out());
      const d = (await oc.startRendering()).getChannelData(0);
      let peak = 0, nan = 0, sum = 0;
      for (let i = 0; i < d.length; i++) { if (!isFinite(d[i])) { nan++; continue; } peak = Math.max(peak, Math.abs(d[i])); sum += d[i] * d[i]; }
      const w = Math.floor(SR * 0.1); let run = 0, maxRun = 0;
      for (let s = 0; s + w <= Math.floor(secs * SR); s += w) { let e = 0; for (let i = 0; i < w; i++) e += d[s + i] * d[s + i]; if (Math.sqrt(e / w) < 1e-4) { run++; maxRun = Math.max(maxRun, run); } else run = 0; }
      // attacchi (grancassa, rullante, shaker, ukulele): energia a finestre da 5 ms, salto > 5 dB, almeno 70 ms tra due attacchi; si contano le battute intere dalla terza in poi
      let med = null, min = null;
      if (bpm) {
        const bar = 240 / bpm, w5 = Math.floor(SR * 0.005), counts = [];
        for (let k = 2; (k + 1) * bar <= secs - 0.5; k++) {
          const a = Math.floor((0.05 + k * bar) * SR), z = Math.floor((0.05 + (k + 1) * bar) * SR), env = [];
          for (let s = a; s + w5 <= z; s += w5) { let e = 0; for (let i = 0; i < w5; i++) e += d[s + i] * d[s + i]; env.push(Math.sqrt(e / w5) + 1e-5); }
          let c = 0, last = -99;
          for (let i = 4; i < env.length; i++) if (env[i] > Math.max(env[i - 2], env[i - 3], env[i - 4]) * 1.8 && env[i] > 0.004 && i - last >= 14) { c++; last = i; }
          counts.push(c);
        }
        counts.sort((x, y) => x - y); med = counts[counts.length >> 1]; min = counts[0];
      }
      return { peak, nan, rms: Math.sqrt(sum / Math.floor(secs * SR)), hi: fftHi(d), sil: maxRun * 0.1, med, min };
    };
    for (const n of Object.keys(AudioSys.songs)) out.push(Object.assign({ n, tipo: 'brano' }, await render(24, (o, dest) => o.renderSong(AudioSys.songs[n], 24, 0.05, dest), AudioSys.songs[n].bpm)));
    for (const n of ['POP', 'POWER', 'TAG', 'BONUS', 'WIN', 'LOSE', 'UNLOCK', 'M_POP', 'M_BOING', 'M_GIGGLE', 'M_STAR', 'M_HONK', 'M_WIN'])
      out.push(Object.assign({ n, tipo: 'effetto' }, await render(2.5, (o, dest) => o._sfx(n, 3, 0.05, dest))));
    BaseAudioContext.prototype.createOscillator = orig;
    return { out, tipi: [...tipi] };
  });
  const songsQ = qa.out.filter(x => x.tipo === 'brano'), sfxQ = qa.out.filter(x => x.tipo === 'effetto');
  const f3 = v => v.toFixed(3);
  check(qa.out.every(x => x.nan === 0 && x.peak < 0.95 && x.peak > 0.01), `audio (resa offline): nessun NaN, picco dopo il limitatore brani ${f3(Math.max(...songsQ.map(x => x.peak)))} / effetti ${f3(Math.max(...sfxQ.map(x => x.peak)))} (< 0.95)`);
  check(songsQ.every(x => x.hi < 0.1 && x.sil <= 2 && x.rms > 0.005) && sfxQ.every(x => x.hi < 0.1),
    `audio (resa offline): energia sopra 4 kHz al massimo ${f3(Math.max(...qa.out.map(x => x.hi)))} (< 0.1), silenzio più lungo nei brani ${Math.max(...songsQ.map(x => x.sil)).toFixed(1)} s (<= 2 s)`);
  // Musica più vivace: volume medio (RMS) di almeno +3 dB rispetto ai brani di origin/main (misurati con lo stesso metodo: 24 s, 22050 Hz, canale sinistro) e battute ritmate
  const RMS_PRIMA = { day: 0.02164, sunset: 0.01875, night: 0.01164, spring: 0.02674, dance: 0.02635, unicorse: 0.02645, floss: 0.02252, bins: 0.03275 };
  const guadagni = songsQ.map(x => 20 * Math.log10(x.rms / RMS_PRIMA[x.n]));
  check(songsQ.length === 8 && guadagni.every(g => g >= 3) && songsQ.every(x => x.peak < 0.85),
    `musica: RMS dei brani almeno +3 dB rispetto a prima (da +${Math.min(...guadagni).toFixed(1)} a +${Math.max(...guadagni).toFixed(1)} dB), picco massimo ${f3(Math.max(...songsQ.map(x => x.peak)))} (< 0.85)`);
  check(songsQ.every(x => x.med >= 8 && x.min >= 6),
    `musica: groove con almeno 8 attacchi per battuta in 4/4 (mediana per brano: ${songsQ.map(x => x.n + ' ' + x.med).join(', ')})`);
  const bpmQ = await page.evaluate(() => Object.fromEntries(Object.entries(AudioSys.songs).map(([n, sg]) => [n, sg.bpm])));
  check(bpmQ.day >= 121 && bpmQ.sunset >= 104 && bpmQ.spring >= 136 && bpmQ.night > 80,
    `musica: tempo più vivace dei mondi diurni (giorno ${bpmQ.day}, tramonto ${bpmQ.sunset}, primavera ${bpmQ.spring}; prima 112/96/126) e notte con più pulsazione (${bpmQ.night}, prima 80)`);
  check(!qa.tipi.includes('square') && !qa.tipi.includes('sawtooth'), `audio: nessuna onda quadra o a dente di sega (forme usate: ${qa.tipi.join(', ')})`);
  // Riproduzione dal vivo: pianificazione sul clock audio, stop senza note appese, muto, scheda in background, mini-giochi
  const live = await page.evaluate(async () => {
    const r = {};
    AudioSys.isOn = true; AudioSys.stop();
    AudioSys.songIdx = 2; AudioSys.start();
    await new Promise(res => setTimeout(res, 300));
    r.parte = AudioSys.isPlaying && AudioSys.songId === 'night' && AudioSys.step > 0 && !!AudioSys.bus;
    const bus = AudioSys.bus;
    r.nonRiparte = (AudioSys.start(), AudioSys.bus === bus);   // stesso brano: non ricomincia da capo
    AudioSys.stop();
    r.fermo = !AudioSys.isPlaying && AudioSys.bus === null && AudioSys.want === null;
    AudioSys.isOn = false; AudioSys.start();
    r.mutoTace = !AudioSys.isPlaying;
    AudioSys.isOn = true; AudioSys.toggle(); AudioSys.toggle();   // muto e riattivo: riparte il brano richiesto
    r.riparteDopoMuto = AudioSys.isPlaying;
    AudioSys.toggle(); r.mutoFerma = !AudioSys.isPlaying && !!AudioSys.want; AudioSys.toggle();
    AudioSys.pauseHidden(); r.nascostaFerma = !AudioSys.isPlaying; AudioSys.resumeHidden(); r.nascostaRiparte = AudioSys.isPlaying;
    AudioSys.stop();
    AudioSys.resumeHidden(); r.dopoStopNiente = !AudioSys.isPlaying;
    r.mini = {};
    for (const mg of MiniGames.LIST) {
      MiniGames.open(mg.id, { autoStart: true, fromCampaign: false });
      const dentro = AudioSys.isPlaying && AudioSys.songId === mg.id;
      MiniGames.close(true);
      r.mini[mg.id] = dentro && !AudioSys.isPlaying && AudioSys.want === null;
    }
    return r;
  });
  check(live.parte && live.nonRiparte && live.fermo, 'audio: il brano parte col look-ahead, non riparte se è lo stesso, lo stop azzera uscita e richiesta (nessuna nota appesa)');
  check(live.mutoTace && live.riparteDopoMuto && live.mutoFerma, 'audio: il muto zittisce la musica e riattivandolo riparte quella richiesta');
  check(live.nascostaFerma && live.nascostaRiparte && live.dopoStopNiente, 'audio: scheda in background ferma la musica e al ritorno riparte solo se serviva');
  check(Object.values(live.mini).length === 4 && Object.values(live.mini).every(Boolean), 'audio: i 4 mini-giochi hanno la loro musica, che parte all\'apertura e si ferma alla chiusura (' + Object.keys(live.mini).join(', ') + ')');

  // 14. Salvataggio dei progressi: dati rovinati, vecchi, localStorage assente, più schede
  const sv = await page.evaluate(() => {
    const K = Profile.key, out = {};
    const reload = raw => { Object.assign(Profile.data, { unlocked: 1, stars: {}, totalDots: 0, costume: 'none', char: 'BINGO', diff: 'facile', finished: false });
      localStorage.removeItem(K + '_rovinato'); if (raw === null) localStorage.removeItem(K); else localStorage.setItem(K, raw); Profile.load(); return JSON.stringify(Profile.data); };
    // numeri scritti come testo non azzerano i progressi
    reload(JSON.stringify({ unlocked: '5', totalDots: '120', stars: { 1: '3', 2: 2 }, char: 'BLUEY', diff: 'normale', costume: 'party' }));
    out.strings = Profile.data.unlocked === 5 && Profile.data.totalDots === 120 && Profile.data.stars[1] === 3 && Profile.data.costume === 'party';
    // valori fuori limite / null / testo non JSON: nessun errore, dati sani
    reload('null'); out.nullOk = Profile.data.unlocked === 1;
    reload('{"unlocked":-5,"totalDots":-9,"stars":{"1":99},"diff":"xx","costume":"crown"}');
    out.clamp = Profile.data.unlocked === 1 && Profile.data.totalDots === 0 && Profile.data.stars[1] === 3 && Profile.data.diff === 'facile' && Profile.data.costume === 'none';
    // dati rovinati: copia di riserva conservata
    reload('{rovinato'); out.backup = localStorage.getItem(K + '_rovinato') === '{rovinato' && Profile.data.unlocked === 1;
    // altra scheda: unione senza perdere stelline
    reload(null);
    Profile.data.unlocked = 3; Profile.data.totalDots = 50; Profile.data.stars = { 1: 2 };
    Profile.mergeFrom(JSON.stringify({ unlocked: 5, totalDots: 40, stars: { 1: 3, 4: 1 }, finished: true }));
    out.merge = Profile.data.unlocked === 5 && Profile.data.totalDots === 50 && Profile.data.stars[1] === 3 && Profile.data.stars[4] === 1 && Profile.data.finished === true;
    Profile.mergeFrom('rovinato'); out.mergeBad = Profile.data.unlocked === 5;
    return out;
  });
  check(sv.strings && sv.nullOk && sv.clamp && sv.backup && sv.merge && sv.mergeBad,
    `salvataggio: validazione, dati rovinati con copia di riserva, unione schede ${JSON.stringify(sv)}`);

  // localStorage non disponibile (modalità privata): il gioco parte e salva senza errori
  const priv = await browser.newPage();
  const privErrors = [];
  priv.on('pageerror', e => privErrors.push(e.message));
  await priv.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('SecurityError'); } }); });
  await priv.goto('file://' + path.resolve(__dirname, '..', 'index.html'));
  await priv.waitForTimeout(300);
  const privOk = await priv.evaluate(() => { Profile.load(); Profile.data.totalDots = 7; Profile.save(); Game.loadBestScore(); Game.start('BLUEY', 1); Game.completeLevel(); Game.showMenu(); return Profile.data.totalDots === 7; });
  check(privOk && privErrors.length === 0, `senza localStorage il gioco funziona senza errori${privErrors.length ? ': ' + privErrors.join('|') : ''}`);
  await priv.close();

  // due schede aperte insieme: l'evento "storage" unisce i progressi
  const ctx2 = await browser.newContext();
  const pa = await ctx2.newPage(), pb = await ctx2.newPage();
  const url = 'file://' + path.resolve(__dirname, '..', 'index.html');
  await pa.goto(url); await pb.goto(url);
  await pa.evaluate(() => { localStorage.clear(); Profile.data.unlocked = 4; Profile.data.stars = { 1: 3, 2: 3, 3: 3 }; Profile.data.totalDots = 200; });
  await pb.evaluate(() => { Profile.data.unlocked = 2; Profile.data.stars = { 1: 1 }; Profile.data.totalDots = 10; });
  await pa.evaluate(() => Profile.save());
  await pb.waitForTimeout(300);
  await pb.evaluate(() => Profile.save()); // la scheda B salva dopo: non deve cancellare il lavoro di A
  const stored = await pa.evaluate(() => JSON.parse(localStorage.getItem(Profile.key)));
  check(stored.unlocked === 4 && stored.totalDots === 200 && stored.stars[3] === 3 && stored.stars[1] === 3,
    `due schede: la scheda vecchia non cancella i progressi dell'altra (livello ${stored.unlocked}, ${stored.totalDots} stelline)`);
  await ctx2.close();
  // 6. Su tablet/telefono le frecce del labirinto non devono coprire un mini-gioco
  const dpad = await page.evaluate(() => {
    document.body.classList.add('touch', 'playing'); // come su un dispositivo tattile in partita
    const d = () => getComputedStyle(document.getElementById('dpad')).display;
    const before = d();
    MiniGames.open('bins', { autoStart: true });
    const during = d();
    MiniGames.close(true);
    const after = d();
    document.body.classList.remove('touch', 'playing');
    return { before, during, after };
  });
  check(dpad.before === 'grid' && dpad.during === 'none' && dpad.after === 'grid',
    `frecce tattili nascoste durante il mini-gioco e di nuovo visibili dopo (${dpad.before}/${dpad.during}/${dpad.after})`);
  // Prestazioni: la tela ha meno pixel del mondo (1900x1300) ma il disegno la riempie tutta e si vede lo stesso quadro
  const perf = await page.evaluate(() => {
    window.requestAnimationFrame = () => 1;
    Game.start('BLUEY', 1); Game.pauseTimer = 0;
    let now = 1000; Game.loop(now);
    for (let i = 0; i < 30; i++) { now += 16.67; Game.loop(now); }
    const c = document.getElementById('gameCanvas'), cx = c.getContext('2d');
    const px = (x, y) => cx.getImageData(x, y, 1, 1).data[3];
    const r = { w: c.width, h: c.height, ratio: c.width / c.height,
      corners: [px(12, 12), px(c.width - 13, 12), px(12, c.height - 13), px(c.width - 13, c.height - 13), px(c.width >> 1, c.height >> 1)] };
    Game.showMenu();
    return r;
  });
  check(perf.w < 1900 && Math.abs(perf.ratio - 1900 / 1300) < 0.01 && perf.corners.every(a => a === 255),
    `tela alleggerita ${perf.w}x${perf.h} (stesse proporzioni del mondo) e riempita fino agli angoli [${perf.corners}]`);
  // Bottoni abbastanza grandi per un dito su tablet (la finestra di gioco e' ridotta da --k) e frecce nascoste sulle schede
  for (const [w, h] of [[768, 1024], [1024, 768], [812, 375], [667, 375]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
    const tp = await ctx.newPage();
    await tp.goto('file://' + path.resolve(__dirname, '..', 'index.html'));
    await tp.evaluate(() => { localStorage.clear(); });
    await tp.reload();
    await tp.waitForTimeout(300);
    const small = await tp.evaluate(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const bad = [];
      const scan = name => document.querySelectorAll('button').forEach(e => {
        const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
        if (!r.width || cs.visibility === 'hidden' || e.closest('.hidden') || e.disabled) return;
        if (r.width < 40 || r.height < 40) bad.push(`${name}:${(e.innerText || e.id || e.ariaLabel).trim().slice(0, 12)} ${Math.round(r.width)}x${Math.round(r.height)}`);
      });
      Profile.data.unlocked = 13; Profile.save(); Menu.refresh();
      await wait(500); scan('menu');
      Game.start('BLUEY', 3); await wait(500); scan('gioco');
      Game.togglePause(); await wait(500); scan('pausa'); Game.togglePause();
      Game.completeLevel(); await wait(500); scan('livello');
      const dpadHidden = getComputedStyle(document.getElementById('dpad')).display === 'none';
      Game.showMenu();
      return { bad, dpadHidden };
    });
    check(small.bad.length === 0, `${w}x${h}: bottoni toccabili almeno 40px${small.bad.length ? ' (piccoli: ' + small.bad.join(', ') + ')' : ''}`);
    check(small.dpadHidden, `${w}x${h}: schede livello senza frecce`);
    await ctx.close();
  }

  check(errors.length === 0, `nessun errore nella console${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await browser.close();
  console.log(failed ? `\n${failed} controlli FALLITI` : '\nTutti i controlli sono passati');
  process.exit(failed ? 1 : 0);
})();
