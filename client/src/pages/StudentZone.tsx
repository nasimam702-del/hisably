import { useMemo, useState } from "react";
import { GraduationCap, Plus, Pencil, Trash2, Wallet, BookOpen, CalendarClock, ClipboardList, Banknote, UtensilsCrossed, Bus, Smartphone, Check, AlertTriangle, Clock } from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";
import { useFinance, newId, STUDENT_FEE_TYPES, type StudentFee, type Exam } from "@/lib/store";
import { formatMoney, bnDate, todayStr, num, toBn, summarize } from "@/lib/format";
import { Field, Modal, ConfirmModal, SectionTitle, EmptyState, ProgressBar, inputCls } from "@/components/ui-bits";
import { cn } from "@/lib/utils";

const blankFee = (): StudentFee => ({ id: "", title: "", type: "coaching", amount: 0, paidAmount: 0, dueDate: todayStr(), note: "" });
const blankExam = (): Exam => ({ id: "", subject: "", date: todayStr(), note: "" });

const TYPE_ICON: Record<StudentFee["type"], React.ReactNode> = {
  coaching: <GraduationCap className="h-5 w-5" />,
  admission: <ClipboardList className="h-5 w-5" />,
  exam: <BookOpen className="h-5 w-5" />,
  tuition: <BookOpen className="h-5 w-5" />,
  mess: <UtensilsCrossed className="h-5 w-5" />,
  other: <Wallet className="h-5 w-5" />,
};

function daysUntil(iso: string): number {
  const a = new Date(todayStr() + "T00:00:00").getTime();
  const b = new Date(iso + "T00:00:00").getTime();
  return Math.round((b - a) / 86400000);
}

