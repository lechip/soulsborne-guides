import { createCamera } from "./camera";
import { createDrawer } from "./drawer";
import { createHud } from "./hud";
import { createPlateLayer } from "./plates";
import { createRenderer } from "./renderer";
import { createStore } from "./state";
import type { GameMapData, GameSkin } from "./types";

/**
 * Bootstraps an interactive progression map page for the given game data.
 */
export function initProgressionMap(data: GameMapData, skin: GameSkin): void {
  const store = createStore(data);
  const { meta, state, nodeById } = store;

  store.loadProgress();

  const plates = createPlateLayer(store);
  const viewport = document.getElementById("map-viewport") as HTMLElement;

  const camera = createCamera({
    store,
    onBackgroundClick: clearSelection,
    onMove: (scale, isFar) => {
      renderer.setZoom(scale, isFar);
      plates.move(state.camera, viewport.clientWidth, viewport.clientHeight);
    }
  });

  const renderer = createRenderer({
    store,
    skin,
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
    onToggleOptional: handleOptionalToggle,
    onOpenMap: (id) => {
      clearSelection();
      if (openMap(id)) camera.fitToScreen();
    },
    onSelectNode: selectNode,
    onEscape: clearSelection
  });

  /** Turns to another sheet of the atlas. Returns whether anything changed. */
  function openMap(id: string | undefined): boolean {
    if (!id || id === state.mapId) return false;
    const plate = data.maps?.find((p) => p.id === id);
    state.mapId = id;
    state.activeRoute = plate?.expansion ?? null;
    plates.show(id);
    renderer.renderSheet();
    hud.updateMap();
    hud.updateProgress();
    return true;
  }

  function handleOptionalToggle(show: boolean): void {
    state.showOptional = show;
    if (!show && state.selectedId) {
      const selected = nodeById.get(state.selectedId);
      if (selected && !store.isNodeVisible(selected)) {
        state.selectedId = null;
        drawer.close();
      }
    }
    hud.updateOptionalToggle();
    renderer.updateVisualStates();
  }

  function selectNode(id: string, shouldPan = false): void {
    const node = nodeById.get(id);
    if (!node) return;

    const turned = openMap(node.map);
    state.activeRoute = node.expansion ?? null;

    if (!store.isNodeVisible(node)) {
      state.showOptional = true;
      hud.updateOptionalToggle();
    }

    state.selectedId = id;
    hud.hideHint();
    hud.updateProgress();
    renderer.updateVisualStates();
    drawer.open(node);

    if (shouldPan || turned) {
      camera.centerOnNode(node);
    } else {
      camera.keepInView(node);
    }
  }

  function clearSelection(): void {
    state.selectedId = null;
    drawer.close();
    renderer.updateVisualStates();
  }

  function handleToggleComplete(): void {
    if (!state.selectedId) return;
    const cleared = store.toggleCompleted(state.selectedId);
    hud.updateProgress();
    renderer.updateVisualStates();
    const current = nodeById.get(state.selectedId);
    if (!current) return;
    drawer.render(current);
    if (cleared) hud.announce(skin.clearedMessage(current));
  }

  state.activeRoute = null;
  const initialNode = store.nextStop(null) ?? nodeById.get(meta.initialMobileFocusId) ?? data.nodes[0];
  if (initialNode.map) state.mapId = initialNode.map;
  plates.show(state.mapId);
  renderer.renderAll();
  hud.updateProgress();
  hud.updateMap();
  hud.updateOptionalToggle();

  camera.focusInitialView(initialNode);
}
