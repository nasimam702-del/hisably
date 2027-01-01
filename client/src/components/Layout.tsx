import React, { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard, Receipt, TrendingUp, ShoppingCart, CalendarClock, PiggyBank,
  Gauge, HandCoins, FileText, BarChart3, Settings as SettingsIcon, Wallet, Search, Menu, X, Bell, GraduationCap, RefreshCw, ArrowRight,
} from "lucide-react";
import { useFinance } from "@/lib/store";
import { bnDate, todayStr, toBn } from "@/lib/format";
import { cn } from "@/lib/utils";

interface UpdateInfo { version?: string }

function useUpdateInfo() {
  const [info, setInfo] = useState<UpdateInfo | null>(null);
  const [dismissed, setDismissed] = useState(false);
  React.useEffect(() => {
    const d = (window as unknown as { hisablyDesktop?: { onUpdateStatus: (cb: (p: { state: string; version?: string }) => void) => () => void } }).hisablyDesktop;
    if (!d) return;
    const off = d.onUpdateStatus(p => {
      if (p.state === "available") { setInfo({ version: p.version }); setDismissed(false); }
      if (p.state === "up-to-date" || p.state === "downloaded") setInfo(null);
    });
    return off;
  }, []);
  return { info, dismissed, dismiss: () => setDismissed(true) };
}

export const NAV = [
  { path: "/", label: "ড্যাশবোর্ড", icon: LayoutDashboard },
  { path: "/student", label: "Student Zone", icon: GraduationCap, highlight: true },
  { path: "/expenses", label: "দৈনিক খরচ", icon: Receipt },
  { path: "/income", label: "আয়ের হিসাব", icon: TrendingUp },
  { path: "/shopping", label: "কেনাকাটার তালিকা", icon: ShoppingCart },
  { path: "/plans", label: "ভবিষ্যৎ কেনাকাটার পরিকল্পনা", icon: CalendarClock },
  { path: "/savings", label: "সঞ্চয়", icon: PiggyBank },
  { path: "/budget", label: "বাজেট", icon: Gauge },
  { path: "/loans", label: "ধার ও পাওনা", icon: HandCoins },
  { path: "/bills", label: "বিলের হিসাব", icon: FileText },
  { path: "/monthly", label: "মাসিক রিপোর্ট", icon: BarChart3 },
  { path: "/yearly", label: "বার্ষিক রিপোর্ট", icon: TrendingUp },
  { path: "/settings", label: "সেটিংস", icon: SettingsIcon },
];

function Logo() {
  return (
    <div className="flex items-center gap-3 px-1">
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--gold)] text-[#3a2c05] shadow">
        <Wallet className="h-6 w-6" strokeWidth={2.2} />
      </div>
      <div>
        <p className="text-xl font-bold leading-tight text-[var(--sidebar-accent-foreground)]">Hisably</p>
        <p className="text-[11px] leading-tight opacity-80">আমার সম্পূর্ণ টাকার হিসাব</p>
      </div>
    </div>
  );
}

