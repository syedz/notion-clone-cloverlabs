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
    showToast("Change couldn't be saved. Check your connection.");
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

async function splitBlock(
  blockId: string,
  content: string,
  newPosition: number,
  newBlockType?: BlockType): Promise<Block[]> 
{
  try {
    const res = await fetch(`${BASE}/blocks/split`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ blockId, content, newPosition, newBlockType }),
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json() as Promise<Block[]>;
  } catch (err) {
    console.error("Failed to split block:", err);
    showToast("Change couldn't be saved. Check your connection.");
    return blocks;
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
  const focused = (document.activeElement as HTMLElement)?.dataset?.id;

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

    // Restore focus after re-render
    if (block.id === focused) {
      requestAnimationFrame(() => {
        el.focus();
        // Move cursor to end
        const range = document.createRange();
        range.selectNodeContents(el);
        range.collapse(false);
        const sel = window.getSelection();

        if (sel) {
          sel.removeAllRanges();
          sel.addRange(range);
        }
      });
    }

    el.addEventListener("blur", async () => {
      if (skipBlurForBlockId === block.id) return;
      if (el.textContent !== block.content) {
        blocks = await updateBlock(block.id, { content: el.textContent });
      }
    });

    el.addEventListener("keydown", async (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        skipBlurForBlockId = block.id;

        const next = blocks[i + 1];
        const newPosition = next
          ? (block.position + next.position) / 2
          : block.position + 1;
        const newBlockType: BlockType | undefined = block.type === "bullet" ? "bullet" : undefined;

        blocks = await splitBlock(block.id, el.textContent ?? "", newPosition, newBlockType);

        render();
        requestAnimationFrame(() => {
          skipBlurForBlockId = null;
          const allEls = document.querySelectorAll("[data-id]");
          allEls[i + 1]?.focus();
        });
      }

      if (e.key === "Backspace" && el.textContent === "") {
        e.preventDefault();

        skipBlurForBlockId = block.id;
        blocks = await deleteBlock(block.id);

        render();
        requestAnimationFrame(() => {
          skipBlurForBlockId = null;
          const allEls = document.querySelectorAll("[data-id]");
          allEls[Math.max(0, i - 1)]?.focus();
        });
      }
    });

    // Up button
    const upBtn = document.createElement("button");
    upBtn.className = "block-button";
    upBtn.textContent = "↑";
    upBtn.disabled = i === 0;
    upBtn.addEventListener("click", async () => {
      const prev = blocks[i - 1];
      const prevPrev = blocks[i - 2];

      // New position = halfway between the block before prev and prev
      const newPosition = prevPrev
        ? (prevPrev.position + prev.position) / 2
        : prev.position / 2;

      blocks = await updateBlock(block.id, { position: newPosition });
      render();
    });

    // Down button
    const downBtn = document.createElement("button");
    downBtn.className = "block-button";
    downBtn.textContent = "↓";
    downBtn.disabled = i === blocks.length - 1;
    downBtn.addEventListener("click", async () => {
      const next = blocks[i + 1];
      const nextNext = blocks[i + 2];

      // New position = halfway between next and the block after next
      const newPosition = nextNext
        ? (next.position + nextNext.position) / 2
        : next.position + 1;

      blocks = await updateBlock(block.id, { position: newPosition });
      render();
    });

    row.appendChild(select);
    if (bulletMarker) row.appendChild(bulletMarker);
    if (contentWrapper) row.appendChild(contentWrapper);
    else row.appendChild(el);
    row.appendChild(upBtn);
    row.appendChild(downBtn);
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

function showToast(message: string) {
  const toast = document.createElement("div");
  toast.className = "toast error";
  toast.textContent = message;

  document.body.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    setTimeout(() => toast.remove(), 500);
  }, 3000);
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