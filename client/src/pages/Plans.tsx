import { useState } from "react";
import { Plus, Pencil, Trash2, CalendarClock, Target } from "lucide-react";
import { toast } from "sonner";
import { useFinance, newId, type Plan } from "@/lib/store";
import { formatMoney, bnDate, num } from "@/lib/format";
import { Field, Modal, ConfirmModal, SectionTitle, EmptyState, ProgressBar, inputCls } from "@/components/ui-bits";

const blank = (): Plan => ({ id: "", title: "", targetAmount: 0, savedAmount: 0, note: "" });

export default function Plans() {
  const { data, update } = useFinance();
  const numeral = data.settings.numeral;
  const [form, setForm] = useState<Plan | null>(null);
  const [delId, setDelId] = useState<string | null>(null);
  const [addSavedFor, setAddSavedFor] = useState<Plan | null>(null);
  const [addAmount, setAddAmount] = useState("");

  const save = () => {
    if (!form || !form.title.trim() || !(form.targetAmount > 0)) { toast.error("পরিকল্পনার নাম ও লক্ষ্য টাকা দিন"); return; }
    update(d => {
      const exists = d.plans.some(x => x.id === form.id);
      return { ...d, plans: exists ? d.plans.map(x => x.id === form.id ? form : x) : [...d.plans, { ...form, id: newId() }] };
    });
    toast.success("পরিকল্পনা সংরক্ষণ হয়েছে");
    setForm(null);
  };

  const addSaved = () => {
    if (!addSavedFor) return;
    const amt = num(addAmount);
    if (!(amt > 0)) { toast.error("সঠিক টাকার পরিমাণ দিন"); return; }
    update(d => ({ ...d, plans: d.plans.map(x => x.id === addSavedFor.id ? { ...x, savedAmount: x.savedAmount + amt } : x) }));
    toast.success("জমানো টাকা যোগ হয়েছে");
    setAddSavedFor(null); setAddAmount("");
  };

  const remove = (id: string) => { update(d => ({ ...d, plans: d.plans.filter(x => x.id !== id) })); toast.success("মুছে ফেলা হয়েছে"); };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <SectionTitle title="ভবিষ্যৎ কেনাকাটার পরিকল্পনা" sub="সামনে কী কী কিনবেন, তার লক্ষ্য ঠিক করুন ও ধীরে ধীরে জমান" />
        <button onClick={() => setForm(blank())} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 font-semibold text-primary-foreground shadow transition hover:opacity-90">
          <Plus className="h-4.5 w-4.5" /> নতুন পরিকল্পনা যোগ করুন
        </button>
      </div>

      {data.plans.length === 0 ? (
        <EmptyState icon={<CalendarClock className="h-12 w-12" />} text="কোনো পরিকল্পনা নেই" hint="ল্যাপটপ, ব্যাগ বা ঘরের আসবাব — ভবিষ্যতের লক্ষ্য এখানে যোগ করুন" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.plans.map(p => {
            const pct = p.targetAmount > 0 ? Math.min(100, Math.round((p.savedAmount / p.targetAmount) * 100)) : 0;
            const remaining = Math.max(0, p.targetAmount - p.savedAmount);
            return (
              <div key={p.id} className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                <div className="mb-1 flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Target className="h-5 w-5" /></div>
                    <div>
                      <p className="font-bold">{p.title}</p>
                      {p.targetDate && <p className="text-xs text-muted-foreground">লক্ষ্য তারিখ: {bnDate(p.targetDate, numeral)}</p>}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => setForm(p)} className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground" aria-label="সম্পাদনা"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => setDelId(p.id)} className="rounded-lg p-2 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive" aria-label="মুছুন"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
                {p.note && <p className="mb-2 text-sm text-muted-foreground">{p.note}</p>}
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span>জমেছে <span className="font-bold">{formatMoney(p.savedAmount, numeral)}</span></span>
                  <span className="text-muted-foreground">লক্ষ্য {formatMoney(p.targetAmount, numeral)}</span>
                </div>
                <ProgressBar value={p.savedAmount} max={p.targetAmount} />
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-sm font-semibold text-primary">{numeral === "bn" ? String(pct).replace(/[0-9]/g, c => "০১২৩৪৫৬৭৮৯"[Number(c)]) : pct}% পূর্ণ</span>
                  <span className="text-sm text-muted-foreground">{remaining > 0 ? `আর ${formatMoney(remaining, numeral)} লাগবে` : "লক্ষ্য পূরণ হয়েছে!"}</span>
                </div>
                <button onClick={() => { setAddSavedFor(p); setAddAmount(""); }} className="mt-4 w-full rounded-xl bg-secondary py-2.5 font-semibold text-secondary-foreground transition hover:opacity-80">
                  জমানো টাকা যোগ করুন
                </button>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? "পরিকল্পনা সম্পাদনা করুন" : "নতুন পরিকল্পনা যোগ করুন"}>
        {form && (
          <div className="space-y-4">
            <Field label="কী কিনতে চান *"><input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="যেমন: ল্যাপটপ কেনা" className={inputCls} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="লক্ষ্য টাকা (৳) *"><input type="number" min="0" step="any" value={form.targetAmount || ""} onChange={e => setForm({ ...form, targetAmount: num(e.target.value) })} placeholder="৬০০০০" className={inputCls} /></Field>
              <Field label="ইতিমধ্যে জমেছে (৳)"><input type="number" min="0" step="any" value={form.savedAmount || ""} onChange={e => setForm({ ...form, savedAmount: num(e.target.value) })} placeholder="০" className={inputCls} /></Field>
            </div>
            <Field label="লক্ষ্য তারিখ (ঐচ্ছিক)"><input type="date" value={form.targetDate ?? ""} onChange={e => setForm({ ...form, targetDate: e.target.value || undefined })} className={inputCls} /></Field>
            <Field label="বিবরণ"><input value={form.note ?? ""} onChange={e => setForm({ ...form, note: e.target.value })} placeholder="যেমন: বিশ্ববিদ্যালয়ের জন্য" className={inputCls} /></Field>
            <button onClick={save} className="w-full rounded-xl bg-primary py-3 font-semibold text-primary-foreground transition hover:opacity-90">সংরক্ষণ করুন</button>
          </div>
        )}
      </Modal>

      <Modal open={!!addSavedFor} onClose={() => setAddSavedFor(null)} title="জমানো টাকা যোগ করুন">
        {addSavedFor && (
          <div className="space-y-4">
            <p className="text-[15px]"><span className="font-bold">{addSavedFor.title}</span> — বর্তমানে জমেছে {formatMoney(addSavedFor.savedAmount, numeral)} / {formatMoney(addSavedFor.targetAmount, numeral)}</p>
            <Field label="কত টাকা যোগ করবেন (৳)"><input type="number" min="0" step="any" value={addAmount} onChange={e => setAddAmount(e.target.value)} placeholder="যেমন: ২০০০" className={inputCls} /></Field>
            <button onClick={addSaved} className="w-full rounded-xl bg-primary py-3 font-semibold text-primary-foreground transition hover:opacity-90">যোগ করুন</button>
          </div>
        )}
      </Modal>
      <ConfirmModal open={!!delId} onClose={() => setDelId(null)} onConfirm={() => delId && remove(delId)} title="পরিকল্পনা মুছে ফেলবেন?" message="এই পরিকল্পনাটি স্থায়ীভাবে মুছে যাবে।" />
    </div>
  );
}
