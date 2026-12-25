/** Small drawing helpers shared by the per-game scenery. */

export type Rng = () => number;

/** Seeded random numbers, so the scenery is identical on every visit. */
export function createRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function between(rng: Rng, lo: number, hi: number): number {
  return lo + rng() * (hi - lo);
}

export function n(value: number): string {
  return String(Math.round(value * 10) / 10);
}

export interface TreeOptions {
  seed: number;
  x: number;
  /** Ground line of the trunk. */
  y: number;
  /** Height of the bare trunk before it forks. */
  trunk: number;
  width: number;
  depth: number;
  /** Sideways spread of each fork, in radians. */
  spread: number;
}

export interface TreePaths {
  trunk: string;
  limbs: string;
  twigs: string;
  leaves: string;
}

/** Grows a great tree. Leaves are zero-length strokes, drawn round by the line cap. */
export function growTree({ seed, x, y, trunk, width, depth, spread }: TreeOptions): TreePaths {
  const rng = createRng(seed);
  const w = width;
  const top = y - trunk;
  const body =
    `M${n(x - w * 2.6)} ${n(y + 14)}Q${n(x - w * 0.7)} ${n(y - trunk * 0.12)} ${n(x - w * 0.5)} ${n(y - trunk * 0.5)}` +
    `T${n(x - w * 0.18)} ${n(top)}L${n(x + w * 0.18)} ${n(top)}` +
    `Q${n(x + w * 0.34)} ${n(y - trunk * 0.3)} ${n(x + w * 0.62)} ${n(y - trunk * 0.2)}` +
    `T${n(x + w * 2.9)} ${n(y + 14)}Q${n(x + w)} ${n(y - 10)} ${n(x + w * 0.3)} ${n(y + 20)}` +
    `Q${n(x - w * 0.6)} ${n(y - 8)} ${n(x - w * 2.6)} ${n(y + 14)}Z`;
  let limbs = "";
  let twigs = "";
  let leaves = "";

  const grow = (px: number, py: number, angle: number, len: number, level: number): void => {
    const bend = between(rng, -0.25, 0.25);
    const mx = px + Math.cos(angle + bend) * len * 0.55;
    const my = py + Math.sin(angle + bend) * len * 0.55;
    const ex = px + Math.cos(angle) * len;
    const ey = py + Math.sin(angle) * len;
    const seg = `M${n(px)} ${n(py)}Q${n(mx)} ${n(my)} ${n(ex)} ${n(ey)}`;
    if (level > depth - 3) limbs += seg;
    else twigs += seg;
    if (level <= 3) {
      for (let i = 0; i < 4; i += 1) {
        leaves += `M${n(ex + between(rng, -34, 34))} ${n(ey + between(rng, -22, 18))}h0`;
      }
    }
    if (level === 0) return;
    const forks = level > depth - 2 ? 3 : 2;
    for (let i = 0; i < forks; i += 1) {
      const t = (i / (forks - 1)) * 2 - 1;
      let next = angle + t * spread + between(rng, -0.16, 0.16);
      // Flatten the crown: outer limbs reach sideways instead of drooping.
      next = Math.max(-Math.PI - 0.12, Math.min(0.12, next));
      grow(ex, ey, next, len * between(rng, 0.7, 0.86), level - 1);
    }
  };
  grow(x, top + 6, -Math.PI / 2, trunk * 0.3, depth);
  return { trunk: body, limbs, twigs, leaves };
}
