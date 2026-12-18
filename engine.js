/**
 * BLUEY: MUSICAL CHASE — Three.js 3D Cel-Shaded (Toon) Graphics Engine
 * Styled after Bluey: The Videogame:
 * - Persistent WebGLRenderer with 3-band toon shading & inverted-hull cartoon outlines
 * - Articulated 3D Bluey, Bingo, Bandit & Chilli rigs (arms, legs, wagging tails, blink, scared mode, 5 costumes)
 * - Brisbane 3D backyard diorama: sunlit stepping stones, raised cedar verandah + Kiwi rug, Queenslander gate,
 *   instanced 3-tier blooming hedges, perimeter fence, Queenslander house, purple Jacarandas, Keepy Uppy balloon & gnome
 * - Firefly Night lantern PointLight, verandah fairy lights, 3D stars/xylophones/pavlova, 3D particles & popups
 */
(function (global) {
    'use strict';

    const THREE = global.THREE;
    const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
    const lerp = (a, b, t) => a + (b - a) * t;

    function lerpAngle(a, b, t) {
        let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
        if (diff < -Math.PI) diff += Math.PI * 2;
        return a + diff * t;
    }

    // --- 1. PALETTE COMPATIBLE WITH GAME & PARTICLES ---
    const Palette = {
        Bluey: { main: '#6CA6DF', dark: '#315C96', belly: '#BBE0FA', outline: '#2D5283' },
        Bingo: { main: '#F2A157', dark: '#C85B27', belly: '#FFE3BF', outline: '#8F421A' },
        Bandit: { main: '#6B9ED3', dark: '#243957', belly: '#AED4F5', outline: '#233A59' },
        Chilli: { main: '#EB904B', dark: '#B64B21', belly: '#FFE0BD', outline: '#8D3D19' },
        Dot: { gold: '#FFD84D', outline: '#9B6216' },
        Xylophone: ['#FF7B7B', '#FFB15E', '#FFE266', '#7EE09B', '#7CC6FE'],
        Pavlova: { meringue: '#FFFBF2', kiwi: '#8CD457', berry: '#F25C69', plate: '#9BD1F2' },
        World: {
            grassLight: '#A8DC78',
            grassAlt: '#96CE66',
            pathWarm: '#EFE1BC',
            stoneA: '#E5D3A8',
            stoneB: '#DFCBA0',
            stoneEdge: 'rgba(138, 118, 86, 0.24)',
            woodBase: '#DFAC78',
            woodPlank: '#CF9660',
            fenceCream: '#FFF9EC',
            fenceShadow: '#CBBFA4'
        }
    };

    // --- 2. MENU 2D BUNDLED ASSET STORE + CHARACTER PREVIEW ---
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

        getImage(key) {
            this.init();
            return this.images[key] || null;
        }
    };
    AssetStore.init();

    function drawCostume2D(ctx, costume, s, isAdult, facing) {
        if (!costume || costume === 'none') return;
        const headY = isAdult ? -144 * s : -132 * s;
        const eyeY = isAdult ? -104 * s : -94 * s;
        ctx.save();
        ctx.scale(facing, 1);

        if (costume === 'party') {
            ctx.save();
            ctx.translate(2 * s, headY - 2 * s);
            ctx.rotate(0.14);
            ctx.fillStyle = '#FF6FAE';
            ctx.strokeStyle = '#AD2D68';
            ctx.lineWidth = 2.6 * s;
            ctx.beginPath();
            ctx.moveTo(-18 * s, 4 * s);
            ctx.lineTo(0, -34 * s);
            ctx.lineTo(18 * s, 4 * s);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#FFE066';
            ctx.beginPath();
            ctx.arc(-4 * s, -12 * s, 3.2 * s, 0, Math.PI * 2);
            ctx.arc(5 * s, -5 * s, 3 * s, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#7CE0FF';
            ctx.strokeStyle = '#2E7DA3';
            ctx.beginPath();
            ctx.arc(0, -36 * s, 6.5 * s, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        } else if (costume === 'crown') {
            ctx.save();
            ctx.translate(2 * s, headY);
            ctx.fillStyle = '#FFD94A';
            ctx.strokeStyle = '#B57B14';
            ctx.lineWidth = 2.6 * s;
            ctx.beginPath();
            ctx.moveTo(-22 * s, 4 * s);
            ctx.lineTo(-24 * s, -22 * s);
            ctx.lineTo(-9 * s, -8 * s);
            ctx.lineTo(0, -28 * s);
            ctx.lineTo(9 * s, -8 * s);
            ctx.lineTo(24 * s, -22 * s);
            ctx.lineTo(22 * s, 4 * s);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#FF5C8D';
            ctx.beginPath();
            ctx.arc(0, -7 * s, 4 * s, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#6BD4FF';
            ctx.beginPath();
            ctx.arc(-13 * s, -5 * s, 3 * s, 0, Math.PI * 2);
            ctx.arc(13 * s, -5 * s, 3 * s, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        } else if (costume === 'shades') {
            ctx.save();
            ctx.translate(5 * s, eyeY);
            ctx.fillStyle = '#1E2D3F';
            ctx.strokeStyle = '#FFE066';
            ctx.lineWidth = 2.4 * s;
            ctx.beginPath();
            ctx.roundRect(-24 * s, -10 * s, 21 * s, 16 * s, 6 * s);
            ctx.roundRect(4 * s, -10 * s, 21 * s, 16 * s, 6 * s);
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(-3 * s, -3 * s);
            ctx.lineTo(4 * s, -3 * s);
            ctx.stroke();
            ctx.restore();
        } else if (costume === 'flowers') {
            const cols = ['#FF9BBF', '#FFE26A', '#C9A8F5', '#8BE0D2'];
            cols.forEach((col, i) => {
                const fx = (-21 + i * 14) * s;
                const fy = (headY + Math.abs(i - 1.5) * 3.5) * s;
                ctx.fillStyle = col;
                for (let p = 0; p < 5; p++) {
                    const a = (p / 5) * Math.PI * 2;
                    ctx.beginPath();
                    ctx.arc(fx + Math.cos(a) * 4.5 * s, fy + Math.sin(a) * 4.5 * s, 3.6 * s, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.fillStyle = '#FFF59D';
                ctx.beginPath();
                ctx.arc(fx, fy, 2.8 * s, 0, Math.PI * 2);
                ctx.fill();
            });
        } else if (costume === 'bow') {
            ctx.save();
            ctx.translate(-22 * s, headY - 4 * s);
            ctx.rotate(-0.26);
            ctx.fillStyle = '#FF74A4';
            ctx.strokeStyle = '#B83264';
            ctx.lineWidth = 2.4 * s;
            ctx.beginPath();
            ctx.ellipse(-10 * s, 0, 10 * s, 7.5 * s, -0.2, 0, Math.PI * 2);
            ctx.ellipse(10 * s, 0, 10 * s, 7.5 * s, 0.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#FFA8C7';
            ctx.beginPath();
            ctx.arc(0, 0, 5.2 * s, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }
        ctx.restore();
    }

    const CharacterRenderer = {
        drawHeeler(ctx, type, time, opts = {}) {
            const keyLower = (type || 'Bluey').toLowerCase();
            const isAdult = (keyLower === 'bandit' || keyLower === 'chilli');
            const isMoving = !!opts.isMoving;
            const facing = (opts.facing === -1) ? -1 : 1;
            const baseScale = opts.baseScale || 1;

            let frameKey = `${keyLower}_walk1`;
            const blinkMod = (time * 0.9) % 4.2;
            if (!isAdult && blinkMod > 4.02) {
                frameKey = `${keyLower}_blink`;
            } else if (isMoving && Math.floor(time * 7.5) % 2 === 1) {
                frameKey = `${keyLower}_walk2`;
            }

            const img = AssetStore.getImage(frameKey) || AssetStore.getImage(`${keyLower}_walk1`);
            const bounce = isMoving ? Math.abs(Math.sin(time * 8)) * 5 : Math.sin(time * 3) * 1.5;
            const squash = isMoving ? Math.sin(time * 16) * 0.035 : Math.sin(time * 3) * 0.015;

            ctx.save();
            ctx.fillStyle = 'rgba(42, 62, 34, 0.20)';
            ctx.beginPath();
            ctx.ellipse(0, 38 * baseScale, 32 * baseScale, 8 * baseScale, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.translate(0, 38 * baseScale - bounce * baseScale);
            if (img && img.complete && img.naturalWidth > 0) {
                ctx.save();
                ctx.scale(facing * (1 + squash * 0.65) * baseScale, (1 - squash) * baseScale);
                ctx.drawImage(img, -92.5, -185 * 0.875, 185, 185);
                ctx.restore();
            } else {
                const pal = Palette[type] || Palette.Bluey;
                ctx.fillStyle = pal.main;
                ctx.beginPath();
                ctx.roundRect(-26 * baseScale, -86 * baseScale, 52 * baseScale, 86 * baseScale, 18 * baseScale);
                ctx.fill();
            }
            const cosScale = baseScale * (keyLower === 'bingo' ? 0.64 : (isAdult ? 0.72 : 0.70));
            drawCostume2D(ctx, opts.costume, cosScale, isAdult, facing);
            ctx.restore();
        }
    };

    // --- 3. CAMERA CONTROLLER ---
    const CameraController = {
        x: 0,
        z: 0,
        zoom: 1,
        targetZoom: 1,
        shakeTime: 0,
        shakeIntensity: 0,
        shakeX: 0,
        shakeY: 0,

        init() {
            this.x = 0;
            this.z = 0;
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

        update(dt, player) {
            this.zoom = lerp(this.zoom, this.targetZoom, clamp(dt * 7, 0, 1));
            if (player) {
                const nx = clamp((player.x - 9) / 9, -1, 1);
                const nz = clamp((player.y - 6) / 6, -1, 1);
                this.x = lerp(this.x, nx * 0.42, clamp(dt * 4, 0, 1));
                this.z = lerp(this.z, nz * 0.28, clamp(dt * 4, 0, 1));
            }
            if (this.shakeTime > 0) {
                this.shakeTime -= dt;
                const amp = (this.shakeIntensity / 45) * clamp(this.shakeTime * 4, 0, 1);
                this.shakeX = (Math.random() - 0.5) * 2 * amp;
                this.shakeY = (Math.random() - 0.5) * 2 * amp;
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

    // --- 4. SHARED TOON SHADING RESOURCES ---
    const ToonKit = {
        gradientMap: null,
        glowTexture: null,
        kiwiTexture: null,

        getGradientMap() {
            if (this.gradientMap || !THREE) return this.gradientMap;
            const data = new Uint8Array([
                140, 140, 140, 255,
                215, 215, 215, 255,
                255, 255, 255, 255
            ]);
            const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
            tex.minFilter = THREE.NearestFilter;
            tex.magFilter = THREE.NearestFilter;
            tex.generateMipmaps = false;
            tex.needsUpdate = true;
            this.gradientMap = tex;
            return tex;
        },

        toonMat(colorHex, opts = {}) {
            return new THREE.MeshToonMaterial(Object.assign({
                color: colorHex,
                gradientMap: this.getGradientMap()
            }, opts));
        },

        outlineMat(colorHex) {
            return new THREE.MeshBasicMaterial({
                color: colorHex,
                side: THREE.BackSide
            });
        },

        addOutline(mesh, colorHex, scale = 1.055) {
            const out = new THREE.Mesh(mesh.geometry, this.outlineMat(colorHex));
            out.scale.setScalar(scale);
            mesh.add(out);
            return out;
        },

        getGlowTexture() {
            if (this.glowTexture || !THREE) return this.glowTexture;
            const c = document.createElement('canvas');
            c.width = 128;
            c.height = 128;
            const ctx = c.getContext('2d');
            const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
            g.addColorStop(0, 'rgba(255, 246, 175, 0.95)');
            g.addColorStop(0.5, 'rgba(255, 224, 115, 0.38)');
            g.addColorStop(1, 'rgba(255, 224, 115, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, 128, 128);
            const tex = new THREE.CanvasTexture(c);
            tex.encoding = THREE.sRGBEncoding;
            this.glowTexture = tex;
            return tex;
        },

        getKiwiRugTexture() {
            if (this.kiwiTexture || !THREE) return this.kiwiTexture;
            const c = document.createElement('canvas');
            c.width = 360;
            c.height = 240;
            const ctx = c.getContext('2d');
            const drawFallback = () => {
                ctx.clearRect(0, 0, 360, 240);
                for (let i = 0; i < 24; i++) {
                    const a = (i / 24) * Math.PI * 2;
                    ctx.fillStyle = '#FFF7E2';
                    ctx.beginPath();
                    ctx.arc(180 + Math.cos(a) * 150, 120 + Math.sin(a) * 90, 15, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.fillStyle = '#FFF7E2';
                ctx.beginPath();
                ctx.ellipse(180, 120, 150, 90, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#8CC5C2';
                ctx.beginPath();
                ctx.ellipse(180, 120, 126, 72, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#FFF9EA';
                ctx.beginPath();
                ctx.ellipse(180, 120, 102, 55, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#87B848';
                ctx.beginPath();
                ctx.ellipse(180, 120, 32, 28, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#E8F4AE';
                ctx.beginPath();
                ctx.ellipse(180, 120, 12, 10, 0, 0, Math.PI * 2);
                ctx.fill();
            };
            drawFallback();
            const tex = new THREE.CanvasTexture(c);
            tex.encoding = THREE.sRGBEncoding;
            const img = AssetStore.getImage('kiwi_rug');
            const applyImg = () => {
                if (img && img.complete && img.naturalWidth > 0) {
                    ctx.clearRect(0, 0, 360, 240);
                    ctx.drawImage(img, 0, 0, 360, 240);
                    tex.needsUpdate = true;
                }
            };
            if (img) {
                if (img.complete && img.naturalWidth > 0) applyImg();
                else img.addEventListener('load', applyImg, { once: true });
            }
            this.kiwiTexture = tex;
            return tex;
        }
    };

    // --- 5. BAKED BACKYARD GROUND TEXTURE ---
    function bakeGroundTexture(map) {
        const rows = map.length;
        const cols = map[0].length;
        const ts = 80;
        const w = cols * ts;
        const h = rows * ts;
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        const s = ts / 100;

        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#82C454');
        g.addColorStop(0.55, '#76B948');
        g.addColorStop(1, '#6BAD3F');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);

        // Soft dappled grass patches
        for (let i = 0; i < 16; i++) {
            const gx = ((i * 197 + 60) % (w - 120)) + 60;
            const gy = ((i * 149 + 50) % (h - 100)) + 50;
            ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 250, 200, 0.10)' : 'rgba(56, 108, 36, 0.10)';
            ctx.beginPath();
            ctx.ellipse(gx, gy, ts * 1.25, ts * 0.85, (i % 3) * 0.4, 0, Math.PI * 2);
            ctx.fill();
        }

        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                const t = map[y][x];
                const px = x * ts;
                const py = y * ts;
                const cx = px + ts / 2;
                const cy = py + ts / 2;

                if (t === 0 || t === 2 || t === 3 || t === 5) {
                    ctx.fillStyle = '#E5D3A3';
                    ctx.beginPath();
                    ctx.roundRect(px + 2 * s, py + 2 * s, ts - 4 * s, ts - 4 * s, 18 * s);
                    ctx.fill();

                    if (t !== 5) {
                        const stones = [
                            { dx: -21, dy: -21, rx: 19, ry: 15, rot: 0.12, col: '#D6C08F' },
                            { dx: 20, dy: -19, rx: 18, ry: 15, rot: -0.15, col: '#CEB684' },
                            { dx: -19, dy: 21, rx: 18, ry: 15, rot: -0.1, col: '#CEB684' },
                            { dx: 20, dy: 20, rx: 19, ry: 15, rot: 0.18, col: '#D6C08F' }
                        ];
                        const seed = (x * 17 + y * 31) % 7;
                        stones.forEach((st, idx) => {
                            const jx = ((seed + idx) % 3 - 1) * 2.2 * s;
                            const jy = ((seed * 2 + idx) % 3 - 1) * 2.2 * s;
                            ctx.fillStyle = st.col;
                            ctx.strokeStyle = Palette.World.stoneEdge;
                            ctx.lineWidth = 1.6 * s;
                            ctx.beginPath();
                            ctx.ellipse(cx + st.dx * s + jx, cy + st.dy * s + jy, st.rx * s, st.ry * s, st.rot, 0, Math.PI * 2);
                            ctx.fill();
                            ctx.stroke();
                        });
                    }
                } else if (t === 4) {
                    ctx.fillStyle = Palette.World.woodBase;
                    ctx.fillRect(px, py, ts, ts);
                }
            }
        }

        const tex = new THREE.CanvasTexture(c);
        tex.encoding = THREE.sRGBEncoding;
        tex.anisotropy = 4;
        return tex;
    }

    // --- 6. 3D ARTICULATED CEL-SHADED HEELER RIG ---
    function createRoundedLoafGeo(w, h, d, r, bevel = 0.05) {
        const hw = w / 2 - bevel;
        const hh = h / 2 - bevel;
        const rr = Math.min(r, hw * 0.9, hh * 0.9);
        const shape = new THREE.Shape();
        shape.moveTo(-hw + rr, -hh);
        shape.lineTo(hw - rr, -hh);
        shape.quadraticCurveTo(hw, -hh, hw, -hh + rr);
        shape.lineTo(hw, hh - rr);
        shape.quadraticCurveTo(hw, hh, hw - rr, hh);
        shape.lineTo(-hw + rr, hh);
        shape.quadraticCurveTo(-hw, hh, -hw, hh - rr);
        shape.lineTo(-hw, -hh + rr);
        shape.quadraticCurveTo(-hw, -hh, -hw + rr, -hh);

        const geo = new THREE.ExtrudeGeometry(shape, {
            depth: d - bevel * 2,
            bevelEnabled: true,
            bevelThickness: bevel,
            bevelSize: bevel,
            bevelSegments: 3,
            curveSegments: 8
        });
        geo.center();
        return geo;
    }

    function createCapsulePart(r, len, segs = 10) {
        if (THREE.CapsuleGeometry) {
            return new THREE.CapsuleGeometry(r, len, 4, segs);
        }
        return new THREE.CylinderGeometry(r, r, len + r * 2, segs);
    }

    const HEELER_CONFIGS = {
        bluey: {
            scale: 1.24, isAdult: false, isBroad: false,
            body: 0x5E9EE2, outline: 0x244675, patch: 0x2A528A,
            innerEar: 0xECC492, stripe: 0xA8D7FA, muzzle: 0xF5DAB0,
            belly: 0xAEDAF8, brow: 0xE8BE82, nose: 0x1A293F, feet: 0x89C1EE
        },
        bingo: {
            scale: 1.12, isAdult: false, isBroad: false,
            body: 0xEE9245, outline: 0x863B14, patch: 0xBF511E,
            innerEar: 0xFFDAA8, stripe: 0xFFF0CC, muzzle: 0xFFE9C4,
            belly: 0xFFDBAF, brow: 0xFFD79C, nose: 0x421F0D, feet: 0xFFE0B8
        },
        bandit: {
            scale: 1.40, isAdult: true, isBroad: true,
            body: 0x588EC9, outline: 0x1E3452, patch: 0x203350,
            innerEar: 0xE5BC84, stripe: null, muzzle: 0xEED5B0,
            belly: 0x9BC6EF, brow: 0xE0B070, nose: 0x162233, feet: 0x80B3E5,
            maskContinuous: true, hasBeard: true
        },
        chilli: {
            scale: 1.32, isAdult: true, isBroad: false,
            body: 0xE6813B, outline: 0x823613, patch: 0xAE431A,
            innerEar: 0xFFD3A0, stripe: 0xFFECC5, muzzle: 0xFBE4BF,
            belly: 0xFFD6AD, brow: 0xFFD5A0, nose: 0x421D0B, feet: 0xFBD8AE,
            hasLash: true
        }
    };

    function createHeelerRig(type) {
        const key = (type || 'bluey').toLowerCase();
        const cfg = HEELER_CONFIGS[key] || HEELER_CONFIGS.bluey;

        const root = new THREE.Group();
        const charPivot = new THREE.Group();
        charPivot.scale.setScalar(cfg.scale);
        root.add(charPivot);

        const bodyMat = ToonKit.toonMat(cfg.body);
        const patchMat = ToonKit.toonMat(cfg.patch);
        const bellyMat = ToonKit.toonMat(cfg.belly);
        const muzzleMat = ToonKit.toonMat(cfg.muzzle);
        const innerEarMat = ToonKit.toonMat(cfg.innerEar);
        const feetMat = ToonKit.toonMat(cfg.feet);
        const browMat = ToonKit.toonMat(cfg.brow);
        const noseMat = ToonKit.toonMat(cfg.nose);
        const outlineMainMat = ToonKit.outlineMat(cfg.outline);

        // Shared terrified palette for Bandit & Chilli when Power Mode is active
        const scaredBodyMat = ToonKit.toonMat(0x88C2F4);
        const scaredPatchMat = ToonKit.toonMat(0x497FB8);
        const scaredBellyMat = ToonKit.toonMat(0xD8EEFF);
        const scaredMuzzleMat = ToonKit.toonMat(0xEAF5FF);
        const scaredOutlineMat = ToonKit.outlineMat(0x285685);

        const flashWhiteMat = ToonKit.toonMat(0xF3FAFF);

        const swappable = []; // { mesh, normal, scared }
        const outlineList = []; // { mesh, normalColor, scaredColor }
        const trackMat = (mesh, normalMat, scaredMat) => {
            swappable.push({ mesh, normal: normalMat, scared: scaredMat });
        };

        const bw = cfg.isBroad ? 0.54 : 0.48;
        const bh = cfg.isAdult ? 0.72 : 0.64;
        const bd = cfg.isBroad ? 0.40 : 0.36;

        // Torso & Head Loaf (centered vertically so feet touch y = 0)
        const bodyCenterY = 0.16 + bh / 2;
        const loafGeo = createRoundedLoafGeo(bw, bh, bd, 0.15, 0.05);
        const torsoMesh = new THREE.Mesh(loafGeo, bodyMat);
        torsoMesh.position.set(0, bodyCenterY, 0);
        torsoMesh.castShadow = true;
        torsoMesh.receiveShadow = true;
        const torsoOut = new THREE.Mesh(loafGeo, outlineMainMat);
        torsoOut.scale.setScalar(1.06);
        torsoMesh.add(torsoOut);
        charPivot.add(torsoMesh);
        trackMat(torsoMesh, bodyMat, scaredBodyMat);
        outlineList.push({ mesh: torsoOut, normal: cfg.outline, scared: 0x285685 });

        // Belly oval patch on front face (+Z)
        const bellyGeo = new THREE.SphereGeometry(bw * 0.33, 12, 10);
        const bellyMesh = new THREE.Mesh(bellyGeo, bellyMat);
        bellyMesh.scale.set(1.0, 1.25, 0.25);
        bellyMesh.position.set(0, bodyCenterY - bh * 0.18, bd * 0.46);
        charPivot.add(bellyMesh);
        trackMat(bellyMesh, bellyMat, scaredBellyMat);

        // Back / Hip / Shoulder spots
        const spotGeo = new THREE.SphereGeometry(0.11, 10, 8);
        const backSpot = new THREE.Mesh(spotGeo, patchMat);
        backSpot.scale.set(1.3, 1.5, 0.5);
        backSpot.position.set(-bw * 0.22, bodyCenterY - 0.04, -bd * 0.46);
        charPivot.add(backSpot);
        trackMat(backSpot, patchMat, scaredPatchMat);

        const sideSpot = new THREE.Mesh(spotGeo, patchMat);
        sideSpot.scale.set(0.55, 1.35, 1.0);
        sideSpot.position.set(bw * 0.47, bodyCenterY - 0.08, 0.02);
        charPivot.add(sideSpot);
        trackMat(sideSpot, patchMat, scaredPatchMat);

        // Face Group (Head top anchor for costumes & expressions)
        const headY = bodyCenterY + bh * 0.20;
        const headGroup = new THREE.Group();
        headGroup.position.set(0, headY, 0);
        charPivot.add(headGroup);

        const headTopLocal = bh * 0.30;
        const frontZ = bd * 0.50;

        // Ears (Two pointed rounded-tip 3D cones/prisms)
        const earGeo = new THREE.ConeGeometry(0.105, 0.27, 8);
        const earInGeo = new THREE.ConeGeometry(0.06, 0.18, 8);
        [-1, 1].forEach(side => {
            const earPivot = new THREE.Group();
            earPivot.position.set(side * (bw * 0.32), headTopLocal + 0.09, 0.0);
            earPivot.rotation.z = -side * 0.08;

            const outer = new THREE.Mesh(earGeo, patchMat);
            outer.scale.set(1.0, 1.0, 0.62);
            outer.castShadow = true;
            const eOut = new THREE.Mesh(earGeo, outlineMainMat);
            eOut.scale.setScalar(1.09);
            outer.add(eOut);
            trackMat(outer, patchMat, scaredPatchMat);
            outlineList.push({ mesh: eOut, normal: cfg.outline, scared: 0x285685 });

            const inner = new THREE.Mesh(earInGeo, innerEarMat);
            inner.scale.set(1.0, 1.0, 0.5);
            inner.position.set(0, -0.02, 0.036);
            trackMat(inner, innerEarMat, scaredBellyMat);

            earPivot.add(outer, inner);
            headGroup.add(earPivot);
        });

        // Eye Patches or Continuous Mask (Bandit)
        if (cfg.maskContinuous) {
            const maskGeo = createRoundedLoafGeo(bw * 0.98, 0.18, 0.06, 0.06, 0.015);
            const maskMesh = new THREE.Mesh(maskGeo, patchMat);
            maskMesh.position.set(0, 0.04, frontZ - 0.012);
            headGroup.add(maskMesh);
            trackMat(maskMesh, patchMat, scaredPatchMat);
        } else {
            const epGeo = new THREE.SphereGeometry(0.105, 10, 8);
            [-1, 1].forEach(side => {
                const ep = new THREE.Mesh(epGeo, patchMat);
                ep.scale.set(1.15, 1.25, 0.28);
                ep.position.set(side * 0.135, 0.04, frontZ - 0.01);
                headGroup.add(ep);
                trackMat(ep, patchMat, scaredPatchMat);
            });
            // Iconic vertical pale forehead stripe
            if (cfg.stripe) {
                const stripeMat = ToonKit.toonMat(cfg.stripe);
                const stripeGeo = new THREE.BoxGeometry(0.065, 0.20, 0.035);
                const stripeMesh = new THREE.Mesh(stripeGeo, stripeMat);
                stripeMesh.position.set(0, 0.11, frontZ - 0.004);
                headGroup.add(stripeMesh);
                trackMat(stripeMesh, stripeMat, scaredBellyMat);
            }
        }

        // Large White Vertical Oval Eyes + Solid Dark Pupils + Blink Eyelids
        const whiteMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF });
        const pupilMat = new THREE.MeshBasicMaterial({ color: 0x131F2E });
        const scleraGeo = new THREE.SphereGeometry(0.066, 10, 8);
        const pupilGeo = new THREE.SphereGeometry(0.034, 8, 8);
        const eyelids = [];
        const eyeX = 0.095;
        const eyeY = 0.04;
        [-1, 1].forEach(side => {
            const eyeGrp = new THREE.Group();
            eyeGrp.position.set(side * eyeX, eyeY, frontZ + 0.014);

            const sclera = new THREE.Mesh(scleraGeo, whiteMat);
            sclera.scale.set(0.95, 1.38, 0.35);
            const pupil = new THREE.Mesh(pupilGeo, pupilMat);
            pupil.scale.set(0.88, 1.35, 0.45);
            pupil.position.set(side * -0.008, 0, 0.018);

            const lid = new THREE.Mesh(scleraGeo, bodyMat);
            lid.scale.set(1.04, 1.42, 0.42);
            lid.position.set(0, 0, 0.008);
            lid.visible = false;
            trackMat(lid, bodyMat, scaredBodyMat);
            eyelids.push(lid);

            eyeGrp.add(sclera, pupil, lid);
            headGroup.add(eyeGrp);
        });

        // Floating Bean Eyebrows
        const browGeo = new THREE.SphereGeometry(0.045, 8, 6);
        const leftBrow = new THREE.Mesh(browGeo, browMat);
        leftBrow.scale.set(1.3, 0.62, 0.5);
        leftBrow.position.set(-eyeX - 0.01, eyeY + 0.125, frontZ + 0.025);
        leftBrow.rotation.z = 0.14;
        const rightBrow = new THREE.Mesh(browGeo, browMat);
        rightBrow.scale.set(1.3, 0.62, 0.5);
        rightBrow.position.set(eyeX + 0.01, eyeY + 0.125, frontZ + 0.025);
        rightBrow.rotation.z = -0.14;
        headGroup.add(leftBrow, rightBrow);
        trackMat(leftBrow, browMat, scaredBellyMat);
        trackMat(rightBrow, browMat, scaredBellyMat);

        // Protruding Honey-Cream Muzzle + Chin Beard (Bandit) + Nose + Happy/Scared Mouth
        const muzzleGeo = createRoundedLoafGeo(0.28, 0.16, 0.16, 0.07, 0.025);
        const muzzleMesh = new THREE.Mesh(muzzleGeo, muzzleMat);
        muzzleMesh.position.set(0, -0.085, frontZ + 0.055);
        headGroup.add(muzzleMesh);
        trackMat(muzzleMesh, muzzleMat, scaredMuzzleMat);

        if (cfg.hasBeard) {
            const beardMat = ToonKit.toonMat(0xCFD8E0);
            const beardGeo = new THREE.SphereGeometry(0.14, 10, 8);
            const beard = new THREE.Mesh(beardGeo, beardMat);
            beard.scale.set(1.12, 0.48, 0.72);
            beard.position.set(0, -0.155, frontZ + 0.035);
            headGroup.add(beard);
            trackMat(beard, beardMat, scaredBellyMat);
        }

        const noseGeo = new THREE.SphereGeometry(0.044, 10, 8);
        const noseMesh = new THREE.Mesh(noseGeo, noseMat);
        noseMesh.scale.set(1.25, 0.9, 0.8);
        noseMesh.position.set(0, -0.038, frontZ + 0.14);
        headGroup.add(noseMesh);

        // Happy smile vs frightened wavy mouth
        const mouthHappy = new THREE.Group();
        const smileMesh = new THREE.Mesh(
            new THREE.TorusGeometry(0.055, 0.015, 6, 12, Math.PI),
            new THREE.MeshBasicMaterial({ color: 0x5A212B })
        );
        smileMesh.rotation.z = Math.PI;
        smileMesh.position.set(0, -0.095, frontZ + 0.132);
        const tongue = new THREE.Mesh(
            new THREE.SphereGeometry(0.028, 8, 6),
            new THREE.MeshBasicMaterial({ color: 0xF48FB1 })
        );
        tongue.scale.set(1.1, 0.7, 0.4);
        tongue.position.set(0, -0.125, frontZ + 0.135);
        mouthHappy.add(smileMesh, tongue);
        headGroup.add(mouthHappy);

        const mouthScared = new THREE.Mesh(
            new THREE.TorusGeometry(0.042, 0.015, 6, 10),
            new THREE.MeshBasicMaterial({ color: 0x1E3B61 })
        );
        mouthScared.scale.set(1.25, 0.78, 0.5);
        mouthScared.position.set(0, -0.11, frontZ + 0.136);
        mouthScared.visible = false;
        headGroup.add(mouthScared);

        // Costume anchor group on head
        const costumeGroup = new THREE.Group();
        costumeGroup.position.set(0, headTopLocal + 0.02, 0);
        headGroup.add(costumeGroup);

        // Articulated Arms
        const armGeo = createCapsulePart(0.058, 0.14, 8);
        const handGeo = new THREE.SphereGeometry(0.068, 8, 8);
        const buildArm = (side) => {
            const pivot = new THREE.Group();
            pivot.position.set(side * (bw * 0.54), bodyCenterY + 0.02, 0);
            const arm = new THREE.Mesh(armGeo, bodyMat);
            arm.position.set(0, -0.10, 0);
            arm.castShadow = true;
            const hand = new THREE.Mesh(handGeo, feetMat);
            hand.position.set(0, -0.20, 0.01);
            trackMat(arm, bodyMat, scaredBodyMat);
            trackMat(hand, feetMat, scaredBellyMat);
            pivot.add(arm, hand);
            charPivot.add(pivot);
            return pivot;
        };
        const leftArm = buildArm(-1);
        const rightArm = buildArm(1);

        // Articulated Legs & Feet (y = 0 grounded)
        const legGeo = createCapsulePart(0.068, 0.10, 8);
        const footGeo = new THREE.SphereGeometry(0.088, 10, 8);
        const buildLeg = (side) => {
            const pivot = new THREE.Group();
            pivot.position.set(side * (bw * 0.25), 0.17, 0);
            const leg = new THREE.Mesh(legGeo, bodyMat);
            leg.position.set(0, -0.07, 0);
            leg.castShadow = true;
            const foot = new THREE.Mesh(footGeo, feetMat);
            foot.scale.set(0.95, 0.62, 1.38);
            foot.position.set(0, -0.13, 0.035);
            foot.castShadow = true;
            trackMat(leg, bodyMat, scaredBodyMat);
            trackMat(foot, feetMat, scaredBellyMat);
            pivot.add(leg, foot);
            charPivot.add(pivot);
            return pivot;
        };
        const leftLeg = buildLeg(-1);
        const rightLeg = buildLeg(1);

        // Wagging Two-Tone Tail
        const tailPivot = new THREE.Group();
        tailPivot.position.set(0, 0.22, -bd * 0.45);
        const tailMesh = new THREE.Mesh(createCapsulePart(0.048, 0.18, 8), bodyMat);
        tailMesh.position.set(0, 0.09, -0.10);
        tailMesh.rotation.x = -0.85;
        const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 8), patchMat);
        tailTip.position.set(0, 0.17, -0.19);
        trackMat(tailMesh, bodyMat, scaredBodyMat);
        trackMat(tailTip, patchMat, scaredPatchMat);
        tailPivot.add(tailMesh, tailTip);
        charPivot.add(tailPivot);

        return {
            root,
            charPivot,
            headGroup,
            eyelids,
            leftBrow,
            rightBrow,
            mouthHappy,
            mouthScared,
            leftArm,
            rightArm,
            leftLeg,
            rightLeg,
            tailPivot,
            costumeGroup,
            eyeLevelY: eyeY,
            frontZ,
            swappable,
            outlineList,
            flashWhiteMat,
            scaredBodyMat,
            scaredOutline: 0x285685,
            currentCostume: null,
            currentYaw: 0.22,
            baseScale: cfg.scale,
            isAdult: cfg.isAdult,
            dispose() {
                root.traverse(obj => {
                    if (obj.geometry) obj.geometry.dispose();
                });
            }
        };
    }

    function apply3DCostume(rig, costume) {
        if (rig.currentCostume === costume) return;
        rig.currentCostume = costume;
        while (rig.costumeGroup.children.length > 0) {
            const ch = rig.costumeGroup.remove(rig.costumeGroup.children[0]) && null;
        }
        rig.costumeGroup.clear();
        if (!costume || costume === 'none') return;

        if (costume === 'party') {
            const g = new THREE.Group();
            const cone = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.30, 12), ToonKit.toonMat(0xFF6FAE));
            cone.position.y = 0.15;
            const pom = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), ToonKit.toonMat(0x7CE0FF));
            pom.position.y = 0.31;
            g.add(cone, pom);
            g.rotation.z = -0.14;
            rig.costumeGroup.add(g);
        } else if (costume === 'crown') {
            const g = new THREE.Group();
            const gold = ToonKit.toonMat(0xFFD94A);
            const band = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.15, 0.08, 12), gold);
            band.position.y = 0.04;
            g.add(band);
            for (let i = 0; i < 5; i++) {
                const a = (i / 5) * Math.PI * 2;
                const sp = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.11, 6), gold);
                sp.position.set(Math.cos(a) * 0.13, 0.12, Math.sin(a) * 0.13);
                g.add(sp);
            }
            const gem = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), new THREE.MeshBasicMaterial({ color: 0xFF4D88 }));
            gem.position.set(0, 0.05, 0.15);
            g.add(gem);
            rig.costumeGroup.add(g);
        } else if (costume === 'shades') {
            const g = new THREE.Group();
            const dark = new THREE.MeshBasicMaterial({ color: 0x162436 });
            const rim = ToonKit.toonMat(0xFFE066);
            // Relative to headGroup eye height
            const dy = rig.eyeLevelY - (rig.isAdult ? 0.216 : 0.192);
            const dz = rig.frontZ + 0.048;
            [-1, 1].forEach(side => {
                const l = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.095, 0.03), dark);
                l.position.set(side * 0.095, dy, dz);
                const r = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.11, 0.022), rim);
                r.position.set(side * 0.095, dy, dz - 0.004);
                g.add(r, l);
            });
            const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.026, 0.026), rim);
            bridge.position.set(0, dy + 0.015, dz);
            g.add(bridge);
            rig.costumeGroup.add(g);
        } else if (costume === 'flowers') {
            const cols = [0xFF9BBF, 0xFFE26A, 0xC9A8F5, 0x8BE0D2, 0xFF9BBF, 0xFFE26A];
            const flGeo = new THREE.SphereGeometry(0.045, 8, 6);
            cols.forEach((c, i) => {
                const a = (i / cols.length) * Math.PI * 2;
                const fl = new THREE.Mesh(flGeo, ToonKit.toonMat(c));
                fl.position.set(Math.cos(a) * 0.18, 0.02, Math.sin(a) * 0.14);
                rig.costumeGroup.add(fl);
            });
        } else if (costume === 'bow') {
            const g = new THREE.Group();
            const pink = ToonKit.toonMat(0xFF74A4);
            const wGeo = new THREE.SphereGeometry(0.072, 8, 6);
            const l = new THREE.Mesh(wGeo, pink);
            l.scale.set(1.2, 0.75, 0.5);
            l.position.set(-0.06, 0, 0);
            const r = new THREE.Mesh(wGeo, pink);
            r.scale.set(1.2, 0.75, 0.5);
            r.position.set(0.06, 0, 0);
            const c = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), ToonKit.toonMat(0xFFA8C7));
            g.add(l, r, c);
            g.position.set(-0.14, 0.08, 0.06);
            g.rotation.z = 0.25;
            rig.costumeGroup.add(g);
        }
    }

    // --- 7. COLLECTIBLE 3D MESH BUILDERS ---
    function createStarGeometry() {
        const shape = new THREE.Shape();
        const outer = 0.24;
        const inner = 0.115;
        for (let i = 0; i < 10; i++) {
            const r = (i % 2 === 0) ? outer : inner;
            const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
            const x = Math.cos(a) * r;
            const y = Math.sin(a) * r;
            if (i === 0) shape.moveTo(x, y);
            else shape.lineTo(x, y);
        }
        shape.closePath();
        const geo = new THREE.ExtrudeGeometry(shape, {
            depth: 0.07,
            bevelEnabled: true,
            bevelThickness: 0.025,
            bevelSize: 0.022,
            bevelSegments: 2
        });
        geo.center();
        return geo;
    }

    function createXylophoneGroup() {
        const grp = new THREE.Group();
        const frameMat = ToonKit.toonMat(0xE8BC80);
        const railL = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.07), frameMat);
        railL.position.set(0, 0.04, 0.16);
        const railR = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.07), frameMat);
        railR.position.set(0, 0.04, -0.16);
        grp.add(railL, railR);

        const cols = [0xFF7B7B, 0xFFB15E, 0xFFE266, 0x7EE09B, 0x7CC6FE];
        cols.forEach((c, i) => {
            const barLen = 0.42 - i * 0.032;
            const bar = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.045, barLen), ToonKit.toonMat(c));
            bar.position.set(-0.20 + i * 0.10, 0.09, 0);
            bar.castShadow = true;
            grp.add(bar);
        });

        const glow = new THREE.Mesh(
            new THREE.PlaneGeometry(0.95, 0.95),
            new THREE.MeshBasicMaterial({
                map: ToonKit.getGlowTexture(),
                transparent: true,
                depthWrite: false,
                blending: THREE.AdditiveBlending
            })
        );
        glow.rotation.x = -Math.PI / 2;
        glow.position.y = -0.22;
        grp.add(glow);
        grp.userData.glow = glow;
        return grp;
    }

    function createPavlovaGroup() {
        const grp = new THREE.Group();
        const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.04, 16), ToonKit.toonMat(0x9BD1F2));
        plate.position.y = 0.02;
        plate.castShadow = true;
        const meringue = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), ToonKit.toonMat(0xFFFBF2));
        meringue.scale.set(1.05, 0.65, 1.05);
        meringue.position.y = 0.14;
        meringue.castShadow = true;
        grp.add(plate, meringue);

        const kiwi = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 10), ToonKit.toonMat(0x8CD457));
        kiwi.position.set(-0.08, 0.28, 0.04);
        kiwi.rotation.z = 0.2;
        const berry1 = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), ToonKit.toonMat(0xF25C69));
        berry1.position.set(0.09, 0.29, -0.02);
        const berry2 = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), ToonKit.toonMat(0x4669B8));
        berry2.position.set(0.01, 0.29, 0.11);
        grp.add(kiwi, berry1, berry2);
        return grp;
    }

    // --- 8. 3D PARTICLES, BILLBOARD POPUPS & POWER FROST ---
    const ParticleFX = {
        scene: null,
        list: [],
        ambient: [],
        popups: [],
        ambientReady: false,
        sharedSphereGeo: null,
        sharedPlaneGeo: null,

        init(scene) {
            this.scene = scene;
            this.list = [];
            this.ambient = [];
            this.popups = [];
            this.ambientReady = false;
            if (!this.sharedSphereGeo && THREE) {
                this.sharedSphereGeo = new THREE.SphereGeometry(0.07, 6, 6);
                this.sharedPlaneGeo = new THREE.PlaneGeometry(0.14, 0.09);
            }
        },

        toWorld(px, py, ts = 150) {
            return { x: px / ts - 9.5, z: py / ts - 6.5 };
        },

        makeTextSprite(text, bgFill, strokeCol, textCol, fontSize = 36, isBubble = false) {
            const c = document.createElement('canvas');
            c.width = 360;
            c.height = 96;
            const ctx = c.getContext('2d');
            ctx.font = `700 ${fontSize}px Fredoka, Nunito, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            if (isBubble) {
                const tw = Math.min(310, Math.max(130, ctx.measureText(text).width + 44));
                ctx.fillStyle = '#FFFDF6';
                ctx.strokeStyle = '#3D6BA3';
                ctx.lineWidth = 6;
                ctx.beginPath();
                ctx.roundRect(180 - tw / 2, 16, tw, 64, 32);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#2B4E84';
                ctx.fillText(text, 180, 49);
            } else {
                ctx.lineWidth = 10;
                ctx.lineJoin = 'round';
                ctx.strokeStyle = strokeCol || '#FFFFFF';
                ctx.strokeText(text, 180, 48);
                ctx.fillStyle = textCol || bgFill || '#1565C0';
                ctx.fillText(text, 180, 48);
            }
            const tex = new THREE.CanvasTexture(c);
            tex.encoding = THREE.sRGBEncoding;
            const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
            const sp = new THREE.Sprite(mat);
            sp.scale.set(2.35, 0.63, 1);
            sp.renderOrder = 20;
            return { sp, tex, mat };
        },

        spawnDust(px, py) {
            if (!this.scene || !THREE) return;
            const { x, z } = this.toWorld(px, py);
            for (let i = 0; i < 2; i++) {
                const mat = new THREE.MeshBasicMaterial({ color: 0xF5EBD6, transparent: true, opacity: 0.75 });
                const mesh = new THREE.Mesh(this.sharedSphereGeo, mat);
                mesh.position.set(x + (Math.random() - 0.5) * 0.25, 0.08, z + (Math.random() - 0.5) * 0.16);
                mesh.scale.setScalar(0.8);
                this.scene.add(mesh);
                this.list.push({
                    mesh, mat,
                    vx: (Math.random() - 0.5) * 0.4,
                    vy: 0.45 + Math.random() * 0.25,
                    vz: (Math.random() - 0.5) * 0.3,
                    life: 0.38, maxLife: 0.38, grow: 1.3
                });
            }
        },

        spawnBurst(px, py, colors, kind = 'burst') {
            if (!this.scene || !THREE) return;
            const { x, z } = this.toWorld(px, py);
            const cols = (colors && colors.length) ? colors : ['#FFD54F', '#FFFFFF'];
            const count = kind === 'sparkle' ? 10 : 7;
            for (let i = 0; i < count; i++) {
                const col = cols[i % cols.length];
                const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.95 });
                const mesh = new THREE.Mesh(this.sharedSphereGeo, mat);
                mesh.position.set(x, 0.35, z);
                const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
                const spd = 1.1 + Math.random() * 1.2;
                this.scene.add(mesh);
                this.list.push({
                    mesh, mat,
                    vx: Math.cos(a) * spd,
                    vy: 1.4 + Math.random() * 1.0,
                    vz: Math.sin(a) * spd,
                    gravity: 3.6,
                    life: 0.48, maxLife: 0.48
                });
            }
        },

        spawnConfetti(px, py, count = 35, spread = 1) {
            if (!this.scene || !THREE) return;
            const { x, z } = this.toWorld(px, py);
            const cols = [0x6CA6DF, 0xF2A157, 0xFFE066, 0xFF7EB6, 0x7EE09B, 0xB892FF];
            const lim = Math.min(count, 40);
            for (let i = 0; i < lim; i++) {
                const mat = new THREE.MeshBasicMaterial({
                    color: cols[i % cols.length],
                    side: THREE.DoubleSide,
                    transparent: true,
                    opacity: 1
                });
                const mesh = new THREE.Mesh(this.sharedPlaneGeo, mat);
                mesh.position.set(x + (Math.random() - 0.5) * 0.5, 0.5, z + (Math.random() - 0.5) * 0.4);
                const a = Math.random() * Math.PI * 2;
                const spd = (1.2 + Math.random() * 2.2) * spread;
                this.scene.add(mesh);
                this.list.push({
                    mesh, mat,
                    vx: Math.cos(a) * spd,
                    vy: 3.2 + Math.random() * 2.4,
                    vz: Math.sin(a) * spd,
                    gravity: 4.5,
                    spin: (Math.random() - 0.5) * 9,
                    life: 1.45, maxLife: 1.45
                });
            }
        },

        spawnPopup(px, py, text, color = '#1565C0') {
            if (!this.scene || !THREE) return;
            const { x, z } = this.toWorld(px, py);
            const { sp, tex, mat } = this.makeTextSprite(text, null, '#FFFFFF', color, 38, false);
            sp.position.set(x, 1.15, z);
            this.scene.add(sp);
            this.popups.push({ sp, tex, mat, vy: 1.1, life: 0.9, maxLife: 0.9 });
        },

        spawnEmote(px, py, text) {
            if (!this.scene || !THREE) return;
            const { x, z } = this.toWorld(px, py);
            const { sp, tex, mat } = this.makeTextSprite(text, null, null, null, 34, true);
            sp.position.set(clamp(x, -7.8, 7.8), 1.55, clamp(z, -5.2, 5.2));
            this.scene.add(sp);
            this.popups.push({ sp, tex, mat, vy: 0.65, life: 1.4, maxLife: 1.4 });
        },

        setupAmbient(world) {
            if (!this.scene || !THREE || this.ambientReady) return;
            this.ambientReady = true;
            const fireflies = world && world.fireflies ? world.fireflies : 0;
            for (let i = 0; i < fireflies; i++) {
                const mat = new THREE.SpriteMaterial({
                    map: ToonKit.getGlowTexture(),
                    color: 0xFFE66D,
                    transparent: true,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false
                });
                const sp = new THREE.Sprite(mat);
                sp.scale.setScalar(0.55 + Math.random() * 0.35);
                sp.position.set((Math.random() - 0.5) * 18, 0.5 + Math.random() * 1.4, (Math.random() - 0.5) * 12);
                this.scene.add(sp);
                this.ambient.push({
                    kind: 'firefly',
                    mesh: sp, mat,
                    phase: Math.random() * 6.28,
                    vx: (Math.random() - 0.5) * 0.7,
                    vz: (Math.random() - 0.5) * 0.6
                });
            }
            const amb = world && world.ambient ? world.ambient : null;
            if (amb && amb.count > 0) {
                for (let i = 0; i < Math.min(amb.count, 18); i++) {
                    const mat = new THREE.MeshBasicMaterial({
                        color: amb.colors[i % amb.colors.length],
                        side: THREE.DoubleSide,
                        transparent: true,
                        opacity: 0.72
                    });
                    const mesh = new THREE.Mesh(this.sharedPlaneGeo, mat);
                    mesh.scale.setScalar(0.75 * (amb.size || 1));
                    mesh.position.set((Math.random() - 0.5) * 19, 1.2 + Math.random() * 2.5, (Math.random() - 0.5) * 13);
                    this.scene.add(mesh);
                    this.ambient.push({
                        kind: 'petal',
                        mesh, mat,
                        phase: Math.random() * 6.28,
                        vx: 0.35 + Math.random() * 0.4,
                        vy: -(0.35 + Math.random() * 0.3),
                        vz: 0.15 + Math.random() * 0.2
                    });
                }
            }
        },

        update(dt, world) {
            if (!this.scene) return;
            this.setupAmbient(world);

            for (let i = 0; i < this.ambient.length; i++) {
                const a = this.ambient[i];
                a.phase += dt * 3;
                a.mesh.position.x += a.vx * dt + Math.sin(a.phase) * 0.15 * dt;
                a.mesh.position.z += (a.vz || 0) * dt + Math.cos(a.phase) * 0.12 * dt;
                if (a.kind === 'firefly') {
                    a.mesh.position.y = clamp(a.mesh.position.y + Math.sin(a.phase) * 0.25 * dt, 0.35, 2.1);
                    a.mat.opacity = 0.45 + 0.5 * (0.5 + 0.5 * Math.sin(a.phase * 1.5));
                    if (a.mesh.position.x > 9.5) a.mesh.position.x = -9.5;
                    if (a.mesh.position.x < -9.5) a.mesh.position.x = 9.5;
                    if (a.mesh.position.z > 6.5) a.mesh.position.z = -6.5;
                    if (a.mesh.position.z < -6.5) a.mesh.position.z = 6.5;
                } else {
                    a.mesh.position.y += a.vy * dt;
                    a.mesh.rotation.x += dt * 1.6;
                    a.mesh.rotation.y += dt * 1.2;
                    if (a.mesh.position.y < 0.05) {
                        a.mesh.position.y = 3.6;
                        a.mesh.position.x = (Math.random() - 0.5) * 19;
                        a.mesh.position.z = (Math.random() - 0.5) * 13;
                    }
                }
            }

            for (let i = this.list.length - 1; i >= 0; i--) {
                const p = this.list[i];
                p.life -= dt;
                if (p.life <= 0) {
                    this.scene.remove(p.mesh);
                    p.mat.dispose();
                    this.list.splice(i, 1);
                    continue;
                }
                if (p.gravity) p.vy -= p.gravity * dt;
                p.mesh.position.x += p.vx * dt;
                p.mesh.position.y = Math.max(0.04, p.mesh.position.y + p.vy * dt);
                p.mesh.position.z += p.vz * dt;
                if (p.spin) {
                    p.mesh.rotation.x += p.spin * dt;
                    p.mesh.rotation.z += p.spin * 0.7 * dt;
                }
                if (p.grow) p.mesh.scale.setScalar(0.8 + (1 - p.life / p.maxLife) * p.grow);
                p.mat.opacity = clamp(p.life / p.maxLife, 0, 1);
            }

            for (let i = this.popups.length - 1; i >= 0; i--) {
                const p = this.popups[i];
                p.life -= dt;
                if (p.life <= 0) {
                    this.scene.remove(p.sp);
                    p.mat.dispose();
                    p.tex.dispose();
                    this.popups.splice(i, 1);
                    continue;
                }
                p.sp.position.y += p.vy * dt;
                p.mat.opacity = clamp(p.life / (p.maxLife * 0.4), 0, 1);
            }
        }
    };

    // --- 9. MAIN THREE.JS 3D GFX ENGINE ---
    const GfxEngine = {
        Palette,
        camera: CameraController,
        particles: ParticleFX,
        characters: CharacterRenderer,

        renderer: null,
        canvas: null,
        scene: null,
        cam: null,
        hudScene: null,
        hudCam: null,
        frostBorderMesh: null,

        world: null,
        map: null,
        tileSize: 150,

        levelGroup: null,
        groundTexture: null,
        playerLight: null,
        fairyBulbs: [],
        balloonGroup: null,
        warpSprites: [],

        starInstanced: null,
        starCapacity: 160,
        dummy: null,

        xyloPool: [],
        pavlovaMesh: null,
        playerRig: null,
        enemyRigs: [],

        ensureRenderer(canvas) {
            if (!THREE) return false;
            if (this.renderer && this.canvas === canvas) return true;
            if (this.renderer) {
                this.renderer.dispose();
                this.renderer = null;
            }
            this.canvas = canvas;
            this.renderer = new THREE.WebGLRenderer({
                canvas,
                antialias: true,
                alpha: false,
                preserveDrawingBuffer: true,
                powerPreference: 'high-performance'
            });
            this.renderer.setPixelRatio(1);
            this.renderer.setSize(1368, 936, false);
            this.renderer.shadowMap.enabled = true;
            this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
            this.renderer.outputEncoding = THREE.sRGBEncoding;

            this.cam = new THREE.PerspectiveCamera(38, 1368 / 936, 0.5, 95);
            this.dummy = new THREE.Object3D();

            // Lightweight ortho frost overlay scene for Power Mode
            this.hudScene = new THREE.Scene();
            this.hudCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
            const frostMat = new THREE.MeshBasicMaterial({
                color: 0x80D8FF,
                transparent: true,
                opacity: 0,
                depthTest: false
            });
            // Thin icy frame built from 4 edge bars
            const frameGrp = new THREE.Group();
            const topB = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.055), frostMat);
            topB.position.set(0, 0.972, 0);
            const botB = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.055), frostMat);
            botB.position.set(0, -0.972, 0);
            const leftB = new THREE.Mesh(new THREE.PlaneGeometry(0.036, 2), frostMat);
            leftB.position.set(-0.982, 0, 0);
            const rightB = new THREE.Mesh(new THREE.PlaneGeometry(0.036, 2), frostMat);
            rightB.position.set(0.982, 0, 0);
            frameGrp.add(topB, botB, leftB, rightB);
            frameGrp.userData.mat = frostMat;
            this.frostBorderMesh = frameGrp;
            this.hudScene.add(frameGrp);
            return true;
        },

        clearLevelScene() {
            if (this.groundTexture) {
                this.groundTexture.dispose();
                this.groundTexture = null;
            }
            if (this.levelGroup && this.scene) {
                this.scene.remove(this.levelGroup);
                this.levelGroup.traverse(obj => {
                    if (obj.geometry) obj.geometry.dispose();
                    if (obj.material) {
                        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                        mats.forEach(m => {
                            if (m.map && m.map !== ToonKit.kiwiTexture && m.map !== ToonKit.glowTexture && m.map !== ToonKit.gradientMap) {
                                m.map.dispose();
                            }
                            m.dispose();
                        });
                    }
                });
            }
            this.xyloPool = [];
            this.fairyBulbs = [];
            this.warpSprites = [];
            this.enemyRigs = [];
            this.playerRig = null;
            this.pavlovaMesh = null;
            this.starInstanced = null;
            this.playerLight = null;
            this.balloonGroup = null;
        },

        buildBackyardScenery(map, world) {
            const g = this.levelGroup;
            const isNight = !!(world && world.night);

            // Extended Brisbane meadow lawn beneath & beyond maze
            const outerGrass = new THREE.Mesh(
                new THREE.PlaneGeometry(46, 34),
                ToonKit.toonMat(isNight ? 0x2F4C2C : 0x6EB347)
            );
            outerGrass.rotation.x = -Math.PI / 2;
            outerGrass.position.y = -0.025;
            outerGrass.receiveShadow = true;
            g.add(outerGrass);

            // Playable 19x13 court ground plane
            this.groundTexture = bakeGroundTexture(map);
            const courtMat = new THREE.MeshToonMaterial({
                map: this.groundTexture,
                gradientMap: ToonKit.getGradientMap()
            });
            const court = new THREE.Mesh(new THREE.PlaneGeometry(19, 13), courtMat);
            court.rotation.x = -Math.PI / 2;
            court.position.set(0, 0, 0);
            court.receiveShadow = true;
            g.add(court);

            // Center Raised Honey-Cedar Cubby Verandah + Kiwi Playmat Rug (x=8..10, y=5..6 -> center (0, -0.5))
            const deck = new THREE.Mesh(
                new THREE.BoxGeometry(3.04, 0.12, 2.04),
                ToonKit.toonMat(0xCC915A)
            );
            deck.position.set(0, 0.06, -0.5);
            deck.receiveShadow = true;
            deck.castShadow = true;
            g.add(deck);

            const rugPlane = new THREE.Mesh(
                new THREE.PlaneGeometry(2.55, 1.65),
                new THREE.MeshBasicMaterial({
                    map: ToonKit.getKiwiRugTexture(),
                    transparent: true
                })
            );
            rugPlane.rotation.x = -Math.PI / 2;
            rugPlane.position.set(0, 0.126, -0.5);
            g.add(rugPlane);

            // Cream Queenslander Cubby Gate at (x=9, y=4) -> (0, 0, -2)
            const gateGrp = new THREE.Group();
            gateGrp.position.set(0, 0, -2);
            const postMat = ToonKit.toonMat(0xB87E48);
            const slatMat = ToonKit.toonMat(0xFAF2DE);
            [-0.42, 0.42].forEach(gx => {
                const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.68, 0.11), postMat);
                post.position.set(gx, 0.34, 0);
                post.castShadow = true;
                gateGrp.add(post);
            });
            [0.24, 0.46].forEach(ry => {
                const rail = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.07, 0.06), slatMat);
                rail.position.set(0, ry, 0);
                gateGrp.add(rail);
            });
            for (let i = 0; i < 4; i++) {
                const slat = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.50, 0.065), slatMat);
                slat.position.set(-0.24 + i * 0.16, 0.32, 0);
                slat.castShadow = true;
                gateGrp.add(slat);
            }
            const latch = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), ToonKit.toonMat(0xF5B92C));
            latch.position.set(0.32, 0.36, 0.06);
            gateGrp.add(latch);
            g.add(gateGrp);

            // Instanced 3D Layered Hedges for '#' tiles (2 organic puffs + blossom per tile)
            const hedgeTiles = [];
            for (let y = 0; y < map.length; y++) {
                for (let x = 0; x < map[0].length; x++) {
                    if (map[y][x] === 1) hedgeTiles.push({ x, y, wx: x - 9, wz: y - 6 });
                }
            }
            const nH = hedgeTiles.length;
            const boxGeo = new THREE.BoxGeometry(0.98, 0.16, 0.98);
            const bushBaseGeo = new THREE.DodecahedronGeometry(0.50, 1);
            const bushTopGeo = new THREE.DodecahedronGeometry(0.36, 1);
            const blossomGeo = new THREE.SphereGeometry(0.072, 6, 5);

            const woodInst = new THREE.InstancedMesh(boxGeo, ToonKit.toonMat(0x9E6436), nH);
            const leafMidInst = new THREE.InstancedMesh(bushBaseGeo, ToonKit.toonMat(0x46923B), nH);
            const leafTopInst = new THREE.InstancedMesh(bushTopGeo, ToonKit.toonMat(0x64B54C), nH * 2);
            const flowerInst = new THREE.InstancedMesh(blossomGeo, ToonKit.toonMat(0xF27CA8), nH);

            woodInst.receiveShadow = true;
            leafMidInst.castShadow = true;
            leafMidInst.receiveShadow = true;
            leafTopInst.castShadow = true;

            hedgeTiles.forEach((ht, idx) => {
                const seed = (ht.x * 13 + ht.y * 29) % 11;
                this.dummy.position.set(ht.wx, 0.08, ht.wz);
                this.dummy.rotation.set(0, 0, 0);
                this.dummy.scale.set(1, 1, 1);
                this.dummy.updateMatrix();
                woodInst.setMatrixAt(idx, this.dummy.matrix);

                this.dummy.position.set(ht.wx, 0.38, ht.wz);
                this.dummy.rotation.set(0, seed * 0.55, 0);
                const sv = 1.0 + ((seed % 5) - 2) * 0.03;
                this.dummy.scale.set(1.12 * sv, 0.72 * sv, 1.12 * sv);
                this.dummy.updateMatrix();
                leafMidInst.setMatrixAt(idx, this.dummy.matrix);

                // Two overlapping crown puffs per bush so walls look leafy & continuous
                this.dummy.position.set(ht.wx - 0.14 + ((seed % 3) - 1) * 0.05, 0.55, ht.wz + ((seed % 2) - 0.5) * 0.08);
                this.dummy.rotation.set(0, seed * 0.9, 0);
                this.dummy.scale.set(1.02 * sv, 0.68 * sv, 0.98 * sv);
                this.dummy.updateMatrix();
                leafTopInst.setMatrixAt(idx * 2, this.dummy.matrix);

                this.dummy.position.set(ht.wx + 0.15 + ((seed % 3) - 1) * 0.04, 0.52, ht.wz - ((seed % 2) - 0.5) * 0.08);
                this.dummy.rotation.set(0, seed * 1.4, 0);
                this.dummy.scale.set(0.96 * sv, 0.65 * sv, 1.02 * sv);
                this.dummy.updateMatrix();
                leafTopInst.setMatrixAt(idx * 2 + 1, this.dummy.matrix);

                this.dummy.position.set(ht.wx + ((seed % 3) - 1) * 0.18, 0.74, ht.wz + (((seed + 2) % 3) - 1) * 0.15);
                this.dummy.rotation.set(0, 0, 0);
                this.dummy.scale.setScalar((seed % 2 === 0) ? 1.0 : 0.72);
                this.dummy.updateMatrix();
                flowerInst.setMatrixAt(idx, this.dummy.matrix);
            });
            [woodInst, leafMidInst, leafTopInst, flowerInst].forEach(im => {
                im.instanceMatrix.needsUpdate = true;
                g.add(im);
            });

            // Cream North Backyard Fence outside playable boundary (z = -6.85)
            const fenceMat = ToonKit.toonMat(0xFAF2DE);
            const railBack = new THREE.Mesh(new THREE.BoxGeometry(20.5, 0.09, 0.08), fenceMat);
            railBack.position.set(0, 0.54, -6.85);
            g.add(railBack);
            const railBot = new THREE.Mesh(new THREE.BoxGeometry(20.5, 0.09, 0.08), fenceMat);
            railBot.position.set(0, 0.26, -6.85);
            g.add(railBot);
            for (let fx = -9.6; fx <= 9.6; fx += 0.6) {
                const post = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.76, 0.08), fenceMat);
                post.position.set(fx, 0.38, -6.85);
                g.add(post);
            }

            // Stylized Miniature Heeler Queenslander House (top-right backdrop z = -8.4, x = 5.4)
            const house = new THREE.Group();
            house.position.set(5.4, 0, -8.5);
            const walls = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.05, 1.6), ToonKit.toonMat(0xF5E3BA));
            walls.position.y = 0.52;
            walls.castShadow = true;
            // Triangular prism gable roof rotated cleanly along X
            const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 3.55, 3), ToonKit.toonMat(0x5B748B));
            roof.rotation.z = Math.PI / 2;
            roof.rotation.x = Math.PI / 6;
            roof.position.y = 1.42;
            roof.scale.set(1.0, 1.0, 0.75);
            const winMat = new THREE.MeshBasicMaterial({ color: isNight ? 0xFFE680 : 0x8ED5F5 });
            [-0.88, 0.88].forEach(wx => {
                const win = new THREE.Mesh(new THREE.PlaneGeometry(0.50, 0.42), winMat);
                win.position.set(wx, 0.62, 0.81);
                house.add(win);
            });
            const door = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.68, 0.08), ToonKit.toonMat(0xD88948));
            door.position.set(0, 0.38, 0.80);
            house.add(walls, roof, door);
            g.add(house);

            // Blooming Purple Jacaranda Trees framing top corners cleanly
            [[-10.2, -7.1], [10.2, -6.9]].forEach(([tx, tz]) => {
                const tree = new THREE.Group();
                tree.position.set(tx, 0, tz);
                const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.25, 8), ToonKit.toonMat(0x7D5439));
                trunk.position.y = 0.62;
                trunk.castShadow = true;
                tree.add(trunk);
                const jacCols = [0xA067CE, 0xB882DF, 0x9158BF];
                [[0, 1.5, 0, 0.76], [-0.4, 1.32, 0.18, 0.56], [0.42, 1.35, -0.14, 0.58]].forEach(([cx, cy, cz, cr], idx) => {
                    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 1), ToonKit.toonMat(jacCols[idx]));
                    puff.position.set(cx, cy, cz);
                    puff.castShadow = true;
                    tree.add(puff);
                });
                g.add(tree);
            });

            // Keepy Uppy Red Balloon + Garden Gnome at back edge
            const balloon = new THREE.Group();
            balloon.position.set(8.6, 0, -6.95);
            const strMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.25, 5), new THREE.MeshBasicMaterial({ color: 0xFFFFFF }));
            strMesh.position.y = 0.62;
            const bBall = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), ToonKit.toonMat(0xF25C69));
            bBall.scale.set(0.95, 1.15, 0.95);
            bBall.position.y = 1.38;
            bBall.castShadow = true;
            balloon.add(strMesh, bBall);
            this.balloonGroup = balloon;
            g.add(balloon);

            const gnome = new THREE.Group();
            gnome.position.set(-7.6, 0, -6.8);
            const gBody = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.20, 0.42, 8), ToonKit.toonMat(0x5289C7));
            gBody.position.y = 0.21;
            const gBeard = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), ToonKit.toonMat(0xFFF9EA));
            gBeard.position.set(0, 0.42, 0.05);
            const gHat = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.38, 8), ToonKit.toonMat(0xE85A5A));
            gHat.position.y = 0.66;
            gnome.add(gBody, gBeard, gHat);
            g.add(gnome);

            // Warp Tunnel Arrows (row 6 -> wz = 0)
            [-9.65, 9.65].forEach((ax, idx) => {
                const { sp } = ParticleFX.makeTextSprite(idx === 0 ? '◄' : '►', null, '#FFFDF5', '#E67E22', 52, false);
                sp.position.set(ax, 0.55, 0);
                sp.scale.set(1.2, 0.55, 1);
                g.add(sp);
                this.warpSprites.push(sp);
            });

            // Verandah Fairy Lights during Firefly Night
            if (isNight) {
                const bulbCols = [0xFFE082, 0xFF80AB, 0x80DEEA, 0xA5D6A7];
                [-1.55, 0.55].forEach((fz, rowIdx) => {
                    for (let i = 0; i <= 6; i++) {
                        const t = i / 6;
                        const bx = lerp(-1.55, 1.55, t);
                        const by = 0.95 - Math.sin(t * Math.PI) * 0.14;
                        const col = bulbCols[(i + rowIdx) % bulbCols.length];
                        const bMat = new THREE.MeshBasicMaterial({ color: col });
                        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), bMat);
                        bulb.position.set(bx, by, fz);
                        const glow = new THREE.Sprite(new THREE.SpriteMaterial({
                            map: ToonKit.getGlowTexture(),
                            color: col,
                            transparent: true,
                            blending: THREE.AdditiveBlending,
                            depthWrite: false
                        }));
                        glow.position.set(bx, by, fz);
                        glow.scale.setScalar(0.55);
                        g.add(bulb, glow);
                        this.fairyBulbs.push({ glow, phase: i * 1.1 + rowIdx });
                    }
                });
            }
        },

        setupLighting(world) {
            const g = this.levelGroup;
            const name = (world && world.name) || '';
            const isNight = !!(world && world.night);
            const isSunset = name.toLowerCase().includes('tramonto');
            const isSpring = name.toLowerCase().includes('primavera');

            if (isNight) {
                this.scene.background = new THREE.Color(0x1D285E);
                const hemi = new THREE.HemisphereLight(0x5269C9, 0x1E2F42, 0.45);
                const moon = new THREE.DirectionalLight(0xA4BAFF, 0.42);
                moon.position.set(8, 20, 10);
                moon.castShadow = true;
                moon.shadow.mapSize.set(1024, 1024);
                moon.shadow.camera.left = -13;
                moon.shadow.camera.right = 13;
                moon.shadow.camera.top = 11;
                moon.shadow.camera.bottom = -11;
                g.add(hemi, moon);

                const verandahLight = new THREE.PointLight(0xFFD88A, 0.75, 5.5, 1.6);
                verandahLight.position.set(0, 1.4, -0.5);
                g.add(verandahLight);

                this.playerLight = new THREE.PointLight(0xFFE494, 1.15, 6.8, 1.6);
                this.playerLight.position.set(0, 1.6, 5);
                g.add(this.playerLight);
            } else if (isSunset) {
                this.scene.background = new THREE.Color(0xE89B6E);
                const hemi = new THREE.HemisphereLight(0xFFD09C, 0x6B4F3E, 0.48);
                const sun = new THREE.DirectionalLight(0xFF9F58, 0.68);
                sun.position.set(13, 15, 9);
                sun.castShadow = true;
                sun.shadow.mapSize.set(1024, 1024);
                sun.shadow.camera.left = -13;
                sun.shadow.camera.right = 13;
                sun.shadow.camera.top = 11;
                sun.shadow.camera.bottom = -11;
                g.add(hemi, sun);
            } else if (isSpring) {
                this.scene.background = new THREE.Color(0x88CCF2);
                const hemi = new THREE.HemisphereLight(0xFFE4F0, 0x62A84C, 0.50);
                const sun = new THREE.DirectionalLight(0xFFF6EE, 0.62);
                sun.position.set(10, 21, 10);
                sun.castShadow = true;
                sun.shadow.mapSize.set(1024, 1024);
                sun.shadow.camera.left = -13;
                sun.shadow.camera.right = 13;
                sun.shadow.camera.top = 11;
                sun.shadow.camera.bottom = -11;
                g.add(hemi, sun);
            } else {
                this.scene.background = new THREE.Color(0x7EC8F2);
                const hemi = new THREE.HemisphereLight(0xBDE6FF, 0x5B9B42, 0.48);
                const sun = new THREE.DirectionalLight(0xFFF5D4, 0.62);
                sun.position.set(10, 22, 11);
                sun.castShadow = true;
                sun.shadow.mapSize.set(1024, 1024);
                sun.shadow.camera.left = -13;
                sun.shadow.camera.right = 13;
                sun.shadow.camera.top = 11;
                sun.shadow.camera.bottom = -11;
                g.add(hemi, sun);
            }
        },

        init(canvas, map, tileSize, world) {
            AssetStore.init();
            this.map = map;
            this.tileSize = tileSize || 150;
            this.world = world;
            this.camera.init();

            if (!this.ensureRenderer(canvas)) return;
            if (!this.scene) this.scene = new THREE.Scene();

            this.clearLevelScene();

            this.levelGroup = new THREE.Group();
            this.scene.add(this.levelGroup);

            this.setupLighting(world);
            this.buildBackyardScenery(map, world);

            // Pooled 3D Gold Stars (InstancedMesh up to 160 instances)
            const starGeo = createStarGeometry();
            const starMat = ToonKit.toonMat(0xFFBC1C);
            this.starInstanced = new THREE.InstancedMesh(starGeo, starMat, this.starCapacity);
            this.starInstanced.castShadow = true;
            this.starInstanced.count = 0;
            this.levelGroup.add(this.starInstanced);

            // Giant Pavlova (hidden until bonus.active)
            this.pavlovaMesh = createPavlovaGroup();
            this.pavlovaMesh.visible = false;
            this.levelGroup.add(this.pavlovaMesh);

            ParticleFX.init(this.levelGroup);
        },

        update(dt, state) {
            if (!state) return;
            this.camera.update(dt, state.player);
            ParticleFX.update(dt, this.world);
        },

        syncItems(state) {
            const time = state.time;
            let starIdx = 0;
            let xyloIdx = 0;

            for (let i = 0; i < state.items.length; i++) {
                const it = state.items[i];
                const wx = it.x - 9;
                const wz = it.y - 6;

                if (it.type === 'dot') {
                    if (starIdx < this.starCapacity) {
                        const bob = Math.sin(time * 4 + it.x * 0.7 + it.y * 0.5) * 0.05;
                        this.dummy.position.set(wx, 0.36 + bob, wz);
                        this.dummy.rotation.set(-0.62, Math.sin(time * 2.2 + it.x) * 0.32, 0);
                        this.dummy.scale.setScalar(1.06);
                        this.dummy.updateMatrix();
                        this.starInstanced.setMatrixAt(starIdx, this.dummy.matrix);
                        starIdx++;
                    }
                } else if (it.type === 'xylophone') {
                    while (this.xyloPool.length <= xyloIdx) {
                        const xm = createXylophoneGroup();
                        this.levelGroup.add(xm);
                        this.xyloPool.push(xm);
                    }
                    const xm = this.xyloPool[xyloIdx++];
                    xm.visible = true;
                    xm.position.set(wx, 0.28 + Math.sin(time * 4.5) * 0.06, wz);
                    xm.rotation.y = Math.sin(time * 2.2 + i) * 0.45 + 0.35;
                    xm.rotation.z = Math.sin(time * 3.5) * 0.08;
                    if (xm.userData.glow) {
                        xm.userData.glow.scale.setScalar(1 + Math.sin(time * 4.5) * 0.14);
                    }
                }
            }

            this.starInstanced.count = starIdx;
            this.starInstanced.instanceMatrix.needsUpdate = true;

            for (let i = xyloIdx; i < this.xyloPool.length; i++) {
                this.xyloPool[i].visible = false;
            }

            if (this.pavlovaMesh) {
                if (state.bonus && state.bonus.active) {
                    this.pavlovaMesh.visible = true;
                    this.pavlovaMesh.position.set(state.bonus.x - 9, 0.12 + Math.sin(time * 4) * 0.04, state.bonus.y - 6);
                    this.pavlovaMesh.rotation.y = time * 1.4;
                } else {
                    this.pavlovaMesh.visible = false;
                }
            }
        },

        animateRig(rig, entity, state, opts) {
            const time = state.time;
            const wx = entity.x - 9;
            const wz = entity.y - 6;
            const isFrightened = opts.mode === 'frightened';
            const isEaten = opts.mode === 'eaten';
            const isMoving = !!opts.isMoving;

            // Smooth facing rotation in 3D space (yaw 0 faces +Z toward camera)
            const dir = entity.dir || { x: opts.facing || 1, y: 0 };
            let targetYaw = (opts.facing === -1) ? -0.52 : 0.52;
            if (Math.abs(dir.x) > Math.abs(dir.y) && dir.x !== 0) {
                targetYaw = dir.x > 0 ? 0.55 : -0.55;
            } else if (dir.y !== 0) {
                targetYaw = dir.y > 0 ? 0.10 : (opts.facing === -1 ? -2.45 : 2.45);
            } else if (!isMoving) {
                targetYaw = opts.facing === -1 ? -0.32 : 0.32;
            }
            rig.currentYaw = lerpAngle(rig.currentYaw, targetYaw, 0.24);
            rig.root.rotation.y = rig.currentYaw;

            // Bounce & shiver
            const bounce = isMoving ? Math.abs(Math.sin(time * 9.5)) * 0.08 : Math.sin(time * 3) * 0.015;
            const jitterX = isFrightened ? Math.sin(time * 42) * 0.025 : 0;
            rig.root.position.set(wx + jitterX, bounce, wz);

            const sq = isMoving ? Math.sin(time * 19) * 0.045 : 0;
            rig.charPivot.scale.set(
                rig.baseScale * (1 + sq * 0.6),
                rig.baseScale * (1 - sq),
                rig.baseScale * (1 + sq * 0.6)
            );

            // Walk limbs & wagging tail
            const stride = isMoving ? Math.sin(time * 10) * 0.55 : 0;
            rig.leftLeg.rotation.x = stride;
            rig.rightLeg.rotation.x = -stride;
            rig.tailPivot.rotation.y = Math.sin(time * 11) * 0.42;

            if (isFrightened) {
                rig.leftArm.rotation.z = -2.45 + Math.sin(time * 20) * 0.18;
                rig.rightArm.rotation.z = 2.45 - Math.sin(time * 20) * 0.18;
                rig.leftBrow.rotation.z = -0.26;
                rig.rightBrow.rotation.z = 0.26;
            } else {
                rig.leftArm.rotation.x = -stride * 0.8;
                rig.rightArm.rotation.x = stride * 0.8;
                rig.leftArm.rotation.z = -0.22;
                rig.rightArm.rotation.z = 0.22;
                rig.leftBrow.rotation.z = 0.14;
                rig.rightBrow.rotation.z = -0.14;
            }

            // Natural eye blink
            const blinkOn = !isFrightened && ((time * 0.85) % 4.2 > 4.03);
            rig.eyelids.forEach(l => { l.visible = blinkOn; });

            rig.mouthHappy.visible = !isFrightened;
            rig.mouthScared.visible = isFrightened;

            // Materials swap (normal vs frightened vs flashing vs eaten)
            const flashWhite = opts.flashing && (Math.floor(time * 10) % 2 === 0);
            rig.swappable.forEach(entry => {
                if (flashWhite) entry.mesh.material = rig.flashWhiteMat;
                else entry.mesh.material = isFrightened ? entry.scared : entry.normal;
            });
            rig.outlineList.forEach(ol => {
                ol.mesh.material.color.setHex(isFrightened ? ol.scared : ol.normal);
            });

            // Translucent rush home when eaten
            const targetAlpha = (opts.invulnFlash) ? 0.45 : (isEaten ? 0.45 : 1.0);
            rig.root.traverse(obj => {
                if (obj.isMesh && obj.material) {
                    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                    mats.forEach(m => {
                        m.transparent = targetAlpha < 1;
                        m.opacity = targetAlpha;
                    });
                }
            });

            apply3DCostume(rig, opts.costume);
        },

        renderFrame(_ctx, state) {
            if (!state) return;
            if (!this.renderer) {
                const canvas = document.getElementById('gameCanvas');
                if (!canvas) return;
                this.init(canvas, state.map, state.tileSize, state.world);
            }

            const time = state.time;

            // Update 3D angled camera (tighter hero framing of the 19x13 garden)
            this.cam.fov = 37 / (this.camera.zoom || 1);
            this.cam.updateProjectionMatrix();
            this.cam.position.set(
                this.camera.x + this.camera.shakeX,
                19.4 + this.camera.shakeY,
                10.6 + this.camera.z
            );
            this.cam.lookAt(this.camera.x * 0.5, 0, -0.25 + this.camera.z * 0.5);

            // Night player lantern
            if (this.playerLight) {
                this.playerLight.position.set(state.player.x - 9, 1.55, state.player.y - 6);
            }
            for (let i = 0; i < this.fairyBulbs.length; i++) {
                const b = this.fairyBulbs[i];
                b.glow.material.opacity = 0.45 + 0.45 * Math.sin(time * 4 + b.phase);
            }
            if (this.balloonGroup) {
                this.balloonGroup.rotation.z = Math.sin(time * 2.1) * 0.08;
                this.balloonGroup.position.y = Math.sin(time * 2.6) * 0.07;
            }
            for (let i = 0; i < this.warpSprites.length; i++) {
                this.warpSprites[i].material.opacity = 0.65 + Math.sin(time * 5) * 0.28;
            }

            // Collectibles
            this.syncItems(state);

            // Player rig
            if (!this.playerRig) {
                this.playerRig = createHeelerRig(state.playerChar);
                this.levelGroup.add(this.playerRig.root);
            }
            this.animateRig(this.playerRig, state.player, state, {
                facing: state.player.facing,
                isMoving: !!state.player.isMoving,
                costume: state.costume,
                mode: 'normal',
                invulnFlash: state.invuln > 0 && Math.floor(time * 10) % 2 === 0
            });

            // Enemy rigs
            while (this.enemyRigs.length < state.enemies.length) {
                const en = state.enemies[this.enemyRigs.length];
                const rig = createHeelerRig(en.type);
                this.levelGroup.add(rig.root);
                this.enemyRigs.push(rig);
            }
            for (let i = 0; i < this.enemyRigs.length; i++) {
                const rig = this.enemyRigs[i];
                if (i >= state.enemies.length) {
                    rig.root.visible = false;
                    continue;
                }
                rig.root.visible = true;
                const en = state.enemies[i];
                this.animateRig(rig, en, state, {
                    facing: en.facing,
                    isMoving: en.state !== 'inHouse',
                    costume: null,
                    mode: en.mode || 'normal',
                    flashing: state.powerTimer > 0 && state.powerTimer <= 2.0
                });
            }

            this.renderer.autoClear = true;
            this.renderer.render(this.scene, this.cam);

            // Power Mode frosty edge glow overlay
            if (state.powerTimer > 0 && this.frostBorderMesh) {
                const ratio = clamp(state.powerTimer / (state.powerDuration || 7), 0, 1);
                this.frostBorderMesh.userData.mat.opacity = clamp(ratio * 1.4, 0, 0.52);
                this.renderer.autoClear = false;
                this.renderer.clearDepth();
                this.renderer.render(this.hudScene, this.hudCam);
                this.renderer.autoClear = true;
            }
        },

        // --- 10. ANIMATED MENU BACKDROP (2D Canvas) ---
        renderMenuBackground(ctx, w, h, time) {
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';

            const bg = AssetStore.getImage('menu_bg');
            if (bg && bg.complete && bg.naturalWidth > 0) {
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

            ctx.save();
            ctx.translate(w * 0.125, h * 0.16);
            ctx.rotate(time * 0.12);
            ctx.fillStyle = 'rgba(255, 252, 210, 0.14)';
            for (let i = 0; i < 8; i++) {
                ctx.rotate((Math.PI * 2) / 8);
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(-18, -170);
                ctx.lineTo(18, -170);
                ctx.closePath();
                ctx.fill();
            }
            ctx.restore();

            ctx.save();
            for (let i = 0; i < 10; i++) {
                const px = ((w * 0.18 + time * (18 + i * 2.5) + i * 95) % (w + 40)) - 20;
                const py = ((h * 0.52 + time * (10 + (i % 3) * 5) + i * 52) % (h + 30)) - 15;
                ctx.save();
                ctx.translate(px, py);
                ctx.rotate(time * 1.4 + i);
                ctx.fillStyle = i % 2 === 0 ? 'rgba(205, 160, 240, 0.8)' : 'rgba(224, 190, 250, 0.72)';
                ctx.beginPath();
                ctx.ellipse(0, 0, 5.5, 3.2, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
            ctx.restore();
        }
    };

    global.GfxEngine = GfxEngine;
})(typeof window !== 'undefined' ? window : globalThis);
