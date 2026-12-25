import { between, createRng, n } from "../shared/draw";
import { hasBoss } from "../shared/types";
import type { GameSkin, MapNode } from "../shared/types";
import { skyline } from "./skyline";

/**
 * One night over Yharnam, kept well behind the route. The sky still runs left to right
 * with the hunt (dusk, night, Blood Moon) and the Old Hunters nightmare is still the
 * city's reflection in dark water, but everything here stays within a few shades of
 * the ground so that stops, names and paths are the brightest things on screen.
 */
const LEFT = -2600;
const RIGHT = 5400;
const STREET = 700;
const WATER = 1062;

function scenery(): string {
  const far = skyline({ seed: 11, from: LEFT, to: RIGHT, base: 1100, peak: 250, low: 560, unit: 190 });
  const near = skyline({ seed: 5, from: LEFT, to: RIGHT, base: 1100, peak: 560, low: 790, unit: 260 });
  const rng = createRng(77);
  let ripples = "";
  for (let i = 0; i < 34; i += 1) {
    const y = WATER + 14 + Math.pow(rng(), 1.4) * 900;
    ripples += `M${n(between(rng, LEFT, RIGHT))} ${n(y)}h${n(between(rng, 120, 420))}`;
  }

  return `
  <defs>
    <linearGradient id="bb-sky" gradientUnits="userSpaceOnUse" x1="-200" x2="2900" y1="0" y2="0">
      <stop offset="0" stop-color="#3a2a27"/><stop offset=".3" stop-color="#2a2830"/>
      <stop offset=".52" stop-color="#222836"/><stop offset=".72" stop-color="#2f2029"/><stop offset="1" stop-color="#421c22"/>
    </linearGradient>
    <linearGradient id="bb-height" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="-600" y2="${STREET}">
      <stop offset="0" stop-color="#101016"/><stop offset="1" stop-color="#101016" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="bb-street" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="560" y2="${WATER}">
      <stop offset="0" stop-color="#17161c" stop-opacity="0"/><stop offset=".5" stop-color="#17161c"/>
    </linearGradient>
    <linearGradient id="bb-water" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${WATER}" y2="1800">
      <stop offset="0" stop-color="#1d3337"/><stop offset="1" stop-color="#0f1c21"/>
    </linearGradient>
    <radialGradient id="bb-halo"><stop offset="0" stop-color="#8e2a2c" stop-opacity=".34"/><stop offset="1" stop-color="#8e2a2c" stop-opacity="0"/></radialGradient>
    <clipPath id="bb-below"><rect x="${LEFT}" y="${WATER}" width="${RIGHT - LEFT}" height="1900"/></clipPath>
    <path id="bb-near" d="${near.roofs}"/>
  </defs>
  <rect x="${LEFT}" y="-1900" width="${RIGHT - LEFT}" height="3000" fill="url(#bb-sky)"/>
  <rect x="${LEFT}" y="-1900" width="${RIGHT - LEFT}" height="2700" fill="url(#bb-height)"/>
  <circle cx="1410" cy="300" r="66" fill="#59606b" opacity=".38"/>
  <circle cx="2440" cy="300" r="520" fill="url(#bb-halo)"/>
  <circle cx="2440" cy="300" r="165" fill="#6d2327"/>
  <path d="${far.roofs}" fill="#24222a" opacity=".6"/>
  <use href="#bb-near" fill="#1a191f"/>
  <rect x="${LEFT}" y="560" width="${RIGHT - LEFT}" height="${WATER - 560}" fill="url(#bb-street)"/>
  <g clip-path="url(#bb-below)">
    <rect x="${LEFT}" y="${WATER}" width="${RIGHT - LEFT}" height="1900" fill="url(#bb-water)"/>
    <use href="#bb-near" fill="#182b30" transform="translate(0 ${WATER + 1100}) scale(1 -1)"/>
    <path d="${ripples}" stroke="#7fb0a9" stroke-width="2" stroke-linecap="round" opacity=".12"/>
  </g>
  <path d="M${LEFT} ${WATER}H${RIGHT}" stroke="#a9d6cd" stroke-width="2" opacity=".25"/>`;
}

function marker(node: MapNode): string {
  if (node.type === "ending") {
    // The moon over the Dream, with its flowers.
    return `<circle class="m-plate" r="30"/><path class="m-ink" d="M8-20A21 21 0 1 0 8 20 17 17 0 1 1 8-20Z"/><path class="m-line" d="M12 16V-2M12-2q-7-2-7-9 6 1 7 9 1-8 7-9 0 7-7 9M12 8q6 0 8-5"/>`;
  }
  if (hasBoss(node)) {
    // Prey: three claw strokes torn through an iron ring.
    return `<circle class="m-plate" r="30"/><circle class="m-line" r="24"/><path class="m-ink" d="M-15-17Q-6 0-14 21-1 2-9-19ZM-3-23Q8 0-2 25 14 2 4-24ZM10-19Q18-1 9 18 23 1 15-19Z"/>`;
  }
  // A hunter's lamp.
  return `<circle class="m-plate" r="30"/><path class="m-line" d="M-6-22a6 6 0 1 1 12 0M0-17v5M-11-8h22l-3 24h-16ZM-14 20h28M-8-8 0-14 8-8"/><path class="m-flame" d="M0-5q7 8 5 14a5 5 0 0 1-10 0q-1-4 2-7 1 2 2 2 1-4 1-9Z"/>`;
}

export const BLOODBORNE_SKIN: GameSkin = {
  scenery,
  marker,
  farTitleSize: 29,
  listOpen: false,
  clearedMessage: (node) =>
    hasBoss(node) ? (node.category === "dlc" ? "Nightmare Slain" : "Prey Slaughtered") : "Lamp Lit"
};
