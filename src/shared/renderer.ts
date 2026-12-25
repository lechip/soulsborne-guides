import { labelBox, overlaps, placeLabels } from "./placement";
import type { LabelSize, PlacedLabel, PlacementItem } from "./placement";
import { getSections, levelLine } from "./sections";
import type { GameSkin, MapEdge, MapNode, MapStore } from "./types";

const SVG_NS = "http://www.w3.org/2000/svg";
const LINE_HEIGHT = 1.08;
/** Atlas marks and lettering keep this share of their drawn size on screen. */
const ATLAS_SIZE = 0.7;
/** The share in the widest view, where more has to fit. */
const ATLAS_SIZE_FAR = 0.57;
/** Atlas zoom from which stops show their details as well as their names. */
const DETAIL_SCALE = 0.19;

export interface RendererOptions {
  store: MapStore;
  skin: GameSkin;
  onSelectNode: (id: string, shouldPan: boolean) => void;
  isDragging: () => boolean;
}

export interface MapRenderer {
  renderAll: () => void;
  /** Draws the sheet named in state.mapId. */
  renderSheet: () => void;
  /** Keeps lettering legible as the camera zooms. */
  setZoom: (scale: number, isFar: boolean) => void;
  renderOverlayImage: () => void;
  updateVisualStates: () => void;
  setOrderLineVisible: (visible: boolean) => void;
}

interface Point {
  x: number;
  y: number;
}

/** A stop as drawn on the open sheet. Doors stand in for stops on another sheet. */
interface Stop {
  node: MapNode;
  at: Point;
  isDoor: boolean;
  el: SVGGElement;
  mark: SVGGElement;
  label: SVGGElement;
  name: LabelSize;
  full: LabelSize;
  nameLines: number;
}

function createSvgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number> = {}
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function getRequiredEl<T extends Element>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing required element #${id}`);
  return el as unknown as T;
}

