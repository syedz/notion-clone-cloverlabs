/// <reference lib="dom" />
import type { Block, BlockType } from "../shared/types";
import { BLOCK_TAG_MAP } from "../shared/types";

const BASE = "/api";
let blocks: Block[] = [];
let skipBlurForBlockId: string | null = null;

// ── API ──────────────────────────────────────────────
async function getBlocks() {
  try {
    const res = await fetch(`${BASE}/blocks`);
    return res.json() as Promise<Block[]>;
  } catch (error) {
    console.error(error);
    return [];
  }
}

async function createBlock(data: Partial<Block>) {
  try {
    const res = await fetch(`${BASE}/blocks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return res.json() as Promise<Block[]>;
  } catch (error) {
    console.error(error);
    return [];
  }
}
async function updateBlock(id: string, data: Partial<Block>): Promise<Block[]> {
  try {
    const res = await fetch(`${BASE}/blocks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json() as Promise<Block[]>;
  } catch (err) {
    console.error("Failed to update block:", err);
    return blocks; // return current state, don't wipe UI
  }
}

async function deleteBlock(id: string) {
  try {
    const res = await fetch(`${BASE}/blocks/${id}`, { method: "DELETE" });
    return res.json() as Promise<Block[]>;
  } catch (error) {
    console.error(error);
    return [];
  }
}

// ── WebSocket ─────────────────────────────────────────
const WS_URL = `ws://${location.host}/api/stream`;

let ws: WebSocket;
let reconnectTimeout: ReturnType<typeof setTimeout>;

function connectWS() {
  const socket = new WebSocket(WS_URL);
  ws = socket;

  socket.onmessage = (e) => {
    const { event, blocks: updated } = JSON.parse(e.data);
    if (event === "blocks:updated") {
      blocks = updated;
      render();
    }
  };

  socket.onclose = () => {
    if (ws !== socket) return;
    scheduleReconnect();
  };

  socket.onerror = () => {
    if (ws === socket) socket.close();
  };
}

function scheduleReconnect() {
  clearTimeout(reconnectTimeout);
  reconnectTimeout = setTimeout(connectWS, 1000);
}

// ── Render ────────────────────────────────────────────
function render() {
  const container = document.getElementById("blocks");
  // const focused = (document.activeElement as HTMLElement)?.dataset?.id;

  if (!container) return;
  container.innerHTML = "";

  blocks.forEach((block, i) => {
    const row = document.createElement("div");
    row.className = "block-row";

    // Type selector
    const select = document.createElement("select");
    (["paragraph", "h1", "h2", "h3", "callout", "bullet"] as const).forEach(type => {
      const opt = document.createElement("option");
      opt.value = type;
      opt.textContent = type === "paragraph" ? "P" : type === "callout" ? "Callout" : type === "bullet" ? "List" : type.toUpperCase();
      opt.selected = block.type === type;
      select.appendChild(opt);
    });

    select.addEventListener("change", async () => {
      blocks = await updateBlock(block.id, { type: select.value as BlockType });
      render();
    });

    // Editable content
    const tag = BLOCK_TAG_MAP[block.type] ?? "p";
    const el = document.createElement(tag);
    el.contentEditable = "true";
    el.textContent = block.content;
    el.dataset.id = block.id;
    el.className = "block-content";

    if (block.type === "callout") el.classList.add("block-content--callout");

    const contentWrapper = block.type === "callout"
      ? createCalloutBox(el)
      : null;

    const bulletMarker = block.type === "bullet"
      ? createBulletMarker()
      : null;

    el.addEventListener("blur", async () => {
      if (skipBlurForBlockId === block.id) return;
      if (el.textContent !== block.content) {
        blocks = await updateBlock(block.id, { content: el.textContent });
      }
    });

    row.appendChild(select);
    if (bulletMarker) row.appendChild(bulletMarker);
    if (contentWrapper) row.appendChild(contentWrapper);
    else row.appendChild(el);
    container.appendChild(row);
  });
}

function createCalloutBox(el: HTMLElement) {
  const w = document.createElement("div");
  w.className = "callout-box";
  w.appendChild(el);
  return w;
}

function createBulletMarker() {
  const b = document.createElement("span");
  b.className = "block-bullet";
  b.textContent = "•";
  return b;
}

// ── Init ──────────────────────────────────────────────
document.getElementById("add-block").addEventListener("click", async () => {
  const position = blocks.length > 0
    ? blocks[blocks.length - 1].position + 1
    : 1;
  blocks = await createBlock({ position });
  render();
});

connectWS();
getBlocks().then(data => {
  blocks = data;
  render();
});