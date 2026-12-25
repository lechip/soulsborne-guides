import { createRng, n } from "../shared/draw";
import type { GameMapData } from "../shared/types";

/**
 * Turns the progression graph into land. Every stop raises ground around itself,
 * stops of one region merge, and the coast is traced where the ground meets the sea.
 */
const CELL = 20;
const PAD = 340;

export interface Region {
  id: string;
  /** Empty when the stops already carry the region's name. */
  name: string;
  /** Where the region's name is written. */
  at: [number, number];
  nodes: string[];
  underground?: boolean;
}

export interface Chart {
  coast: string;
  shoals: string[];
  regions: Array<{ region: Region; land: string; spots: Array<[number, number]> }>;
}

function valueNoise(seed: number): (x: number, y: number) => number {
  const rng = createRng(seed);
  const size = 64;
  const grid = Array.from({ length: size * size }, () => rng() * 2 - 1);
  const at = (ix: number, iy: number): number =>
    grid[(((iy % size) + size) % size) * size + (((ix % size) + size) % size)];
  const ease = (t: number): number => t * t * (3 - 2 * t);
  const octave = (x: number, y: number): number => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const u = ease(x - ix);
    const v = ease(y - iy);
    const a = at(ix, iy) * (1 - u) + at(ix + 1, iy) * u;
    const b = at(ix, iy + 1) * (1 - u) + at(ix + 1, iy + 1) * u;
    return a * (1 - v) + b * v;
  };
  return (x, y) => octave(x / 130, y / 130) * 0.62 + octave(x / 52 + 9, y / 52 + 4) * 0.38;
}

/** Entry and exit side for each marching-squares case; ground is kept on one side. */
const SEGMENTS: Array<Array<[string, string]>> = [
  [], [["L", "T"]], [["T", "R"]], [["L", "R"]], [["R", "B"]], [["L", "T"], ["R", "B"]],
  [["T", "B"]], [["L", "B"]], [["B", "L"]], [["B", "T"]], [["T", "R"], ["B", "L"]],
  [["B", "R"]], [["R", "L"]], [["R", "T"]], [["T", "L"]], []
];

function trace(field: Float32Array, w: number, h: number, level: number, minPoints = 6): string {
  const next = new Map<number, number>();
  const points = new Map<number, [number, number]>();
  const v = (x: number, y: number): number => field[y * w + x] - level;

  for (let y = 0; y < h - 1; y += 1) {
    for (let x = 0; x < w - 1; x += 1) {
      const tl = v(x, y);
      const tr = v(x + 1, y);
      const br = v(x + 1, y + 1);
      const bl = v(x, y + 1);
      const key = (tl > 0 ? 1 : 0) | (tr > 0 ? 2 : 0) | (br > 0 ? 4 : 0) | (bl > 0 ? 8 : 0);
      const side = (s: string): number => {
        const mix = (a: number, b: number): number => a / (a - b);
        let id: number;
        let p: [number, number];
        if (s === "T") {
          id = (y * w + x) * 2;
          p = [x + mix(tl, tr), y];
        } else if (s === "B") {
          id = ((y + 1) * w + x) * 2;
          p = [x + mix(bl, br), y + 1];
        } else if (s === "L") {
          id = (y * w + x) * 2 + 1;
          p = [x, y + mix(tl, bl)];
        } else {
          id = (y * w + x + 1) * 2 + 1;
          p = [x + 1, y + mix(tr, br)];
        }
        points.set(id, [p[0] * CELL - PAD, p[1] * CELL - PAD]);
        return id;
      };
      for (const [from, to] of SEGMENTS[key]) next.set(side(from), side(to));
    }
  }

  let d = "";
  while (next.size) {
    const start = next.keys().next().value as number;
    const loop: Array<[number, number]> = [];
    let cur: number | undefined = start;
    while (cur !== undefined && next.has(cur)) {
      loop.push(points.get(cur) as [number, number]);
      const to: number = next.get(cur) as number;
      next.delete(cur);
      cur = to;
    }
    if (loop.length < minPoints) continue;
    const mid = (a: [number, number], b: [number, number]): string =>
      `${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2)}`;
    d += `M${mid(loop[loop.length - 1], loop[0])}`;
    loop.forEach((p, i) => {
      d += `Q${n(p[0])} ${n(p[1])} ${mid(p, loop[(i + 1) % loop.length])}`;
    });
    d += "Z";
  }
  return d;
}

