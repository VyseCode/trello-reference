"use client";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";

type BtnVariant = "primary" | "secondary" | "ghost" | "danger" | "dark";
export function Button({
  variant = "secondary", size = "md", loading, className = "", ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: "sm" | "md" | "lg"; loading?: boolean }) {
  const variants: Record<BtnVariant, string> = {
    primary: "bg-accent text-white hover:bg-accent-hover",
    secondary: "bg-[#091e420f] text-text-primary hover:bg-[#091e4214]",
    ghost: "bg-transparent text-text-secondary hover:bg-[#091e420f]",
    danger: "bg-danger text-white hover:opacity-90",
    dark: "bg-[#172b4d] text-white hover:bg-[#223a5e]",
  };
  const sizes = { sm: "h-8 px-3 text-[13px]", md: "h-9 px-4 text-sm", lg: "h-10 px-5 text-sm" };
  return (
    <button
      className={`inline-flex items-center justify-center gap-1.5 rounded font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden /> : null}
      {props.children}
    </button>
  );
}

export function IconButton({ label, className = "", children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      aria-label={label} title={label}
      className={`inline-flex h-8 w-8 items-center justify-center rounded text-text-secondary transition-colors hover:bg-[#091e420f] hover:text-text-primary ${className}`}
      {...props}
    >{children}</button>
  );
}

export function Input({ label, error, hint, id, className = "", ...props }: InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string; hint?: string }) {
  const inputId = id ?? props.name;
  return (
    <div className="flex flex-col gap-1">
      {label ? <label htmlFor={inputId} className="text-[13px] font-semibold text-text-secondary">{label}</label> : null}
      <input
        id={inputId}
        aria-describedby={error ? `${inputId}-err` : hint ? `${inputId}-hint` : undefined}
        aria-invalid={!!error}
        className={`h-9 rounded border border-border-subtle bg-white px-2.5 text-sm text-text-primary shadow-inner outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 ${className}`}
        {...props}
      />
      {error ? <p id={`${inputId}-err`} role="alert" className="text-xs text-danger">{error}</p> : null}
      {hint && !error ? <p id={`${inputId}-hint`} className="text-xs text-text-muted">{hint}</p> : null}
    </div>
  );
}

export function Avatar({ name, color, size = 28, title }: { name: string; color?: string; size?: number; title?: string }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((s) => s[0]?.toUpperCase() ?? "").join("") || "?";
  return (
    <span
      title={title ?? name}
      aria-label={name}
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{ width: size, height: size, background: color ?? "#0079BF", fontSize: Math.max(10, size * 0.38) }}
    >{initials}</span>
  );
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "red" | "green" | "yellow" | "blue" }) {
  const tones: Record<string, string> = {
    neutral: "bg-[#091e420f] text-text-secondary",
    red: "bg-[#eb5a46] text-white",
    green: "bg-[#61bd4f] text-white",
    yellow: "bg-[#f2d600] text-[#172b4d]",
    blue: "bg-accent text-white",
  };
  return <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium ${tones[tone]}`}>{children}</span>;
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-[#091e4214] ${className}`} aria-hidden />;
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border-subtle bg-white/60 px-6 py-10 text-center">
      <p className="text-base font-semibold text-text-primary">{title}</p>
      {body ? <p className="max-w-sm text-sm text-text-muted">{body}</p> : null}
      {action}
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title?: string; children: ReactNode; wide?: boolean }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#172b4d]/60 p-4 animate-overlay-in" role="dialog" aria-modal="true" aria-label={title ?? "Dialog"} onClick={onClose}>
      <div
        className={`my-8 w-full rounded-lg bg-white shadow-2xl animate-fade-in ${wide ? "max-w-3xl" : "max-w-lg"}`}
        onClick={(e) => e.stopPropagation()}
      >
        {title ? (
          <div className="flex items-center justify-between border-b border-border-subtle px-5 py-3">
            <h2 className="text-base font-semibold text-text-primary">{title}</h2>
            <IconButton label="Close" onClick={onClose}><span aria-hidden className="text-lg leading-none">×</span></IconButton>
          </div>
        ) : null}
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

export function Toasts({ toasts }: { toasts: { id: number; msg: string; kind: "ok" | "err" }[] }) {
  return (
    <div className="pointer-events-none fixed bottom-4 left-1/2 z-[70] flex -translate-x-1/2 flex-col items-center gap-2" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`rounded px-4 py-2 text-sm font-medium text-white shadow-lg animate-fade-in ${t.kind === "err" ? "bg-danger" : "bg-[#172b4d]"}`} role="status">
          {t.msg}
        </div>
      ))}
    </div>
  );
}
