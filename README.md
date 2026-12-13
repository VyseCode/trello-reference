# Boardly — Trello-inspired reference clone

> **Disclaimer:** Boardly is an independent reference implementation built for learning, inspired by Trello. It is **not affiliated with or endorsed by Trello**. All names, people, companies, boards, and data are fictional. No real logos, artwork, or assets are used.

A complete, deep, scalable Trello-style board app: workspaces, boards with lists and cards, drag-and-drop that persists server-side, labels, members, due dates, checklists, comments, activity, search, templates, and settings — on Next.js 16 + MongoDB.

- **Port:** 4002 · **Database:** `trello_ref` · **Brand:** Boardly (fictional)

## Features

**Auth & profile**
- Register / login / logout with bcrypt (cost 12) + `jose` JWT in an httpOnly cookie; `GET /api/auth/me` returns `{user:null}` with 200 when signed out
- Profile settings: edit name, bio, avatar color; change password (current-password verified)

**Workspaces**
- Create workspace, list your workspaces, edit name/description, add members by email with roles (owner/admin/member), delete (owner only)

**Boards**
- Boards home grid grouped by workspace, starred section, create-board modal with background picker (9 solids + 5 gradients), workspace scoping, and template picker
- Board view: editable title, star/favorite, member avatars, board menu (background, members + roles admin/member/viewer, labels, activity log, archive/delete)
- Board members with roles enforced server-side: viewers are read-only (403 on mutation), non-members get 404 (existence hiding)

**Lists & cards**
- Lists: create, rename inline, archive, delete, collapse (per-user local state), horizontal scroll board
- Cards: create inline, edit title/description in the card modal, archive/delete, move-to-list selector
- **Drag-and-drop** (HTML5 events) between lists and within a list, persisted via `POST /api/cards/:id/move` with fractional positions computed server-side (`beforeCardId`/`afterCardId`); optimistic UI reconciles with a refetch
- Labels (board-scoped, color enum, create + toggle on cards), member assignment (board members only), due dates with overdue / due-soon / done states on card faces and in the modal, cover colors, attachments as named links (simulated — no file upload)
- Checklists: add checklist, add/toggle/delete items, progress bar + percentage
- Comments: post, delete own (or as board admin); per-card activity feed; per-board activity log (cursor-paginated)

**Search, templates, polish**
- Global search in the top nav: boards by name + cards by title, `escapeRegex`-safe, min 2 chars, visibility-filtered
- Templates: seeded templates; create a board from a template (lists cloned)
- Toasts, skeletons mirroring layout, empty states, Esc closes the card modal, keyboard-focusable controls, responsive home/board layouts

## Scalability notes

- **Modular monolith:** thin routes → services (business logic + authorization) → Mongoose models. UI never touches the DB; routes never import models directly.
- **Indexes match queries:** `{boardId, listId, position}`, `{boardId, position}` for lists, `{ownerId, createdAt}`, `{"members.userId"}`, text index on card titles, unique sparse `seedKey`.
- **Lean + batched hydration:** `.lean()` + projections + limits everywhere; board detail is 2 queries (lists + one `$in` cards query grouped in memory); user hydration is one `$in` query into a `Map`. No `.populate()` on hot paths.
- **Position-based ordering:** fractional positions (1000-step) with server-side midpoint computation on move — no renumbering storms.
- **Pagination:** clamped limits (`limit` 1–100) server-side; cursor pagination for the board activity log.
- **Stateless auth:** JWT cookie sessions, no server memory; per-clone database (`trello_ref`) so the app tier scales horizontally.
- **Realtime seam:** mutations `publish()` event-shaped payloads via `lib/events.ts` (currently a logged no-op) — a future SSE/WebSocket gateway drops in without touching services or routes.
- **Validation:** Zod `.strict()` on every boundary; PATCH schemas omit identity fields (`ownerId`, `boardId`, …) so sending them is a 400; empty PATCHes 400.
- **Errors:** central envelope `{ok:false, error:{code,message}}` mapping 400/401/403/404/409; ownership hiding returns 404 for invisible resources, 403 only when visible-but-forbidden.
- For production: swap `lib/db.ts` for Atlas, add rate limiting on auth/search, real email/storage adapters behind the same seams, and CDN caching for public reads.

## Setup

Prerequisites: Node 20+ (developed on Node 24), local MongoDB running on `127.0.0.1:27017`.

```bash
npm install
cp .env.example .env.local   # adjust if needed; defaults target port 4002 / trello_ref
npm run seed                 # idempotent — safe to run twice
npm run dev                  # http://127.0.0.1:4002
# or: npm run build && npm start
```

## Environment

| Variable | Required | Example | Purpose |
|---|---|---|---|
| `MONGODB_URI` | Yes | `mongodb://127.0.0.1:27017/trello_ref` | Mongo connection string (own DB per clone) |
| `JWT_SECRET` | Yes (≥32 chars) | `dev-only-secret-change-me-before-deploying-32chars` | Signs session JWTs |
| `PORT` | No | `4002` | Assigned port (also pinned in npm scripts) |

`.env.example` is committed; `.env.local` is git-ignored and must never be committed.

## Demo accounts

All seeded users share password **`Demo1234!`** (bcrypt-hashed in DB). Run `npm run seed` first.

