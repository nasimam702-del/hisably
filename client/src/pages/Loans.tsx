import { useState } from "react";
import { Plus, Pencil, Trash2, HandCoins, ArrowDownLeft, ArrowUpRight, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { useFinance, newId, type Loan } from "@/lib/store";
import { formatMoney, bnDate, todayStr, num } from "@/lib/format";
import { Field, Modal, ConfirmModal, SectionTitle, EmptyState, inputCls } from "@/components/ui-bits";
import { cn } from "@/lib/utils";

const blank = (): Loan => ({ id: "", person: "", type: "given", amount: 0, returnedAmount: 0, date: todayStr(), note: "" });

export default function Loans() {
  const { data, update } = useFinance();
  const numeral = data.settings.numeral;
  const [form, setForm] = useState<Loan | null>(null);
  const [delId, setDelId] = useState<string | null>(null);
  const [returnFor, setReturnFor] = useState<Loan | null>(null);
  const [returnAmt, setReturnAmt] = useState("");

  const receivable = data.loans.filter(l => l.type === "given").reduce((a, l) => a + (l.amount - l.returnedAmount), 0);
  const payable = data.loans.filter(l => l.type === "taken").reduce((a, l) => a + (l.amount - l.returnedAmount), 0);
  const sorted = [...data.loans].sort((a, b) => b.date.localeCompare(a.date));

  const save = () => {
    if (!form || !form.person.trim() || !(form.amount > 0)) { toast.error("ব্যক্তির নাম ও সঠিক টাকার পরিমাণ দিন"); return; }
    update(d => {
      const exists = d.loans.some(x => x.id === form.id);
      return { ...d, loans: exists ? d.loans.map(x => x.id === form.id ? form : x) : [...d.loans, { ...form, id: newId() }] };
    });
    toast.success("সংরক্ষণ হয়েছে");
    setForm(null);
  };

  const doReturn = () => {
    if (!returnFor) return;
    const amt = num(returnAmt);
    const remaining = returnFor.amount - returnFor.returnedAmount;
    if (!(amt > 0) || amt > remaining) { toast.error(`সর্বোচ্চ ${formatMoney(remaining, numeral)} পর্যন্ত ফেরত দেওয়া যাবে`); return; }
    update(d => ({ ...d, loans: d.loans.map(x => x.id === returnFor.id ? { ...x, returnedAmount: x.returnedAmount + amt } : x) }));
    toast.success("ফেরতের হিসাব যোগ হয়েছে");
    setReturnFor(null); setReturnAmt("");
  };

  const remove = (id: string) => { update(d => ({ ...d, loans: d.loans.filter(x => x.id !== id) })); toast.success("মুছে ফেলা হয়েছে"); };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <SectionTitle title="ধার ও পাওনা" sub="কাকে কত টাকা দিয়েছেন, কার কাছে কত পাবেন — সব হিসাব" />
        <button onClick={() => setForm(blank())} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 font-semibold text-primary-foreground shadow transition hover:opacity-90">
          <Plus className="h-4.5 w-4.5" /> নতুন হিসাব যোগ করুন
        </button>
      </div>

      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5">
          <p className="text-sm font-medium text-muted-foreground">মোট পাওনা (আপনি পাবেন)</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">{formatMoney(receivable, numeral)}</p>
        </div>
        <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-5">
          <p className="text-sm font-medium text-muted-foreground">মোট দেনা (আপনি দেবেন)</p>
          <p className="mt-1 text-2xl font-bold text-destructive">{formatMoney(payable, numeral)}</p>
        </div>
      </div>

      {sorted.length === 0 ? (
        <EmptyState icon={<HandCoins className="h-12 w-12" />} text="কোনো ধার বা পাওনা নেই" hint="কাউকে টাকা ধার দিলে বা নিলে এখানে যোগ করুন" />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          {sorted.map(l => {
            const remaining = l.amount - l.returnedAmount;
            const settled = remaining <= 0;
            const given = l.type === "given";
            return (
              <div key={l.id} className="flex items-center gap-3 border-b border-border px-4 py-3.5 last:border-b-0">
                <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", given ? "bg-emerald-600/10 text-emerald-600" : "bg-destructive/10 text-destructive")}>
                  {given ? <ArrowUpRight className="h-5 w-5" /> : <ArrowDownLeft className="h-5 w-5" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {l.person} <span className="text-sm font-normal text-muted-foreground">({given ? "আপনি ধার দিয়েছেন" : "আপনি ধার নিয়েছেন"})</span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {bnDate(l.date, numeral)}{l.dueDate ? ` · ফেরতের তারিখ: ${bnDate(l.dueDate, numeral)}` : ""}{l.note ? ` · ${l.note}` : ""}
                  </p>
                  {l.returnedAmount > 0 && <p className="text-xs text-muted-foreground">ফেরত এসেছে: {formatMoney(l.returnedAmount, numeral)}</p>}
                </div>
                <div className="text-right">
                  <p className={cn("font-bold", settled ? "text-muted-foreground" : given ? "text-emerald-600 dark:text-emerald-400" : "text-destructive")}>
                    {settled ? "পরিশোধিত" : `${formatMoney(remaining, numeral)} ${given ? "পাওনা" : "দেনা"}`}
                  </p>
                  <p className="text-xs text-muted-foreground">মোট {formatMoney(l.amount, numeral)}</p>
                </div>
                {!settled && (
                  <button onClick={() => { setReturnFor(l); setReturnAmt(""); }} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-secondary px-3 py-1.5 text-xs font-semibold text-secondary-foreground transition hover:opacity-80">
                    <Undo2 className="h-3.5 w-3.5" /> {given ? "পেলাম" : "দিলাম"}
                  </button>
                )}
                <button onClick={() => setForm(l)} className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground" aria-label="সম্পাদনা"><Pencil className="h-4 w-4" /></button>
                <button onClick={() => setDelId(l.id)} className="rounded-lg p-2 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive" aria-label="মুছুন"><Trash2 className="h-4 w-4" /></button>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? "হিসাব সম্পাদনা করুন" : "নতুন ধার/পাওনা যোগ করুন"}>
        {form && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => setForm({ ...form, type: "given" })} className={cn("rounded-xl border py-2.5 font-semibold transition", form.type === "given" ? "border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : "border-border hover:bg-muted")}>ধার দিয়েছি</button>
              <button onClick={() => setForm({ ...form, type: "taken" })} className={cn("rounded-xl border py-2.5 font-semibold transition", form.type === "taken" ? "border-destructive bg-destructive/10 text-destructive" : "border-border hover:bg-muted")}>ধার নিয়েছি</button>
            </div>
            <Field label="ব্যক্তির নাম *"><input value={form.person} onChange={e => setForm({ ...form, person: e.target.value })} placeholder="যেমন: রহিম" className={inputCls} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="টাকার পরিমাণ (৳) *"><input type="number" min="0" step="any" value={form.amount || ""} onChange={e => setForm({ ...form, amount: num(e.target.value) })} placeholder="২০০০" className={inputCls} /></Field>
              <Field label="ইতিমধ্যে ফেরত (৳)"><input type="number" min="0" step="any" value={form.returnedAmount || ""} onChange={e => setForm({ ...form, returnedAmount: num(e.target.value) })} placeholder="০" className={inputCls} /></Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="ধারের তারিখ"><input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} className={inputCls} /></Field>
              <Field label="ফেরতের তারিখ (ঐচ্ছিক)"><input type="date" value={form.dueDate ?? ""} onChange={e => setForm({ ...form, dueDate: e.target.value || undefined })} className={inputCls} /></Field>
            </div>
            <Field label="বিবরণ"><input value={form.note ?? ""} onChange={e => setForm({ ...form, note: e.target.value })} placeholder="যেমন: জরুরি প্রয়োজনে" className={inputCls} /></Field>
            <button onClick={save} className="w-full rounded-xl bg-primary py-3 font-semibold text-primary-foreground transition hover:opacity-90">সংরক্ষণ করুন</button>
          </div>
        )}
      </Modal>

      <Modal open={!!returnFor} onClose={() => setReturnFor(null)} title={returnFor?.type === "given" ? "পাওনা টাকা পেলেন" : "দেনা টাকা দিলেন"}>
        {returnFor && (
          <div className="space-y-4">
            <p className="text-[15px]"><span className="font-bold">{returnFor.person}</span> — বাকি আছে {formatMoney(returnFor.amount - returnFor.returnedAmount, numeral)}</p>
            <Field label="এবার কত টাকা (৳)"><input type="number" min="0" step="any" value={returnAmt} onChange={e => setReturnAmt(e.target.value)} placeholder="যেমন: ৫০০" className={inputCls} /></Field>
            <button onClick={doReturn} className="w-full rounded-xl bg-primary py-3 font-semibold text-primary-foreground transition hover:opacity-90">নিশ্চিত করুন</button>
          </div>
        )}
      </Modal>
      <ConfirmModal open={!!delId} onClose={() => setDelId(null)} onConfirm={() => delId && remove(delId)} title="হিসাব মুছে ফেলবেন?" message="এই ধার/পাওনার হিসাব স্থায়ীভাবে মুছে যাবে।" />
    </div>
  );
}
