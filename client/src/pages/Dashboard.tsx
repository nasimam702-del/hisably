import { useMemo } from "react";
import { Link } from "wouter";
import { Wallet, TrendingDown, TrendingUp, CalendarDays, PiggyBank, ShoppingCart, Coins, ArrowRight, Plus, GraduationCap } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, PieChart, Pie, Cell, CartesianGrid } from "recharts";
import { useFinance } from "@/lib/store";
import { summarize, formatMoney, monthName, relativeDay, toBn, bnDate, CHART_COLORS } from "@/lib/format";
import { StatCard, ProgressBar } from "@/components/ui-bits";

const moneyTooltip = (numeral: "bn" | "en") => (value: unknown, name: unknown) => [formatMoney(Number(value ?? 0), numeral), String(name ?? "")];

export default function Dashboard({ onQuickAdd }: { onQuickAdd: () => void }) {
  const { data } = useFinance();
  const numeral = data.settings.numeral;
  const s = summarize(data);
  const year = new Date().getFullYear().toString();

  const monthlyData = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 12 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (11 - i), 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      return {
        name: monthName(d.getMonth(), true),
        আয়: data.incomes.filter(x => x.date.startsWith(ym)).reduce((a, x) => a + x.amount, 0),
        খরচ: data.expenses.filter(x => x.date.startsWith(ym)).reduce((a, x) => a + x.amount, 0),
      };
    });
  }, [data]);

  const catData = useMemo(() => {
    const map = new Map<string, number>();
    data.expenses.forEach(e => map.set(e.category || "অন্যান্য", (map.get(e.category || "অন্যান্য") || 0) + e.amount));
    return Array.from(map.entries()).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 8);
  }, [data]);

  const recent = useMemo(() => {
    const items = [
      ...data.expenses.map(e => ({ kind: "খরচ" as const, label: e.item, date: e.date, amount: -e.amount, cat: e.category })),
      ...data.incomes.map(i => ({ kind: "আয়" as const, label: i.source, date: i.date, amount: i.amount, cat: i.source })),
      ...data.savings.map(x => ({ kind: "সঞ্চয়" as const, label: x.title, date: x.date, amount: -x.amount, cat: "সঞ্চয়" })),
    ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
    return items;
  }, [data]);

  const diffText = s.todayVsYesterday === 0
    ? "গতকালের সমান"
    : s.todayVsYesterday > 0
      ? `গতকালের চেয়ে ${formatMoney(s.todayVsYesterday, numeral)} বেশি`
      : `গতকালের চেয়ে ${formatMoney(-s.todayVsYesterday, numeral)} কম`;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold sm:text-[28px]">আপনার আর্থিক সারসংক্ষেপ</h2>
          <p className="mt-1 text-sm text-muted-foreground">আয়, খরচ ও সঞ্চয়ের হিসাব এক নজরে — আপডেট {relativeDay(new Date().toISOString().slice(0, 10), numeral)}</p>
        </div>
        <button onClick={onQuickAdd} className="inline-flex items-center gap-2 rounded-full bg-[var(--gold)] px-4 py-2.5 font-semibold text-[#3a2c05] shadow transition hover:opacity-90">
          <Plus className="h-4.5 w-4.5" /> নতুন হিসাব যোগ করুন
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard title="মোট হাতে থাকা টাকা" value={formatMoney(s.cashInHand, numeral)} icon={<Wallet className="h-5 w-5" />} sub={`মোট আয় ${formatMoney(s.totalIncome, numeral)}`} highlight />
        <StatCard title="আজকের মোট খরচ" value={formatMoney(s.todayExpense, numeral)} icon={<TrendingDown className="h-5 w-5" />} accent="bg-destructive" sub={diffText} />
        <StatCard title="এই মাসের মোট খরচ" value={formatMoney(s.monthExpense, numeral)} icon={<CalendarDays className="h-5 w-5" />} accent="bg-slate-500" sub={`মাসের আয় ${formatMoney(s.monthIncome, numeral)}`} />
        <StatCard title="এই বছরের মোট খরচ" value={formatMoney(s.yearExpense, numeral)} icon={<CalendarDays className="h-5 w-5" />} accent="bg-violet-600" sub={`${numeral === "bn" ? toBn(year) : year} সাল`} />
        <StatCard title="মোট আয়" value={formatMoney(s.totalIncome, numeral)} icon={<TrendingUp className="h-5 w-5" />} accent="bg-emerald-600" sub={`${numeral === "bn" ? toBn(data.incomes.length) : data.incomes.length}টি লেনদেন`} />
        <StatCard title="মোট সঞ্চয়" value={formatMoney(s.totalSavings, numeral)} icon={<PiggyBank className="h-5 w-5" />} accent="bg-amber-500" sub={`এই মাসে ${formatMoney(s.monthSavings, numeral)}`} />
        <StatCard title="কেনাকাটার জন্য প্রয়োজনীয় টাকা" value={formatMoney(s.shoppingNeeded, numeral)} icon={<ShoppingCart className="h-5 w-5" />} accent="bg-teal-600" sub={`${numeral === "bn" ? toBn(s.pendingCount) : s.pendingCount}টি জিনিস বাকি`} />
        <StatCard title="অবশিষ্ট টাকা" value={formatMoney(s.remaining, numeral)} icon={<Coins className="h-5 w-5" />} accent="bg-primary" sub="আয় − খরচ − সঞ্চয়" highlight />
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Link href="/student" className="group rounded-2xl border border-[var(--gold)]/60 bg-gradient-to-br from-amber-500/15 to-transparent p-5 shadow-sm transition hover:shadow">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-bold"><GraduationCap className="h-5 w-5 text-[var(--gold)]" /> Student Zone</h3>
            <ArrowRight className="h-4 w-4 text-muted-foreground transition group-hover:translate-x-1" />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-card/70 p-3">
              <p className="text-xs text-muted-foreground">বাকি ফি</p>
              <p className="font-bold text-destructive">{formatMoney((data.studentFees ?? []).reduce((a, f) => a + Math.max(0, f.amount - f.paidAmount), 0), numeral)}</p>
            </div>
            <div className="rounded-xl bg-card/70 p-3">
              <p className="text-xs text-muted-foreground">পরের পরীক্ষা</p>
              {(() => {
                const upcoming = (data.exams ?? []).filter(e => e.date >= new Date().toISOString().slice(0, 10)).sort((a, b) => a.date.localeCompare(b.date))[0];
                if (!upcoming) return <p className="font-bold">—</p>;
                const days = Math.round((new Date(upcoming.date + "T00:00:00").getTime() - new Date(new Date().toISOString().slice(0, 10) + "T00:00:00").getTime()) / 86400000);
                return <p className="font-bold">{upcoming.subject} · {numeral === "bn" ? toBn(days) : days} দিন</p>;
              })()}
            </div>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">কোচিং ফি, মেস বিল, পরীক্ষার তারিখ — সব দেখুন →</p>
        </Link>
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <h3 className="font-bold">আজকের হাত খরচের হিসাব</h3>
          <p className="mt-2 text-sm text-muted-foreground">আজ খরচ করেছেন <span className="font-bold text-foreground">{formatMoney(s.todayExpense, numeral)}</span> · গতকালের তুলনায় {s.todayVsYesterday > 0 ? <span className="font-semibold text-destructive">{formatMoney(s.todayVsYesterday, numeral)} বেশি</span> : s.todayVsYesterday < 0 ? <span className="font-semibold text-emerald-600">{formatMoney(-s.todayVsYesterday, numeral)} কম</span> : "সমান"}। হাতে আছে মোট <span className="font-bold text-primary">{formatMoney(s.cashInHand, numeral)}</span>।</p>
          <p className="mt-1 text-xs text-muted-foreground">তারিখ: {bnDate(new Date().toISOString().slice(0, 10), numeral)} · টিফিন, রিকশা ভাড়া, ফটোকপি — প্রতিদিনের ছোট খরচ যোগ করুন</p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm xl:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-bold">আয় বনাম খরচ (মাসিক চিত্র)</h3>
            <Link href="/yearly" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">বার্ষিক রিপোর্ট <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} tickFormatter={(v: number) => numeral === "bn" ? toBn(`${Math.round(v / 1000)}k`) : `${Math.round(v / 1000)}k`} />
                <Tooltip formatter={moneyTooltip(numeral)} contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--card)", color: "var(--foreground)" }} />
                <Legend />
                <Bar dataKey="আয়" fill="var(--chart-1)" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="খরচ" fill="var(--chart-2)" radius={[6, 6, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <h3 className="mb-3 font-bold">খরচের খাতসমূহ</h3>
          {catData.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">এখনো কোনো খরচ যোগ করা হয়নি</p>
          ) : (
            <>
              <div className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={catData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2} isAnimationActive={false}>
                      {catData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={moneyTooltip(numeral)} contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--card)", color: "var(--foreground)" }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-2 space-y-1.5">
                {catData.map((c, i) => (
                  <li key={c.name} className="flex items-center gap-2 text-sm">
                    <span className="h-3 w-3 rounded-full" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
                    <span className="flex-1 truncate">{c.name}</span>
                    <span className="font-semibold">{formatMoney(c.value, numeral)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-bold">সাম্প্রতিক কেনাকাটা ও লেনদেন</h3>
            <Link href="/expenses" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">সব দেখুন <ArrowRight className="h-4 w-4" /></Link>
          </div>
          {recent.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">কোনো লেনদেন নেই — প্রথম হিসাব যোগ করুন</p>
          ) : (
            <ul className="divide-y divide-border">
              {recent.map((r, i) => (
                <li key={i} className="flex items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{r.label}</p>
                    <p className="text-xs text-muted-foreground">{r.cat} · {relativeDay(r.date, numeral)}</p>
                  </div>
                  <span className={`font-bold ${r.amount >= 0 ? "text-emerald-600" : "text-destructive"}`}>
                    {r.amount >= 0 ? "+" : "−"}{formatMoney(Math.abs(r.amount), numeral)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-bold">ভবিষ্যৎ কেনাকাটার পরিকল্পনা</h3>
            <Link href="/plans" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">সব দেখুন <ArrowRight className="h-4 w-4" /></Link>
          </div>
          {data.plans.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">কোনো পরিকল্পনা নেই — ভবিষ্যতের জন্য লক্ষ্য ঠিক করুন</p>
          ) : (
            <ul className="space-y-4">
              {data.plans.slice(0, 4).map(p => {
                const pct = p.targetAmount > 0 ? Math.min(100, Math.round((p.savedAmount / p.targetAmount) * 100)) : 0;
                return (
                  <li key={p.id}>
                    <div className="mb-1.5 flex items-center justify-between text-sm">
                      <span className="font-medium">{p.title} <span className="text-muted-foreground">({formatMoney(p.targetAmount, numeral)})</span></span>
                      <span className="text-muted-foreground">{numeral === "bn" ? toBn(pct) : pct}% জমেছে</span>
                    </div>
                    <ProgressBar value={p.savedAmount} max={p.targetAmount} />
                  </li>
                );
              })}
            </ul>
          )}
          <div className="mt-5 rounded-xl bg-muted p-3.5 text-sm">
            <span className="font-semibold">টাকা বাঁচানোর হিসাব:</span> হাতে আছে {formatMoney(s.cashInHand, numeral)} · খরচ {formatMoney(s.totalExpense, numeral)} · সঞ্চয় {formatMoney(s.totalSavings, numeral)} · <span className="font-semibold text-primary">ব্যবহারযোগ্য অবশিষ্ট {formatMoney(s.remaining, numeral)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
