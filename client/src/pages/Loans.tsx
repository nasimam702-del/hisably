import { useState } from "react";
import { Plus, Pencil, Trash2, HandCoins, Phone } from "lucide-react";
import { toast } from "sonner";
import { useFinance, newId, type Loan } from "@/lib/store";
import { formatMoney, bnDate, todayStr, num } from "@/lib/format";
import { Field, Modal, ConfirmModal, SectionTitle, EmptyState, inputCls } from "@/components/ui-bits";
import { cn } from "@/lib/utils";

type Filter = "all" | "given" | "taken";

const blank = (): Loan => ({ id: "", person: "", phone: "", type: "given", amount: 0, returnedAmount: 0, date: todayStr(), note: "" });

function statusOf(l: Loan): { label: string; cls: string } {
  const remaining = l.amount - l.returnedAmount;
  if (remaining <= 0) return { label: "পরিশোধিত", cls: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" };
  if (l.returnedAmount > 0) return { label: "আংশিক পরিশোধিত", cls: "bg-amber-500/15 text-amber-700 dark:text-amber-400" };
  return { label: "বাকি", cls: "bg-destructive/10 text-destructive" };
}

export default function Loans() {
  const { data, update } = useFinance();
  const numeral = data.settings.numeral;
  const [form, setForm] = useState<Loan | null>(null);
  const [delId, setDelId] = useState<string | null>(null);
  const [returnFor, setReturnFor] = useState<Loan | null>(null);
  const [returnAmt, setReturnAmt] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const receivable = data.loans.filter(l => l.type === "given").reduce((a, l) => a + (l.amount - l.returnedAmount), 0);
  const payable = data.loans.filter(l => l.type === "taken").reduce((a, l) => a + (l.amount - l.returnedAmount), 0);
  const sorted = [...data.loans]
    .filter(l => filter === "all" || l.type === filter)
    .sort((a, b) => b.date.localeCompare(a.date));

  const tabs: { id: Filter; label: string }[] = [
    { id: "all", label: "সব হিসাব" },
    { id: "given", label: "ধার দেওয়া (পাওনা)" },
    { id: "taken", label: "ধার নেওয়া (দেনা)" },
  ];

  const save = () => {
    if (!form || !form.person.trim() || !(form.amount > 0)) { toast.error("ব্যক্তির নাম ও সঠিক টাকার পরিমাণ দিন"); return; }
    if (form.returnedAmount > form.amount) { toast.error("ফেরতের টাকা মোট টাকার চেয়ে বেশি হতে পারে না"); return; }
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
    if (!(amt > 0) || amt > remaining) { toast.error(`সর্বোচ্চ ${formatMoney(remaining, numeral)} পর্যন্ত দেওয়া যাবে`); return; }
    update(d => ({ ...d, loans: d.loans.map(x => x.id === returnFor.id ? { ...x, returnedAmount: x.returnedAmount + amt } : x) }));
    toast.success(returnFor.type === "given" ? "ফেরত পাওয়ার হিসাব যোগ হয়েছে" : "পরিশোধের হিসাব যোগ হয়েছে");
    setReturnFor(null); setReturnAmt("");
  };

  const remove = (id: string) => { update(d => ({ ...d, loans: d.loans.filter(x => x.id !== id) })); toast.success("মুছে ফেলা হয়েছে"); };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <SectionTitle title="ধার ও পাওনা" sub="কাকে কত টাকা দিয়েছেন, কার কাছে কত পাবেন — সব হিসাব" />
        <button onClick={() => setForm(blank())} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 font-semibold text-primary-foreground shadow transition hover:opacity-90">
          <Plus className="h-4.5 w-4.5" /> ধার / পাওনা যোগ করুন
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

      <div className="mb-4 flex flex-wrap gap-1 rounded-2xl border border-border bg-card p-1.5 shadow-sm sm:inline-flex">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setFilter(t.id)}
            className={cn(
              "rounded-xl px-4 py-2 text-sm font-semibold transition",
              filter === t.id ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {sorted.length === 0 ? (
        <EmptyState icon={<HandCoins className="h-12 w-12" />} text="এই তালিকায় কোনো হিসাব নেই" hint="উপরে “ধার / পাওনা যোগ করুন” বোতামে চাপ দিয়ে নতুন হিসাব যোগ করুন" />
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-hidden rounded-2xl border border-border bg-card shadow-sm md:block">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-sm text-muted-foreground">
                  <th className="px-4 py-3 font-semibold">ব্যক্তির নাম</th>
                  <th className="px-4 py-3 font-semibold">ধরন</th>
                  <th className="px-4 py-3 font-semibold">তারিখ</th>
                  <th className="px-4 py-3 font-semibold">মোট টাকা</th>
                  <th className="px-4 py-3 font-semibold">পরিশোধিত</th>
                  <th className="px-4 py-3 font-semibold">বাকি</th>
                  <th className="px-4 py-3 font-semibold">অবস্থা</th>
                  <th className="px-4 py-3 text-right font-semibold">কাজ</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map(l => {
                  const remaining = l.amount - l.returnedAmount;
                  const settled = remaining <= 0;
                  const given = l.type === "given";
                  const st = statusOf(l);
                  return (
                    <tr key={l.id} className="border-b border-border last:border-b-0 hover:bg-muted/40">
                      <td className="px-4 py-3.5">
                        <p className="font-semibold">{l.person}</p>
                        <p className="text-xs text-muted-foreground">
                          {l.phone ? <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3" />{l.phone}</span> : null}
                          {l.phone && l.note ? " · " : ""}
                          {l.note}
                        </p>
                        {l.dueDate && <p className="text-xs text-muted-foreground">ফেরতের তারিখ: {bnDate(l.dueDate, numeral)}</p>}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={cn("font-semibold", given ? "text-sky-600 dark:text-sky-400" : "text-destructive")}>
                          {given ? "পাওনা" : "দেনা"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">{bnDate(l.date, numeral)}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap font-medium">{formatMoney(l.amount, numeral)}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-emerald-600 dark:text-emerald-400">{formatMoney(l.returnedAmount, numeral)}</td>
                      <td className={cn("px-4 py-3.5 whitespace-nowrap font-bold", settled ? "text-muted-foreground" : "text-foreground")}>{formatMoney(Math.max(remaining, 0), numeral)}</td>
                      <td className="px-4 py-3.5">
                        <span className={cn("inline-flex rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap", st.cls)}>{st.label}</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          {!settled && (
                            <button onClick={() => { setReturnFor(l); setReturnAmt(""); }} className="rounded-full px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500/10 dark:text-emerald-400">
                              {given ? "ফেরত পেয়েছি" : "পরিশোধ করেছি"}
                            </button>
                          )}
                          <button onClick={() => setForm(l)} className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground" aria-label="সম্পাদনা"><Pencil className="h-4 w-4" /></button>
                          <button onClick={() => setDelId(l.id)} className="rounded-lg p-2 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive" aria-label="মুছুন"><Trash2 className="h-4 w-4" /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {sorted.map(l => {
              const remaining = l.amount - l.returnedAmount;
              const settled = remaining <= 0;
              const given = l.type === "given";
              const st = statusOf(l);
              return (
                <div key={l.id} className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold">{l.person}</p>
                      <p className="text-xs text-muted-foreground">
                        {l.phone ? <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3" />{l.phone}</span> : null}
                        {l.phone && l.note ? " · " : ""}{l.note}
                      </p>
                      <p className="text-xs text-muted-foreground">{bnDate(l.date, numeral)}{l.dueDate ? ` · ফেরতের তারিখ: ${bnDate(l.dueDate, numeral)}` : ""}</p>
                    </div>
                    <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold", st.cls)}>{st.label}</span>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
                    <div className="rounded-xl bg-muted/60 px-2 py-2">
                      <p className="text-[11px] text-muted-foreground">মোট টাকা</p>
                      <p className="font-semibold">{formatMoney(l.amount, numeral)}</p>
                    </div>
                    <div className="rounded-xl bg-muted/60 px-2 py-2">
                      <p className="text-[11px] text-muted-foreground">পরিশোধিত</p>
                      <p className="font-semibold text-emerald-600 dark:text-emerald-400">{formatMoney(l.returnedAmount, numeral)}</p>
                    </div>
                    <div className="rounded-xl bg-muted/60 px-2 py-2">
                      <p className="text-[11px] text-muted-foreground">বাকি ({given ? "পাওনা" : "দেনা"})</p>
                      <p className="font-bold">{formatMoney(Math.max(remaining, 0), numeral)}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    {!settled && (
                      <button onClick={() => { setReturnFor(l); setReturnAmt(""); }} className="flex-1 rounded-full bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90">
                        {given ? "ফেরত পেয়েছি" : "পরিশোধ করেছি"}
                      </button>
                    )}
                    <button onClick={() => setForm(l)} className="rounded-lg border border-border p-2 text-muted-foreground" aria-label="সম্পাদনা"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => setDelId(l.id)} className="rounded-lg border border-border p-2 text-muted-foreground" aria-label="মুছুন"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? "হিসাব সম্পাদনা করুন" : "নতুন ধার/পাওনা যোগ করুন"}>
        {form && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => setForm({ ...form, type: "given" })} className={cn("rounded-xl border py-2.5 font-semibold transition", form.type === "given" ? "border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : "border-border hover:bg-muted")}>ধার দিয়েছি (পাওনা)</button>
              <button onClick={() => setForm({ ...form, type: "taken" })} className={cn("rounded-xl border py-2.5 font-semibold transition", form.type === "taken" ? "border-destructive bg-destructive/10 text-destructive" : "border-border hover:bg-muted")}>ধার নিয়েছি (দেনা)</button>
            </div>
            <Field label="ব্যক্তির নাম *"><input value={form.person} onChange={e => setForm({ ...form, person: e.target.value })} placeholder="যেমন: রাফি আহমেদ" className={inputCls} /></Field>
            <Field label="মোবাইল নম্বর"><input value={form.phone ?? ""} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="যেমন: 01711-000123" inputMode="tel" className={inputCls} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="টাকার পরিমাণ (৳) *"><input type="number" min="0" step="any" value={form.amount || ""} onChange={e => setForm({ ...form, amount: num(e.target.value) })} placeholder="যেমন: ১৫০০" className={inputCls} /></Field>
              <Field label="ইতিমধ্যে পরিশোধিত (৳)"><input type="number" min="0" step="any" value={form.returnedAmount || ""} onChange={e => setForm({ ...form, returnedAmount: num(e.target.value) })} placeholder="০" className={inputCls} /></Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="ধারের তারিখ"><input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} className={inputCls} /></Field>
              <Field label="ফেরতের তারিখ (ঐচ্ছিক)"><input type="date" value={form.dueDate ?? ""} onChange={e => setForm({ ...form, dueDate: e.target.value || undefined })} className={inputCls} /></Field>
            </div>
            <Field label="বিবরণ"><input value={form.note ?? ""} onChange={e => setForm({ ...form, note: e.target.value })} placeholder="যেমন: বই কেনার জন্য নিয়েছিল" className={inputCls} /></Field>
            <button onClick={save} className="w-full rounded-xl bg-primary py-3 font-semibold text-primary-foreground transition hover:opacity-90">সংরক্ষণ করুন</button>
          </div>
        )}
      </Modal>

      <Modal open={!!returnFor} onClose={() => setReturnFor(null)} title={returnFor?.type === "given" ? "ফেরত পেয়েছি" : "পরিশোধ করেছি"}>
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
