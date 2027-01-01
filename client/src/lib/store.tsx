import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

export type ThemeName = "green" | "minimal" | "dark";
export type Numeral = "bn" | "en";

export interface Income { id: string; source: string; amount: number; date: string; note?: string; }
export interface Expense { id: string; item: string; category: string; amount: number; date: string; note?: string; }
export interface ShoppingItem { id: string; product: string; estPrice: number; actualPrice?: number; status: "pending" | "bought"; date?: string; category?: string; note?: string; }
export interface Plan { id: string; title: string; targetAmount: number; savedAmount: number; targetDate?: string; note?: string; }
export interface Saving { id: string; title: string; amount: number; date: string; note?: string; }
export interface Budget { id: string; category: string; month: string; limitAmount: number; }
export interface Loan { id: string; person: string; type: "given" | "taken"; amount: number; returnedAmount: number; date: string; dueDate?: string; note?: string; }
export interface Bill { id: string; name: string; amount: number; dueDate: string; paidDate?: string; status: "pending" | "paid"; note?: string; }
export interface Settings { userName: string; theme: ThemeName; numeral: Numeral; }

export interface FinanceData {
  incomes: Income[]; expenses: Expense[]; shopping: ShoppingItem[]; plans: Plan[];
  savings: Saving[]; budgets: Budget[]; loans: Loan[]; bills: Bill[]; settings: Settings;
}

const KEY = "hisably-v1";
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36);

export const EXPENSE_CATEGORIES = ["খাবার", "পড়াশোনা", "কেনাকাটা", "যাতায়াত", "বিল ও ইউটিলিটি", "স্বাস্থ্য", "বিনোদন", "পোশাক", "বাসা ভাড়া", "অন্যান্য"];
export const INCOME_SOURCES = ["বেতন", "ব্যবসা", "টিউশন", "ফ্রিল্যান্স", "উপহার", "সঞ্চয় ভাঙা", "অন্যান্য"];

const d = (offsetDays: number) => {
  const t = new Date(); t.setDate(t.getDate() - offsetDays);
  return t.toISOString().slice(0, 10);
};

function seed(): FinanceData {
  return {
    settings: { userName: "", theme: "green", numeral: "bn" },
    incomes: [
      { id: uid(), source: "বেতন", amount: 10000, date: d(26), note: "জানুয়ারি মাসের বেতন" },
      { id: uid(), source: "টিউশন", amount: 2500, date: d(12), note: "সাপ্তাহিক টিউশন" },
      { id: uid(), source: "উপহার", amount: 1000, date: d(5), note: "জন্মদিনের উপহার" },
    ],
    expenses: [
      { id: uid(), item: "খাতা", category: "পড়াশোনা", amount: 50, date: d(0), note: "২টি খাতা" },
      { id: uid(), item: "মুদি বাজার", category: "খাবার", amount: 850, date: d(0), note: "সাপ্তাহিক বাজার" },
      { id: uid(), item: "রিকশা ভাড়া", category: "যাতায়াত", amount: 120, date: d(1) },
      { id: uid(), item: "বই", category: "পড়াশোনা", amount: 450, date: d(3) },
      { id: uid(), item: "চিকিৎসা", category: "স্বাস্থ্য", amount: 600, date: d(7) },
      { id: uid(), item: "পোশাক", category: "পোশাক", amount: 1200, date: d(15) },
    ],
    shopping: [
      { id: uid(), product: "খাতা", estPrice: 50, status: "pending", category: "পড়াশোনা" },
      { id: uid(), product: "কলম", estPrice: 30, status: "pending", category: "পড়াশোনা" },
      { id: uid(), product: "ব্যাগ", estPrice: 800, actualPrice: 780, status: "bought", date: d(4), category: "পোশাক" },
      { id: uid(), product: "বই", estPrice: 250, status: "pending", category: "পড়াশোনা" },
    ],
    plans: [
      { id: uid(), title: "ল্যাপটপ কেনা", targetAmount: 60000, savedAmount: 18000, note: "বিশ্ববিদ্যালয়ের জন্য" },
      { id: uid(), title: "ঘরের আসবাবপত্র", targetAmount: 15000, savedAmount: 6000 },
    ],
    savings: [
      { id: uid(), title: "মাসিক সঞ্চয়", amount: 4000, date: d(2), note: "জানুয়ারি" },
    ],
    budgets: [
      { id: uid(), category: "খাবার", month: new Date().toISOString().slice(0, 7), limitAmount: 5000 },
      { id: uid(), category: "পড়াশোনা", month: new Date().toISOString().slice(0, 7), limitAmount: 2000 },
    ],
    loans: [
      { id: uid(), person: "রহিম", type: "given", amount: 2000, returnedAmount: 0, date: d(9), dueDate: d(-5), note: "জরুরি প্রয়োজনে" },
      { id: uid(), person: "করিম", type: "taken", amount: 1500, returnedAmount: 500, date: d(18), note: "বই কেনার জন্য" },
    ],
    bills: [
      { id: uid(), name: "বিদ্যুৎ বিল", amount: 950, dueDate: d(3), status: "pending" },
      { id: uid(), name: "ইন্টারনেট বিল", amount: 1200, dueDate: d(-2), status: "paid", paidDate: d(1) },
      { id: uid(), name: "মোবাইল রিচার্জ", amount: 300, dueDate: d(-4), status: "pending" },
    ],
  };
}

const EMPTY: FinanceData = {
  settings: { userName: "", theme: "green", numeral: "bn" },
  incomes: [], expenses: [], shopping: [], plans: [], savings: [], budgets: [], loans: [], bills: [],
};

function load(): FinanceData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return seed();
    const parsed = JSON.parse(raw) as FinanceData;
    return { ...EMPTY, ...parsed, settings: { ...EMPTY.settings, ...(parsed.settings ?? {}) } };
  } catch { return seed(); }
}

interface Ctx {
  data: FinanceData;
  update: (fn: (d: FinanceData) => FinanceData) => void;
  resetAll: () => void;
  loadImported: (d: FinanceData) => void;
}

const FinanceCtx = createContext<Ctx | null>(null);

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<FinanceData>(() => load());

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* ignore */ }
    document.documentElement.setAttribute("data-theme", data.settings.theme);
  }, [data]);

  const value = useMemo<Ctx>(() => ({
    data,
    update: (fn) => setData(prev => fn(prev)),
    resetAll: () => setData(EMPTY),
    loadImported: (d) => setData({ ...EMPTY, ...d, settings: { ...EMPTY.settings, ...(d.settings ?? {}) } }),
  }), [data]);

  return <FinanceCtx.Provider value={value}>{children}</FinanceCtx.Provider>;
}

export function useFinance() {
  const ctx = useContext(FinanceCtx);
  if (!ctx) throw new Error("useFinance must be used within FinanceProvider");
  return ctx;
}

export const newId = uid;
export { seed as createSeedData, EMPTY as emptyData };
