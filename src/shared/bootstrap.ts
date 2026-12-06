import { createCamera } from "./camera";
import { createDrawer } from "./drawer";
import { createHud } from "./hud";
import { createRenderer } from "./renderer";
import { createStore } from "./state";
import type { GameMapData } from "./types";

/**
 * Bootstraps an interactive progression map page for the given game data.
 */
export function initProgressionMap(data: GameMapData): void {
  const store = createStore(data);
  const { meta, state, nodeById } = store;

  store.loadProgress();

  const camera = createCamera({
    store,
    onBackgroundClick: clearSelection
  });

  const renderer = createRenderer({
    store,
    onSelectNode: selectNode,
    isDragging: camera.isDragging
  });

  const drawer = createDrawer({
    store,
    onSelectNode: selectNode,
    onToggleComplete: handleToggleComplete,
    onClose: clearSelection
  });

  const hud = createHud({
    store,
    onFilterChange: () => renderer.updateVisualStates(),
    onSelectNode: selectNode,
    onOrderToggle: (visible) => renderer.setOrderLineVisible(visible),
    onOverlayChange: () => renderer.renderOverlayImage(),
    onEscape: clearSelection
  });

  function selectNode(id: string, shouldPan = false): void {
    const node = nodeById.get(id);
    if (!node) return;

    state.selectedId = id;
    hud.hideHint();
    renderer.updateVisualStates();
    drawer.open(node);

    if (shouldPan) {
      camera.centerOnNode(node);
    }
  }

  function clearSelection(): void {
    state.selectedId = null;
    drawer.close();
    renderer.updateVisualStates();
  }

  function handleToggleComplete(): void {
    if (!state.selectedId) return;
    store.toggleCompleted(state.selectedId);
    hud.updateProgress();
    renderer.updateVisualStates();
    const current = nodeById.get(state.selectedId);
    if (current) drawer.render(current);
  }

  renderer.renderAll();
  hud.updateProgress();

  const initialNode = nodeById.get(meta.initialMobileFocusId) ?? data.nodes[0];
  camera.focusInitialView(initialNode);
}
