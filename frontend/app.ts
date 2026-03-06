/// <reference lib="dom" />
import type { Block, BlockType } from "../shared/types";
import { BLOCK_TAG_MAP } from "../shared/types";

const BASE = "/api";
let blocks: Block[] = [];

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