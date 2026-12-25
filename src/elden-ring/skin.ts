import { hasBoss } from "../shared/types";
import type { GameSkin, MapNode } from "../shared/types";

/** Great runes and sites of grace, laid over the atlas in maps.ts. */
function marker(node: MapNode): string {
  if (node.type === "ending") {
    return `<g class="mark"><circle class="m-plate" r="30"/><path class="m-line" d="M0 22V-4M0 6-11-6M0 2 11-8M-11-6-16-5M11-8 16-6M0-4-5-14M0-4 6-15M-19-3A19 15 0 0 1 19-3M-9 22H9"/></g>`;
  }
  if (hasBoss(node)) {
    // A great rune: broken arcs crossed by a lance.
    return `<g class="mark"><circle class="m-plate" r="30"/><path class="m-line" d="M-6-22A23 23 0 0 0-6 22M6-22A23 23 0 0 1 6 22M0-26V26M-13-8A13 13 0 0 1 13-8M-13 8A13 13 0 0 0 13 8M-18 0H18"/><circle class="m-ink" r="4.5"/></g>`;
  }
  // A site of grace: light rising off the ground.
  return `<g class="mark"><circle class="m-plate" r="30"/><path class="m-line" d="M-17 15Q0 22 17 15M-10 20Q0 24 10 20"/><path class="m-flame" d="M0 14Q-9 6-4-5 0-13-2-23 9-13 7-3 7 6 0 14ZM-8 12Q-15 5-11-6-8 1-7 4-7 9-8 12ZM9 12Q16 4 12-8 9 0 9 4 8 9 9 12Z"/></g>`;
}

export const ELDEN_RING_SKIN: GameSkin = {
  scenery: () => "",
  marker,
  farTitleSize: 26,
  listOpen: true,
  clearedMessage: (node) =>
    !hasBoss(node)
      ? "Lost Grace Discovered"
      : node.category === "optional"
        ? "Enemy Felled"
        : "Great Enemy Felled"
};
