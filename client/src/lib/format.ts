import type { FinanceData } from "./store";

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
export function toBn(str: string | number): string {
  return String(str).replace(/[0-9]/g, c => BN_DIGITS[Number(c)]);
}

export function formatMoney(n: number, numeral: "bn" | "en" = "bn", withSymbol = true): string {
  const abs = Math.abs(Math.round(n));
  const grouped = abs.toLocaleString("en-IN");
  const body = numeral === "bn" ? toBn(grouped) : grouped;
  const sign = n < 0 ? "-" : "";
  return withSymbol ? `${sign}৳ ${body}` : `${sign}${body}`;
}

export function num(n: number | string): number {
  const v = typeof n === "number" ? n : parseFloat(String(n).replace(/[০-৯]/g, c => String(BN_DIGITS.indexOf(c))));
  return Number.isFinite(v) ? v : 0;
}

const BN_MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
const BN_MONTHS_SHORT = ["জানু", "ফেব", "মার", "এপ্রি", "মে", "জুন", "জুলা", "আগ", "সেপ্ট", "অক্টো", "নভে", "ডিসে"];
const BN_WEEKDAYS = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"];

export function bnDate(iso: string, numeral: "bn" | "en" = "bn"): string {
  if (!iso) return "—";
  const dt = new Date(iso + "T00:00:00");
  if (Number.isNaN(dt.getTime())) return iso;
  const s = `${dt.getDate()} ${BN_MONTHS[dt.getMonth()]}, ${dt.getFullYear()}`;
  return numeral === "bn" ? toBn(s) : s;
}

export function bnMonthLabel(ym: string, numeral: "bn" | "en" = "bn", short = false): string {
  const [y, m] = ym.split("-").map(Number);
  const s = `${short ? BN_MONTHS_SHORT[m - 1] : BN_MONTHS[m - 1]} ${y}`;
  return numeral === "bn" ? toBn(s) : s;
}

export function todayStr(): string {
  const t = new Date();
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
}

export function monthStrOf(iso: string): string { return iso ? iso.slice(0, 7) : ""; }
export function yearStrOf(iso: string): string { return iso ? iso.slice(0, 4) : ""; }

export function monthName(idx: number, short = false): string {
  return short ? BN_MONTHS_SHORT[idx] : BN_MONTHS[idx];
}

export function weekdayBn(iso: string): string {
  const dt = new Date(iso + "T00:00:00");
  return Number.isNaN(dt.getTime()) ? "" : BN_WEEKDAYS[dt.getDay()];
}

export function relativeDay(iso: string, numeral: "bn" | "en" = "bn"): string {
  const today = todayStr();
  const y = new Date(); y.setDate(y.getDate() - 1);
  const yStr = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, "0")}-${String(y.getDate()).padStart(2, "0")}`;
  if (iso === today) return numeral === "bn" ? "আজ" : "Today";
  if (iso === yStr) return numeral === "bn" ? "গতকাল" : "Yesterday";
  return bnDate(iso, numeral);
}

export interface Summary {
  totalIncome: number; totalExpense: number; totalSavings: number;
  remaining: number; cashInHand: number;
  todayExpense: number; yesterdayExpense: number; todayVsYesterday: number;
  monthExpense: number; yearExpense: number; monthIncome: number; monthSavings: number;
  shoppingNeeded: number; shoppingBoughtCost: number; pendingCount: number; boughtCount: number;
}

export function summarize(data: FinanceData): Summary {
  const sum = (arr: { amount: number }[]) => arr.reduce((a, x) => a + (x.amount || 0), 0);
  const today = todayStr();
  const y = new Date(); y.setDate(y.getDate() - 1);
  const yStr = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, "0")}-${String(y.getDate()).padStart(2, "0")}`;
  const thisMonth = today.slice(0, 7);
  const thisYear = today.slice(0, 4);

  const totalIncome = sum(data.incomes);
  const totalExpense = sum(data.expenses);
  const totalSavings = sum(data.savings);
  const todayExpense = sum(data.expenses.filter(e => e.date === today));
  const yesterdayExpense = sum(data.expenses.filter(e => e.date === yStr));
  const pending = data.shopping.filter(s => s.status === "pending");
  const bought = data.shopping.filter(s => s.status === "bought");

  return {
    totalIncome, totalExpense, totalSavings,
    remaining: totalIncome - totalExpense - totalSavings,
    cashInHand: totalIncome - totalExpense,
    todayExpense, yesterdayExpense, todayVsYesterday: todayExpense - yesterdayExpense,
    monthExpense: sum(data.expenses.filter(e => monthStrOf(e.date) === thisMonth)),
    yearExpense: sum(data.expenses.filter(e => yearStrOf(e.date) === thisYear)),
    monthIncome: sum(data.incomes.filter(i => monthStrOf(i.date) === thisMonth)),
    monthSavings: sum(data.savings.filter(s => monthStrOf(s.date) === thisMonth)),
    shoppingNeeded: pending.reduce((a, s) => a + (s.estPrice || 0), 0),
    shoppingBoughtCost: bought.reduce((a, s) => a + (s.actualPrice ?? s.estPrice ?? 0), 0),
    pendingCount: pending.length, boughtCount: bought.length,
  };
}

