export type NodeCategory = "main" | "optional" | "dlc";
export type NodeType = "area" | "boss" | "hub" | "dlc" | "ending";
export type EdgeType = "main" | "optional" | "secret" | "dlc";
export type FilterMode = "all" | NodeCategory;

export interface GameMeta {
  id: string;
  title: string;
  subtitle: string;
  storageKey: string;
  levelPrefix: string;
  dlcBadgeLabel: string;
  progressLabel: string;
  initialMobileFocusId: string;
  startEmptyNote: string;
  endEmptyNote: string;
}

export interface WorldBounds {
  width: number;
  height: number;
}

export interface OverlayConfig {
  enabled: boolean;
  imageUrl: string;
  opacity: number;
  x: number;
  y: number;
  scale: number;
}

export interface MapPhase {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  isDlc?: boolean;
}

export interface MapNode {
  id: string;
  code: string;
  order: number;
  title: string;
  subtitle: string;
  type: NodeType;
  category: NodeCategory;
  phase: string;
  x: number;
  y: number;
  summary: string;
  keyItem: string;
  bosses: string[];
  recommendedLevel: string;
  upgradeLevel?: string;
  scaduLevel?: string;
}

export interface MapEdge {
  id: string;
  from: string;
  to: string;
  type: EdgeType;
  label: string;
  curveOffset?: number;
}

export interface GameMapData {
  meta: GameMeta;
  worldBounds: WorldBounds;
  overlayConfig: OverlayConfig;
  phases: MapPhase[];
  nodes: MapNode[];
  edges: MapEdge[];
}

export interface CameraState {
  tx: number;
  ty: number;
  scale: number;
}

export interface OverlayState {
  url: string;
  opacity: number;
  scale: number;
}

export interface AppState {
  selectedId: string | null;
  filter: FilterMode;
  showOrder: boolean;
  completed: Set<string>;
  camera: CameraState;
  overlay: OverlayState;
}

export interface MapStore {
  data: GameMapData;
  meta: GameMeta;
  state: AppState;
  nodeById: Map<string, MapNode>;
  outgoingMap: Map<string, MapEdge[]>;
  incomingMap: Map<string, MapEdge[]>;
  loadProgress: () => void;
  saveProgress: () => void;
  toggleCompleted: (nodeId: string) => boolean;
}
