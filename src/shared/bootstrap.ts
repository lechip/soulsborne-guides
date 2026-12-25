import { createCamera } from "./camera";
import { createDrawer } from "./drawer";
import { createHud } from "./hud";
import { createLedger } from "./ledger";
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
    onFilterChange: handleFilterChange,
    onOpenMap: (id) => {
      clearSelection();
      openMap(id);
      camera.fitToScreen();
    },
    onSelectNode: selectNode,
    onOrderToggle: (visible) => renderer.setOrderLineVisible(visible),
    onOverlayChange: () => renderer.renderOverlayImage(),
    onEscape: clearSelection
  });

  let ready = false;
  const ledger = createLedger({
    store,
    startOpen: skin.listOpen,
    onSelectNode: selectNode,
    onToggle: () => {
      if (ready && !state.selectedId) camera.fitToScreen();
    }
  });

  /** Turns to another sheet of the atlas. Returns whether anything changed. */
  function openMap(id: string | undefined): boolean {
    if (!id || id === state.mapId) return false;
    state.mapId = id;
    plates.show(id);
    renderer.renderSheet();
    hud.updateMap();
    return true;
  }

  /** A filter that leaves the open sheet empty turns to one that has such stops. */
  function handleFilterChange(): void {
    const matches = data.nodes.filter((n) => state.filter === "all" || n.category === state.filter);
    if (data.maps && !matches.some((n) => n.map === state.mapId)) {
      clearSelection();
      openMap(matches[0]?.map);
      camera.fitToScreen();
    }
    renderer.updateVisualStates();
  }

  function selectNode(id: string, shouldPan = false): void {
    const node = nodeById.get(id);
    if (!node) return;

    state.selectedId = id;
    hud.hideHint();
    const turned = openMap(node.map);
    renderer.updateVisualStates();
    ledger.update();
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
    ledger.update();
  }

  function handleToggleComplete(): void {
    if (!state.selectedId) return;
    const cleared = store.toggleCompleted(state.selectedId);
    hud.updateProgress();
    renderer.updateVisualStates();
    ledger.update();
    const current = nodeById.get(state.selectedId);
    if (!current) return;
    drawer.render(current);
    if (cleared) hud.announce(skin.clearedMessage(current));
  }

  const initialNode = store.nextStop() ?? nodeById.get(meta.initialMobileFocusId) ?? data.nodes[0];
  if (initialNode.map) state.mapId = initialNode.map;
  plates.show(state.mapId);
  renderer.renderAll();
  hud.updateProgress();
  hud.updateMap();
  ledger.update();

  camera.focusInitialView(initialNode);
  ready = true;
}
