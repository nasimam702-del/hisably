import { useState } from "react";
import { Plus, Pencil, Trash2, PiggyBank } from "lucide-react";
import { toast } from "sonner";
import { useFinance, newId, type Saving } from "@/lib/store";
import { formatMoney, bnDate, todayStr, num, summarize } from "@/lib/format";
import { Field, Modal, ConfirmModal, SectionTitle, EmptyState, inputCls } from "@/components/ui-bits";

const blank = (): Saving => ({ id: "", title: "মাসিক সঞ্চয়", amount: 0, date: todayStr(), note: "" });

export default function Savings() {
  const { data, update } = useFinance();
  const numeral = data.settings.numeral;
  const [form, setForm] = useState<Saving | null>(null);
  const [delId, setDelId] = useState<string | null>(null);
  const s = summarize(data);
  const sorted = [...data.savings].sort((a, b) => b.date.localeCompare(a.date));

  const save = () => {
    if (!form || !form.title.trim() || !(form.amount > 0)) { toast.error("শিরোনাম ও সঠিক টাকার পরিমাণ দিন"); return; }
    update(d => {
      const exists = d.savings.some(x => x.id === form.id);
      return { ...d, savings: exists ? d.savings.map(x => x.id === form.id ? form : x) : [...d.savings, { ...form, id: newId() }] };
    });
    toast.success("সঞ্চয় সংরক্ষণ হয়েছে");
    setForm(null);
  };

  const remove = (id: string) => { update(d => ({ ...d, savings: d.savings.filter(x => x.id !== id) })); toast.success("মুছে ফেলা হয়েছে"); };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <SectionTitle title="সঞ্চয়" sub="টাকা বাঁচানোর হিসাব — সঞ্চয় ও খরচ আলাদা করে গণনা হয়" />
        <button onClick={() => setForm(blank())} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 font-semibold text-primary-foreground shadow transition hover:opacity-90">
          <Plus className="h-4.5 w-4.5" /> নতুন সঞ্চয় যোগ করুন
        </button>
      </div>

      <div className="mb-5 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5">
        <p className="font-semibold">টাকা বাঁচানোর হিসাব (দ্বিগুণ গণনা ছাড়া)</p>
        <div className="mt-3 grid grid-cols-2 gap-3 text-center sm:grid-cols-4">
          <div><p className="text-xs text-muted-foreground">মোট আয়</p><p className="text-lg font-bold">{formatMoney(s.totalIncome, numeral)}</p></div>
          <div><p className="text-xs text-muted-foreground">মোট খরচ</p><p className="text-lg font-bold text-destructive">−{formatMoney(s.totalExpense, numeral)}</p></div>
          <div><p className="text-xs text-muted-foreground">মোট সঞ্চয়</p><p className="text-lg font-bold text-amber-600 dark:text-amber-400">−{formatMoney(s.totalSavings, numeral)}</p></div>
          <div><p className="text-xs text-muted-foreground">অবশিষ্ট ব্যবহারযোগ্য</p><p className="text-lg font-bold text-primary">{formatMoney(s.remaining, numeral)}</p></div>
        </div>
        <p className="mt-3 text-center text-sm text-muted-foreground">
          উদাহরণ: আয় {formatMoney(s.totalIncome, numeral)} − খরচ {formatMoney(s.totalExpense, numeral)} − সঞ্চয় {formatMoney(s.totalSavings, numeral)} = অবশিষ্ট {formatMoney(s.remaining, numeral)}
        </p>
      </div>

      {sorted.length === 0 ? (
        <EmptyState icon={<PiggyBank className="h-12 w-12" />} text="এখনো কোনো সঞ্চয় নেই" hint="প্রতি মাসে অল্প অল্প করে সঞ্চয় যোগ করুন" />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          {sorted.map(x => (
            <div key={x.id} className="flex items-center gap-3 border-b border-border px-4 py-3.5 last:border-b-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600"><PiggyBank className="h-5 w-5" /></div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{x.title} {x.note && <span className="text-sm font-normal text-muted-foreground">({x.note})</span>}</p>
                <p className="text-xs text-muted-foreground">{bnDate(x.date, numeral)}</p>
              </div>
              <span className="font-bold text-amber-600 dark:text-amber-400">{formatMoney(x.amount, numeral)}</span>
              <button onClick={() => setForm(x)} className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground" aria-label="সম্পাদনা"><Pencil className="h-4 w-4" /></button>
              <button onClick={() => setDelId(x.id)} className="rounded-lg p-2 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive" aria-label="মুছুন"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      )}

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? "সঞ্চয় সম্পাদনা করুন" : "নতুন সঞ্চয় যোগ করুন"}>
        {form && (
          <div className="space-y-4">
            <Field label="শিরোনাম *"><input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="যেমন: মাসিক সঞ্চয়" className={inputCls} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="টাকার পরিমাণ (৳) *"><input type="number" min="0" step="any" value={form.amount || ""} onChange={e => setForm({ ...form, amount: num(e.target.value) })} placeholder="৪০০০" className={inputCls} /></Field>
              <Field label="তারিখ"><input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} className={inputCls} /></Field>
            </div>
            <Field label="বিবরণ"><input value={form.note ?? ""} onChange={e => setForm({ ...form, note: e.target.value })} placeholder="যেমন: জানুয়ারি" className={inputCls} /></Field>
            <button onClick={save} className="w-full rounded-xl bg-primary py-3 font-semibold text-primary-foreground transition hover:opacity-90">সংরক্ষণ করুন</button>
          </div>
        )}
      </Modal>
      <ConfirmModal open={!!delId} onClose={() => setDelId(null)} onConfirm={() => delId && remove(delId)} title="সঞ্চয় মুছে ফেলবেন?" message="এই সঞ্চয়ের হিসাব স্থায়ীভাবে মুছে যাবে।" />
    </div>
  );
}
