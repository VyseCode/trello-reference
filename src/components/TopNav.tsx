"use client";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api-client";
import { Avatar } from "./ui/primitives";
import { IconBoardLogo, IconChevronDown, IconPlus, IconSearch, IconSettings, IconLogout, IconGrid } from "./icons";
import type { Board, CardT, PublicUser } from "./types";
import { BOARD_BG_CSS } from "@/lib/boardStyles";

type SearchResult = { boards: Board[]; cards: CardT[] };

export function TopNav({
  user, onLogout, onCreateBoard, onOpenBoard, onHome, onSettings,
}: {
  user: PublicUser;
  onLogout: () => void;
  onCreateBoard: () => void;
  onOpenBoard: (id: string) => void;
  onHome: () => void;
  onSettings: () => void;
}) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<SearchResult | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(async () => {
      if (q.trim().length < 2) { if (!cancelled) setResults(null); return; }
      try {
        const r = await api.get<SearchResult>(`/api/search?q=${encodeURIComponent(q.trim())}`);
        if (cancelled) return;
        setResults(r);
        setSearchOpen(true);
      } catch { if (!cancelled) setResults(null); }
    }, 250);
    return () => { cancelled = true; clearTimeout(t); };
  }, [q]);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchOpen(false);
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  return (
    <header className="sticky top-0 z-40 flex h-12 items-center gap-3 bg-bg-nav px-3 text-text-on-dark shadow">
      <button onClick={onHome} className="flex items-center gap-2 rounded px-1 py-1 hover:bg-white/10" aria-label="Boardly home">
        <span className="flex h-7 w-7 items-center justify-center rounded bg-white/15"><IconBoardLogo width={18} height={18} /></span>
        <span className="text-[17px] font-bold tracking-tight">Boardly</span>
      </button>
      <button onClick={onHome} className="hidden items-center gap-1.5 rounded bg-white/10 px-2.5 py-1.5 text-[13px] font-medium hover:bg-white/20 sm:inline-flex">
        <IconGrid width={16} height={16} /> Boards
      </button>

      <div ref={searchRef} className="relative mx-auto w-full max-w-md flex-1">
        <div className="flex items-center gap-2 rounded bg-white/15 px-2.5 py-1.5 focus-within:bg-white focus-within:text-text-primary">
          <IconSearch width={16} height={16} className="shrink-0 opacity-80" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onFocus={() => results && setSearchOpen(true)}
            placeholder="Search boards and cards…"
            aria-label="Search boards and cards"
            className="w-full bg-transparent text-sm outline-none placeholder:text-white/70 focus:placeholder:text-text-muted"
          />
        </div>
        {searchOpen && results ? (
          <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-96 overflow-y-auto rounded-lg bg-white text-text-primary shadow-2xl">
            {results.boards.length === 0 && results.cards.length === 0 ? (
              <p className="px-4 py-3 text-sm text-text-muted">No results for “{q}”</p>
            ) : (
              <>
                {results.boards.length > 0 ? (
                  <div className="py-1">
                    <p className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wide text-text-muted">Boards</p>
                    {results.boards.map((b) => (
                      <button key={b.id} onClick={() => { onOpenBoard(b.id); setSearchOpen(false); }} className="flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-[#091e420f]">
                        <span className="h-8 w-10 shrink-0 rounded" style={{ background: BOARD_BG_CSS[b.background] ?? "#0079BF" }} />
                        <span className="truncate text-sm font-medium">{b.title}</span>
                      </button>
                    ))}
                  </div>
                ) : null}
                {results.cards.length > 0 ? (
                  <div className="border-t border-border-subtle py-1">
                    <p className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wide text-text-muted">Cards</p>
                    {results.cards.map((c) => (
                      <button key={c.id} onClick={() => { onOpenBoard(c.boardId); setSearchOpen(false); }} className="flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-[#091e420f]">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-[#091e420f]"><IconGrid width={16} height={16} /></span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium">{c.title}</span>
                          <span className="block text-xs text-text-muted">Card</span>
                        </span>
                      </button>
                    ))}
                  </div>
                ) : null}
              </>
            )}
          </div>
        ) : null}
      </div>

      <button onClick={onCreateBoard} className="inline-flex items-center gap-1 rounded bg-white/15 px-2.5 py-1.5 text-[13px] font-medium hover:bg-white/25" aria-label="Create board">
        <IconPlus width={16} height={16} /> <span className="hidden md:inline">Create</span>
      </button>

      <div ref={menuRef} className="relative">
        <button onClick={() => setMenuOpen((v) => !v)} className="flex items-center gap-1 rounded-full p-0.5 hover:bg-white/15" aria-haspopup="menu" aria-expanded={menuOpen} aria-label="Account menu">
          <Avatar name={user.name} color={user.avatarColor} size={30} />
          <IconChevronDown width={14} height={14} className="opacity-80" />
        </button>
        {menuOpen ? (
          <div className="absolute right-0 top-full z-50 mt-1 w-64 rounded-lg bg-white py-1 text-text-primary shadow-2xl" role="menu">
            <div className="border-b border-border-subtle px-3 py-2.5">
              <p className="text-sm font-semibold">{user.name}</p>
              <p className="truncate text-xs text-text-muted">{user.email}</p>
            </div>
            <button onClick={() => { setMenuOpen(false); onSettings(); }} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-[#091e420f]" role="menuitem">
              <IconSettings width={16} height={16} /> Profile &amp; settings
            </button>
            <button onClick={() => { setMenuOpen(false); onHome(); }} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-[#091e420f]" role="menuitem">
              <IconGrid width={16} height={16} /> Your boards
            </button>
            <button onClick={onLogout} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-[#091e420f]" role="menuitem">
              <IconLogout width={16} height={16} /> Log out
            </button>
          </div>
        ) : null}
      </div>
    </header>
  );
}