export function monthReport(data: FinanceData, ym: string) {
  const inc = data.incomes.filter(i => monthStrOf(i.date) === ym);
  const exp = data.expenses.filter(e => monthStrOf(e.date) === ym);
  const sav = data.savings.filter(s => monthStrOf(s.date) === ym);
  const shop = data.shopping.filter(s => s.date && monthStrOf(s.date) === ym && s.status === "bought");
  const income = inc.reduce((a, x) => a + x.amount, 0);
  const expense = exp.reduce((a, x) => a + x.amount, 0);
  const savings = sav.reduce((a, x) => a + x.amount, 0);
  const shopping = shop.reduce((a, x) => a + (x.actualPrice ?? x.estPrice ?? 0), 0);
  return { income, expense, savings, shopping, remaining: income - expense - savings, inc, exp, sav, shop };
}

export function prevMonth(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function yearReport(data: FinanceData, year: string) {
  const inc = data.incomes.filter(i => yearStrOf(i.date) === year);
  const exp = data.expenses.filter(e => yearStrOf(e.date) === year);
  const sav = data.savings.filter(s => yearStrOf(s.date) === year);
  const income = inc.reduce((a, x) => a + x.amount, 0);
  const expense = exp.reduce((a, x) => a + x.amount, 0);
  const savings = sav.reduce((a, x) => a + x.amount, 0);

  const byMonth = Array.from({ length: 12 }, (_, i) => {
    const ym = `${year}-${String(i + 1).padStart(2, "0")}`;
    return { month: i, label: monthName(i, true), expense: exp.filter(e => monthStrOf(e.date) === ym).reduce((a, x) => a + x.amount, 0), income: inc.filter(x => monthStrOf(x.date) === ym).reduce((a, x) => a + x.amount, 0) };
  });
  const maxMonth = byMonth.reduce((best, cur) => (cur.expense > best.expense ? cur : best), byMonth[0]);

  const catMap = new Map<string, number>();
  exp.forEach(e => catMap.set(e.category || "অন্যান্য", (catMap.get(e.category || "অন্যান্য") || 0) + e.amount));
  const byCategory = Array.from(catMap.entries()).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  const maxCategory = byCategory[0] ?? { name: "—", value: 0 };

  return { income, expense, savings, remaining: income - expense - savings, byMonth, maxMonth, byCategory, maxCategory };
}

export const CHART_COLORS = ["#1e7a46", "#d9a441", "#3aa0e0", "#e5534b", "#7c6bd9", "#e07b39", "#0aa27a", "#8a9ba8", "#c04b8a", "#5b8c7a"];
