import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, "..", "");
  const apiPort = env.CRM_PORT || 5100;
  return {
    envDir: ".", // VITE_* settings live in client/.env
    plugins: [react(), tailwindcss()],
    server: {
      port: Number(env.CRM_CLIENT_PORT || 5200),
      strictPort: true,
      proxy: {
        "/api": `http://localhost:${apiPort}`,
        "/sdk": `http://localhost:${apiPort}`,
        "/e": `http://localhost:${apiPort}`,
        "/socket.io": { target: `http://localhost:${apiPort}`, ws: true },
      },
    },
  };
});
