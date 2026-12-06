interface HubProgressEntry {
  storageKey: string;
  total: number;
  labelId: string;
  barId: string;
}

const HUB_GUIDES: HubProgressEntry[] = [
  {
    storageKey: "soulsborne_guides_bloodborne_v1",
    total: 25,
    labelId: "bb-progress-label",
    barId: "bb-progress-bar"
  },
  {
    storageKey: "soulsborne_guides_elden_ring_v1",
    total: 62,
    labelId: "er-progress-label",
    barId: "er-progress-bar"
  }
];

function hydrateProgress({ storageKey, total, labelId, barId }: HubProgressEntry): void {
  try {
    const raw = localStorage.getItem(storageKey) || "[]";
    const saved: unknown = JSON.parse(raw);
    const count = Array.isArray(saved) ? Math.min(saved.length, total) : 0;
    const pct = total > 0 ? Math.round((count / total) * 100) : 0;

    const labelEl = document.getElementById(labelId);
    const barEl = document.getElementById(barId);
    if (labelEl) labelEl.textContent = `${count} / ${total} (${pct}%)`;
    if (barEl) barEl.style.width = `${pct}%`;
  } catch {
    // Ignore storage errors
  }
}

HUB_GUIDES.forEach(hydrateProgress);
