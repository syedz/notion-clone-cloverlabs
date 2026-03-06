# Notion Clone

A collaborative block-based editor built with **Bun**, using WebSockets for real-time sync and SQLite for persistence.

- **Runtime:** Bun for everything (no extra frameworks or libraries)
- **Stack:** TypeScript, WebSockets, SQLite, vanilla HTML/CSS/JS

---

## Server-side (`/server` folder)

### Communication

- **WebSockets** over SSE — bidirectional communication for better scaling

### Database

- **SQLite** with a single page for this project
- `db.ts` — DB setup and mock data

### API routes (`routes.ts`)

| Action   | Description |
|----------|-------------|
| Create   | Creating blocks |
| Update   | Updating blocks (position = average of neighbors, e.g. between 1 and 2 → `1.5`) |
| Split    | Updating blocks + creating a new block in the same request |
| Delete   | Deleting blocks |
| Read     | Reading blocks |

- **Error handling** — surface errors to the frontend for toast notifications

### Entry point (`index.ts`)

- Launch Bun server
- Initialize and close socket
- Add/remove clients via **broadcaster** (`broadcaster.ts`)
- Serve HTML/CSS/JS to the client
- CORS headers (FE and BE on different ports)

---

## Database schema

### `pages`

| Column      | Type   |
|------------|--------|
| id         | —      |
| title      | —      |
| created_at | —      |
| updated_at | —      |

### `blocks`

| Column      | Type        |
|------------|-------------|
| id         | —           |
| page_id    | —           |
| parent_id  | —           |
| type       | BlockTypes  |
| content    | —           |
| position   | float       |
| created_at | —           |
| updated_at | —           |

---

## Client-side (`/client` folder)

- **Build:** TypeScript → JS via Bun
- **Errors:** Show popup on failed requests
- **Data:** Block list received over WebSocket

### Block UI

- Each block is a **contentEditable** element
- One **stationary contentEditable** at the bottom for adding new blocks
- Tag per block type from `shared/types.ts`
- **Reordering:** up/down arrows on the right of each block
- **Block type:** dropdown next to each block (and the stationary block)

### Keyboard & behavior

| Input              | Behavior |
|--------------------|----------|
| **Enter** (new)    | In stationary block → create new block |
| **Enter** (edit)   | In existing block → update block, create new block below |
| **Enter** (list)   | Create/update block; next block is list type |
| **Backspace** (empty) | Delete the block |

---

## Root

- **Start:** `bun run dev` — runs backend and builds/watches frontend into `/public/` via `concurrently`
- **Scripts:** `dev:be` (backend), `build:fe` (frontend watch)
- **Output in `public/`:** `index.html`, `app.js`, `styles.css`
- **Frontend:** `app.ts` — all FE logic
- **Shared types (`shared/types.ts`):**
  - `Block` interface
  - `BlockType`: `paragraph` → `<p>`, `h1` → `<h1>`, `h2` → `<h2>`, `h3` → `<h3>`, `callout` → `<p>`, `bullet` → `<p>`
