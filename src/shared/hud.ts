import type { FilterMode, MapStore } from "./types";

export interface HudOptions {
  store: MapStore;
  onFilterChange: () => void;
  onOpenMap: (id: string) => void;
  onSelectNode: (id: string, shouldPan: boolean) => void;
  onOrderToggle: (visible: boolean) => void;
  onOverlayChange: () => void;
  onEscape: () => void;
}

export interface HudController {
  updateProgress: () => void;
  /** Marks the open sheet of the atlas. */
  updateMap: () => void;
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
  onFilterChange,
  onOpenMap,
  onSelectNode,
  onOrderToggle,
  onOverlayChange,
  onEscape
}: HudOptions): HudController {
  const { data, meta, state } = store;

  const progressText = getRequiredEl<HTMLElement>("progress-text");
  const hintToast = document.getElementById("hint-toast");
  const searchInput = getRequiredEl<HTMLInputElement>("search-input");
  const searchResults = getRequiredEl<HTMLElement>("search-results");
  const orderToggleBtn = getRequiredEl<HTMLButtonElement>("order-toggle-btn");

  const switcherBtn = document.getElementById("switcher-btn");
  const switcherMenu = document.getElementById("switcher-menu");

  const overlayToggleBtn = getRequiredEl<HTMLButtonElement>("overlay-toggle-btn");
  const overlayPopover = getRequiredEl<HTMLElement>("overlay-popover");
  const overlayFileInput = getRequiredEl<HTMLInputElement>("overlay-file");
  const overlayOpacityInput = getRequiredEl<HTMLInputElement>("overlay-opacity");
  const overlayScaleInput = getRequiredEl<HTMLInputElement>("overlay-scale");
  const overlayClearBtn = getRequiredEl<HTMLButtonElement>("overlay-clear");

  const nextBtn = getRequiredEl<HTMLButtonElement>("next-btn");
  const banner = getRequiredEl<HTMLElement>("cleared-banner");
  let bannerTimer = 0;

  const progressLabel = meta.progressLabel || "Cleared";

  function updateProgress(): void {
    const total = data.nodes.length;
    const done = state.completed.size;
    progressText.innerHTML = `<strong>${done}</strong> of ${total} <span>${progressLabel}</span>`;

    if (done > 0) hideHint();

    const next = store.nextStop();
    nextBtn.hidden = !next;
    nextBtn.innerHTML = next ? `<small>Next on the route</small> <span>${next.title}</span>` : "";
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
      searchResults.innerHTML = `<div class="search-item"><span class="search-item-title" style="color:var(--text-ash)">No matching locations</span></div>`;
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

  document.querySelectorAll<HTMLButtonElement>(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const mode = btn.dataset.filter as FilterMode | undefined;
      state.filter = mode ?? "all";
      onFilterChange();
    });
  });

  orderToggleBtn.addEventListener("click", () => {
    state.showOrder = !state.showOrder;
    orderToggleBtn.classList.toggle("active", state.showOrder);
    document.body.classList.toggle("show-order", state.showOrder);
    onOrderToggle(state.showOrder);
  });

  searchInput.addEventListener("input", () => renderSearchResults(searchInput.value));

  overlayToggleBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    overlayPopover.classList.toggle("open");
  });

  overlayFileInput.addEventListener("change", () => {
    const file = overlayFileInput.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        state.overlay.url = reader.result;
        onOverlayChange();
      }
    };
    reader.readAsDataURL(file);
  });

  overlayOpacityInput.addEventListener("input", () => {
    state.overlay.opacity = parseFloat(overlayOpacityInput.value);
    onOverlayChange();
  });

  overlayScaleInput.addEventListener("input", () => {
    state.overlay.scale = parseFloat(overlayScaleInput.value);
    onOverlayChange();
  });

  overlayClearBtn.addEventListener("click", () => {
    state.overlay.url = "";
    overlayFileInput.value = "";
    onOverlayChange();
  });

  document.addEventListener("click", (e) => {
    const target = e.target as Element | null;
    if (!target?.closest(".search-wrap")) searchResults.classList.remove("open");
    if (!target?.closest("#overlay-popover") && !target?.closest("#overlay-toggle-btn")) {
      overlayPopover.classList.remove("open");
    }
    if (switcherMenu && !target?.closest(".game-switcher")) {
      switcherMenu.classList.remove("open");
    }
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      overlayPopover.classList.remove("open");
      switcherMenu?.classList.remove("open");
      onEscape();
    }
  });

  return { updateProgress, updateMap, hideHint, announce };
}
