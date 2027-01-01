import { useMemo, useState } from "react";
import { Plus, Pencil, Trash2, Gauge, ChevronLeft, ChevronRight, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { useFinance, newId, EXPENSE_CATEGORIES, type Budget } from "@/lib/store";
import { formatMoney, bnMonthLabel, todayStr, num, toBn } from "@/lib/format";
import { Field, Modal, ConfirmModal, SectionTitle, EmptyState, ProgressBar, inputCls } from "@/components/ui-bits";

const blank = (month: string): Budget => ({ id: "", category: "খাবার", month, limitAmount: 0 });

export default function BudgetPage() {
  const { data, update } = useFinance();
  const numeral = data.settings.numeral;
  const [month, setMonth] = useState(todayStr().slice(0, 7));
  const [form, setForm] = useState<Budget | null>(null);
  const [delId, setDelId] = useState<string | null>(null);

  const rows = useMemo(() => {
    return data.budgets.filter(b => b.month === month).map(b => {
      const spent = data.expenses.filter(e => e.date.startsWith(month) && e.category === b.category).reduce((a, e) => a + e.amount, 0);
      const pct = b.limitAmount > 0 ? Math.round((spent / b.limitAmount) * 100) : 0;
      return { budget: b, spent, pct, over: spent > b.limitAmount };
    });
  }, [data, month]);

  const shift = (n: number) => {
    const [y, m] = month.split("-").map(Number);
    const d = new Date(y, m - 1 + n, 1);
    setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  };

  const save = () => {
    if (!form || !(form.limitAmount > 0)) { toast.error("সঠিক বাজেটের টাকা দিন"); return; }
    update(d => {
      const exists = d.budgets.some(x => x.id === form.id);
      const dup = d.budgets.some(x => x.id !== form.id && x.category === form.category && x.month === form.month);
      if (dup) { toast.error("এই ক্যাটাগরিতে এই মাসের বাজেট ইতিমধ্যে আছে"); return d; }
      return { ...d, budgets: exists ? d.budgets.map(x => x.id === form.id ? form : x) : [...d.budgets, { ...form, id: newId() }] };
    });
    toast.success("বাজেট সংরক্ষণ হয়েছে");
    setForm(null);
  };

  const remove = (id: string) => { update(d => ({ ...d, budgets: d.budgets.filter(x => x.id !== id) })); toast.success("মুছে ফেলা হয়েছে"); };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <SectionTitle title="বাজেট" sub="কোন খাতে কত খরচ করতে চান — মাসিক সীমা ঠিক করুন" />
        <button onClick={() => setForm(blank(month))} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 font-semibold text-primary-foreground shadow transition hover:opacity-90">
          <Plus className="h-4.5 w-4.5" /> নতুন বাজেট যোগ করুন
        </button>
      </div>

      <div className="mb-5 flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-3 shadow-sm">
        <button onClick={() => shift(-1)} className="rounded-full p-2 hover:bg-muted" aria-label="আগের মাস"><ChevronLeft className="h-5 w-5" /></button>
        <span className="text-lg font-bold">{bnMonthLabel(month, numeral)}</span>
        <button onClick={() => shift(1)} className="rounded-full p-2 hover:bg-muted" aria-label="পরের মাস"><ChevronRight className="h-5 w-5" /></button>
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={<Gauge className="h-12 w-12" />} text="এই মাসে কোনো বাজেট নেই" hint="খাবার, পড়াশোনা ইত্যাদি খাতে মাসিক সীমা নির্ধারণ করুন" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map(({ budget: b, spent, pct, over }) => (
            <div key={b.id} className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <div className="mb-2 flex items-start justify-between">
                <div>
                  <p className="font-bold">{b.category}</p>
                  <p className="text-sm text-muted-foreground">খরচ হয়েছে {formatMoney(spent, numeral)} / {formatMoney(b.limitAmount, numeral)}</p>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => setForm(b)} className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground" aria-label="সম্পাদনা"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => setDelId(b.id)} className="rounded-lg p-2 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive" aria-label="মুছুন"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
              <ProgressBar value={spent} max={b.limitAmount} color={over ? "#c0392b" : pct >= 80 ? "#e07b39" : undefined} />
              <div className="mt-2.5 flex items-center justify-between text-sm">
                <span className={over ? "font-bold text-destructive" : pct >= 80 ? "font-semibold text-amber-600 dark:text-amber-400" : "text-muted-foreground"}>
                  {numeral === "bn" ? toBn(pct) : pct}% ব্যবহৃত
                </span>
                {over && <span className="inline-flex items-center gap-1 font-semibold text-destructive"><AlertTriangle className="h-4 w-4" /> বাজেট ছাড়িয়েছে!</span>}
                {!over && <span className="text-muted-foreground">বাকি {formatMoney(b.limitAmount - spent, numeral)}</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? "বাজেট সম্পাদনা করুন" : "নতুন বাজেট যোগ করুন"}>
        {form && (
          <div className="space-y-4">
            <Field label="ক্যাটাগরি">
              <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className={inputCls}>
                {EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="মাস"><input type="month" value={form.month} onChange={e => setForm({ ...form, month: e.target.value })} className={inputCls} /></Field>
              <Field label="মাসিক সীমা (৳) *"><input type="number" min="0" step="any" value={form.limitAmount || ""} onChange={e => setForm({ ...form, limitAmount: num(e.target.value) })} placeholder="৫০০০" className={inputCls} /></Field>
            </div>
            <button onClick={save} className="w-full rounded-xl bg-primary py-3 font-semibold text-primary-foreground transition hover:opacity-90">সংরক্ষণ করুন</button>
          </div>
        )}
      </Modal>
      <ConfirmModal open={!!delId} onClose={() => setDelId(null)} onConfirm={() => delId && remove(delId)} title="বাজেট মুছে ফেলবেন?" message="এই বাজেটটি স্থায়ীভাবে মুছে যাবে।" />
    </div>
  );
}
