import { skyline } from "../bloodborne/skyline";
import { between, createRng, growTree, n } from "../shared/draw";

/** Hub pictures. They reuse each guide's own drawing code, so the worlds match. */

export function yharnamArt(): string {
  const far = skyline({ seed: 3, from: -700, to: 1500, base: 900, peak: 220, low: 480, unit: 92 });
  const mid = skyline({ seed: 17, from: -700, to: 1500, base: 900, peak: 330, low: 580, unit: 140 });
  const near = skyline({ seed: 52, from: -700, to: 1500, base: 1000, peak: 470, low: 740, unit: 230 });
  return `
  <defs>
    <linearGradient id="y-sky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#1b1620"/><stop offset=".34" stop-color="#5a2433"/><stop offset=".62" stop-color="#b1553c"/><stop offset="1" stop-color="#d79a62"/></linearGradient>
    <radialGradient id="y-moon"><stop offset="0" stop-color="#ff6a4d"/><stop offset=".62" stop-color="#e2322f"/><stop offset="1" stop-color="#b3141f"/></radialGradient>
    <radialGradient id="y-halo"><stop offset="0" stop-color="#ff4a3c" stop-opacity=".6"/><stop offset="1" stop-color="#ff4a3c" stop-opacity="0"/></radialGradient>
  </defs>
  <rect x="-1200" y="-600" width="3200" height="1700" fill="url(#y-sky)"/>
  <circle cx="400" cy="330" r="430" fill="url(#y-halo)"/>
  <circle cx="400" cy="330" r="190" fill="url(#y-moon)"/>
  <g fill="#b3141f" opacity=".42"><circle cx="330" cy="262" r="42"/><circle cx="474" cy="372" r="58"/><circle cx="452" cy="236" r="20"/><circle cx="322" cy="410" r="26"/></g>
  <path d="${far.roofs}" fill="#7a3a3a"/>
  <path d="${mid.roofs}" fill="#3c2029"/>
  <path d="${mid.windows}" fill="#f2b75c" opacity=".8"/>
  <path d="${near.roofs}" fill="#141118"/>
  <path d="${near.windows}" fill="#f2b75c" opacity=".85"/>`;
}

export function landsBetweenArt(): string {
  const tree = growTree({ seed: 14, x: 440, y: 650, trunk: 236, width: 34, depth: 8, spread: 0.62 });
  const rng = createRng(31);
  let drift = "";
  for (let i = 0; i < 60; i += 1) drift += `M${n(between(rng, 60, 780))} ${n(between(rng, 260, 700))}h0`;
  return `
  <defs>
    <linearGradient id="l-sky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#234743"/><stop offset=".5" stop-color="#6d8f6c"/><stop offset="1" stop-color="#e5c878"/></linearGradient>
    <radialGradient id="l-glow"><stop offset="0" stop-color="#fff0b8" stop-opacity=".95"/><stop offset=".45" stop-color="#ffd978" stop-opacity=".42"/><stop offset="1" stop-color="#ffd978" stop-opacity="0"/></radialGradient>
    <linearGradient id="l-bark" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffe9a6"/><stop offset="1" stop-color="#f3c550"/></linearGradient>
  </defs>
  <rect x="-1200" y="-600" width="3200" height="1500" fill="url(#l-sky)"/>
  <ellipse cx="440" cy="250" rx="520" ry="430" fill="url(#l-glow)"/>
  <path d="M-1200 640Q-900 560-640 600T-160 560 120 604 330 580 620 596 900 548 1300 600 2000 560V1000H-1200Z" fill="#8fa06a"/>
  <g class="tree"><path d="${tree.trunk}" fill="url(#l-bark)"/><path d="${tree.limbs}" stroke="#ffe9a6" stroke-width="12"/><path d="${tree.twigs}" stroke="#fbd97c" stroke-width="3"/><path d="${tree.leaves}" stroke="#f0bd4c" stroke-width="7" transform="translate(5 10)"/><path d="${tree.leaves}" stroke="#ffedab" stroke-width="5"/></g>
  <path d="M-1200 700Q-800 610-460 668T40 640 300 676 560 640 860 668 1240 630 2000 690V1000H-1200Z" fill="#5d7a4f"/>
  <path d="M96 668v-74h10v-16h12v16h12v-24h14v24h12v-16h12v90ZM196 672v-46q14-26 28 0v46h-7v-40q-7-14-14 0v40ZM628 660v-62l12-20 12 20v18h26v-32l14-24 14 24v78Z" fill="#3f5a41"/>
  <path d="M-1200 770Q-700 690-300 742T180 724 520 762 900 716 1400 750 2000 730V1000H-1200Z" fill="#2c4a3b"/>
  <path d="${drift}" class="dots" stroke="#fff0b4" stroke-width="4"/>`;
}
