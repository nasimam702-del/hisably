import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Printer, TrendingUp, TrendingDown, PiggyBank, ShoppingCart, Coins } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";
import { useFinance } from "@/lib/store";
import { monthReport, prevMonth, formatMoney, bnMonthLabel, bnDate, todayStr, toBn, monthName } from "@/lib/format";
import { downloadCSV } from "@/lib/reports";
import { SectionTitle, StatCard } from "@/components/ui-bits";

export default function MonthlyReport() {
  const { data } = useFinance();
  const numeral = data.settings.numeral;
  const [month, setMonth] = useState(todayStr().slice(0, 7));
  const cur = useMemo(() => monthReport(data, month), [data, month]);
  const prev = useMemo(() => monthReport(data, prevMonth(month)), [data, month]);

  const shift = (n: number) => {
    const [y, m] = month.split("-").map(Number);
    const d = new Date(y, m - 1 + n, 1);
    setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  };

  const [y, mi] = month.split("-").map(Number);
  const chartData = Array.from({ length: new Date(y, mi, 0).getDate() }, (_, i) => {
    const day = `${month}-${String(i + 1).padStart(2, "0")}`;
    return {
      দিন: numeral === "bn" ? toBn(i + 1) : i + 1,
      খরচ: data.expenses.filter(e => e.date === day).reduce((a, e) => a + e.amount, 0),
    };
  });

  const diffRow = (label: string, curV: number, prevV: number, goodWhenDown = true) => {
    const diff = curV - prevV;
    const good = diff === 0 ? null : goodWhenDown ? diff < 0 : diff > 0;
    return { label, curV, prevV, diff, good };
  };

  const exportCSV = () => {
    const rows: (string | number)[][] = [
      ["Hisably — মাসিক রিপোর্ট", bnMonthLabel(month, "en")],
      [],
      ["বিবরণ", "টাকা (৳)"],
      ["মোট আয়", cur.income], ["মোট খরচ", cur.expense], ["মোট কেনাকাটা", cur.shopping], ["মোট সঞ্চয়", cur.savings], ["অবশিষ্ট টাকা", cur.remaining],
      [],
      ["আয়", "উৎস", "টাকা (৳)", "তারিখ", "বিবরণ"],
      ...cur.inc.map(i => ["আয়", i.source, i.amount, i.date, i.note ?? ""]),
      [],
      ["খরচ", "জিনিস", "ক্যাটাগরি", "টাকা (৳)", "তারিখ", "বিবরণ"],
      ...cur.exp.map(e => ["খরচ", e.item, e.category, e.amount, e.date, e.note ?? ""]),
      [],
      ["সঞ্চয়", "শিরোনাম", "টাকা (৳)", "তারিখ"],
      ...cur.sav.map(s => ["সঞ্চয়", s.title, s.amount, s.date]),
    ];
    downloadCSV(`hisably-monthly-${month}.csv`, rows);
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <SectionTitle title="মাসিক রিপোর্ট" sub="প্রতি মাসের আলাদা হিসাব ও আগের মাসের সঙ্গে তুলনা" />
        <div className="no-print flex gap-2">
          <button onClick={exportCSV} className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2.5 font-semibold shadow-sm transition hover:bg-muted"><Download className="h-4 w-4" /> Excel (CSV)</button>
          <button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 font-semibold text-primary-foreground shadow transition hover:opacity-90"><Printer className="h-4 w-4" /> PDF / প্রিন্ট</button>
        </div>
      </div>

      <div className="no-print mb-5 flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-3 shadow-sm">
        <button onClick={() => shift(-1)} className="rounded-full p-2 hover:bg-muted" aria-label="আগের মাস"><ChevronLeft className="h-5 w-5" /></button>
        <span className="text-lg font-bold">{bnMonthLabel(month, numeral)} — আমার হিসাব</span>
        <button onClick={() => shift(1)} className="rounded-full p-2 hover:bg-muted" aria-label="পরের মাস"><ChevronRight className="h-5 w-5" /></button>
      </div>

      <div className="print-area rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-5">
          <StatCard title="মোট আয়" value={formatMoney(cur.income, numeral)} icon={<TrendingUp className="h-5 w-5" />} accent="bg-emerald-600" />
          <StatCard title="মোট খরচ" value={formatMoney(cur.expense, numeral)} icon={<TrendingDown className="h-5 w-5" />} accent="bg-destructive" />
          <StatCard title="মোট কেনাকাটা" value={formatMoney(cur.shopping, numeral)} icon={<ShoppingCart className="h-5 w-5" />} accent="bg-teal-600" />
          <StatCard title="মোট সঞ্চয়" value={formatMoney(cur.savings, numeral)} icon={<PiggyBank className="h-5 w-5" />} accent="bg-amber-500" />
          <StatCard title="অবশিষ্ট টাকা" value={formatMoney(cur.remaining, numeral)} icon={<Coins className="h-5 w-5" />} sub={`${formatMoney(cur.income, numeral)} − ${formatMoney(cur.expense, numeral)} − ${formatMoney(cur.savings, numeral)}`} highlight />
        </div>

        <div className="no-print mt-5 rounded-2xl border border-border p-4">
          <h3 className="mb-3 font-bold">প্রতিদিনের খরচ — {monthName(mi - 1)}</h3>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="দিন" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(value: unknown) => [formatMoney(Number(value ?? 0), numeral), "খরচ"]} contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--card)", color: "var(--foreground)" }} />
                <Legend />
                <Bar dataKey="খরচ" fill="var(--chart-2)" radius={[6, 6, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="mt-6">
          <h3 className="mb-3 font-bold">আগের মাসের ({bnMonthLabel(prevMonth(month), numeral)}) সঙ্গে তুলনা</h3>
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="bg-muted text-left">
                  <th className="px-4 py-2.5 font-semibold">বিবরণ</th>
                  <th className="px-4 py-2.5 font-semibold">{bnMonthLabel(month, numeral, true)}</th>
                  <th className="px-4 py-2.5 font-semibold">{bnMonthLabel(prevMonth(month), numeral, true)}</th>
                  <th className="px-4 py-2.5 font-semibold">পার্থক্য</th>
                </tr>
              </thead>
              <tbody>
                {[diffRow("মোট আয়", cur.income, prev.income, false), diffRow("মোট খরচ", cur.expense, prev.expense), diffRow("মোট সঞ্চয়", cur.savings, prev.savings, false), diffRow("অবশিষ্ট টাকা", cur.remaining, prev.remaining, false)].map(r => (
                  <tr key={r.label} className="border-t border-border">
                    <td className="px-4 py-2.5 font-medium">{r.label}</td>
                    <td className="px-4 py-2.5">{formatMoney(r.curV, numeral)}</td>
                    <td className="px-4 py-2.5">{formatMoney(r.prevV, numeral)}</td>
                    <td className={`px-4 py-2.5 font-semibold ${r.diff === 0 ? "" : r.good ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"}`}>
                      {r.diff === 0 ? "—" : `${r.diff > 0 ? "+" : "−"}${formatMoney(Math.abs(r.diff), numeral)}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <div>
            <h3 className="mb-2 font-bold">এই মাসের আয়</h3>
            {cur.inc.length === 0 ? <p className="text-sm text-muted-foreground">কোনো আয় নেই</p> : (
              <ul className="space-y-1.5 text-sm">
                {cur.inc.map(i => <li key={i.id} className="flex justify-between rounded-lg bg-muted/60 px-3 py-2"><span>{i.source} <span className="text-muted-foreground">· {bnDate(i.date, numeral)}</span></span><span className="font-semibold text-emerald-600 dark:text-emerald-400">+{formatMoney(i.amount, numeral)}</span></li>)}
              </ul>
            )}
          </div>
          <div>
            <h3 className="mb-2 font-bold">এই মাসের খরচ</h3>
            {cur.exp.length === 0 ? <p className="text-sm text-muted-foreground">কোনো খরচ নেই</p> : (
              <ul className="space-y-1.5 text-sm">
                {cur.exp.map(e => <li key={e.id} className="flex justify-between rounded-lg bg-muted/60 px-3 py-2"><span>{e.item} <span className="text-muted-foreground">· {e.category}</span></span><span className="font-semibold text-destructive">−{formatMoney(e.amount, numeral)}</span></li>)}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
