import type { MapPlate } from "../shared/types";

/**
 * The atlas. Coordinates are pixels of the full-size in-game map, so stops, paths and
 * images share one grid. Surface and underground lie over each other; the Realm of
 * Shadow is a separate map, entered from Mohgwyn Palace.
 *
 * The images are FromSoftware / Bandai Namco artwork (see README, "Map images").
 */
const grid = (columns: string, rows: string): string[] =>
  [...rows].flatMap((row) => [...columns].map((column) => `${column}-${row}`));

export const ELDEN_RING_MAPS: MapPlate[] = [
  {
    id: "lands",
    label: "Lands Between",
    space: "lands-between",
    note: "Toggle Optional routes for side areas and doors underground.",
    bounds: { x: 1000, y: 650, width: 7950, height: 8300 },
    image: { folder: "lands", size: 9728, tile: 2048, tiles: [...grid("0123", "01234"), "4-1", "4-2"] },
    regions: [
      { name: "Limgrave", x: 3900, y: 7400 },
      { name: "Liurnia of the Lakes", x: 2150, y: 5450 },
      { name: "Caelid", x: 5600, y: 7050 },
      { name: "Mt. Gelmir", x: 2500, y: 2850 },
      { name: "Leyndell", x: 4080, y: 3350 },
      { name: "Mountaintops of the Giants", x: 6200, y: 2450 }
    ]
  },
  {
    id: "under",
    label: "Underground",
    space: "lands-between",
    note: "The Eternal Cities, straight below the Lands Between.",
    bounds: { x: 1350, y: 2700, width: 5000, height: 4800 },
    image: { folder: "under", size: 8448, tile: 2048, tiles: grid("0123", "123") },
    regions: [
      { name: "Ainsel River", x: 2300, y: 4650 }
    ],
    gates: { gravesite_plain: { x: 6130, y: 6700 } }
  },
  {
    id: "shadow",
    label: "Realm of Shadow",
    space: "realm-of-shadow",
    expansion: "shadow-of-the-erdtree",
    note: "Shadow of the Erdtree. Touch the cocoon in Mohgwyn Palace, after Radahn and Mohg.",
    bounds: { x: 3950, y: 3950, width: 3250, height: 3650 },
    image: { folder: "shadow", size: 7936, tile: 2048, tiles: grid("123", "123") },
    regions: [],
    gates: { mohgwyn_palace: { x: 4350, y: 6250 } }
  }
];
