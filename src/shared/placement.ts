/**
 * Decides which names fit on an atlas at the current zoom, and on which side of
 * their stop. All sizes are screen pixels.
 */
export type Side =
  | "right"
  | "left"
  | "below"
  | "above"
  | "right-down"
  | "right-up"
  | "left-down"
  | "left-up";

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface LabelSize {
  w: number;
  h: number;
}

export interface PlacementItem {
  id: string;
  x: number;
  y: number;
  radius: number;
  name: LabelSize;
  /** Name with its details; tried only when `detailed` is set. */
  full: LabelSize;
  detailed: boolean;
  /** Always gets a name, even over something else. */
  forced: boolean;
}

export interface PlacedLabel {
  side: Side;
  full: boolean;
}

const SIDES: Side[] = [
  "right",
  "left",
  "below",
  "above",
  "right-down",
  "right-up",
  "left-down",
  "left-up"
];
const GAP = 6;

export function labelBox(item: PlacementItem, size: LabelSize, side: Side): Box {
  const { x, y, radius: r } = item;
  const { w, h } = size;
  if (side.startsWith("right") || side.startsWith("left")) {
    // Slanted sides hang the name from the mark's shoulder or its foot.
    const top = side.endsWith("down") ? y - r * 0.2 : side.endsWith("up") ? y + r * 0.2 - h : y - h / 2;
    return { x: side.startsWith("right") ? x + r + GAP : x - r - GAP - w, y: top, w, h };
  }
  if (side === "below") return { x: x - w / 2, y: y + r + 3, w, h };
  return { x: x - w / 2, y: y - r - 3 - h, w, h };
}

export function overlaps(a: Box, b: Box): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/** `items` come most important first. Returns the labels to show and the space they take. */
export function placeLabels(items: PlacementItem[]): {
  labels: Map<string, PlacedLabel>;
  taken: Box[];
} {
  const marks = items.map((i) => ({
    x: i.x - i.radius,
    y: i.y - i.radius,
    w: i.radius * 2,
    h: i.radius * 2
  }));
  const boxes = new Map<string, Box>();
  const labels = new Map<string, PlacedLabel>();

  const free = (box: Box, own: string, ownIndex: number): boolean =>
    !marks.some((m, i) => i !== ownIndex && overlaps(box, m)) &&
    ![...boxes].some(([id, b]) => id !== own && overlaps(box, b));

  const attempt = (item: PlacementItem, index: number, full: boolean): boolean => {
    const size = full ? item.full : item.name;
    for (const side of SIDES) {
      const box = labelBox(item, size, side);
      if (!free(box, item.id, index)) continue;
      boxes.set(item.id, box);
      labels.set(item.id, { side, full });
      return true;
    }
    return false;
  };

  // Every name first, then details wherever there is still room.
  items.forEach((item, i) => {
    if (item.forced && item.detailed && attempt(item, i, true)) return;
    if (attempt(item, i, false) || !item.forced) return;
    boxes.set(item.id, labelBox(item, item.name, "right"));
    labels.set(item.id, { side: "right", full: false });
  });
  items.forEach((item, i) => {
    if (item.detailed && labels.has(item.id) && !labels.get(item.id)?.full) attempt(item, i, true);
  });

  return { labels, taken: [...marks, ...boxes.values()] };
}
