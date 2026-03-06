export type BlockType = "paragraph" | "h1" | "h2" | "h3" | "callout" | "bullet";
export const BLOCK_TAG_MAP: Record<BlockType, string> = { paragraph: "p", h1: "h1", h2: "h2", h3: "h3", callout: "p", bullet: "p" };

export interface Block {
  id: string;
  page_id: string;
  parent_id: string | null;
  type: BlockType;
  content: string;
  position: number;
  created_at: number;
  updated_at: number;
}
