/**
 * BLUEY: MUSICAL CHASE — Illustrated Storybook Watercolor 2D Engine
 * Uses Ludo Studio-style AI character & garden illustrations bundled in assets_bundle.js:
 * - Synchronous preloaded WebP sprites (Bluey, Bingo, Bandit, Chilli, scared poses, star, menu backdrop, seamless grass & bush textures)
 * - Baked watercolor backyard terrain with organic stepping stones, cedar verandah, Kiwi playmat rug & Queenslander gate
 * - Bouncy cartoon animation (hop, squash & stretch, waddle, smooth facing flip) + costume overlays
 * - Firefly Night lantern cutout lighting (keeps characters vivid), fairy lights, clouds, sunbeams, particles & popups
 */
(function (global) {
    'use strict';

    const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
    const lerp = (a, b, t) => a + (b - a) * t;

    function roundRectPath(ctx, x, y, w, h, r) {
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(x, y, w, h, r);
        } else {
            const rad = Math.min(r, w / 2, h / 2);
            ctx.moveTo(x + rad, y);
            ctx.arcTo(x + w, y, x + w, y + h, rad);
            ctx.arcTo(x + w, y + h, x, y + h, rad);
            ctx.arcTo(x, y + h, x, y, rad);
            ctx.arcTo(x, y, x + w, y, rad);
            ctx.closePath();
        }
    }

    // --- 1. PALETTE COMPATIBLE WITH GAME & PARTICLES ---
    const Palette = {
        Bluey: { main: '#6CA6DF', dark: '#315C96', belly: '#BBE0FA', outline: '#2D5283' },
        Bingo: { main: '#F2A157', dark: '#C85B27', belly: '#FFE3BF', outline: '#8F421A' },
        Bandit: { main: '#6B9ED3', dark: '#243957', belly: '#AED4F5', outline: '#233A59' },
        Chilli: { main: '#EB904B', dark: '#B64B21', belly: '#FFE0BD', outline: '#8D3D19' },
        Dot: { gold: '#FFD84D', outline: '#9B6216' },
        Xylophone: ['#F2726F', '#F8A852', '#FFDF64', '#7AD896', '#73C2F9'],
        Pavlova: { meringue: '#FFFBF2', kiwi: '#8CD457', berry: '#F25C69', plate: '#9BD1F2' },
        World: {
            grassLight: '#A8DC78',
            grassAlt: '#96CE66',
            pathWarm: '#F2E5C4',
            stoneA: '#E5D3A8',
            stoneB: '#DFCBA0',
            stoneEdge: 'rgba(138, 118, 86, 0.25)',
            woodBase: '#DFAC78',
            woodPlank: '#CF9660',
            fenceCream: '#FFF9EC',
            fenceShadow: '#CBBFA4'
        }
    };

    // --- 2. SYNCHRONOUS PRELOADED ILLUSTRATION STORE ---
    const AssetStore = {
        images: {},
        initialized: false,

        init() {
            if (this.initialized) return;
            this.initialized = true;
            const raw = global.BLUEY_ASSETS || {};
            Object.keys(raw).forEach(key => {
                const img = new Image();
                img.src = raw[key];
                this.images[key] = img;
            });
        },

        get(key) {
            this.init();
            return this.images[key] || null;
        },

        ready(key) {
            const img = this.get(key);
            return !!(img && img.complete && img.naturalWidth > 0);
        }
    };
    AssetStore.init();

    // --- 3. CAMERA 2D ---
    const Camera2D = {
        x: 0,
        y: 0,
        zoom: 1,
        targetZoom: 1,
        shakeTime: 0,
        shakeIntensity: 0,
        shakeX: 0,
        shakeY: 0,
        worldW: 1900,
        worldH: 1300,

        init(worldW, worldH) {
            this.worldW = worldW;
            this.worldH = worldH;
            this.x = 0;
            this.y = 0;
            this.zoom = 1;
            this.targetZoom = 1;
            this.shakeTime = 0;
            this.shakeIntensity = 0;
            this.shakeX = 0;
            this.shakeY = 0;
        },

        shake(intensity = 6, duration = 0.25) {
            this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
            this.shakeTime = Math.max(this.shakeTime, duration);
        },

        pulseZoom(amount = 0.03) {
            this.zoom = 1 + amount;
        },

        update(dt, player, tileSize) {
            this.zoom = lerp(this.zoom, this.targetZoom, clamp(dt * 8, 0, 1));
            if (player) {
                const maxPan = tileSize * 0.16;
                const px = player.x * tileSize + tileSize / 2;
                const py = player.y * tileSize + tileSize / 2;
                const normX = clamp((px / this.worldW - 0.5) * 2, -1, 1);
                const normY = clamp((py / this.worldH - 0.5) * 2, -1, 1);
                this.x = lerp(this.x, normX * maxPan, clamp(dt * 5, 0, 1));
                this.y = lerp(this.y, normY * maxPan, clamp(dt * 5, 0, 1));
            }
            if (this.shakeTime > 0) {
                this.shakeTime -= dt;
                // Scossa dolce per un bambino piccolo: ondina lenta (circa 4 oscillazioni al secondo,
                // niente tremolio a ogni fotogramma) e al massimo 4 pixel.
                const amp = Math.min(this.shakeIntensity, 4) * clamp(this.shakeTime * 4, 0, 1);
                this.shakePhase = (this.shakePhase || 0) + dt * 25;
                this.shakeX = Math.sin(this.shakePhase) * amp;
                this.shakeY = Math.cos(this.shakePhase * 0.8) * amp * 0.6;
                if (this.shakeTime <= 0) {
                    this.shakeIntensity = 0;
                    this.shakeX = 0;
                    this.shakeY = 0;
                }
            } else {
                this.shakeX = 0;
                this.shakeY = 0;
            }
        }
    };

    // --- 4. WATERCOLOR BACKYARD TERRAIN BAKER ---
    const TerrainBaker = {
        canvas: null,
        needsRebake: false,

        drawGate(ctx, x, y, ts) {
            const px = x * ts;
            const py = y * ts;
            const s = ts / 100;
            ctx.save();
            ctx.fillStyle = '#E5D3A8';
            roundRectPath(ctx, px + 8 * s, py + 10 * s, ts - 16 * s, ts - 18 * s, 14 * s);
            ctx.fill();

            ctx.fillStyle = '#C9935B';
            ctx.strokeStyle = '#7D5128';
            ctx.lineWidth = 2.5 * s;
            roundRectPath(ctx, px + 6 * s, py + 18 * s, 13 * s, 68 * s, 4 * s);
            ctx.fill();
            ctx.stroke();
            roundRectPath(ctx, px + ts - 19 * s, py + 18 * s, 13 * s, 68 * s, 4 * s);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = Palette.World.fenceCream;
            ctx.strokeStyle = Palette.World.fenceShadow;
            ctx.lineWidth = 2 * s;
            roundRectPath(ctx, px + 17 * s, py + 32 * s, ts - 34 * s, 8 * s, 3 * s);
            ctx.fill();
            ctx.stroke();
            roundRectPath(ctx, px + 17 * s, py + 62 * s, ts - 34 * s, 8 * s, 3 * s);
            ctx.fill();
            ctx.stroke();

            for (let i = 0; i < 4; i++) {
                const sx = px + (23 + i * 15) * s;
                ctx.fillStyle = Palette.World.fenceCream;
                roundRectPath(ctx, sx, py + 24 * s, 9.5 * s, 54 * s, 4 * s);
                ctx.fill();
                ctx.stroke();
            }

            ctx.fillStyle = '#E8B84B';
            ctx.beginPath();
            ctx.arc(px + ts - 22 * s, py + 49 * s, 3.8 * s, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        },

        bake(map, ts) {
            const rows = map.length;
            const cols = map[0].length;
            const w = cols * ts;
            const h = rows * ts;
            if (!this.canvas) this.canvas = document.createElement('canvas');
            this.canvas.width = w;
            this.canvas.height = h;
            const ctx = this.canvas.getContext('2d');
            const s = ts / 100;

            const grassImg = AssetStore.get('garden_floor');
            const rugImg = AssetStore.get('kiwi_rug');
            this.needsRebake = !(AssetStore.ready('garden_floor') && AssetStore.ready('kiwi_rug'));

            // Base hand-painted Brisbane meadow texture
            if (AssetStore.ready('garden_floor')) {
                const pat = ctx.createPattern(grassImg, 'repeat');
                if (pat) {
                    ctx.fillStyle = pat;
                    ctx.fillRect(0, 0, w, h);
                } else {
                    ctx.fillStyle = Palette.World.grassLight;
                    ctx.fillRect(0, 0, w, h);
                }
            } else {
                const grad = ctx.createLinearGradient(0, 0, 0, h);
                grad.addColorStop(0, '#B5E084');
                grad.addColorStop(1, '#98CE66');
                ctx.fillStyle = grad;
                ctx.fillRect(0, 0, w, h);
            }

            // Walkable paths & stepping stones + cubby verandah + gate
            for (let y = 0; y < rows; y++) {
                for (let x = 0; x < cols; x++) {
                    const t = map[y][x];
                    const px = x * ts;
                    const py = y * ts;
                    const cx = px + ts / 2;
                    const cy = py + ts / 2;

                    if (t === 0 || t === 2 || t === 3) {
                        ctx.fillStyle = 'rgba(244, 232, 198, 0.86)';
                        roundRectPath(ctx, px + 3 * s, py + 3 * s, ts - 6 * s, ts - 6 * s, 20 * s);
                        ctx.fill();

                        const stones = [
                            { dx: -21, dy: -21, rx: 19, ry: 15, rot: 0.12, c: Palette.World.stoneA },
                            { dx: 20, dy: -19, rx: 18, ry: 15, rot: -0.15, c: Palette.World.stoneB },
                            { dx: -19, dy: 21, rx: 18, ry: 15, rot: -0.1, c: Palette.World.stoneB },
                            { dx: 20, dy: 20, rx: 19, ry: 15, rot: 0.18, c: Palette.World.stoneA }
                        ];
                        const seed = (x * 17 + y * 31) % 7;
                        stones.forEach((st, idx) => {
                            const jx = ((seed + idx) % 3 - 1) * 2 * s;
                            const jy = ((seed * 2 + idx) % 3 - 1) * 2 * s;
                            ctx.fillStyle = st.c;
                            ctx.strokeStyle = Palette.World.stoneEdge;
                            ctx.lineWidth = 1.6 * s;
                            ctx.beginPath();
                            ctx.ellipse(
                                cx + st.dx * s + jx,
                                cy + st.dy * s + jy,
                                st.rx * s,
                                st.ry * s,
                                st.rot + ((seed % 3) - 1) * 0.08,
                                0, Math.PI * 2
                            );
                            ctx.fill();
                            ctx.stroke();
                        });

                        if ((x * 7 + y * 13) % 5 === 0) {
                            ctx.strokeStyle = 'rgba(104, 158, 66, 0.48)';
                            ctx.lineWidth = 2 * s;
                            ctx.lineCap = 'round';
                            ctx.beginPath();
                            ctx.moveTo(cx - 2 * s, cy + 44 * s);
                            ctx.lineTo(cx - 5 * s, cy + 37 * s);
                            ctx.moveTo(cx + 2 * s, cy + 44 * s);
                            ctx.lineTo(cx + 5 * s, cy + 38 * s);
                            ctx.stroke();
                        }
                    } else if (t === 4) {
                        ctx.fillStyle = Palette.World.woodBase;
                        ctx.fillRect(px, py, ts, ts);
                        for (let p = 0; p < 4; p++) {
                            const sy = py + p * (ts / 4);
                            ctx.fillStyle = (p % 2 === 0) ? '#E2B17E' : '#D59D69';
                            ctx.fillRect(px, sy, ts, ts / 4 - 2 * s);
                            ctx.fillStyle = 'rgba(122, 74, 34, 0.24)';
                            ctx.fillRect(px, sy + ts / 4 - 2 * s, ts, 2 * s);
                        }
                    } else if (t === 5) {
                        this.drawGate(ctx, x, y, ts);
                    } else if (t === 1) {
                        // Grounded soft shadow beneath hedge bush
                        ctx.fillStyle = 'rgba(56, 88, 38, 0.22)';
                        ctx.beginPath();
                        ctx.ellipse(cx, cy + 38 * s, 46 * s, 16 * s, 0, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
            }

            // Kiwi Playmat Rug centered inside the verandah (x=8..10, y=5..6)
            if (AssetStore.ready('kiwi_rug')) {
                const rw = ts * 2.66;
                const rh = ts * 1.76;
                ctx.drawImage(rugImg, 9.5 * ts - rw / 2, 6.0 * ts - rh / 2, rw, rh);
            }

            // Delicate cream picket slats along row 0 rim
            const slatCount = Math.floor(w / (36 * s));
            for (let i = 0; i < slatCount; i++) {
                const sx = i * 36 * s + 10 * s;
                ctx.fillStyle = 'rgba(255, 250, 236, 0.65)';
                ctx.strokeStyle = 'rgba(194, 178, 146, 0.45)';
                ctx.lineWidth = 1.5 * s;
                roundRectPath(ctx, sx, 2 * s, 14 * s, 18 * s, 4 * s);
                ctx.fill();
                ctx.stroke();
            }
        }
    };

    // --- 5. CHARACTER SPRITE + COSTUME OVERLAY RENDERER ---
    // Calibrated normalized head anchors (xOffsetFrac from center, yFrac up from feet) for each AI illustration
    const CHAR_SPRITE_META = {
        bluey: { aspectScale: 1.0, headX: 0.045, headTopY: -0.79, eyeY: -0.57, eyeX: 0.075 },
        bingo: { aspectScale: 0.90, headX: 0.03, headTopY: -0.79, eyeY: -0.57, eyeX: 0.07 },
        bandit: { aspectScale: 1.15, headX: 0.045, headTopY: -0.79, eyeY: -0.56, eyeX: 0.085 },
        chilli: { aspectScale: 1.10, headX: 0.045, headTopY: -0.79, eyeY: -0.57, eyeX: 0.08 }
    };

    function drawCostumeOverlay(ctx, costume, charH, meta) {
        if (!costume || costume === 'none') return;
        const s = charH / 115;
        const hx = meta.headX * charH;
        const hy = meta.headTopY * charH;
        const ey = meta.eyeY * charH;
        const ex = meta.eyeX * charH;

        ctx.save();
        if (costume === 'party') {
            ctx.save();
            ctx.translate(hx + 2 * s, hy - 2 * s);
            ctx.rotate(0.14);
            ctx.fillStyle = '#FF6FAE';
            ctx.strokeStyle = '#AD2D68';
            ctx.lineWidth = 2.4 * s;
            ctx.beginPath();
            ctx.moveTo(-16 * s, 3 * s);
            ctx.lineTo(0, -28 * s);
            ctx.lineTo(16 * s, 3 * s);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#FFE066';
            ctx.beginPath();
            ctx.arc(-4 * s, -10 * s, 2.8 * s, 0, Math.PI * 2);
            ctx.arc(4 * s, -4 * s, 2.6 * s, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#7CE0FF';
            ctx.strokeStyle = '#2E7DA3';
            ctx.beginPath();
            ctx.arc(0, -30 * s, 5.5 * s, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        } else if (costume === 'crown') {
            ctx.save();
            ctx.translate(hx, hy - 1 * s);
            ctx.fillStyle = '#FFD94A';
            ctx.strokeStyle = '#B57B14';
            ctx.lineWidth = 2.4 * s;
            ctx.beginPath();
            ctx.moveTo(-18 * s, 3 * s);
            ctx.lineTo(-20 * s, -18 * s);
            ctx.lineTo(-7 * s, -6 * s);
            ctx.lineTo(0, -23 * s);
            ctx.lineTo(7 * s, -6 * s);
            ctx.lineTo(20 * s, -18 * s);
            ctx.lineTo(18 * s, 3 * s);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#FF5C8D';
            ctx.beginPath();
            ctx.arc(0, -6 * s, 3.6 * s, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#6BD4FF';
            ctx.beginPath();
            ctx.arc(-11 * s, -4 * s, 2.6 * s, 0, Math.PI * 2);
            ctx.arc(11 * s, -4 * s, 2.6 * s, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        } else if (costume === 'shades') {
            ctx.save();
            ctx.translate(ex, ey);
            ctx.fillStyle = '#1E2D3F';
            ctx.strokeStyle = '#FFE066';
            ctx.lineWidth = 2.2 * s;
            roundRectPath(ctx, -20 * s, -8 * s, 17 * s, 13 * s, 5 * s);
            ctx.fill();
            ctx.stroke();
            roundRectPath(ctx, 2 * s, -8 * s, 17 * s, 13 * s, 5 * s);
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(-3 * s, -2 * s);
            ctx.lineTo(2 * s, -2 * s);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(255,255,255,0.65)';
            ctx.lineWidth = 1.8 * s;
            ctx.beginPath();
            ctx.moveTo(-16 * s, -4 * s);
            ctx.lineTo(-10 * s, 1.5 * s);
            ctx.moveTo(6 * s, -4 * s);
            ctx.lineTo(12 * s, 1.5 * s);
            ctx.stroke();
            ctx.restore();
        } else if (costume === 'flowers') {
            const cols = ['#FF9BBF', '#FFE26A', '#C9A8F5', '#8BE0D2'];
            cols.forEach((col, i) => {
                const fx = hx + (-16 + i * 11) * s;
                const fy = hy + Math.abs(i - 1.5) * 2.5 * s;
                ctx.fillStyle = col;
                for (let p = 0; p < 5; p++) {
                    const a = (p / 5) * Math.PI * 2;
                    ctx.beginPath();
                    ctx.arc(fx + Math.cos(a) * 3.8 * s, fy + Math.sin(a) * 3.8 * s, 3 * s, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.fillStyle = '#FFF59D';
                ctx.beginPath();
                ctx.arc(fx, fy, 2.3 * s, 0, Math.PI * 2);
                ctx.fill();
            });
        } else if (costume === 'bow') {
            ctx.save();
            ctx.translate(hx - 14 * s, hy - 3 * s);
            ctx.rotate(-0.24);
            ctx.fillStyle = '#FF74A4';
            ctx.strokeStyle = '#B83264';
            ctx.lineWidth = 2.2 * s;
            ctx.beginPath();
            ctx.ellipse(-8.5 * s, 0, 8.5 * s, 6.2 * s, -0.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.ellipse(8.5 * s, 0, 8.5 * s, 6.2 * s, 0.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#FFA8C7';
            ctx.beginPath();
            ctx.arc(0, 0, 4.4 * s, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }
        ctx.restore();
    }

    // --- RIG DA CARTONE: lo sprite e' tagliato in fette e le gambe in due meta' ---
    // Il corpo ondeggia con "ritardo" (la testa segue il corpo), le due gambe si alzano e oscillano a turno:
    // il personaggio cammina davvero invece di scivolare. pose: { t (s), move 0..1, lean 0..1, beat 0..1 }
    const RIG = { N: 14, legTop: 0.72, feet: 0.94 };
    function rigOffsets(pose, hf) {
        const move = pose.move || 0, t = pose.t || 0, beat = pose.beat || 0;
        const phase = t * 9.5;
        const lagged = Math.sin(phase - hf * 1.15) * 0.022 * move + Math.sin(t * 3.1 - hf * 0.9) * 0.007 * (1 - move);
        const groove = Math.sin(t * 7.2 - hf * 1.3) * 0.03 * beat;
        return (lagged + groove + (pose.lean || 0) * 0.05 * move) * Math.pow(hf, 1.4);
    }
    function drawRigged(ctx, img, left, top, dw, dh, pose) {
        const iw = img.naturalWidth, ih = img.naturalHeight;
        const move = pose.move || 0, t = pose.t || 0;
        const phase = t * 9.5;
        const N = RIG.N, legTop = RIG.legTop;
        const bodyEnd = legTop;
        // corpo: fette orizzontali con sfasamento crescente verso la testa
        const nBody = Math.max(4, Math.round(N * bodyEnd));
        for (let i = 0; i < nBody; i++) {
            const f0 = (i / nBody) * bodyEnd, f1 = ((i + 1) / nBody) * bodyEnd;
            const hf = Math.max(0, Math.min(1, (RIG.feet - (f0 + f1) / 2) / RIG.feet));
            const ox = rigOffsets(pose, hf) * dw;
            ctx.drawImage(img, 0, f0 * ih, iw, (f1 - f0) * ih + 1, left + ox, top + f0 * dh, dw, (f1 - f0) * dh + 1);
        }
        // gambe: due meta' che si alzano e oscillano a turno
        const nLeg = 5, legH = 1 - legTop;
        for (let side = 0; side < 2; side++) {
            const sx0 = side * 0.5 - (side ? 0.012 : 0), sx1 = side * 0.5 + 0.5 + (side ? 0 : 0.012);
            for (let i = 0; i < nLeg; i++) {
                const f0 = legTop + (i / nLeg) * legH, f1 = legTop + ((i + 1) / nLeg) * legH;
                const w = Math.pow(Math.max(0, ((f0 + f1) / 2 - legTop) / legH), 0.8);
                const ph = phase + side * Math.PI;
                const lift = Math.max(0, Math.sin(ph)) * 0.06 * dh * move * w;
                const swing = Math.cos(ph) * 0.045 * dw * move * w;
                const hip = rigOffsets(pose, Math.max(0, (RIG.feet - f0) / RIG.feet)) * dw;
                ctx.drawImage(img, sx0 * iw, f0 * ih, (sx1 - sx0) * iw, (f1 - f0) * ih + 1,
                    left + sx0 * dw + swing + hip, top + f0 * dh - lift, (sx1 - sx0) * dw, (f1 - f0) * dh + 1);
            }
        }
        // spostamento della testa (per far seguire accessori e costumi)
        return { x: rigOffsets(pose, 0.95) * dw, y: 0 };
    }

    const CharacterRenderer = {
        // Used by BOTH gameplay canvas AND menu preview portraits (#preview-bluey, #preview-bingo, etc.)
        drawHeeler(ctx, type, time, opts = {}) {
            const keyLower = (type || 'Bluey').toLowerCase();
            const meta = CHAR_SPRITE_META[keyLower] || CHAR_SPRITE_META.bluey;
            const isAdult = (keyLower === 'bandit' || keyLower === 'chilli');
            const isFrightened = opts.mode === 'frightened';
            const isEaten = opts.mode === 'eaten';
            const isMoving = !!opts.isMoving;
            const facing = typeof opts.facing === 'number' ? Math.max(-1, Math.min(1, opts.facing)) : 1; // puo' essere un valore intermedio durante il giro
            const mv = typeof opts.moveAmt === 'number' ? opts.moveAmt : (isMoving ? 1 : 0); // 0 fermo ... 1 in cammino, con passaggio morbido
            const baseScale = opts.baseScale || 1;

            const spriteKey = (isFrightened && isAdult) ? `${keyLower}_scared` : keyLower;
            const img = AssetStore.get(spriteKey) || AssetStore.get(keyLower);

            const charH = 126 * meta.aspectScale * baseScale;
            // Passo da cartone: rimbalzo con atterraggio "schiacciato" e slancio in aria; fermo -> respiro lento
            const phase = time * 9.5;
            const bounce = Math.abs(Math.sin(phase));
            const hop = isFrightened
                ? Math.abs(Math.sin(time * 14)) * 5 * baseScale
                : (Math.pow(bounce, 0.75) * 7 * mv + Math.sin(time * 3) * 1.5 * (1 - mv)) * baseScale;
            const waddle = isFrightened
                ? Math.sin(time * 26) * 0.06
                : Math.sin(phase) * 0.05 * mv;
            const land = Math.max(0, 0.3 - bounce) / 0.3;
            const sq = isFrightened
                ? Math.sin(time * 19) * 0.045
                : (land * 0.06 - bounce * 0.025) * mv + Math.sin(time * 3) * 0.015 * (1 - mv);

            ctx.save();
            // Grounded elliptical shadow (positioned at character feet y = +38 * baseScale)
            const footY = 38 * baseScale;
            ctx.fillStyle = 'rgba(42, 62, 34, 0.22)';
            ctx.beginPath();
            ctx.ellipse(0, footY, (32 - hop * 0.5) * baseScale * meta.aspectScale, (8.5 - hop * 0.15) * baseScale, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.translate(0, footY - hop);
            ctx.scale(facing * (1 + sq * 0.65), 1 - sq);
            ctx.rotate(waddle);

            if (isEaten) ctx.globalAlpha = 0.45;
            else if (opts.flashing && Math.floor(time * 10) % 2 === 0) ctx.filter = 'brightness(1.38) contrast(0.9)';

            let headOff = { x: 0, y: 0 };
            if (img && img.complete && img.naturalWidth > 0) {
                // Processed 320x320 sprites have feet at y = 0.94 * H
                const drawW = charH;
                const drawH = charH;
                const pose = { t: time, move: mv, lean: 0.6 };
                headOff = drawRigged(ctx, img, -drawW / 2, -drawH * 0.94, drawW, drawH, pose);
            } else {
                const pal = Palette[type] || Palette.Bluey;
                ctx.fillStyle = pal.main;
                roundRectPath(ctx, -26 * baseScale, -86 * baseScale, 52 * baseScale, 86 * baseScale, 18 * baseScale);
                ctx.fill();
            }

            ctx.filter = 'none';
            ctx.translate(headOff.x, headOff.y);
            drawCostumeOverlay(ctx, opts.costume, charH, meta);
            ctx.restore();
        }
    };

    // --- 6. ITEM RENDERER ---
    const ItemRenderer = {
        drawStar(ctx, x, y, time, ts, phase) {
            const s = ts / 100;
            const img = AssetStore.get('star');
            const bob = Math.sin(time * 4 + phase) * 3 * s;
            const sc = (0.44 + Math.sin(time * 3 + phase) * 0.03) * s;

            ctx.save();
            ctx.fillStyle = 'rgba(72, 92, 42, 0.16)';
            ctx.beginPath();
            ctx.ellipse(x, y + 18 * s, 14 * s, 5 * s, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.translate(x, y + bob);
            ctx.rotate(Math.sin(time * 2.2 + phase) * 0.08);
            if (img && img.complete && img.naturalWidth > 0) {
                const sz = 100 * sc;
                ctx.drawImage(img, -sz / 2, -sz / 2, sz, sz);
            } else {
                ctx.fillStyle = Palette.Dot.gold;
                ctx.beginPath();
                ctx.arc(0, 0, 14 * s, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        },

        drawXylophone(ctx, x, y, time, ts) {
            const s = ts / 100;
            const img = AssetStore.get('xylophone');
            const pulse = 1 + Math.sin(time * 4.5) * 0.14;
            const bob = Math.sin(time * 4.5) * 4 * s;

            ctx.save();
            // Golden ambient floor glow
            const g = ctx.createRadialGradient(x, y, 4 * s, x, y, 48 * s * pulse);
            g.addColorStop(0, 'rgba(255, 242, 132, 0.72)');
            g.addColorStop(0.55, 'rgba(255, 218, 95, 0.25)');
            g.addColorStop(1, 'rgba(255, 218, 95, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(x, y, 48 * s * pulse, 0, Math.PI * 2);
            ctx.fill();

            ctx.translate(x, y + bob);
            ctx.rotate(Math.sin(time * 4) * 0.13);
            if (img && img.complete && img.naturalWidth > 0) {
                const sz = 78 * s;
                ctx.drawImage(img, -sz / 2, -sz / 2, sz, sz);
            }
            ctx.restore();
        },

        // Cibo bonus: illustrazione dipinta se c'e' (food.art), altrimenti un piatto con l'icona.
        // I cibi rari hanno un alone dorato che pulsa, cosi' si capisce che valgono di piu'.
        drawFood(ctx, x, y, time, ts, food) {
            const s = ts / 100;
            const f = food || { art: 'pavlova', rarity: 'non comune', icon: '🍰' };
            const img = AssetStore.get(f.art);
            const bob = Math.sin(time * 5) * 4.5 * s;

            ctx.save();
            ctx.fillStyle = 'rgba(54, 72, 36, 0.20)';
            ctx.beginPath();
            ctx.ellipse(x, y + 26 * s, 32 * s, 11 * s, 0, 0, Math.PI * 2);
            ctx.fill();

            if (f.rarity === 'raro' || f.rarity === 'non comune') {
                const k = f.rarity === 'raro' ? 1 : 0.55;
                const pulse = 0.5 + 0.5 * Math.sin(time * 5);
                const g = ctx.createRadialGradient(x, y + bob, 6 * s, x, y + bob, 62 * s);
                g.addColorStop(0, `rgba(255, 224, 102, ${(0.55 * k + 0.2 * pulse * k).toFixed(3)})`);
                g.addColorStop(1, 'rgba(255, 224, 102, 0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(x, y + bob, 62 * s, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.translate(x, y + bob);
            const sz = 92 * s * (1 + Math.sin(time * 6) * 0.04);
            if (img && img.complete && img.naturalWidth > 0) {
                ctx.drawImage(img, -sz / 2, -sz / 2, sz, sz * img.naturalHeight / img.naturalWidth);
            } else {
                // segnaposto finche' non c'e' l'illustrazione: piatto crema con l'icona del cibo
                ctx.fillStyle = '#FFF6E0';
                ctx.strokeStyle = '#C9A66B';
                ctx.lineWidth = 3 * s;
                ctx.beginPath();
                ctx.arc(0, 0, sz * 0.42, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.font = `${Math.round(sz * 0.5)}px sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(f.icon || '🍰', 0, 3 * s);
            }
            ctx.restore();
        },
        drawPavlova(ctx, x, y, time, ts) { this.drawFood(ctx, x, y, time, ts, null); }
    };

    // --- 7. PARTICLES, POPUPS & LIGHTING FX ---
    const ParticleFX = {
        list: [],
        ambient: [],
        popups: [],
        emotes: [],
        ambientReady: false,

        init() {
            this.list = [];
            this.ambient = [];
            this.popups = [];
            this.emotes = [];
            this.ambientReady = false;
        },

        spawnDust(x, y) {
            for (let i = 0; i < 2; i++) {
                this.list.push({
                    kind: 'dust',
                    x: x + (Math.random() - 0.5) * 14,
                    y: y + (Math.random() - 0.5) * 6,
                    vx: (Math.random() - 0.5) * 20,
                    vy: -12 - Math.random() * 12,
                    r: 5 + Math.random() * 4,
                    col: '#F5EBD6',
                    life: 0.40,
                    maxLife: 0.40
                });
            }
        },

        spawnBurst(x, y, colors, kind = 'burst') {
            const cols = (colors && colors.length) ? colors : ['#FFD54F', '#FFFFFF'];
            const count = kind === 'sparkle' ? 12 : 8;
            for (let i = 0; i < count; i++) {
                const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
                const spd = 55 + Math.random() * 70;
                this.list.push({
                    kind,
                    x, y,
                    vx: Math.cos(a) * spd,
                    vy: Math.sin(a) * spd - 16,
                    gravity: 130,
                    r: 4.5 + Math.random() * 3.5,
                    col: cols[i % cols.length],
                    life: 0.48,
                    maxLife: 0.48
                });
            }
        },

        spawnConfetti(x, y, count = 40, spread = 1) {
            const cols = ['#6CA6DF', '#F2A157', '#FFE066', '#FF7EB6', '#7EE09B', '#B892FF'];
            for (let i = 0; i < count; i++) {
                const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.1 * spread;
                const spd = (140 + Math.random() * 190) * spread;
                this.list.push({
                    kind: 'confetti',
                    x: x + (Math.random() - 0.5) * 30 * spread,
                    y: y + (Math.random() - 0.5) * 16,
                    vx: Math.cos(a) * spd,
                    vy: Math.sin(a) * spd,
                    gravity: 220,
                    rot: Math.random() * 6.28,
                    spin: (Math.random() - 0.5) * 9,
                    w: 10 + Math.random() * 6,
                    h: 6 + Math.random() * 4,
                    col: cols[i % cols.length],
                    life: 1.5 + Math.random() * 0.5,
                    maxLife: 2.0
                });
            }
        },

        spawnPopup(x, y, text, color = '#1565C0') {
            this.popups.push({ x, y: y - 14, text, color, vy: -52, life: 0.9, maxLife: 0.9 });
        },

        spawnEmote(x, y, text) {
            this.emotes.push({ x, y: y - 44, text, vy: -20, life: 1.4, maxLife: 1.4 });
        },

        setupAmbient(w, h, world) {
            if (this.ambientReady) return;
            this.ambientReady = true;
            const fireflies = world && world.fireflies ? world.fireflies : 0;
            for (let i = 0; i < fireflies; i++) {
                this.ambient.push({
                    kind: 'firefly',
                    x: Math.random() * w,
                    y: Math.random() * h,
                    phase: Math.random() * 6.28,
                    r: 8 + Math.random() * 7,
                    vx: (Math.random() - 0.5) * 24,
                    vy: (Math.random() - 0.5) * 18
                });
            }
            const amb = world && world.ambient ? world.ambient : null;
            if (amb && amb.count > 0) {
                for (let i = 0; i < amb.count; i++) {
                    this.ambient.push({
                        kind: 'petal',
                        x: Math.random() * w,
                        y: Math.random() * h,
                        phase: Math.random() * 6.28,
                        sz: (5 + Math.random() * 3.5) * (amb.size || 1),
                        col: amb.colors[i % amb.colors.length],
                        vx: 12 + Math.random() * 14,
                        vy: 14 + Math.random() * 16
                    });
                }
            }
        },

        update(dt, w, h, world) {
            this.setupAmbient(w, h, world);
            for (let i = 0; i < this.ambient.length; i++) {
                const a = this.ambient[i];
                a.phase += dt * 3;
                a.x += a.vx * dt + Math.sin(a.phase) * 7 * dt;
                a.y += a.vy * dt + Math.cos(a.phase * 0.8) * 5 * dt;
                if (a.x > w + 20) a.x = -20;
                if (a.x < -20) a.x = w + 20;
                if (a.y > h + 20) a.y = -20;
                if (a.y < -20) a.y = h + 20;
            }
            for (let i = this.list.length - 1; i >= 0; i--) {
                const p = this.list[i];
                p.life -= dt;
                if (p.life <= 0) { this.list.splice(i, 1); continue; }
                if (p.gravity) p.vy += p.gravity * dt;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                if (p.spin) p.rot += p.spin * dt;
            }
            for (let i = this.popups.length - 1; i >= 0; i--) {
                const p = this.popups[i];
                p.life -= dt;
                if (p.life <= 0) { this.popups.splice(i, 1); continue; }
                p.y += p.vy * dt;
            }
            for (let i = this.emotes.length - 1; i >= 0; i--) {
                const e = this.emotes[i];
                e.life -= dt;
                if (e.life <= 0) { this.emotes.splice(i, 1); continue; }
                e.y += e.vy * dt;
            }
        },

        drawForeground(ctx, w, ts) {
            const s = ts / 100;
            for (let i = 0; i < this.ambient.length; i++) {
                const a = this.ambient[i];
                ctx.save();
                if (a.kind === 'firefly') {
                    const al = 0.45 + 0.5 * Math.sin(a.phase * 1.6);
                    const g = ctx.createRadialGradient(a.x, a.y, 1, a.x, a.y, a.r * 2.2);
                    g.addColorStop(0, `rgba(255, 240, 130, ${al})`);
                    g.addColorStop(1, 'rgba(255, 240, 130, 0)');
                    ctx.fillStyle = g;
                    ctx.beginPath();
                    ctx.arc(a.x, a.y, a.r * 2.2, 0, Math.PI * 2);
                    ctx.fill();
                } else {
                    ctx.translate(a.x, a.y);
                    ctx.rotate(a.phase * 0.5);
                    ctx.globalAlpha = 0.65;
                    ctx.fillStyle = a.col;
                    ctx.beginPath();
                    ctx.ellipse(0, 0, a.sz * 1.3, a.sz * 0.8, 0, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.restore();
            }

            for (let i = 0; i < this.list.length; i++) {
                const p = this.list[i];
                const t = clamp(p.life / p.maxLife, 0, 1);
                ctx.save();
                ctx.globalAlpha = t;
                ctx.fillStyle = p.col;
                if (p.kind === 'confetti') {
                    ctx.translate(p.x, p.y);
                    ctx.rotate(p.rot);
                    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
                } else {
                    const r = p.kind === 'dust' ? p.r * (1 + (1 - t) * 1.1) : p.r;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.restore();
            }

            ctx.save();
            ctx.font = `700 ${Math.round(30 * s)}px Fredoka, Nunito, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            for (let i = 0; i < this.popups.length; i++) {
                const p = this.popups[i];
                ctx.globalAlpha = clamp(p.life / (p.maxLife * 0.45), 0, 1);
                ctx.lineWidth = 6 * s;
                ctx.lineJoin = 'round';
                ctx.strokeStyle = '#FFFFFF';
                ctx.strokeText(p.text, p.x, p.y);
                ctx.fillStyle = p.color;
                ctx.fillText(p.text, p.x, p.y);
            }
            ctx.restore();

            ctx.save();
            ctx.font = `700 ${Math.round(22 * s)}px Fredoka, Nunito, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            for (let i = 0; i < this.emotes.length; i++) {
                const e = this.emotes[i];
                const t = e.life / e.maxLife;
                ctx.globalAlpha = t < 0.25 ? t / 0.25 : 1;
                const tw = Math.max(96 * s, ctx.measureText(e.text).width + 30 * s);
                const bh = 38 * s;
                const ex = clamp(e.x, tw / 2 + 12, w - tw / 2 - 12);
                const ey = Math.max(bh + 12, e.y);
                ctx.fillStyle = '#FFFDF6';
                ctx.strokeStyle = '#3D6BA3';
                ctx.lineWidth = 3 * s;
                roundRectPath(ctx, ex - tw / 2, ey - bh / 2, tw, bh, bh / 2);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#2B4E84';
                ctx.fillText(e.text, ex, ey + 1 * s);
            }
            ctx.restore();
        }
    };

    const LightingFX = {
        nightCanvas: null,

        drawWarpArrows(ctx, ts, cols, tunnelRow, time) {
            const s = ts / 100;
            const pulse = 0.68 + Math.sin(time * 5) * 0.26;
            const py = tunnelRow * ts + ts / 2;
            ctx.save();
            ctx.globalAlpha = pulse;
            ctx.font = `800 ${Math.round(32 * s)}px Fredoka, Nunito, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.lineWidth = 4 * s;
            ctx.strokeStyle = '#FFFDF5';
            ctx.fillStyle = '#E67E22';
            ctx.strokeText('◄', ts * 0.36, py);
            ctx.fillText('◄', ts * 0.36, py);
            ctx.strokeText('►', (cols - 0.36) * ts, py);
            ctx.fillText('►', (cols - 0.36) * ts, py);
            ctx.restore();
        },

        drawFairyLights(ctx, ts, time) {
            const s = ts / 100;
            const leftX = 7.4 * ts;
            const rightX = 11.6 * ts;
            const bulbCols = ['#FFE082', '#FF80AB', '#80DEEA', '#A5D6A7'];
            [4.95 * ts, 7.05 * ts].forEach((wireY, rowIdx) => {
                ctx.save();
                ctx.strokeStyle = 'rgba(70, 50, 35, 0.55)';
                ctx.lineWidth = 2.2 * s;
                ctx.beginPath();
                ctx.moveTo(leftX, wireY);
                ctx.quadraticCurveTo(9.5 * ts, wireY + 14 * s, rightX, wireY);
                ctx.stroke();

                for (let i = 1; i < 7; i++) {
                    const t = i / 7;
                    const bx = lerp(leftX, rightX, t);
                    const by = wireY + Math.sin(t * Math.PI) * 7 * s;
                    const glow = 0.65 + 0.35 * Math.sin(time * 4 + i * 1.1 + rowIdx);
                    const col = bulbCols[(i + rowIdx) % bulbCols.length];
                    ctx.globalAlpha = glow * 0.55;
                    const g = ctx.createRadialGradient(bx, by, 1, bx, by, 18 * s);
                    g.addColorStop(0, col);
                    g.addColorStop(1, 'rgba(255,255,255,0)');
                    ctx.fillStyle = g;
                    ctx.beginPath();
                    ctx.arc(bx, by, 18 * s, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.globalAlpha = 0.95;
                    ctx.fillStyle = col;
                    ctx.beginPath();
                    ctx.arc(bx, by, 4.2 * s, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.restore();
            });
        },

        drawWorldLighting(ctx, w, h, world, cam, state, ts) {
            if (!world) return;
            if (world.night) {
                // Soft indigo twilight mask with smooth lantern cutout centered on player (keeps characters bright!)
                if (!this.nightCanvas) this.nightCanvas = document.createElement('canvas');
                this.nightCanvas.width = w;
                this.nightCanvas.height = h;
                const nctx = this.nightCanvas.getContext('2d');
                nctx.clearRect(0, 0, w, h);
                nctx.fillStyle = 'rgba(26, 36, 110, 0.50)';
                nctx.fillRect(0, 0, w, h);

                const px = state.player.x * ts + ts / 2;
                const py = state.player.y * ts + ts / 2;
                const sx = w / 2 + (px - w / 2 - cam.x) * cam.zoom;
                const sy = h / 2 + (py - h / 2 - cam.y) * cam.zoom;

                nctx.globalCompositeOperation = 'destination-out';
                const cut = nctx.createRadialGradient(sx, sy, ts * 0.6, sx, sy, ts * 3.4);
                cut.addColorStop(0, 'rgba(0,0,0,0.92)');
                cut.addColorStop(0.55, 'rgba(0,0,0,0.45)');
                cut.addColorStop(1, 'rgba(0,0,0,0)');
                nctx.fillStyle = cut;
                nctx.beginPath();
                nctx.arc(sx, sy, ts * 3.4, 0, Math.PI * 2);
                nctx.fill();
                nctx.globalCompositeOperation = 'source-over';

                ctx.save();
                ctx.drawImage(this.nightCanvas, 0, 0);
                ctx.restore();
            } else if (world.tint) {
                ctx.save();
                ctx.fillStyle = world.tint;
                ctx.fillRect(0, 0, w, h);
                ctx.restore();
            }
        },

        drawSunbeams(ctx, w, h, time) {
            const s = w / 1900;
            ctx.save();
            const pulse = 0.065 + Math.sin(time * 1.1) * 0.015;
            for (let i = 0; i < 3; i++) {
                const off = (i * 440 + Math.sin(time * 0.4 + i) * 32) * s;
                const g = ctx.createLinearGradient(off, 0, off + 520 * s, h);
                g.addColorStop(0, `rgba(255, 250, 210, ${pulse})`);
                g.addColorStop(1, 'rgba(255, 250, 210, 0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.moveTo(off - 100 * s, 0);
                ctx.lineTo(off + 200 * s, 0);
                ctx.lineTo(off + 720 * s, h);
                ctx.lineTo(off + 320 * s, h);
                ctx.closePath();
                ctx.fill();
            }
            ctx.restore();
        },

        drawPostFX(ctx, w, h, isPowerMode, powerRatio) {
            const s = w / 1900;
            const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.75);
            vig.addColorStop(0, 'rgba(0,0,0,0)');
            vig.addColorStop(1, 'rgba(42, 54, 24, 0.14)');
            ctx.fillStyle = vig;
            ctx.fillRect(0, 0, w, h);

            if (isPowerMode && powerRatio > 0) {
                const fAlpha = clamp(powerRatio * 1.5, 0, 1);
                ctx.save();
                ctx.globalAlpha = fAlpha;
                const iceVig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.72);
                iceVig.addColorStop(0, 'rgba(195, 236, 255, 0)');
                iceVig.addColorStop(1, 'rgba(104, 198, 245, 0.38)');
                ctx.fillStyle = iceVig;
                ctx.fillRect(0, 0, w, h);

                [[0, 0, 1, 1], [w, 0, -1, 1], [0, h, 1, -1], [w, h, -1, -1]].forEach(([cx, cy, sx, sy]) => {
                    ctx.save();
                    ctx.translate(cx, cy);
                    ctx.scale(sx * s, sy * s);
                    ctx.fillStyle = 'rgba(232, 247, 255, 0.55)';
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.moveTo(0, 0);
                    ctx.lineTo(130, 0);
                    ctx.lineTo(82, 38);
                    ctx.lineTo(100, 82);
                    ctx.lineTo(38, 72);
                    ctx.lineTo(0, 130);
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();
                    ctx.restore();
                });
                ctx.restore();
            }
        }
    };

    // --- 8. PUBLIC STORYBOOK WATERCOLOR GFX ENGINE ---
    const GfxEngine = {
        Palette,
        camera: Camera2D,
        particles: ParticleFX,
        characters: CharacterRenderer,

        map: null,
        tileSize: 100,
        world: null,
        worldW: 1900,
        worldH: 1300,

        init(canvas, map, tileSize, world) {
            AssetStore.init();
            this.map = map;
            this.tileSize = tileSize || 100;
            this.world = world;
            const rows = map.length;
            const cols = map[0].length;
            this.worldW = cols * this.tileSize;
            this.worldH = rows * this.tileSize;

            this.camera.init(this.worldW, this.worldH);
            this.particles.init();
            TerrainBaker.bake(map, this.tileSize);
        },

        update(dt, state) {
            if (!state) return;
            this.camera.update(dt, state.player, this.tileSize);
            this.particles.update(dt, this.worldW, this.worldH, this.world);
        },

        renderFrame(ctx, state) {
            if (!ctx || !state) return;
            if (TerrainBaker.needsRebake && AssetStore.ready('garden_floor') && AssetStore.ready('kiwi_rug')) {
                TerrainBaker.bake(state.map, this.tileSize);
            }

            // Si disegna sempre nelle misure del mondo (w x h); la scheda può avere meno pixel (tablet lenti).
            const w = this.worldW;
            const h = this.worldH;
            const res = ctx.canvas.width / w;
            ctx.setTransform(res, 0, 0, res, 0, 0);
            const ts = this.tileSize;
            const s = ts / 100;
            const cols = state.map[0].length;
            const rows = state.map.length;

            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.clearRect(0, 0, w, h);

            ctx.save();
            ctx.translate(w / 2 - this.camera.x + this.camera.shakeX, h / 2 - this.camera.y + this.camera.shakeY);
            ctx.scale(this.camera.zoom, this.camera.zoom);
            ctx.translate(-w / 2, -h / 2);

            // Stage 1: Baked watercolor backyard lawn, stepping stones, verandah + Kiwi rug, gate
            if (TerrainBaker.canvas) {
                ctx.drawImage(TerrainBaker.canvas, 0, 0, w, h);
            }

            LightingFX.drawWarpArrows(ctx, ts, cols, 6, state.time);

            // Warm lantern pool on grass beneath player during Firefly Night
            if (this.world && this.world.night) {
                const lx = state.player.x * ts + ts / 2;
                const ly = state.player.y * ts + ts / 2;
                const lg = ctx.createRadialGradient(lx, ly, ts * 0.2, lx, ly, ts * 2.6);
                lg.addColorStop(0, 'rgba(255, 238, 165, 0.36)');
                lg.addColorStop(1, 'rgba(255, 238, 165, 0)');
                ctx.fillStyle = lg;
                ctx.beginPath();
                ctx.arc(lx, ly, ts * 2.6, 0, Math.PI * 2);
                ctx.fill();
            }

            // Stage 2: Y-sorted illustrated hedges, collectibles, and articulated characters
            const queue = [];
            const hedgeImg = AssetStore.get('hedge');
            for (let y = 0; y < rows; y++) {
                for (let x = 0; x < cols; x++) {
                    if (state.map[y][x] === 1) {
                        queue.push({
                            sortY: y * ts + ts * 0.72,
                            draw: () => {
                                const px = x * ts + ts / 2;
                                const py = y * ts + ts * 0.46;
                                const flip = ((x + y * 3) % 2 === 0) ? 1 : -1;
                                const sv = 1.24 + (((x * 11 + y * 19) % 5) - 2) * 0.015;
                                ctx.save();
                                ctx.translate(px, py);
                                ctx.scale(flip, 1);
                                if (hedgeImg && hedgeImg.complete && hedgeImg.naturalWidth > 0) {
                                    ctx.drawImage(hedgeImg, (-ts * sv) / 2, (-ts * sv) / 2, ts * sv, ts * sv);
                                }
                                ctx.restore();
                            }
                        });
                    }
                }
            }

            for (let i = 0; i < state.items.length; i++) {
                const it = state.items[i];
                const ix = it.x * ts + ts / 2;
                const iy = it.y * ts + ts / 2;
                queue.push({
                    sortY: it.y * ts + ts * 0.56,
                    draw: () => {
                        if (it.type === 'dot') {
                            ItemRenderer.drawStar(ctx, ix, iy, state.time, ts, it.x * 0.8 + it.y * 0.5);
                        } else if (it.type === 'xylophone') {
                            ItemRenderer.drawXylophone(ctx, ix, iy, state.time, ts);
                        }
                    }
                });
            }

            if (state.bonus && state.bonus.active) {
                const bx = state.bonus.x * ts + ts / 2;
                const by = state.bonus.y * ts + ts / 2;
                queue.push({
                    sortY: state.bonus.y * ts + ts * 0.62,
                    draw: () => ItemRenderer.drawFood(ctx, bx, by, state.time, ts, state.bonus.food)
                });
            }

            const charScale = 0.86 * s;
            queue.push({
                sortY: state.player.y * ts + ts * 0.86,
                draw: () => {
                    ctx.save();
                    ctx.translate(state.player.x * ts + ts / 2, state.player.y * ts + ts * 0.44);
                    if (state.invuln > 0 && Math.floor(state.time * 10) % 2 === 0) ctx.globalAlpha = 0.45;
                    this.characters.drawHeeler(ctx, state.playerChar, state.time, {
                        costume: state.costume,
                        mode: 'normal',
                        facing: state.player.faceR !== undefined ? state.player.faceR : state.player.facing,
                        moveAmt: state.player.mvR,
                        isMoving: !!state.player.isMoving,
                        baseScale: charScale
                    });
                    ctx.restore();
                }
            });

            state.enemies.forEach(en => {
                queue.push({
                    sortY: en.y * ts + ts * 0.86,
                    draw: () => {
                        ctx.save();
                        ctx.translate(en.x * ts + ts / 2, en.y * ts + ts * 0.44);
                        if (en.safe > 0) ctx.globalAlpha = 0.6; // appena rientrato: semitrasparente, nessun lampeggio
                        this.characters.drawHeeler(ctx, en.type, state.time, {
                            mode: en.mode || 'normal',
                            flashing: state.powerTimer > 0 && state.powerTimer <= 2.0,
                            facing: en.faceR !== undefined ? en.faceR : en.facing,
                            moveAmt: en.mvR,
                            isMoving: en.state !== 'inHouse',
                            baseScale: charScale
                        });
                        ctx.restore();
                    }
                });
            });

            queue.sort((a, b) => a.sortY - b.sortY);
            for (let i = 0; i < queue.length; i++) queue[i].draw();

            if (this.world && this.world.night) {
                LightingFX.drawFairyLights(ctx, ts, state.time);
            }

            this.particles.drawForeground(ctx, w, ts);
            ctx.restore();

            LightingFX.drawWorldLighting(ctx, w, h, this.world, this.camera, state, ts);
            if (!this.world || !this.world.night) LightingFX.drawSunbeams(ctx, w, h, state.time);
            LightingFX.drawPostFX(ctx, w, h, state.powerTimer > 0, clamp(state.powerTimer / (state.powerDuration || 7.0), 0, 1));
        },

        // --- 9. APPROVED BRISBANE BACKYARD MENU PAINTING ---
        renderMenuBackground(ctx, w, h, time) {
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';

            const bg = AssetStore.get('menu_bg');
            if (AssetStore.ready('menu_bg')) {
                const zoom = 1.015 + Math.sin(time * 0.4) * 0.012;
                const scale = Math.max(w / bg.naturalWidth, h / bg.naturalHeight) * zoom;
                const dw = bg.naturalWidth * scale;
                const dh = bg.naturalHeight * scale;
                ctx.drawImage(bg, (w - dw) / 2, (h - dh) / 2, dw, dh);
            } else {
                const sky = ctx.createLinearGradient(0, 0, 0, h);
                sky.addColorStop(0, '#6FC3F2');
                sky.addColorStop(1, '#E6F7FF');
                ctx.fillStyle = sky;
                ctx.fillRect(0, 0, w, h);
            }

            // Soft rotating morning sun shimmer top-left
            ctx.save();
            ctx.translate(w * 0.27, h * 0.16);
            ctx.rotate(time * 0.10);
            ctx.fillStyle = 'rgba(255, 250, 200, 0.10)';
            for (let i = 0; i < 8; i++) {
                ctx.rotate((Math.PI * 2) / 8);
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(-16, -150);
                ctx.lineTo(16, -150);
                ctx.closePath();
                ctx.fill();
            }
            ctx.restore();

            // Gentle drifting lavender jacaranda petals from left tree
            ctx.save();
            for (let i = 0; i < 12; i++) {
                const px = ((w * 0.14 + time * (16 + i * 2) + i * 85) % (w + 40)) - 20;
                const py = ((h * 0.42 + time * (9 + (i % 3) * 4) + i * 48) % (h + 30)) - 15;
                ctx.save();
                ctx.translate(px, py);
                ctx.rotate(time * 1.4 + i);
                ctx.fillStyle = i % 2 === 0 ? 'rgba(200, 152, 236, 0.82)' : 'rgba(222, 186, 248, 0.72)';
                ctx.beginPath();
                ctx.ellipse(0, 0, 5.2, 3.0, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
            ctx.restore();
        }
    };

    GfxEngine.drawRigged = drawRigged;
    global.GfxEngine = GfxEngine;
})(typeof window !== 'undefined' ? window : globalThis);
