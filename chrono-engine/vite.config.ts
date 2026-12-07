import { defineConfig } from "vite";
import { resolve } from "path";
import { existsSync, readFileSync } from "fs";

/** Token for the local CHRONO WORLD server, injected server-side by the proxy (never sent to the browser). */
function worldToken(): string {
  if (process.env.CHRONO_TOKEN) return process.env.CHRONO_TOKEN;
  const file = resolve(import.meta.dirname, ".chrono/token");
  return existsSync(file) ? readFileSync(file, "utf8").trim() : "";
}

const worldServer = process.env.CHRONO_URL ?? `http://127.0.0.1:${process.env.CHRONO_PORT ?? 4317}`;

export default defineConfig({
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "src"),
    },
  },
  build: {
    target: "es2022",
    sourcemap: true,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, "index.html"),
        world: resolve(import.meta.dirname, "world-editor.html"),
        film: resolve(import.meta.dirname, "world-film.html"),
      },
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/pixi.js")) return "pixi";
          if (id.includes("node_modules/three")) return "three";
          if (id.includes("node_modules/fflate")) return "fflate";
          return undefined;
        },
      },
    },
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
    open: false,
    proxy: {
      "/api": {
        target: worldServer,
        changeOrigin: true,
        configure(proxy) {
          proxy.on("proxyReq", (req) => {
            req.setHeader("authorization", `Bearer ${worldToken()}`);
            req.removeHeader("origin");
          });
        },
      },
    },
  },
});
