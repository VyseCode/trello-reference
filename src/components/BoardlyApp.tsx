"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api-client";
import { AuthScreen } from "./AuthScreen";
import { TopNav } from "./TopNav";
import { BoardsHome } from "./BoardsHome";
import { BoardView } from "./BoardView";
import { SettingsView } from "./SettingsView";
import { Toasts } from "./ui/primitives";
import type { Board, ListT, PublicUser, TemplateT, Workspace } from "./types";

type View = "home" | "board" | "settings";

export function BoardlyApp({ initialBoardId, initialView }: { initialBoardId?: string; initialView?: "settings" }) {
  const router = useRouter();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [booting, setBooting] = useState(true);
  const [view, setView] = useState<View>(initialView === "settings" ? "settings" : initialBoardId ? "board" : "home");
  const [boards, setBoards] = useState<Board[]>([]);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [templates, setTemplates] = useState<TemplateT[]>([]);
  const [usersById, setUsersById] = useState<Map<string, PublicUser>>(new Map());
  const [currentBoard, setCurrentBoard] = useState<Board | null>(null);
  const [lists, setLists] = useState<ListT[]>([]);
  const [loadingBoards, setLoadingBoards] = useState(true);
  const [loadingBoard, setLoadingBoard] = useState(false);
  const [toasts, setToasts] = useState<{ id: number; msg: string; kind: "ok" | "err" }[]>([]);
  const toastId = useRef(0);

  const toast = useCallback((msg: string, kind: "ok" | "err" = "ok") => {
    const id = ++toastId.current;
    setToasts((t) => [...t, { id, msg, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  const hydrateUsers = useCallback(async (ids: string[]) => {
    const missing = ids.filter((id) => id && !usersById.has(id));
    if (!missing.length) return;
    try {
      const users = await api.get<PublicUser[]>(`/api/users?ids=${encodeURIComponent(missing.join(","))}`);
      setUsersById((prev) => {
        const next = new Map(prev);
        for (const u of users) next.set(u.id, u);
        return next;
      });
    } catch { /* ignore */ }
  }, [usersById]);

  const loadHome = useCallback(async () => {
    setLoadingBoards(true);
    try {
      const [b, w, t] = await Promise.all([
        api.get<Board[]>("/api/boards"),
        api.get<Workspace[]>("/api/workspaces"),
        api.get<TemplateT[]>("/api/templates"),
      ]);
      setBoards(b);
      setWorkspaces(w);
      setTemplates(t);
      const ids = new Set<string>();
      for (const x of b) { ids.add(x.ownerId); x.members.forEach((m) => ids.add(m.userId)); }
      for (const x of w) { ids.add(x.ownerId); x.members.forEach((m) => ids.add(m.userId)); }
      void hydrateUsers([...ids]);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed to load boards", "err");
    } finally { setLoadingBoards(false); }
  }, [hydrateUsers, toast]);

  const openBoard = useCallback(async (id: string) => {
    setLoadingBoard(true);
    setView("board");
    router.replace(`/b/${id}`, { scroll: false });
    try {
      const detail = await api.get<{ board: Board; lists: ListT[] }>(`/api/boards/${id}`);
      setCurrentBoard(detail.board);
      setLists(detail.lists);
      const ids = new Set<string>([detail.board.ownerId, ...detail.board.members.map((m) => m.userId)]);
      for (const l of detail.lists) for (const c of l.cards ?? []) {
        c.memberIds.forEach((x) => ids.add(x));
        c.comments.forEach((x) => ids.add(x.authorId));
        c.activity.forEach((x) => ids.add(x.actorId));
      }
      void hydrateUsers([...ids]);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Board not found", "err");
      setView("home");
      router.replace("/", { scroll: false });
    } finally { setLoadingBoard(false); }
  }, [hydrateUsers, router, toast]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const me = await api.get<PublicUser | null>("/api/auth/me");
        if (cancelled) return;
        if (me) {
          setUser(me);
          setUsersById(new Map([[me.id, me]]));
          await loadHome();
          if (initialBoardId) await openBoard(initialBoardId);
        }
      } catch { /* unauthenticated */ } finally {
        if (!cancelled) setBooting(false);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleLogout() {
    try { await api.post("/api/auth/logout"); } catch { /* ignore */ }
    setUser(null);
    setView("home");
    router.replace("/", { scroll: false });
  }

  function goHome() {
    setView("home");
    setCurrentBoard(null);
    router.replace("/", { scroll: false });
    void loadHome();
  }

  if (booting) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg-app">
        <p className="text-sm font-medium text-text-secondary">Loading Boardly…</p>
      </div>
    );
  }

  if (!user) {
    return <><AuthScreen onAuthed={(u) => { setUser(u); setUsersById(new Map([[u.id, u]])); void loadHome(); if (initialBoardId) void openBoard(initialBoardId); }} /><Toasts toasts={toasts} /></>;
  }

  return (
    <div className="min-h-screen bg-bg-app">
      <TopNav
        user={user}
        onLogout={handleLogout}
        onCreateBoard={() => { setView("home"); /* BoardsHome create modal is on home; navigate home first */ router.replace("/", { scroll: false }); }}
        onOpenBoard={(id) => void openBoard(id)}
        onHome={goHome}
        onSettings={() => { setView("settings"); router.replace("/settings", { scroll: false }); }}
      />
      {view === "settings" ? (
        <SettingsView user={user} onUpdated={(u) => { setUser(u); setUsersById((p) => new Map(p).set(u.id, u)); }} toast={toast} />
      ) : view === "board" ? (
        <BoardView
          board={currentBoard}
          lists={lists}
          usersById={usersById}
          currentUser={user}
          loading={loadingBoard}
          onBack={goHome}
          onBoardChanged={(b) => { setCurrentBoard(b); setBoards((prev) => prev.map((x) => x.id === b.id ? b : x)); void hydrateUsers([b.ownerId, ...b.members.map((m) => m.userId)]); }}
          onListsChanged={setLists}
          toast={toast}
        />
      ) : (
        <BoardsHome
          boards={boards}
          workspaces={workspaces}
          templates={templates}
          loading={loadingBoards}
          onOpenBoard={(id) => void openBoard(id)}
          onCreateBoard={async (input) => {
            const b = await api.post<Board>("/api/boards", input);
            setBoards((prev) => [b, ...prev]);
            toast("Board created");
            void openBoard(b.id);
          }}
          onCreateWorkspace={async (name) => {
            const w = await api.post<Workspace>("/api/workspaces", { name });
            setWorkspaces((prev) => [...prev, w]);
            toast("Workspace created");
          }}
          onToggleStar={async (b) => {
            try {
              const updated = await api.patch<Board>(`/api/boards/${b.id}`, { starred: !b.starred });
              setBoards((prev) => prev.map((x) => x.id === b.id ? updated : x));
            } catch (e) { toast(e instanceof Error ? e.message : "Failed", "err"); }
          }}
          onDeleteBoard={async (b) => {
            if (!window.confirm(`Delete board "${b.title}"?`)) return;
            try {
              await api.del(`/api/boards/${b.id}`);
              setBoards((prev) => prev.filter((x) => x.id !== b.id));
              toast("Board deleted");
            } catch (e) { toast(e instanceof Error ? e.message : "Failed", "err"); }
          }}
        />
      )}
      <Toasts toasts={toasts} />
    </div>
  );
}