export default function Layout({ children, onSearch }: { children: React.ReactNode; onSearch: () => void }) {
  const [location] = useLocation();
  const { data } = useFinance();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { info: updateInfo, dismissed: updateDismissed, dismiss: dismissUpdate } = useUpdateInfo();
  const numeral = data.settings.numeral;
  const todayLabel = bnDate(todayStr(), numeral);
  const pendingBills = data.bills.filter(b => b.status === "pending").length;
  const pendingFees = (data.studentFees ?? []).filter(f => f.amount - f.paidAmount > 0).length;
  const showUpdateBanner = !!updateInfo && !updateDismissed;

  const navContent = (
    <nav className="flex flex-col gap-1">
      {NAV.map(item => {
        const active = item.path === "/" ? location === "/" : location.startsWith(item.path);
        const Icon = item.icon;
        return (
          <Link
            key={item.path}
            href={item.path}
            onClick={() => setMobileOpen(false)}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[15px] font-medium transition",
              active ? "bg-[var(--nav-active-bg)] text-[var(--nav-active-fg)]" : "text-[var(--sidebar-foreground)] hover:bg-white/10",
              item.highlight && !active && "ring-1 ring-[var(--gold)]/50"
            )}
          >
            <Icon className="h-5 w-5 shrink-0" />
            <span className="flex-1">{item.label}</span>
            {item.path === "/bills" && pendingBills > 0 && (
              <span className="rounded-full bg-destructive px-2 py-0.5 text-[11px] font-bold text-white">{numeral === "bn" ? toBn(pendingBills) : pendingBills}</span>
            )}
            {item.path === "/student" && pendingFees > 0 && (
              <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[11px] font-bold text-white">{numeral === "bn" ? toBn(pendingFees) : pendingFees} ফি বাকি</span>
            )}
            {item.path === "/settings" && updateInfo && (
              <span className="animate-pulse rounded-full bg-destructive px-2 py-0.5 text-[11px] font-bold text-white">আপডেট আছে!</span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-background">
      <aside className="no-print fixed inset-y-0 left-0 z-40 hidden w-[280px] flex-col bg-[var(--sidebar)] text-[var(--sidebar-foreground)] lg:flex">
        <div className="border-b border-[var(--sidebar-border)] p-5"><Logo /></div>
        <p className="px-5 pb-2 pt-4 text-[12px] leading-relaxed opacity-70">সম্পূর্ণ ব্যক্তিগত টাকা-পয়সা ও কেনাকাটার হিসাব রাখার বাংলা অ্যাপ</p>
        <div className="flex-1 overflow-y-auto px-4 pb-4">{navContent}</div>
        <div className="m-4 rounded-2xl border border-[var(--sidebar-border)] bg-white/5 p-4">
          <p className="text-sm font-semibold text-[var(--sidebar-accent-foreground)]">{data.settings.userName || "Hisably ব্যবহারকারী"}</p>
          <p className="text-xs opacity-70">{data.settings.studentClass ? `🎓 ${data.settings.studentClass}` : "আপনার হিসাব এই ডিভাইসেই সংরক্ষিত"}</p>
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-[280px] flex-col bg-[var(--sidebar)] text-[var(--sidebar-foreground)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--sidebar-border)] p-5">
              <Logo />
              <button onClick={() => setMobileOpen(false)} className="rounded-full p-1.5 hover:bg-white/10" aria-label="বন্ধ করুন"><X className="h-5 w-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">{navContent}</div>
          </aside>
        </div>
      )}

      <div className="lg:pl-[280px]">
        <header className="no-print sticky top-0 z-30 border-b border-border bg-card/90 backdrop-blur">
          <div className="flex items-center gap-2 px-4 py-3 sm:px-6">
            <button onClick={() => setMobileOpen(true)} className="rounded-xl p-2 hover:bg-muted lg:hidden" aria-label="মেনু খুলুন"><Menu className="h-5 w-5" /></button>
            <div className="flex items-center gap-2 lg:hidden">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Wallet className="h-4.5 w-4.5" /></div>
              <span className="text-lg font-bold">Hisably</span>
            </div>
            <button
              onClick={onSearch}
              className="ml-auto flex w-full max-w-xs items-center gap-2 rounded-full border border-input bg-background px-4 py-2 text-sm text-muted-foreground transition hover:bg-muted sm:max-w-sm"
            >
              <Search className="h-4 w-4 shrink-0" />
              <span className="truncate">খুঁজুন — লেনদেন, কেনাকাটা, বিল...</span>
            </button>
            <div className="hidden items-center gap-2 rounded-full border border-input bg-background px-3.5 py-2 text-sm font-medium md:flex">
              {todayLabel}
            </div>
            <Link href="/bills" className="relative rounded-full border border-input bg-background p-2.5 transition hover:bg-muted" aria-label="বিল">
              <Bell className="h-4.5 w-4.5" />
              {pendingBills > 0 && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-destructive" />}
              {updateInfo && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 animate-ping rounded-full bg-amber-500" />}
            </Link>
          </div>
        </header>
        {showUpdateBanner && (
          <div className="no-print border-b border-amber-500/40 bg-amber-500/15 px-4 py-3 sm:px-6">
            <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-500 text-white"><RefreshCw className="h-5 w-5" /></span>
              <p className="min-w-0 flex-1 text-[15px] font-semibold text-amber-900 dark:text-amber-200">
                নতুন সংস্করণ এসেছে{updateInfo?.version ? ` (ভার্সন ${updateInfo.version})` : ""} — আপডেট দিলে নতুন সুবিধাগুলো পাবেন, আপনার হিসাব মুছবে না।
              </p>
              <div className="flex items-center gap-2">
                <Link href="/settings" className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground shadow transition hover:opacity-90">
                  এখনই আপডেট করুন <ArrowRight className="h-4 w-4" />
                </Link>
                <button onClick={dismissUpdate} className="rounded-full p-2 text-amber-900 transition hover:bg-amber-500/20 dark:text-amber-200" aria-label="পরে করব"><X className="h-4 w-4" /></button>
              </div>
            </div>
          </div>
        )}
        <main className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 sm:py-8">{children}</main>
        <footer className="no-print px-6 pb-8 text-center text-xs text-muted-foreground">
          Hisably — আমার সম্পূর্ণ টাকার হিসাব · আপনার ডেটা এই ব্রাউজারেই থাকে
        </footer>
      </div>
    </div>
  );
}
