import { between, createRng, n } from "../shared/draw";
import type { Rng } from "../shared/draw";

/** Gothic rooftops of Yharnam, built from a handful of silhouettes. */

function spire(x: number, w: number, base: number, top: number, rng: Rng): string {
  const h = base - top;
  const neck = top + h * between(rng, 0.42, 0.52);
  const half = w / 2;
  const pin = h * 0.13;
  const lip = w * 0.09;
  // Shaft, corner pinnacles, then a long needle with crockets and a finial.
  let d = `M${n(x - half)} ${n(base)}V${n(neck)}h${n(-lip)}l${n(lip * 1.2)} ${n(-pin)} ${n(lip * 1.2)} ${n(pin)}`;
  const steps = 5;
  const inner = half * 0.66;
  d += `L${n(x - inner)} ${n(neck)}`;
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    const y = neck - (neck - top) * t;
    const r = inner * (1 - t);
    d += `L${n(x - r - 0.8)} ${n(y)}`;
    if (i < steps) d += `l${n(-w * 0.05)} ${n(-h * 0.012)} ${n(w * 0.05)} ${n(-h * 0.008)}`;
  }
  d += `v${n(-h * 0.05)}h1.6v${n(h * 0.05)}`;
  for (let i = steps - 1; i >= 0; i -= 1) {
    const t = i / steps;
    const y = neck - (neck - top) * t;
    const r = inner * (1 - t);
    if (i > 0) d += `L${n(x + r + 0.8)} ${n(y - h * 0.02)}l${n(w * 0.05)} ${n(h * 0.008)} ${n(-w * 0.05)} ${n(h * 0.012)}`;
    else d += `L${n(x + inner)} ${n(y)}`;
  }
  d += `L${n(x + half - lip * 1.4)} ${n(neck)}l${n(lip * 1.2)} ${n(-pin)} ${n(lip * 1.2)} ${n(pin)}H${n(x + half)}V${n(base)}Z`;
  return d;
}

function house(x: number, w: number, base: number, top: number, rng: Rng): string {
  const h = base - top;
  const eave = top + h * between(rng, 0.38, 0.5);
  const cw = w * 0.1;
  const cx = x + (rng() > 0.5 ? 1 : -1) * w * 0.22;
  const ct = top + h * 0.02;
  return (
    `M${n(x - w / 2)} ${n(base)}V${n(eave)}h${n(-w * 0.04)}L${n(x)} ${n(top)}L${n(x + w * 0.54)} ${n(eave)}h${n(-w * 0.04)}V${n(base)}Z` +
    `M${n(cx - cw / 2)} ${n(eave)}V${n(ct)}h${n(-cw * 0.2)}v${n(-h * 0.03)}h${n(cw * 1.4)}v${n(h * 0.03)}h${n(-cw * 0.2)}V${n(eave)}Z`
  );
}

function cathedral(x: number, w: number, base: number, top: number, rng: Rng): string {
  const nave = top + (base - top) * 0.46;
  const tw = w * 0.2;
  const gap = w * 0.24;
  let d = spire(x - gap, tw, base, top, rng) + spire(x + gap, tw, base, top + 14, rng);
  d += `M${n(x - gap)} ${n(base)}V${n(nave + 30)}L${n(x)} ${n(nave - 26)}L${n(x + gap)} ${n(nave + 30)}V${n(base)}Z`;
  // Flying buttresses.
  for (const s of [-1, 1]) {
    const ox = x + s * w * 0.62;
    const ix = x + s * (gap + tw / 2);
    d += `M${n(ox - 5)} ${n(base)}V${n(nave + 62)}l5 -26 5 26V${n(base)}Z`;
    d += `M${n(ox)} ${n(nave + 82)}Q${n((ox + ix) / 2)} ${n(nave + 24)} ${n(ix)} ${n(nave + 20)}v10Q${n((ox + ix) / 2)} ${n(nave + 38)} ${n(ox)} ${n(nave + 98)}Z`;
  }
  return d;
}

export interface SkylineOptions {
  seed: number;
  from: number;
  to: number;
  base: number;
  /** Highest and lowest rooftops. */
  peak: number;
  low: number;
  /** Size of a typical building. */
  unit: number;
}

export interface Skyline {
  roofs: string;
  windows: string;
}

export function skyline({ seed, from, to, base, peak, low, unit }: SkylineOptions): Skyline {
  const rng = createRng(seed);
  let roofs = "";
  let windows = "";
  let x = from;
  while (x < to) {
    const kind = rng();
    const w = unit * between(rng, 0.7, 1.25);
    if (kind < 0.2) {
      const cw = w * 2.5;
      const top = between(rng, peak, peak + (low - peak) * 0.3);
      roofs += cathedral(x + cw / 2, cw, base, top, rng);
      const cy = top + (low - top) * 0.75;
      windows += `M${n(x + cw / 2 - 7)} ${n(cy + 34)}v-24q0 -9 7 -16q7 7 7 16v24Z`;
      x += cw * 0.92;
    } else if (kind < 0.5) {
      const tw = w * 0.52;
      roofs += spire(x + tw / 2, tw, base, between(rng, peak + (low - peak) * 0.2, low - 40), rng);
      x += tw * 0.9;
    } else {
      const top = between(rng, peak + (low - peak) * 0.62, low);
      roofs += house(x + w / 2, w, base, top, rng);
      if (rng() > 0.35) {
        const wy = top + (base - top) * 0.52;
        const s = unit * 0.045;
        for (let i = 0; i < 2; i += 1) {
          const wx = x + w * (0.34 + i * 0.32);
          if (rng() > 0.4) windows += `M${n(wx - s)} ${n(wy + s * 4)}v${n(-s * 3)}q0 ${n(-s)} ${n(s)} ${n(-s * 1.8)}q${n(s)} ${n(s * 0.8)} ${n(s)} ${n(s * 1.8)}v${n(s * 3)}Z`;
        }
      }
      x += w * 0.86;
    }
  }
  return { roofs, windows };
}
