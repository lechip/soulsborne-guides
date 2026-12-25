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
  /** "Name — note". Shown over the section and in the route list. */
  label: string;
  /** Frame on a drawn map. Atlas maps place stops geographically and need none. */
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  isDlc?: boolean;
}

/** One sheet of an atlas: a map image with the stops at their true positions. */
export interface MapPlate {
  id: string;
  label: string;
  /** Plates of one space share coordinates, so a path can cross between them. */
  space: string;
  /** One line shown while this sheet is open. */
  note: string;
  /** The part of the sheet that holds stops. */
  bounds: { x: number; y: number; width: number; height: number };
  image: { folder: string; size: number; tile: number; tiles: string[] };
  /** Names for land that no stop already names. */
  regions: Array<{ name: string; x: number; y: number }>;
  /** Where paths to another space leave this sheet, by the id of the far stop. */
  gates?: Record<string, { x: number; y: number }>;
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
  /** The atlas sheet this stop is on, when the game has an atlas. */
  map?: string;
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
  /** Present when stops sit on real maps instead of a drawn diagram. */
  maps?: MapPlate[];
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
  /** The open atlas sheet, or "" for a drawn map. */
  mapId: string;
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
  /** First stop on the recommended route that is not cleared yet. */
  nextStop: () => MapNode | undefined;
}

/**
 * Everything that makes one game look like itself. The engine owns layout and
 * interaction; a skin draws the world behind the graph and the mark on each stop.
 */
export interface GameSkin {
  /** SVG markup drawn in world space behind the graph. */
  scenery: (data: GameMapData) => string;
  /** SVG markup for a node's mark, centred on 0,0. */
  marker: (node: MapNode) => string;
  /** World-space font size of names in the zoomed-out view. */
  farTitleSize: number;
  /** Whether the route list starts open on wide screens. */
  listOpen: boolean;
  /** The line shown when a stop is cleared. */
  clearedMessage: (node: MapNode) => string;
}

/** True when clearing this stop means beating a boss. */
export function hasBoss(node: MapNode): boolean {
  return (
    (node.type === "boss" || node.type === "dlc" || node.type === "ending") &&
    !/^no boss/i.test(node.bosses[0] ?? "No Boss")
  );
}
