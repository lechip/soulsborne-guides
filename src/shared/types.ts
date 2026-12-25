export type RouteType = "main" | "optional";
export type NodeType = "area" | "boss" | "hub" | "ending";

export interface GameMeta {
  id: string;
  title: string;
  subtitle: string;
  storageKey: string;
  levelPrefix: string;
  /** Optional expansion display names keyed by expansion id (e.g. "old-hunters"). */
  expansions?: Record<string, string>;
  progressLabel: string;
  initialMobileFocusId: string;
  startEmptyNote: string;
  endEmptyNote: string;
}

export interface WorldBounds {
  width: number;
  height: number;
}

export interface MapPhase {
  id: string;
  /** "Name — note". Shown over the section on drawn maps. */
  label: string;
  /** Frame on a drawn map. Atlas maps place stops geographically and need none. */
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  expansion?: string;
}

/** One sheet of an atlas: a map image with the stops at their true positions. */
export interface MapPlate {
  id: string;
  label: string;
  /** Plates of one space share coordinates, so a path can cross between them. */
  space: string;
  /** Expansion id when this sheet belongs to an expansion; omitted for base-game sheets. */
  expansion?: string;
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
  route: RouteType;
  /** Expansion id when this stop belongs to an expansion; omitted for base-game stops. */
  expansion?: string;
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
  route: RouteType;
  label: string;
  curveOffset?: number;
}

export interface GameMapData {
  meta: GameMeta;
  worldBounds: WorldBounds;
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

export interface AppState {
  selectedId: string | null;
  /** The open atlas sheet, or "" for a drawn map. */
  mapId: string;
  /** Whether optional stops and paths are shown on sheets that have a main route. */
  showOptional: boolean;
  /** Active main route for Next: null for base game, or an expansion id. */
  activeRoute: string | null;
  completed: Set<string>;
  camera: CameraState;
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
  /** True when the given atlas sheet contains only optional stops. */
  isSheetOptionalOnly: (mapId: string) => boolean;
  /** True when optional stops are currently visible on the given sheet. */
  showsOptionalOnSheet: (mapId?: string) => boolean;
  /** True when the given stop is currently visible on the given sheet. */
  isNodeVisible: (node: MapNode, mapId?: string) => boolean;
  /** True when the given connection is currently visible on the given sheet. */
  isEdgeVisible: (edge: MapEdge, mapId?: string) => boolean;
  /** First uncleared main stop on the active route (base game or expansion). */
  nextStop: (route?: string | null) => MapNode | undefined;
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
  /** The line shown when a stop is cleared. */
  clearedMessage: (node: MapNode) => string;
}

/** True when clearing this stop means beating a boss. */
export function hasBoss(node: MapNode): boolean {
  return (
    (node.type === "boss" || node.type === "ending") &&
    !/^no boss/i.test(node.bosses[0] ?? "No Boss")
  );
}
