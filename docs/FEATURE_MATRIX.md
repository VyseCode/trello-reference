# Boardly — Feature Matrix

Fictional brand **Boardly** (inspired by Trello, not affiliated). Port 4002, DB `trello_ref`.

| # | Feature | Actor | Workflow | Data/API | UI surface | Edge cases | Tier |
|---|---------|-------|----------|----------|------------|------------|------|
| 1 | Register | Guest | Form → 201 + cookie | POST /api/auth/register | Auth screen | dup email 409, weak pw 400 | 0 |
| 2 | Login | Guest | Form → cookie | POST /api/auth/login | Auth screen | wrong pw 401 | 0 |
| 3 | Logout | User | Click avatar menu | POST /api/auth/logout | Top nav | reuse cookie 401 | 0 |
| 4 | Me / session boot | Any | GET /me → {user\|null} 200 | GET /api/auth/me | App shell | unauth 200 null | 0 |
| 5 | Boards home grid | User | See own+member boards grouped | GET /api/boards | `/` grid | empty state CTA | 0 |
| 6 | Create board | User | Title+bg+workspace → board | POST /api/boards | Create modal | validation 400 | 0 |
| 7 | Board view | Member | Lists horizontal scroll | GET /api/boards/:id | `/b/:id` | non-member 404 | 0 |
| 8 | Create list | Member+ | Add list composer | POST /api/boards/:id/lists | Board view | viewer 403 | 0 |
| 9 | Rename list | Member+ | Inline edit | PATCH /api/lists/:id | List header | empty 400 | 0 |
| 10 | Delete/archive list | Admin+ | List menu → archive | PATCH archived / DELETE | List menu | cards hidden | 1 |
| 11 | Reorder lists | Member+ | Drag list header | PATCH position | Board view | persisted | 1 |
| 12 | Collapse list | User | Chevron toggle (local) | — local state | List header | per-user local | 2 |
| 13 | Create card | Member+ | Add card composer | POST /api/lists/:id/cards | List footer | viewer 403 | 0 |
| 14 | Edit card title/desc | Member+ | Card modal | PATCH /api/cards/:id | Card modal | locked fields 400 | 0 |
| 15 | Delete/archive card | Member+ | Modal archive | PATCH archived / DELETE | Card modal | — | 1 |
| 16 | Drag card between lists | Member+ | HTML5 DnD → PATCH move | POST /api/cards/:id/move | Board view | persisted order | 0 |
| 17 | Reorder card in list | Member+ | DnD within list | POST move w/ position | Board view | fractional pos | 0 |
| 18 | Labels CRUD on card | Member+ | Toggle label chips | PATCH labels | Card modal + card face | color enum | 1 |
| 19 | Board labels list | Admin+ | Create label | POST /api/boards/:id/labels | Board menu | dup name ok | 2 |
| 20 | Assign members to card | Member+ | Member picker | PATCH memberIds | Card modal | non-board user rejected | 1 |
| 21 | Due date set/clear | Member+ | Date picker | PATCH dueDate | Card modal | overdue/due-soon badge | 1 |
| 22 | Due complete toggle | Member+ | Checkbox on card | PATCH dueComplete | Card face/modal | — | 1 |
| 23 | Cover color | Member+ | Color swatches | PATCH cover | Card face/modal | enum | 2 |
| 24 | Attachments (named links) | Member+ | Add name+url | PATCH attachments | Card modal | simulated links | 2 |
| 25 | Checklist add | Member+ | Title + add | POST checklists | Card modal | — | 1 |
| 26 | Checklist item add/toggle/delete | Member+ | Item rows | POST/PATCH/DELETE items | Card modal | progress % | 1 |
| 27 | Comments add | Member+ | Comment box | POST comments | Card modal | empty 400 | 1 |
| 28 | Comments delete own | Author/Admin | Trash icon | DELETE comment | Card modal | other 403 | 2 |
| 29 | Activity feed (card) | Member | Timeline | GET card activity embedded | Card modal | — | 1 |
| 30 | Activity log (board) | Member | Menu → activity | GET /api/boards/:id/activity | Board menu panel | cursor paginated | 2 |
| 31 | Move-to-list selector | Member+ | Dropdown in modal | POST move | Card modal | — | 1 |
| 32 | Star/favorite board | User | Star toggle | PATCH starred (per-user) | Home + board header | — | 1 |
| 33 | Board background | Admin+ | Color/gradient picker | PATCH background | Board menu | enum | 1 |
| 34 | Board edit title/desc | Admin+ | Inline/menu | PATCH /api/boards/:id | Board header | viewer 403 | 1 |
| 35 | Delete board | Owner/Admin | Menu → confirm | DELETE /api/boards/:id | Board menu | member 403 | 1 |
| 36 | Board members roles | Admin+ | Add by email, set role | POST/PATCH members | Board menu | viewer read-only | 1 |
| 37 | Workspaces CRUD | User | Create/list/edit | /api/workspaces | Home sidebar | — | 1 |
| 38 | Workspace members | Owner/Admin | Add member | POST members | Workspace settings | — | 2 |
| 39 | Search cards+boards | User | Top nav search | GET /api/search?q= | Search dropdown | escapeRegex, min2 | 1 |
| 40 | Templates list | User | Browse templates | GET /api/templates | Create board modal | — | 2 |
| 41 | Create board from template | User | Pick template → board+lists | POST /api/boards {templateId} | Create modal | — | 2 |
| 42 | Profile settings | User | Edit name/bio | PATCH /api/users/me | /settings | — | 1 |
| 43 | Change password | User | Current+new | POST /api/users/me/password | /settings | wrong current 401 | 2 |
| 44 | Health check | Any | GET /api/health | GET | — | DB ping | 0 |
| 45 | Ownership hiding 404 | User | Non-member access | services | — | no leak | 0 |
| 46 | Error envelope | Any | {error:{code,message}} | lib/errors | Toasts | 400/401/403/404/409 | 0 |
| 47 | Seed idempotent | Dev | seed twice no-op | scripts/seed.ts | — | seedKey upsert | 0 |
| 48 | Keyboard: Esc closes modal | User | Esc key | — | Card modal | focus restore | 3 |
| 49 | Toasts on actions | User | Success/error toast | — | Global | aria-live | 3 |
| 50 | Responsive board scroll | User | Horizontal list scroll | — | Board view | touch targets | 2 |

Tier 0/1 must ship. Tier 2/3 mostly shipped; deferred items noted in README limitations.
