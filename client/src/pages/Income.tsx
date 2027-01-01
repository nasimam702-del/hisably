import { useMemo, useState } from "react";
import { Plus, Pencil, Trash2, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { useFinance, newId, INCOME_SOURCES, type Income } from "@/lib/store";
import { formatMoney, bnDate, todayStr, num } from "@/lib/format";
import { Field, Modal, ConfirmModal, SectionTitle, EmptyState, inputCls } from "@/components/ui-bits";

const blank = (): Income => ({ id: "", source: "বেতন", amount: 0, date: todayStr(), note: "" });

export default function IncomePage() {
  const { data, update } = useFinance();
  const numeral = data.settings.numeral;
  const [form, setForm] = useState<Income | null>(null);
  const [delId, setDelId] = useState<string | null>(null);

  const total = data.incomes.reduce((a, x) => a + x.amount, 0);
  const bySource = useMemo(() => {
    const m = new Map<string, number>();
    data.incomes.forEach(i => m.set(i.source, (m.get(i.source) || 0) + i.amount));
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1]);
  }, [data.incomes]);

  const sorted = [...data.incomes].sort((a, b) => b.date.localeCompare(a.date));

  const save = () => {
    if (!form || !form.source.trim() || !(form.amount > 0)) { toast.error("উৎস ও সঠিক টাকার পরিমাণ দিন"); return; }
    update(d => {
      const exists = d.incomes.some(x => x.id === form.id);
      return { ...d, incomes: exists ? d.incomes.map(x => x.id === form.id ? form : x) : [...d.incomes, { ...form, id: newId() }] };
    });
    toast.success("আয় সংরক্ষণ হয়েছে");
    setForm(null);
  };

  const remove = (id: string) => { update(d => ({ ...d, incomes: d.incomes.filter(x => x.id !== id) })); toast.success("মুছে ফেলা হয়েছে"); };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <SectionTitle title="আয়ের হিসাব" sub="কোথা থেকে কত টাকা এসেছে, তার সম্পূর্ণ বিবরণ" />
        <button onClick={() => setForm(blank())} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 font-semibold text-primary-foreground shadow transition hover:opacity-90">
          <Plus className="h-4.5 w-4.5" /> নতুন আয় যোগ করুন
        </button>
      </div>

      <div className="mb-5 rounded-2xl border border-border bg-card p-5 shadow-sm">
        <p className="text-sm font-medium text-muted-foreground">মোট আয়</p>
        <p className="mt-1 text-3xl font-bold text-emerald-600">{formatMoney(total, numeral)}</p>
      </div>

      {bySource.length > 0 && (
        <div className="mb-5 flex flex-wrap gap-2">
          {bySource.map(([src, amt]) => (
            <span key={src} className="rounded-full bg-emerald-600/10 px-3.5 py-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
              {src}: {formatMoney(amt, numeral)}
            </span>
          ))}
        </div>
      )}

      {sorted.length === 0 ? (
        <EmptyState icon={<TrendingUp className="h-12 w-12" />} text="এখনো কোনো আয় যোগ করা হয়নি" hint="বেতন, টিউশন বা অন্য উৎসের টাকা যোগ করুন" />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          {sorted.map(i => (
            <div key={i.id} className="flex items-center gap-3 border-b border-border px-4 py-3.5 last:border-b-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600/10 text-emerald-600"><TrendingUp className="h-5 w-5" /></div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{i.source} {i.note && <span className="text-sm font-normal text-muted-foreground">({i.note})</span>}</p>
                <p className="text-xs text-muted-foreground">{bnDate(i.date, numeral)}</p>
              </div>
              <span className="font-bold text-emerald-600">+{formatMoney(i.amount, numeral)}</span>
              <button onClick={() => setForm(i)} className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground" aria-label="সম্পাদনা"><Pencil className="h-4 w-4" /></button>
              <button onClick={() => setDelId(i.id)} className="rounded-lg p-2 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive" aria-label="মুছুন"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      )}

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? "আয় সম্পাদনা করুন" : "নতুন আয় যোগ করুন"}>
        {form && (
          <div className="space-y-4">
            <Field label="আয়ের উৎস *">
              <input list="income-sources" value={form.source} onChange={e => setForm({ ...form, source: e.target.value })} placeholder="যেমন: বেতন" className={inputCls} />
              <datalist id="income-sources">{INCOME_SOURCES.map(s => <option key={s} value={s} />)}</datalist>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="টাকার পরিমাণ (৳) *"><input type="number" min="0" step="any" value={form.amount || ""} onChange={e => setForm({ ...form, amount: num(e.target.value) })} placeholder="১০০০০" className={inputCls} /></Field>
              <Field label="তারিখ"><input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} className={inputCls} /></Field>
            </div>
            <Field label="বিবরণ"><input value={form.note ?? ""} onChange={e => setForm({ ...form, note: e.target.value })} placeholder="যেমন: জানুয়ারি মাসের বেতন" className={inputCls} /></Field>
            <button onClick={save} className="w-full rounded-xl bg-primary py-3 font-semibold text-primary-foreground transition hover:opacity-90">সংরক্ষণ করুন</button>
          </div>
        )}
      </Modal>
      <ConfirmModal open={!!delId} onClose={() => setDelId(null)} onConfirm={() => delId && remove(delId)} title="আয় মুছে ফেলবেন?" message="এই আয়ের হিসাব স্থায়ীভাবে মুছে যাবে।" />
    </div>
  );
}
