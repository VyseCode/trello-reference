# Boardly anatomy (Trello-like, fictional)

## Layout
- **Top nav (48px, dark navy #172B4D-ish via token)**: logo mark + "Boardly" wordmark left; center search pill; right: Create (+) button, avatar menu. Fixed, z-40.
- **Boards home**: light gray app bg (#F9FAFB token), left sidebar (Workspaces list, 260px) on desktop, main grid of board tiles (aspect ~16/9, rounded 8px, bg color/gradient fill, title bottom-left white bold, star top-right on hover).
- **Board view**: full-bleed board background (CSS var per board: solid color or gradient). Board header bar (translucent dark overlay): board title (editable), star, members avatars, Menu button right. Below: horizontal scroll row of lists (272px wide, gap 12px, padding 12px). List = translucent light panel (rgba white .85 / dark token), rounded 12px, header (title + menu), cards stack, "Add a card" footer.
- **Card**: white, rounded 8px, shadow-sm, padding 8px 12px; optional cover strip top (color block 32-64px), label chips row (small rounded bars), title 14px, footer badges (due date pill, checklist progress, comments count, attachments), member avatars bottom-right. Hover: subtle ring.
- **Card modal**: centered overlay, panel 768px max, header with title (editable textarea), list name breadcrumb; body two columns: main (description, checklists, attachments, comments/activity) + sidebar (labels, members, dates, move, archive actions). Close X top-right. Esc closes.
- **Menus/popovers**: white panel, rounded 8px, shadow-lg, 12px padding, z-50.

## Tokens (globals.css)
Surfaces: --bg-app, --bg-nav, --bg-panel, --bg-card, --bg-hover, --bg-active. Text: --text-primary/secondary/muted/on-dark. Borders: --border-subtle. Accent: --accent (blue #0079BF-family, fictional shade). Board bg via inline style from enum map (solid/gradient presets) — never raw hex in components except the preset map in lib.

## Typography
System sans stack (-apple-system, "Segoe UI", Roboto...). Sizes: 12 micro, 14 body/card, 16 list title semibold, 20 board title bold, 24 page headings. Weights 400/500/600/700.

## Icons
Inline SVG 24px grid, stroke 2, currentColor. No emoji chrome. Sizes 16 inline / 20 nav / 24 headers.

## Motion
120-180ms ease-out opacity/transform/background. Drag ghost: opacity .4 + rotate slight. prefers-reduced-motion respected.

## Responsive
>=1024 full; 768-1023 sidebar collapses to top strip; <768 single column home, board lists still horizontal scroll with snap.