export default function StudentZone() {
  const { data, update } = useFinance();
  const numeral = data.settings.numeral;
  const s = summarize(data);
  const today = todayStr();
  const [feeForm, setFeeForm] = useState<StudentFee | null>(null);
  const [examForm, setExamForm] = useState<Exam | null>(null);
  const [delFeeId, setDelFeeId] = useState<string | null>(null);
  const [delExamId, setDelExamId] = useState<string | null>(null);
  const [payFor, setPayFor] = useState<StudentFee | null>(null);
  const [payAmt, setPayAmt] = useState("");

  const fees = data.studentFees ?? [];
  const exams = data.exams ?? [];
  const feeDueTotal = fees.reduce((a, f) => a + Math.max(0, f.amount - f.paidAmount), 0);
  const feePaidTotal = fees.reduce((a, f) => a + f.paidAmount, 0);
  const allowance = data.settings.monthlyAllowance ?? 0;

  const upcomingExams = useMemo(() => exams.filter(e => e.date >= today).sort((a, b) => a.date.localeCompare(b.date)), [exams, today]);
  const nextExam = upcomingExams[0];
  const studyExpense = data.expenses.filter(e => ["পড়াশোনা", "বই ও খাতা", "কোচিং ফি", "পরীক্ষার ফি"].includes(e.category)).reduce((a, e) => a + e.amount, 0);
  const messExpense = data.expenses.filter(e => e.category === "মেস ও টিফিন" || e.category === "খাবার").reduce((a, e) => a + e.amount, 0);
  const transportExpense = data.expenses.filter(e => e.category === "যাতায়াত").reduce((a, e) => a + e.amount, 0);
  const mobileExpense = data.expenses.filter(e => e.category === "মোবাইল ও ইন্টারনেট").reduce((a, e) => a + e.amount, 0);
  const studyNeeds = data.shopping.filter(x => x.status === "pending" && ["পড়াশোনা", "বই ও খাতা"].includes(x.category ?? ""));

  const saveFee = () => {
    if (!feeForm || !feeForm.title.trim() || !(feeForm.amount > 0)) { toast.error("ফির নাম ও সঠিক টাকার পরিমাণ দিন"); return; }
    if (feeForm.paidAmount > feeForm.amount) { toast.error("পরিশোধিত টাকা মোট ফির চেয়ে বেশি হতে পারে না"); return; }
    update(d => {
      const exists = d.studentFees.some(x => x.id === feeForm.id);
      return { ...d, studentFees: exists ? d.studentFees.map(x => x.id === feeForm.id ? feeForm : x) : [...d.studentFees, { ...feeForm, id: newId() }] };
    });
    toast.success("ফির হিসাব সংরক্ষণ হয়েছে");
    setFeeForm(null);
  };

  const payFee = () => {
    if (!payFor) return;
    const amt = num(payAmt);
    const remaining = payFor.amount - payFor.paidAmount;
    if (!(amt > 0) || amt > remaining) { toast.error(`সর্বোচ্চ ${formatMoney(remaining, numeral)} পর্যন্ত পরিশোধ করা যাবে`); return; }
    update(d => ({
      ...d,
      studentFees: d.studentFees.map(x => x.id === payFor.id ? { ...x, paidAmount: x.paidAmount + amt } : x),
      expenses: [...d.expenses, { id: newId(), item: payFor.title, category: payFor.type === "mess" ? "মেস ও টিফিন" : payFor.type === "coaching" ? "কোচিং ফি" : payFor.type === "exam" ? "পরীক্ষার ফি" : "পড়াশোনা", amount: amt, date: todayStr(), note: "ফি পরিশোধ" }],
    }));
    toast.success("ফি পরিশোধ হয়েছে! খরচের হিসাবেও যোগ হয়েছে");
    setPayFor(null); setPayAmt("");
  };

  const saveExam = () => {
    if (!examForm || !examForm.subject.trim()) { toast.error("বিষয়ের নাম দিন"); return; }
    update(d => {
      const exists = d.exams.some(x => x.id === examForm.id);
      return { ...d, exams: exists ? d.exams.map(x => x.id === examForm.id ? examForm : x) : [...d.exams, { ...examForm, id: newId() }] };
    });
    toast.success("পরীক্ষার তারিখ সংরক্ষণ হয়েছে");
    setExamForm(null);
  };

  const removeFee = (id: string) => { update(d => ({ ...d, studentFees: d.studentFees.filter(x => x.id !== id) })); toast.success("মুছে ফেলা হয়েছে"); };
  const removeExam = (id: string) => { update(d => ({ ...d, exams: d.exams.filter(x => x.id !== id) })); toast.success("মুছে ফেলা হয়েছে"); };

  const sortedFees = [...fees].sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <SectionTitle title="🎓 Student Zone" sub={`${data.settings.studentClass || "Student"}${data.settings.institution ? ` · ${data.settings.institution}` : ""} — হাত খরচ, ফি, মেস ও পরীক্ষা সব এক জায়গায়`} />
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Wallet className="h-4 w-4 text-emerald-600" /> হাতে থাকা টাকা</p>
          <p className="mt-1 text-xl font-bold">{formatMoney(s.cashInHand, numeral)}</p>
          <p className="text-xs text-muted-foreground">এই মাসের হাত খরচ পেয়েছেন: {formatMoney(allowance, numeral)}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Banknote className="h-4 w-4 text-destructive" /> বাকি ফি</p>
          <p className="mt-1 text-xl font-bold text-destructive">{formatMoney(feeDueTotal, numeral)}</p>
          <p className="text-xs text-muted-foreground">পরিশোধ করেছেন: {formatMoney(feePaidTotal, numeral)}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><BookOpen className="h-4 w-4 text-primary" /> পড়াশোনার খরচ (মোট)</p>
          <p className="mt-1 text-xl font-bold">{formatMoney(studyExpense, numeral)}</p>
          <p className="text-xs text-muted-foreground">বই, খাতা, কোচিং, পরীক্ষার ফি</p>
        </div>
        <div className="rounded-2xl border border-amber-500/50 bg-amber-500/10 p-4 shadow-sm">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><CalendarClock className="h-4 w-4 text-amber-600" /> পরের পরীক্ষা</p>
          {nextExam ? (
            <>
              <p className="mt-1 truncate text-xl font-bold">{nextExam.subject}</p>
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">{bnDate(nextExam.date, numeral)} · আর {numeral === "bn" ? toBn(daysUntil(nextExam.date)) : daysUntil(nextExam.date)} দিন বাকি</p>
            </>
          ) : <p className="mt-1 text-sm text-muted-foreground">কোনো পরীক্ষার তারিখ নেই</p>}
        </div>
      </div>

      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "মেস ও খাবার খরচ", value: messExpense, icon: <UtensilsCrossed className="h-5 w-5" /> },
          { label: "যাতায়াত খরচ", value: transportExpense, icon: <Bus className="h-5 w-5" /> },
          { label: "মোবাইল ও ইন্টারনেট", value: mobileExpense, icon: <Smartphone className="h-5 w-5" /> },
          { label: "পড়াশোনার জিনিস কিনতে লাগবে", value: studyNeeds.reduce((a, x) => a + x.estPrice, 0), icon: <BookOpen className="h-5 w-5" /> },
        ].map(c => (
          <div key={c.label} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">{c.icon}</div>
            <div className="min-w-0">
              <p className="truncate text-xs text-muted-foreground">{c.label}</p>
              <p className="font-bold">{formatMoney(c.value, numeral)}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-bold">কোচিং, ভর্তি ও পরীক্ষার ফি</h3>
        <button onClick={() => setFeeForm(blankFee())} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 font-semibold text-primary-foreground shadow transition hover:opacity-90"><Plus className="h-4.5 w-4.5" /> নতুন ফি যোগ করুন</button>
      </div>
      {sortedFees.length === 0 ? (
        <EmptyState icon={<GraduationCap className="h-12 w-12" />} text="কোনো ফির হিসাব নেই" hint="কোচিং ফি, ভর্তি ফি, পরীক্ষার ফি যোগ করুন" />
      ) : (
        <div className="mb-8 overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          {sortedFees.map(f => {
            const remaining = f.amount - f.paidAmount;
            const settled = remaining <= 0;
            const overdue = !settled && f.dueDate < today;
            const pct = f.amount > 0 ? Math.min(100, Math.round((f.paidAmount / f.amount) * 100)) : 0;
            const typeLabel = STUDENT_FEE_TYPES.find(t => t.id === f.type)?.label ?? "অন্যান্য";
            return (
              <div key={f.id} className={cn("border-b border-border px-4 py-4 last:border-b-0", overdue && "bg-destructive/5")}>
                <div className="flex items-start gap-3">
                  <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", settled ? "bg-emerald-600/10 text-emerald-600" : "bg-primary/10 text-primary")}>{TYPE_ICON[f.type]}</div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{f.title} <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-secondary-foreground">{typeLabel}</span></p>
                    <p className={cn("text-xs", overdue ? "font-semibold text-destructive" : "text-muted-foreground")}>
                      শেষ তারিখ: {bnDate(f.dueDate, numeral)}{overdue ? " — মেয়াদ উত্তীর্ণ!" : ""}{f.note ? ` · ${f.note}` : ""}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <ProgressBar value={f.paidAmount} max={f.amount} color={settled ? "#059669" : undefined} />
                      <span className="shrink-0 text-xs font-semibold">{numeral === "bn" ? toBn(pct) : pct}%</span>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className={cn("font-bold", settled ? "text-emerald-600 dark:text-emerald-400" : "text-destructive")}>{settled ? "পরিশোধিত ✓" : `বাকি ${formatMoney(remaining, numeral)}`}</p>
                    <p className="text-xs text-muted-foreground">মোট {formatMoney(f.amount, numeral)} · দিয়েছেন {formatMoney(f.paidAmount, numeral)}</p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 pl-[52px]">
                  {!settled && <button onClick={() => { setPayFor(f); setPayAmt(String(remaining)); }} className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:opacity-90"><Check className="h-3.5 w-3.5" /> ফি পরিশোধ করুন</button>}
                  <button onClick={() => setFeeForm(f)} className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-1.5 text-xs font-semibold transition hover:bg-muted"><Pencil className="h-3.5 w-3.5" /> সম্পাদনা</button>
                  <button onClick={() => setDelFeeId(f.id)} className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-1.5 text-xs font-semibold text-destructive transition hover:bg-destructive/10"><Trash2 className="h-3.5 w-3.5" /> মুছুন</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-bold">পরীক্ষার তারিখ ও কাউন্টডাউন</h3>
        <button onClick={() => setExamForm(blankExam())} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 font-semibold text-primary-foreground shadow transition hover:opacity-90"><Plus className="h-4.5 w-4.5" /> পরীক্ষা যোগ করুন</button>
      </div>
      {exams.length === 0 ? (
        <EmptyState icon={<CalendarClock className="h-12 w-12" />} text="কোনো পরীক্ষার তারিখ নেই" hint="বিষয় ও তারিখ যোগ করলেই কাউন্টডাউন দেখা যাবে" />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[...exams].sort((a, b) => a.date.localeCompare(b.date)).map(e => {
            const days = daysUntil(e.date);
            const past = days < 0;
            return (
              <div key={e.id} className={cn("rounded-2xl border p-4 shadow-sm", past ? "border-border bg-muted/50" : days <= 3 ? "border-amber-500/60 bg-amber-500/10" : "border-border bg-card")}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-bold">{e.subject}</p>
                    <p className="text-sm text-muted-foreground">{bnDate(e.date, numeral)}{e.note ? ` · ${e.note}` : ""}</p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button onClick={() => setExamForm(e)} className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground" aria-label="সম্পাদনা"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => setDelExamId(e.id)} className="rounded-lg p-2 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive" aria-label="মুছুন"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
                <p className={cn("mt-2 text-sm font-bold", past ? "text-muted-foreground" : days <= 3 ? "text-amber-600 dark:text-amber-400" : "text-primary")}>
                  {past ? `শেষ হয়েছে (${numeral === "bn" ? toBn(-days) : -days} দিন আগে)` : days === 0 ? "আজই পরীক্ষা! শুভকামনা 🎯" : `আর ${numeral === "bn" ? toBn(days) : days} দিন বাকি`}
                </p>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-sm">
        <h3 className="mb-2 flex items-center gap-2 font-bold"><BookOpen className="h-5 w-5 text-primary" /> পড়াশোনার জিনিসপত্র — কেনাকাটার তালিকা থেকে</h3>
        {studyNeeds.length === 0 ? <p className="text-sm text-muted-foreground">পড়াশোনার কোনো জিনিস বাকি নেই।</p> : (
          <ul className="space-y-1.5 text-sm">
            {studyNeeds.map(x => <li key={x.id} className="flex justify-between rounded-lg bg-muted/60 px-3 py-2"><span>{x.product}</span><span className="font-semibold">{formatMoney(x.estPrice, numeral)}</span></li>)}
          </ul>
        )}
        <Link href="/shopping" className="mt-3 inline-block text-sm font-semibold text-primary hover:underline">কেনাকাটার তালিকায় যান →</Link>
      </div>

      <Modal open={!!feeForm} onClose={() => setFeeForm(null)} title={feeForm?.id ? "ফি সম্পাদনা করুন" : "নতুন ফি যোগ করুন"}>
        {feeForm && (
          <div className="space-y-4">
            <Field label="ফির নাম *"><input value={feeForm.title} onChange={e => setFeeForm({ ...feeForm, title: e.target.value })} placeholder="যেমন: পদার্থ কোচিং — জানুয়ারি" className={inputCls} /></Field>
            <Field label="ফির ধরন">
              <select value={feeForm.type} onChange={e => setFeeForm({ ...feeForm, type: e.target.value as StudentFee["type"] })} className={inputCls}>
                {STUDENT_FEE_TYPES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="মোট ফি (৳) *"><input type="number" min="0" step="any" value={feeForm.amount || ""} onChange={e => setFeeForm({ ...feeForm, amount: num(e.target.value) })} placeholder="২০০০" className={inputCls} /></Field>
              <Field label="পরিশোধিত (৳)"><input type="number" min="0" step="any" value={feeForm.paidAmount || ""} onChange={e => setFeeForm({ ...feeForm, paidAmount: num(e.target.value) })} placeholder="০" className={inputCls} /></Field>
            </div>
            <Field label="শেষ তারিখ"><input type="date" value={feeForm.dueDate} onChange={e => setFeeForm({ ...feeForm, dueDate: e.target.value })} className={inputCls} /></Field>
            <Field label="বিবরণ"><input value={feeForm.note ?? ""} onChange={e => setFeeForm({ ...feeForm, note: e.target.value })} placeholder="যেমন: অফিসে জমা দিতে হবে" className={inputCls} /></Field>
            <button onClick={saveFee} className="w-full rounded-xl bg-primary py-3 font-semibold text-primary-foreground transition hover:opacity-90">সংরক্ষণ করুন</button>
          </div>
        )}
      </Modal>

      <Modal open={!!payFor} onClose={() => setPayFor(null)} title="ফি পরিশোধ করুন">
        {payFor && (
          <div className="space-y-4">
            <p className="text-[15px]"><span className="font-bold">{payFor.title}</span> — বাকি আছে {formatMoney(payFor.amount - payFor.paidAmount, numeral)}</p>
            <Field label="এবার কত টাকা দেবেন (৳)"><input type="number" min="0" step="any" value={payAmt} onChange={e => setPayAmt(e.target.value)} placeholder="যেমন: ১০০০" className={inputCls} /></Field>
            <p className="text-xs text-muted-foreground">পরিশোধ করলে টাকাটি স্বয়ংক্রিয়ভাবে দৈনিক খরচে যোগ হয়ে যাবে।</p>
            <button onClick={payFee} className="w-full rounded-xl bg-emerald-600 py-3 font-semibold text-white transition hover:opacity-90">পরিশোধ নিশ্চিত করুন</button>
          </div>
        )}
      </Modal>

      <Modal open={!!examForm} onClose={() => setExamForm(null)} title={examForm?.id ? "পরীক্ষা সম্পাদনা করুন" : "নতুন পরীক্ষা যোগ করুন"}>
        {examForm && (
          <div className="space-y-4">
            <Field label="বিষয় *"><input value={examForm.subject} onChange={e => setExamForm({ ...examForm, subject: e.target.value })} placeholder="যেমন: গণিত — প্রথম পত্র" className={inputCls} /></Field>
            <Field label="পরীক্ষার তারিখ"><input type="date" value={examForm.date} onChange={e => setExamForm({ ...examForm, date: e.target.value })} className={inputCls} /></Field>
            <Field label="বিবরণ"><input value={examForm.note ?? ""} onChange={e => setExamForm({ ...examForm, note: e.target.value })} placeholder="যেমন: সকাল ১০টা" className={inputCls} /></Field>
            <button onClick={saveExam} className="w-full rounded-xl bg-primary py-3 font-semibold text-primary-foreground transition hover:opacity-90">সংরক্ষণ করুন</button>
          </div>
        )}
      </Modal>
      <ConfirmModal open={!!delFeeId} onClose={() => setDelFeeId(null)} onConfirm={() => delFeeId && removeFee(delFeeId)} title="ফির হিসাব মুছে ফেলবেন?" message="এই ফির হিসাব স্থায়ীভাবে মুছে যাবে।" />
      <ConfirmModal open={!!delExamId} onClose={() => setDelExamId(null)} onConfirm={() => delExamId && removeExam(delExamId)} title="পরীক্ষা মুছে ফেলবেন?" message="এই পরীক্ষার তারিখ মুছে যাবে।" />
    </div>
  );
}
