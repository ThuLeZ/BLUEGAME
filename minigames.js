/**
 * BLUEY: MINI-GIOCHI DEGLI EPISODI
 * 4 mini-giochi autonomi ispirati alle puntate più famose di Bluey:
 *  - Modalità Ballo (dance)
 *  - Unicorse (unicorse)
 *  - Floss Dance / Le Nonne (floss)
 *  - La Notte dei Bidoni (bins)
 *
 * Completamente slegato dallo stato Pac-Chase di Game.
 * Usa le illustrazioni già presenti in window.BLUEY_ASSETS e disegno pittorico Canvas 2D.
 */
(function (global) {
    'use strict';

    const W = 1026;
    const H = 702;

    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const lerp = (a, b, t) => a + (b - a) * t;
    const rand = (a, b) => a + Math.random() * (b - a);
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];

    function rr(ctx, x, y, w, h, r) {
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

    // Metadata normalizzata delle illustrazioni (allineata con engine.js)
    const SPRITE_META = {
        bluey: { headX: 0.045, headTopY: -0.79, eyeY: -0.57, eyeX: 0.075 },
        bingo: { headX: 0.03, headTopY: -0.79, eyeY: -0.57, eyeX: 0.07 },
        bandit: { headX: 0.045, headTopY: -0.79, eyeY: -0.56, eyeX: 0.085 },
        chilli: { headX: 0.045, headTopY: -0.79, eyeY: -0.57, eyeX: 0.08 }
    };

    // Archivio privato delle immagini pre-caricate da window.BLUEY_ASSETS e window.BLUEY_MG_ASSETS
    const Assets = {
        map: {},
        readyInit: false,
        init() {
            if (this.readyInit) return;
            this.readyInit = true;
            const merge = Object.assign({}, global.BLUEY_ASSETS || {}, global.BLUEY_MG_ASSETS || {});
            Object.keys(merge).forEach(k => {
                const img = new Image();
                img.src = merge[k];
                this.map[k] = img;
            });
        },
        get(k) {
            this.init();
            const img = this.map[k];
            return (img && img.complete && img.naturalWidth > 0) ? img : null;
        }
    };
    Assets.init();

    function drawBgCover(ctx, key, fallbackTop, fallbackBottom) {
        const img = Assets.get(key);
        if (img) {
            const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
            const dw = img.naturalWidth * s;
            const dh = img.naturalHeight * s;
            ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
            return true;
        }
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, fallbackTop || '#8ED0F5');
        g.addColorStop(1, fallbackBottom || '#F9EED2');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        return false;
    }

    // Sintetizzatore audio leggero (rispetta AudioSys.isOn)
    const Sfx = {
        ctx: null,
        ensureCtx() {
            if (global.AudioSys && global.AudioSys.isOn === false) return null;
            if (global.AudioSys && global.AudioSys.out && global.AudioSys.out()) {
                const c = global.AudioSys.ctx;
                if (c.state === 'suspended') { try { c.resume(); } catch (_) { /* ignore */ } }
                return c;
            }
            if (!this.ctx) {
                const AC = global.AudioContext || global.webkitAudioContext;
                if (AC) this.ctx = new AC();
            }
            if (this.ctx && this.ctx.state === 'suspended') {
                try { this.ctx.resume(); } catch (_) { /* ignore */ }
            }
            return this.ctx;
        },
        tone(freq, dur, type = 'triangle', vol = 0.09, endFreq = null) {
            if (global.AudioSys && global.AudioSys.isOn === false) return;
            const ctx = this.ensureCtx();
            if (!ctx) return;
            try {
                const now = ctx.currentTime;
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = type;
                osc.frequency.setValueAtTime(freq, now);
                if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
                g.gain.setValueAtTime(0.001, now);
                g.gain.linearRampToValueAtTime(vol, now + 0.018);
                g.gain.exponentialRampToValueAtTime(0.001, now + dur);
                osc.connect(g);
                g.connect(global.AudioSys && global.AudioSys.out && global.AudioSys.ctx === ctx ? global.AudioSys.out() : ctx.destination);
                osc.start(now);
                osc.stop(now + dur + 0.02);
            } catch (_) { /* audio non disponibile */ }
        },
        pop() { this.tone(520, 0.11, 'sine', 0.11, 880); },
        boing() { this.tone(240, 0.19, 'triangle', 0.12, 540); },
        giggle() {
            this.tone(420, 0.08, 'sine', 0.08, 300);
            setTimeout(() => this.tone(480, 0.08, 'sine', 0.08, 320), 75);
        },
        star() {
            [523.3, 659.3, 784].forEach((f, i) => setTimeout(() => this.tone(f, 0.14, 'triangle', 0.08), i * 55));
        },
        honk() {
            this.tone(190, 0.18, 'sawtooth', 0.07, 175);
            setTimeout(() => this.tone(195, 0.24, 'sawtooth', 0.07, 180), 210);
        },
        win() {
            [523.3, 659.3, 784, 1046.5].forEach((f, i) => setTimeout(() => this.tone(f, 0.22, 'triangle', 0.1), i * 90));
        }
    };

    // Catalogo ufficiale dei 4 mini-giochi (ordine tra un mondo e l'altro)
    const LIST = [
        {
            id: 'dance',
            title: 'Modalità Ballo',
            shortTitle: 'Ballo',
            episode: 'Episodio: Modalità Ballo',
            icon: '💃',
            duration: 20,
            afterLevel: 3,
            accent: '#62B867',
            subtitle: 'Balla con il verde e fai la statua col rosso!'
        },
        {
            id: 'unicorse',
            title: 'Unicorse',
            shortTitle: 'Unicorse',
            episode: 'Episodio: Unicorse',
            icon: '🦄',
            duration: 20,
            afterLevel: 6,
            accent: '#B978E0',
            subtitle: 'Acchiappa Unicorse sul divano quando spunta!'
        },
        {
            id: 'floss',
            title: 'Floss Dance',
            shortTitle: 'Floss',
            episode: 'Episodio: Le Nonne',
            icon: '👵',
            duration: 20,
            afterLevel: 9,
            accent: '#EE7892',
            subtitle: 'Balla il Floss con Nonna Janet e Nonna Rita!'
        },
        {
            id: 'bins',
            title: 'Notte dei Bidoni',
            shortTitle: 'Bidoni',
            episode: 'Episodio: I Bidoni',
            icon: '🗑️',
            duration: 22,
            afterLevel: 12,
            accent: '#F5A13B',
            subtitle: 'Aiuta Papà a buttare ogni cosa nel bidone giusto!'
        }
    ];

    const META_BY_ID = {};
    LIST.forEach(item => { META_BY_ID[item.id] = item; });

    // --- HELPER GRAFICI STILE LIBRO ILLUSTRATO ---
    function drawShadow(ctx, x, y, rx, ry, alpha = 0.2) {
        ctx.save();
        ctx.fillStyle = `rgba(36, 57, 87, ${alpha})`;
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function drawCharacter(ctx, key, x, y, height, opts = {}) {
        const img = Assets.get(key);
        const hop = opts.hop || 0;
        const rot = opts.rot || 0;
        const flip = opts.flip ? -1 : 1;
        const sx = (opts.sx || 1) * flip;
        const sy = opts.sy || 1;
        const shadowScale = opts.shadowScale !== undefined ? opts.shadowScale : 1;

        if (opts.shadow !== false) {
            const shrink = clamp(1 - hop / 120, 0.55, 1.05);
            drawShadow(ctx, x, y + 4, height * 0.28 * shadowScale * shrink, height * 0.065 * shrink, 0.22);
        }

        ctx.save();
        ctx.translate(x, y - hop);
        ctx.rotate(rot);
        ctx.scale(sx, sy);
        if (img) {
            const aspect = img.naturalWidth / img.naturalHeight;
            const dw = height * aspect;
            const rig = opts.rig || { t: performance.now() / 1000 + (x % 7) * 0.4, move: 0 }; // anche da fermi: respiro e ondeggio
            if (rig && global.GfxEngine && GfxEngine.drawRigged) {
                // sprite "articolato": gambe che camminano e corpo che segue il ritmo (cinematica da cartone)
                GfxEngine.drawRigged(ctx, img, -dw / 2, -height, dw, height, rig);
            } else {
                ctx.drawImage(img, -dw / 2, -height, dw, height);
            }
        } else {
            // Fallback morbido solo se immagine non ancora caricata
            const colors = {
                bluey: '#6CA6DF', bingo: '#F2A157', bandit: '#5B8DC4', chilli: '#E58A47'
            };
            ctx.fillStyle = colors[key] || '#6CA6DF';
            rr(ctx, -height * 0.26, -height * 0.85, height * 0.52, height * 0.82, height * 0.16);
            ctx.fill();
        }
        if (opts.overlay) opts.overlay(ctx, height, SPRITE_META[key] || SPRITE_META.bluey);
        ctx.restore();
    }

    function drawBunting(ctx, x1, y1, x2, y2, count, time) {
        const cols = ['#F2726F', '#FFDF64', '#7AD896', '#73C2F9', '#FF9ECF'];
        const sag = 34 + Math.sin(time * 1.4) * 3;
        ctx.save();
        ctx.strokeStyle = 'rgba(130, 102, 72, 0.65)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag * 2, x2, y2);
        ctx.stroke();

        for (let i = 1; i < count; i++) {
            const t = i / count;
            const bx = lerp(x1, x2, t);
            const cy = Math.max(y1, y2) + sag * 2;
            const by = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * cy + t * t * y2;
            const sway = Math.sin(time * 2.5 + i * 0.8) * 0.08;
            ctx.save();
            ctx.translate(bx, by);
            ctx.rotate(sway);
            ctx.fillStyle = cols[i % cols.length];
            ctx.strokeStyle = 'rgba(43, 78, 132, 0.25)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-14, 0);
            ctx.lineTo(14, 0);
            ctx.lineTo(0, 26);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }
        ctx.restore();
    }

    function drawSpeechBubble(ctx, x, y, text, bg = '#FFFDF5', border = '#2B4E84', textCol = '#2B4E84') {
        ctx.save();
        ctx.font = '700 21px "Fredoka", "Nunito", sans-serif';
        const tw = ctx.measureText(text).width;
        const bw = tw + 30;
        const bh = 42;
        ctx.fillStyle = 'rgba(36, 57, 87, 0.16)';
        rr(ctx, x - bw / 2 + 2, y - bh + 4, bw, bh, 20);
        ctx.fill();
        ctx.fillStyle = bg;
        ctx.strokeStyle = border;
        ctx.lineWidth = 3.5;
        rr(ctx, x - bw / 2, y - bh, bw, bh, 20);
        ctx.fill();
        ctx.stroke();
        // Codino fumetto
        ctx.beginPath();
        ctx.moveTo(x - 10, y - 2);
        ctx.lineTo(x + 2, y + 12);
        ctx.lineTo(x + 12, y - 2);
        ctx.closePath();
        ctx.fillStyle = bg;
        ctx.fill();
        ctx.strokeStyle = border;
        ctx.beginPath();
        ctx.moveTo(x - 10, y - 1);
        ctx.lineTo(x + 2, y + 12);
        ctx.lineTo(x + 12, y - 1);
        ctx.stroke();

        ctx.fillStyle = textCol;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, x, y - bh / 2 + 1);
        ctx.restore();
    }

    function drawSoftCloud(ctx, x, y, scale, alpha = 0.88) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale, scale);
        ctx.fillStyle = `rgba(255, 253, 245, ${alpha})`;
        ctx.beginPath();
        ctx.arc(0, 0, 28, 0, Math.PI * 2);
        ctx.arc(28, -10, 34, 0, Math.PI * 2);
        ctx.arc(62, -2, 26, 0, Math.PI * 2);
        ctx.arc(30, 12, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // --- PARTICELLARIO E POPUP ---
    function createEffects() {
        return {
            popups: [],
            particles: [],
            spawnPopup(x, y, text, color = '#2B4E84', size = 28) {
                this.popups.push({ x, y, text, color, size, life: 1.0, maxLife: 1.0, vy: -58 });
            },
            spawnBurst(x, y, count = 14, colors = ['#FFD84D', '#FF6FAE', '#73C2F9', '#7AD896', '#F5A13B']) {
                for (let i = 0; i < count; i++) {
                    const ang = (Math.PI * 2 * i) / count + rand(-0.35, 0.35);
                    const spd = rand(80, 260);
                    this.particles.push({
                        x, y,
                        vx: Math.cos(ang) * spd,
                        vy: Math.sin(ang) * spd - 90,
                        size: rand(5, 11),
                        rot: rand(0, 6.28),
                        vr: rand(-6, 6),
                        color: colors[i % colors.length],
                        life: rand(0.55, 1.1),
                        maxLife: 1.1,
                        shape: i % 3 === 0 ? 'note' : (i % 2 === 0 ? 'rect' : 'circle')
                    });
                }
            },
            spawnConfettiRain(count = 55) {
                const cols = ['#FFD84D', '#FF6FAE', '#73C2F9', '#7AD896', '#F5A13B', '#B978E0'];
                for (let i = 0; i < count; i++) {
                    this.particles.push({
                        x: rand(60, W - 60),
                        y: rand(-40, 120),
                        vx: rand(-55, 55),
                        vy: rand(60, 190),
                        size: rand(7, 13),
                        rot: rand(0, 6.28),
                        vr: rand(-5, 5),
                        color: cols[i % cols.length],
                        life: rand(1.4, 2.5),
                        maxLife: 2.5,
                        shape: 'rect'
                    });
                }
            },
            update(dt) {
                this.popups.forEach(p => { p.y += p.vy * dt; p.vy *= 0.94; p.life -= dt; });
                this.popups = this.popups.filter(p => p.life > 0);
                this.particles.forEach(p => {
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    p.vy += 320 * dt;
                    p.rot += p.vr * dt;
                    p.life -= dt;
                });
                this.particles = this.particles.filter(p => p.life > 0);
            },
            draw(ctx) {
                this.particles.forEach(p => {
                    const a = clamp(p.life / p.maxLife, 0, 1);
                    ctx.save();
                    ctx.globalAlpha = a;
                    ctx.translate(p.x, p.y);
                    ctx.rotate(p.rot);
                    ctx.fillStyle = p.color;
                    if (p.shape === 'rect') {
                        ctx.fillRect(-p.size / 2, -p.size * 0.35, p.size, p.size * 0.7);
                    } else if (p.shape === 'note') {
                        ctx.font = `700 ${Math.round(p.size * 2.1)}px sans-serif`;
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        ctx.fillText('♪', 0, 0);
                    } else {
                        ctx.beginPath();
                        ctx.arc(0, 0, p.size * 0.52, 0, Math.PI * 2);
                        ctx.fill();
                    }
                    ctx.restore();
                });

                this.popups.forEach(p => {
                    const a = clamp(p.life / 0.45, 0, 1);
                    const popScale = p.life > 0.82 ? lerp(1.35, 1, (1 - p.life) / 0.18) : 1;
                    ctx.save();
                    ctx.globalAlpha = a;
                    ctx.translate(p.x, p.y);
                    ctx.scale(popScale, popScale);
                    ctx.font = `700 ${p.size}px "Fredoka", "Chewy", sans-serif`;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.lineWidth = 7;
                    ctx.strokeStyle = '#FFFDF5';
                    ctx.strokeText(p.text, 0, 0);
                    ctx.fillStyle = p.color;
                    ctx.fillText(p.text, 0, 0);
                    ctx.restore();
                });
            }
        };
    }

    // --- ACCESSORI NONNE (per Floss Dance) ---
    function drawGrannyOverlay(ctx, h, meta, colors) {
        const s = h / 170;
        const hx = meta.headX * h;
        const hy = meta.headTopY * h;
        const ey = meta.eyeY * h;

        ctx.save();
        // Cuffietta/fazzoletto floreale appoggiato dietro alle orecchie (lascia libero il viso!)
        ctx.fillStyle = colors.scarf;
        ctx.strokeStyle = colors.stroke;
        ctx.lineWidth = 2.6 * s;
        // Nodo soffice sulla sommità/fascia leggera
        ctx.beginPath();
        ctx.moveTo(hx - 40 * s, hy + 8 * s);
        ctx.quadraticCurveTo(hx, hy - 22 * s, hx + 40 * s, hy + 8 * s);
        ctx.quadraticCurveTo(hx + 24 * s, hy - 2 * s, hx, hy - 4 * s);
        ctx.quadraticCurveTo(hx - 24 * s, hy - 2 * s, hx - 40 * s, hy + 8 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Fiori delicati sul bordino superiore
        [[-18, -2], [0, -7], [18, -2]].forEach(([fx, fy]) => {
            ctx.fillStyle = colors.flower;
            ctx.beginPath();
            ctx.arc(hx + fx * s, hy + fy * s, 4.4 * s, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#FFF3B0';
            ctx.beginPath();
            ctx.arc(hx + fx * s, hy + fy * s, 1.8 * s, 0, Math.PI * 2);
            ctx.fill();
        });

        // Occhialini rotondi centrati sugli occhi (lenti trasparenti)
        const gx1 = hx - 12 * s;
        const gx2 = hx + 16 * s;
        ctx.strokeStyle = colors.glasses;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = 3 * s;
        ctx.beginPath(); ctx.arc(gx1, ey + 1 * s, 9 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(gx2, ey + 1 * s, 9 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(gx1 + 9 * s, ey + 1 * s); ctx.lineTo(gx2 - 9 * s, ey + 1 * s); ctx.stroke();
        ctx.restore();
    }

    // --- PUPAZZO UNICORSE (illustrazione fedele al cartone con fallback vettoriale) ---
    function drawUnicorse(ctx, x, y, scale, t, cheeky = true, flip = false) {
        const img = Assets.get('mg_unicorse_puppet');
        ctx.save();
        ctx.translate(x, y);
        const bob = Math.sin(t * 9) * 3.5;
        const tilt = Math.sin(t * 5.2) * 0.055;
        ctx.translate(0, bob);
        ctx.rotate(tilt);
        ctx.scale((flip ? -1 : 1) * scale, scale);
        if (img) {
            const dh = 188;
            const dw = dh * (img.naturalWidth / img.naturalHeight);
            ctx.drawImage(img, -dw / 2, -dh + 36, dw, dh);
            ctx.restore();
            return;
        }
        // Fallback vettoriale se immagine non caricata
        // Collo/guanto del pupazzo
        ctx.fillStyle = '#F6F4FA';
        ctx.strokeStyle = '#6D5C88';
        ctx.lineWidth = 4;
        rr(ctx, -28, -28, 56, 76, 22);
        ctx.fill();
        ctx.stroke();

        // Criniera arcobaleno folta
        const maneCols = ['#F06EAA', '#B978E0', '#6AC2F2', '#FF9EC2', '#9C7CE8'];
        maneCols.forEach((col, i) => {
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.ellipse(-28 - (i % 2) * 8, -78 + i * 16 + Math.sin(t * 10 + i) * 2, 18, 12, -0.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(72, 46, 102, 0.3)';
            ctx.lineWidth = 2;
            ctx.stroke();
        });

        // Corno d'oro scintillante
        ctx.fillStyle = '#FFD84D';
        ctx.strokeStyle = '#B87B16';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(-6, -98);
        ctx.lineTo(14, -148);
        ctx.lineTo(16, -94);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#FFF5B8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, -110); ctx.lineTo(14, -116);
        ctx.moveTo(4, -124); ctx.lineTo(14, -128);
        ctx.stroke();

        // Orecchie
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#6D5C88';
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(-24, -88); ctx.lineTo(-36, -120); ctx.lineTo(-8, -96); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#F7A8C4';
        ctx.beginPath(); ctx.moveTo(-22, -93); ctx.lineTo(-30, -112); ctx.lineTo(-13, -97); ctx.closePath(); ctx.fill();

        // Testa e muso buffo
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#6D5C88';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(2, -74, 34, 30, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FDE1EC';
        ctx.beginPath();
        ctx.ellipse(28, -63, 24, 17, 0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Bocca furbetta aperta
        if (cheeky) {
            ctx.fillStyle = '#8F3154';
            ctx.beginPath();
            ctx.ellipse(28, -56, 13, 7 + Math.sin(t * 14) * 2.5, 0.1, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#FFFDF5';
            ctx.fillRect(20, -61, 14, 4);
        }

        // Narici
        ctx.fillStyle = '#8E5270';
        ctx.beginPath();
        ctx.arc(38, -67, 2.8, 0, Math.PI * 2);
        ctx.arc(28, -69, 2.6, 0, Math.PI * 2);
        ctx.fill();

        // Occhi googly sbarazzini
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#2B4E84';
        ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.arc(-4, -84, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(14, -86, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#1E2D3F';
        ctx.beginPath(); ctx.arc(-2 + Math.sin(t * 6) * 2.5, -83, 4.4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(17 + Math.cos(t * 5) * 2.5, -85, 3.8, 0, Math.PI * 2); ctx.fill();

        // Sopracciglia espressive
        ctx.strokeStyle = '#6D5C88';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-14, -97); ctx.lineTo(2, -93);
        ctx.moveTo(8, -94); ctx.lineTo(22, -99);
        ctx.stroke();

        ctx.restore();
    }

    // --- ITEM PER I BIDONI ---
    function drawBinItem(ctx, type, x, y, r, rot) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        // Illustrazione dipinta (stessa mano del gioco) se disponibile; altrimenti il vecchio disegno
        const art = Assets.get('mg_trash_' + type);
        if (art) {
            const sz = r * 3.2;
            ctx.drawImage(art, -sz / 2, -sz / 2, sz, sz * art.naturalHeight / art.naturalWidth);
            ctx.restore();
            return;
        }
        if (type === 'leaf') {
            ctx.fillStyle = '#55B85B'; ctx.strokeStyle = '#2E7234'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.ellipse(0, 0, r * 0.9, r * 0.56, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(-r * 0.85, r * 0.15); ctx.lineTo(r * 0.85, -r * 0.15); ctx.stroke();
        } else if (type === 'apple') {
            ctx.fillStyle = '#F25F5C'; ctx.strokeStyle = '#A32E2B'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(0, 2, r * 0.72, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#62B867'; ctx.beginPath(); ctx.ellipse(7, -r * 0.72, 8, 4.5, -0.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.arc(-6, -5, 5, 0, Math.PI * 2); ctx.fill();
        } else if (type === 'banana') {
            ctx.fillStyle = '#FFE055'; ctx.strokeStyle = '#B88412'; ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(-r * 0.72, -r * 0.12);
            ctx.quadraticCurveTo(0, r * 0.88, r * 0.76, -r * 0.18);
            ctx.quadraticCurveTo(r * 0.12, r * 0.36, -r * 0.72, -r * 0.12);
            ctx.closePath(); ctx.fill(); ctx.stroke();
        } else if (type === 'bottle') {
            ctx.fillStyle = '#8AD8FF'; ctx.strokeStyle = '#2F79A6'; ctx.lineWidth = 3;
            rr(ctx, -r * 0.44, -r * 0.58, r * 0.88, r * 1.35, 10); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#FFF9C4'; ctx.fillRect(-r * 0.4, -4, r * 0.8, 12);
            ctx.fillStyle = '#2F79A6'; rr(ctx, -r * 0.24, -r * 0.88, r * 0.48, r * 0.34, 4); ctx.fill();
        } else if (type === 'box') {
            ctx.fillStyle = '#E0B074'; ctx.strokeStyle = '#8B5D2B'; ctx.lineWidth = 3;
            rr(ctx, -r * 0.74, -r * 0.62, r * 1.48, r * 1.24, 6); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = '#F7E1BE'; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.moveTo(-r * 0.72, -2); ctx.lineTo(r * 0.72, -2); ctx.stroke();
        } else if (type === 'can') {
            ctx.fillStyle = '#FF9C4B'; ctx.strokeStyle = '#A84E10'; ctx.lineWidth = 3;
            rr(ctx, -r * 0.48, -r * 0.72, r * 0.96, r * 1.44, 9); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#D9E4EC'; ctx.fillRect(-r * 0.46, -r * 0.7, r * 0.92, 9);
        } else if (type === 'sock') {
            ctx.fillStyle = '#F26C8C'; ctx.strokeStyle = '#A63452'; ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(-8, -r * 0.78); ctx.lineTo(10, -r * 0.78); ctx.lineTo(10, r * 0.22);
            ctx.lineTo(22, r * 0.42); ctx.quadraticCurveTo(26, r * 0.72, 2, r * 0.72);
            ctx.lineTo(-10, r * 0.56); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#FFFDF5'; ctx.fillRect(-7, -r * 0.58, 16, 7);
        } else if (type === 'wrapper') {
            ctx.fillStyle = '#E580F2'; ctx.strokeStyle = '#8A3099'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(-r * 0.75, -r * 0.35); ctx.lineTo(-r * 0.38, -r * 0.12);
            ctx.lineTo(r * 0.38, -r * 0.12); ctx.lineTo(r * 0.75, -r * 0.35);
            ctx.lineTo(r * 0.75, r * 0.35); ctx.lineTo(r * 0.38, r * 0.12);
            ctx.lineTo(-r * 0.38, r * 0.12); ctx.lineTo(-r * 0.75, r * 0.35);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#FFDF64'; ctx.beginPath(); ctx.arc(0, 0, r * 0.46, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        } else {
            ctx.fillStyle = '#D9B08C'; ctx.strokeStyle = '#8A5D3B'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(0, 0, r * 0.65, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#FF7EB6'; ctx.beginPath(); ctx.arc(0, -1, r * 0.52, Math.PI * 0.9, Math.PI * 2.1); ctx.fill();
            ctx.fillStyle = '#F7F3E9'; ctx.beginPath(); ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
    }

    // --- 1. MODALITÀ BALLO ---
    function createDanceGame() {
        return {
            score: 0,
            time: 0,
            light: 'green', // 'green' | 'yellow' | 'red'
            phaseTimer: 3.1,
            energy: 28,
            disco: 0,
            giggleCd: 0,
            redHit: false,
            redTimer: 0,
            dancePulse: 0,
            groove: 0,
            statue: 0,
            pulseS: 0,
            btnPress: 0,
            lastBeat: 0,
            banditTalk: 'Balla!',
            talkTimer: 1.5,
            fx: createEffects(),
            step(dt, totalLeft) {
                this.time += dt;
                this.fx.update(dt);
                this.dancePulse = Math.max(0, this.dancePulse - dt * 2.8);
                this.btnPress = Math.max(0, this.btnPress - dt * 4.5);
                this.giggleCd = Math.max(0, this.giggleCd - dt);
                this.talkTimer = Math.max(0, this.talkTimer - dt);
                this.disco = this.light === 'green' ? lerp(this.disco, 1, dt * 4) : lerp(this.disco, 0, dt * 3);
                // fusioni morbide (nessun salto tra ballo e statua)
                this.groove = lerp(this.groove, this.light === 'green' ? 1 : (this.light === 'yellow' ? 0.35 : 0), 1 - Math.exp(-dt * 4));
                this.statue = lerp(this.statue, this.light === 'red' ? 1 : 0, 1 - Math.exp(-dt * 8));
                this.pulseS = lerp(this.pulseS, this.dancePulse, 1 - Math.exp(-dt * 10));

                // Ritmo allegro durante il semaforo verde
                if (this.light === 'green' && this.time - this.lastBeat > 0.42 && totalLeft > 0.2) {
                    this.lastBeat = this.time;
                    const notes = [261.6, 329.6, 392.0, 523.3, 392.0, 329.6];
                    Sfx.tone(notes[Math.floor(this.time * 2.4) % notes.length], 0.14, 'triangle', 0.04);
                }

                this.phaseTimer -= dt;
                if (this.phaseTimer <= 0) {
                    if (this.light === 'green') {
                        this.light = 'yellow';
                        this.phaseTimer = 0.85;
                        this.banditTalk = 'Attento...';
                        this.talkTimer = 0.9;
                    } else if (this.light === 'yellow') {
                        this.light = 'red';
                        this.phaseTimer = rand(1.9, 2.5);
                        this.redHit = false;
                        this.banditTalk = 'STATUA!';
                        this.talkTimer = 1.6;
                        Sfx.tone(330, 0.22, 'sine', 0.07, 220);
                    } else {
                        if (!this.redHit) {
                            this.score += 3;
                            this.energy = clamp(this.energy + 12, 0, 100);
                            this.fx.spawnPopup(513, 215, 'STATUA PERFETTA! ⭐', '#2E8B57', 30);
                            this.fx.spawnBurst(513, 340, 16);
                            Sfx.star();
                        }
                        this.light = 'green';
                        this.phaseTimer = rand(2.8, 3.6);
                        this.banditTalk = 'MODALITÀ BALLO!';
                        this.talkTimer = 1.6;
                        Sfx.boing();
                    }
                }
            },
            action(act) {
                if (act !== 'dance' && act !== 'tap' && act !== 'left' && act !== 'right') return false;
                this.btnPress = 1;
                if (this.light === 'green') {
                    this.score += 2;
                    this.dancePulse = 1;
                    this.energy = clamp(this.energy + 10, 0, 100);
                    const words = ['WOOHOO!', 'BALLA!', 'DISCO! ♪', 'EVVIVA!'];
                    this.fx.spawnPopup(rand(290, 720), rand(220, 310), pick(words), '#2B4E84', 28);
                    this.fx.spawnBurst(513, 360, 8);
                    Sfx.pop();
                    return true;
                }
                if (this.light === 'yellow') {
                    this.dancePulse = 0.45;
                    this.fx.spawnPopup(513, 260, 'Pronto a fermarti!', '#C96814', 24);
                    return true;
                }
                // Rosso: nessuna punizione dura, solo risatina!
                if (this.giggleCd <= 0) {
                    this.redHit = true;
                    this.giggleCd = 0.5;
                    this.fx.spawnPopup(513, 240, 'Ops! Non vale ridere! 😂', '#D94A7B', 28);
                    Sfx.giggle();
                }
                return true;
            },
            render(ctx) {
                const t = this.time;
                // Sfondo acquerello: via di Brisbane con jacaranda e strisce pedonali
                drawBgCover(ctx, 'mg_dance_bg', '#6BC0EE', '#91A3B0');

                // Petali viola di jacaranda trasportati dolcemente dal vento
                ctx.save();
                for (let i = 0; i < 12; i++) {
                    const px = ((i * 113 + t * (22 + (i % 4) * 5)) % (W + 40)) - 20;
                    const py = 120 + ((i * 71 + Math.sin(t * 1.4 + i) * 32 + t * 14) % 450);
                    ctx.save();
                    ctx.translate(px, py);
                    ctx.rotate(t * 1.2 + i);
                    ctx.fillStyle = i % 2 === 0 ? 'rgba(176, 138, 224, 0.72)' : 'rgba(206, 178, 240, 0.65)';
                    ctx.beginPath(); ctx.ellipse(0, 0, 5.5, 3, 0, 0, Math.PI * 2); ctx.fill();
                    ctx.restore();
                }
                ctx.restore();

                // Bagliore disco morbido durante il semaforo verde
                if (this.disco > 0.05) {
                    const cols = ['rgba(255,222,102,', 'rgba(255,142,188,', 'rgba(128,202,250,', 'rgba(136,222,158,'];
                    ctx.save();
                    for (let i = 0; i < 4; i++) {
                        const ang = Math.sin(t * 2.2 + i * 1.5) * 0.42;
                        ctx.fillStyle = cols[i] + (0.11 * this.disco).toFixed(3) + ')';
                        ctx.beginPath();
                        ctx.moveTo(513, 0);
                        ctx.lineTo(513 + Math.sin(ang - 0.14) * 820, 700);
                        ctx.lineTo(513 + Math.sin(ang + 0.14) * 820, 700);
                        ctx.closePath();
                        ctx.fill();
                    }
                    ctx.restore();
                }

                // Barra Energia Ballo stile acquerello
                ctx.save();
                rr(ctx, 343, 76, 340, 26, 13);
                ctx.fillStyle = 'rgba(255,251,240,0.92)';
                ctx.strokeStyle = '#6BA6DE';
                ctx.lineWidth = 3.5;
                ctx.fill(); ctx.stroke();
                rr(ctx, 348, 81, Math.max(20, 3.3 * this.energy), 16, 8);
                const eg = ctx.createLinearGradient(348, 0, 680, 0);
                eg.addColorStop(0, '#62B867');
                eg.addColorStop(0.55, '#FFD84D');
                eg.addColorStop(1, '#FF6FAE');
                ctx.fillStyle = eg;
                ctx.fill();
                ctx.restore();

                // Pulsante MODALITÀ BALLO: solo se c'e' l'illustrazione dipinta (niente piu' pulsante vettoriale)
                const btnImg = Assets.get('mg_dance_button');
                if (btnImg) {
                    const bw = 150, bh = bw * btnImg.naturalHeight / btnImg.naturalWidth;
                    drawShadow(ctx, 118, 566, 56, 12, 0.22);
                    ctx.drawImage(btnImg, 118 - bw / 2, 566 - bh + this.btnPress * 8, bw, bh);
                }

                // Personaggi danzanti / statue: tutto continuo (nessuno scatto), a tempo con la musica
                const w = 2 * Math.PI / 0.84;                 // un rimbalzo ogni 0.84 s (due battiti)
                const gr = this.groove, st = this.statue, pu = this.pulseS;
                const wob = this.giggleCd > 0 ? Math.sin(t * 20) * 0.05 : 0;
                const dancer = (key, x, y, h, ph, flip, amp) => {
                    const c = Math.sin(w * t + ph);
                    const bounce = (1 - Math.cos(w * t + ph)) / 2;            // 0..1 morbido
                    const hop = gr * (10 + 12 * amp + pu * 14) * bounce;
                    const rot = gr * Math.sin(w * t * 0.5 + ph) * 0.07 * (flip ? -1 : 1)
                        + st * (flip ? 0.12 : -0.12) + wob;
                    const squash = gr * Math.cos(w * t + ph) * 0.035;      // si schiaccia all'atterraggio, si allunga in salita
                    drawCharacter(ctx, key, x, y, h, {
                        hop, rot, flip, sx: 1 + squash, sy: 1 - squash,
                        rig: { t: t * (w / 9.5), move: gr * 0.85 * (1 - st), beat: gr, lean: 0 }
                    });
                };
                dancer('bluey', 260, 588, 178, 0.8, false, 0.9);
                dancer('bingo', 376, 598, 152, 1.9, false, 0.8);
                dancer('chilli', 694, 592, 212, 0.4, true, 0.8);
                dancer('bandit', 513, 596, 232, 0.0, false, 1.0);
                const hopB = gr * (10 + 12 + pu * 14) * (1 - Math.cos(w * t)) / 2;

                if (this.talkTimer > 0) {
                    drawSpeechBubble(
                        ctx, 513, 336 - hopB, this.banditTalk,
                        '#FFFDF5',
                        this.light === 'red' ? '#C84C4C' : (this.light === 'yellow' ? '#C98E24' : '#4E8F54'),
                        this.light === 'red' ? '#A32D2D' : (this.light === 'yellow' ? '#8C580C' : '#2E6833')
                    );
                }

                // Semaforo gigante pittorico (destra)
                ctx.save();
                drawShadow(ctx, 895, 578, 34, 9, 0.22);
                const poleG = ctx.createLinearGradient(884, 0, 906, 0);
                poleG.addColorStop(0, '#728096'); poleG.addColorStop(1, '#4C586C');
                ctx.fillStyle = poleG; ctx.strokeStyle = '#364152'; ctx.lineWidth = 3;
                rr(ctx, 884, 344, 22, 234, 6); ctx.fill(); ctx.stroke();

                const boxG = ctx.createLinearGradient(845, 140, 945, 355);
                boxG.addColorStop(0, '#46546A'); boxG.addColorStop(1, '#2E3A4D');
                rr(ctx, 845, 142, 100, 210, 26);
                ctx.fillStyle = boxG; ctx.strokeStyle = '#FFF9EC'; ctx.lineWidth = 5;
                ctx.fill(); ctx.stroke();

                const lights = [
                    { k: 'red', y: 188, on: '#FF6B6B', off: '#5C3A3F' },
                    { k: 'yellow', y: 247, on: '#FFE066', off: '#605338' },
                    { k: 'green', y: 306, on: '#64D97D', off: '#355440' }
                ];
                lights.forEach(l => {
                    const active = this.light === l.k;
                    if (active) {
                        ctx.shadowColor = l.on;
                        ctx.shadowBlur = 24;
                    }
                    ctx.fillStyle = active ? l.on : l.off;
                    ctx.beginPath(); ctx.arc(895, l.y, 24, 0, Math.PI * 2); ctx.fill();
                    ctx.shadowBlur = 0;
                    ctx.strokeStyle = 'rgba(20, 28, 40, 0.35)'; ctx.lineWidth = 2.5; ctx.stroke();
                    ctx.fillStyle = active ? 'rgba(255,255,255,0.48)' : 'rgba(255,255,255,0.10)';
                    ctx.beginPath(); ctx.arc(888, l.y - 7, 8, 0, Math.PI * 2); ctx.fill();
                });

                const badgeCol = this.light === 'red' ? '#DC5858' : (this.light === 'yellow' ? '#DFA132' : '#56A95C');
                const badgeTxt = this.light === 'red' ? '🔴 STATUA!' : (this.light === 'yellow' ? '🟡 ATTENTO' : '🟢 BALLA!');
                rr(ctx, 815, 374, 160, 44, 22);
                ctx.fillStyle = badgeCol; ctx.strokeStyle = '#FFF9EC'; ctx.lineWidth = 4;
                ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#FFFDF5'; ctx.font = '700 22px "Fredoka", sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(badgeTxt, 895, 397);
                ctx.restore();

                this.fx.draw(ctx);
            },
            handleCanvasClick() { return this.action('dance'); },
            controls: [
                { id: 'dance', label: '💃 BALLA!', color: '#62B867', shadow: '#3E8B43', wide: true }
            ]
        };
    }

    // --- 2. UNICORSE ---
    function createUnicorseGame() {
        const phrases = ['E a me che importa?!', 'Pollo!', 'Ciaooo!', 'Prendimi!', 'Yeee!'];
        const cushionXs = [235, 374, 513, 652, 791];
        return {
            score: 0,
            time: 0,
            activeSlot: 2,
            slotKind: 'unicorse', // 'unicorse' | 'bingo'
            popAnim: 1,
            hideTimer: 0,
            upTimer: 1.9,
            phrase: phrases[0],
            fx: createEffects(),
            step(dt) {
                this.time += dt;
                this.fx.update(dt);
                if (this.hideTimer > 0) {
                    this.hideTimer -= dt;
                    this.popAnim = lerp(this.popAnim, 0, dt * 12);
                    if (this.hideTimer <= 0) {
                        const prev = this.activeSlot;
                        let next = Math.floor(Math.random() * 5);
                        if (next === prev) next = (next + 1 + Math.floor(Math.random() * 3)) % 5;
                        this.activeSlot = next;
                        this.slotKind = Math.random() < 0.22 ? 'bingo' : 'unicorse';
                        this.upTimer = this.slotKind === 'bingo' ? 1.55 : rand(1.65, 2.3);
                        this.phrase = this.slotKind === 'bingo' ? 'Shhh! 💤' : pick(phrases);
                        Sfx.boing();
                    }
                } else {
                    this.popAnim = lerp(this.popAnim, 1, dt * 10);
                    this.upTimer -= dt;
                    if (this.upTimer <= 0) {
                        this.hideTimer = 0.34;
                    }
                }
            },
            hitSlot(idx) {
                if (this.hideTimer > 0) return false;
                if (idx === this.activeSlot) {
                    const cx = cushionXs[idx];
                    if (this.slotKind === 'unicorse') {
                        this.score += 3;
                        this.fx.spawnPopup(cx, 225, 'PRESO! 🦄', '#8B45B8', 32);
                        this.fx.spawnBurst(cx, 290, 14, ['#B978E0', '#FFD84D', '#FF6FAE', '#73C2F9']);
                        Sfx.pop();
                    } else {
                        this.score += 1;
                        this.fx.spawnPopup(cx, 235, 'Awwww! 💤', '#D46E24', 28);
                        this.fx.spawnBurst(cx, 300, 8, ['#FFD84D', '#FFB3C6', '#FFF3B0']);
                        Sfx.star();
                    }
                    this.hideTimer = 0.28;
                    return true;
                }
                this.fx.spawnPopup(cushionXs[idx], 335, 'Ops! Qui no! 😄', '#2B4E84', 22);
                Sfx.giggle();
                return true;
            },
            action(act) {
                if (act === 'hit' || act === 'dance') return this.hitSlot(this.activeSlot);
                if (typeof act === 'number' && act >= 0 && act < 5) return this.hitSlot(act);
                const m = String(act).match(/^slot([0-4])$/);
                if (m) return this.hitSlot(Number(m[1]));
                if (act === 'left') return this.hitSlot(Math.max(0, this.activeSlot - 1));
                if (act === 'right') return this.hitSlot(Math.min(4, this.activeSlot + 1));
                return false;
            },
            render(ctx) {
                const t = this.time;
                // Sfondo acquerello del salotto di casa Heeler
                drawBgCover(ctx, 'mg_unicorse_bg', '#FFF1D6', '#D9A773');

                // Tappeto Kiwi appoggiato sul pavimento in legno
                const rug = Assets.get('kiwi_rug');
                if (rug) {
                    ctx.save();
                    ctx.globalAlpha = 0.94;
                    ctx.drawImage(rug, 300, 504, 426, 122);
                    ctx.restore();
                }

                // Ombra morbida del divano sul pavimento
                drawShadow(ctx, 513, 550, 390, 20, 0.2);

                // Schienale morbido del divano stile acquerello
                ctx.save();
                const backG = ctx.createLinearGradient(0, 332, 0, 490);
                backG.addColorStop(0, '#F4CB73');
                backG.addColorStop(1, '#D89E3D');
                rr(ctx, 136, 336, 754, 150, 30);
                ctx.fillStyle = backG; ctx.strokeStyle = '#845929'; ctx.lineWidth = 4.5;
                ctx.fill(); ctx.stroke();
                ctx.strokeStyle = 'rgba(255, 248, 222, 0.55)'; ctx.lineWidth = 3;
                rr(ctx, 144, 344, 738, 134, 24); ctx.stroke();
                ctx.restore();

                // Unicorse o Bingo assonnata che spunta dal cuscino attivo
                const ax = cushionXs[this.activeSlot];
                const popY = lerp(420, 355, this.popAnim);
                ctx.save();
                ctx.beginPath();
                ctx.rect(130, 80, 766, 315);
                ctx.clip();
                if (this.slotKind === 'unicorse') {
                    drawUnicorse(ctx, ax, popY + 24, 0.96, t, true, this.activeSlot >= 3);
                } else {
                    drawCharacter(ctx, 'bingo', ax, popY + 95, 138, {
                        shadow: false,
                        rot: Math.sin(t * 2.5) * 0.05
                    });
                }
                ctx.restore();

                if (this.hideTimer <= 0 && this.popAnim > 0.55) {
                    drawSpeechBubble(
                        ctx, clamp(ax, 220, 806), popY - 150, this.phrase,
                        '#FFFDF5',
                        this.slotKind === 'unicorse' ? '#8E5CB0' : '#D68238',
                        this.slotKind === 'unicorse' ? '#5E347E' : '#8C4914'
                    );
                }

                // 5 cuscini del divano con sfumatura gouache e impunture morbide
                cushionXs.forEach((cx, i) => {
                    const isActive = i === this.activeSlot && this.hideTimer <= 0;
                    ctx.save();
                    const cg = ctx.createLinearGradient(cx, 378, cx, 496);
                    if (isActive) {
                        cg.addColorStop(0, '#FFE496'); cg.addColorStop(1, '#F5C454');
                    } else {
                        cg.addColorStop(0, '#F8D47C'); cg.addColorStop(1, '#E5B047');
                    }
                    rr(ctx, cx - 64, 378, 128, 118, 24);
                    ctx.fillStyle = cg;
                    ctx.strokeStyle = isActive ? '#9B60C8' : '#8D602B';
                    ctx.lineWidth = isActive ? 5.5 : 3.5;
                    ctx.fill(); ctx.stroke();
                    // Cucitura decorativa morbida
                    ctx.strokeStyle = 'rgba(255, 249, 228, 0.5)';
                    ctx.lineWidth = 2.5;
                    rr(ctx, cx - 56, 386, 112, 102, 18); ctx.stroke();
                    // Bottone numerato 1..5
                    ctx.fillStyle = '#FFFDF5';
                    ctx.beginPath(); ctx.arc(cx, 448, 22, 0, Math.PI * 2); ctx.fill();
                    ctx.strokeStyle = isActive ? '#8B45B8' : '#8D602B'; ctx.lineWidth = 3; ctx.stroke();
                    ctx.fillStyle = isActive ? '#6D3594' : '#7A4E18';
                    ctx.font = '700 24px "Fredoka", sans-serif';
                    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillText(String(i + 1), cx, 449);
                    ctx.restore();
                });

                // Seduta e braccioli del divano con sfumatura calda
                const armG = ctx.createLinearGradient(0, 372, 0, 536);
                armG.addColorStop(0, '#E8B654'); armG.addColorStop(1, '#C98E2E');
                ctx.fillStyle = armG; ctx.strokeStyle = '#7B5428'; ctx.lineWidth = 4.5;
                rr(ctx, 112, 372, 58, 165, 24); ctx.fill(); ctx.stroke();
                rr(ctx, 856, 372, 58, 165, 24); ctx.fill(); ctx.stroke();
                rr(ctx, 146, 480, 734, 56, 18); ctx.fill(); ctx.stroke();
                // Piedini in legno
                ctx.fillStyle = '#7B5428';
                rr(ctx, 156, 532, 22, 22, 6); ctx.fill();
                rr(ctx, 848, 532, 22, 22, 6); ctx.fill();

                // Chilli col libro a sinistra e Bluey che ride a destra
                drawCharacter(ctx, 'chilli', 96, 578, 198, { hop: Math.sin(t * 2.2) * 3 });
                // Libro illustrato di Chilli
                ctx.save();
                ctx.translate(148, 495); ctx.rotate(-0.18);
                ctx.fillStyle = '#6BA6DE'; ctx.strokeStyle = '#386291'; ctx.lineWidth = 2.5;
                rr(ctx, -26, -18, 52, 36, 6); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#FFFDF5'; ctx.fillRect(-21, -13, 19, 26); ctx.fillRect(2, -13, 19, 26);
                ctx.restore();

                drawCharacter(ctx, 'bluey', 926, 582, 168, {
                    flip: true,
                    hop: Math.abs(Math.sin(t * 4.2)) * 8
                });

                this.fx.draw(ctx);
            },
            handleCanvasClick(x) {
                let best = 0, bestD = Infinity;
                cushionXs.forEach((cx, i) => {
                    const d = Math.abs(x - cx);
                    if (d < bestD) { bestD = d; best = i; }
                });
                return this.hitSlot(best);
            },
            controls: cushionXs.map((_, i) => ({
                id: `slot${i}`,
                label: `${i + 1}`,
                color: '#B978E0',
                shadow: '#8045A8'
            }))
        };
    }

    // --- 3. FLOSS DANCE (LE NONNE) ---
    function createFlossGame() {
        return {
            score: 0,
            time: 0,
            beatInterval: 0.92,
            nextBeatIn: 0.55,
            notes: [],
            side: 0, // -1 sinistra, 1 destra, 0 centro
            lastSwing: null,
            combo: 0,
            swingAnim: 0,
            fx: createEffects(),
            step(dt) {
                this.time += dt;
                this.fx.update(dt);
                this.swingAnim = lerp(this.swingAnim, this.side, dt * 14);
                this.nextBeatIn -= dt;
                if (this.nextBeatIn <= 0) {
                    this.nextBeatIn = this.beatInterval;
                    const dir = this.notes.length % 2 === 0 ? 'left' : 'right';
                    this.notes.push({ dir, x: 1.0, hit: false });
                }
                this.notes.forEach(n => {
                    n.x -= dt * 0.42;
                });
                this.notes = this.notes.filter(n => n.x > -0.18 && !n.hit);
            },
            action(act) {
                if (act !== 'left' && act !== 'right') return false;
                this.side = act === 'left' ? -1 : 1;
                // Trova la nota più vicina alla zona centrale (x ≈ 0.25)
                let best = null, bestDist = 0.28;
                this.notes.forEach(n => {
                    const d = Math.abs(n.x - 0.25);
                    if (!n.hit && n.dir === act && d < bestDist) {
                        bestDist = d; best = n;
                    }
                });
                if (best) {
                    best.hit = true;
                    this.combo++;
                    const pts = bestDist < 0.11 ? 3 : 2;
                    this.score += pts;
                    const word = pts === 3 ? 'FLOSS PERFETTO! ⭐' : 'EVVIVA NONNE! 💃';
                    this.fx.spawnPopup(513, 210, word, '#D94A7B', 30);
                    this.fx.spawnBurst(act === 'left' ? 360 : 666, 360, 12);
                    Sfx.tone(act === 'left' ? 440 : 554.4, 0.14, 'triangle', 0.1, act === 'left' ? 523.3 : 659.3);
                } else {
                    // Oscillazione libera comunque premiata quando alternata!
                    if (this.lastSwing && this.lastSwing !== act) {
                        this.score += 1;
                        this.fx.spawnPopup(act === 'left' ? 350 : 676, 260, 'FLOSS! ♪', '#2B4E84', 24);
                    }
                    Sfx.tone(act === 'left' ? 330 : 392, 0.09, 'sine', 0.07);
                }
                this.lastSwing = act;
                return true;
            },
            render(ctx) {
                const t = this.time;
                // Sfondo acquerello della stanza dei giochi soleggiata
                drawBgCover(ctx, 'mg_floss_bg', '#EBF7FF', '#D9A773');

                // Tappeto Kiwi sul pavimento illuminato dal sole
                const rug = Assets.get('kiwi_rug');
                if (rug) ctx.drawImage(rug, 240, 466, 546, 140);

                // Tablet della videochiamata con Nonna! (sotto alla pianta appesa)
                ctx.save();
                ctx.translate(0, 68);
                ctx.translate(50, 148); ctx.scale(1.25, 1.25); ctx.translate(-50, -148); // schermo piu' grande: le nonne si vedono bene
                rr(ctx, 50, 148, 184, 144, 20);
                ctx.fillStyle = '#4B5B73'; ctx.strokeStyle = '#FFFBF0'; ctx.lineWidth = 5;
                ctx.fill(); ctx.stroke();
                rr(ctx, 62, 160, 160, 114, 12);
                const scrG = ctx.createLinearGradient(0, 160, 0, 274);
                scrG.addColorStop(0, '#FFF6E0'); scrG.addColorStop(1, '#FCE7BE');
                ctx.fillStyle = scrG; ctx.fill();
                // Le due nonnine in videochiamata: Janet (Bluey) e Rita (Bingo), con gli stessi accessori del ballo
                ctx.save();
                rr(ctx, 62, 160, 160, 114, 12); ctx.clip();
                const callBob = Math.sin(t * 2.4) * 3;
                drawCharacter(ctx, 'bluey', 108, 246 + callBob, 80, {
                    shadow: false, rig: { t: t * 0.5, move: 0 },
                    overlay: (c, h, meta) => drawGrannyOverlay(c, h, meta, {
                        scarf: '#F7A8C4', stroke: '#B84A74', flower: '#FFFDF5', glasses: '#426FA8'
                    })
                });
                drawCharacter(ctx, 'bingo', 176, 248 - callBob, 74, {
                    shadow: false, flip: true, rig: { t: t * 0.5 + 1.3, move: 0 },
                    overlay: (c, h, meta) => drawGrannyOverlay(c, h, meta, {
                        scarf: '#9ED3F5', stroke: '#3B7EB0', flower: '#FFD84D', glasses: '#C95A2E'
                    })
                });
                ctx.restore();
                rr(ctx, 76, 238, 132, 26, 13);
                ctx.fillStyle = '#62B867'; ctx.fill();
                ctx.fillStyle = '#FFFDF5'; ctx.font = '700 13px "Fredoka", sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('FORZA NONNE!', 142, 251);
                ctx.restore();

                // Barra ritmo in alto al centro
                ctx.save();
                rr(ctx, 266, 82, 500, 56, 28);
                ctx.fillStyle = 'rgba(255,251,240,0.95)';
                ctx.strokeStyle = '#E5809A';
                ctx.lineWidth = 5;
                ctx.fill(); ctx.stroke();

                const targetX = 266 + 0.25 * 500;
                ctx.fillStyle = 'rgba(255, 216, 77, 0.42)';
                ctx.strokeStyle = '#EB9F38';
                ctx.lineWidth = 4;
                ctx.beginPath(); ctx.arc(targetX, 110, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

                this.notes.forEach(n => {
                    const nx = 266 + n.x * 500;
                    if (nx < 280 || nx > 752) return;
                    ctx.fillStyle = n.dir === 'left' ? '#5BA6EE' : '#F59B42';
                    ctx.strokeStyle = '#FFFDF5'; ctx.lineWidth = 3;
                    ctx.beginPath(); ctx.arc(nx, 110, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#FFFDF5';
                    ctx.font = '700 22px sans-serif';
                    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillText(n.dir === 'left' ? '◀' : '▶', nx, 111);
                });
                ctx.restore();

                // Bandit dietro che prova goffamente il Floss!
                const bShift = -this.swingAnim * 26;
                drawCharacter(ctx, 'bandit', 513 + bShift, 488, 178, {
                    hop: Math.abs(Math.sin(t * 7)) * 10,
                    rot: -this.swingAnim * 0.14
                });

                // Bluey (Nonna Janet) e Bingo (Nonna Rita) in primo piano
                const sw = this.swingAnim;
                const hopG = Math.abs(sw) * 14 + Math.abs(Math.sin(t * 6)) * 6;
                drawCharacter(ctx, 'bluey', 348 + sw * 34, 566, 208, {
                    hop: hopG,
                    rot: sw * 0.12,
                    overlay: (c, h, meta) => drawGrannyOverlay(c, h, meta, {
                        scarf: '#F7A8C4', stroke: '#B84A74', flower: '#FFFDF5', glasses: '#426FA8'
                    })
                });
                drawCharacter(ctx, 'bingo', 678 + sw * 34, 574, 186, {
                    hop: hopG * 0.92,
                    rot: sw * 0.12,
                    flip: true,
                    overlay: (c, h, meta) => drawGrannyOverlay(c, h, meta, {
                        scarf: '#9ED3F5', stroke: '#3B7EB0', flower: '#FFD84D', glasses: '#C95A2E'
                    })
                });

                // Etichette simpatiche
                ctx.save();
                ctx.font = '700 18px "Fredoka", sans-serif';
                ctx.textAlign = 'center';
                rr(ctx, 274, 576, 148, 28, 14); ctx.fillStyle = '#FFFBF0'; ctx.strokeStyle = '#EE7892'; ctx.lineWidth = 2.5; ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#2B4E84'; ctx.fillText('Nonna Janet', 348, 596);
                rr(ctx, 604, 576, 148, 28, 14); ctx.fillStyle = '#FFFBF0'; ctx.strokeStyle = '#6BA6DE'; ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#2B4E84'; ctx.fillText('Nonna Rita', 678, 596);
                ctx.restore();

                this.fx.draw(ctx);
            },
            handleCanvasClick(x) {
                return this.action(x < W / 2 ? 'left' : 'right');
            },
            controls: [
                { id: 'left', label: '⬅️ SINISTRA', color: '#5BA6EE', shadow: '#3574B5', wide: true },
                { id: 'right', label: 'DESTRA ➡️', color: '#F59B42', shadow: '#C46C18', wide: true }
            ]
        };
    }

    // --- 4. LA NOTTE DEI BIDONI ---
    function createBinsGame() {
        const binXs = [312, 540, 768];
        const binMeta = [
            { name: 'VERDE', body: '#5CB862', lid: '#3C8E42', stroke: '#255E29', items: ['leaf', 'apple', 'banana'] },
            { name: 'GIALLO', body: '#FFD048', lid: '#E0A822', stroke: '#8F6810', items: ['bottle', 'box', 'can'] },
            { name: 'ROSSO', body: '#EE5D5A', lid: '#C43B38', stroke: '#7A201E', items: ['sock', 'wrapper', 'donut'] }
        ];
        return {
            score: 0,
            time: 0,
            activeBin: 1,
            kidsX: binXs[1],
            lidOpen: [0, 0, 0],
            items: [],
            spawnTimer: 0.45,
            honked: false,
            fx: createEffects(),
            step(dt, totalLeft) {
                this.time += dt;
                this.fx.update(dt);
                this.kidsX = lerp(this.kidsX, binXs[this.activeBin], dt * 13);
                for (let i = 0; i < 3; i++) {
                    this.lidOpen[i] = lerp(this.lidOpen[i], i === this.activeBin ? 1 : 0, dt * 11);
                }
                if (totalLeft <= 2.3 && !this.honked) {
                    this.honked = true;
                    this.fx.spawnPopup(690, 290, 'HONK HONK! 🚛', '#F5A13B', 34);
                    Sfx.honk();
                }

                this.spawnTimer -= dt;
                if (this.spawnTimer <= 0 && totalLeft > 1.8) {
                    this.spawnTimer = rand(1.15, 1.55);
                    const bin = Math.floor(Math.random() * 3);
                    const kind = pick(binMeta[bin].items);
                    this.items.push({
                        bin, kind,
                        laneX: binXs[bin],
                        y: 78,
                        vy: 155,
                        rot: rand(-0.4, 0.4),
                        vr: rand(-1.6, 1.6),
                        done: false
                    });
                }

                this.items.forEach(it => {
                    it.y += it.vy * dt;
                    it.rot += it.vr * dt;
                    if (!it.done && it.y >= 412) {
                        it.done = true;
                        if (this.activeBin === it.bin) {
                            this.score += 3;
                            this.fx.spawnPopup(it.laneX, 376, 'PERFETTO! ⭐', binMeta[it.bin].lid, 28);
                            this.fx.spawnBurst(it.laneX, 415, 12, [binMeta[it.bin].body, '#FFD84D', '#FFFDF5']);
                            Sfx.pop();
                        } else {
                            // Gentile auto-smistamento così un bimbo non si scoraggia mai
                            this.score += 1;
                            this.fx.spawnPopup(it.laneX, 386, 'Aiutato da Papà! 👍', '#FFFDF5', 22);
                            Sfx.tone(360, 0.1, 'sine', 0.06);
                        }
                    }
                });
                this.items = this.items.filter(it => !it.done && it.y < 520);
            },
            selectBin(idx) {
                this.activeBin = clamp(idx, 0, 2);
                Sfx.tone([392, 440, 493.9][this.activeBin], 0.08, 'sine', 0.06);
                // Se c'è un oggetto molto vicino a quel bidone, l'azione dà un feedback immediato
                return true;
            },
            action(act) {
                if (act === 'bin0' || act === 0) return this.selectBin(0);
                if (act === 'bin1' || act === 1) return this.selectBin(1);
                if (act === 'bin2' || act === 2) return this.selectBin(2);
                if (act === 'left') return this.selectBin(this.activeBin - 1);
                if (act === 'right') return this.selectBin(this.activeBin + 1);
                if (act === 'down' || act === 'hit' || act === 'dance') {
                    // Salta al bidone dell'oggetto più basso
                    if (this.items.length > 0) {
                        const lowest = this.items.reduce((a, b) => (a.y > b.y ? a : b));
                        return this.selectBin(lowest.bin);
                    }
                    return this.selectBin(this.activeBin);
                }
                return false;
            },
            render(ctx, totalLeft) {
                const t = this.time;
                // Sfondo acquerello serale di Brisbane con casa, portico, prato e vialetto
                drawBgCover(ctx, 'mg_bins_bg', '#2C3F72', '#556078');

                // Lucciole / scintillii dorati nella sera
                ctx.save();
                for (let i = 0; i < 8; i++) {
                    const fx = 280 + ((i * 93) % 680) + Math.sin(t * 1.4 + i) * 16;
                    const fy = 330 + ((i * 47) % 140) + Math.cos(t * 1.9 + i * 2) * 10;
                    const a = 0.35 + Math.sin(t * 3 + i) * 0.3;
                    ctx.fillStyle = `rgba(255, 240, 150, ${a.toFixed(2)})`;
                    ctx.beginPath(); ctx.arc(fx, fy, 3.2, 0, Math.PI * 2); ctx.fill();
                }
                ctx.restore();

                // Bandit che saluta dal prato vicino alle scale del portico
                drawCharacter(ctx, 'bandit', 142, 566, 192, {
                    hop: Math.abs(Math.sin(t * 2.5)) * 4
                });

                // Coperchi dei bidoni (dietro a Bluey e Bingo così non coprono mai i volti!)
                binXs.forEach((bx, i) => {
                    const bm = binMeta[i];
                    const lift = this.lidOpen[i] * 22;
                    ctx.save();
                    ctx.translate(bx - 58, 456);
                    ctx.rotate(-lift * 0.022);
                    ctx.fillStyle = bm.lid; ctx.strokeStyle = bm.stroke; ctx.lineWidth = 3.5;
                    rr(ctx, -4, -18, 124, 24, 11); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = 'rgba(255,255,255,0.22)';
                    rr(ctx, 8, -14, 70, 7, 3.5); ctx.fill();
                    ctx.restore();
                });

                // Bluey e Bingo che corrono dietro al bidone attivo (sempre visibili)
                drawCharacter(ctx, 'bluey', this.kidsX - 42, 470, 134, {
                    hop: Math.abs(Math.sin(t * 6.5)) * 6
                });
                drawCharacter(ctx, 'bingo', this.kidsX + 42, 478, 116, {
                    hop: Math.abs(Math.sin(t * 6.5 + 1)) * 6,
                    flip: true
                });

                // I 3 bidoni giganti pittorici (Verde, Giallo, Rosso)
                binXs.forEach((bx, i) => {
                    const bm = binMeta[i];
                    const active = i === this.activeBin;
                    ctx.save();
                    drawShadow(ctx, bx, 586, active ? 68 : 58, 14, 0.28);
                    if (active) {
                        ctx.fillStyle = 'rgba(255, 240, 150, 0.26)';
                        ctx.beginPath(); ctx.ellipse(bx, 586, 78, 19, 0, 0, Math.PI * 2); ctx.fill();
                    }
                    // Ruote morbide
                    ctx.fillStyle = '#333C4B'; ctx.strokeStyle = '#1E242E'; ctx.lineWidth = 2.5;
                    ctx.beginPath(); ctx.arc(bx - 40, 582, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.beginPath(); ctx.arc(bx + 40, 582, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#8F9BAC';
                    ctx.beginPath(); ctx.arc(bx - 40, 582, 4.5, 0, Math.PI * 2); ctx.fill();
                    ctx.beginPath(); ctx.arc(bx + 40, 582, 4.5, 0, Math.PI * 2); ctx.fill();

                    // Corpo del bidone con sfumatura acquerello
                    const bg = ctx.createLinearGradient(bx - 56, 456, bx + 56, 580);
                    bg.addColorStop(0, bm.body);
                    bg.addColorStop(1, bm.lid);
                    ctx.fillStyle = bg;
                    ctx.strokeStyle = active ? '#FFF9EC' : bm.stroke;
                    ctx.lineWidth = active ? 5.5 : 3.5;
                    ctx.beginPath();
                    ctx.moveTo(bx - 56, 456); ctx.lineTo(bx + 56, 456);
                    ctx.lineTo(bx + 46, 578); ctx.lineTo(bx - 46, 578);
                    ctx.closePath(); ctx.fill(); ctx.stroke();

                    // Riflesso morbido laterale
                    ctx.fillStyle = 'rgba(255,255,255,0.2)';
                    ctx.beginPath();
                    ctx.moveTo(bx - 42, 468); ctx.lineTo(bx - 28, 468);
                    ctx.lineTo(bx - 24, 566); ctx.lineTo(bx - 36, 566);
                    ctx.closePath(); ctx.fill();

                    // Etichetta grande
                    ctx.fillStyle = '#FFFDF5';
                    ctx.font = '700 22px "Fredoka", sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText(bm.name, bx, 524);
                    ctx.fillStyle = 'rgba(255,255,255,0.88)';
                    ctx.font = '700 18px "Fredoka", sans-serif';
                    ctx.fillText(`[${i + 1}]`, bx, 554);
                    ctx.restore();
                });

                // Oggetti che scendono dolcemente verso il loro bidone
                this.items.forEach(it => {
                    const bm = binMeta[it.bin];
                    ctx.save();
                    ctx.fillStyle = bm.body;
                    ctx.globalAlpha = 0.28;
                    ctx.beginPath(); ctx.arc(it.laneX, it.y, 38, 0, Math.PI * 2); ctx.fill();
                    ctx.restore();
                    drawBinItem(ctx, it.kind, it.laneX, it.y, 29, it.rot);
                });

                // Camion della spazzatura negli ultimi 2.5 secondi!
                if (totalLeft <= 2.6) {
                    const prog = clamp((2.6 - totalLeft) / 2.2, 0, 1);
                    const tx = lerp(W + 160, 660, prog);
                    ctx.save();
                    ctx.translate(tx, 540);
                    ctx.fillStyle = '#F5B82E'; ctx.strokeStyle = '#9C680D'; ctx.lineWidth = 4.5;
                    rr(ctx, 0, -108, 175, 118, 18); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#5BA6EE';
                    rr(ctx, -84, -84, 92, 94, 18); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#D9F2FF';
                    rr(ctx, -74, -70, 56, 40, 8); ctx.fill();
                    ctx.fillStyle = Math.floor(t * 8) % 2 === 0 ? '#FF6F3C' : '#FFD84D';
                    ctx.beginPath(); ctx.arc(-40, -92, 10, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#2C3440';
                    ctx.beginPath(); ctx.arc(-40, 14, 24, 0, Math.PI * 2); ctx.fill();
                    ctx.beginPath(); ctx.arc(118, 14, 24, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#FFFDF5'; ctx.font = '700 20px "Fredoka", sans-serif';
                    ctx.textAlign = 'center'; ctx.fillText('BIDONI', 88, -42);
                    ctx.restore();
                }

                this.fx.draw(ctx);
            },
            handleCanvasClick(x) {
                let best = 0, bestD = Infinity;
                binXs.forEach((bx, i) => {
                    const d = Math.abs(x - bx);
                    if (d < bestD) { bestD = d; best = i; }
                });
                return this.selectBin(best);
            },
            controls: [
                { id: 'bin0', label: '🟢 1 · VERDE', color: '#5CB862', shadow: '#357B3A' },
                { id: 'bin1', label: '🟡 2 · GIALLO', color: '#E9B92F', shadow: '#B0840F' },
                { id: 'bin2', label: '🔴 3 · ROSSO', color: '#EE5D5A', shadow: '#B3322F' }
            ]
        };
    }

    const FACTORIES = {
        dance: createDanceGame,
        unicorse: createUnicorseGame,
        floss: createFlossGame,
        bins: createBinsGame
    };

    // --- CONTROLLER PUBBLICO window.MiniGames ---
    const MiniGames = {
        LIST,
        activeId: null,
        phase: 'closed', // 'closed' | 'intro' | 'play' | 'done'
        opts: null,
        instance: null,
        timeLeft: 0,
        totalDuration: 20,
        rafId: null,
        lastT: 0,
        lastResult: null,
        canvas: null,
        ctx: null,

        forCompletedLevel(level) {
            if (!level || level <= 0 || level % 3 !== 0) return null;
            const idx = (Math.floor(level / 3) - 1) % LIST.length;
            return LIST[idx].id;
        },

        isOpen() {
            return this.phase !== 'closed' && this.activeId !== null;
        },

        _getCanvas() {
            if (!this.canvas) this.canvas = document.getElementById('minigameCanvas');
            if (this.canvas && !this.ctx) {
                this.ctx = this.canvas.getContext('2d');
                this.ctx.imageSmoothingEnabled = true;
                this.ctx.imageSmoothingQuality = 'high';
                this.canvas.addEventListener('pointerdown', e => this._onPointer(e));
            }
            return this.ctx;
        },

        _onPointer(e) {
            if (this.phase !== 'play' || !this.instance || !this.canvas) return;
            const rect = this.canvas.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * W;
            const y = ((e.clientY - rect.top) / rect.height) * H;
            if (this.instance.handleCanvasClick) {
                this.instance.handleCanvasClick(x, y);
                this._updateHud();
            }
        },

        _buildControls() {
            const box = document.getElementById('mg-controls');
            if (!box || !this.instance) return;
            box.innerHTML = '';
            (this.instance.controls || []).forEach(c => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'mg-ctrl-btn' + (c.wide ? ' wide' : '');
                btn.textContent = c.label;
                btn.style.background = c.color;
                btn.style.boxShadow = `0 6px 0 ${c.shadow}, 0 10px 16px rgba(36,57,87,0.22)`;
                btn.addEventListener('pointerdown', e => {
                    e.preventDefault();
                    this.triggerAction(c.id);
                });
                btn.addEventListener('click', e => {
                    if (e.detail === 0) this.triggerAction(c.id); // attivazione tastiera
                });
                box.appendChild(btn);
            });
        },

        _updateHud() {
            const meta = META_BY_ID[this.activeId];
            if (!meta || !this.instance) return;
            const titleEl = document.getElementById('mg-title');
            const timerEl = document.getElementById('mg-timer');
            const scoreEl = document.getElementById('mg-score');
            if (titleEl) titleEl.textContent = `${meta.icon} ${meta.title}`;
            if (timerEl) timerEl.textContent = `${Math.max(0, Math.ceil(this.timeLeft))}s`;
            if (scoreEl) scoreEl.textContent = String(this.instance.score || 0);
        },

        _showCard(mode) {
            const card = document.getElementById('mg-card');
            const ctrls = document.getElementById('mg-controls');
            const meta = META_BY_ID[this.activeId];
            if (!card || !meta) return;
            if (ctrls) ctrls.style.visibility = mode === 'hide' ? 'visible' : 'hidden';
            if (mode === 'hide') {
                card.classList.add('hidden');
                return;
            }
            card.classList.remove('hidden');
            if (mode === 'intro') {
                const skipBtn = this.opts && this.opts.fromCampaign
                    ? `<button type="button" class="action-btn secondary" onclick="MiniGames.close(true)">Salta</button>`
                    : `<button type="button" class="action-btn secondary" onclick="MiniGames.close(true)">Indietro</button>`;
                card.innerHTML = `
                    <div class="mg-card-icon">${meta.icon}</div>
                    <div class="end-title small">${meta.title}</div>
                    <div class="mg-ep-pill">${meta.episode}</div>
                    <p class="subtitle" style="background:none;border:none;box-shadow:none;padding:4px 8px;">${meta.subtitle}</p>
                    <div class="btn-group" style="margin-top:16px;gap:16px;">
                        <button type="button" class="action-btn big" onclick="MiniGames.startActive()">▶ GIOCA!</button>
                        ${skipBtn}
                    </div>
                `;
            } else if (mode === 'done') {
                const r = this.lastResult || { stars: 3, score: 75 };
                const btnLabel = this.opts && this.opts.fromCampaign ? 'Avanti ➜' : 'Torna ai Mini-giochi';
                card.innerHTML = `
                    <div class="mg-card-icon">🎉</div>
                    <div class="end-title small">BRAVISSIMO!</div>
                    <div class="mg-ep-pill">${meta.title} completato!</div>
                    <div class="end-score">+${r.stars} ⭐ stelline bonus (+${r.score} punti)</div>
                    <div class="btn-group" style="margin-top:18px;gap:16px;">
                        <button type="button" class="action-btn big" onclick="MiniGames.close(false)">${btnLabel}</button>
                    </div>
                `;
            }
        },

        open(id, opts = {}) {
            if (!FACTORIES[id]) return false;
            this._stopLoop();
            if (global.AudioSys && global.AudioSys.stop) global.AudioSys.stop();
            if (document.activeElement && document.activeElement.blur) document.activeElement.blur();

            const meta = META_BY_ID[id];
            this.activeId = id;
            this.opts = opts || {};
            this.instance = FACTORIES[id]();
            this.totalDuration = meta.duration;
            this.timeLeft = meta.duration;
            this.lastResult = null;

            const screen = document.getElementById('minigame-screen');
            if (screen) screen.classList.remove('hidden');
            document.body.classList.add('mg-open');

            this._getCanvas();
            this._buildControls();
            this._updateHud();
            this.render();

            if (opts.autoStart) {
                this.startActive();
            } else {
                this.phase = 'intro';
                this._showCard('intro');
                this._startLoop();
            }
            return true;
        },

        startActive() {
            if (!this.instance || !this.activeId) return;
            this.phase = 'play';
            this.timeLeft = this.totalDuration;
            this._showCard('hide');
            this._updateHud();
            Sfx.boing();
            this._startLoop();
        },

        triggerAction(action) {
            if (this.phase !== 'play' || !this.instance) return false;
            const ok = this.instance.action(action);
            if (ok) this._updateHud();
            return !!ok;
        },

        handleKey(e) {
            if (!this.isOpen()) return false;
            const key = window.normKey ? window.normKey(e) : e.key.toLowerCase();
            if (key === 'escape') {
                e.preventDefault();
                this.close(this.phase !== 'done');
                return true;
            }
            if (this.phase === 'intro' && (key === 'enter' || key === ' ') && !e.repeat) {
                e.preventDefault();
                this.startActive();
                return true;
            }
            if (this.phase === 'done' && (key === 'enter' || key === ' ') && !e.repeat) {
                e.preventDefault();
                this.close(false);
                return true;
            }
            if (this.phase !== 'play') return false;

            if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
                e.preventDefault();
            }
            if (this.activeId === 'dance') {
                if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(key)) {
                    return this.triggerAction('dance');
                }
            } else if (this.activeId === 'unicorse') {
                if (['1', '2', '3', '4', '5'].includes(key)) return this.triggerAction('slot' + (Number(key) - 1));
                if (key === 'arrowleft' || key === 'a') return this.triggerAction('left');
                if (key === 'arrowright' || key === 'd') return this.triggerAction('right');
                if (key === ' ' || key === 'enter') return this.triggerAction('hit');
            } else if (this.activeId === 'floss') {
                if (key === 'arrowleft' || key === 'a') return this.triggerAction('left');
                if (key === 'arrowright' || key === 'd') return this.triggerAction('right');
                if (key === ' ') return this.triggerAction(this.instance.lastSwing === 'left' ? 'right' : 'left');
            } else if (this.activeId === 'bins') {
                if (key === '1' || key === 'arrowleft' || key === 'a') return this.triggerAction('bin0');
                if (key === '2' || key === 'arrowdown' || key === 's') return this.triggerAction('bin1');
                if (key === '3' || key === 'arrowright' || key === 'd') return this.triggerAction('bin2');
                if (key === ' ') return this.triggerAction('down');
            }
            return false;
        },

        step(dt) {
            if (!this.instance) return;
            const d = clamp(dt, 0, 0.05);
            if (this.phase === 'intro') {
                this.instance.time += d;
                this.instance.fx.update(d);
                return;
            }
            if (this.phase === 'done') {
                this.instance.time += d;
                this.instance.fx.update(d);
                return;
            }
            if (this.phase !== 'play') return;

            this.timeLeft -= d;
            this.instance.step(d, Math.max(0, this.timeLeft));
            this._updateHud();
            if (this.timeLeft <= 0) {
                this.finish();
            }
        },

        render() {
            const ctx = this._getCanvas();
            if (!ctx || !this.instance) return;
            ctx.clearRect(0, 0, W, H);
            this.instance.render(ctx, Math.max(0, this.timeLeft));
        },

        finish() {
            if (!this.instance || this.phase === 'done') return this.lastResult;
            this.phase = 'done';
            this.timeLeft = 0;
            const raw = this.instance.score || 0;
            const bonusStars = clamp(3 + Math.round(raw / 3), 3, 15);
            const bonusScore = bonusStars * 25;
            this.lastResult = {
                id: this.activeId,
                stars: bonusStars,
                score: bonusScore,
                skipped: false
            };
            this.instance.fx.spawnConfettiRain(55);
            Sfx.win();
            this._updateHud();
            this._showCard('done');
            this.render();
            return this.lastResult;
        },

        close(skip = false) {
            this._stopLoop();
            const id = this.activeId;
            const result = skip
                ? { id, stars: 0, score: 0, skipped: true }
                : (this.lastResult || { id, stars: 0, score: 0, skipped: false });
            const cb = this.opts && this.opts.onFinish;

            this.phase = 'closed';
            this.activeId = null;
            this.instance = null;
            this.opts = null;

            const screen = document.getElementById('minigame-screen');
            if (screen) screen.classList.add('hidden');
            document.body.classList.remove('mg-open');
            const card = document.getElementById('mg-card');
            if (card) card.classList.add('hidden');

            if (typeof cb === 'function') cb(result);
            return result;
        },

        _startLoop() {
            if (this.rafId !== null) return;
            this.lastT = 0;
            const tick = now => {
                if (!this.isOpen()) {
                    this.rafId = null;
                    return;
                }
                const dt = this.lastT ? Math.min(0.05, (now - this.lastT) / 1000) : 1 / 60;
                this.lastT = now;
                this.step(dt);
                this.render();
                this.rafId = requestAnimationFrame(tick);
            };
            this.rafId = requestAnimationFrame(tick);
        },

        _stopLoop() {
            if (this.rafId !== null) {
                cancelAnimationFrame(this.rafId);
                this.rafId = null;
            }
            this.lastT = 0;
        }
    };

    global.MiniGames = MiniGames;
    MiniGames.Sfx = Sfx; // esposto per i test audio
})(window);
