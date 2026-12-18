/**
 * Rasterizes Ludo Studio (Bluey TV show) 2D vector SVG illustrations via Playwright Chromium
 * at 2x supersampling into transparent PNGs (assets/), compact WebP data URIs (assets_bundle.js),
 * and a visual verification contact sheet.
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const ASSETS_DIR = path.join(ROOT, 'assets');
const BUNDLE_PATH = path.join(ROOT, 'assets_bundle.js');
const CONTACT_SHEET_PATH = path.join(ROOT, 'assets', 'contact_sheet.png');

// Helper to build authentic Bluey/Ludo Studio CelAction2D Heeler SVGs
function buildHeelerSvg({
    scale = 1,
    body,
    bodyDark,
    outline,
    patch,
    innerEar,
    foreheadStripe,
    muzzle,
    belly,
    brow,
    nose,
    feetColor,
    handColor,
    maskContinuous = false,
    hasBeard = false,
    hasLash = false,
    pose = 'walk1', // walk1 | walk2 | blink | scared1 | scared2
    isAdult = false,
    isBroad = false
}) {
    const bw = isBroad ? 104 : (isAdult ? 94 : 92);
    const bh = isAdult ? 148 : 132;
    const cx = 128;
    const baseY = 224;
    const bodyTop = baseY - bh - 12;
    const halfW = bw / 2;

    const bobY = (pose === 'walk2') ? -5 : (pose === 'scared2' ? -3 : 0);
    const bodyTilt = (pose === 'walk1') ? -1.8 : (pose === 'walk2' ? 2.0 : (pose === 'scared1' ? -2.8 : (pose === 'scared2' ? 2.8 : 0)));
    const tailWag = (pose === 'walk2' || pose === 'scared2') ? -16 : 10;

    const lLegY = (pose === 'walk2') ? -7 : 0;
    const rLegY = (pose === 'walk1') ? -5 : 0;
    const armShift = (pose === 'walk2') ? -10 : 8;
    const scaredPose = pose === 'scared1' || pose === 'scared2';

    const leftEyeX = cx - 9;
    const rightEyeX = cx + 19;
    const eyeY = bodyTop + 44;

    // Ears geometry
    const earSpread = isAdult ? 28 : 27;
    const earTipY = bodyTop - (isAdult ? 32 : 30);

    // Scared jitter offsets
    const jx = pose === 'scared1' ? -1.5 : (pose === 'scared2' ? 1.5 : 0);

    return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
  <defs>
    <linearGradient id="furGrad" x1="0" y1="0" x2="0.8" y2="1">
      <stop offset="0%" stop-color="${body}" />
      <stop offset="72%" stop-color="${body}" />
      <stop offset="100%" stop-color="${bodyDark}" />
    </linearGradient>
    <linearGradient id="muzGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${muzzle}" />
      <stop offset="100%" stop-color="${belly}" />
    </linearGradient>
    <filter id="softPaper" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.065" numOctaves="2" result="noise" />
      <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.045 0" in="noise" result="softNoise" />
      <feComposite in="softNoise" in2="SourceGraphic" operator="atop" />
    </filter>
  </defs>

  <g transform="translate(${cx}, ${baseY}) scale(${scale}) translate(${-cx}, ${-baseY})">
    <g transform="translate(${jx}, ${bobY}) rotate(${bodyTilt}, ${cx}, ${baseY - 40})" filter="url(#softPaper)">

      <!-- Back Arm (Right side, peeking ahead) -->
      ${scaredPose ? `
      <g transform="translate(${cx + halfW - 6}, ${bodyTop + 80}) rotate(-48)">
        <rect x="-4" y="-8" width="28" height="16" rx="8" fill="${bodyDark}" stroke="${outline}" stroke-width="3.2" />
        <ellipse cx="22" cy="0" rx="8" ry="7" fill="${handColor}" stroke="${outline}" stroke-width="2.8" />
      </g>` : `
      <g transform="translate(${cx + halfW - 5}, ${bodyTop + 84}) rotate(${18 + armShift * 0.9})">
        <rect x="-3" y="-7" width="27" height="15" rx="7.5" fill="${body}" stroke="${outline}" stroke-width="3.2" />
        <ellipse cx="21" cy="0.5" rx="7.5" ry="6.5" fill="${handColor}" stroke="${outline}" stroke-width="2.8" />
      </g>`}

      <!-- Wagging Two-Tone Tail -->
      <g transform="translate(${cx - halfW + 4}, ${baseY - 30}) rotate(${tailWag})">
        <path d="M 2,0 C -18,-4 -30,-20 -25,-34 C -21,-43 -10,-40 -7,-30 C -4,-20 2,-10 5,-4 Z"
              fill="${body}" stroke="${outline}" stroke-width="3.4" stroke-linejoin="round" />
        <path d="M -25,-22 C -26,-31 -22,-39 -15,-39 C -10,-39 -7,-31 -10,-22 Z"
              fill="${patch}" />
      </g>

      <!-- Left & Right Legs -->
      <g transform="translate(0, ${lLegY})">
        <rect x="${cx - 26}" y="${baseY - 22}" width="15" height="22" rx="7" fill="${body}" stroke="${outline}" stroke-width="3.4" />
        <ellipse cx="${cx - 16}" cy="${baseY}" rx="12.5" ry="6.8" fill="${feetColor}" stroke="${outline}" stroke-width="3.2" />
      </g>
      <g transform="translate(0, ${rLegY})">
        <rect x="${cx + 9}" y="${baseY - 22}" width="15" height="22" rx="7" fill="${bodyDark}" stroke="${outline}" stroke-width="3.4" />
        <ellipse cx="${cx + 20}" cy="${baseY}" rx="12.5" ry="6.8" fill="${feetColor}" stroke="${outline}" stroke-width="3.2" />
      </g>

      <!-- Left Ear (back) & Right Ear (front) -->
      <g>
        <path d="M ${cx - earSpread - 10},${bodyTop + 14}
                 C ${cx - earSpread - 14},${bodyTop - 10} ${cx - earSpread - 4},${earTipY} ${cx - earSpread + 5},${earTipY}
                 C ${cx - earSpread + 15},${earTipY} ${cx - 8},${bodyTop - 8} ${cx - 5},${bodyTop + 10} Z"
              fill="${patch}" stroke="${outline}" stroke-width="3.6" stroke-linejoin="round" />
        <path d="M ${cx - earSpread - 3},${bodyTop + 8}
                 C ${cx - earSpread - 4},${bodyTop - 6} ${cx - earSpread + 1},${earTipY + 11} ${cx - earSpread + 5},${earTipY + 11}
                 C ${cx - earSpread + 10},${earTipY + 11} ${cx - 14},${bodyTop - 3} ${cx - 12},${bodyTop + 8} Z"
              fill="${innerEar}" />

        <path d="M ${cx + 8},${bodyTop + 10}
                 C ${cx + 12},${bodyTop - 8} ${cx + earSpread - 4},${earTipY} ${cx + earSpread + 5},${earTipY}
                 C ${cx + earSpread + 15},${earTipY} ${cx + earSpread + 16},${bodyTop - 10} ${cx + earSpread + 12},${bodyTop + 16} Z"
              fill="${patch}" stroke="${outline}" stroke-width="3.6" stroke-linejoin="round" />
        <path d="M ${cx + 14},${bodyTop + 8}
                 C ${cx + 16},${bodyTop - 3} ${cx + earSpread - 1},${earTipY + 11} ${cx + earSpread + 4},${earTipY + 11}
                 C ${cx + earSpread + 9},${earTipY + 11} ${cx + earSpread + 8},${bodyTop - 5} ${cx + earSpread + 6},${bodyTop + 8} Z"
              fill="${innerEar}" />
      </g>

      <!-- Rounded-Squircle Loaf Body & Head -->
      <path d="M ${cx - halfW + 7},${bodyTop + 18}
               C ${cx - halfW + 9},${bodyTop - 3} ${cx + halfW - 9},${bodyTop - 3} ${cx + halfW - 7},${bodyTop + 18}
               C ${cx + halfW - 2},${bodyTop + bh * 0.45} ${cx + halfW + 4},${baseY - 40} ${cx + halfW - 4},${baseY - 17}
               C ${cx + halfW - 10},${baseY - 8} ${cx - halfW + 10},${baseY - 8} ${cx - halfW + 4},${baseY - 17}
               C ${cx - halfW - 4},${baseY - 40} ${cx - halfW + 2},${bodyTop + bh * 0.45} ${cx - halfW + 7},${bodyTop + 18} Z"
            fill="url(#furGrad)" stroke="${outline}" stroke-width="3.8" stroke-linejoin="round" />

      <!-- Side Shoulder Spot (Bluey/Bingo/Bandit Heeler marking) -->
      <ellipse cx="${cx - halfW + 8}" cy="${bodyTop + bh * 0.62}" rx="11" ry="18" fill="${patch}" opacity="0.88" />
      <ellipse cx="${cx + halfW - 8}" cy="${bodyTop + bh * 0.56}" rx="6.5" ry="11" fill="${patch}" opacity="0.72" />

      <!-- Tummy Oval Patch -->
      <ellipse cx="${cx + 4}" cy="${bodyTop + bh * 0.72}" rx="${halfW * 0.50}" ry="${bh * 0.20}" fill="${belly}" />

      <!-- Face Markings: Bandit Continuous Mask OR Dual Eye Patches + Forehead Stripe -->
      ${maskContinuous ? `
        <path d="M ${cx - halfW + 6},${eyeY - 16}
                 C ${cx - 22},${eyeY - 30} ${cx + 28},${eyeY - 30} ${cx + halfW - 5},${eyeY - 14}
                 L ${cx + halfW - 4},${eyeY + 14}
                 C ${cx + 22},${eyeY + 20} ${cx - 16},${eyeY + 20} ${cx - halfW + 5},${eyeY + 12} Z"
              fill="${patch}" />
        <!-- Bandit crown patch -->
        <ellipse cx="${cx - 1}" cy="${bodyTop + 13}" rx="14" ry="8" fill="${patch}" />
      ` : `
        <path d="M ${cx - halfW + 6},${eyeY - 16}
                 C ${cx - 28},${eyeY - 28} ${cx - 5},${eyeY - 26} ${cx + 1},${eyeY - 12}
                 C ${cx + 2},${eyeY + 6} ${cx - 6},${eyeY + 18} ${cx - halfW + 6},${eyeY + 13} Z"
              fill="${patch}" />
        <path d="M ${cx + 11},${eyeY - 14}
                 C ${cx + 15},${eyeY - 26} ${cx + 36},${eyeY - 26} ${cx + halfW - 5},${eyeY - 13}
                 C ${cx + halfW - 4},${eyeY + 12} ${cx + 18},${eyeY + 18} ${cx + 10},${eyeY + 6} Z"
              fill="${patch}" />
        <!-- Signature vertical forehead stripe -->
        <path d="M ${cx + 1},${bodyTop + 5}
                 C ${cx + 10},${bodyTop + 4} ${cx + 12},${eyeY - 6} ${cx + 8},${eyeY + 4}
                 C ${cx + 5},${eyeY + 8} ${cx + 1},${eyeY + 5} ${cx + 1},${bodyTop + 5} Z"
              fill="${foreheadStripe}" />
      `}

      <!-- Chin Beard & Cheek Speckles (Bandit) or Soft Blush -->
      ${hasBeard ? `
        <path d="M ${cx - 22},${eyeY + 28}
                 C ${cx - 24},${eyeY + 48} ${cx + 34},${eyeY + 49} ${cx + 35},${eyeY + 26}
                 C ${cx + 22},${eyeY + 34} ${cx - 10},${eyeY + 34} ${cx - 22},${eyeY + 28} Z"
              fill="#D4DCE3" opacity="0.92" />
      ` : ''}

      <!-- Large Muzzle -->
      <path d="M ${cx - 20},${eyeY + 16}
               C ${cx - 22},${eyeY + 6} ${cx + 30},${eyeY + 6} ${cx + 36},${eyeY + 16}
               C ${cx + 42},${eyeY + 26} ${cx + 34},${eyeY + 41} ${cx + 8},${eyeY + 41}
               C ${cx - 16},${eyeY + 41} ${cx - 23},${eyeY + 29} ${cx - 20},${eyeY + 16} Z"
            fill="url(#muzGrad)" stroke="${outline}" stroke-width="2.4" stroke-linejoin="round" />

      ${hasBeard ? `
        <circle cx="${cx - 11}" cy="${eyeY + 31}" r="1.7" fill="#7D8C9C" />
        <circle cx="${cx - 4}" cy="${eyeY + 35}" r="1.8" fill="#7D8C9C" />
        <circle cx="${cx + 5}" cy="${eyeY + 36}" r="1.6" fill="#7D8C9C" />
        <circle cx="${cx + 17}" cy="${eyeY + 34}" r="1.7" fill="#7D8C9C" />
        <circle cx="${cx + 25}" cy="${eyeY + 30}" r="1.6" fill="#7D8C9C" />
      ` : ''}

      <!-- Eyelashes for Chilli -->
      ${hasLash ? `
        <path d="M ${leftEyeX - 10},${eyeY - 12} L ${leftEyeX - 15},${eyeY - 16} M ${rightEyeX + 10},${eyeY - 12} L ${rightEyeX + 15},${eyeY - 16}"
              stroke="${outline}" stroke-width="2.4" stroke-linecap="round" />
      ` : ''}

      <!-- Large Vertical Oval Eyes -->
      ${pose === 'blink' ? `
        <path d="M ${leftEyeX - 9},${eyeY + 2} Q ${leftEyeX},${eyeY - 8} ${leftEyeX + 9},${eyeY + 2}"
              fill="none" stroke="#141F2D" stroke-width="4.4" stroke-linecap="round" />
        <path d="M ${rightEyeX - 8},${eyeY + 2} Q ${rightEyeX},${eyeY - 8} ${rightEyeX + 8},${eyeY + 2}"
              fill="none" stroke="#141F2D" stroke-width="4.4" stroke-linecap="round" />
      ` : `
        <ellipse cx="${leftEyeX}" cy="${eyeY - 1}" rx="10.5" ry="15" fill="#FFFFFF" stroke="${outline}" stroke-width="2.2" />
        <ellipse cx="${rightEyeX}" cy="${eyeY - 1}" rx="10" ry="14.5" fill="#FFFFFF" stroke="${outline}" stroke-width="2.2" />
        <!-- Solid dark oval pupils (Bluey signature: no anime highlights) -->
        <ellipse cx="${leftEyeX + 3.2}" cy="${eyeY + 0.5}" rx="${scaredPose ? 3.5 : 4.8}" ry="${scaredPose ? 5.2 : 7.5}" fill="#141F2D" />
        <ellipse cx="${rightEyeX + 3.2}" cy="${eyeY + 0.5}" rx="${scaredPose ? 3.3 : 4.6}" ry="${scaredPose ? 5.0 : 7.3}" fill="#141F2D" />
      `}

      <!-- Iconic Bean Eyebrows -->
      <ellipse cx="${leftEyeX - 1}" cy="${eyeY - (scaredPose ? 23 : 20)}" rx="8.5" ry="4.4"
               transform="rotate(${scaredPose ? -14 : -8}, ${leftEyeX}, ${eyeY - 20})"
               fill="${brow}" stroke="${outline}" stroke-width="1.6" />
      <ellipse cx="${rightEyeX + 1}" cy="${eyeY - (scaredPose ? 23 : 20)}" rx="8.5" ry="4.4"
               transform="rotate(${scaredPose ? 14 : 8}, ${rightEyeX}, ${eyeY - 20})"
               fill="${brow}" stroke="${outline}" stroke-width="1.6" />

      <!-- Muzzle Smile or Scared Mouth -->
      ${scaredPose ? `
        <path d="M ${cx - 4},${eyeY + 29} L ${cx + 2},${eyeY + 25} L ${cx + 8},${eyeY + 30} L ${cx + 15},${eyeY + 25} L ${cx + 21},${eyeY + 29}"
              fill="none" stroke="${outline}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
      ` : `
        <path d="M ${cx - 3},${eyeY + 24} C ${cx + 4},${eyeY + 36} ${cx + 22},${eyeY + 35} ${cx + 26},${eyeY + 22} Z"
              fill="#6E2832" stroke="${outline}" stroke-width="2.2" stroke-linejoin="round" />
        <path d="M ${cx + 4},${eyeY + 29} C ${cx + 9},${eyeY + 27} ${cx + 17},${eyeY + 27} ${cx + 21},${eyeY + 30} C ${cx + 16},${eyeY + 34} ${cx + 9},${eyeY + 34} ${cx + 4},${eyeY + 29} Z"
              fill="#F48FB1" />
      `}

      <!-- Rounded Dark Nose with Subtle Matte Sheen -->
      <ellipse cx="${cx + 15}" cy="${eyeY + 13}" rx="7.6" ry="5.6" fill="${nose}" />
      <ellipse cx="${cx + 13}" cy="${eyeY + 11.2}" rx="2.6" ry="1.3" fill="rgba(255,255,255,0.45)" />

      <!-- Front Arm (Left side of sprite) -->
      ${scaredPose ? `
      <g transform="translate(${cx - halfW + 7}, ${bodyTop + 80}) rotate(-132)">
        <rect x="-4" y="-8" width="28" height="16" rx="8" fill="${body}" stroke="${outline}" stroke-width="3.2" />
        <ellipse cx="22" cy="0" rx="8" ry="7" fill="${handColor}" stroke="${outline}" stroke-width="2.8" />
      </g>` : `
      <g transform="translate(${cx - halfW + 8}, ${bodyTop + 84}) rotate(${152 - armShift})">
        <rect x="-3" y="-7.5" width="27" height="15" rx="7.5" fill="${body}" stroke="${outline}" stroke-width="3.2" />
        <ellipse cx="22" cy="0" rx="7.5" ry="6.5" fill="${handColor}" stroke="${outline}" stroke-width="2.8" />
      </g>`}

    </g>
  </g>
</svg>`;
}

const BLUEY_PAL = {
    scale: 0.94,
    body: '#74AFE7', bodyDark: '#5B9AD6', outline: '#2D5283',
    patch: '#315C96', innerEar: '#F2CFA0', foreheadStripe: '#BBE0FA',
    muzzle: '#F7E2BC', belly: '#BCE1FA', brow: '#EBC68E',
    nose: '#1E2F47', feetColor: '#9ACCF2', handColor: '#9ACCF2',
    isAdult: false, isBroad: false
};

const BINGO_PAL = {
    scale: 0.85,
    body: '#F2A157', bodyDark: '#E3873D', outline: '#8F421A',
    patch: '#C85B27', innerEar: '#FFE2BA', foreheadStripe: '#FFF4DA',
    muzzle: '#FFF0D6', belly: '#FFE3BF', brow: '#FFE1B0',
    nose: '#462210', feetColor: '#FFE8C7', handColor: '#FFE8C7',
    isAdult: false, isBroad: false
};

const BANDIT_PAL = {
    scale: 1.0,
    body: '#6B9ED3', bodyDark: '#5587BE', outline: '#233A59',
    patch: '#243957', innerEar: '#ECC690', foreheadStripe: '#A5CFF4',
    muzzle: '#F2DEC0', belly: '#AED4F5', brow: '#E6BC7D',
    nose: '#1A2738', feetColor: '#93C1EB', handColor: '#93C1EB',
    maskContinuous: true, hasBeard: true,
    isAdult: true, isBroad: true
};

const CHILLI_PAL = {
    scale: 0.98,
    body: '#EB904B', bodyDark: '#D97834', outline: '#8D3D19',
    patch: '#B64B21', innerEar: '#FFDDB3', foreheadStripe: '#FFF1D4',
    muzzle: '#FDECD1', belly: '#FFE0BD', brow: '#FFE0B5',
    nose: '#46200F', feetColor: '#FDE2BE', handColor: '#FDE2BE',
    hasLash: true, isAdult: true, isBroad: false
};

const SCARED_PAL = {
    body: '#88C2F4', bodyDark: '#6CA7DF', outline: '#2A598A',
    patch: '#4B82BC', innerEar: '#D6EBFF', foreheadStripe: '#E3F3FF',
    muzzle: '#EAF5FF', belly: '#D4EBFF', brow: '#E1F1FF',
    nose: '#234469', feetColor: '#B5DCFC', handColor: '#B5DCFC'
};

function buildHedgeSvg() {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="224" height="224" viewBox="0 0 224 224">
  <defs>
    <radialGradient id="bushMid" cx="0.45" cy="0.35" r="0.68">
      <stop offset="0%" stop-color="#87CB6B" />
      <stop offset="68%" stop-color="#6EB656" />
      <stop offset="100%" stop-color="#51943F" />
    </radialGradient>
    <radialGradient id="bushTop" cx="0.4" cy="0.3" r="0.65">
      <stop offset="0%" stop-color="#A8DE7D" />
      <stop offset="70%" stop-color="#86CA68" />
      <stop offset="100%" stop-color="#68AD52" />
    </radialGradient>
    <filter id="foliageGrain" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.07" numOctaves="2" result="n" />
      <feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.06 0" in="n" result="gn" />
      <feComposite in="gn" in2="SourceGraphic" operator="atop" />
    </filter>
  </defs>
  <g filter="url(#foliageGrain)">
    <!-- Warm timber garden edging along bottom -->
    <rect x="26" y="170" width="172" height="22" rx="9" fill="#B57B48" stroke="#7A4B26" stroke-width="3" />
    <line x1="36" y1="176" x2="188" y2="176" stroke="#D19863" stroke-width="3" stroke-linecap="round" opacity="0.7" />

    <!-- Deep sage bush silhouette -->
    <path d="M 32,162 C 16,138 22,94 42,74 C 46,42 78,24 112,26 C 146,24 178,42 182,74 C 202,94 208,138 192,162 C 180,179 144,182 112,182 C 80,182 44,179 32,162 Z"
          fill="#4A893A" stroke="#3D7031" stroke-width="4" stroke-linejoin="round" />

    <!-- Overlapping lush gouache foliage puffs -->
    <circle cx="62" cy="128" r="42" fill="url(#bushMid)" />
    <circle cx="162" cy="128" r="42" fill="url(#bushMid)" />
    <circle cx="112" cy="134" r="46" fill="url(#bushMid)" />
    <circle cx="68" cy="84" r="40" fill="url(#bushTop)" />
    <circle cx="156" cy="84" r="40" fill="url(#bushTop)" />
    <circle cx="112" cy="70" r="46" fill="url(#bushTop)" />
    <circle cx="112" cy="108" r="40" fill="url(#bushTop)" />

    <!-- Sunlit dappled leaf highlights -->
    <ellipse cx="92" cy="54" rx="22" ry="13" fill="#BEEA94" opacity="0.58" />
    <ellipse cx="144" cy="72" rx="18" ry="11" fill="#BEEA94" opacity="0.48" />
    <ellipse cx="66" cy="104" rx="16" ry="10" fill="#BEEA94" opacity="0.42" />

    <!-- Soft leaf arc accents -->
    <path d="M 88,68 Q 97,60 106,68" fill="none" stroke="#539342" stroke-width="2.6" stroke-linecap="round" opacity="0.55" />
    <path d="M 134,94 Q 143,86 152,94" fill="none" stroke="#539342" stroke-width="2.6" stroke-linecap="round" opacity="0.55" />
    <path d="M 60,124 Q 68,116 76,124" fill="none" stroke="#539342" stroke-width="2.6" stroke-linecap="round" opacity="0.55" />

    <!-- Pastel Bluey backyard blossoms -->
    <g transform="translate(70, 82)">
      <circle cx="0" cy="-6" r="4.8" fill="#F8A8C8" /><circle cx="6" cy="-1" r="4.8" fill="#F8A8C8" />
      <circle cx="4" cy="6" r="4.8" fill="#F8A8C8" /><circle cx="-4" cy="6" r="4.8" fill="#F8A8C8" />
      <circle cx="-6" cy="-1" r="4.8" fill="#F8A8C8" /><circle cx="0" cy="1" r="3.2" fill="#FFE066" />
    </g>
    <g transform="translate(150, 108) scale(0.9)">
      <circle cx="0" cy="-6" r="4.8" fill="#C9B0F5" /><circle cx="6" cy="-1" r="4.8" fill="#C9B0F5" />
      <circle cx="4" cy="6" r="4.8" fill="#C9B0F5" /><circle cx="-4" cy="6" r="4.8" fill="#C9B0F5" />
      <circle cx="-6" cy="-1" r="4.8" fill="#C9B0F5" /><circle cx="0" cy="1" r="3.2" fill="#FFF3B0" />
    </g>
    <g transform="translate(110, 138) scale(0.85)">
      <circle cx="0" cy="-6" r="4.8" fill="#FFFDF4" /><circle cx="6" cy="-1" r="4.8" fill="#FFFDF4" />
      <circle cx="4" cy="6" r="4.8" fill="#FFFDF4" /><circle cx="-4" cy="6" r="4.8" fill="#FFFDF4" />
      <circle cx="-6" cy="-1" r="4.8" fill="#FFFDF4" /><circle cx="0" cy="1" r="3.2" fill="#FFCA3A" />
    </g>
  </g>
</svg>`;
}

function buildStarSvg() {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
  <defs>
    <radialGradient id="starGold" cx="0.4" cy="0.32" r="0.65">
      <stop offset="0%" stop-color="#FFF4A3" />
      <stop offset="55%" stop-color="#FFD84D" />
      <stop offset="100%" stop-color="#F2A922" />
    </radialGradient>
  </defs>
  <path d="M 80,22
           C 86,22 93,48 97,53
           C 101,58 134,58 137,65
           C 140,71 114,89 112,95
           C 111,101 122,129 116,134
           C 110,139 87,121 80,121
           C 73,121 50,139 44,134
           C 38,129 49,101 48,95
           C 46,89 20,71 23,65
           C 26,58 59,58 63,53
           C 67,48 74,22 80,22 Z"
        fill="url(#starGold)" stroke="#9B6216" stroke-width="6" stroke-linejoin="round" />
  <ellipse cx="69" cy="54" rx="10" ry="5.5" transform="rotate(-28 69 54)" fill="#FFFBE0" opacity="0.88" />
  <circle cx="57" cy="68" r="3.2" fill="#FFFBE0" opacity="0.8" />
</svg>`;
}

function buildXylophoneSvg() {
    const keys = [
        { x: 34, h: 90, fill: '#FF7B7B', edge: '#C74B4B' },
        { x: 58, h: 80, fill: '#FFB15E', edge: '#C7752C' },
        { x: 82, h: 70, fill: '#FFE266', edge: '#C7A32A' },
        { x: 106, h: 60, fill: '#7EE09B', edge: '#3C9E59' },
        { x: 130, h: 52, fill: '#7CC6FE', edge: '#367AB8' }
    ];
    return `<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 192 192">
  <!-- Warm cream-wood base rails -->
  <path d="M 24,52 L 166,70 L 166,130 L 24,148 Z" fill="#F2D29B" stroke="#8C5D2E" stroke-width="5" stroke-linejoin="round" />
  <path d="M 30,66 L 160,80" stroke="#B68049" stroke-width="6" stroke-linecap="round" />
  <path d="M 30,132 L 160,118" stroke="#B68049" stroke-width="6" stroke-linecap="round" />
  <!-- Rainbow pastel xylophone tone bars -->
  ${keys.map(k => {
      const y = 96 - k.h / 2;
      return `<rect x="${k.x}" y="${y}" width="21" height="${k.h}" rx="8.5" fill="${k.fill}" stroke="${k.edge}" stroke-width="3.6" />
              <circle cx="${k.x + 10.5}" cy="${y + 11}" r="2.6" fill="#FFF7DA" stroke="${k.edge}" stroke-width="1.3" />
              <circle cx="${k.x + 10.5}" cy="${y + k.h - 11}" r="2.6" fill="#FFF7DA" stroke="${k.edge}" stroke-width="1.3" />`;
  }).join('')}
  <!-- Two wooden mallets -->
  <g transform="translate(88, 42) rotate(-24)">
    <rect x="-34" y="-3" width="66" height="6" rx="3" fill="#E8BE82" stroke="#7A4F24" stroke-width="2.4" />
    <circle cx="-36" cy="0" r="8" fill="#5BC0F8" stroke="#2D5A88" stroke-width="2.6" />
  </g>
  <g transform="translate(114, 152) rotate(14)">
    <rect x="-34" y="-3" width="64" height="6" rx="3" fill="#E8BE82" stroke="#7A4F24" stroke-width="2.4" />
    <circle cx="32" cy="0" r="8" fill="#FF7B7B" stroke="#8C3636" stroke-width="2.6" />
  </g>
</svg>`;
}

function buildPavlovaSvg() {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 192 192">
  <!-- Pastel sky-blue ceramic plate -->
  <ellipse cx="96" cy="128" rx="74" ry="34" fill="#9BD1F2" stroke="#3F74A6" stroke-width="4.5" />
  <ellipse cx="96" cy="124" rx="56" ry="23" fill="#CBEAFF" stroke="#6FA8D6" stroke-width="2.4" />
  <!-- Fluffy scalloped meringue base -->
  <path d="M 46,120
           C 38,104 46,84 62,76
           C 72,64 120,64 130,76
           C 146,84 154,104 146,120
           C 138,136 122,138 96,138
           C 70,138 54,136 46,120 Z"
        fill="#FFFBF2" stroke="#C89F74" stroke-width="4" stroke-linejoin="round" />
  <!-- Whipped cream cloud scallops -->
  <ellipse cx="68" cy="84" rx="18" ry="12" fill="#FFFFFF" />
  <ellipse cx="96" cy="78" rx="22" ry="14" fill="#FFFFFF" />
  <ellipse cx="124" cy="84" rx="18" ry="12" fill="#FFFFFF" />
  <!-- Sliced green kiwi & berries on top -->
  <g transform="translate(76, 82) rotate(-14)">
    <ellipse cx="0" cy="0" rx="16" ry="11" fill="#8CD457" stroke="#4D8A2B" stroke-width="2.5" />
    <ellipse cx="0" cy="0" rx="6" ry="4" fill="#EAF7B5" />
    <circle cx="-8" cy="-3" r="1.3" fill="#2A3E1A" /><circle cx="8" cy="3" r="1.3" fill="#2A3E1A" />
    <circle cx="-5" cy="5" r="1.3" fill="#2A3E1A" /><circle cx="5" cy="-5" r="1.3" fill="#2A3E1A" />
  </g>
  <!-- Strawberries -->
  <path d="M 108,68 C 118,64 128,74 122,86 C 116,94 104,90 102,80 C 101,74 104,70 108,68 Z" fill="#F25C69" stroke="#992B38" stroke-width="2.6" />
  <path d="M 110,68 L 116,62 L 122,69 Z" fill="#6BBF59" stroke="#3F7A33" stroke-width="1.6" />
  <circle cx="94" cy="96" r="6.5" fill="#4669B8" stroke="#283F73" stroke-width="2.2" />
  <circle cx="116" cy="97" r="6.5" fill="#4669B8" stroke="#283F73" stroke-width="2.2" />
  <circle cx="68" cy="98" r="6" fill="#F25C69" stroke="#992B38" stroke-width="2.2" />
</svg>`;
}

function buildKiwiRugSvg() {
    let scallops = '';
    const n = 26;
    for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const x = 180 + Math.cos(a) * 154;
        const y = 120 + Math.sin(a) * 94;
        scallops += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="15" fill="#FFF7E2" stroke="#D1BA91" stroke-width="2.6" />`;
    }
    let seeds = '';
    for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        seeds += `<circle cx="${(180 + Math.cos(a) * 20).toFixed(1)}" cy="${(120 + Math.sin(a) * 17).toFixed(1)}" r="2" fill="#3A291C" />`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="240" viewBox="0 0 360 240">
  ${scallops}
  <ellipse cx="180" cy="120" rx="154" ry="94" fill="#FFF7E2" />
  <ellipse cx="180" cy="120" rx="132" ry="76" fill="#8CC5C2" stroke="#68A3A0" stroke-width="3" />
  <ellipse cx="180" cy="120" rx="108" ry="59" fill="#FFF9EA" stroke="#E0CAA3" stroke-width="2.5" stroke-dasharray="7 5" />
  <!-- Kiwi center emblem -->
  <ellipse cx="180" cy="120" rx="34" ry="30" fill="#87B848" stroke="#6D9436" stroke-width="3" />
  <ellipse cx="180" cy="120" rx="13" ry="11" fill="#E8F4AE" />
  ${seeds}
</svg>`;
}

function buildMenuBgSvg() {
    let fenceRails = '';
    for (let x = 760; x <= 1168; x += 26) {
        fenceRails += `<rect x="${x}" y="472" width="12" height="66" rx="4" fill="#FFFDF6" stroke="#CBBFA4" stroke-width="2" />`;
    }
    let jacarandaBlossoms = '';
    const puffs = [
        [170, 445, 72, '#B680DC'], [248, 430, 78, '#C898EB'], [316, 462, 62, '#A76ECE'],
        [205, 502, 66, '#D5AFF2'], [280, 508, 60, '#BA84E0'], [138, 492, 52, '#C898EB']
    ];
    puffs.forEach(([x, y, r, c]) => {
        jacarandaBlossoms += `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="0.96" />`;
    });

    return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#6FC3F2" />
      <stop offset="58%" stop-color="#BCE6FC" />
      <stop offset="100%" stop-color="#EAF7FF" />
    </linearGradient>
    <radialGradient id="sunGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stop-color="#FFFBE0" stop-opacity="0.95" />
      <stop offset="45%" stop-color="#FFE885" stop-opacity="0.55" />
      <stop offset="100%" stop-color="#FFE885" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="hillBack" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#AEDFA0" />
      <stop offset="100%" stop-color="#88CA74" />
    </linearGradient>
    <linearGradient id="hillMid" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#9BD67F" />
      <stop offset="100%" stop-color="#76BC5C" />
    </linearGradient>
    <linearGradient id="hillFront" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#7DC45F" />
      <stop offset="100%" stop-color="#5BA545" />
    </linearGradient>
    <filter id="bgPaper" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" result="n" />
      <feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.04 0" in="n" result="pn" />
      <feComposite in="pn" in2="SourceGraphic" operator="atop" />
    </filter>
  </defs>

  <g filter="url(#bgPaper)">
    <!-- Sky & Sun -->
    <rect width="1280" height="800" fill="url(#sky)" />
    <circle cx="155" cy="128" r="145" fill="url(#sunGlow)" />
    <circle cx="155" cy="128" r="46" fill="#FFF39A" />

    <!-- Fluffy Storybook Clouds -->
    <g fill="#FFFFFF" opacity="0.92">
      <circle cx="290" cy="128" r="32" /><circle cx="332" cy="116" r="40" /><circle cx="378" cy="128" r="30" />
      <rect x="285" y="128" width="98" height="28" rx="14" />
      <circle cx="880" cy="168" r="34" /><circle cx="928" cy="152" r="46" /><circle cx="980" cy="168" r="32" />
      <rect x="875" y="168" width="110" height="30" rx="15" />
      <circle cx="640" cy="96" r="24" /><circle cx="674" cy="86" r="32" /><circle cx="712" cy="96" r="22" />
      <rect x="636" y="96" width="80" height="22" rx="11" />
    </g>

    <!-- Distant Lavender Mt Coot-tha Silhouette -->
    <path d="M 0,535 Q 240,468 480,520 Q 760,565 1040,485 Q 1180,455 1280,495 L 1280,800 L 0,800 Z"
          fill="#B7D7D8" opacity="0.55" />

    <!-- Back Brisbane Hills -->
    <path d="M -20,565 Q 260,485 560,550 Q 900,610 1300,515 L 1300,800 L -20,800 Z" fill="url(#hillBack)" />

    <!-- Iconic Cream Heeler Queenslander House (Right Hill) -->
    <g transform="translate(0, 12)">
      <!-- Under-house timber posts & latticed base -->
      <rect x="762" y="520" width="404" height="44" fill="#9E7755" stroke="#75553A" stroke-width="2.5" />
      <!-- Chimney -->
      <rect x="1084" y="346" width="28" height="72" rx="3" fill="#E3976B" stroke="#995838" stroke-width="2.5" />
      <!-- Main house walls -->
      <rect x="772" y="420" width="384" height="106" rx="4" fill="#FFF2D6" stroke="#CBB68E" stroke-width="2.5" />
      <!-- Roof -->
      <polygon points="732,424 964,318 1196,424" fill="#6B8296" stroke="#4D6274" stroke-width="3" stroke-linejoin="round" />
      <polygon points="878,424 964,344 1050,424" fill="#FFF6DF" stroke="#CBB68E" stroke-width="2.5" />
      <rect x="944" y="378" width="40" height="32" rx="6" fill="#FFE68C" stroke="#B68B46" stroke-width="2.5" />
      <!-- Windows -->
      <rect x="812" y="438" width="54" height="44" rx="6" fill="#FFE584" stroke="#A67E45" stroke-width="2.5" />
      <line x1="839" y1="438" x2="839" y2="482" stroke="#A67E45" stroke-width="2" />
      <line x1="812" y1="460" x2="866" y2="460" stroke="#A67E45" stroke-width="2" />
      <rect x="1062" y="438" width="54" height="44" rx="6" fill="#FFE584" stroke="#A67E45" stroke-width="2.5" />
      <line x1="1089" y1="438" x2="1089" y2="482" stroke="#A67E45" stroke-width="2" />
      <line x1="1062" y1="460" x2="1116" y2="460" stroke="#A67E45" stroke-width="2" />
      <!-- Front door -->
      <rect x="944" y="440" width="40" height="72" rx="18" fill="#E89D5A" stroke="#9B602D" stroke-width="2.5" />
      <!-- Verandah railing & horizontal beam -->
      <rect x="752" y="466" width="424" height="10" rx="4" fill="#FFFDF6" stroke="#CBBFA4" stroke-width="2" />
      ${fenceRails}
      <rect x="748" y="528" width="432" height="12" rx="5" fill="#F2DFC0" stroke="#BEA682" stroke-width="2" />
      <!-- Porch steps -->
      <rect x="926" y="534" width="76" height="12" rx="3" fill="#D59A62" stroke="#8C5D32" stroke-width="2" />
      <rect x="920" y="546" width="88" height="12" rx="3" fill="#C4864D" stroke="#8C5D32" stroke-width="2" />
      <rect x="914" y="558" width="100" height="12" rx="3" fill="#B2743D" stroke="#8C5D32" stroke-width="2" />
    </g>

    <!-- Mid Hill -->
    <path d="M -20,625 Q 310,550 640,602 Q 970,652 1300,582 L 1300,800 L -20,800 Z" fill="url(#hillMid)" />

    <!-- Blooming Purple Jacaranda Tree (Left Hill) -->
    <g>
      <path d="M 218,622 C 218,565 212,512 188,476 L 210,468 C 228,496 232,514 236,522 C 244,502 260,480 282,468 L 296,482 C 272,502 254,544 252,622 Z"
            fill="#8D6144" stroke="#66432D" stroke-width="3" stroke-linejoin="round" />
      ${jacarandaBlossoms}
      <circle cx="194" cy="436" r="22" fill="#E3C6F8" opacity="0.55" />
      <circle cx="268" cy="422" r="26" fill="#E3C6F8" opacity="0.5" />
      <!-- Fallen jacaranda blossoms on grass -->
      <ellipse cx="184" cy="634" rx="14" ry="5" fill="#C99CF0" opacity="0.7" />
      <ellipse cx="262" cy="642" rx="18" ry="6" fill="#C99CF0" opacity="0.7" />
    </g>

    <!-- Front Hedge Border / Backyard Hill -->
    <path d="M -20,695 Q 380,664 680,692 Q 1000,722 1300,680 L 1300,800 L -20,800 Z" fill="url(#hillFront)" />
    <g fill="#5CA345" opacity="0.92">
      ${Array.from({ length: 18 }, (_, i) => `<circle cx="${i * 78 + 20}" cy="${758 + ((i % 2) ? 10 : -4)}" r="54" />`).join('')}
    </g>
  </g>
</svg>`;
}

const SPECS = [
    { name: 'bluey_walk1', w: 256, h: 256, cat: 'char', svg: buildHeelerSvg({ ...BLUEY_PAL, pose: 'walk1' }) },
    { name: 'bluey_walk2', w: 256, h: 256, cat: 'char', svg: buildHeelerSvg({ ...BLUEY_PAL, pose: 'walk2' }) },
    { name: 'bluey_blink', w: 256, h: 256, cat: 'char', svg: buildHeelerSvg({ ...BLUEY_PAL, pose: 'blink' }) },

    { name: 'bingo_walk1', w: 256, h: 256, cat: 'char', svg: buildHeelerSvg({ ...BINGO_PAL, pose: 'walk1' }) },
    { name: 'bingo_walk2', w: 256, h: 256, cat: 'char', svg: buildHeelerSvg({ ...BINGO_PAL, pose: 'walk2' }) },
    { name: 'bingo_blink', w: 256, h: 256, cat: 'char', svg: buildHeelerSvg({ ...BINGO_PAL, pose: 'blink' }) },

    { name: 'bandit_walk1', w: 256, h: 256, cat: 'char', svg: buildHeelerSvg({ ...BANDIT_PAL, pose: 'walk1' }) },
    { name: 'bandit_walk2', w: 256, h: 256, cat: 'char', svg: buildHeelerSvg({ ...BANDIT_PAL, pose: 'walk2' }) },
    { name: 'bandit_scared1', w: 256, h: 256, cat: 'char', svg: buildHeelerSvg({ ...BANDIT_PAL, ...SCARED_PAL, pose: 'scared1' }) },
    { name: 'bandit_scared2', w: 256, h: 256, cat: 'char', svg: buildHeelerSvg({ ...BANDIT_PAL, ...SCARED_PAL, pose: 'scared2' }) },

    { name: 'chilli_walk1', w: 256, h: 256, cat: 'char', svg: buildHeelerSvg({ ...CHILLI_PAL, pose: 'walk1' }) },
    { name: 'chilli_walk2', w: 256, h: 256, cat: 'char', svg: buildHeelerSvg({ ...CHILLI_PAL, pose: 'walk2' }) },
    { name: 'chilli_scared1', w: 256, h: 256, cat: 'char', svg: buildHeelerSvg({ ...CHILLI_PAL, ...SCARED_PAL, pose: 'scared1' }) },
    { name: 'chilli_scared2', w: 256, h: 256, cat: 'char', svg: buildHeelerSvg({ ...CHILLI_PAL, ...SCARED_PAL, pose: 'scared2' }) },

    { name: 'hedge', w: 224, h: 224, cat: 'prop', svg: buildHedgeSvg() },
    { name: 'star', w: 160, h: 160, cat: 'prop', svg: buildStarSvg() },
    { name: 'xylophone', w: 192, h: 192, cat: 'prop', svg: buildXylophoneSvg() },
    { name: 'pavlova', w: 192, h: 192, cat: 'prop', svg: buildPavlovaSvg() },
    { name: 'kiwi_rug', w: 360, h: 240, cat: 'prop', svg: buildKiwiRugSvg() },

    { name: 'menu_bg', w: 1280, h: 800, cat: 'bg', svg: buildMenuBgSvg(), q: 0.88 }
];

(async () => {
    fs.mkdirSync(ASSETS_DIR, { recursive: true });
    fs.mkdirSync(path.dirname(CONTACT_SHEET_PATH), { recursive: true });

    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 2 });

    const bundle = {};

    for (const sp of SPECS) {
        await page.setContent(`<!doctype html><html><body style="margin:0;background:transparent">${sp.svg}</body></html>`);
        const result = await page.evaluate(async ({ w, h, svg, q }) => {
            const img = new Image();
            const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            await new Promise((res, rej) => {
                img.onload = res;
                img.onerror = rej;
                img.src = url;
            });
            const c = document.createElement('canvas');
            c.width = w;
            c.height = h;
            const ctx = c.getContext('2d');
            ctx.drawImage(img, 0, 0, w, h);
            URL.revokeObjectURL(url);
            return {
                png: c.toDataURL('image/png'),
                webp: c.toDataURL('image/webp', q || 0.90)
            };
        }, { w: sp.w, h: sp.h, svg: sp.svg, q: sp.q });

        const pngBase64 = result.png.split(',')[1];
        fs.writeFileSync(path.join(ASSETS_DIR, `${sp.name}.png`), Buffer.from(pngBase64, 'base64'));
        bundle[sp.name] = result.webp;
    }

    const bundleCode = `/* Auto-generated Bluey sprite & backdrop WebP bundle */\nwindow.BLUEY_ASSETS = ${JSON.stringify(bundle)};\n`;
    fs.writeFileSync(BUNDLE_PATH, bundleCode, 'utf8');

    // Render visual verification contact sheet on grass-green backdrop
    const cardsHtml = SPECS.filter(s => s.cat !== 'bg').map(s => `
        <div style="background:#93C96E;border-radius:14px;padding:10px;text-align:center;border:3px solid #4A7E35">
            <img src="${bundle[s.name]}" style="width:128px;height:128px;object-fit:contain;display:block;margin:0 auto" />
            <div style="font:700 13px sans-serif;color:#1F3518;margin-top:4px">${s.name}</div>
        </div>
    `).join('');

    await page.setViewportSize({ width: 1280, height: 960 });
    await page.setContent(`<!doctype html><html><body style="margin:0;padding:18px;background:#EAF7FF;font-family:sans-serif">
        <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:12px">${cardsHtml}</div>
        <div style="margin-top:14px;text-align:center">
            <img src="${bundle.menu_bg}" style="width:460px;height:288px;object-fit:cover;border-radius:16px;border:4px solid #3F74A6" />
        </div>
    </body></html>`);
    await page.evaluate(() => Promise.all(Array.from(document.images).map(i => i.decode().catch(() => {}))));
    await page.screenshot({ path: CONTACT_SHEET_PATH, fullPage: true });

    await browser.close();
    const kb = (fs.statSync(BUNDLE_PATH).size / 1024).toFixed(1);
    console.log(`Generated ${SPECS.length} assets. assets_bundle.js size: ${kb} KB`);
})();
