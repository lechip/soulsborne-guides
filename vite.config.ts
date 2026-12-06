import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const rootDir = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  base: "./",
  build: {
    outDir: "dist",
    rollupOptions: {
      input: {
        hub: resolve(rootDir, "index.html"),
        bloodborne: resolve(rootDir, "bloodborne/index.html"),
        eldenRing: resolve(rootDir, "elden-ring/index.html")
      }
    }
  }
});
