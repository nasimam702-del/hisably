import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

export type ThemeName = "green" | "minimal" | "dark";
export type Numeral = "bn" | "en";

export interface Income { id: string; source: string; amount: number; date: string; note?: string; }
export interface Expense { id: string; item: string; category: string; amount: number; date: string; note?: string; }
export interface ShoppingItem { id: string; product: string; estPrice: number; actualPrice?: number; status: "pending" | "bought"; date?: string; category?: string; note?: string; }
export interface Plan { id: string; title: string; targetAmount: number; savedAmount: number; targetDate?: string; note?: string; }
export interface BankAccount { id: string; bankName: string; accountName?: string; accountNumber?: string; balance: number; note?: string; }
export interface Saving { id: string; title: string; amount: number; date: string; note?: string; bankId?: string; bankName?: string; }
export interface Budget { id: string; category: string; month: string; limitAmount: number; }
export interface Loan { id: string; person: string; phone?: string; type: "given" | "taken"; amount: number; returnedAmount: number; date: string; dueDate?: string; note?: string; }
export interface Bill { id: string; name: string; amount: number; dueDate: string; paidDate?: string; status: "pending" | "paid"; note?: string; }
export interface StudentFee { id: string; title: string; type: "coaching" | "admission" | "exam" | "tuition" | "mess" | "other"; amount: number; paidAmount: number; dueDate: string; note?: string; }
export interface Exam { id: string; subject: string; date: string; note?: string; }
export interface Settings { userName: string; theme: ThemeName; numeral: Numeral; studentClass?: string; institution?: string; monthlyAllowance?: number; }

export interface FinanceData {
  incomes: Income[]; expenses: Expense[]; shopping: ShoppingItem[]; plans: Plan[];
  savings: Saving[]; banks: BankAccount[]; budgets: Budget[]; loans: Loan[]; bills: Bill[]; settings: Settings;
  studentFees: StudentFee[]; exams: Exam[];
}

const KEY = "hisably-v1";
const STUDENT_KEY = "hisably-student-v1";
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36);

export const EXPENSE_CATEGORIES = ["খাবার", "মেস ও টিফিন", "পড়াশোনা", "বই ও খাতা", "কোচিং ফি", "পরীক্ষার ফি", "কেনাকাটা", "যাতায়াত", "বিল ও ইউটিলিটি", "স্বাস্থ্য", "বিনোদন", "পোশাক", "বাসা ভাড়া", "মোবাইল ও ইন্টারনেট", "অন্যান্য"];
export const INCOME_SOURCES = ["হাত খরচ (বাসা থেকে)", "বাবা / মা দিয়েছে", "বৃত্তি / উপবৃত্তি", "টিউশন", "বেতন", "ব্যবসা", "ফ্রিল্যান্স", "উপহার", "সঞ্চয় ভাঙা", "অন্যান্য"];
export const STUDENT_FEE_TYPES: { id: StudentFee["type"]; label: string }[] = [
  { id: "coaching", label: "কোচিং ফি" }, { id: "admission", label: "ভর্তি ফি" }, { id: "exam", label: "পরীক্ষার ফি" },
  { id: "tuition", label: "টিউশন ফি" }, { id: "mess", label: "মেস / হোস্টেল" }, { id: "other", label: "অন্যান্য" },
];

const d = (offsetDays: number) => {
  const t = new Date(); t.setDate(t.getDate() - offsetDays);
  return t.toISOString().slice(0, 10);
};