export function buildChart(data: GameMapData, regions: Region[]): Chart {
  const w = Math.ceil((data.worldBounds.width + PAD * 2) / CELL);
  const h = Math.ceil((data.worldBounds.height + PAD * 2) / CELL);
  const noise = valueNoise(41);
  const nodeById = new Map(data.nodes.map((node) => [node.id, node]));

  const fields = regions.map((region) => {
    const field = new Float32Array(w * h).fill(-9);
    const raise = (cx: number, cy: number, a: number, b: number): void => {
      const reach = 1.75;
      const x0 = Math.max(0, Math.floor((cx - a * reach + PAD) / CELL));
      const x1 = Math.min(w - 1, Math.ceil((cx + a * reach + PAD) / CELL));
      const y0 = Math.max(0, Math.floor((cy - b * reach + PAD) / CELL));
      const y1 = Math.min(h - 1, Math.ceil((cy + b * reach + PAD) / CELL));
      for (let y = y0; y <= y1; y += 1) {
        for (let x = x0; x <= x1; x += 1) {
          const dx = (x * CELL - PAD - cx) / a;
          const dy = (y * CELL - PAD - cy) / b;
          const value = 1 - Math.sqrt(dx * dx + dy * dy);
          const i = y * w + x;
          // Smooth union, so neighbouring stops share one landmass.
          const k = 0.35;
          const mix = Math.max(0, k - Math.abs(field[i] - value)) / k;
          field[i] = Math.max(field[i], value) + mix * mix * k * 0.25;
        }
      }
    };
    const members = new Set(region.nodes);
    region.nodes.forEach((id) => {
      const node = nodeById.get(id);
      if (node) raise(node.x, node.y + 28, 192, 142);
    });
    data.edges.forEach((edge) => {
      const a = nodeById.get(edge.from);
      const b = nodeById.get(edge.to);
      if (!a || !b || !members.has(a.id) || !members.has(b.id)) return;
      for (const t of [0.35, 0.5, 0.65]) {
        raise(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t + 14, 130, 92);
      }
    });
    return field;
  });

  const land = new Float32Array(w * h).fill(-9);
  const owned = fields.map(() => new Float32Array(w * h));
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const i = y * w + x;
      const rough = noise(x * CELL, y * CELL) * 0.24;
      const edge = noise(x * CELL + 900, y * CELL + 300) * 0.1;
      let best = -9;
      let second = -9;
      for (const field of fields) {
        if (field[i] > best) {
          second = best;
          best = field[i];
        } else if (field[i] > second) second = field[i];
      }
      land[i] = best + rough;
      fields.forEach((field, r) => {
        const rival = field[i] === best ? second : best;
        owned[r][i] = Math.min(field[i] + rough, field[i] - rival + edge);
      });
    }
  }

  const rng = createRng(8);
  return {
    coast: trace(land, w, h, 0),
    shoals: [-0.12, -0.27, -0.46].map((level) => trace(land, w, h, level)),
    regions: regions.map((region, r) => {
      const spots: Array<[number, number]> = [];
      const step = 58;
      for (let y = -PAD; y < data.worldBounds.height + PAD - CELL; y += step) {
        for (let x = -PAD; x < data.worldBounds.width + PAD - CELL; x += step) {
          const px = x + (rng() - 0.5) * 34;
          const py = y + (rng() - 0.5) * 30;
          const gx = Math.round((px + PAD) / CELL);
          const gy = Math.round((py + PAD) / CELL);
          if (gx < 0 || gy < 0 || gx >= w || gy >= h || owned[r][gy * w + gx] < 0.13) continue;
          const crowded = data.nodes.some(
            (node) => Math.abs(node.x - px) < 128 && py > node.y - 58 && py < node.y + 118
          );
          const [nx, ny] = region.at;
          const onName = Math.abs(nx - px) < region.name.length * 19 && Math.abs(ny - 14 - py) < 44;
          if (!crowded && !onName) spots.push([px, py]);
        }
      }
      return { region, land: trace(owned[r], w, h, 0), spots };
    })
  };
}
