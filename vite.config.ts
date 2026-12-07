import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const environment = loadEnv(mode, "backend", "");
  const apiPort = environment.PORT || "3001";
  const apiHost = environment.HOST === "::1" ? "[::1]" :
    !environment.HOST || environment.HOST === "0.0.0.0" || environment.HOST === "::"
      ? "127.0.0.1" : environment.HOST;
  const apiTarget = `http://${apiHost}:${apiPort}`;
  const dataDirectory = (environment.DATA_DIR || "backend/data").replaceAll("\\", "/").replace(/\/$/, "");
  return {
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    fs: {
      deny: [
        "**/.env", "**/.env.*", "**/*.local", "**/*.{crt,pem}", "**/.git/**",
        "**/delete/**", "**/.npm-cache/**", "**/backend/data/**", "**/backend/server/**", "**/backend/tests/**",
        "**/backend/{setup,start,dev,launch}.mjs", "**/*.sqlite", "**/*.sqlite-*",
        `${dataDirectory}/**`, `**/${dataDirectory}/**`,
      ],
    },
    proxy: {
      "/api": apiTarget,
      "/media": apiTarget,
    },
  },
  build: {
    rollupOptions: {
      input: { website: "index.html", staff: "backend/index.html" },
    },
  },
  };
});
