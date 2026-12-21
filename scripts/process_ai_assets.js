/**
 * Processes AI-generated Bluey illustrations (chroma-key cutout + 2-pass magenta despill)
 * and watercolor environment textures into WebP data URIs (assets_bundle.js) + contact sheet.
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const RAW_DIR = path.join(ROOT, 'assets', 'ai_raw');
const OUT_DIR = path.join(ROOT, 'assets');
const BUNDLE_PATH = path.join(ROOT, 'assets_bundle.js');
const CONTACT_SHEET_PATH = process.argv[2]
    ? path.resolve(process.argv[2])
    : path.join(OUT_DIR, 'ai_assets_contact_sheet.png');

const XYLOPHONE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="224" height="224" viewBox="0 0 224 224">
  <defs>
    <filter id="paper" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" result="n" />
      <feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.055 0" in="n" result="sn" />
      <feComposite in="sn" in2="SourceGraphic" operator="atop" />
    </filter>
  </defs>
  <g filter="url(#paper)">
    <path d="M 28,62 L 194,82 L 194,152 L 28,172 Z" fill="#F2D29B" stroke="#8C5D2E" stroke-width="5.5" stroke-linejoin="round" />
    <path d="M 35,79 L 187,94" stroke="#B68049" stroke-width="7" stroke-linecap="round" />
    <path d="M 35,154 L 187,139" stroke="#B68049" stroke-width="7" stroke-linecap="round" />
    <rect x="40" y="60" width="24" height="106" rx="10" fill="#F2726F" stroke="#B84442" stroke-width="4" />
    <rect x="68" y="65" width="24" height="96" rx="10" fill="#F8A852" stroke="#BC6E22" stroke-width="4" />
    <rect x="96" y="71" width="24" height="84" rx="10" fill="#FFDF64" stroke="#BD961E" stroke-width="4" />
    <rect x="124" y="77" width="24" height="72" rx="10" fill="#7AD896" stroke="#3B9658" stroke-width="4" />
    <rect x="152" y="83" width="24" height="60" rx="10" fill="#73C2F9" stroke="#3476B2" stroke-width="4" />
    ${[0, 1, 2, 3, 4].map(i => {
        const x = 52 + i * 28;
        const y1 = 72 + i * 5.5;
        const y2 = 154 - i * 5.5;
        return `<circle cx="${x}" cy="${y1}" r="3.2" fill="#FFF7DA" stroke="#8C5D2E" stroke-width="1.5" />
                <circle cx="${x}" cy="${y2}" r="3.2" fill="#FFF7DA" stroke="#8C5D2E" stroke-width="1.5" />`;
    }).join('')}
    <g transform="translate(106, 46) rotate(-22)">
      <rect x="-42" y="-3.5" width="78" height="7" rx="3.5" fill="#E8BE82" stroke="#7A4F24" stroke-width="2.8" />
      <circle cx="-44" cy="0" r="9.5" fill="#5BC0F8" stroke="#2D5A88" stroke-width="3" />
    </g>
    <g transform="translate(132, 178) rotate(13)">
      <rect x="-40" y="-3.5" width="76" height="7" rx="3.5" fill="#E8BE82" stroke="#7A4F24" stroke-width="2.8" />
      <circle cx="38" cy="0" r="9.5" fill="#F2726F" stroke="#943434" stroke-width="3" />
    </g>
  </g>
</svg>`;

const PAVLOVA_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="224" height="224" viewBox="0 0 224 224">
  <defs>
    <filter id="paper" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" result="n" />
      <feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.05 0" in="n" result="sn" />
      <feComposite in="sn" in2="SourceGraphic" operator="atop" />
    </filter>
  </defs>
  <g filter="url(#paper)">
    <ellipse cx="112" cy="148" rx="88" ry="40" fill="#9BD1F2" stroke="#4276A8" stroke-width="5" />
    <ellipse cx="112" cy="143" rx="68" ry="27" fill="#CBEAFF" stroke="#6FA8D6" stroke-width="2.8" />
    <path d="M 52,138 C 42,118 52,92 72,84 C 84,70 140,70 152,84 C 172,92 182,118 172,138 C 162,158 142,160 112,160 C 82,160 62,158 52,138 Z"
          fill="#FFFBF2" stroke="#C89F74" stroke-width="4.5" stroke-linejoin="round" />
    <ellipse cx="80" cy="94" rx="22" ry="14" fill="#FFFFFF" />
    <ellipse cx="112" cy="88" rx="26" ry="16" fill="#FFFFFF" />
    <ellipse cx="144" cy="94" rx="22" ry="14" fill="#FFFFFF" />
    <g transform="translate(86, 92) rotate(-14)">
      <ellipse cx="0" cy="0" rx="19" ry="13" fill="#8CD457" stroke="#4D8A2B" stroke-width="2.8" />
      <ellipse cx="0" cy="0" rx="7" ry="4.5" fill="#EAF7B5" />
      <circle cx="-10" cy="-3" r="1.5" fill="#2A3E1A" /><circle cx="10" cy="3" r="1.5" fill="#2A3E1A" />
      <circle cx="-6" cy="6" r="1.5" fill="#2A3E1A" /><circle cx="6" cy="-6" r="1.5" fill="#2A3E1A" />
    </g>
    <path d="M 126,76 C 138,72 150,84 142,98 C 136,108 122,102 120,90 C 119,84 122,78 126,76 Z" fill="#F25C69" stroke="#992B38" stroke-width="3" />
    <path d="M 129,76 L 136,68 L 144,77 Z" fill="#6BBF59" stroke="#3F7A33" stroke-width="1.8" />
    <circle cx="108" cy="112" r="7.5" fill="#4669B8" stroke="#283F73" stroke-width="2.5" />
    <circle cx="136" cy="112" r="7.5" fill="#4669B8" stroke="#283F73" stroke-width="2.5" />
    <circle cx="78" cy="113" r="7" fill="#F25C69" stroke="#992B38" stroke-width="2.5" />
  </g>
</svg>`;

const KIWI_RUG_SVG = (() => {
    let scallops = '';
    const n = 28;
    for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const x = 210 + Math.cos(a) * 180;
        const y = 140 + Math.sin(a) * 110;
        scallops += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="17" fill="#FFF7E2" stroke="#D1BA91" stroke-width="3" />`;
    }
    let seeds = '';
    for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        seeds += `<circle cx="${(210 + Math.cos(a) * 23).toFixed(1)}" cy="${(140 + Math.sin(a) * 20).toFixed(1)}" r="2.2" fill="#3A291C" />`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="280" viewBox="0 0 420 280">
  ${scallops}
  <ellipse cx="210" cy="140" rx="180" ry="110" fill="#FFF7E2" />
  <ellipse cx="210" cy="140" rx="154" ry="89" fill="#8CC5C2" stroke="#68A3A0" stroke-width="3.5" />
  <ellipse cx="210" cy="140" rx="126" ry="69" fill="#FFF9EA" stroke="#E0CAA3" stroke-width="3" stroke-dasharray="8 6" />
  <ellipse cx="210" cy="140" rx="39" ry="34" fill="#87B848" stroke="#6D9436" stroke-width="3.5" />
  <ellipse cx="210" cy="140" rx="15" ry="13" fill="#E8F4AE" />
  ${seeds}
</svg>`;
})();

(async () => {
    fs.mkdirSync(OUT_DIR, { recursive: true });
    fs.mkdirSync(path.dirname(CONTACT_SHEET_PATH), { recursive: true });

    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: 1 });
    const bundle = {};

    const loadDataUrl = async (filePath) => {
        const ext = path.extname(filePath).toLowerCase();
        const mime = ext === '.png' ? 'image/png' : 'image/jpeg';
        const b64 = fs.readFileSync(filePath).toString('base64');
        return `data:${mime};base64,${b64}`;
    };

    const chromaJobs = [
        { name: 'bluey', file: 'bluey.jpg', size: 320, align: 'bottom', pad: 0.04 },
        { name: 'bingo', file: 'bingo.jpg', size: 320, align: 'bottom', pad: 0.04 },
        { name: 'bandit', file: 'bandit.jpg', size: 320, align: 'bottom', pad: 0.04 },
        { name: 'chilli', file: 'chilli.jpg', size: 320, align: 'bottom', pad: 0.04 },
        { name: 'bandit_scared', file: 'bandit_scared.jpg', size: 320, align: 'bottom', pad: 0.04 },
        { name: 'chilli_scared', file: 'chilli_scared.jpg', size: 320, align: 'bottom', pad: 0.04 },
        { name: 'star', file: 'star.jpg', size: 160, align: 'center', pad: 0.06 },
        { name: 'food_edamame', file: 'food_edamame.jpg', size: 256, align: 'center', pad: 0.06 },
        { name: 'food_pane_fata', file: 'food_pane_fata.jpg', size: 256, align: 'center', pad: 0.06 },
        { name: 'food_lamington', file: 'food_lamington.jpg', size: 256, align: 'center', pad: 0.06 },
        { name: 'food_torta_anatra', file: 'food_torta_anatra.jpg', size: 256, align: 'center', pad: 0.06 }
    ];

    for (const job of chromaJobs) {
        const dataUri = await loadDataUrl(path.join(RAW_DIR, job.file));
        const res = await page.evaluate(async ({ dataUri, size, align, pad }) => {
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

            // Sample corner background color
            const corners = [
                [2, 2], [w - 3, 2], [2, h - 3], [w - 3, h - 3]
            ];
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

            // 8-connected BFS flood fill from borders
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

            for (let p = 0; p < w * h; p++) {
                if (removed[p]) d[p * 4 + 3] = 0;
            }

            // 2-pass anti-halo edge feather & magenta despill on boundary pixels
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
                            // Find average RGB of nearby clean interior opaque pixels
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
                            const t = Math.min(0.92, (mag - 10) / 55);
                            let nr = r, ng = g, nb = b;
                            if (cnt > 0) {
                                nr = Math.round(r * (1 - t) + (sr / cnt) * t);
                                ng = Math.round(g * (1 - t) + (sg / cnt) * t);
                                nb = Math.round(b * (1 - t) + (sb / cnt) * t);
                            } else {
                                if (r > g && b > g) {
                                    if (b > r + 25) nr = Math.min(r, g + 8);
                                    else if (r > b + 25) nb = Math.min(b, g + 8);
                                    else { nr = g + 4; nb = g + 4; }
                                }
                            }
                            const newA = mag > 36 ? Math.max(0, Math.round(a * (1 - (mag - 30) / 68))) : a;
                            updates.push([idx, nr, ng, nb, newA]);
                        }
                    }
                }
                for (const [idx, nr, ng, nb, newA] of updates) {
                    d[idx] = nr; d[idx + 1] = ng; d[idx + 2] = nb; d[idx + 3] = newA;
                }
            }

            wctx.putImageData(imgData, 0, 0);

            // Auto-crop bounding box of non-transparent pixels (alpha > 20)
            let minX = w, minY = h, maxX = -1, maxY = -1;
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

            const out = document.createElement('canvas');
            out.width = size;
            out.height = size;
            const octx = out.getContext('2d');
            octx.imageSmoothingEnabled = true;
            octx.imageSmoothingQuality = 'high';

            if (maxX >= minX && maxY >= minY) {
                const bw = maxX - minX + 1;
                const bh = maxY - minY + 1;
                const usable = size * (1 - pad * 2);
                const scale = Math.min(usable / bw, usable / bh);
                const dw = bw * scale;
                const dh = bh * scale;
                const dx = (size - dw) / 2;
                const dy = align === 'bottom'
                    ? (size * 0.94 - dh)
                    : ((size - dh) / 2);
                octx.drawImage(work, minX, minY, bw, bh, dx, dy, dw, dh);
            }

            return {
                png: out.toDataURL('image/png'),
                webp: out.toDataURL('image/webp', 0.90)
            };
        }, { dataUri, size: job.size, align: job.align, pad: job.pad });

        fs.writeFileSync(path.join(OUT_DIR, `${job.name}.png`), Buffer.from(res.png.split(',')[1], 'base64'));
        bundle[job.name] = res.webp;
    }

    // Derive menu_bg (1280x800), seamless garden_floor (512x512), and foliage-textured hedge (240x240) from menu_bg.jpg
    const bgUri = await loadDataUrl(path.join(RAW_DIR, 'menu_bg.jpg'));
    const envRes = await page.evaluate(async (uri) => {
        const img = new Image();
        await new Promise((ok, err) => { img.onload = ok; img.onerror = err; img.src = uri; });
        const iw = img.naturalWidth, ih = img.naturalHeight;

        // 1. menu_bg 1280x800 cover crop
        const mc = document.createElement('canvas');
        mc.width = 1280; mc.height = 800;
        const mctx = mc.getContext('2d');
        mctx.imageSmoothingEnabled = true;
        mctx.imageSmoothingQuality = 'high';
        const mScale = Math.max(1280 / iw, 800 / ih);
        const mdw = iw * mScale, mdh = ih * mScale;
        mctx.drawImage(img, (1280 - mdw) / 2, (800 - mdh) / 2, mdw, mdh);

        // 2. garden_floor 512x512 seamless sunlit watercolor meadow (no mirror diamond!)
        const sx = Math.round(iw * 0.54);
        const sy = Math.round(ih * 0.83);
        const sw = Math.round(iw * 0.24);
        const sh = Math.round(ih * 0.14);
        const base = document.createElement('canvas');
        base.width = 512; base.height = 512;
        const bctx = base.getContext('2d');
        bctx.drawImage(img, sx, sy, sw, sh, 0, 0, 512, 512);

        // Seamless toroidal cross-fade: shifted underneath (continuous across outer borders),
        // center-feathered base on top (continuous across center) -> zero seams anywhere
        const gc = document.createElement('canvas');
        gc.width = 512; gc.height = 512;
        const gctx = gc.getContext('2d');
        gctx.drawImage(base, 0, 0, 256, 256, 256, 256, 256, 256);
        gctx.drawImage(base, 256, 0, 256, 256, 0, 256, 256, 256);
        gctx.drawImage(base, 0, 256, 256, 256, 256, 0, 256, 256);
        gctx.drawImage(base, 256, 256, 256, 256, 0, 0, 256, 256);

        const maskedBase = document.createElement('canvas');
        maskedBase.width = 512; maskedBase.height = 512;
        const mbctx = maskedBase.getContext('2d');
        mbctx.drawImage(base, 0, 0);
        const mask = document.createElement('canvas');
        mask.width = 512; mask.height = 512;
        const msk = mask.getContext('2d');
        const rg = msk.createRadialGradient(256, 256, 90, 256, 256, 252);
        rg.addColorStop(0, 'rgba(0,0,0,1)');
        rg.addColorStop(0.65, 'rgba(0,0,0,0.85)');
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        msk.fillStyle = rg;
        msk.fillRect(0, 0, 512, 512);
        mbctx.globalCompositeOperation = 'destination-in';
        mbctx.drawImage(mask, 0, 0);
        gctx.drawImage(maskedBase, 0, 0);
        // Subtle sunlit pastel unification wash
        gctx.fillStyle = 'rgba(176, 224, 128, 0.14)';
        gctx.fillRect(0, 0, 512, 512);

        // 3. hedge 240x240 scalloped painterly bush using pure left-tree gouache foliage (zero roof!)
        const hc = document.createElement('canvas');
        hc.width = 240; hc.height = 240;
        const hctx = hc.getContext('2d');

        // Pure sunlit green foliage from left edge tree in menu_bg.jpg (x=0.01..0.085, y=0.29..0.41)
        const fTex = document.createElement('canvas');
        fTex.width = 240; fTex.height = 240;
        const fctx = fTex.getContext('2d');
        fctx.drawImage(img, iw * 0.008, ih * 0.29, iw * 0.075, ih * 0.115, 0, 0, 240, 240);
        // Blend softly over warm gouache green base so leaf texture looks lush and vibrant
        fctx.fillStyle = 'rgba(128, 198, 92, 0.35)';
        fctx.fillRect(0, 0, 240, 240);

        // Wooden garden sleeper base along bottom edge
        hctx.fillStyle = '#B37D4C';
        hctx.strokeStyle = '#7C512A';
        hctx.lineWidth = 4;
        hctx.beginPath();
        hctx.roundRect(28, 180, 184, 24, 10);
        hctx.fill();
        hctx.stroke();

        // Scalloped painterly bush clip path
        hctx.save();
        hctx.beginPath();
        const puffs = [
            [70, 138, 46], [170, 138, 46], [120, 142, 50],
            [72, 92, 44], [168, 92, 44], [120, 74, 50], [120, 114, 46]
        ];
        puffs.forEach(([px, py, pr]) => {
            hctx.moveTo(px + pr, py);
            hctx.arc(px, py, pr, 0, Math.PI * 2);
        });
        hctx.clip();
        hctx.drawImage(fTex, 0, 0, 240, 240);

        // Gentle watercolor warmth top + olive underside shade
        const shade = hctx.createLinearGradient(0, 30, 0, 195);
        shade.addColorStop(0, 'rgba(255, 252, 210, 0.16)');
        shade.addColorStop(0.65, 'rgba(130, 185, 92, 0.06)');
        shade.addColorStop(1, 'rgba(56, 98, 42, 0.26)');
        hctx.fillStyle = shade;
        hctx.fillRect(0, 0, 240, 240);
        hctx.restore();

        // Soft sage outline contour around outer puffs
        hctx.strokeStyle = '#537E47';
        hctx.lineWidth = 4;
        [
            [120, 74, 50, Math.PI * 1.12, Math.PI * 1.88],
            [72, 92, 44, Math.PI * 0.9, Math.PI * 1.48],
            [168, 92, 44, Math.PI * 1.52, Math.PI * 0.1],
            [70, 138, 46, Math.PI * 0.45, Math.PI * 1.15],
            [170, 138, 46, Math.PI * 1.85, Math.PI * 0.55]
        ].forEach(([cx, cy, r, a1, a2]) => {
            hctx.beginPath();
            hctx.arc(cx, cy, r, a1, a2);
            hctx.stroke();
        });

        // Hand-painted pastel storybook daisies
        const drawDaisy = (dx, dy, sc, petalCol, centerCol) => {
            hctx.save();
            hctx.translate(dx, dy);
            hctx.scale(sc, sc);
            hctx.fillStyle = petalCol;
            hctx.strokeStyle = 'rgba(105, 95, 78, 0.45)';
            hctx.lineWidth = 1.5;
            for (let i = 0; i < 5; i++) {
                const a = (i / 5) * Math.PI * 2;
                hctx.beginPath();
                hctx.arc(Math.cos(a) * 6.5, Math.sin(a) * 6.5, 5, 0, Math.PI * 2);
                hctx.fill();
                hctx.stroke();
            }
            hctx.fillStyle = centerCol;
            hctx.beginPath();
            hctx.arc(0, 0, 3.6, 0, Math.PI * 2);
            hctx.fill();
            hctx.restore();
        };
        drawDaisy(72, 90, 1.0, '#FFFDF5', '#F7CB4D');
        drawDaisy(160, 114, 0.92, '#E5D3FA', '#FFF0A8');
        drawDaisy(114, 146, 0.88, '#FFF4C8', '#F29D52');

        return {
            menu_bg: { png: mc.toDataURL('image/png'), webp: mc.toDataURL('image/webp', 0.88) },
            garden_floor: { png: gc.toDataURL('image/png'), webp: gc.toDataURL('image/webp', 0.86) },
            hedge: { png: hc.toDataURL('image/png'), webp: hc.toDataURL('image/webp', 0.90) }
        };
    }, bgUri);

    ['menu_bg', 'garden_floor', 'hedge'].forEach(k => {
        fs.writeFileSync(path.join(OUT_DIR, `${k}.png`), Buffer.from(envRes[k].png.split(',')[1], 'base64'));
        bundle[k] = envRes[k].webp;
    });

    // Rasterize matte-gouache SVG props (xylophone, pavlova, kiwi_rug)
    const svgProps = [
        { name: 'xylophone', w: 224, h: 224, svg: XYLOPHONE_SVG },
        { name: 'pavlova', w: 224, h: 224, svg: PAVLOVA_SVG },
        { name: 'kiwi_rug', w: 420, h: 280, svg: KIWI_RUG_SVG }
    ];
    for (const sp of svgProps) {
        await page.setContent(`<!doctype html><html><body style="margin:0;background:transparent">${sp.svg}</body></html>`);
        const r = await page.evaluate(async ({ w, h, svg }) => {
            const img = new Image();
            const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
            await new Promise((ok, err) => { img.onload = ok; img.onerror = err; img.src = url; });
            const c = document.createElement('canvas');
            c.width = w; c.height = h;
            c.getContext('2d').drawImage(img, 0, 0, w, h);
            URL.revokeObjectURL(url);
            return { png: c.toDataURL('image/png'), webp: c.toDataURL('image/webp', 0.90) };
        }, sp);
        fs.writeFileSync(path.join(OUT_DIR, `${sp.name}.png`), Buffer.from(r.png.split(',')[1], 'base64'));
        bundle[sp.name] = r.webp;
    }

    const bundleJs = `/* Auto-generated Bluey storybook illustration bundle */\nwindow.BLUEY_ASSETS = ${JSON.stringify(bundle)};\n`;
    fs.writeFileSync(BUNDLE_PATH, bundleJs, 'utf8');

    // Render verification contact sheet over sunlit grass green & night indigo
    const cutoutKeys = ['bluey', 'bingo', 'bandit', 'chilli', 'bandit_scared', 'chilli_scared', 'star', 'hedge', 'xylophone', 'pavlova', 'kiwi_rug', 'food_edamame', 'food_pane_fata', 'food_lamington', 'food_torta_anatra'];
    const cardsDay = cutoutKeys.map(k => `
        <div style="background:#7EC05A;border-radius:12px;padding:8px;text-align:center;border:3px solid #4A7D34">
            <img src="${bundle[k]}" style="width:118px;height:118px;object-fit:contain;display:block;margin:0 auto" />
            <div style="font:700 12px sans-serif;color:#1D3614;margin-top:4px">${k}</div>
        </div>
    `).join('');
    const cardsNight = ['bluey', 'bandit_scared', 'chilli_scared', 'star', 'hedge'].map(k => `
        <div style="background:#233060;border-radius:12px;padding:8px;text-align:center;border:3px solid #4D62A8">
            <img src="${bundle[k]}" style="width:118px;height:118px;object-fit:contain;display:block;margin:0 auto" />
            <div style="font:700 12px sans-serif;color:#E6EEFF;margin-top:4px">${k} (night)</div>
        </div>
    `).join('');

    await page.setViewportSize({ width: 1280, height: 1000 });
    await page.setContent(`<!doctype html><html><body style="margin:0;padding:16px;background:#F7FAFC;font-family:sans-serif">
        <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:10px">${cardsDay}</div>
        <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:10px;margin-top:12px">${cardsNight}</div>
        <div style="display:flex;gap:14px;justify-content:center;margin-top:12px">
            <img src="${bundle.garden_floor}" style="width:200px;height:200px;object-fit:cover;border-radius:12px;border:3px solid #4A7D34" />
            <img src="${bundle.menu_bg}" style="width:320px;height:200px;object-fit:cover;border-radius:12px;border:3px solid #4276A8" />
        </div>
    </body></html>`);
    await page.evaluate(() => Promise.all(Array.from(document.images).map(i => i.decode().catch(() => {}))));
    await page.screenshot({ path: CONTACT_SHEET_PATH, fullPage: true });

    await browser.close();
    const kb = (fs.statSync(BUNDLE_PATH).size / 1024).toFixed(1);
    console.log(`Processed ${Object.keys(bundle).length} assets. assets_bundle.js: ${kb} KB`);
})();
