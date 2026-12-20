import { spawn } from "node:child_process";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// A live stdin pipe keeps WSL running until the dev server closes or exits.
function localWslBackend(distro, target) {
  return {
    name: "local-wsl-backend",
    apply: "serve",
    async configureServer(server) {
      const session = spawn("wsl.exe", ["-d", distro, "--exec", "/bin/cat"], {
        windowsHide: true,
        stdio: ["pipe", "ignore", "inherit"]
      });
      const warn = message => server.config.logger.warn("[local API] " + message);
      let closing = false;
      server.httpServer?.once("close", () => {
        closing = true;
        session.stdin.end();
      });
      session.on("error", error => warn(error.message));
      session.stdin.on("error", error => { if (!closing) warn(error.message); });
      session.on("exit", () => { if (!closing) warn("WSL session ended. Check " + distro); });

      // Docker may need a few seconds to restore Django and its dependencies.
      const deadline = Date.now() + 20000;
      while (!closing && session.exitCode === null && Date.now() < deadline) {
        try {
          const response = await fetch(new URL("/api/health/", target), {
            signal: AbortSignal.timeout(1500)
          });
          if (response.ok && (await response.json()).status === "ok") return;
        } catch {
          // The API port is not yet listening.
        }
        await new Promise(resolve => setTimeout(resolve, 750));
      }
      if (!closing) warn("API unavailable at " + target + ". Check Docker Compose in " + distro);
    }
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ["VITE_", "LOCAL_WSL_"]);
  const target = env.VITE_PROXY_TARGET || "http://127.0.0.1:8000";
  const useWsl = process.platform === "win32" && env.LOCAL_WSL_DISTRO &&
    !env.VITE_API_BASE_URL && target === "http://127.0.0.1:8000";
  return {
    plugins: [react(), tailwindcss(), useWsl && localWslBackend(env.LOCAL_WSL_DISTRO, target)],
    server: {
      host: "127.0.0.1",
      port: 5500,
      proxy: {
        "/api": { target, changeOrigin: true },
        "/media": { target, changeOrigin: true }
      }
    }
  };
});
