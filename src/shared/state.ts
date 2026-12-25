import type { AppState, GameMapData, MapEdge, MapNode, MapStore } from "./types";

/**
 * Creates a typed progression store with adjacency maps and localStorage persistence.
 */
export function createStore(data: GameMapData): MapStore {
  const { meta } = data;
  const storageKey = meta.storageKey || "soulsborne_guides_completed_v1";

  const nodeById = new Map<string, MapNode>(data.nodes.map((n) => [n.id, n]));
  const outgoingMap = new Map<string, MapEdge[]>();
  const incomingMap = new Map<string, MapEdge[]>();

  data.nodes.forEach((n) => {
    outgoingMap.set(n.id, []);
    incomingMap.set(n.id, []);
  });

  data.edges.forEach((e) => {
    outgoingMap.get(e.from)?.push(e);
    incomingMap.get(e.to)?.push(e);
  });

  const optionalOnlySheets = new Set<string>();
  data.maps?.forEach((plate) => {
    const sheetNodes = data.nodes.filter((n) => n.map === plate.id);
    if (sheetNodes.length > 0 && sheetNodes.every((n) => n.route === "optional")) {
      optionalOnlySheets.add(plate.id);
    }
  });

  const orderedMainNodes = [...data.nodes]
    .filter((n) => n.route === "main")
    .sort((a, b) => a.order - b.order);

  const state: AppState = {
    selectedId: null,
    mapId: data.maps?.[0]?.id ?? "",
    showOptional: false,
    activeRoute: null,
    completed: new Set<string>(),
    camera: {
      tx: 0,
      ty: 0,
      scale: 0.72
    }
  };

  function loadProgress(): void {
    try {
      const raw = localStorage.getItem(storageKey) || "[]";
      const saved: unknown = JSON.parse(raw);
      if (Array.isArray(saved)) {
        saved.forEach((id) => {
          if (typeof id === "string" && nodeById.has(id)) {
            state.completed.add(id);
          }
        });
      }
    } catch {
      // Ignore storage errors (e.g. private browsing)
    }
  }

  function saveProgress(): void {
    try {
      localStorage.setItem(storageKey, JSON.stringify([...state.completed]));
    } catch {
      // Ignore storage errors
    }
  }

  function toggleCompleted(nodeId: string): boolean {
    if (!nodeId || !nodeById.has(nodeId)) return false;
    if (state.completed.has(nodeId)) {
      state.completed.delete(nodeId);
    } else {
      state.completed.add(nodeId);
    }
    saveProgress();
    return state.completed.has(nodeId);
  }

  function isSheetOptionalOnly(mapId: string): boolean {
    return optionalOnlySheets.has(mapId);
  }

  function showsOptionalOnSheet(mapId = state.mapId): boolean {
    return state.showOptional || optionalOnlySheets.has(mapId);
  }

  function isNodeVisible(node: MapNode, mapId = state.mapId): boolean {
    return node.route === "main" || showsOptionalOnSheet(mapId);
  }

  function isEdgeVisible(edge: MapEdge, mapId = state.mapId): boolean {
    if (edge.route === "optional" && !showsOptionalOnSheet(mapId)) return false;
    const from = nodeById.get(edge.from);
    const to = nodeById.get(edge.to);
    return Boolean(from && to && isNodeVisible(from, mapId) && isNodeVisible(to, mapId));
  }

  function nextStop(route: string | null = state.activeRoute): MapNode | undefined {
    return orderedMainNodes.find((n) => (n.expansion ?? null) === route && !state.completed.has(n.id));
  }

  return {
    data,
    meta,
    state,
    nodeById,
    outgoingMap,
    incomingMap,
    loadProgress,
    saveProgress,
    toggleCompleted,
    isSheetOptionalOnly,
    showsOptionalOnSheet,
    isNodeVisible,
    isEdgeVisible,
    nextStop
  };
}