function seed(): FinanceData {
  return {
    settings: { userName: "", theme: "green", numeral: "bn", studentClass: "দ্বাদশ শ্রেণি", institution: "", monthlyAllowance: 3000 },
    incomes: [
      { id: uid(), source: "হাত খরচ (বাসা থেকে)", amount: 3000, date: d(2), note: "এই মাসের হাত খরচ" },
      { id: uid(), source: "বৃত্তি / উপবৃত্তি", amount: 1500, date: d(20), note: "স্কুল বৃত্তি" },
      { id: uid(), source: "টিউশন", amount: 2500, date: d(12), note: "সাপ্তাহিক টিউশন" },
      { id: uid(), source: "উপহার", amount: 1000, date: d(5), note: "জন্মদিনের উপহার" },
    ],
    expenses: [
      { id: uid(), item: "খাতা", category: "পড়াশোনা", amount: 50, date: d(0), note: "২টি খাতা" },
      { id: uid(), item: "মেসের টিফিন", category: "মেস ও টিফিন", amount: 150, date: d(0), note: "দুপুরের টিফিন" },
      { id: uid(), item: "ফটোকপি / প্রিন্ট", category: "বই ও খাতা", amount: 80, date: d(0), note: "নোটের প্রিন্ট" },
      { id: uid(), item: "মুদি বাজার", category: "খাবার", amount: 850, date: d(1), note: "সাপ্তাহিক বাজার" },
      { id: uid(), item: "রিকশা ভাড়া", category: "যাতায়াত", amount: 120, date: d(1) },
      { id: uid(), item: "বই", category: "বই ও খাতা", amount: 450, date: d(3) },
      { id: uid(), item: "চিকিৎসা", category: "স্বাস্থ্য", amount: 600, date: d(7) },
      { id: uid(), item: "পোশাক", category: "পোশাক", amount: 1200, date: d(15) },
      { id: uid(), item: "মোবাইল রিচার্জ", category: "মোবাইল ও ইন্টারনেট", amount: 200, date: d(6) },
    ],
    shopping: [
      { id: uid(), product: "খাতা", estPrice: 50, status: "pending", category: "পড়াশোনা" },
      { id: uid(), product: "কলম", estPrice: 30, status: "pending", category: "পড়াশোনা" },
      { id: uid(), product: "গাইড বই (পদার্থ)", estPrice: 650, status: "pending", category: "বই ও খাতা" },
      { id: uid(), product: "ক্যালকুলেটর", estPrice: 850, status: "pending", category: "পড়াশোনা" },
      { id: uid(), product: "ব্যাগ", estPrice: 800, actualPrice: 780, status: "bought", date: d(4), category: "পোশাক" },
      { id: uid(), product: "বই", estPrice: 250, status: "pending", category: "পড়াশোনা" },
    ],
    plans: [
      { id: uid(), title: "ল্যাপটপ কেনা", targetAmount: 60000, savedAmount: 8000, note: "পড়াশোনা ও টিউশনের জন্য" },
      { id: uid(), title: "ভর্তি পরীক্ষার প্রস্তুতি বই", targetAmount: 5000, savedAmount: 1500 },
    ],
    savings: [
      { id: uid(), title: "মাসিক সঞ্চয়", amount: 1000, date: d(2), note: "হাত খরচ থেকে জমানো", bankName: "বাংলাদেশ ব্যাংক" },
    ],
    banks: [
      { id: uid(), bankName: "বাংলাদেশ ব্যাংক", accountName: "", accountNumber: "", balance: 1000, note: "সঞ্চয়ের টাকা এখানে রাখা" },
    ],
    budgets: [
      { id: uid(), category: "খাবার", month: new Date().toISOString().slice(0, 7), limitAmount: 2500 },
      { id: uid(), category: "মেস ও টিফিন", month: new Date().toISOString().slice(0, 7), limitAmount: 1500 },
      { id: uid(), category: "পড়াশোনা", month: new Date().toISOString().slice(0, 7), limitAmount: 2000 },
      { id: uid(), category: "বই ও খাতা", month: new Date().toISOString().slice(0, 7), limitAmount: 1500 },
    ],
    loans: [
      { id: uid(), person: "রাফি আহমেদ", phone: "01711-000123", type: "given", amount: 1500, returnedAmount: 500, date: d(12), note: "বই কেনার জন্য নিয়েছিল" },
      { id: uid(), person: "তানভীর হাসান", phone: "01812-000456", type: "taken", amount: 1000, returnedAmount: 0, date: d(1), note: "জরুরি প্রয়োজনে নেওয়া" },
    ],
    bills: [
      { id: uid(), name: "মেস বিল", amount: 2500, dueDate: d(5), status: "pending" },
      { id: uid(), name: "বিদ্যুৎ বিল", amount: 450, dueDate: d(3), status: "pending" },
      { id: uid(), name: "ইন্টারনেট বিল", amount: 1200, dueDate: d(-2), status: "paid", paidDate: d(1) },
      { id: uid(), name: "মোবাইল রিচার্জ", amount: 300, dueDate: d(-4), status: "pending" },
    ],
    studentFees: [
      { id: uid(), title: "পদার্থ কোচিং — জানুয়ারি", type: "coaching", amount: 2000, paidAmount: 1000, dueDate: d(-3), note: "বাকি ১০০০ টাকা দিতে হবে" },
      { id: uid(), title: "ফর্ম পূরণ ফি", type: "exam", amount: 800, paidAmount: 0, dueDate: d(-7), note: "অফিসে জমা দিতে হবে" },
      { id: uid(), title: "গণিত টিউশন", type: "tuition", amount: 1500, paidAmount: 1500, dueDate: d(10), note: "এই মাসের টিউশন ফি" },
      { id: uid(), title: "মেস সিট ভাড়া", type: "mess", amount: 2500, paidAmount: 0, dueDate: d(-5) },
    ],
    exams: [
      { id: uid(), subject: "গণিত — প্রথম পত্র", date: d(-14), note: "সকাল ১০টা" },
      { id: uid(), subject: "পদার্থবিজ্ঞান", date: d(-21), note: "সকাল ১০টা" },
      { id: uid(), subject: "বাংলা — দ্বিতীয় পত্র", date: d(-28) },
    ],
  };
}

const EMPTY: FinanceData = {
  settings: { userName: "", theme: "green", numeral: "bn" },
  incomes: [], expenses: [], shopping: [], plans: [], savings: [], banks: [], budgets: [], loans: [], bills: [], studentFees: [], exams: [],
};

function load(): FinanceData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return seed();
    const parsed = JSON.parse(raw) as FinanceData;
    const alreadyMigrated = !!localStorage.getItem(STUDENT_KEY);
    const needsStudentSeed = !alreadyMigrated;
    if (needsStudentSeed) { try { localStorage.setItem(STUDENT_KEY, "1"); } catch { /* ignore */ } }
    const seedData = needsStudentSeed ? seed() : null;
    return {
      ...EMPTY, ...parsed,
      settings: { ...EMPTY.settings, ...(seedData ? { studentClass: seedData.settings.studentClass, monthlyAllowance: seedData.settings.monthlyAllowance } : {}), ...(parsed.settings ?? {}) },
      studentFees: needsStudentSeed && (!parsed.studentFees || parsed.studentFees.length === 0) ? seedData?.studentFees ?? [] : parsed.studentFees ?? [],
      exams: needsStudentSeed && (!parsed.exams || parsed.exams.length === 0) ? seedData?.exams ?? [] : parsed.exams ?? [],
      banks: parsed.banks ?? [],
    };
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
    loadImported: (d) => { try { localStorage.setItem(STUDENT_KEY, "1"); } catch { /* ignore */ } setData({ ...EMPTY, ...d, settings: { ...EMPTY.settings, ...(d.settings ?? {}) }, studentFees: d.studentFees ?? [], exams: d.exams ?? [], banks: d.banks ?? [] }); },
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
