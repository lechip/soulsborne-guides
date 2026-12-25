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

  const state: AppState = {
    selectedId: null,
    mapId: data.maps?.[0]?.id ?? "",
    filter: "all",
    showOrder: false,
    completed: new Set<string>(),
    camera: {
      tx: 0,
      ty: 0,
      scale: 0.72
    },
    overlay: {
      url: data.overlayConfig.imageUrl || "",
      opacity: data.overlayConfig.opacity || 0.35,
      scale: data.overlayConfig.scale || 1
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

  function nextStop(): MapNode | undefined {
    return [...data.nodes]
      .sort((a, b) => a.order - b.order)
      .find((n) => !state.completed.has(n.id));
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
    nextStop
  };
}
