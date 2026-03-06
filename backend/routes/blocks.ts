import db from "../db";
import { broadcast } from "../broadcaster";
import { randomUUID } from "crypto";
import type { Block } from "../../shared/types";

const PAGE_ID = "page_1";

function getBlocks() {
  return db.query(
    "SELECT * FROM blocks WHERE page_id = ? ORDER BY position ASC"
  ).all(PAGE_ID);
}

export async function handleGetBlocks(): Promise<Response> {
  return Response.json(getBlocks());
}

export async function handleCreateBlock(req: Request): Promise<Response> {
  const { type, content, position, parent_id } = await req.json() as Partial<Block>;
  const id = randomUUID();

  db.run(
    `INSERT INTO blocks (id, page_id, parent_id, type, content, position)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [id, PAGE_ID, parent_id ?? null, type ?? "paragraph", content ?? "", position ?? 0]
  );

  const blocks = getBlocks();
  broadcast({ event: "blocks:updated", blocks });
  return Response.json(blocks, { status: 201 });
}

export async function handleUpdateBlock(req: Request, id: string): Promise<Response> {
  const updates = await req.json() as Partial<Block>;
  const fields = Object.keys(updates);
  const values = Object.values(updates);

  const setClause = fields.map(f => `${f} = ?`).join(", ");
  db.run(
    `UPDATE blocks SET ${setClause}, updated_at = unixepoch() WHERE id = ?`,
    [...values, id]
  );

  const blocks = getBlocks();
  broadcast({ event: "blocks:updated", blocks });
  return Response.json(blocks);
}

export async function handleSplitBlock(req: Request): Promise<Response> {
  const { blockId, content, newPosition, newBlockType } = await req.json() as {
    blockId: string;
    content: string;
    newPosition: number;
    newBlockType?: string;
  };

  db.run("UPDATE blocks SET content = ?, updated_at = unixepoch() WHERE id = ?", [content ?? "", blockId]);

  const newId = randomUUID();
  const type = newBlockType ?? "paragraph";
  db.run(
    `INSERT INTO blocks (id, page_id, parent_id, type, content, position)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [newId, PAGE_ID, null, type, "", newPosition]
  );

  const blocks = getBlocks();
  broadcast({ event: "blocks:updated", blocks });
  return Response.json(blocks, { status: 201 });
}

export async function handleDeleteBlock(_req: Request, id: string): Promise<Response> {
  db.run("DELETE FROM blocks WHERE id = ?", [id]);

  const blocks = getBlocks();
  broadcast({ event: "blocks:updated", blocks });
  return Response.json(blocks);
}