function n1(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Radius of a stop's mark: the main route reads larger than side trips. */
export function markRadius(node: MapNode): number {
  if (node.type === "hub" || node.type === "ending") return 36;
  return node.category === "optional" ? 23 : 30;
}

/**
 * Writes text as centred lines no wider than maxWidth. Nothing is ever truncated.
 */
function wrapText(
  el: SVGTextElement,
  text: string,
  maxWidth: number,
  size: number
): { lines: number; width: number } {
  el.textContent = "";
  el.style.fontSize = `${size}px`;
  const lines: SVGTSpanElement[] = [];
  const addLine = (word: string): SVGTSpanElement => {
    const span = createSvgEl("tspan", { x: 0, dy: lines.length ? n1(size * LINE_HEIGHT) : 0 });
    span.textContent = word;
    el.appendChild(span);
    lines.push(span);
    return span;
  };
  let current: SVGTSpanElement | null = null;
  for (const word of text.split(" ")) {
    if (!current) {
      current = addLine(word);
      continue;
    }
    const before: string = current.textContent ?? "";
    current.textContent = `${before} ${word}`;
    if (current.getComputedTextLength() > maxWidth) {
      current.textContent = before;
      current = addLine(word);
    }
  }
  return { lines: lines.length, width: Math.max(0, ...lines.map((l) => l.getComputedTextLength())) };
}

/** Sets a stop's code apart from its name, inside the same line. */
function markCode(el: SVGTextElement, code: string): void {
  const line = el.querySelector("tspan");
  if (!line?.textContent?.startsWith(code)) return;
  const rest = line.textContent.slice(code.length);
  const span = createSvgEl("tspan", { class: "node-code" });
  span.textContent = code;
  line.textContent = "";
  line.append(span, rest);
}

export function createRenderer({ store, skin, onSelectNode, isDragging }: RendererOptions): MapRenderer {
  const { data, state, nodeById, outgoingMap, incomingMap } = store;
  const isAtlas = Boolean(data.maps);

  const sceneryLayer = getRequiredEl<SVGGElement>("scenery-layer");
  const overlayLayer = getRequiredEl<SVGGElement>("overlay-layer");
  const recommendedLayer = getRequiredEl<SVGGElement>("recommended-layer");
  const edgeLayer = getRequiredEl<SVGGElement>("edge-layer");
  const nodeLayer = getRequiredEl<SVGGElement>("node-layer");
  const arrow = getRequiredEl<SVGMarkerElement>("arrow");

  const stops = new Map<string, Stop>();
  const edgeEls = new Map<string, SVGGElement>();
  const regionEls: SVGTextElement[] = [];
  /** Distance from a stop's centre to the bottom of its name block, on drawn maps. */
  const labelBottom = new Map<string, number>();
  let zoom = 1;
  let far = false;

  const plate = () => data.maps?.find((p) => p.id === state.mapId);
  /** Screen pixels to map units, for things that keep their size on an atlas. */
  const unit = (): number =>
    isAtlas ? Math.max(ATLAS_SIZE_FAR, Math.min(ATLAS_SIZE, 0.46 + zoom * 1.25)) / zoom : 1;
  /** Marks shrink a little in the widest atlas views, where stops sit close together. */
  const markShare = (): number => (isAtlas ? Math.min(1, Math.max(0.58, zoom * 3.4)) : 1);
  const radius = (stop: Stop): number => markRadius(stop.node) * (stop.isDoor ? 0.72 : 1) * markShare();

  /* ---------- Stops ---------- */

  function stopPosition(node: MapNode): { at: Point; isDoor: boolean } | null {
    const sheet = plate();
    if (!sheet || node.map === sheet.id) return { at: node, isDoor: false };
    const linked = [...(outgoingMap.get(node.id) ?? []), ...(incomingMap.get(node.id) ?? [])].some(
      (e) => nodeById.get(e.from === node.id ? e.to : e.from)?.map === sheet.id
    );
    if (!linked) return null;
    const home = data.maps?.find((p) => p.id === node.map);
    const at = home?.space === sheet.space ? node : sheet.gates?.[node.id];
    return at ? { at, isDoor: true } : null;
  }

  function renderNodes(): void {
    nodeLayer.innerHTML = "";
    stops.clear();

    data.nodes.forEach((node) => {
      const position = stopPosition(node);
      if (!position) return;
      const { at, isDoor } = position;
      const r = markRadius(node);
      const g = createSvgEl("g", {
        class: `node-group cat-${node.category} type-${node.type}${isDoor ? " is-door" : ""}`,
        "data-node-id": node.id,
        tabindex: 0,
        role: "button",
        "aria-label": `${node.code}, ${node.title}`
      });
      const mark = createSvgEl("g");
      mark.appendChild(createSvgEl("circle", { r: r + 9, class: "node-hit" }));
      mark.appendChild(createSvgEl("circle", { r: r + 9, class: "node-halo" }));
      const art = createSvgEl("g", { class: "node-mark", transform: `scale(${r / 30})` });
      art.innerHTML = skin.marker(node);
      mark.appendChild(art);

      const tick = createSvgEl("g", {
        class: "node-tick",
        transform: `translate(${n1(r * 0.82)} ${n1(-r * 0.78)})`
      });
      tick.appendChild(createSvgEl("circle", { r: 11 }));
      tick.appendChild(createSvgEl("path", { d: "M-5 .4-1.4 4 5.4-3.8" }));
      mark.appendChild(tick);

      const order = createSvgEl("text", { x: n1(-r * 0.85 - 6), y: n1(-r * 0.7), class: "node-order" });
      order.textContent = String(node.order);
      mark.appendChild(order);
      g.appendChild(mark);

      const label = createSvgEl("g", { class: "node-label" });
      label.appendChild(createSvgEl("rect", { class: "node-hit" }));
      label.appendChild(createSvgEl("text", { class: "node-title" }));
      label.appendChild(createSvgEl("text", { class: "node-subtitle" }));
      label.appendChild(createSvgEl("text", { class: "node-level" }));
      g.appendChild(label);

      g.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (!isDragging()) onSelectNode(node.id, isDoor || window.innerWidth <= 768);
      });
      g.addEventListener("keydown", (ev) => {
        if (ev.key !== "Enter" && ev.key !== " ") return;
        ev.preventDefault();
        onSelectNode(node.id, true);
      });

      nodeLayer.appendChild(g);
      const empty = { w: 0, h: 0 };
      stops.set(node.id, { node, at, isDoor, el: g, mark, label, name: empty, full: empty, nameLines: 1 });
    });
  }

  /** Writes and measures every label for the current view. */
  function writeLabels(): void {
    stops.forEach((stop) => {
      const { node, label, isDoor } = stop;
      const [title, sub, level] = [".node-title", ".node-subtitle", ".node-level"].map(
        (s) => label.querySelector(s) as SVGTextElement
      );
      const optional = node.category === "optional";
      const width = isAtlas ? 250 : far ? 262 : 226;
      const titleSize = isAtlas ? (optional ? 23 : 26) : (far ? skin.farTitleSize : 23) * (optional ? 0.86 : 1);
      const subSize = isAtlas ? 19 : far ? 21 : 16;

      const t = wrapText(title, `${node.code} ${node.title}`, width, titleSize);
      markCode(title, node.code);
      const home = data.maps?.find((p) => p.id === node.map)?.label ?? "";
      const s = wrapText(sub, isDoor ? home : node.subtitle, width, subSize);
      const l = wrapText(level, isDoor ? "" : levelLine(data, node), width, subSize);

      const nameHeight = titleSize * (0.95 + (t.lines - 1) * LINE_HEIGHT);
      const subY = nameHeight + subSize * 1.12;
      const levelY = subY + subSize * LINE_HEIGHT * (s.lines - 1) + subSize * 1.2;
      title.setAttribute("y", String(n1(titleSize * 0.82)));
      sub.setAttribute("y", String(n1(subY)));
      level.setAttribute("y", String(n1(levelY)));

      stop.nameLines = t.lines;
      stop.name = { w: t.width, h: nameHeight + 3 };
      stop.full = { w: Math.max(t.width, s.width, l.width), h: (isDoor ? subY : levelY) + 5 };
    });
  }

  function setLabel(stop: Stop, placed: PlacedLabel | undefined): void {
    const { label } = stop;
    label.classList.toggle("is-hidden", !placed);
    const { side, full } = placed ?? { side: "right" as const, full: false };
    label.classList.toggle("is-brief", !full);
    const size = full ? stop.full : stop.name;
    const box = labelBox(
      { id: "", x: 0, y: 0, radius: radius(stop), name: stop.name, full: stop.full, detailed: full, forced: false },
      size,
      side
    );
    const onRight = side.startsWith("right");
    const onLeft = side.startsWith("left");
    const x = onRight ? box.x : onLeft ? box.x + box.w : 0;
    label.setAttribute("text-anchor", onRight ? "start" : onLeft ? "end" : "middle");
    label.setAttribute("transform", `translate(${n1(x)} ${n1(box.y)})`);
    const hit = label.querySelector(".node-hit") as SVGRectElement;
    hit.setAttribute("x", String(n1(box.x - x)));
    hit.setAttribute("width", String(n1(size.w)));
    hit.setAttribute("height", String(n1(size.h)));
  }

  function layoutDrawn(): void {
    stops.forEach((stop) => {
      setLabel(stop, { side: "below", full: true });
      stop.el.setAttribute("transform", `translate(${stop.at.x} ${stop.at.y})`);
      labelBottom.set(stop.node.id, markRadius(stop.node) + 3 + stop.full.h);
    });
  }

  function layoutAtlas(): void {
    const u = unit();
    const share = markShare();
    const selected = state.selectedId;
    const near = new Set<string>();
    if (selected) {
      outgoingMap.get(selected)?.forEach((e) => near.add(e.to));
      incomingMap.get(selected)?.forEach((e) => near.add(e.from));
    }
    const upNext = store.nextStop()?.id;
    const rank = ({ node, isDoor }: Stop): number =>
      node.id === selected ? 0
      : near.has(node.id) ? 1
      : node.id === upNext ? 2
      : isDoor ? 6
      : node.type === "hub" || node.type === "ending" ? 3
      : node.category === "optional" ? 5
      : 4;

    // Placement works in label units, so positions are brought to the same measure.
    const items: PlacementItem[] = [...stops.values()]
      .sort((a, b) => rank(a) - rank(b))
      .map((stop) => ({
        id: stop.node.id,
        x: stop.at.x / u,
        y: stop.at.y / u,
        radius: radius(stop),
        name: stop.name,
        full: stop.full,
        detailed: zoom >= DETAIL_SCALE || stop.node.id === selected,
        forced: stop.node.id === selected || (near.has(stop.node.id) && zoom >= 0.12)
      }));
    const { labels, taken } = placeLabels(items);

    stops.forEach((stop) => {
      stop.el.setAttribute("transform", `translate(${stop.at.x} ${stop.at.y}) scale(${u})`);
      stop.mark.setAttribute("transform", `scale(${n1(share * (stop.isDoor ? 0.72 : 1) * 100) / 100})`);
      setLabel(stop, labels.get(stop.node.id));
    });

    // Region names go wherever the stops leave room.
    regionEls.forEach((el) => {
      const x = Number(el.dataset.x) / u;
      const y = Number(el.dataset.y) / u;
      const w = Number(el.dataset.w);
      const box = { x: x - w / 2, y: y - 30, w, h: 40 };
      const fits = !taken.some((b) => overlaps(b, box));
      if (fits) taken.push(box);
      el.style.display = fits ? "" : "none";
      el.setAttribute("transform", `translate(${el.dataset.x} ${el.dataset.y}) scale(${u})`);
    });
  }

  /* ---------- Paths ---------- */

  function drawnEnds(from: Stop, to: Stop): [Point, Point] {
    const dx = to.at.x - from.at.x;
    const dy = to.at.y - from.at.y;
    const rf = markRadius(from.node) + 5;
    const rt = markRadius(to.node) + 9;
    if (Math.abs(dx) > Math.abs(dy) * 0.9) {
      const s = Math.sign(dx) || 1;
      return [
        { x: from.at.x + s * rf, y: from.at.y },
        { x: to.at.x - s * rt, y: to.at.y }
      ];
    }
    // Steep paths leave and arrive clear of the names, which sit under each mark.
    return dy > 0
      ? [
          { x: from.at.x, y: from.at.y + (labelBottom.get(from.node.id) ?? 90) + 2 },
          { x: to.at.x, y: to.at.y - rt }
        ]
      : [
          { x: from.at.x, y: from.at.y - rf },
          { x: to.at.x, y: to.at.y + (labelBottom.get(to.node.id) ?? 90) + 8 }
        ];
  }

  function edgeShape(edge: MapEdge, from: Stop, to: Stop): { d: string; mid: Point; length: number } {
    let a: Point;
    let b: Point;
    let c: Point;
    if (isAtlas) {
      const dx = to.at.x - from.at.x;
      const dy = to.at.y - from.at.y;
      const len = Math.hypot(dx, dy) || 1;
      const u = unit();
      // Stops can almost touch in the widest view; keep the path pointing forward.
      const cut = Math.min(1, (len * 0.7) / ((radius(from) + radius(to) + 12) * u));
      const start = ((radius(from) + 3) * u * cut) / len;
      const end = ((radius(to) + 8) * u * cut) / len;
      const bend = Math.min(len * 0.09, 130);
      c = { x: from.at.x + dx / 2 - (dy / len) * bend, y: from.at.y + dy / 2 + (dx / len) * bend };
      a = { x: from.at.x + (c.x - from.at.x) * start * 2, y: from.at.y + (c.y - from.at.y) * start * 2 };
      b = { x: to.at.x + (c.x - to.at.x) * end * 2, y: to.at.y + (c.y - to.at.y) * end * 2 };
    } else {
      [a, b] = drawnEnds(from, to);
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      if (!edge.curveOffset && Math.abs(dx) > 40 && Math.abs(dy) > 40) {
        c.y = a.y + dy * 0.35;
      } else {
        // A slight sag keeps straight runs from looking ruled.
        const bend = edge.curveOffset || 7;
        c.x += (-dy / len) * bend;
        c.y += (dx / len) * bend;
      }
    }
    return {
      d: `M${n1(a.x)} ${n1(a.y)}Q${n1(c.x)} ${n1(c.y)} ${n1(b.x)} ${n1(b.y)}`,
      length: Math.hypot(b.x - a.x, b.y - a.y) / (isAtlas ? unit() : 1),
      mid: { x: 0.25 * a.x + 0.5 * c.x + 0.25 * b.x, y: 0.25 * a.y + 0.5 * c.y + 0.25 * b.y }
    };
  }

  function renderEdges(): void {
    edgeLayer.innerHTML = "";
    edgeEls.clear();

    data.edges.forEach((edge) => {
      const from = stops.get(edge.from);
      const to = stops.get(edge.to);
      if (!nodeById.has(edge.from) || !nodeById.has(edge.to)) {
        throw new Error(`Edge ${edge.id} references unknown node (${edge.from} -> ${edge.to})`);
      }
      if (!from || !to || (from.isDoor && to.isDoor)) return;
      const g = createSvgEl("g", { class: `edge-group type-${edge.type}`, "data-edge-id": edge.id });
      g.appendChild(createSvgEl("path", { class: "edge-casing" }));
      g.appendChild(createSvgEl("path", { class: "edge-path", "marker-end": "url(#arrow)" }));
      g.appendChild(createSvgEl("path", { class: "edge-hit" }));

      const tag = createSvgEl("g", { class: "edge-tag" });
      const code = createSvgEl("text", { y: 5, class: "edge-code" });
      code.textContent = edge.id;
      // What the path needs, shown while the stop it leaves from is selected.
      const need = createSvgEl("text", { class: "edge-need" });
      tag.append(code, need);
      g.appendChild(tag);

      g.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (!isDragging()) onSelectNode(edge.to, true);
      });
      edgeLayer.appendChild(g);
      edgeEls.set(edge.id, g);
      const size = isAtlas ? 22 : far ? 24 : 17;
      // Between two marks on one line, the note has to fold into the gap.
      const level = Math.abs(to.at.y - from.at.y) < 40 && !isAtlas;
      const width = level ? Math.max(90, edgeShape(edge, from, to).length * 0.8) : size * 9;
      const { lines } = wrapText(need, edge.label, Math.min(width, size * 9), size);
      need.setAttribute("y", String(n1(-6 - (lines - 1) * size * LINE_HEIGHT)));
    });
    layoutEdges();
  }

  function layoutEdges(): void {
    const u = unit();
    if (isAtlas) {
      arrow.setAttribute("markerWidth", String(n1(17 * u)));
      arrow.setAttribute("markerHeight", String(n1(17 * u)));
    }
    data.edges.forEach((edge) => {
      const g = edgeEls.get(edge.id);
      const from = stops.get(edge.from);
      const to = stops.get(edge.to);
      if (!g || !from || !to) return;
      const { d, mid, length } = edgeShape(edge, from, to);
      g.querySelectorAll("path").forEach((p) => p.setAttribute("d", d));
      g.querySelector(".edge-tag")?.setAttribute("transform", `translate(${n1(mid.x)} ${n1(mid.y)}) scale(${u})`);
      // No room for lettering on the shortest paths; the panel still has it.
      g.classList.toggle("is-short", length < (isAtlas ? 150 : 58));
    });
  }

  function renderRecommendedOrderLine(): void {
    recommendedLayer.innerHTML = "";
    const points = [...stops.values()]
      .filter((s) => !s.isDoor)
      .sort((a, b) => a.node.order - b.node.order)
      .map(({ at }) => `${at.x},${at.y}`)
      .join(" ");
    const poly = createSvgEl("polyline", { points, class: "recommended-line", id: "recommended-polyline" });
    poly.style.display = state.showOrder ? "block" : "none";
    recommendedLayer.appendChild(poly);
  }

  /* ---------- Background ---------- */

  /** Section headings of a drawn map: name, what it is, and the levels it asks for. */
  function sectionHeadings(): string {
    return getSections(data)
      .map(({ phase, name, note, levels, stops: list }) => {
        if (phase.x === undefined || phase.y === undefined) return "";
        const { x, y, height = 0 } = phase;
        return `<g class="section${phase.isDlc ? " is-dlc" : ""}" transform="translate(${x} ${y})">
          <path class="section-rule" d="M0-40V${height}"/>
          <text class="section-name" x="22" y="0">${name}<tspan class="section-note" dx="18">${list.length} stops, ${levels}</tspan></text>
          <text class="section-note" x="24" y="34">${note}</text>
        </g>`;
      })
      .join("");
  }

  function renderBackground(): void {
    sceneryLayer.innerHTML = isAtlas ? "" : skin.scenery(data) + sectionHeadings();
    regionEls.length = 0;
    plate()?.regions.forEach(({ name, x, y }) => {
      const text = createSvgEl("text", { class: "region-name", "data-x": x, "data-y": y });
      text.textContent = name;
      sceneryLayer.appendChild(text);
      text.dataset.w = String(text.getComputedTextLength() + 16);
      regionEls.push(text);
    });
  }

  function renderOverlayImage(): void {
    overlayLayer.innerHTML = "";
    if (!state.overlay.url) return;
    const { x, y, width, height } = plate()?.bounds ?? { ...data.overlayConfig, ...data.worldBounds };
    overlayLayer.appendChild(
      createSvgEl("image", {
        href: state.overlay.url,
        x,
        y,
        width: width * state.overlay.scale,
        height: height * state.overlay.scale,
        opacity: state.overlay.opacity,
        preserveAspectRatio: "xMidYMid meet"
      })
    );
  }

  /* ---------- State ---------- */

  function updateVisualStates(): void {
    const selected = state.selectedId;
    const outgoing = selected ? outgoingMap.get(selected) ?? [] : [];
    const incoming = selected ? incomingMap.get(selected) ?? [] : [];
    const outgoingIds = new Set(outgoing.map((e) => e.id));
    const incomingIds = new Set(incoming.map((e) => e.id));
    const nextIds = new Set(outgoing.map((e) => e.to));
    const prevIds = new Set(incoming.map((e) => e.from));
    const upNext = store.nextStop()?.id;

    stops.forEach(({ node, el }) => {
      const matchesFilter = state.filter === "all" || node.category === state.filter;
      const related = node.id === selected || nextIds.has(node.id) || prevIds.has(node.id);
      el.classList.toggle("is-completed", state.completed.has(node.id));
      el.classList.toggle("is-selected", node.id === selected);
      el.classList.toggle("is-next-target", nextIds.has(node.id));
      el.classList.toggle("is-up-next", node.id === upNext);
      el.classList.toggle("is-dimmed", !matchesFilter || (selected !== null && !related));
    });

    data.edges.forEach((edge) => {
      const el = edgeEls.get(edge.id);
      if (!el) return;
      const isOut = outgoingIds.has(edge.id);
      const isIn = incomingIds.has(edge.id);
      const visible =
        state.filter === "all" ||
        nodeById.get(edge.from)?.category === state.filter ||
        nodeById.get(edge.to)?.category === state.filter;
      el.classList.toggle("is-outgoing", isOut);
      el.classList.toggle("is-incoming", isIn);
      el.classList.toggle("is-walked", state.completed.has(edge.from) && state.completed.has(edge.to));
      el.classList.toggle("is-dimmed", !visible || (selected !== null && !isOut && !isIn));
    });
    // What is selected decides which names come first.
    if (isAtlas) layoutAtlas();
  }

  function setOrderLineVisible(visible: boolean): void {
    const poly = document.getElementById("recommended-polyline");
    if (poly) poly.style.display = visible ? "block" : "none";
  }

  function layout(): void {
    writeLabels();
    if (!isAtlas) layoutDrawn();
    renderEdges();
    updateVisualStates();
  }

  function renderSheet(): void {
    document.body.dataset.map = state.mapId;
    renderBackground();
    renderNodes();
    renderRecommendedOrderLine();
    layout();
    renderOverlayImage();
  }

  function setZoom(scale: number, isFar: boolean): void {
    const farChanged = isFar !== far;
    const zoomChanged = Math.abs(scale / zoom - 1) > 0.001;
    zoom = scale;
    far = isFar;
    if (!stops.size) return;
    if (isAtlas && zoomChanged) {
      layoutAtlas();
      layoutEdges();
    } else if (!isAtlas && farChanged) {
      layout();
    }
  }

  function renderAll(): void {
    document.body.classList.toggle("is-atlas", isAtlas);
    renderSheet();
    // Names are measured, so lay them out again once the real typeface is in.
    document.fonts?.ready.then(() => {
      renderBackground();
      layout();
    });
  }

  return { renderAll, renderSheet, setZoom, renderOverlayImage, updateVisualStates, setOrderLineVisible };
}
