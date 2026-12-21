/**
 * Rigenera minigame_assets_bundle.js scontornando le illustrazioni dei mini-giochi
 * su sfondo magenta pieno (#FF00FF), con la stessa pipeline di scripts/process_ai_assets.js
 * (BFS 8-connesso dai bordi + pulizia fori interni per ciambella + 2 passate di despill anti-alone).
 *
 * Preserva intatte le 4 chiavi degli sfondi già presenti in minigame_assets_bundle.js:
 *   mg_dance_bg, mg_unicorse_bg, mg_floss_bg, mg_bins_bg
 *
 * Uso:
 *   node scripts/process_minigame_assets.js [percorso_contact_sheet.png]
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const RAW_DIR = path.join(ROOT, 'assets', 'ai_raw');
const OUT_DIR = path.join(ROOT, 'assets');
const BUNDLE_PATH = path.join(ROOT, 'minigame_assets_bundle.js');
const CONTACT_SHEET_PATH = process.argv[2]
    ? path.resolve(process.argv[2])
    : path.join(OUT_DIR, 'minigame_assets_contact_sheet.png');

const BG_KEYS = ['mg_dance_bg', 'mg_unicorse_bg', 'mg_floss_bg', 'mg_bins_bg'];

const CHROMA_JOBS = [
    { name: 'mg_trash_leaf', file: 'mg_trash_leaf.jpg', w: 256, h: 256, align: 'center', pad: 0.06 },
    { name: 'mg_trash_apple', file: 'mg_trash_apple.jpg', w: 256, h: 256, align: 'center', pad: 0.06 },
    { name: 'mg_trash_banana', file: 'mg_trash_banana.jpg', w: 256, h: 256, align: 'center', pad: 0.06 },
    { name: 'mg_trash_bottle', file: 'mg_trash_bottle.jpg', w: 256, h: 256, align: 'center', pad: 0.06 },
    { name: 'mg_trash_box', file: 'mg_trash_box.jpg', w: 256, h: 256, align: 'center', pad: 0.06 },
    { name: 'mg_trash_can', file: 'mg_trash_can.jpg', w: 256, h: 256, align: 'center', pad: 0.06 },
    { name: 'mg_trash_sock', file: 'mg_trash_sock.jpg', w: 256, h: 256, align: 'center', pad: 0.06 },
    { name: 'mg_trash_wrapper', file: 'mg_trash_wrapper.jpg', w: 256, h: 256, align: 'center', pad: 0.06 },
    { name: 'mg_trash_donut', file: 'mg_trash_donut.jpg', w: 256, h: 256, align: 'center', pad: 0.06, clearHoles: true },
    { name: 'mg_unicorse_puppet', file: 'mg_unicorse_puppet.jpg', w: 212, h: 320, align: 'bottom', pad: 0.04 },
    { name: 'mg_dance_button', file: 'mg_dance_button.jpg', w: 300, h: 300, align: 'bottom', pad: 0.04 }
];

function readExistingBundle() {
    if (!fs.existsSync(BUNDLE_PATH)) return {};
    const raw = fs.readFileSync(BUNDLE_PATH, 'utf8');
    const m = raw.match(/window\.BLUEY_MG_ASSETS\s*=\s*(\{[\s\S]*?\})\s*;/);
    if (!m) {
        throw new Error('Impossibile leggere window.BLUEY_MG_ASSETS da minigame_assets_bundle.js');
    }
    return JSON.parse(m[1]);
}

function findRawFile(job) {
    const base = path.join(RAW_DIR, path.basename(job.file, path.extname(job.file)));
    for (const ext of [path.extname(job.file), '.png', '.jpg', '.jpeg', '.webp']) {
        const candidate = base + ext;
        if (fs.existsSync(candidate)) return candidate;
    }
    return null;
}

function loadDataUrl(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    const mime = ext === '.png' ? 'image/png' : (ext === '.webp' ? 'image/webp' : 'image/jpeg');
    return `data:${mime};base64,${fs.readFileSync(filePath).toString('base64')}`;
}

(async () => {
    fs.mkdirSync(OUT_DIR, { recursive: true });
    fs.mkdirSync(path.dirname(CONTACT_SHEET_PATH), { recursive: true });

    const existing = readExistingBundle();
    const bundle = {};

    // Preserva sempre intatte le chiavi degli sfondi esistenti
    for (const k of BG_KEYS) {
        if (!existing[k]) {
            throw new Error(`Chiave sfondo mancante in minigame_assets_bundle.js: ${k}`);
        }
        bundle[k] = existing[k];
    }

    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: 1 });

    const processedKeys = [];
    const skippedKeys = [];

    for (const job of CHROMA_JOBS) {
        const rawPath = findRawFile(job);
        if (!rawPath) {
            console.log(`SKIP (missing raw): ${job.name} (${job.file})`);
            skippedKeys.push(job.name);
            continue;
        }

        const dataUri = loadDataUrl(rawPath);
        const res = await page.evaluate(async ({ dataUri, tw, th, align, pad, clearHoles }) => {
            const img = new Image();
            await new Promise((ok, err) => { img.onload = ok; img.onerror = err; img.src = dataUri; });
            const w = img.naturalWidth;
            const h = img.naturalHeight;
            const work = document.createElement('canvas');
            work.width = w;
            work.height = h;
            const wctx = work.getContext('2d');
            wctx.drawImage(img, 0, 0);
            const imgData = wctx.getImageData(0, 0, w, h);
            const d = imgData.data;

            // Campiona il colore magenta dai 4 angoli
            const corners = [[2, 2], [w - 3, 2], [2, h - 3], [w - 3, h - 3]];
            let bgR = 0, bgG = 0, bgB = 0;
            corners.forEach(([cx, cy]) => {
                const idx = (cy * w + cx) * 4;
                bgR += d[idx]; bgG += d[idx + 1]; bgB += d[idx + 2];
            });
            bgR /= 4; bgG /= 4; bgB /= 4;

            const isMagenta = (r, g, b) => {
                const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
                const magExcess = Math.min(r, b) - g;
                return dist < 112 || (r > 135 && b > 135 && magExcess > 48);
            };

            const isPureHoleMagenta = (r, g, b) => {
                const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
                const magExcess = Math.min(r, b) - g;
                return dist < 90 || (r > 180 && b > 180 && magExcess > 95);
            };

            // BFS 8-connesso dai bordi dell'immagine
            const removed = new Uint8Array(w * h);
            const q = new Int32Array(w * h);
            let head = 0, tail = 0;

            const tryPush = (x, y) => {
                if (x < 0 || x >= w || y < 0 || y >= h) return;
                const p = y * w + x;
                if (removed[p]) return;
                const idx = p * 4;
                if (isMagenta(d[idx], d[idx + 1], d[idx + 2])) {
                    removed[p] = 1;
                    q[tail++] = p;
                }
            };

            for (let x = 0; x < w; x++) { tryPush(x, 0); tryPush(x, h - 1); }
            for (let y = 1; y < h - 1; y++) { tryPush(0, y); tryPush(w - 1, y); }

            while (head < tail) {
                const p = q[head++];
                const x = p % w;
                const y = (p / w) | 0;
                tryPush(x - 1, y); tryPush(x + 1, y);
                tryPush(x, y - 1); tryPush(x, y + 1);
                tryPush(x - 1, y - 1); tryPush(x + 1, y - 1);
                tryPush(x - 1, y + 1); tryPush(x + 1, y + 1);
            }

            // Passata fori interni (es. buco centrale della ciambella)
            if (clearHoles) {
                head = 0; tail = 0;
                for (let p = 0; p < w * h; p++) {
                    if (removed[p]) continue;
                    const idx = p * 4;
                    if (isPureHoleMagenta(d[idx], d[idx + 1], d[idx + 2])) {
                        removed[p] = 1;
                        q[tail++] = p;
                    }
                }
                while (head < tail) {
                    const p = q[head++];
                    const x = p % w;
                    const y = (p / w) | 0;
                    tryPush(x - 1, y); tryPush(x + 1, y);
                    tryPush(x, y - 1); tryPush(x, y + 1);
                }
            }

            for (let p = 0; p < w * h; p++) {
                if (removed[p]) d[p * 4 + 3] = 0;
            }

            // 2 passate anti-alone e despill magenta sui pixel di bordo
            for (let pass = 0; pass < 2; pass++) {
                const updates = [];
                for (let y = 1; y < h - 1; y++) {
                    for (let x = 1; x < w - 1; x++) {
                        const p = y * w + x;
                        const idx = p * 4;
                        if (d[idx + 3] === 0) continue;

                        let bordersTrans = false;
                        for (let dy = -1; dy <= 1 && !bordersTrans; dy++) {
                            for (let dx = -1; dx <= 1; dx++) {
                                if (d[((y + dy) * w + (x + dx)) * 4 + 3] === 0) {
                                    bordersTrans = true;
                                    break;
                                }
                            }
                        }
                        if (!bordersTrans) continue;

                        const r = d[idx], g = d[idx + 1], b = d[idx + 2], a = d[idx + 3];
                        const mag = Math.min(r, b) - g;
                        if (mag > 12) {
                            let sr = 0, sg = 0, sb = 0, cnt = 0;
                            for (let dy = -3; dy <= 3; dy++) {
                                const ny = y + dy;
                                if (ny < 0 || ny >= h) continue;
                                for (let dx = -3; dx <= 3; dx++) {
                                    const nx = x + dx;
                                    if (nx < 0 || nx >= w) continue;
                                    const nidx = (ny * w + nx) * 4;
                                    if (d[nidx + 3] > 235 && (Math.min(d[nidx], d[nidx + 2]) - d[nidx + 1]) <= 8) {
                                        sr += d[nidx]; sg += d[nidx + 1]; sb += d[nidx + 2]; cnt++;
                                    }
                                }
                            }
                            if (mag > 62) {
                                updates.push([idx, r, g, b, 0]);
                            } else if (cnt > 0) {
                                const alphaFactor = Math.max(0.25, 1 - (mag - 12) / 68);
                                updates.push([idx, Math.round(sr / cnt), Math.round(sg / cnt), Math.round(sb / cnt), Math.round(a * alphaFactor)]);
                            } else {
                                const ng = Math.min(255, Math.round((r + b) * 0.42));
                                updates.push([idx, r, Math.max(g, ng), Math.min(b, ng + 10), Math.round(a * 0.65)]);
                            }
                        }
                    }
                }
                for (const [idx, r, g, b, a] of updates) {
                    d[idx] = r; d[idx + 1] = g; d[idx + 2] = b; d[idx + 3] = a;
                }
            }

            wctx.putImageData(imgData, 0, 0);

            // Riquadro stretto sui pixel opachi rimasti
            let minX = w, minY = h, maxX = 0, maxY = 0;
            for (let y = 0; y < h; y++) {
                for (let x = 0; x < w; x++) {
                    if (d[(y * w + x) * 4 + 3] > 20) {
                        if (x < minX) minX = x;
                        if (x > maxX) maxX = x;
                        if (y < minY) minY = y;
                        if (y > maxY) maxY = y;
                    }
                }
            }
            if (maxX <= minX || maxY <= minY) {
                throw new Error('Ritaglio vuoto dopo rimozione sfondo magenta');
            }
            const cw = maxX - minX + 1;
            const ch = maxY - minY + 1;

            // Adatta proporzionalmente al canvas target con margine e allineamento
            const out = document.createElement('canvas');
            out.width = tw;
            out.height = th;
            const octx = out.getContext('2d');
            octx.imageSmoothingEnabled = true;
            octx.imageSmoothingQuality = 'high';

            const innerW = tw * (1 - pad * 2);
            const innerH = th * (1 - pad * 2);
            const scale = Math.min(innerW / cw, innerH / ch);
            const dw = cw * scale;
            const dh = ch * scale;
            const dx = (tw - dw) / 2;
            const dy = align === 'bottom' ? th * (1 - pad) - dh : (th - dh) / 2;
            octx.drawImage(work, minX, minY, cw, ch, dx, dy, dw, dh);

            return {
                png: out.toDataURL('image/png'),
                webp: out.toDataURL('image/webp', 0.88),
                cw, ch,
                dw: Math.round(dw), dh: Math.round(dh)
            };
        }, { dataUri, tw: job.w, th: job.h, align: job.align, pad: job.pad, clearHoles: !!job.clearHoles });

        fs.writeFileSync(path.join(OUT_DIR, `${job.name}.png`), Buffer.from(res.png.split(',')[1], 'base64'));
        bundle[job.name] = res.webp;
        processedKeys.push(job.name);
        console.log(`OK ${job.name}: ${job.w}x${job.h} (crop ${res.cw}x${res.ch} -> ${res.dw}x${res.dh}, ${(res.webp.length / 1024).toFixed(1)} KB)`);
    }

    const bundleJs = `/* Auto-generated Bluey mini-game storybook watercolor assets */\nwindow.BLUEY_MG_ASSETS = ${JSON.stringify(bundle)};\n`;
    fs.writeFileSync(BUNDLE_PATH, bundleJs, 'utf8');

    // Foglio di verifica su erba chiara di giorno e indaco serale
    const cardsDay = processedKeys.map(k => `
        <div style="background:#7EC05A;border-radius:12px;padding:10px;text-align:center;border:3px solid #4A7D34">
            <img src="${bundle[k]}" style="width:140px;height:140px;object-fit:contain;display:block;margin:0 auto" />
            <div style="font:700 12px sans-serif;color:#1D3614;margin-top:6px">${k}</div>
        </div>
    `).join('');
    const cardsNight = processedKeys.map(k => `
        <div style="background:#233060;border-radius:12px;padding:10px;text-align:center;border:3px solid #4D62A8">
            <img src="${bundle[k]}" style="width:140px;height:140px;object-fit:contain;display:block;margin:0 auto" />
            <div style="font:700 12px sans-serif;color:#E6EEFF;margin-top:6px">${k} (night)</div>
        </div>
    `).join('');

    await page.setViewportSize({ width: 1280, height: 900 });
    await page.setContent(`<!doctype html><html><body style="margin:0;padding:16px;background:#F7FAFC;font-family:sans-serif">
        <div style="font:700 16px sans-serif;color:#2B4E84;margin-bottom:8px">Verifica scontorno su prato (giorno) — ${processedKeys.length} asset</div>
        <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:10px">${cardsDay}</div>
        <div style="font:700 16px sans-serif;color:#2B4E84;margin:16px 0 8px">Verifica scontorno su indaco (notte)</div>
        <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:10px">${cardsNight}</div>
    </body></html>`);
    await page.evaluate(() => Promise.all(Array.from(document.images).map(i => i.decode().catch(() => {}))));
    await page.screenshot({ path: CONTACT_SHEET_PATH, fullPage: true });

    await browser.close();
    const kb = (fs.statSync(BUNDLE_PATH).size / 1024).toFixed(1);
    console.log(`\nTotale chiavi in bundle: ${Object.keys(bundle).length} (${BG_KEYS.length} sfondi preservati + ${processedKeys.length} processati, ${skippedKeys.length} saltati)`);
    console.log(`Dimensione minigame_assets_bundle.js: ${kb} KB`);
    console.log(`Contact sheet: ${CONTACT_SHEET_PATH}`);
})();
