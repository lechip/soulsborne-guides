import type { MapStore } from "./types";

export interface HudOptions {
  store: MapStore;
  onToggleOptional: (show: boolean) => void;
  onOpenMap: (id: string) => void;
  onSelectNode: (id: string, shouldPan: boolean) => void;
  onEscape: () => void;
}

export interface HudController {
  updateProgress: () => void;
  /** Marks the open sheet of the atlas. */
  updateMap: () => void;
  /** Syncs the Optional routes toggle button with state. */
  updateOptionalToggle: () => void;
  hideHint: () => void;
  /** Shows the game's own victory line for a moment. */
  announce: (message: string) => void;
}

function getRequiredEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing required element #${id}`);
  return el as T;
}

export function createHud({
  store,
  onToggleOptional,
  onOpenMap,
  onSelectNode,
  onEscape
}: HudOptions): HudController {
  const { data, meta, state } = store;

  const progressText = getRequiredEl<HTMLElement>("progress-text");
  const hintToast = document.getElementById("hint-toast");
  const searchInput = getRequiredEl<HTMLInputElement>("search-input");
  const searchResults = getRequiredEl<HTMLElement>("search-results");
  const routeControls = getRequiredEl<HTMLElement>("route-controls");
  const routeLegend = document.getElementById("route-legend");

  const switcherBtn = document.getElementById("switcher-btn");
  const switcherMenu = document.getElementById("switcher-menu");

  const nextBtn = getRequiredEl<HTMLButtonElement>("next-btn");
  const banner = getRequiredEl<HTMLElement>("cleared-banner");
  let bannerTimer = 0;

  const progressLabel = meta.progressLabel || "Cleared";

  // Shared Optional routes toggle mounted once for all guides.
  const optionalToggleBtn = document.createElement("button");
  optionalToggleBtn.id = "optional-toggle-btn";
  optionalToggleBtn.type = "button";
  optionalToggleBtn.className = "route-toggle";
  optionalToggleBtn.setAttribute("aria-pressed", String(state.showOptional));
  optionalToggleBtn.textContent = "Optional routes";
  routeControls.replaceChildren(optionalToggleBtn);

  optionalToggleBtn.addEventListener("click", () => {
    onToggleOptional(!state.showOptional);
  });

  // Shared two-style legend mounted once for all guides.
  if (routeLegend) {
    routeLegend.innerHTML = `
      <span class="key key-main">Main route</span>
      <span class="key key-optional">Optional</span>
    `;
  }

  function updateOptionalToggle(): void {
    optionalToggleBtn.classList.toggle("active", state.showOptional);
    optionalToggleBtn.setAttribute("aria-pressed", String(state.showOptional));
  }

  function updateProgress(): void {
    const total = data.nodes.length;
    const done = state.completed.size;
    progressText.innerHTML = `<strong>${done}</strong> of ${total} <span>${progressLabel}</span>`;

    if (done > 0) hideHint();

    const next = store.nextStop();
    const expansionName = state.activeRoute ? meta.expansions?.[state.activeRoute] : undefined;
    const nextLabel = expansionName ? `Next in ${expansionName}` : "Next on the route";
    nextBtn.hidden = !next;
    nextBtn.innerHTML = next ? `<small>${nextLabel}</small> <span>${next.title}</span>` : "";
  }

  const mapTabs = document.getElementById("map-tabs");
  const mapNote = document.getElementById("map-note");
  data.maps?.forEach((plate) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "map-tab";
    btn.dataset.map = plate.id;
    btn.textContent = plate.label;
    btn.addEventListener("click", () => onOpenMap(plate.id));
    mapTabs?.appendChild(btn);
  });

  function updateMap(): void {
    const plate = data.maps?.find((p) => p.id === state.mapId);
    if (mapNote) mapNote.textContent = plate?.note ?? "";
    mapTabs?.querySelectorAll<HTMLButtonElement>(".map-tab").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.map === state.mapId));
    });
  }

  function announce(message: string): void {
    window.clearTimeout(bannerTimer);
    banner.textContent = message;
    banner.classList.remove("show");
    // Restart the animation when two stops are cleared in a row.
    void banner.offsetWidth;
    banner.classList.add("show");
    bannerTimer = window.setTimeout(() => {
      banner.classList.remove("show");
      banner.textContent = "";
    }, 2400);
  }

  nextBtn.addEventListener("click", () => {
    const next = store.nextStop();
    if (next) onSelectNode(next.id, true);
  });

  function hideHint(): void {
    hintToast?.classList.add("hidden");
  }

  function renderSearchResults(query: string): void {
    const q = query.trim().toLowerCase();
    if (!q) {
      searchResults.classList.remove("open");
      return;
    }

    const matches = data.nodes.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.subtitle.toLowerCase().includes(q) ||
        n.code.toLowerCase().includes(q) ||
        n.bosses.some((b) => b.toLowerCase().includes(q))
    );

    searchResults.innerHTML = "";
    if (matches.length === 0) {
      searchResults.innerHTML = `<div class="search-item"><span class="search-item-title" style="color:var(--sheet-soft)">No matching locations</span></div>`;
    } else {
      matches.slice(0, 10).forEach((n) => {
        const div = document.createElement("button");
        div.type = "button";
        div.className = "search-item";
        div.innerHTML = `
          <span class="search-item-code">${n.code}</span>
          <span class="search-item-title">${n.title}</span>
        `;
        div.addEventListener("click", () => {
          searchResults.classList.remove("open");
          searchInput.value = "";
          onSelectNode(n.id, true);
        });
        searchResults.appendChild(div);
      });
    }
    searchResults.classList.add("open");
  }

  if (switcherBtn && switcherMenu) {
    switcherBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = switcherMenu.classList.toggle("open");
      switcherBtn.setAttribute("aria-expanded", String(open));
    });
  }

  searchInput.addEventListener("input", () => renderSearchResults(searchInput.value));

  document.addEventListener("click", (e) => {
    const target = e.target as Element | null;
    if (!target?.closest(".search-wrap")) searchResults.classList.remove("open");
    if (switcherMenu && !target?.closest(".game-switcher")) {
      switcherMenu.classList.remove("open");
      switcherBtn?.setAttribute("aria-expanded", "false");
    }
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      searchResults.classList.remove("open");
      switcherMenu?.classList.remove("open");
      switcherBtn?.setAttribute("aria-expanded", "false");
      onEscape();
    }
  });

  return { updateProgress, updateMap, updateOptionalToggle, hideHint, announce };
}
