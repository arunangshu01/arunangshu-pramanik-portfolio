import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { loadEnv, transformWithEsbuild } from "vite";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

const require = createRequire(import.meta.url);
const setupProxy = require("./src/setupProxy.js");
const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, root, ["VITE_", "API_PROXY_TARGET"]);
  return {
    plugins: [
      {
        name: "portfolio-jsx",
        enforce: "pre",
        transform(code, id) {
          if (/\/src\/.*\.js$/.test(id)) {
            return transformWithEsbuild(code, id, { loader: "jsx", jsx: "automatic" });
          }
        },
        transformIndexHtml: {
          order: "pre",
          handler: (html) => html.replaceAll("%VITE_API_BASE%", env.VITE_API_BASE ?? "/arunangshu_pramanik/portfolio/v1"),
        },
      },
      react(),
      {
        name: "portfolio-api-proxy",
        apply: (_, config) => config.mode !== "test",
        configureServer: (server) => { setupProxy(server.middlewares, env.API_PROXY_TARGET); },
        configurePreviewServer: (server) => { setupProxy(server.middlewares, env.API_PROXY_TARGET); },
      },
    ],
    optimizeDeps: { esbuildOptions: { loader: { ".js": "jsx" } } },
    server: { port: 3000, strictPort: true },
    preview: { port: 4173, strictPort: true },
    build: { outDir: "build", assetsDir: "static", target: "es2020" },
    test: {
      environment: "jsdom",
      execArgv: process.allowedNodeEnvironmentFlags.has("--no-experimental-webstorage") ? ["--no-experimental-webstorage"] : [],
      globals: true,
      sequence: { hooks: "list" },
      setupFiles: ["./src/setupTests.js"],
      include: ["src/**/*.test.js"],
      environmentOptions: { jsdom: { url: "http://localhost:3000/" } },
    },
  };
});
