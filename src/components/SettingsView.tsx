"use client";
import { useState } from "react";
import { api } from "@/lib/api-client";
import { Avatar, Button, Input } from "./ui/primitives";
import type { PublicUser } from "./types";

export function SettingsView({ user, onUpdated, toast }: { user: PublicUser; onUpdated: (u: PublicUser) => void; toast: (m: string, k?: "ok" | "err") => void }) {
  const [name, setName] = useState(user.name);
  const [bio, setBio] = useState(user.bio);
  const [color, setColor] = useState(user.avatarColor);
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [busy, setBusy] = useState(false);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const u = await api.patch<PublicUser>("/api/users/me", { name: name.trim(), bio: bio.trim(), avatarColor: color });
      onUpdated(u);
      toast("Profile saved");
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "err"); } finally { setBusy(false); }
  }

  async function changePw(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post("/api/users/me/password", { currentPassword: currentPw, newPassword: newPw });
      setCurrentPw(""); setNewPw("");
      toast("Password changed");
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "err"); } finally { setBusy(false); }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="mb-1 text-2xl font-bold text-text-primary">Profile &amp; settings</h1>
      <p className="mb-6 text-sm text-text-muted">Manage your Boardly profile. Changes apply across all your boards.</p>

      <form onSubmit={saveProfile} className="mb-6 flex flex-col gap-4 rounded-lg bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3">
          <Avatar name={name || user.name} color={color} size={56} />
          <div>
            <p className="font-semibold">{user.name}</p>
            <p className="text-sm text-text-muted">{user.email}</p>
          </div>
        </div>
        <Input label="Full name" name="settings-name" value={name} onChange={(e) => setName(e.target.value)} required />
        <div className="flex flex-col gap-1">
          <label htmlFor="settings-bio" className="text-[13px] font-semibold text-text-secondary">Bio</label>
          <textarea id="settings-bio" value={bio} onChange={(e) => setBio(e.target.value)} rows={3} maxLength={280} className="rounded border border-border-subtle bg-white px-2.5 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/30" placeholder="A short line about you…" />
          <p className="text-xs text-text-muted">{bio.length}/280</p>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="settings-color" className="text-[13px] font-semibold text-text-secondary">Avatar color</label>
          <div className="flex items-center gap-2">
            <input id="settings-color" type="color" value={color.startsWith("#") ? color : "#0079BF"} onChange={(e) => setColor(e.target.value)} className="h-9 w-14 cursor-pointer rounded border border-border-subtle bg-white" />
            <span className="text-sm text-text-secondary">{color}</span>
          </div>
        </div>
        <div><Button type="submit" variant="primary" loading={busy}>Save profile</Button></div>
      </form>

      <form onSubmit={changePw} className="flex flex-col gap-4 rounded-lg bg-white p-5 shadow-sm">
        <h2 className="text-base font-semibold">Change password</h2>
        <Input label="Current password" name="current-password" type="password" autoComplete="current-password" value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} required />
        <Input label="New password" name="new-password" type="password" autoComplete="new-password" value={newPw} onChange={(e) => setNewPw(e.target.value)} required hint="At least 8 characters." />
        <div><Button type="submit" variant="primary" loading={busy}>Change password</Button></div>
      </form>
    </div>
  );
}
