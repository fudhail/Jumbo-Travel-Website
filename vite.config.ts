import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from "vite";

function staffRoute(): Plugin {
  const configure = (server: Pick<ViteDevServer, "middlewares">) => {
    server.middlewares.use((request, response, next) => {
      const url = request.url ?? "/";
      const index = url.indexOf("?");
      const path = index === -1 ? url : url.slice(0, index);
      const search = index === -1 ? "" : url.slice(index);
      if (["/backend", "/backend/", "/backend/index.html", "/staff/", "/staff/index.html"].includes(path)) {
        response.writeHead(308, { Location: `/staff${search}`, "X-Robots-Tag": "noindex" });
        response.end();
        return;
      }
      if (path === "/staff") {
        response.setHeader("X-Robots-Tag", "noindex");
        request.url = `/backend/index.html${search}`;
      }
      next();
    });
  };
  return { name: "staff-entry-route", configureServer: configure, configurePreviewServer: configure };
}

export default defineConfig(({ mode }) => {
  const environment = loadEnv(mode, "backend", "");
  const apiPort = environment.PORT || "3001";
  const apiHost = environment.HOST === "::1" ? "[::1]" :
    !environment.HOST || environment.HOST === "0.0.0.0" || environment.HOST === "::"
      ? "127.0.0.1" : environment.HOST;
  const apiTarget = `http://${apiHost}:${apiPort}`;
  const dataDirectory = (environment.DATA_DIR || "backend/data").replaceAll("\\", "/").replace(/\/$/, "");
  return {
  plugins: [staffRoute()],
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
