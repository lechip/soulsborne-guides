import { BLOODBORNE_DATA } from "../bloodborne/data";
import { ELDEN_RING_DATA } from "../elden-ring/data";
import { createStore } from "../shared/state";
import type { GameMapData } from "../shared/types";
import { landsBetweenArt, yharnamArt } from "./art";

function showStatus(data: GameMapData, elementId: string): void {
  const el = document.getElementById(elementId);
  if (!el) return;
  const store = createStore(data);
  store.loadProgress();
  const total = data.nodes.length;
  const done = store.state.completed.size;
  const next = store.nextStop();
  el.textContent =
    done === total
      ? "Every stop cleared"
      : !next
        ? `${done} of ${total} cleared · Main route complete`
        : done === 0
          ? `Begin at ${next.title}`
          : `${done} cleared. Next: ${next.title}`;
}

function draw(elementId: string, art: string): void {
  const el = document.getElementById(elementId);
  if (el) el.innerHTML = art;
}

draw("yharnam-art", yharnamArt());
draw("lands-art", landsBetweenArt());
showStatus(BLOODBORNE_DATA, "bb-status");
showStatus(ELDEN_RING_DATA, "er-status");
