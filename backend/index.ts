import { addClient, removeClient } from "./broadcaster";
import { file } from "bun";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const MIME: Record<string, string> = {
  ".html": "text/html",
  ".js":   "application/javascript",
  ".css":  "text/css",
};

export const server = Bun.serve({
  port: 3000,
  async fetch(req) {
    const url = new URL(req.url);
    const path = url.pathname;

    // WebSocket upgrade
    if (path === "/api/stream") {
      const upgraded = server.upgrade(req);
      if (!upgraded) return new Response("WS upgrade failed", { status: 500 });
      return;
    }

    // Preflight
    if (req.method === "OPTIONS")
      return new Response(null, { status: 204, headers: CORS });

    // API routes
    if (path === "/api/blocks" && req.method === "GET")
      // TODO: Implement
      return

    if (path === "/api/blocks" && req.method === "POST")
      // TODO: Implement
      return

    const blockMatch = path.match(/^\/api\/blocks\/([^/]+)$/);
    if (blockMatch && req.method === "PATCH")
      // TODO: Implement
      return
    if (blockMatch && req.method === "DELETE")
      // TODO: Implement
      return

    // Serve static files from /public
    const staticPath = path === "/" ? "/index.html" : path;
    const ext = staticPath.match(/\.[^.]+$/)?.[0] ?? "";
    const f = file(`public${staticPath}`);
    if (await f.exists()) {
      return new Response(f, {
        headers: { "Content-Type": MIME[ext] ?? "text/plain" }
      });
    }

    return new Response("Not found", { status: 404 });
  },
  websocket: {
    open(ws) {
      addClient(ws);
    },
    close(ws) {
      removeClient(ws);
    },
    message(_ws, _data) {
      // clients only receive, never send
    }
  }
});

console.log("Running on http://localhost:3000");