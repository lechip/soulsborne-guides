import { hasBoss } from "./types";
import type { MapStore } from "./types";
import { getSections } from "./sections";

export interface LedgerOptions {
  store: MapStore;
  startOpen: boolean;
  onSelectNode: (id: string, shouldPan: boolean) => void;
  onToggle: () => void;
}

export interface Ledger {
  update: () => void;
}

const WIDE = 1180;

/** The whole route as a list: every section, and every detail of every stop in it. */
export function createLedger({ store, startOpen, onSelectNode, onToggle }: LedgerOptions): Ledger {
  const { data, state } = store;
  const panel = document.getElementById("route-list") as HTMLElement;
  const body = document.getElementById("route-list-body") as HTMLElement;
  const toggle = document.getElementById("route-list-btn") as HTMLButtonElement;
  const close = document.getElementById("route-list-close") as HTMLButtonElement;
  const rows = new Map<string, HTMLButtonElement>();
  const counts = new Map<string, HTMLElement>();
  const sections = getSections(data);

  const el = (tag: string, className: string, text = ""): HTMLElement => {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
  };

  sections.forEach((section) => {
    const block = el("section", `list-section${section.phase.isDlc ? " is-dlc" : ""}`);
    const head = el("header", "list-head");
    head.append(el("h3", "", section.name), el("p", "list-note", section.note));
    const meta = el("p", "list-meta");
    const count = el("span", "");
    counts.set(section.phase.id, count);
    meta.append(count, el("span", "", section.levels));
    head.append(meta);
    block.append(head);

    section.stops.forEach((node) => {
      const row = document.createElement("button");
      row.type = "button";
      row.className = `list-stop cat-${node.category}`;
      const text = el("span", "list-text");
      text.append(el("span", "list-title", node.title));
      const bosses = hasBoss(node) ? node.bosses.join(", ") : node.subtitle;
      text.append(el("span", "list-line", bosses));
      const levels = [`${data.meta.levelPrefix} ${node.recommendedLevel}`, node.scaduLevel, node.upgradeLevel];
      text.append(el("span", "list-line list-levels", levels.filter(Boolean).join(", ")));
      if (node.keyItem) text.append(el("span", "list-line list-key", node.keyItem));
      row.append(el("span", "list-code", node.code), text);
      row.addEventListener("click", () => {
        if (window.innerWidth <= 960) setOpen(false);
        onSelectNode(node.id, true);
      });
      rows.set(node.id, row);
      block.append(row);
    });
    body.append(block);
  });

  function setOpen(open: boolean): void {
    panel.classList.toggle("open", open);
    panel.inert = !open;
    toggle.classList.toggle("active", open);
    toggle.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("list-open", open);
    onToggle();
  }

  toggle.addEventListener("click", () => {
    setOpen(!panel.classList.contains("open"));
    if (panel.classList.contains("open")) scrollTo(state.selectedId ?? store.nextStop()?.id);
  });
  close.addEventListener("click", () => setOpen(false));

  function scrollTo(id: string | undefined): void {
    const row = id && rows.get(id);
    if (!row) return;
    const top = row.offsetTop - body.clientHeight * 0.3;
    if (row.offsetTop < body.scrollTop || row.offsetTop > body.scrollTop + body.clientHeight - 90) {
      body.scrollTop = top;
    }
  }

  function update(): void {
    const next = store.nextStop()?.id;
    rows.forEach((row, id) => {
      row.classList.toggle("is-cleared", state.completed.has(id));
      row.classList.toggle("is-next", id === next);
      row.classList.toggle("is-selected", id === state.selectedId);
      if (id === state.selectedId) row.setAttribute("aria-current", "true");
      else row.removeAttribute("aria-current");
    });
    sections.forEach(({ phase, stops }) => {
      const done = stops.filter((s) => state.completed.has(s.id)).length;
      const count = counts.get(phase.id);
      if (count) count.textContent = `${done} of ${stops.length} cleared`;
    });
    if (state.selectedId) scrollTo(state.selectedId);
  }

  setOpen(startOpen && window.innerWidth >= WIDE);
  return { update };
}