| Email | Role | Try first |
|---|---|---|
| `ava@northwind.example.test` | Workspace owner, board owner/admin | Open *Northwind Product Launch*, drag a card between lists |
| `ben@northwind.example.test` | Member/admin | Open a card, toggle checklist items, post a comment |
| `cleo@northwind.example.test` | Viewer on *Design System Refresh* | Open that board — editing controls are disabled (403 server-side) |

Seeded world: **12 users, 2 workspaces, 4 boards, 16 lists, 29 cards, 3 templates** — product launch, design system, personal life-admin, and marketing boards with checklists, comments, labels, covers, attachments, and due dates spread past/future (overdue, due-soon, upcoming, done).

## Checks

```bash
npm run lint
npm run typecheck
npm test          # node:test unit tests (schemas, pagination, cursor, due states)
npm run build
npm run seed      # then run again — counts must be identical (idempotent)
npm start         # production server on 127.0.0.1:4002
npm run smoke     # BASE_URL=http://127.0.0.1:4002 (43 assertions)
```

## API

All responses use `{ok:true, data, meta?}` / `{ok:false, error:{code,message}}`. Auth = httpOnly JWT cookie required unless noted.

| Method | Path | Auth | Summary |
|---|---|---|---|
| POST | `/api/auth/register` | — | Register (201, sets cookie); dup email 409 |
| POST | `/api/auth/login` | — | Login; wrong password 401 |
| POST | `/api/auth/logout` | cookie | Clear cookie |
| GET | `/api/auth/me` | — | `{user\|null}` 200 always |
| GET | `/api/health` | — | DB ping |
| GET/PATCH | `/api/users/me` | cookie | Profile read via `/me`; patch name/bio/avatarColor |
| POST | `/api/users/me/password` | cookie | Change password |
| GET | `/api/users?ids=&q=` | cookie | Batched user hydration / search |
| GET/POST | `/api/workspaces` | cookie | List mine / create |
| GET/PATCH/DELETE | `/api/workspaces/:id` | member | Workspace CRUD (delete: owner) |
| POST | `/api/workspaces/:id/members` | ws admin | Add member by email |
| GET/POST | `/api/boards` | cookie | List visible boards / create (bg, workspace, template) |
| GET | `/api/boards/:id` | member | Board + lists + cards (2 queries) |
| PATCH/DELETE | `/api/boards/:id` | member/admin | Edit, star, archive / delete |
| GET/POST | `/api/boards/:id/lists` | member/editor | Lists / create list |
| POST | `/api/boards/:id/members` | board admin | Add member by email + role |
| PATCH/DELETE | `/api/boards/:id/members/:userId` | board admin | Change role / remove |
| POST | `/api/boards/:id/labels` | editor | Create board label |
| GET | `/api/boards/:id/activity` | member | Cursor-paginated recent card activity |
| PATCH/DELETE | `/api/lists/:id` | editor | Rename/move/archive / delete list |
| GET/POST | `/api/lists/:id/cards` | member/editor | Cards in list / create card |
| GET/PATCH/DELETE | `/api/cards/:id` | member/editor | Card CRUD (locked-field PATCH → 400) |
| POST | `/api/cards/:id/move` | editor | Move/reorder: `{listId, beforeCardId\|afterCardId\|position}` |
| POST | `/api/cards/:id/comments` | editor | Add comment |
| DELETE | `/api/cards/:id/comments/:commentId` | author/admin | Delete comment |
| POST | `/api/cards/:id/checklists` | editor | Add checklist |
| POST | `/api/cards/:id/checklists/:cid/items` | editor | Add item |
| PATCH/DELETE | `/api/cards/:id/checklists/:cid/items/:iid` | editor | Toggle/edit / delete item |
| POST | `/api/cards/:id/attachments` | editor | Add named-link attachment (simulated) |
| DELETE | `/api/cards/:id/attachments/:aid` | editor | Remove attachment |
| GET | `/api/search?q=` | cookie | Boards + cards by title (escapeRegex, min 2) |
| GET | `/api/templates` | cookie | List templates |

Error codes: `400` validation · `401` unauthenticated · `403` visible-but-forbidden · `404` not found or hidden · `409` duplicate/conflict.

## Simulation boundary

- **Real:** auth (bcrypt + JWT), all CRUD, permissions/roles, drag-and-drop persistence, checklists, comments, activity, search, seeding.
- **Simulated:** attachments are **named links only** (name + URL stored; no file upload/storage service). The UI labels this in the card modal. A real storage adapter (S3/Blob) would sit behind the attachments endpoints.
- **Realtime seam:** `lib/events.ts#publish()` is a logged no-op today; the client refetches after mutations. Swapping in SSE/WebSocket later requires no service/route changes.

## Known limitations

- No realtime collaboration: other users' changes appear on refetch/navigation, not live.
- List collapse is per-browser local state (not synced to the account).
- Attachments are links, not uploaded files (see simulation boundary).
- Board activity log lists recently-updated cards (cursor-paginated), not a full audit trail of every field change.
- No email verification, password reset, or OAuth; no rate limiting beyond validation (add in production).
- Card covers are solid colors (no image covers); board backgrounds are preset colors/gradients (no photo backgrounds).
- Drag-and-drop is HTML5 pointer-based; touch devices use the move-to-list selector in the card modal instead.
