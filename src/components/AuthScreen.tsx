"use client";
import { useState } from "react";
import { api } from "@/lib/api-client";
import { Button, Input } from "./ui/primitives";
import { IconBoardLogo } from "./icons";
import type { PublicUser } from "./types";

export function AuthScreen({ onAuthed }: { onAuthed: (u: PublicUser) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const u = mode === "login"
        ? await api.post<PublicUser>("/api/auth/login", { email, password })
        : await api.post<PublicUser>("/api/auth/register", { name, email, password });
      onAuthed(u);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg-app px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-accent text-white"><IconBoardLogo width={28} height={28} /></span>
          <h1 className="text-2xl font-bold text-text-primary">Boardly</h1>
          <p className="text-sm text-text-muted">Boards, lists and cards — a fictional reference clone.</p>
        </div>
        <form onSubmit={submit} className="flex flex-col gap-3 rounded-lg bg-white p-5 shadow">
          <h2 className="text-base font-semibold">{mode === "login" ? "Log in to Boardly" : "Sign up for Boardly"}</h2>
          {mode === "register" ? (
            <Input label="Full name" name="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required />
          ) : null}
          <Input label="Email" name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <Input label="Password" name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} required hint={mode === "register" ? "At least 8 characters." : undefined} />
          {error ? <p role="alert" className="rounded bg-[#ffebe6] px-3 py-2 text-sm text-danger">{error}</p> : null}
          <Button type="submit" variant="primary" loading={busy} className="w-full">{mode === "login" ? "Log in" : "Sign up"}</Button>
          <p className="text-center text-sm text-text-secondary">
            {mode === "login" ? "New here? " : "Already have an account? "}
            <button type="button" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }} className="font-semibold text-accent hover:underline">
              {mode === "login" ? "Create an account" : "Log in"}
            </button>
          </p>
        </form>
        <div className="mt-4 rounded-lg border border-border-subtle bg-white/70 p-4 text-[13px] text-text-secondary">
          <p className="font-semibold text-text-primary">Demo accounts (password <code>Demo1234!</code>)</p>
          <ul className="mt-1 list-disc pl-5">
            <li><code>ava@northwind.example.test</code> — workspace owner</li>
            <li><code>ben@northwind.example.test</code> — member</li>
            <li><code>cleo@northwind.example.test</code> — viewer on Design board</li>
          </ul>
          <p className="mt-2 text-xs text-text-muted">Run <code>npm run seed</code> first if login fails.</p>
        </div>
        <p className="mt-4 text-center text-xs text-text-muted">Independent reference implementation inspired by Trello. Not affiliated with or endorsed by Trello.</p>
      </div>
    </div>
  );
}
