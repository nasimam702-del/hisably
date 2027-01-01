import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Printer, TrendingUp, TrendingDown, PiggyBank, Coins, Crown, Tag } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend, PieChart, Pie, Cell } from "recharts";
import { useFinance } from "@/lib/store";
import { yearReport, formatMoney, toBn, CHART_COLORS } from "@/lib/format";
import { downloadCSV } from "@/lib/reports";
import { SectionTitle, StatCard } from "@/components/ui-bits";

export default function YearlyReport() {
  const { data } = useFinance();
  const numeral = data.settings.numeral;
  const [year, setYear] = useState(new Date().getFullYear().toString());
  const rep = useMemo(() => yearReport(data, year), [data, year]);

  const exportCSV = () => {
    const rows: (string | number)[][] = [
      ["Hisably — বার্ষিক রিপোর্ট", year],
      [],
      ["বিবরণ", "টাকা (৳)"],
      ["বছরে মোট আয়", rep.income], ["বছরে মোট খরচ", rep.expense], ["বছরে মোট সঞ্চয়", rep.savings], ["বছরের শেষে অবশিষ্ট টাকা", rep.remaining],
      [],
      ["মাস", "আয় (৳)", "খরচ (৳)"],
      ...rep.byMonth.map(m => [m.label, m.income, m.expense]),
      [],
      ["সবচেয়ে বেশি খরচের ক্যাটাগরি", "টাকা (৳)"],
      ...rep.byCategory.map(c => [c.name, c.value]),
      [],
      ["সব লেনদেন"],
      ["ধরন", "বিবরণ", "ক্যাটাগরি/উৎস", "টাকা (৳)", "তারিখ"],
      ...data.incomes.filter(i => i.date.startsWith(year)).map(i => ["আয়", i.source, "", i.amount, i.date]),
      ...data.expenses.filter(e => e.date.startsWith(year)).map(e => ["খরচ", e.item, e.category, e.amount, e.date]),
      ...data.savings.filter(s => s.date.startsWith(year)).map(s => ["সঞ্চয়", s.title, "", s.amount, s.date]),
    ];
    downloadCSV(`hisably-yearly-${year}.csv`, rows);
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <SectionTitle title="বার্ষিক রিপোর্ট" sub="পুরো বছরের আয়, খরচ ও সঞ্চয়ের সম্পূর্ণ চিত্র" />
        <div className="no-print flex gap-2">
          <button onClick={exportCSV} className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2.5 font-semibold shadow-sm transition hover:bg-muted"><Download className="h-4 w-4" /> Excel (CSV)</button>
          <button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 font-semibold text-primary-foreground shadow transition hover:opacity-90"><Printer className="h-4 w-4" /> PDF / প্রিন্ট</button>
        </div>
      </div>

      <div className="no-print mb-5 flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-3 shadow-sm">
        <button onClick={() => setYear(String(Number(year) - 1))} className="rounded-full p-2 hover:bg-muted" aria-label="আগের বছর"><ChevronLeft className="h-5 w-5" /></button>
        <span className="text-lg font-bold">{numeral === "bn" ? toBn(year) : year} সালের রিপোর্ট</span>
        <button onClick={() => setYear(String(Number(year) + 1))} className="rounded-full p-2 hover:bg-muted" aria-label="পরের বছর"><ChevronRight className="h-5 w-5" /></button>
      </div>

      <div className="print-area rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <StatCard title="বছরে মোট আয়" value={formatMoney(rep.income, numeral)} icon={<TrendingUp className="h-5 w-5" />} accent="bg-emerald-600" />
          <StatCard title="বছরে মোট খরচ" value={formatMoney(rep.expense, numeral)} icon={<TrendingDown className="h-5 w-5" />} accent="bg-destructive" />
          <StatCard title="বছরে মোট সঞ্চয়" value={formatMoney(rep.savings, numeral)} icon={<PiggyBank className="h-5 w-5" />} accent="bg-amber-500" />
          <StatCard title="বছরের শেষে অবশিষ্ট টাকা" value={formatMoney(rep.remaining, numeral)} icon={<Coins className="h-5 w-5" />} sub="আয় − খরচ − সঞ্চয়" highlight />
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-2xl bg-amber-500/10 p-4">
            <Crown className="h-8 w-8 shrink-0 text-amber-500" />
            <div>
              <p className="text-xs font-medium text-muted-foreground">সবচেয়ে বেশি খরচের মাস</p>
              <p className="font-bold">{rep.maxMonth.label} — {formatMoney(rep.maxMonth.expense, numeral)}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl bg-primary/10 p-4">
            <Tag className="h-8 w-8 shrink-0 text-primary" />
            <div>
              <p className="text-xs font-medium text-muted-foreground">সবচেয়ে বেশি খরচের ক্যাটাগরি</p>
              <p className="font-bold">{rep.maxCategory.name} — {formatMoney(rep.maxCategory.value, numeral)}</p>
            </div>
          </div>
        </div>

        <div className="mt-5 grid gap-4 xl:grid-cols-3">
          <div className="rounded-2xl border border-border p-4 xl:col-span-2">
            <h3 className="mb-3 font-bold">মাস অনুযায়ী আয় ও খরচ</h3>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={rep.byMonth} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} tickFormatter={(v: number) => numeral === "bn" ? toBn(`${Math.round(v / 1000)}k`) : `${Math.round(v / 1000)}k`} />
                  <Tooltip formatter={(value: unknown, name: unknown) => [formatMoney(Number(value ?? 0), numeral), String(name ?? "")]} contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--card)", color: "var(--foreground)" }} />
                  <Legend />
                  <Bar dataKey="income" name="আয়" fill="var(--chart-1)" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="expense" name="খরচ" fill="var(--chart-2)" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="rounded-2xl border border-border p-4">
            <h3 className="mb-3 font-bold">ক্যাটাগরি অনুযায়ী খরচ</h3>
            {rep.byCategory.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">এই বছরে কোনো খরচ নেই</p> : (
              <>
                <div className="h-[190px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={rep.byCategory} dataKey="value" nameKey="name" innerRadius={52} outerRadius={82} paddingAngle={2} isAnimationActive={false}>
                        {rep.byCategory.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(value: unknown, name: unknown) => [formatMoney(Number(value ?? 0), numeral), String(name ?? "")]} contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--card)", color: "var(--foreground)" }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ul className="mt-2 space-y-1.5 text-sm">
                  {rep.byCategory.map((c, i) => (
                    <li key={c.name} className="flex items-center gap-2">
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
      </div>
    </div>
  );
}
