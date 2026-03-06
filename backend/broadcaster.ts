// backend/broadcaster.ts
import type { ServerWebSocket } from "bun";

const clients = new Set<ServerWebSocket>();

export function addClient(ws: ServerWebSocket) {
  clients.add(ws);
}

export function removeClient(ws: ServerWebSocket) {
  clients.delete(ws);
}

export function broadcast(data: unknown) {
  const payload = JSON.stringify(data);
  clients.forEach(ws => ws.send(payload));
}