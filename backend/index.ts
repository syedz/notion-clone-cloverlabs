import { 
  handleGetBlocks,
  handleCreateBlock,
  handleUpdateBlock,
  handleDeleteBlock,
  handleSplitBlock 
} from "./routes/blocks";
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
      return addCors(await handleGetBlocks());

    if (path === "/api/blocks" && req.method === "POST")
      return addCors(await handleCreateBlock(req));

    if (path.startsWith("/api/blocks/split") && req.method === "POST")
      return addCors(await handleSplitBlock(req));

    const blockMatch = path.match(/^\/api\/blocks\/([^/]+)$/);
    if (blockMatch && req.method === "PATCH")
      return addCors(await handleUpdateBlock(req, blockMatch[1] ?? ""));
    if (blockMatch && req.method === "DELETE")
      return addCors(await handleDeleteBlock(req, blockMatch[1] ?? ""));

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

function addCors(res: Response): Response {
  Object.entries(CORS).forEach(([k, v]) => res.headers.set(k, v));
  return res;
}

console.log("Running on http://localhost:3000");