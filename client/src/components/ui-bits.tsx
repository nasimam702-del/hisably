import React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

export const inputCls = "w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-ring/60";

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4" onClick={onClose}>
      <div
        className={cn("max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-card p-5 shadow-2xl sm:rounded-3xl sm:p-6", wide ? "sm:max-w-2xl" : "sm:max-w-md")}
        onClick={e => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold">{title}</h3>
          <button onClick={onClose} className="rounded-full p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground" aria-label="বন্ধ করুন">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ConfirmModal({ open, onClose, onConfirm, title, message }: { open: boolean; onClose: () => void; onConfirm: () => void; title: string; message: string }) {
  if (!open) return null;
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="mb-5 text-[15px] text-muted-foreground">{message}</p>
      <div className="flex gap-2">
        <button onClick={onClose} className="flex-1 rounded-xl border border-border bg-background px-4 py-2.5 font-semibold transition hover:bg-muted">বাতিল</button>
        <button onClick={() => { onConfirm(); onClose(); }} className="flex-1 rounded-xl bg-destructive px-4 py-2.5 font-semibold text-destructive-foreground transition hover:opacity-90">হ্যাঁ, মুছুন</button>
      </div>
    </Modal>
  );
}

export function SectionTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-5">
      <h2 className="text-2xl font-bold sm:text-[28px]">{title}</h2>
      {sub && <p className="mt-1 text-sm text-muted-foreground">{sub}</p>}
    </div>
  );
}

export function EmptyState({ icon, text, hint }: { icon: React.ReactNode; text: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/60 px-6 py-12 text-center">
      <div className="mb-3 text-muted-foreground/60">{icon}</div>
      <p className="font-semibold">{text}</p>
      {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function StatCard({ title, value, icon, accent, sub, highlight }: { title: string; value: string; icon: React.ReactNode; accent?: string; sub?: string; highlight?: boolean }) {
  return (
    <div className={cn("rounded-2xl border bg-card p-4 shadow-sm transition sm:p-5", highlight ? "border-[var(--gold)]/60 ring-1 ring-[var(--gold)]/40" : "border-border")}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[13px] font-medium leading-snug text-muted-foreground">{title}</p>
          <p className="mt-1 break-words text-xl font-bold leading-tight sm:text-2xl">{value}</p>
          {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
        </div>
        <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white", accent ?? "bg-primary")}>{icon}</div>
      </div>
    </div>
  );
}

export function ProgressBar({ value, max, color }: { value: number; max: number; color?: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: color ?? "var(--primary)" }} />
    </div>
  );
}
