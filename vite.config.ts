import { resolve } from "node:path";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import tailwindcss from "@tailwindcss/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig, type Plugin } from "vite";

function demoAsyncHooksShim(): Plugin {
  const shimPath = resolve(import.meta.dirname, "src/lib/demo/async-hooks-shim.ts");
  return {
    name: "demo-async-hooks-shim",
    enforce: "pre",
    resolveId(id) {
      if (id === "node:async_hooks" && this.environment?.name === "client") {
        return shimPath;
      }
      return null;
    },
  };
}

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  optimizeDeps: {
    exclude: ["convex-test"],
  },
  plugins: [demoAsyncHooksShim(), tailwindcss(), tanstackStart(), nitro(), viteReact()],
});
