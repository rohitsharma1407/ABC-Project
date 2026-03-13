import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const proxyTarget = String(env.VITE_DEV_API_PROXY_TARGET || "http://localhost:5000").trim();
  const apiBaseUrl = String(env.VITE_API_BASE_URL || "").trim();

  return {
    plugins: [react()],
    server: {
      port: 5174,
      proxy: apiBaseUrl
        ? undefined
        : {
            "/api": {
              target: proxyTarget,
              changeOrigin: true,
            },
          },
    },
  };
});
