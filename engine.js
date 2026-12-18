/**
 * BLUEY: MUSICAL CHASE — Ultra-HD 2.5D Cartoon Graphics Engine
 * 4-neighbor autotiled 2.5D hedges with blossoms & backyard props,
 * illustrated flagstones with AO & cast shadows, cubby deck with woven rug,
 * TV-show-grade cel-shaded Bluey, Bingo, Bandit & Chilli,
 * detailed collectibles, particles, Camera2D & Brisbane LightingFX.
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
            let rad = r;
            if (w < 2 * rad) rad = w / 2;
            if (h < 2 * rad) rad = h / 2;
            ctx.moveTo(x + rad, y);
            ctx.arcTo(x + w, y, x + w, y + h, rad);
            ctx.arcTo(x + w, y + h, x, y + h, rad);
            ctx.arcTo(x, y + h, x, y, rad);
            ctx.arcTo(x, y, x + w, y, rad);
            ctx.closePath();
        }
    }

    function customRoundRectPath(ctx, x, y, w, h, tl, tr, br, bl) {
        ctx.beginPath();
        ctx.moveTo(x + tl, y);
        ctx.lineTo(x + w - tr, y);
        if (tr > 0) ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
        else ctx.lineTo(x + w, y);
        ctx.lineTo(x + w, y + h - br);
        if (br > 0) ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
        else ctx.lineTo(x + w, y + h);
        ctx.lineTo(x + bl, y + h);
        if (bl > 0) ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
        else ctx.lineTo(x, y + h);
        ctx.lineTo(x, y + tl);
        if (tl > 0) ctx.quadraticCurveTo(x, y, x + tl, y);
        else ctx.lineTo(x, y);
        ctx.closePath();
    }

    function fillRoundRect(ctx, x, y, w, h, r, color, strokeColor, lineWidth) {
        roundRectPath(ctx, x, y, w, h, r);
        ctx.fillStyle = color;
        ctx.fill();
        if (strokeColor && lineWidth > 0) {
            ctx.strokeStyle = strokeColor;
            ctx.lineWidth = lineWidth;
            ctx.stroke();
        }
    }

    function fillCircle(ctx, x, y, r, color, strokeColor, lineWidth) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        if (strokeColor && lineWidth > 0) {
            ctx.strokeStyle = strokeColor;
            ctx.lineWidth = lineWidth;
            ctx.stroke();
        }
    }

    // --- 1. PALETTE ---
    const Palette = {
        Bluey: {
            skin: '#9AC0E8',
            spot: '#4C8CD2',
            dark: '#2B4B79',
            light: '#D8EEFB',
            muzzle: '#F6E4B5',
            nose: '#1E2D3F',
            innerEar: '#F4D5B8',
            iris: '#5C4033',
            outline: '#1D3557',
            highlight: 'rgba(255, 255, 255, 0.30)',
            scale: 1.0
        },
        Bingo: {
            skin: '#E8A375',
            spot: '#D66E38',
            dark: '#9A4617',
            light: '#FFF6D9',
            muzzle: '#FCE8C5',
            nose: '#3E1C14',
            innerEar: '#F7C8A0',
            iris: '#5C4033',
            blush: 'rgba(255, 138, 128, 0.45)',
            outline: '#5C2B0E',
            highlight: 'rgba(255, 255, 255, 0.32)',
            scale: 0.92
        },
        Bandit: {
            skin: '#9AC0E8',
            spot: '#2B4B79',
            dark: '#2B4B79',
            light: '#D8EEFB',
            mask: '#1E2D3F',
            muzzle: '#F6E4B5',
            nose: '#1E2D3F',
            innerEar: '#E2C3A6',
            iris: '#4E342E',
            outline: '#152438',
            highlight: 'rgba(255, 255, 255, 0.24)',
            scale: 1.12
        },
        Chilli: {
            skin: '#E07A47',
            spot: '#B84A27',
            dark: '#8C3216',
            light: '#FFE7C2',
            muzzle: '#FCE3BE',
            nose: '#3A1910',
            innerEar: '#F5C49E',
            iris: '#5D4037',
            blush: 'rgba(255, 138, 128, 0.30)',
            outline: '#4E1D0C',
            highlight: 'rgba(255, 255, 255, 0.28)',
            scale: 1.06
        },
        World: {
            sandLight: '#F8EBD0',
            sandMid: '#EDD7AC',
            stoneVariants: ['#F7E9CA', '#F1DFB9', '#EAD4A6', '#F4E3BF'],
            mortar: 'rgba(176, 146, 98, 0.42)',
            stoneBevel: 'rgba(255, 255, 255, 0.55)',
            grassUnder: '#689F38',
            castShadow: 'rgba(34, 48, 20, 0.24)',
            aoEdge: 'rgba(42, 62, 24, 0.16)',
            deck: '#D7A86E',
            deckLight: '#E3B982',
            deckLine: '#A6753E',
            gate: '#8D6E63',
            gateHighlight: '#D7CCC8',
            edgingWood: '#8D6E63',
            edgingDark: '#5D4037',
            hedgeBase: '#1B5E20',
            hedgeBody: '#2E7D32',
            hedgeMid: '#388E3C',
            hedgeTop: '#4CAF50',
            hedgeLight: '#66BB6A',
            hedgeLime: '#81C784',
            hedgeRim: 'rgba(225, 255, 195, 0.48)',
            blossoms: ['#FF80AB', '#FFE082', '#CE93D8', '#FFFFFF']
        },
        Dot: {
            goldTop: '#FFE082',
            goldBottom: '#FFB300',
            rim: '#D84315',
            shine: '#FFFFFF',
            sprinkles: ['#FF5252', '#40C4FF', '#69F0AE', '#FF80AB']
        },
        Pavlova: {
            base: '#FFFFFF',
            shade: '#EDE7E3',
            cream: '#F8BBD0',
            kiwi: '#C0CA33',
            kiwiRim: '#827717',
            strawberry: '#FF5252',
            strawberryDark: '#B71C1C',
            blueberry: '#5C6BC0',
            mint: '#43A047'
        },
        Xylophone: ['#F44336', '#FF9800', '#FFEB3B', '#4CAF50', '#2196F3', '#9C27B0']
    };

    // --- 2. CAMERA 2D ---
    const Camera2D = {
        x: 0,
        y: 0,
        zoom: 1.035,
        targetZoom: 1.035,
        minZoom: 1.035,
        shakeTime: 0,
        shakeDuration: 0,
        shakeIntensity: 0,

        reset() {
            this.x = 0;
            this.y = 0;
            this.zoom = 1.075;
            this.targetZoom = 1.035;
            this.shakeTime = 0;
            this.shakeDuration = 0;
            this.shakeIntensity = 0;
        },

        shake(intensity, duration) {
            this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
            this.shakeDuration = Math.max(this.shakeDuration, duration);
            this.shakeTime = Math.max(this.shakeTime, duration);
        },

        pulseZoom(amount) {
            this.zoom = clamp(this.zoom + amount, this.minZoom, 1.12);
        },

        update(dt, playerPxX, playerPxY, worldW, worldH) {
            this.zoom = lerp(this.zoom, this.targetZoom, Math.min(1, dt * 4.5));
            const effectiveZoom = Math.max(this.minZoom, this.zoom);

            const normX = clamp((playerPxX - worldW / 2) / (worldW / 2), -1, 1);
            const normY = clamp((playerPxY - worldH / 2) / (worldH / 2), -1, 1);

            const maxPanX = Math.max(0, (worldW - worldW / effectiveZoom) / 2);
            const maxPanY = Math.max(0, (worldH - worldH / effectiveZoom) / 2);

            const lean = 24 * (worldW / 2850);
            const targetX = clamp(normX * lean, -maxPanX, maxPanX);
            const targetY = clamp(normY * lean, -maxPanY, maxPanY);

            this.x = clamp(lerp(this.x, targetX, Math.min(1, dt * 5)), -maxPanX, maxPanX);
            this.y = clamp(lerp(this.y, targetY, Math.min(1, dt * 5)), -maxPanY, maxPanY);

            if (this.shakeTime > 0) {
                this.shakeTime = Math.max(0, this.shakeTime - dt);
                if (this.shakeTime === 0) {
                    this.shakeIntensity = 0;
                    this.shakeDuration = 0;
                }
            }
        },

        apply(ctx, w, h) {
            let sx = 0;
            let sy = 0;
            if (this.shakeTime > 0 && this.shakeDuration > 0) {
                const decay = this.shakeTime / this.shakeDuration;
                const mag = this.shakeIntensity * decay * (w / 1900);
                sx = (Math.random() * 2 - 1) * mag;
                sy = (Math.random() * 2 - 1) * mag;
            }
            ctx.save();
            ctx.translate(w / 2 + sx, h / 2 + sy);
            ctx.scale(this.zoom, this.zoom);
            ctx.translate(-w / 2 - this.x, -h / 2 - this.y);
        }
    };

    // --- 3. TEXTURE BAKER (Offscreen Ultra-HD Flagstones, Rug, & Autotiled 2.5D Hedges) ---
    const TextureBaker = {
        lawnCanvas: null,
        rowHedgeCanvases: [],
        extraTop: 28,

        bakeLawn(map, tileSize) {
            const rows = map.length;
            const cols = map[0].length;
            const w = cols * tileSize;
            const h = rows * tileSize;
            const s = tileSize / 100;

            const c = document.createElement('canvas');
            c.width = w;
            c.height = h;
            const ctx = c.getContext('2d');
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';

            // Base sandstone pathway gradient
            const grad = ctx.createLinearGradient(0, 0, w * 0.45, h);
            grad.addColorStop(0, Palette.World.sandLight);
            grad.addColorStop(1, Palette.World.sandMid);
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, w, h);

            // Walkable flagstones, grass beds under hedges, and wooden cubby deck
            for (let y = 0; y < rows; y++) {
                for (let x = 0; x < cols; x++) {
                    const px = x * tileSize;
                    const py = y * tileSize;
                    const cell = map[y][x];

                    if (cell === 1) {
                        ctx.fillStyle = Palette.World.grassUnder;
                        ctx.fillRect(px, py, tileSize, tileSize);
                    } else if (cell === 4) {
                        // Timber cubby verandah deck planks
                        ctx.fillStyle = Palette.World.deck;
                        ctx.fillRect(px, py, tileSize, tileSize);
                        const plankCount = 4;
                        const plankH = tileSize / plankCount;
                        for (let p = 0; p < plankCount; p++) {
                            const pyPlank = py + p * plankH;
                            if ((p + x) % 2 === 0) {
                                ctx.fillStyle = Palette.World.deckLight;
                                ctx.fillRect(px, pyPlank, tileSize, plankH);
                            }
                            // Plank seam
                            ctx.strokeStyle = Palette.World.deckLine;
                            ctx.lineWidth = 2.2 * s;
                            ctx.beginPath();
                            ctx.moveTo(px, pyPlank);
                            ctx.lineTo(px + tileSize, pyPlank);
                            ctx.stroke();

                            // Subtle wood grain & brass nail dots
                            ctx.strokeStyle = 'rgba(130, 82, 34, 0.16)';
                            ctx.lineWidth = 1.5 * s;
                            ctx.beginPath();
                            ctx.moveTo(px + 12 * s, pyPlank + plankH * 0.45);
                            ctx.quadraticCurveTo(px + tileSize * 0.5, pyPlank + plankH * 0.35, px + tileSize - 14 * s, pyPlank + plankH * 0.55);
                            ctx.stroke();

                            fillCircle(ctx, px + 8 * s, pyPlank + plankH * 0.5, 2.1 * s, '#8D6E63');
                            fillCircle(ctx, px + tileSize - 8 * s, pyPlank + plankH * 0.5, 2.1 * s, '#8D6E63');
                        }
                    } else if (cell === 5) {
                        // Slatted wooden garden gate threshold at (9, 4)
                        ctx.fillStyle = Palette.World.sandMid;
                        ctx.fillRect(px, py, tileSize, tileSize);
                        // Gate shadow
                        ctx.fillStyle = 'rgba(0,0,0,0.16)';
                        roundRectPath(ctx, px + 8 * s, py + tileSize * 0.42, tileSize - 16 * s, 26 * s, 6 * s);
                        ctx.fill();
                        // Gate horizontal rails
                        fillRoundRect(ctx, px + 6 * s, py + tileSize * 0.32, tileSize - 12 * s, 10 * s, 4 * s, Palette.World.gate, '#4E342E', 2 * s);
                        fillRoundRect(ctx, px + 6 * s, py + tileSize * 0.52, tileSize - 12 * s, 10 * s, 4 * s, Palette.World.gate, '#4E342E', 2 * s);
                        // Vertical slats
                        for (let sl = 0; sl < 4; sl++) {
                            const sx = px + (18 + sl * 18) * s;
                            fillRoundRect(ctx, sx, py + tileSize * 0.24, 10 * s, 42 * s, 3 * s, '#A1887F', '#4E342E', 1.8 * s);
                            fillRoundRect(ctx, sx + 2 * s, py + tileSize * 0.26, 3 * s, 36 * s, 1.5 * s, Palette.World.gateHighlight);
                        }
                        // Gate posts + brass latch
                        fillRoundRect(ctx, px + 2 * s, py + tileSize * 0.18, 15 * s, 50 * s, 4 * s, '#5D4037', '#3E2723', 2 * s);
                        fillRoundRect(ctx, px + tileSize - 17 * s, py + tileSize * 0.18, 15 * s, 50 * s, 4 * s, '#5D4037', '#3E2723', 2 * s);
                        fillCircle(ctx, px + tileSize - 18 * s, py + tileSize * 0.44, 4 * s, '#FFD54F', '#E65100', 1.2 * s);
                    } else {
                        // Illustrated interlocking flagstones (2x2 pavers per tile with subtle variance)
                        const sub = tileSize / 2;
                        for (let sy = 0; sy < 2; sy++) {
                            for (let sx = 0; sx < 2; sx++) {
                                const gx = x * 2 + sx;
                                const gy = y * 2 + sy;
                                const stoneCol = Palette.World.stoneVariants[(gx * 5 + gy * 3) % Palette.World.stoneVariants.length];
                                const bx = px + sx * sub + 3 * s;
                                const by = py + sy * sub + 3 * s;
                                const bw = sub - 6 * s;
                                const bh = sub - 6 * s;

                                fillRoundRect(ctx, bx, by, bw, bh, 9 * s, stoneCol, Palette.World.mortar, 1.8 * s);

                                // Top-left warm stone bevel highlight
                                ctx.strokeStyle = Palette.World.stoneBevel;
                                ctx.lineWidth = 1.6 * s;
                                ctx.beginPath();
                                ctx.moveTo(bx + 7 * s, by + bh - 6 * s);
                                ctx.lineTo(bx + 7 * s, by + 5 * s);
                                ctx.lineTo(bx + bw - 6 * s, by + 5 * s);
                                ctx.stroke();
                            }
                        }

                        // Tiny pebble specks
                        const seed = (x * 41 + y * 97) % 19;
                        if (seed < 7) {
                            fillCircle(ctx, px + (24 + seed * 8) * s, py + (26 + seed * 6) * s, 2.6 * s, 'rgba(166, 134, 86, 0.42)');
                            fillCircle(ctx, px + (30 + seed * 7) * s, py + (22 + seed * 7) * s, 1.8 * s, 'rgba(166, 134, 86, 0.35)');
                        }

                        // Sprouting grass blades along pathway edges adjacent to hedges
                        ctx.strokeStyle = 'rgba(104, 159, 56, 0.72)';
                        ctx.lineWidth = 2.2 * s;
                        ctx.lineCap = 'round';
                        if (y > 0 && map[y - 1][x] === 1 && (x + y) % 2 === 0) {
                            const tx = px + 28 * s;
                            ctx.beginPath();
                            ctx.moveTo(tx, py + 4 * s); ctx.lineTo(tx - 4 * s, py + 12 * s);
                            ctx.moveTo(tx + 4 * s, py + 4 * s); ctx.lineTo(tx + 8 * s, py + 11 * s);
                            ctx.stroke();
                        }
                        if (y < rows - 1 && map[y + 1][x] === 1 && (x * 3 + y) % 2 === 1) {
                            const tx = px + 68 * s;
                            ctx.beginPath();
                            ctx.moveTo(tx, py + tileSize - 2 * s); ctx.lineTo(tx - 5 * s, py + tileSize - 11 * s);
                            ctx.moveTo(tx + 4 * s, py + tileSize - 2 * s); ctx.lineTo(tx + 7 * s, py + tileSize - 10 * s);
                            ctx.stroke();
                        }
                    }
                }
            }

            // Cozy woven Heeler backyard rug centered in the cubby deck (cols 8..10, rows 5..6)
            const rugCx = 9.5 * tileSize;
            const rugCy = 6 * tileSize;
            const rugW = tileSize * 2.15;
            const rugH = tileSize * 1.28;
            ctx.save();
            // Fringed ends
            ctx.strokeStyle = '#FFF8E1';
            ctx.lineWidth = 3 * s;
            for (let fy = -rugH * 0.42; fy <= rugH * 0.42; fy += 8 * s) {
                ctx.beginPath();
                ctx.moveTo(rugCx - rugW / 2 - 8 * s, rugCy + fy);
                ctx.lineTo(rugCx - rugW / 2, rugCy + fy);
                ctx.moveTo(rugCx + rugW / 2, rugCy + fy);
                ctx.lineTo(rugCx + rugW / 2 + 8 * s, rugCy + fy);
                ctx.stroke();
            }
            fillRoundRect(ctx, rugCx - rugW / 2, rugCy - rugH / 2, rugW, rugH, 16 * s, '#4C8CD2', '#2B4B79', 3 * s);
            fillRoundRect(ctx, rugCx - rugW / 2 + 12 * s, rugCy - rugH / 2 + 10 * s, rugW - 24 * s, rugH - 20 * s, 12 * s, '#FFF3E0', '#E8A375', 2.5 * s);
            fillRoundRect(ctx, rugCx - rugW / 2 + 26 * s, rugCy - rugH / 2 + 22 * s, rugW - 52 * s, rugH - 44 * s, 8 * s, '#E8A375', '#D66E38', 2 * s);
            fillCircle(ctx, rugCx, rugCy, 14 * s, '#9AC0E8', '#2B4B79', 2 * s);
            ctx.restore();

            // Warp Tunnel Wooden Trellis Framing at (0, 6) and (18, 6)
            [0, (cols - 1) * tileSize].forEach((tx, idx) => {
                const ty = 6 * tileSize;
                const edgeX = idx === 0 ? tx + 2 * s : tx + tileSize - 12 * s;
                fillRoundRect(ctx, edgeX, ty + 4 * s, 10 * s, tileSize - 8 * s, 3 * s, '#795548', '#3E2723', 1.8 * s);
                fillRoundRect(ctx, tx + (idx === 0 ? 0 : tileSize - 24 * s), ty + 2 * s, 24 * s, 10 * s, 3 * s, '#8D6E63', '#3E2723', 1.8 * s);
                fillRoundRect(ctx, tx + (idx === 0 ? 0 : tileSize - 24 * s), ty + tileSize - 12 * s, 24 * s, 10 * s, 3 * s, '#8D6E63', '#3E2723', 1.8 * s);
            });

            // Soft Ambient Occlusion along wall edges + unified southeast cast drop-shadows
            ctx.fillStyle = Palette.World.castShadow;
            for (let y = 0; y < rows; y++) {
                for (let x = 0; x < cols; x++) {
                    if (map[y][x] !== 1) continue;
                    const px = x * tileSize;
                    const py = y * tileSize;
                    const hasE = x < cols - 1 && map[y][x + 1] === 1;
                    const hasS = y < rows - 1 && map[y + 1][x] === 1;
                    const sw = hasE ? tileSize + 10 * s : tileSize - 4 * s;
                    const sh = hasS ? tileSize + 12 * s : tileSize - 4 * s;
                    roundRectPath(ctx, px + 11 * s, py + 13 * s, sw, sh, 16 * s);
                    ctx.fill();
                }
            }

            // Re-stamp AO edge shading on walkable tiles adjacent to walls
            for (let y = 0; y < rows; y++) {
                for (let x = 0; x < cols; x++) {
                    if (map[y][x] === 1) continue;
                    const px = x * tileSize;
                    const py = y * tileSize;
                    if (y > 0 && map[y - 1][x] === 1) {
                        const ao = ctx.createLinearGradient(px, py, px, py + 16 * s);
                        ao.addColorStop(0, Palette.World.aoEdge);
                        ao.addColorStop(1, 'rgba(0,0,0,0)');
                        ctx.fillStyle = ao;
                        ctx.fillRect(px, py, tileSize, 16 * s);
                    }
                    if (x > 0 && map[y][x - 1] === 1) {
                        const ao = ctx.createLinearGradient(px, py, px + 14 * s, py);
                        ao.addColorStop(0, Palette.World.aoEdge);
                        ao.addColorStop(1, 'rgba(0,0,0,0)');
                        ctx.fillStyle = ao;
                        ctx.fillRect(px, py, 14 * s, tileSize);
                    }
                }
            }

            this.lawnCanvas = c;
        },

        drawGnome(ctx, cx, cy, s) {
            ctx.save();
            ctx.translate(cx, cy);
            // Shadow
            ctx.fillStyle = 'rgba(0,0,0,0.22)';
            ctx.beginPath();
            ctx.ellipse(0, 18 * s, 14 * s, 5 * s, 0, 0, Math.PI * 2);
            ctx.fill();
            // Blue coat body
            fillRoundRect(ctx, -10 * s, -2 * s, 20 * s, 19 * s, 7 * s, '#1E88E5', '#0D47A1', 1.8 * s);
            // White beard
            ctx.fillStyle = '#FFFFFF';
            ctx.strokeStyle = '#90A4AE';
            ctx.lineWidth = 1.4 * s;
            ctx.beginPath();
            ctx.moveTo(-8 * s, -2 * s);
            ctx.quadraticCurveTo(0, 14 * s, 8 * s, -2 * s);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // Face + nose
            fillCircle(ctx, 0, -5 * s, 7.5 * s, '#FFCCBC', '#8D6E63', 1.5 * s);
            fillCircle(ctx, 0, -3 * s, 2.5 * s, '#FF8A65');
            // Red pointy gnome hat
            ctx.fillStyle = '#E53935';
            ctx.strokeStyle = '#8E0000';
            ctx.lineWidth = 1.8 * s;
            ctx.beginPath();
            ctx.moveTo(-9 * s, -8 * s);
            ctx.quadraticCurveTo(-2 * s, -24 * s, 3 * s, -26 * s);
            ctx.quadraticCurveTo(7 * s, -17 * s, 9 * s, -8 * s);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        },

        drawKeepyUppyBalloon(ctx, cx, cy, s) {
            ctx.save();
            ctx.translate(cx, cy);
            // String
            ctx.strokeStyle = '#FFF9C4';
            ctx.lineWidth = 2 * s;
            ctx.beginPath();
            ctx.moveTo(0, 12 * s);
            ctx.quadraticCurveTo(-5 * s, 22 * s, 2 * s, 30 * s);
            ctx.stroke();
            // Red balloon body
            ctx.fillStyle = '#FF5252';
            ctx.strokeStyle = '#B71C1C';
            ctx.lineWidth = 2 * s;
            ctx.beginPath();
            ctx.ellipse(0, 0, 13 * s, 16 * s, -0.15, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            // Glossy reflection
            ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
            ctx.beginPath();
            ctx.ellipse(-4.5 * s, -5.5 * s, 3.5 * s, 5.5 * s, -0.35, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        },

        bakeHedgeRows(map, tileSize) {
            this.rowHedgeCanvases = [];
            const rows = map.length;
            const cols = map[0].length;
            const s = tileSize / 100;
            const extraTop = Math.round(19 * s);
            this.extraTop = extraTop;
            const w = cols * tileSize;
            const h = tileSize + extraTop;

            for (let y = 0; y < rows; y++) {
                let hasWall = false;
                for (let x = 0; x < cols; x++) {
                    if (map[y][x] === 1) { hasWall = true; break; }
                }
                if (!hasWall) {
                    this.rowHedgeCanvases.push(null);
                    continue;
                }

                const c = document.createElement('canvas');
                c.width = w;
                c.height = h;
                const ctx = c.getContext('2d');
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = 'high';

                // Pass 1: Connected base skirt + mid-green block (seamless across adjacent walls)
                for (let x = 0; x < cols; x++) {
                    if (map[y][x] !== 1) continue;
                    const n = y > 0 && map[y - 1][x] === 1;
                    const so = y < rows - 1 && map[y + 1][x] === 1;
                    const we = x > 0 && map[y][x - 1] === 1;
                    const ea = x < cols - 1 && map[y][x + 1] === 1;

                    const leftPad = we ? 0 : 4 * s;
                    const rightPad = ea ? 0 : 4 * s;
                    const topY = n ? extraTop - 6 * s : extraTop - 2 * s;
                    const botY = so ? h : h - 4 * s;

                    const rx = x * tileSize + leftPad;
                    const rw = tileSize - leftPad - rightPad;
                    const rh = botY - topY;
                    const rad = 16 * s;

                    const tl = (!n && !we) ? rad : 0;
                    const tr = (!n && !ea) ? rad : 0;
                    const br = (!so && !ea) ? rad : 0;
                    const bl = (!so && !we) ? rad : 0;

                    // Extruded 3D south face + wooden garden edging when south is exposed
                    if (!so) {
                        customRoundRectPath(ctx, rx, topY + 6 * s, rw, rh - 4 * s, tl, tr, br, bl);
                        ctx.fillStyle = Palette.World.hedgeBase;
                        ctx.fill();

                        // Subtle wooden garden border trim along bottom front
                        fillRoundRect(
                            ctx,
                            rx + (we ? 0 : 4 * s),
                            h - 11 * s,
                            rw - (we ? 0 : 4 * s) - (ea ? 0 : 4 * s),
                            7 * s,
                            3 * s,
                            Palette.World.edgingWood,
                            Palette.World.edgingDark,
                            1.5 * s
                        );
                    }

                    // Rich mid-green main hedge volume
                    const bodyBot = so ? h : h - 14 * s;
                    customRoundRectPath(ctx, rx, topY, rw, bodyBot - topY, tl, tr, br, bl);
                    ctx.fillStyle = Palette.World.hedgeBody;
                    ctx.fill();

                    // Exposed edge outline
                    ctx.strokeStyle = '#1B5E20';
                    ctx.lineWidth = 2.2 * s;
                    ctx.stroke();
                }

                // Pass 2: Lush multi-layered foliage puffs, leaf highlights & blossoms across all wall tiles in row
                for (let x = 0; x < cols; x++) {
                    if (map[y][x] !== 1) continue;
                    const px = x * tileSize;
                    const n = y > 0 && map[y - 1][x] === 1;
                    const so = y < rows - 1 && map[y + 1][x] === 1;
                    const seed = (x * 17 + y * 31) % 11;

                    // Mid-green & bright-green overlapping leaf clusters
                    const puffs = [
                        [px + 25 * s, extraTop + (n ? 8 : 16) * s, 22 * s, Palette.World.hedgeMid],
                        [px + 75 * s, extraTop + (n ? 10 : 18) * s, 21 * s, Palette.World.hedgeMid],
                        [px + 50 * s, extraTop + (n ? 4 : 10) * s, 24 * s, Palette.World.hedgeTop],
                        [px + 28 * s, extraTop + (so ? 58 : 42) * s, 20 * s, Palette.World.hedgeTop],
                        [px + 72 * s, extraTop + (so ? 60 : 44) * s, 20 * s, Palette.World.hedgeTop],
                        [px + 50 * s, extraTop + (so ? 74 : 52) * s, 19 * s, Palette.World.hedgeMid],
                        [px + (34 + (seed % 3) * 4) * s, extraTop + 20 * s, 14 * s, Palette.World.hedgeLight],
                        [px + (60 - (seed % 2) * 5) * s, extraTop + 26 * s, 13 * s, Palette.World.hedgeLime]
                    ];
                    puffs.forEach(([cx, cy, r, col]) => fillCircle(ctx, cx, cy, r, col));

                    // Individual curved leaf-vein highlights
                    ctx.strokeStyle = Palette.World.hedgeRim;
                    ctx.lineWidth = 2.4 * s;
                    ctx.lineCap = 'round';
                    ctx.beginPath();
                    ctx.arc(px + 42 * s, extraTop + 22 * s, 16 * s, Math.PI * 1.08, Math.PI * 1.72);
                    ctx.stroke();

                    // Backyard blossoms (hibiscus / buttercups / jacaranda / daisies)
                    if ((x + y) % 2 === 0 || seed < 5) {
                        const fx = px + (28 + (seed * 7) % 44) * s;
                        const fy = extraTop + (18 + (seed * 11) % 34) * s;
                        const bCol = Palette.World.blossoms[(x * 3 + y) % Palette.World.blossoms.length];
                        for (let p = 0; p < 5; p++) {
                            const a = (Math.PI * 2 * p) / 5;
                            fillCircle(ctx, fx + Math.cos(a) * 4.5 * s, fy + Math.sin(a) * 4.5 * s, 3.2 * s, bCol);
                        }
                        fillCircle(ctx, fx, fy, 2.5 * s, '#FFCA28');
                    }
                    if (seed % 3 === 0) {
                        const fx2 = px + (62 - (seed * 3) % 24) * s;
                        const fy2 = extraTop + (40 + (seed * 5) % 16) * s;
                        const bCol2 = Palette.World.blossoms[(x + y * 2 + 1) % Palette.World.blossoms.length];
                        for (let p = 0; p < 5; p++) {
                            const a = (Math.PI * 2 * p) / 5;
                            fillCircle(ctx, fx2 + Math.cos(a) * 3.8 * s, fy2 + Math.sin(a) * 3.8 * s, 2.6 * s, bCol2);
                        }
                        fillCircle(ctx, fx2, fy2, 2.0 * s, '#FFA000');
                    }

                    // Charming Bluey backyard props in select perimeter hedges
                    if (y === 0 && (x === 4 || x === 14)) {
                        this.drawGnome(ctx, px + 50 * s, extraTop + 34 * s, s);
                    }
                    if (y === 0 && x === 16) {
                        this.drawKeepyUppyBalloon(ctx, px + 56 * s, extraTop + 26 * s, s);
                    }
                }

                this.rowHedgeCanvases.push(c);
            }
        }
    };

    // --- 4. PARTICLE SYSTEM ---
    const ParticleSystem = {
        ground: [],
        foreground: [],
        petals: [],
        butterflies: [],
        popups: [],
        emotes: [],
        noteTimer: 0,
        frostTimer: 0,

        fireflies: [],

        reset(worldW, worldH, world) {
            const s = worldW / 1900;
            this.ground = [];
            this.foreground = [];
            this.popups = [];
            this.emotes = [];
            this.noteTimer = 0;
            this.frostTimer = 0;

            // Ambient particles depend on the world (day petals, sunset leaves, night fireflies, spring blossoms)
            const ambient = (world && world.ambient) || { colors: ['#CE93D8', '#BA68C8'], count: 14, size: 1 };
            this.petals = [];
            for (let i = 0; i < ambient.count; i++) {
                this.petals.push({
                    x: Math.random() * worldW,
                    y: Math.random() * worldH,
                    vx: (16 + Math.random() * 18) * s,
                    vy: (12 + Math.random() * 16) * s,
                    rot: Math.random() * Math.PI * 2,
                    vrot: (Math.random() - 0.5) * 2.5,
                    size: (5.5 + Math.random() * 3.5) * s * (ambient.size || 1),
                    phase: Math.random() * Math.PI * 2,
                    color: ambient.colors[i % ambient.colors.length]
                });
            }

            this.fireflies = [];
            const ffCount = (world && world.fireflies) || 0;
            for (let i = 0; i < ffCount; i++) {
                this.fireflies.push({
                    x: Math.random() * worldW,
                    y: Math.random() * worldH,
                    angle: Math.random() * Math.PI * 2,
                    speed: (22 + Math.random() * 22) * s,
                    phase: Math.random() * Math.PI * 2,
                    scale: s
                });
            }

            this.butterflies = [];
            const bColors = ['#FFEB3B', '#80DEEA', '#FFAB91'];
            for (let i = 0; i < 3; i++) {
                this.butterflies.push({
                    x: 240 * s + Math.random() * (worldW - 480 * s),
                    y: 180 * s + Math.random() * (worldH - 360 * s),
                    angle: Math.random() * Math.PI * 2,
                    speed: (52 + Math.random() * 25) * s,
                    flapPhase: Math.random() * Math.PI * 2,
                    scale: s,
                    color: bColors[i % bColors.length]
                });
            }
        },

        spawnDust(x, y, scale = 1.5) {
            this.ground.push({
                x: x + (Math.random() - 0.5) * 12 * scale,
                y: y + (Math.random() - 0.5) * 5 * scale,
                vx: (Math.random() - 0.5) * 16 * scale,
                vy: (-8 - Math.random() * 12) * scale,
                r: (5 + Math.random() * 4) * scale,
                life: 0.32,
                maxLife: 0.32,
                color: 'rgba(255, 255, 255, 0.55)'
            });
        },

        spawnBurst(x, y, colors, kind = 'sparkle', scale = 1.5) {
            const count = kind === 'sparkle' ? 14 : 9;
            for (let i = 0; i < count; i++) {
                const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
                const spd = (85 + Math.random() * 130) * scale;
                this.foreground.push({
                    kind,
                    x,
                    y,
                    vx: Math.cos(angle) * spd,
                    vy: Math.sin(angle) * spd - 26 * scale,
                    r: (kind === 'sparkle' ? 7 + Math.random() * 5 : 5 + Math.random() * 4) * scale,
                    rot: Math.random() * Math.PI,
                    life: 0.52,
                    maxLife: 0.52,
                    scale,
                    color: colors[i % colors.length]
                });
            }
        },

        spawnNote(x, y, scale = 1.5) {
            const colors = Palette.Xylophone;
            this.foreground.push({
                kind: 'note',
                x: x + (Math.random() - 0.5) * 24 * scale,
                y: y - 10 * scale,
                vx: (Math.random() - 0.5) * 16 * scale,
                vy: (-38 - Math.random() * 18) * scale,
                r: 11 * scale,
                rot: (Math.random() - 0.5) * 0.4,
                life: 0.95,
                maxLife: 0.95,
                scale,
                color: colors[Math.floor(Math.random() * colors.length)]
            });
        },

        spawnConfetti(x, y, count = 40, scale = 1.5) {
            const colors = ['#FF5252', '#FFEB3B', '#40C4FF', '#69F0AE', '#FF80AB', '#B388FF', '#FFAB40'];
            for (let i = 0; i < count; i++) {
                const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
                const spd = (160 + Math.random() * 380) * scale;
                this.foreground.push({
                    kind: 'confetti',
                    x: x + (Math.random() - 0.5) * 60 * scale,
                    y,
                    vx: Math.cos(angle) * spd,
                    vy: Math.sin(angle) * spd,
                    r: (6 + Math.random() * 5) * scale,
                    rot: Math.random() * Math.PI,
                    life: 1.9,
                    maxLife: 1.9,
                    scale,
                    color: colors[i % colors.length]
                });
            }
        },

        spawnPopup(x, y, text, color = '#FF6F00', scale = 1.5) {
            this.popups.push({
                x,
                y: y - 18 * scale,
                text,
                color,
                scale,
                life: 0.85,
                maxLife: 0.85
            });
        },

        spawnEmote(x, y, text, scale = 1.5) {
            this.emotes.push({
                x,
                y: y - 64 * scale,
                text,
                scale,
                life: 1.2,
                maxLife: 1.2
            });
        },

        update(dt, state) {
            const s = state.tileSize / 100;
            const worldW = state.map[0].length * state.tileSize;
            const worldH = state.map.length * state.tileSize;

            this.ground = this.ground.filter(p => {
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.r += 9 * s * dt;
                p.life -= dt;
                return p.life > 0;
            });

            this.foreground = this.foreground.filter(p => {
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                if (p.kind === 'burst' || p.kind === 'sparkle') {
                    p.vy += 200 * s * dt;
                    p.rot += 4 * dt;
                } else if (p.kind === 'confetti') {
                    p.vy += 520 * s * dt;
                    p.vx *= 1 - Math.min(1, 1.4 * dt);
                    p.rot += 7 * dt;
                }
                p.life -= dt;
                return p.life > 0;
            });

            this.noteTimer += dt;
            if (this.noteTimer >= 0.48) {
                this.noteTimer = 0;
                const xylos = state.items.filter(it => it.type === 'xylophone');
                if (xylos.length > 0) {
                    const pick = xylos[Math.floor(Math.random() * xylos.length)];
                    this.spawnNote(pick.x * state.tileSize + state.tileSize / 2, pick.y * state.tileSize + state.tileSize / 2, s);
                }
            }

            if (state.powerTimer > 0) {
                this.frostTimer += dt;
                if (this.frostTimer >= 0.08) {
                    this.frostTimer = 0;
                    this.foreground.push({
                        kind: 'frost',
                        x: Math.random() * worldW,
                        y: -20 * s,
                        vx: (Math.random() - 0.5) * 28 * s,
                        vy: (85 + Math.random() * 55) * s,
                        r: (6 + Math.random() * 4.5) * s,
                        rot: Math.random() * Math.PI,
                        life: 3.0,
                        maxLife: 3.0,
                        scale: s,
                        color: '#E1F5FE'
                    });
                }
            }

            this.petals.forEach(p => {
                p.phase += dt * 2.2;
                p.x += (p.vx + Math.sin(p.phase) * 14 * s) * dt;
                p.y += p.vy * dt;
                p.rot += p.vrot * dt;
                if (p.x > worldW + 20 * s) p.x = -20 * s;
                if (p.y > worldH + 20 * s) {
                    p.y = -20 * s;
                    p.x = Math.random() * worldW;
                }
            });

            this.fireflies.forEach(f => {
                f.phase += dt * 2.4;
                f.angle += Math.sin(f.phase * 0.7) * 1.6 * dt;
                f.x += Math.cos(f.angle) * f.speed * dt;
                f.y += Math.sin(f.angle) * f.speed * dt;
                if (f.x < 0) f.x = worldW;
                if (f.x > worldW) f.x = 0;
                if (f.y < 0) f.y = worldH;
                if (f.y > worldH) f.y = 0;
            });

            this.butterflies.forEach(b => {
                b.flapPhase += dt * 16;
                b.angle += Math.sin(state.time * 1.3 + b.flapPhase * 0.05) * 1.2 * dt;
                b.x += Math.cos(b.angle) * b.speed * dt;
                b.y += Math.sin(b.angle) * b.speed * dt;
                const margin = 70 * s;
                if (b.x < margin || b.x > worldW - margin) b.angle = Math.PI - b.angle;
                if (b.y < margin || b.y > worldH - margin) b.angle = -b.angle;
                b.x = clamp(b.x, 40 * s, worldW - 40 * s);
                b.y = clamp(b.y, 40 * s, worldH - 40 * s);
            });

            this.popups = this.popups.filter(pop => {
                pop.y -= 50 * s * dt;
                pop.life -= dt;
                return pop.life > 0;
            });
            this.emotes = this.emotes.filter(em => {
                em.y -= 22 * s * dt;
                em.life -= dt;
                return em.life > 0;
            });
        },

        drawGround(ctx) {
            this.ground.forEach(p => {
                ctx.save();
                ctx.globalAlpha = Math.max(0, p.life / p.maxLife) * 0.65;
                fillCircle(ctx, p.x, p.y, p.r, p.color);
                ctx.restore();
            });
        },

        drawForeground(ctx) {
            this.petals.forEach(p => {
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rot);
                ctx.globalAlpha = 0.80;
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            });

            this.fireflies.forEach(f => {
                const glow = 0.45 + 0.55 * Math.abs(Math.sin(f.phase * 1.3));
                const r = 26 * f.scale;
                ctx.save();
                ctx.globalAlpha = glow;
                const g = ctx.createRadialGradient(f.x, f.y, 1, f.x, f.y, r);
                g.addColorStop(0, 'rgba(255, 249, 196, 0.95)');
                g.addColorStop(0.35, 'rgba(255, 235, 59, 0.45)');
                g.addColorStop(1, 'rgba(255, 235, 59, 0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
                ctx.fill();
                fillCircle(ctx, f.x, f.y, 3.2 * f.scale, '#FFFDE7');
                ctx.restore();
            });

            this.butterflies.forEach(b => {
                const wing = 0.35 + Math.abs(Math.sin(b.flapPhase)) * 0.75;
                const sc = b.scale || 1.5;
                ctx.save();
                ctx.translate(b.x, b.y);
                ctx.scale(sc, sc);
                ctx.rotate(b.angle + Math.PI / 2);
                ctx.fillStyle = b.color;
                ctx.strokeStyle = '#3E2723';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.ellipse(-5.5 * wing, -2, 7.5 * wing, 4.5, -0.3, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.beginPath();
                ctx.ellipse(5.5 * wing, -2, 7.5 * wing, 4.5, 0.3, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                fillRoundRect(ctx, -1.5, -5.5, 3, 11, 1.5, '#3E2723');
                ctx.restore();
            });

            this.foreground.forEach(p => {
                const alpha = clamp(p.life / p.maxLife, 0, 1);
                const sc = p.scale || 1.5;
                ctx.save();
                ctx.globalAlpha = alpha;
                ctx.translate(p.x, p.y);

                if (p.kind === 'note') {
                    ctx.rotate(p.rot);
                    ctx.scale(sc, sc);
                    ctx.fillStyle = p.color;
                    ctx.strokeStyle = '#FFFFFF';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.ellipse(-3, 5, 5.5, 4, -0.3, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                    ctx.strokeStyle = p.color;
                    ctx.lineWidth = 2.8;
                    ctx.beginPath();
                    ctx.moveTo(2, 4);
                    ctx.lineTo(2, -9);
                    ctx.lineTo(8, -6);
                    ctx.stroke();
                } else if (p.kind === 'confetti') {
                    ctx.rotate(p.rot);
                    ctx.fillStyle = p.color;
                    ctx.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r);
                } else if (p.kind === 'sparkle' || p.kind === 'frost') {
                    ctx.rotate(p.rot);
                    ctx.fillStyle = p.color;
                    ctx.beginPath();
                    for (let i = 0; i < 4; i++) {
                        const a = (Math.PI / 2) * i;
                        ctx.lineTo(Math.cos(a) * p.r, Math.sin(a) * p.r);
                        ctx.lineTo(Math.cos(a + Math.PI / 4) * (p.r * 0.32), Math.sin(a + Math.PI / 4) * (p.r * 0.32));
                    }
                    ctx.closePath();
                    ctx.fill();
                } else {
                    fillCircle(ctx, 0, 0, p.r, p.color);
                }
                ctx.restore();
            });

            this.popups.forEach(pop => {
                const alpha = clamp(pop.life / pop.maxLife, 0, 1);
                const sc = pop.scale || 1.5;
                ctx.save();
                ctx.globalAlpha = alpha;
                ctx.font = `bold ${Math.round(34 * sc)}px Chewy, cursive`;
                ctx.textAlign = 'center';
                ctx.lineWidth = 5 * sc;
                ctx.strokeStyle = '#FFFFFF';
                ctx.strokeText(pop.text, pop.x, pop.y);
                ctx.fillStyle = pop.color;
                ctx.fillText(pop.text, pop.x, pop.y);
                ctx.restore();
            });

            this.emotes.forEach(em => {
                const alpha = clamp(em.life / (em.maxLife * 0.4), 0, 1);
                const sc = em.scale || 1.5;
                ctx.save();
                ctx.globalAlpha = alpha;
                ctx.font = `bold ${Math.round(28 * sc)}px Chewy, cursive`;
                const tw = ctx.measureText(em.text).width;
                const bw = tw + 30 * sc;
                const bh = 42 * sc;
                fillRoundRect(ctx, em.x - bw / 2, em.y - bh / 2, bw, bh, 18 * sc, '#FFFFFF', '#2B4B79', 2.5 * sc);
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillStyle = '#2B4B79';
                ctx.fillText(em.text, em.x, em.y + 1 * sc);
                ctx.restore();
            });
        }
    };

    // --- 5. LIGHTING FX ---
    const LightingFX = {
        drawCloudShadows(ctx, w, h, time) {
            const s = w / 1900;
            ctx.save();
            ctx.fillStyle = 'rgba(28, 52, 24, 0.07)';
            for (let i = 0; i < 3; i++) {
                const cx = ((time * (22 + i * 7) * s + i * 720 * s) % (w + 600 * s)) - 300 * s;
                const cy = (180 + i * 380 + Math.sin(time * 0.3 + i) * 40) * s;
                ctx.beginPath();
                ctx.ellipse(cx, cy, 220 * s, 100 * s, -0.15, 0, Math.PI * 2);
                ctx.ellipse(cx + 110 * s, cy + 28 * s, 150 * s, 78 * s, -0.1, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        },

        drawSunbeams(ctx, w, h, time) {
            const s = w / 1900;
            ctx.save();
            const pulse = 0.075 + Math.sin(time * 1.1) * 0.02;
            for (let i = 0; i < 3; i++) {
                const offset = (i * 400 + Math.sin(time * 0.4 + i) * 30) * s;
                const grad = ctx.createLinearGradient(offset, 0, offset + 500 * s, h);
                grad.addColorStop(0, `rgba(255, 250, 205, ${pulse})`);
                grad.addColorStop(0.65, `rgba(255, 250, 205, ${pulse * 0.35})`);
                grad.addColorStop(1, 'rgba(255, 250, 205, 0)');

                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.moveTo(offset - 110 * s, 0);
                ctx.lineTo(offset + 210 * s, 0);
                ctx.lineTo(offset + 720 * s, h);
                ctx.lineTo(offset + 320 * s, h);
                ctx.closePath();
                ctx.fill();
            }
            ctx.restore();
        },

        drawXylophoneGlow(ctx, x, y, time, ts) {
            const s = ts / 100;
            const pulse = 1 + Math.sin(time * 4.5) * 0.14;
            const r = 48 * s * pulse;
            const grad = ctx.createRadialGradient(x, y, 6 * s, x, y, r);
            grad.addColorStop(0, 'rgba(255, 241, 118, 0.65)');
            grad.addColorStop(0.6, 'rgba(255, 213, 79, 0.24)');
            grad.addColorStop(1, 'rgba(255, 213, 79, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
        },

        drawWarpArrows(ctx, ts, cols, tunnelRow, time) {
            const s = ts / 100;
            const pulse = 0.65 + Math.sin(time * 5) * 0.28;
            const py = tunnelRow * ts + ts / 2;
            ctx.save();
            ctx.globalAlpha = pulse;
            ctx.font = `bold ${Math.round(32 * s)}px Nunito, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.lineWidth = 4 * s;
            ctx.strokeStyle = '#FFFFFF';
            ctx.fillStyle = '#E65100';

            ctx.strokeText('◄', ts * 0.36, py);
            ctx.fillText('◄', ts * 0.36, py);

            ctx.strokeText('►', (cols - 0.36) * ts, py);
            ctx.fillText('►', (cols - 0.36) * ts, py);
            ctx.restore();
        },

        // Colour mood of the current world (sunset glow, starry night, spring pink)
        drawWorldTint(ctx, w, h, world) {
            if (!world || !world.tint) return;
            ctx.save();
            ctx.globalCompositeOperation = world.tintMode || 'source-over';
            ctx.fillStyle = world.tint;
            ctx.fillRect(0, 0, w, h);
            ctx.restore();
        },

        drawPostFX(ctx, w, h, time, isPowerMode, powerRatio) {
            const s = w / 1900;
            const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.38, w / 2, h / 2, Math.max(w, h) * 0.72);
            vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
            vig.addColorStop(1, 'rgba(30, 42, 18, 0.20)');
            ctx.fillStyle = vig;
            ctx.fillRect(0, 0, w, h);

            if (isPowerMode && powerRatio > 0) {
                const fAlpha = clamp(powerRatio * 1.5, 0, 1);
                ctx.save();
                ctx.globalAlpha = fAlpha;

                const iceVig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.32, w / 2, h / 2, Math.max(w, h) * 0.70);
                iceVig.addColorStop(0, 'rgba(179, 229, 252, 0)');
                iceVig.addColorStop(1, 'rgba(41, 182, 246, 0.42)');
                ctx.fillStyle = iceVig;
                ctx.fillRect(0, 0, w, h);

                const corners = [
                    [0, 0, 1, 1],
                    [w, 0, -1, 1],
                    [0, h, 1, -1],
                    [w, h, -1, -1]
                ];
                corners.forEach(([cx, cy, sx, sy]) => {
                    ctx.save();
                    ctx.translate(cx, cy);
                    ctx.scale(sx * s, sy * s);
                    ctx.fillStyle = 'rgba(225, 245, 254, 0.52)';
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.moveTo(0, 0);
                    ctx.lineTo(135, 0);
                    ctx.lineTo(85, 40);
                    ctx.lineTo(105, 85);
                    ctx.lineTo(40, 75);
                    ctx.lineTo(0, 135);
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();
                    ctx.restore();
                });

                ctx.restore();
            }
        }
    };

    // --- 6. TV-SHOW-GRADE CHARACTER & ITEM RENDERERS ---
    const CharacterRenderer = {
        // Head sits between y = -50 (top of the head) and y = -10; ears reach y = -79.
        drawCostume(ctx, kind, by) {
            ctx.save();
            ctx.lineJoin = 'round';
            if (kind === 'party') {
                // Striped party hat with pom-pom, tilted a little
                ctx.translate(4, -52 + by);
                ctx.rotate(0.12);
                ctx.fillStyle = '#FF7043';
                ctx.strokeStyle = '#4E342E';
                ctx.lineWidth = 2.4;
                ctx.beginPath();
                ctx.moveTo(-17, 0);
                ctx.lineTo(0, -46);
                ctx.lineTo(17, 0);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#FFEB3B';
                [[-9, -10, 3.5], [3, -22, 3], [-3, -32, 2.4], [9, -6, 3]].forEach(([x, y, r]) => fillCircle(ctx, x, y, r, '#FFEB3B'));
                ctx.strokeStyle = '#4FC3F7';
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.moveTo(-12, -16);
                ctx.lineTo(10, -22);
                ctx.stroke();
                fillCircle(ctx, 0, -48, 6, '#F8BBD0', '#4E342E', 2);
            } else if (kind === 'crown') {
                ctx.translate(0, -50 + by);
                ctx.fillStyle = '#FFC107';
                ctx.strokeStyle = '#8D6E00';
                ctx.lineWidth = 2.4;
                ctx.beginPath();
                ctx.moveTo(-22, 2);
                ctx.lineTo(-24, -26);
                ctx.lineTo(-11, -14);
                ctx.lineTo(0, -32);
                ctx.lineTo(11, -14);
                ctx.lineTo(24, -26);
                ctx.lineTo(22, 2);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                fillCircle(ctx, 0, -8, 4.5, '#E91E63', '#8D6E00', 1.6);
                fillCircle(ctx, -13, -6, 3, '#40C4FF', '#8D6E00', 1.4);
                fillCircle(ctx, 13, -6, 3, '#69F0AE', '#8D6E00', 1.4);
            } else if (kind === 'shades') {
                ctx.fillStyle = '#212121';
                ctx.strokeStyle = '#000000';
                ctx.lineWidth = 2.2;
                fillRoundRect(ctx, -21, -42 + by, 19, 15, 6, '#212121', '#000000', 2.2);
                fillRoundRect(ctx, 2, -42 + by, 19, 15, 6, '#212121', '#000000', 2.2);
                ctx.beginPath();
                ctx.moveTo(-2, -36 + by);
                ctx.lineTo(2, -36 + by);
                ctx.stroke();
                ctx.fillStyle = 'rgba(255,255,255,0.55)';
                ctx.fillRect(-18, -40 + by, 6, 2.6);
                ctx.fillRect(5, -40 + by, 6, 2.6);
            } else if (kind === 'flowers') {
                const cols = ['#FF80AB', '#FFEB3B', '#CE93D8', '#FFFFFF', '#FF8A65', '#80DEEA'];
                for (let i = 0; i < 7; i++) {
                    const a = Math.PI + (Math.PI * (i + 0.5)) / 7;
                    const fx = Math.cos(a) * 25;
                    const fy = -46 + by + Math.sin(a) * 7;
                    for (let p = 0; p < 5; p++) {
                        const pa = (Math.PI * 2 * p) / 5;
                        fillCircle(ctx, fx + Math.cos(pa) * 4.2, fy + Math.sin(pa) * 4.2, 3.2, cols[i % cols.length], '#4E342E', 0.9);
                    }
                    fillCircle(ctx, fx, fy, 2.4, '#FFF59D');
                }
            } else if (kind === 'bow') {
                ctx.translate(-14, -54 + by);
                ctx.fillStyle = '#EC407A';
                ctx.strokeStyle = '#880E4F';
                ctx.lineWidth = 2.2;
                [-1, 1].forEach(sg => {
                    ctx.beginPath();
                    ctx.moveTo(0, 0);
                    ctx.lineTo(sg * 18, -11);
                    ctx.lineTo(sg * 18, 11);
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();
                });
                fillCircle(ctx, 0, 0, 5.5, '#F48FB1', '#880E4F', 2);
            }
            ctx.restore();
        },

        drawHeeler(ctx, type, animTime, opts = {}) {
            const {
                mode = 'normal',
                flashing = false,
                facing = 1,
                isMoving = true,
                lookX = facing,
                lookY = 0,
                baseScale = 1.16
            } = opts;

            const basePal = Palette[type] || Palette.Bluey;
            const totalScale = baseScale * (basePal.scale || 1);
            const pupilShiftX = clamp(lookX * facing * 2.8, -2.8, 2.8);
            const pupilShiftY = clamp(lookY * 2.8, -2.8, 2.8);

            // Eaten mode: crisp glowing cartoon eyes zipping back to cubby house
            if (mode === 'eaten') {
                ctx.save();
                ctx.scale(facing * totalScale, totalScale);

                const bob = Math.sin(animTime * 18) * 3;
                ctx.fillStyle = 'rgba(225, 245, 254, 0.62)';
                ctx.strokeStyle = '#81D4FA';
                ctx.lineWidth = 2.6;
                ctx.beginPath();
                ctx.ellipse(0, -18 + bob, 29, 23, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();

                [-11, 12].forEach(ex => {
                    ctx.fillStyle = '#FFFFFF';
                    ctx.strokeStyle = '#1D3557';
                    ctx.lineWidth = 2.2;
                    ctx.beginPath();
                    ctx.ellipse(ex, -18 + bob, 8.5, 10.5, 0, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                    fillCircle(ctx, ex + pupilShiftX, -18 + bob + pupilShiftY, 4.6, '#1565C0');
                    fillCircle(ctx, ex + pupilShiftX, -18 + bob + pupilShiftY, 2.5, '#111111');
                    fillCircle(ctx, ex + pupilShiftX + 1.4, -20.2 + bob + pupilShiftY, 1.5, '#FFFFFF');
                });

                ctx.restore();
                return;
            }

            const isFrightened = mode === 'frightened';
            const flashOn = isFrightened && flashing && Math.floor(animTime * 8) % 2 === 0;

            const pal = isFrightened
                ? {
                    ...basePal,
                    skin: flashOn ? '#E3F2FD' : '#42A5F5',
                    spot: flashOn ? '#BBDEFB' : '#1E88E5',
                    dark: flashOn ? '#90CAF9' : '#1565C0',
                    light: '#FFFFFF',
                    mask: '#1565C0',
                    muzzle: flashOn ? '#FFFFFF' : '#E1F5FE',
                    innerEar: '#B3E5FC',
                    iris: '#1565C0',
                    outline: flashOn ? '#1E88E5' : '#0D47A1'
                }
                : basePal;

            const walkPhase = animTime * 11;
            const activeBounce = isMoving ? Math.abs(Math.sin(walkPhase)) * 5.5 : Math.sin(animTime * 3.5) * 1.6;
            const squashX = isMoving ? 1 + Math.cos(walkPhase * 2) * 0.045 : 1;
            const squashY = isMoving ? 1 - Math.cos(walkPhase * 2) * 0.045 : 1;
            const sway = isFrightened
                ? Math.sin(animTime * 24) * 0.09
                : (isMoving ? Math.sin(animTime * 5) * 0.055 : Math.sin(animTime * 2) * 0.02);
            const wag = isFrightened ? Math.sin(animTime * 20) * 0.16 : Math.sin(animTime * 14) * 0.36;
            const outline = pal.outline || '#1D3557';

            ctx.save();
            ctx.scale(facing * totalScale, totalScale);

            // 1. Soft elliptical ground shadow
            const shadowScale = clamp(1 - activeBounce * 0.02, 0.82, 1.05);
            ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
            ctx.beginPath();
            ctx.ellipse(0, 49, 30 * shadowScale, 8.5 * shadowScale, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.translate(0, 46);
            ctx.scale(squashX, squashY);
            ctx.translate(0, -46);
            ctx.rotate(sway);

            const by = -activeBounce;

            // 2. Two-tone wagging tail (dark tip)
            ctx.save();
            ctx.translate(-26, 20 + by * 0.4);
            ctx.rotate(-0.42 + wag);
            fillRoundRect(ctx, -20, -6, 24, 11.5, 5.5, pal.skin, outline, 2.4);
            ctx.fillStyle = pal.dark;
            ctx.beginPath();
            ctx.ellipse(-15, 0, 6.5, 5.2, 0, 0, Math.PI * 2);
            ctx.fill();
            roundRectPath(ctx, -20, -6, 24, 11.5, 5.5);
            ctx.strokeStyle = outline;
            ctx.lineWidth = 2.4;
            ctx.stroke();
            ctx.restore();

            // 3. Legs + light paws with 3 toe lines
            const drawLeg = (lx, lift) => {
                fillRoundRect(ctx, lx, 28 - lift, 12.5, 20, 6, pal.skin, outline, 2.4);
                fillRoundRect(ctx, lx - 1.5, 40 - lift, 15.5, 9.5, 4.5, pal.light, outline, 2);
                ctx.strokeStyle = outline;
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(lx + 4, 45 - lift); ctx.lineTo(lx + 4, 49 - lift);
                ctx.moveTo(lx + 8.5, 45 - lift); ctx.lineTo(lx + 8.5, 49 - lift);
                ctx.stroke();
            };
            const legLiftL = isMoving ? Math.max(0, Math.sin(walkPhase)) * 6 : 0;
            const legLiftR = isMoving ? Math.max(0, -Math.sin(walkPhase)) * 6 : 0;
            drawLeg(-18.5, legLiftL);
            drawLeg(6, legLiftR);

            // 4. Rounded rectangular Heeler body with multi-tone cel-shading
            fillRoundRect(ctx, -31.5, -50 + by, 63, 86, 18.5, pal.skin, outline, 2.6);

            ctx.save();
            roundRectPath(ctx, -31.5, -50 + by, 63, 86, 18.5);
            ctx.clip();
            // Warm top-left rim highlight
            ctx.fillStyle = pal.highlight;
            ctx.fillRect(-31.5, -50 + by, 63, 14);
            // Bottom-right cool shade
            ctx.fillStyle = 'rgba(0, 0, 0, 0.09)';
            ctx.fillRect(-31.5, 22 + by, 63, 16);
            // Forehead/back spot on Bluey/Bingo/Bandit
            ctx.fillStyle = pal.spot;
            ctx.beginPath();
            ctx.ellipse(-22, 13 + by, 8.5, 13, 0.15, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(24, -4 + by, 6, 9, -0.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            roundRectPath(ctx, -31.5, -50 + by, 63, 86, 18.5);
            ctx.strokeStyle = outline;
            ctx.lineWidth = 2.6;
            ctx.stroke();

            // Belly oval + Bandit chest fur patch
            ctx.fillStyle = pal.light;
            ctx.beginPath();
            ctx.ellipse(2, 15 + by, 16.5, 20.5, 0, 0, Math.PI * 2);
            ctx.fill();
            if (type === 'Bandit' && !isFrightened) {
                ctx.fillStyle = pal.muzzle;
                ctx.beginPath();
                ctx.ellipse(2, 3 + by, 10, 6.5, 0, 0, Math.PI * 2);
                ctx.fill();
            }

            // 5. Pointy ears with inner-ear shading
            const drawEar = (dir) => {
                const x1 = dir * 8;
                const x2 = dir * 20.5;
                const x3 = dir * 29.5;
                ctx.fillStyle = pal.dark;
                ctx.strokeStyle = outline;
                ctx.lineWidth = 2.6;
                ctx.beginPath();
                ctx.moveTo(x1, -49 + by);
                ctx.lineTo(x2, -79 + by);
                ctx.lineTo(x3, -48 + by);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = pal.innerEar;
                ctx.beginPath();
                ctx.moveTo(x1 + dir * 4, -50 + by);
                ctx.lineTo(x2, -70 + by);
                ctx.lineTo(x3 - dir * 4, -50 + by);
                ctx.closePath();
                ctx.fill();
            };
            drawEar(-1);
            drawEar(1);

            // 6. Facial markings & subtle cheek fur tufts
            if (type === 'Bandit') {
                fillRoundRect(ctx, -29.5, -46 + by, 59, 25, 11, pal.mask);
            } else {
                ctx.fillStyle = pal.dark;
                ctx.beginPath();
                ctx.ellipse(-13, -33 + by, 12.5, 13.5, -0.1, 0, Math.PI * 2);
                ctx.fill();
                ctx.beginPath();
                ctx.ellipse(13, -33 + by, 12.5, 13.5, 0.1, 0, Math.PI * 2);
                ctx.fill();
            }

            // Cheek fur tufts
            ctx.fillStyle = pal.skin;
            ctx.strokeStyle = outline;
            ctx.lineWidth = 2;
            [[-30, -1], [30, 1]].forEach(([cx, sgn]) => {
                ctx.beginPath();
                ctx.moveTo(cx, -18 + by);
                ctx.lineTo(cx + sgn * 5.5, -14 + by);
                ctx.lineTo(cx, -10 + by);
                ctx.fill();
                ctx.stroke();
            });

            // 7. Expressive eyes (sclera + eyelid shade + colored iris + pupil + double catchlights)
            const drawEye = (ex) => {
                ctx.save();
                ctx.beginPath();
                ctx.ellipse(ex, -33 + by, 8.2, 10.2, 0, 0, Math.PI * 2);
                ctx.fillStyle = '#FFFFFF';
                ctx.fill();
                ctx.clip();
                // Subtle top eyelid shadow
                ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
                ctx.fillRect(ex - 9, -44 + by, 18, 4.5);
                ctx.restore();

                ctx.strokeStyle = outline;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.ellipse(ex, -33 + by, 8.2, 10.2, 0, 0, Math.PI * 2);
                ctx.stroke();

                // Chilli's graceful double eyelashes
                if (type === 'Chilli' && !isFrightened) {
                    ctx.strokeStyle = outline;
                    ctx.lineWidth = 2;
                    ctx.lineCap = 'round';
                    ctx.beginPath();
                    ctx.moveTo(ex - 6, -41 + by); ctx.lineTo(ex - 9.5, -45 + by);
                    ctx.moveTo(ex + 6, -41 + by); ctx.lineTo(ex + 9.5, -45 + by);
                    ctx.stroke();
                }

                const px = ex + pupilShiftX;
                const py = -33 + by + pupilShiftY;
                fillCircle(ctx, px, py, 4.6, pal.iris || '#5C4033');
                fillCircle(ctx, px, py, 2.7, '#111111');
                fillCircle(ctx, px + 1.4, py - 2.1, 1.5, '#FFFFFF');
                fillCircle(ctx, px - 1.3, py + 1.5, 0.8, 'rgba(255,255,255,0.85)');
            };
            drawEye(-11);
            drawEye(12);

            // Floating oval eyebrows
            const browColor = pal.muzzle || pal.light;
            ctx.fillStyle = browColor;
            ctx.strokeStyle = outline;
            ctx.lineWidth = 1.6;
            const browTilt = isFrightened ? 0.35 : -0.15;
            ctx.beginPath();
            ctx.ellipse(-12, -47 + by, 7.2, 3.3, browTilt, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.ellipse(12, -47 + by, 7.2, 3.3, -browTilt, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Rosy cheek blush on Bingo & Chilli
            if ((type === 'Bingo' || type === 'Chilli') && !isFrightened && pal.blush) {
                ctx.fillStyle = pal.blush;
                ctx.beginPath();
                ctx.ellipse(-18, -21 + by, 5, 3, 0, 0, Math.PI * 2);
                ctx.ellipse(20, -21 + by, 5, 3, 0, 0, Math.PI * 2);
                ctx.fill();
            }

            // 8. Muzzle / Bandit scruffy beard + stubble
            fillRoundRect(ctx, -20.5, -21.5 + by, 43, 23.5, 11.5, pal.muzzle, outline, 2.2);

            if (type === 'Bandit') {
                [[-14, -11], [-10, -7.5], [-6, -12], [14, -11], [18, -7.5], [10, -12]].forEach(([wx, wy]) => {
                    fillCircle(ctx, wx, wy + by, 1.35, '#8D6E63');
                });
            }

            // Nose with glossy specular dot
            ctx.fillStyle = pal.nose;
            ctx.beginPath();
            ctx.ellipse(4, -20.5 + by, 7.8, 5.4, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
            ctx.beginPath();
            ctx.ellipse(2.2, -22 + by, 2.4, 1.3, 0, 0, Math.PI * 2);
            ctx.fill();

            // Mouth (happy open smile + pink tongue when running, or surprised 'O' when frightened)
            ctx.strokeStyle = outline;
            ctx.lineWidth = 2.2;
            ctx.lineCap = 'round';
            if (isFrightened) {
                ctx.fillStyle = '#0D47A1';
                ctx.beginPath();
                ctx.ellipse(4, -7.5 + by, 5, 6, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            } else if (isMoving) {
                ctx.fillStyle = '#7F1D1D';
                ctx.beginPath();
                ctx.arc(3.5, -12 + by, 7.5, 0.05 * Math.PI, 0.95 * Math.PI);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                // Tiny pink tongue
                ctx.fillStyle = '#FF8A80';
                ctx.beginPath();
                ctx.ellipse(4.5, -7.2 + by, 3.8, 2.4, 0, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.beginPath();
                ctx.arc(3.5, -11 + by, 7, 0.15 * Math.PI, 0.85 * Math.PI);
                ctx.stroke();
            }

            // 9. Arms with light paws
            const armWave = isMoving ? Math.sin(animTime * 9) * 10 : Math.sin(animTime * 4) * 4;
            const drawArm = (ax, ay) => {
                fillRoundRect(ctx, ax, ay, 11.5, 24, 5.5, pal.skin, outline, 2.2);
                fillRoundRect(ctx, ax, ay + 16.5, 11.5, 8, 4.5, pal.light, outline, 1.8);
            };
            drawArm(-40.5, -6 + by - armWave * 0.6);
            drawArm(29, -6 + by + armWave * 0.6);

            // 10. Unlockable costume (only the player wears one)
            if (opts.costume && !isFrightened) {
                this.drawCostume(ctx, opts.costume, by);
            }

            // Chattering chill sparkles in frightened mode
            if (isFrightened) {
                const sp = [[-36, -54], [38, -46], [-42, 16]];
                sp.forEach(([sx, sy]) => {
                    ctx.strokeStyle = '#FFFFFF';
                    ctx.lineWidth = 2.2;
                    ctx.beginPath();
                    ctx.moveTo(sx - 4, sy); ctx.lineTo(sx + 4, sy);
                    ctx.moveTo(sx, sy - 4); ctx.lineTo(sx, sy + 4);
                    ctx.stroke();
                });
            }

            ctx.restore();
        }
    };

    const ItemRenderer = {
        // Golden baked Star-Biscuit pellet with radial gradient & sprinkles (for 150px tiles)
        drawDot(ctx, time = 0) {
            const pulse = 1 + Math.sin(time * 5) * 0.08;
            ctx.save();
            ctx.scale(1.45 * pulse, 1.45 * pulse);

            ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
            ctx.beginPath();
            ctx.ellipse(0, 9.5, 10.5, 3.6, 0, 0, Math.PI * 2);
            ctx.fill();

            const grad = ctx.createRadialGradient(-3, -4, 2, 0, 0, 12);
            grad.addColorStop(0, Palette.Dot.goldTop);
            grad.addColorStop(1, Palette.Dot.goldBottom);
            ctx.fillStyle = grad;
            ctx.strokeStyle = Palette.Dot.rim;
            ctx.lineWidth = 2.0;
            ctx.lineJoin = 'round';

            ctx.beginPath();
            const outerR = 11.8;
            const innerR = 6.2;
            for (let i = 0; i < 10; i++) {
                const ang = (Math.PI * i) / 5 - Math.PI / 2;
                const r = i % 2 === 0 ? outerR : innerR;
                const px = Math.cos(ang) * r;
                const py = Math.sin(ang) * r;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Sugar sprinkles & glossy shine
            fillCircle(ctx, -2.5, -2.5, 2.5, Palette.Dot.shine);
            fillCircle(ctx, 3.2, -1.5, 1.1, Palette.Dot.sprinkles[0]);
            fillCircle(ctx, 1.0, 3.4, 1.1, Palette.Dot.sprinkles[1]);
            fillCircle(ctx, -3.5, 2.5, 1.1, Palette.Dot.sprinkles[3]);

            ctx.restore();
        },

        // Corner Power Pellet: Magic Xylophone with metallic key pins & wood grain
        drawXylophone(ctx, time = 0) {
            const pulse = 1 + Math.sin(time * 5) * 0.07;
            const hover = Math.sin(time * 3.2) * 3;
            ctx.save();
            ctx.scale(1.24, 1.24);

            ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
            ctx.beginPath();
            ctx.ellipse(0, 22, 29, 7, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.translate(0, hover);
            ctx.scale(pulse, pulse);

            fillRoundRect(ctx, -29, -15, 58, 30, 7, '#8D6E63', '#4E342E', 2.4);
            ctx.strokeStyle = '#6D4C41';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(-25, -5); ctx.lineTo(25, -5);
            ctx.moveTo(-25, 6); ctx.lineTo(25, 6);
            ctx.stroke();

            Palette.Xylophone.forEach((c, i) => {
                const h = 35 - i * 2.2;
                const kx = -22.5 + i * 7.8;
                fillRoundRect(ctx, kx, -h / 2, 6.4, h, 2.4, c, '#3E2723', 1.5);
                ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
                ctx.fillRect(kx + 1.5, -h / 2 + 2.2, 2, h * 0.45);
                // Metallic pins
                fillCircle(ctx, kx + 3.2, -h / 2 + 4.5, 1.1, '#ECEFF1', '#37474F', 0.6);
                fillCircle(ctx, kx + 3.2, h / 2 - 4.5, 1.1, '#ECEFF1', '#37474F', 0.6);
            });

            ctx.strokeStyle = '#D7CCC8';
            ctx.lineWidth = 2.8;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-16, -21);
            ctx.lineTo(13, 2);
            ctx.moveTo(16, -21);
            ctx.lineTo(-13, 2);
            ctx.stroke();
            fillCircle(ctx, -16, -21, 4.4, '#FF5252', '#B71C1C', 1.5);
            fillCircle(ctx, 16, -21, 4.4, '#42A5F5', '#1565C0', 1.5);

            ctx.restore();
        },

        // Celebratory Giant Pavlova Bonus with ruffled meringue, kiwi seeds, strawberry & mint leaf
        drawBonusPavlova(ctx, time = 0) {
            const bob = Math.sin(time * 4.5) * 4.5;
            const pulse = 1 + Math.sin(time * 6) * 0.06;
            ctx.save();
            ctx.scale(1.45, 1.45);

            const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, 44);
            grad.addColorStop(0, 'rgba(255, 213, 79, 0.62)');
            grad.addColorStop(1, 'rgba(255, 213, 79, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(0, 0, 44, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
            ctx.beginPath();
            ctx.ellipse(0, 20, 28, 7.5, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.translate(0, bob);
            ctx.scale(pulse * 1.12, pulse * 1.12);

            // Ruffled meringue dome
            ctx.beginPath();
            ctx.moveTo(-22, 12);
            ctx.quadraticCurveTo(-18, -20, 0, -23);
            ctx.quadraticCurveTo(18, -20, 22, 12);
            ctx.closePath();
            ctx.fillStyle = Palette.Pavlova.base;
            ctx.fill();
            ctx.strokeStyle = '#BCAAA4';
            ctx.lineWidth = 2.4;
            ctx.stroke();

            // Meringue pleat lines
            ctx.strokeStyle = 'rgba(188, 170, 164, 0.65)';
            ctx.lineWidth = 1.6;
            [-11, -4, 4, 11].forEach(px => {
                ctx.beginPath();
                ctx.moveTo(px * 0.45, -18);
                ctx.quadraticCurveTo(px * 0.9, -2, px, 11);
                ctx.stroke();
            });

            // Whipped cream peak
            fillCircle(ctx, 0, -20, 8, Palette.Pavlova.cream, '#F48FB1', 1.2);
            fillCircle(ctx, -2, -22, 3.2, '#FFFFFF');

            // Mint leaf
            ctx.fillStyle = Palette.Pavlova.mint;
            ctx.strokeStyle = '#1B5E20';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.ellipse(10, -22, 6, 3, -0.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Detailed Kiwi slice with radial lines + seeds
            fillCircle(ctx, 8, -11, 6.2, Palette.Pavlova.kiwi, Palette.Pavlova.kiwiRim, 1.5);
            fillCircle(ctx, 8, -11, 2.2, '#F0F4C3');
            for (let k = 0; k < 6; k++) {
                const ka = (Math.PI * 2 * k) / 6;
                fillCircle(ctx, 8 + Math.cos(ka) * 3.6, -11 + Math.sin(ka) * 3.6, 0.7, '#212121');
            }

            // Halved Strawberry with seeds + Blueberry
            fillCircle(ctx, -8, -11, 5.8, Palette.Pavlova.strawberry, Palette.Pavlova.strawberryDark, 1.5);
            fillCircle(ctx, -9.5, -12, 0.7, '#FFF59D');
            fillCircle(ctx, -6.5, -10, 0.7, '#FFF59D');
            fillCircle(ctx, 0, -4, 4.5, Palette.Pavlova.blueberry, '#283593', 1.2);

            ctx.restore();
        }
    };

    // --- 7. PUBLIC GRAPHICS ENGINE ---
    const GfxEngine = {
        Palette,
        camera: Camera2D,
        baker: TextureBaker,
        particles: ParticleSystem,
        lighting: LightingFX,
        characters: CharacterRenderer,
        items: ItemRenderer,
        worldW: 2850,
        worldH: 1950,

        world: null,

        init(canvas, map, tileSize, world) {
            this.world = world || null;
            this.worldW = map[0].length * tileSize;
            this.worldH = map.length * tileSize;
            this.baker.bakeLawn(map, tileSize);
            this.baker.bakeHedgeRows(map, tileSize);
            this.particles.reset(this.worldW, this.worldH, this.world);
            this.camera.reset();
        },

        reset() {
            this.particles.reset(this.worldW, this.worldH, this.world);
            this.camera.reset();
        },

        update(dt, state) {
            const ts = state.tileSize;
            const px = state.player.x * ts + ts / 2;
            const py = state.player.y * ts + ts / 2;
            this.camera.update(dt, px, py, this.worldW, this.worldH);
            this.particles.update(dt, state);
        },

        renderFrame(ctx, state) {
            const ts = state.tileSize;
            const w = this.worldW;
            const h = this.worldH;
            const map = state.map;
            const s = ts / 100;

            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';

            // Stage 1: Camera2D
            this.camera.apply(ctx, w, h);

            // Stage 2: Baked sunlit flagstones + cubby rug + AO & cast shadows
            if (this.baker.lawnCanvas) {
                ctx.drawImage(this.baker.lawnCanvas, 0, 0);
            }

            // Stage 3: Cloud shadows + warp arrows + ground dust + xylophone glow
            this.lighting.drawCloudShadows(ctx, w, h, state.time);
            this.lighting.drawWarpArrows(ctx, ts, map[0].length, state.tunnelRow ?? 6, state.time);
            this.particles.drawGround(ctx);

            state.items.forEach(it => {
                if (it.type === 'xylophone') {
                    this.lighting.drawXylophoneGlow(ctx, it.x * ts + ts / 2, it.y * ts + ts / 2, state.time, ts);
                }
            });

            // Stage 4: Y-Sorted 2.5D Layer (Autotiled Hedge Row Strips + Items + Player + Bandit & Chilli)
            const queue = [];

            for (let y = 0; y < map.length; y++) {
                const rowImg = this.baker.rowHedgeCanvases[y];
                if (rowImg) {
                    queue.push({
                        sortY: (y + 1) * ts,
                        draw: () => {
                            ctx.drawImage(rowImg, 0, y * ts - this.baker.extraTop);
                        }
                    });
                }
            }

            state.items.forEach(it => {
                queue.push({
                    sortY: it.y * ts + ts * 0.65,
                    draw: () => {
                        ctx.save();
                        ctx.translate(it.x * ts + ts / 2, it.y * ts + ts / 2);
                        if (it.type === 'dot') this.items.drawDot(ctx, state.time);
                        else this.items.drawXylophone(ctx, state.time);
                        ctx.restore();
                    }
                });
            });

            if (state.bonus && state.bonus.active) {
                const b = state.bonus;
                queue.push({
                    sortY: b.y * ts + ts * 0.68,
                    draw: () => {
                        ctx.save();
                        ctx.translate(b.x * ts + ts / 2, b.y * ts + ts / 2);
                        this.items.drawBonusPavlova(ctx, state.time);
                        ctx.restore();
                    }
                });
            }

            const charScale = 0.78 * s;
            queue.push({
                sortY: state.player.y * ts + ts * 0.84,
                draw: () => {
                    ctx.save();
                    ctx.translate(state.player.x * ts + ts / 2, state.player.y * ts + ts / 2 + 6 * s);
                    // Brief friendly blink right after being caught (the player cannot be caught then)
                    if (state.invuln > 0 && Math.floor(state.time * 10) % 2 === 0) ctx.globalAlpha = 0.45;
                    this.characters.drawHeeler(ctx, state.playerChar, state.time, {
                        costume: state.costume,
                        mode: 'normal',
                        facing: state.player.facing,
                        isMoving: !!state.player.isMoving,
                        lookX: state.player.lookX ?? state.player.facing,
                        lookY: state.player.lookY ?? 0,
                        baseScale: charScale
                    });
                    ctx.restore();
                }
            });

            state.enemies.forEach(en => {
                queue.push({
                    sortY: en.y * ts + ts * 0.84,
                    draw: () => {
                        ctx.save();
                        ctx.translate(en.x * ts + ts / 2, en.y * ts + ts / 2 + 6 * s);
                        this.characters.drawHeeler(ctx, en.type, state.time, {
                            mode: en.mode || 'normal',
                            flashing: state.powerTimer > 0 && state.powerTimer <= 2.0,
                            facing: en.facing,
                            isMoving: en.state !== 'inHouse',
                            lookX: en.lookX ?? en.facing,
                            lookY: en.lookY ?? 0,
                            baseScale: charScale
                        });
                        ctx.restore();
                    }
                });
            });

            queue.sort((a, b) => a.sortY - b.sortY);
            for (let i = 0; i < queue.length; i++) {
                queue[i].draw();
            }

            // Stage 5: Foreground particles, popups & emotes
            this.particles.drawForeground(ctx);

            // Stage 6: Restore camera & screen-space LightingFX
            ctx.restore();
            this.lighting.drawWorldTint(ctx, w, h, this.world);
            if (this.world && this.world.night) {
                // Warm lantern glow around the player so the night stays easy to read
                const cam = this.camera;
                const px = state.player.x * ts + ts / 2;
                const py = state.player.y * ts + ts / 2;
                const sx = w / 2 + (px - w / 2 - cam.x) * cam.zoom;
                const sy = h / 2 + (py - h / 2 - cam.y) * cam.zoom;
                const g = ctx.createRadialGradient(sx, sy, ts * 0.25, sx, sy, ts * 3.1);
                g.addColorStop(0, 'rgba(255, 236, 170, 0.62)');
                g.addColorStop(0.5, 'rgba(255, 226, 150, 0.26)');
                g.addColorStop(1, 'rgba(255, 226, 150, 0)');
                ctx.save();
                ctx.globalCompositeOperation = 'screen';
                ctx.fillStyle = g;
                ctx.fillRect(0, 0, w, h);
                ctx.restore();
            }
            if (!this.world || !this.world.night) this.lighting.drawSunbeams(ctx, w, h, state.time);
            this.lighting.drawPostFX(ctx, w, h, state.time, state.powerTimer > 0, clamp(state.powerTimer / (state.powerDuration || 7.0), 0, 1));
        },

        // --- 8. ILLUSTRATED ANIMATED MENU BACKDROP (Queenslander House + Jacaranda Tree) ---
        renderMenuBackground(ctx, w, h, time) {
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';

            const sky = ctx.createLinearGradient(0, 0, 0, h);
            sky.addColorStop(0, '#5BC0EB');
            sky.addColorStop(0.65, '#B3E5FC');
            sky.addColorStop(1, '#E1F5FE');
            ctx.fillStyle = sky;
            ctx.fillRect(0, 0, w, h);

            // Sun + rotating rays
            const sunX = w * 0.13;
            const sunY = h * 0.17;
            ctx.save();
            ctx.translate(sunX, sunY);
            ctx.rotate(time * 0.15);
            for (let i = 0; i < 10; i++) {
                ctx.rotate((Math.PI * 2) / 10);
                ctx.fillStyle = 'rgba(255, 245, 157, 0.25)';
                ctx.beginPath();
                ctx.moveTo(-14, 0);
                ctx.lineTo(14, 0);
                ctx.lineTo(36, 180);
                ctx.lineTo(-36, 180);
                ctx.closePath();
                ctx.fill();
            }
            ctx.restore();

            const sunGlow = ctx.createRadialGradient(sunX, sunY, 20, sunX, sunY, 115);
            sunGlow.addColorStop(0, '#FFF59D');
            sunGlow.addColorStop(0.5, 'rgba(255, 238, 88, 0.55)');
            sunGlow.addColorStop(1, 'rgba(255, 238, 88, 0)');
            ctx.fillStyle = sunGlow;
            ctx.beginPath();
            ctx.arc(sunX, sunY, 115, 0, Math.PI * 2);
            ctx.fill();
            fillCircle(ctx, sunX, sunY, 44, '#FFEE58');

            // Layered fluffy clouds with soft shaded undersides
            const clouds = [
                { base: 140, y: 105, spd: 18, sc: 1.0 },
                { base: 560, y: 78, spd: 12, sc: 0.82 },
                { base: 860, y: 145, spd: 22, sc: 1.15 }
            ];
            clouds.forEach(cl => {
                const cx = ((cl.base + time * cl.spd) % (w + 260)) - 130;
                ctx.save();
                ctx.translate(cx, cl.y);
                ctx.scale(cl.sc, cl.sc);
                ctx.fillStyle = 'rgba(179, 229, 252, 0.72)';
                ctx.beginPath();
                ctx.ellipse(2, 20, 56, 16, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
                ctx.beginPath();
                ctx.arc(-36, 10, 26, 0, Math.PI * 2);
                ctx.arc(0, 0, 36, 0, Math.PI * 2);
                ctx.arc(38, 12, 24, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            });

            // Distant rolling Brisbane hills
            ctx.fillStyle = '#A5D6A7';
            ctx.beginPath();
            ctx.moveTo(0, h * 0.76);
            ctx.quadraticCurveTo(w * 0.28, h * 0.63, w * 0.58, h * 0.74);
            ctx.quadraticCurveTo(w * 0.82, h * 0.82, w, h * 0.68);
            ctx.lineTo(w, h);
            ctx.lineTo(0, h);
            ctx.closePath();
            ctx.fill();

            // Iconic Heeler Queenslander house silhouette on the right hillside
            const hx = w * 0.77;
            const hy = h * 0.67;
            ctx.save();
            ctx.translate(hx, hy);
            // Main timber walls
            fillRoundRect(ctx, -78, -56, 156, 74, 4, '#FFF8E1', '#D7CCC8', 2);
            // Verandah porch + railing
            fillRoundRect(ctx, -84, -14, 168, 32, 3, '#EFEBE9', '#BCAAA4', 2);
            ctx.strokeStyle = '#8D6E63';
            ctx.lineWidth = 3;
            [-72, -36, 0, 36, 72].forEach(px => {
                ctx.beginPath(); ctx.moveTo(px, -14); ctx.lineTo(px, 18); ctx.stroke();
            });
            // Pitched Queenslander corrugated roof
            ctx.fillStyle = '#78909C';
            ctx.strokeStyle = '#455A64';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(-94, -52);
            ctx.lineTo(0, -104);
            ctx.lineTo(94, -52);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // Warm sunlit windows
            fillRoundRect(ctx, -56, -42, 26, 22, 3, '#FFE082', '#8D6E63', 2);
            fillRoundRect(ctx, 30, -42, 26, 22, 3, '#FFE082', '#8D6E63', 2);
            ctx.restore();

            // Blooming purple Jacaranda tree on the left hillside
            const jx = w * 0.14;
            const jy = h * 0.74;
            ctx.save();
            ctx.translate(jx, jy);
            fillRoundRect(ctx, -10, -52, 20, 68, 6, '#795548', '#4E342E', 2);
            [[-32, -58, 34, '#AB47BC'], [28, -54, 32, '#BA68C8'], [0, -76, 40, '#CE93D8'], [-14, -42, 28, '#9C27B0']].forEach(([cx, cy, r, col]) => {
                fillCircle(ctx, cx, cy, r, col);
            });
            ctx.restore();

            // Foreground hill & swaying hedges
            ctx.fillStyle = '#81C784';
            ctx.beginPath();
            ctx.moveTo(0, h * 0.84);
            ctx.quadraticCurveTo(w * 0.36, h * 0.75, w * 0.72, h * 0.83);
            ctx.quadraticCurveTo(w * 0.90, h * 0.87, w, h * 0.79);
            ctx.lineTo(w, h);
            ctx.lineTo(0, h);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = '#4CAF50';
            for (let bx = -20; bx <= w + 40; bx += 68) {
                const swayY = Math.sin(time * 2 + bx * 0.03) * 3;
                fillCircle(ctx, bx, h - 18 + swayY, 48, bx % 136 === 0 ? '#43A047' : '#4CAF50');
            }
        }
    };

    global.GfxEngine = GfxEngine;
})(window);