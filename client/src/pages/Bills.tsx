import { useState } from "react";
import { Plus, Pencil, Trash2, FileText, Check, AlertTriangle, Clock } from "lucide-react";
import { toast } from "sonner";
import { useFinance, newId, type Bill } from "@/lib/store";
import { formatMoney, bnDate, todayStr, num } from "@/lib/format";
import { Field, Modal, ConfirmModal, SectionTitle, EmptyState, inputCls } from "@/components/ui-bits";
import { cn } from "@/lib/utils";

const blank = (): Bill => ({ id: "", name: "", amount: 0, dueDate: todayStr(), status: "pending", note: "" });

export default function Bills() {
  const { data, update } = useFinance();
  const numeral = data.settings.numeral;
  const [form, setForm] = useState<Bill | null>(null);
  const [delId, setDelId] = useState<string | null>(null);
  const today = todayStr();

  const pending = data.bills.filter(b => b.status === "pending");
  const paid = data.bills.filter(b => b.status === "paid");
  const pendingTotal = pending.reduce((a, b) => a + b.amount, 0);
  const overdue = pending.filter(b => b.dueDate < today);
  const sorted = [...data.bills].sort((a, b) => (a.status === b.status ? a.dueDate.localeCompare(b.dueDate) : a.status === "pending" ? -1 : 1));

  const save = () => {
    if (!form || !form.name.trim() || !(form.amount > 0)) { toast.error("বিলের নাম ও সঠিক টাকার পরিমাণ দিন"); return; }
    update(d => {
      const exists = d.bills.some(x => x.id === form.id);
      return { ...d, bills: exists ? d.bills.map(x => x.id === form.id ? form : x) : [...d.bills, { ...form, id: newId() }] };
    });
    toast.success("বিল সংরক্ষণ হয়েছে");
    setForm(null);
  };

  const payBill = (bill: Bill) => {
    update(d => ({
      ...d,
      bills: d.bills.map(x => x.id === bill.id ? { ...x, status: "paid" as const, paidDate: today } : x),
      expenses: [...d.expenses, { id: newId(), item: bill.name, category: "বিল ও ইউটিলিটি", amount: bill.amount, date: today, note: "বিল পরিশোধ" }],
    }));
    toast.success("বিল পরিশোধ হয়েছে! খরচের হিসাবেও যোগ হয়েছে");
  };

  const unpay = (bill: Bill) => {
    update(d => ({ ...d, bills: d.bills.map(x => x.id === bill.id ? { ...x, status: "pending" as const, paidDate: undefined } : x) }));
    toast.success("বিল আবার বকেয়া করা হয়েছে");
  };

  const remove = (id: string) => { update(d => ({ ...d, bills: d.bills.filter(x => x.id !== id) })); toast.success("মুছে ফেলা হয়েছে"); };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <SectionTitle title="বিলের হিসাব" sub="বিদ্যুৎ, ইন্টারনেট ইত্যাদি বিলের তারিখ ও পরিশোধের হিসাব" />
        <button onClick={() => setForm(blank())} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 font-semibold text-primary-foreground shadow transition hover:opacity-90">
          <Plus className="h-4.5 w-4.5" /> নতুন বিল যোগ করুন
        </button>
      </div>

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <p className="text-xs font-medium text-muted-foreground">বকেয়া বিলের মোট</p>
          <p className="mt-1 text-xl font-bold text-destructive">{formatMoney(pendingTotal, numeral)}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <p className="text-xs font-medium text-muted-foreground">মেয়াদ উত্তীর্ণ বিল</p>
          <p className="mt-1 inline-flex items-center gap-1.5 text-xl font-bold text-destructive"><AlertTriangle className="h-5 w-5" />{numeral === "bn" ? String(overdue.length).replace(/[0-9]/g, c => "০১২৩৪৫৬৭৮৯"[Number(c)]) : overdue.length}টি</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <p className="text-xs font-medium text-muted-foreground">পরিশোধিত বিল</p>
          <p className="mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-400">{formatMoney(paid.reduce((a, b) => a + b.amount, 0), numeral)}</p>
        </div>
      </div>

      {sorted.length === 0 ? (
        <EmptyState icon={<FileText className="h-12 w-12" />} text="কোনো বিল নেই" hint="বিদ্যুৎ বিল, ইন্টারনেট বিল ইত্যাদি যোগ করুন" />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          {sorted.map(b => {
            const isPending = b.status === "pending";
            const isOverdue = isPending && b.dueDate < today;
            const isDueSoon = isPending && !isOverdue && b.dueDate <= today;
            return (
              <div key={b.id} className={cn("flex items-center gap-3 border-b border-border px-4 py-3.5 last:border-b-0", isOverdue && "bg-destructive/5")}>
                <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", isPending ? "bg-amber-500/15 text-amber-600" : "bg-emerald-600/10 text-emerald-600")}>
                  {isPending ? <Clock className="h-5 w-5" /> : <Check className="h-5 w-5" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{b.name} {b.note && <span className="text-sm font-normal text-muted-foreground">({b.note})</span>}</p>
                  <p className={cn("text-xs", isOverdue ? "font-semibold text-destructive" : "text-muted-foreground")}>
                    {isPending ? <>শেষ তারিখ: {bnDate(b.dueDate, numeral)}{isOverdue ? " — মেয়াদ উত্তীর্ণ!" : isDueSoon ? " — আজই শেষ তারিখ" : ""}</> : <>পরিশোধ: {b.paidDate ? bnDate(b.paidDate, numeral) : ""}</>}
                  </p>
                </div>
                <span className="font-bold">{formatMoney(b.amount, numeral)}</span>
                {isPending ? (
                  <button onClick={() => payBill(b)} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:opacity-90">
                    <Check className="h-3.5 w-3.5" /> পরিশোধ করুন
                  </button>
                ) : (
                  <button onClick={() => unpay(b)} className="shrink-0 rounded-full border border-border px-3.5 py-1.5 text-xs font-semibold transition hover:bg-muted">বকেয়া করুন</button>
                )}
                <button onClick={() => setForm(b)} className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground" aria-label="সম্পাদনা"><Pencil className="h-4 w-4" /></button>
                <button onClick={() => setDelId(b.id)} className="rounded-lg p-2 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive" aria-label="মুছুন"><Trash2 className="h-4 w-4" /></button>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? "বিল সম্পাদনা করুন" : "নতুন বিল যোগ করুন"}>
        {form && (
          <div className="space-y-4">
            <Field label="বিলের নাম *"><input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="যেমন: বিদ্যুৎ বিল" className={inputCls} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="টাকার পরিমাণ (৳) *"><input type="number" min="0" step="any" value={form.amount || ""} onChange={e => setForm({ ...form, amount: num(e.target.value) })} placeholder="৯৫০" className={inputCls} /></Field>
              <Field label="শেষ তারিখ"><input type="date" value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })} className={inputCls} /></Field>
            </div>
            <Field label="বিবরণ"><input value={form.note ?? ""} onChange={e => setForm({ ...form, note: e.target.value })} placeholder="যেমন: ডিসেম্বর মাসের" className={inputCls} /></Field>
            <button onClick={save} className="w-full rounded-xl bg-primary py-3 font-semibold text-primary-foreground transition hover:opacity-90">সংরক্ষণ করুন</button>
          </div>
        )}
      </Modal>
      <ConfirmModal open={!!delId} onClose={() => setDelId(null)} onConfirm={() => delId && remove(delId)} title="বিল মুছে ফেলবেন?" message="এই বিলটি স্থায়ীভাবে মুছে যাবে।" />
    </div>
  );
}
