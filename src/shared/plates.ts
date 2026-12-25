import type { CameraState, MapPlate, MapStore } from "./types";

/** Sharp tiles are only worth loading once the overview image starts to blur. */
const TILE_SCALE = 0.13;

export interface PlateLayer {
  show: (id: string) => void;
  move: (camera: CameraState, width: number, height: number) => void;
}

/** The map images, kept as plain HTML under the SVG so the browser can move them cheaply. */
export function createPlateLayer(store: MapStore): PlateLayer {
  const host = document.getElementById("map-plates");
  const plates = store.data.maps ?? [];
  const sheets = new Map<string, HTMLDivElement>();
  const loaded = new Set<string>();

  function addImage(sheet: HTMLElement, src: string, x: number, y: number, size: number, plate: MapPlate, native: number): void {
    const img = document.createElement("img");
    img.alt = "";
    img.draggable = false;
    img.decoding = "async";
    img.onload = () => {
      // Edge tiles are cut short; one image pixel is always `native` map pixels.
      img.style.width = `${Math.min(size, img.naturalWidth * native)}px`;
      img.style.height = `${Math.min(size, img.naturalHeight * native)}px`;
      img.classList.add("is-ready");
    };
    img.style.left = `${x}px`;
    img.style.top = `${y}px`;
    img.src = `../maps/${plate.image.folder}/${src}.webp`;
    sheet.appendChild(img);
  }

  plates.forEach((plate) => {
    const sheet = document.createElement("div");
    sheet.className = "map-plate";
    host?.appendChild(sheet);
    sheets.set(plate.id, sheet);
  });

  function show(id: string): void {
    const plate = plates.find((p) => p.id === id);
    const sheet = sheets.get(id);
    sheets.forEach((el, key) => el.classList.toggle("is-open", key === id));
    if (!plate || !sheet || loaded.has(id)) return;
    loaded.add(id);
    addImage(sheet, "base", 0, 0, plate.image.size, plate, 8);
  }

  function move(camera: CameraState, width: number, height: number): void {
    const plate = plates.find((p) => p.id === store.state.mapId);
    const sheet = plate && sheets.get(plate.id);
    if (!plate || !sheet) return;
    const { tx, ty, scale } = camera;
    sheet.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
    if (scale < TILE_SCALE) return;
    const { tile, tiles } = plate.image;
    for (const name of tiles) {
      const key = `${plate.id}/${name}`;
      if (loaded.has(key)) continue;
      const [column, row] = name.split("-").map(Number);
      const left = column * tile * scale + tx;
      const top = row * tile * scale + ty;
      const span = tile * scale;
      if (left > width || top > height || left + span < 0 || top + span < 0) continue;
      loaded.add(key);
      addImage(sheet, name, column * tile, row * tile, tile, plate, 2);
    }
  }

  return { show, move };
}
