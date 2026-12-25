import type { GameMapData, MapNode, MapPhase } from "./types";

export interface Section {
  phase: MapPhase;
  name: string;
  note: string;
  stops: MapNode[];
  /** Suggested levels from the first stop to the last, e.g. "BL 10–55". */
  levels: string;
}

/** The route cut into its sections, each with its stops in recommended order. */
export function getSections(data: GameMapData): Section[] {
  return data.phases.map((phase) => {
    const [name, ...rest] = phase.label.split(" — ");
    const stops = data.nodes
      .filter((node) => node.phase === phase.id)
      .sort((a, b) => a.order - b.order);
    const found = stops.flatMap((s) => (s.recommendedLevel.match(/\d+/g) ?? []).map(Number));
    const low = Math.min(...found);
    const high = Math.max(...found);
    const open = stops.some((s) => s.recommendedLevel.includes(`${high}+`)) ? "+" : "";
    const range = low === high ? `${low}${open}` : `${low}–${high}${open}`;
    return {
      phase,
      name,
      note: rest.join(" — "),
      stops,
      levels: found.length ? `${data.meta.levelPrefix} ${range}` : ""
    };
  });
}

/** The levels a stop asks for, in one short line. */
export function levelLine(data: GameMapData, node: MapNode): string {
  const level = node.recommendedLevel ? `${data.meta.levelPrefix} ${node.recommendedLevel}` : "";
  return node.scaduLevel ? node.scaduLevel : level;
}
