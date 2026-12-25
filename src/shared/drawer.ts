import { hasBoss } from "./types";
import type { MapEdge, MapNode, MapStore } from "./types";

export interface DrawerOptions {
  store: MapStore;
  onSelectNode: (id: string, shouldPan: boolean) => void;
  onToggleComplete: () => void;
  onClose: () => void;
}

export interface JournalDrawer {
  open: (node: MapNode) => void;
  close: () => void;
  render: (node: MapNode) => void;
}

function getRequiredEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing required element #${id}`);
  return el as T;
}

export function createDrawer({
  store,
  onSelectNode,
  onToggleComplete,
  onClose
}: DrawerOptions): JournalDrawer {
  const { meta, state, nodeById, outgoingMap, incomingMap } = store;

  const drawer = getRequiredEl<HTMLElement>("detail-drawer");
  const drawerHeader = getRequiredEl<HTMLElement>("drawer-header");
  const drawerHandle = drawer.querySelector<HTMLElement>(".drawer-handle");
  const drawerBody = drawer.querySelector<HTMLElement>(".drawer-body");
  const drawerClose = getRequiredEl<HTMLButtonElement>("drawer-close");
  const drawerMeta = getRequiredEl<HTMLElement>("drawer-meta");
  const drawerTitle = getRequiredEl<HTMLElement>("drawer-title");
  const drawerSubtitle = getRequiredEl<HTMLElement>("drawer-subtitle");
  const drawerSummary = getRequiredEl<HTMLElement>("drawer-summary");
  const drawerInfoGrid = getRequiredEl<HTMLElement>("drawer-info-grid");
  const completeBtn = getRequiredEl<HTMLButtonElement>("complete-btn");
  const nextPathsList = getRequiredEl<HTMLElement>("next-paths-list");
  const prevPathsList = getRequiredEl<HTMLElement>("prev-paths-list");

  const levelPrefix = meta.levelPrefix || "Lv";
  const startNote = meta.startEmptyNote || "Starting point of the journey.";
  const endNote = meta.endEmptyNote || "End of this branch. Return to another hub to continue.";

  function renderPathCards(container: HTMLElement, edges: MapEdge[], isIncoming: boolean): void {
    container.innerHTML = "";
    if (edges.length === 0) {
      container.innerHTML = `<div class="empty-note">${isIncoming ? startNote : endNote}</div>`;
      return;
    }

    edges.forEach((edge) => {
      const linkedNode = nodeById.get(isIncoming ? edge.from : edge.to);
      if (!linkedNode) return;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `path-card ${isIncoming ? "is-incoming " : ""}route-${edge.route}`;
      const routeNote = edge.route === "optional" ? `<span class="path-route">Optional</span>` : "";
      btn.innerHTML = `
        <div class="path-card-main">
          <div class="path-card-top">
            <span class="path-target-name">${linkedNode.title}</span>
            ${routeNote}
          </div>
          <div class="path-req">${edge.label}</div>
        </div>
      `;
      btn.addEventListener("click", () => onSelectNode(linkedNode.id, true));
      container.appendChild(btn);
    });
  }

  function renderInfoGrid(node: MapNode): void {
    const boxes: Array<{ label: string; value: string }> = [
      {
        label: "Key / Trigger",
        value: node.keyItem || "None"
      },
      {
        label: "Suggested Level",
        value: node.recommendedLevel ? `${levelPrefix} ${node.recommendedLevel}` : "—"
      }
    ];

    if (node.scaduLevel) {
      boxes.push({
        label: "Scadutree Blessing",
        value: node.scaduLevel
      });
    }

    if (node.upgradeLevel) {
      boxes.push({
        label: "Weapon Upgrade",
        value: node.upgradeLevel
      });
    }

    if (hasBoss(node)) {
      boxes.unshift({ label: node.bosses.length > 1 ? "Bosses" : "Boss", value: node.bosses.join(", ") });
    }

    drawerInfoGrid.innerHTML = boxes
      .map((b) => `<dt>${b.label}</dt><dd>${b.value}</dd>`)
      .join("");
  }

  function render(node: MapNode): void {
    drawerHeader.classList.toggle("is-expansion", Boolean(node.expansion));

    const routeLabel = node.route === "main" ? "Main route" : "Optional route";
    const expansionLabel = node.expansion ? meta.expansions?.[node.expansion] : undefined;
    const metaText = expansionLabel ? `${routeLabel} · ${expansionLabel}` : routeLabel;

    drawerMeta.innerHTML = `
      <span class="stop-code">${node.code}</span>
      <span>${metaText}</span>
    `;

    drawerTitle.textContent = node.title;
    drawerSubtitle.textContent = node.subtitle;
    drawerSummary.textContent = node.summary;
    renderInfoGrid(node);

    const isDone = state.completed.has(node.id);
    completeBtn.classList.toggle("is-done", isDone);
    completeBtn.textContent = isDone ? "Cleared. Undo?" : "Mark as cleared";

    renderPathCards(nextPathsList, outgoingMap.get(node.id) ?? [], false);
    renderPathCards(prevPathsList, incomingMap.get(node.id) ?? [], true);
  }

  function open(node: MapNode): void {
    render(node);
    drawerBody?.scrollTo(0, 0);
    drawer.inert = false;
    drawer.classList.add("open");
    document.body.classList.add("drawer-open");
  }

  function close(): void {
    drawer.classList.remove("open");
    drawer.inert = true;
    document.body.classList.remove("drawer-open");
  }

  drawerClose.addEventListener("click", onClose);
  completeBtn.addEventListener("click", onToggleComplete);

  drawer.inert = true;

  let sheetStartY = 0;
  [drawerHandle, drawerHeader].forEach((el) => {
    if (!el) return;
    el.addEventListener(
      "touchstart",
      (e) => {
        if (e.touches.length === 1) sheetStartY = e.touches[0].clientY;
      },
      { passive: true }
    );
    el.addEventListener(
      "touchend",
      (e) => {
        if (!e.changedTouches.length) return;
        const dy = e.changedTouches[0].clientY - sheetStartY;
        if (dy > 55 && window.innerWidth <= 768) onClose();
      },
      { passive: true }
    );
  });

  return { open, close, render };
}
