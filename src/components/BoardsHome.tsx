"use client";
import { useMemo, useState } from "react";
import { Button, EmptyState, Input, Modal, Skeleton } from "./ui/primitives";
import { IconPlus, IconStar, IconUsers } from "./icons";
import { BOARD_BG_CSS } from "@/lib/boardStyles";
import type { Board, TemplateT, Workspace } from "./types";

export function BoardsHome({
  boards, workspaces, templates, loading, onOpenBoard, onCreateBoard, onCreateWorkspace, onToggleStar, onDeleteBoard,
}: {
  boards: Board[];
  workspaces: Workspace[];
  templates: TemplateT[];
  loading: boolean;
  onOpenBoard: (id: string) => void;
  onCreateBoard: (input: { title: string; background?: string; workspaceId?: string | null; templateId?: string }) => Promise<void>;
  onCreateWorkspace: (name: string) => Promise<void>;
  onToggleStar: (b: Board) => void;
  onDeleteBoard: (b: Board) => void;
}) {
  const [showCreate, setShowCreate] = useState(false);
  const [showWs, setShowWs] = useState(false);
  const [title, setTitle] = useState("");
  const [bg, setBg] = useState("blue");
  const [wsId, setWsId] = useState<string>("");
  const [templateId, setTemplateId] = useState<string>("");
  const [wsName, setWsName] = useState("");
  const [busy, setBusy] = useState(false);
  const [filterWs, setFilterWs] = useState<string>("all");

  const starred = useMemo(() => boards.filter((b) => b.starred), [boards]);
  const visible = useMemo(
    () => (filterWs === "all" ? boards : boards.filter((b) => b.workspaceId === filterWs)),
    [boards, filterWs]
  );
  const grouped = useMemo(() => {
    const map = new Map<string, Board[]>();
    for (const b of visible) {
      const key = b.workspaceId ?? "personal";
      const arr = map.get(key) ?? [];
      arr.push(b);
      map.set(key, arr);
    }
    return map;
  }, [visible]);

  const bgOptions = ["blue", "orange", "green", "red", "purple", "pink", "lime", "sky", "grey", "grad-sunset", "grad-ocean", "grad-forest", "grad-dusk", "grad-peach"];

  async function submitBoard(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    try {
      await onCreateBoard({ title: title.trim(), background: bg, workspaceId: wsId || null, templateId: templateId || undefined });
      setShowCreate(false);
      setTitle("");
      setTemplateId("");
    } finally { setBusy(false); }
  }

  function BoardTile({ b }: { b: Board }) {
    return (
      <div className="group relative">
        <button
          onClick={() => onOpenBoard(b.id)}
          className="block h-24 w-full rounded-lg p-3 text-left shadow-sm transition-transform hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          style={{ background: BOARD_BG_CSS[b.background] ?? "#0079BF" }}
          aria-label={`Open board ${b.title}`}
        >
          <span className="block truncate text-[15px] font-bold text-white drop-shadow-sm">{b.title}</span>
          <span className="mt-1 block text-xs text-white/85">{b.members.length} member{b.members.length === 1 ? "" : "s"}</span>
        </button>
        <button
          onClick={() => onToggleStar(b)}
          aria-label={b.starred ? `Unstar ${b.title}` : `Star ${b.title}`}
          aria-pressed={b.starred}
          className={`absolute right-2 top-2 rounded p-1 text-white transition-opacity ${b.starred ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus:opacity-100"}`}
        >
          <IconStar width={18} height={18} filled={b.starred} />
        </button>
        <button
          onClick={() => onDeleteBoard(b)}
          aria-label={`Delete board ${b.title}`}
          className="absolute bottom-2 right-2 rounded bg-black/25 px-1.5 py-0.5 text-[11px] font-medium text-white opacity-0 transition-opacity hover:bg-black/45 group-hover:opacity-100 focus:opacity-100"
        >
          Delete
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8">
        <Skeleton className="mb-4 h-8 w-48" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-6xl gap-6 px-4 py-6">
      <aside className="hidden w-60 shrink-0 lg:block" aria-label="Workspaces">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-bold uppercase tracking-wide text-text-muted">Workspaces</h2>
          <button onClick={() => setShowWs(true)} className="rounded p-1 text-text-secondary hover:bg-[#091e420f]" aria-label="Create workspace"><IconPlus width={16} height={16} /></button>
        </div>
        <nav className="mt-2 flex flex-col gap-0.5">
          <button onClick={() => setFilterWs("all")} aria-current={filterWs === "all"} className={`flex items-center gap-2 rounded px-2 py-1.5 text-left text-sm ${filterWs === "all" ? "bg-[#091e4214] font-semibold text-text-primary" : "text-text-secondary hover:bg-[#091e420f]"}`}>
            <IconUsers width={16} height={16} /> All boards
          </button>
          {workspaces.map((w) => (
            <button key={w.id} onClick={() => setFilterWs(w.id)} aria-current={filterWs === w.id} className={`flex items-center gap-2 rounded px-2 py-1.5 text-left text-sm ${filterWs === w.id ? "bg-[#091e4214] font-semibold text-text-primary" : "text-text-secondary hover:bg-[#091e420f]"}`}>
              <span className="flex h-6 w-6 items-center justify-center rounded bg-accent text-[11px] font-bold text-white">{w.name.slice(0, 1).toUpperCase()}</span>
              <span className="truncate">{w.name}</span>
            </button>
          ))}
        </nav>
        <button onClick={() => setShowWs(true)} className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-text-secondary hover:text-text-primary">
          <IconPlus width={14} height={14} /> Create workspace
        </button>
      </aside>

      <main className="min-w-0 flex-1">
        <div className="mb-5 flex flex-wrap items-center gap-2 lg:hidden">
          <button onClick={() => setFilterWs("all")} className={`rounded-full px-3 py-1 text-[13px] font-medium ${filterWs === "all" ? "bg-accent text-white" : "bg-white text-text-secondary shadow-sm"}`}>All</button>
          {workspaces.map((w) => (
            <button key={w.id} onClick={() => setFilterWs(w.id)} className={`rounded-full px-3 py-1 text-[13px] font-medium ${filterWs === w.id ? "bg-accent text-white" : "bg-white text-text-secondary shadow-sm"}`}>{w.name}</button>
          ))}
        </div>

        {starred.length > 0 && filterWs === "all" ? (
          <section className="mb-8" aria-label="Starred boards">
            <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-text-primary"><IconStar width={18} height={18} filled /> Starred boards</h2>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
              {starred.map((b) => <BoardTile key={b.id} b={b} />)}
            </div>
          </section>
        ) : null}

        {visible.length === 0 ? (
          <EmptyState
            title="No boards yet"
            body="Create your first board to start organizing work into lists and cards."
            action={<Button variant="primary" onClick={() => setShowCreate(true)}><IconPlus width={16} height={16} /> Create board</Button>}
          />
        ) : (
          [...grouped.entries()].map(([key, list]) => {
            const ws = workspaces.find((w) => w.id === key);
            return (
              <section key={key} className="mb-8" aria-label={ws ? `Boards in ${ws.name}` : "Personal boards"}>
                <h2 className="mb-3 text-base font-bold text-text-primary">{ws ? ws.name : "Your boards"}</h2>
                <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
                  {list.map((b) => <BoardTile key={b.id} b={b} />)}
                  <button onClick={() => setShowCreate(true)} className="flex h-24 items-center justify-center rounded-lg bg-[#091e420f] text-sm font-medium text-text-secondary transition-colors hover:bg-[#091e4214]">
                    Create new board
                  </button>
                </div>
              </section>
            );
          })
        )}
      </main>

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create board">
        <form onSubmit={submitBoard} className="flex flex-col gap-4">
          <div>
            <div className="mb-2 h-24 rounded-lg p-3" style={{ background: BOARD_BG_CSS[bg] }}>
              <span className="text-[15px] font-bold text-white drop-shadow-sm">{title || "Board title"}</span>
            </div>
            <p className="mb-1.5 text-[13px] font-semibold text-text-secondary">Background</p>
            <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Board background">
              {bgOptions.map((o) => (
                <button key={o} type="button" role="radio" aria-checked={bg === o} aria-label={o} onClick={() => setBg(o)} className={`h-8 w-10 rounded ${bg === o ? "ring-2 ring-accent ring-offset-1" : "hover:brightness-110"}`} style={{ background: BOARD_BG_CSS[o] }} />
              ))}
            </div>
          </div>
          <Input label="Board title" name="board-title" value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="e.g. Product launch" />
          <div className="flex flex-col gap-1">
            <label htmlFor="ws-select" className="text-[13px] font-semibold text-text-secondary">Workspace</label>
            <select id="ws-select" value={wsId} onChange={(e) => setWsId(e.target.value)} className="h-9 rounded border border-border-subtle bg-white px-2 text-sm">
              <option value="">No workspace (personal)</option>
              {workspaces.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="tpl-select" className="text-[13px] font-semibold text-text-secondary">Start from template (optional)</label>
            <select id="tpl-select" value={templateId} onChange={(e) => setTemplateId(e.target.value)} className="h-9 rounded border border-border-subtle bg-white px-2 text-sm">
              <option value="">Blank board</option>
              {templates.map((t) => <option key={t.id} value={t.id}>{t.name} — {t.lists.join(", ")}</option>)}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={busy}>Create</Button>
          </div>
        </form>
      </Modal>

      <Modal open={showWs} onClose={() => setShowWs(false)} title="Create workspace">
        <form onSubmit={async (e) => { e.preventDefault(); if (!wsName.trim()) return; setBusy(true); try { await onCreateWorkspace(wsName.trim()); setShowWs(false); setWsName(""); } finally { setBusy(false); } }} className="flex flex-col gap-4">
          <Input label="Workspace name" name="ws-name" value={wsName} onChange={(e) => setWsName(e.target.value)} required placeholder="e.g. Northwind Studio" />
          <div className="flex justify-end gap-2">
            <Button type="button" onClick={() => setShowWs(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={busy}>Create</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
