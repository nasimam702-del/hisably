import { useMemo, useState } from "react";
import { Plus, Pencil, Trash2, ShoppingCart, Check, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { useFinance, newId, EXPENSE_CATEGORIES, type ShoppingItem } from "@/lib/store";
import { formatMoney, bnDate, todayStr, num } from "@/lib/format";
import { Field, Modal, ConfirmModal, SectionTitle, EmptyState, inputCls } from "@/components/ui-bits";
import { cn } from "@/lib/utils";

const blank = (): ShoppingItem => ({ id: "", product: "", estPrice: 0, status: "pending", category: "কেনাকাটা", note: "" });

export default function Shopping() {
  const { data, update } = useFinance();
  const numeral = data.settings.numeral;
  const [form, setForm] = useState<ShoppingItem | null>(null);
  const [delId, setDelId] = useState<string | null>(null);
  const [buyTarget, setBuyTarget] = useState<ShoppingItem | null>(null);
  const [actual, setActual] = useState("");

  const pending = data.shopping.filter(s => s.status === "pending");
  const bought = data.shopping.filter(s => s.status === "bought");
  const needed = pending.reduce((a, s) => a + (s.estPrice || 0), 0);
  const totalBudget = data.shopping.reduce((a, s) => a + (s.estPrice || 0), 0);
  const boughtCost = bought.reduce((a, s) => a + (s.actualPrice ?? s.estPrice ?? 0), 0);
  const sorted = useMemo(() => [...data.shopping].sort((a, b) => (a.status === b.status ? 0 : a.status === "pending" ? -1 : 1)), [data.shopping]);

  const save = () => {
    if (!form || !form.product.trim() || !(form.estPrice > 0)) { toast.error("পণ্যের নাম ও আনুমানিক দাম দিন"); return; }
    update(d => {
      const exists = d.shopping.some(x => x.id === form.id);
      return { ...d, shopping: exists ? d.shopping.map(x => x.id === form.id ? form : x) : [...d.shopping, { ...form, id: newId() }] };
    });
    toast.success("কেনাকাটার তালিকায় যোগ হয়েছে");
    setForm(null);
  };

  const markBought = () => {
    if (!buyTarget) return;
    const price = num(actual) || buyTarget.estPrice;
    update(d => ({
      ...d,
      shopping: d.shopping.map(x => x.id === buyTarget.id ? { ...x, status: "bought" as const, actualPrice: price, date: todayStr() } : x),
      expenses: [...d.expenses, { id: newId(), item: buyTarget.product, category: buyTarget.category || "কেনাকাটা", amount: price, date: todayStr(), note: "কেনাকাটার তালিকা থেকে কেনা" }],
    }));
    toast.success("কেনা হয়েছে! খরচের হিসাবেও যোগ হয়েছে");
    setBuyTarget(null); setActual("");
  };

  const markPending = (item: ShoppingItem) => {
    update(d => ({ ...d, shopping: d.shopping.map(x => x.id === item.id ? { ...x, status: "pending" as const, actualPrice: undefined, date: undefined } : x) }));
    toast.success("আবার 'কিনতে হবে' করা হয়েছে");
  };

  const remove = (id: string) => { update(d => ({ ...d, shopping: d.shopping.filter(x => x.id !== id) })); toast.success("মুছে ফেলা হয়েছে"); };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <SectionTitle title="কেনাকাটার তালিকা" sub="কী কী কিনতে হবে, কত টাকা লাগবে — সব এক জায়গায়" />
        <button onClick={() => setForm(blank())} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 font-semibold text-primary-foreground shadow transition hover:opacity-90">
          <Plus className="h-4.5 w-4.5" /> নতুন পণ্য যোগ করুন
        </button>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          { label: "সব কিনতে মোট লাগবে", value: formatMoney(needed, numeral) },
          { label: "কেনাকাটার মোট বাজেট", value: formatMoney(totalBudget, numeral) },
          { label: "কেনা হয়েছে (প্রকৃত খরচ)", value: formatMoney(boughtCost, numeral) },
          { label: "কেনা বাকি আছে", value: `${numeral === "bn" ? String(pending.length).replace(/[0-9]/g, c => "০১২৩৪৫৬৭৮৯"[Number(c)]) : pending.length}টি জিনিস` },
        ].map(c => (
          <div key={c.label} className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <p className="text-xs font-medium text-muted-foreground">{c.label}</p>
            <p className="mt-1 text-lg font-bold sm:text-xl">{c.value}</p>
          </div>
        ))}
      </div>

      {sorted.length === 0 ? (
        <EmptyState icon={<ShoppingCart className="h-12 w-12" />} text="কেনাকাটার তালিকা খালি" hint="খাতা, কলম, ব্যাগ — যা যা কিনতে চান যোগ করুন" />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          {sorted.map(s => {
            const isPending = s.status === "pending";
            return (
              <div key={s.id} className={cn("flex items-center gap-3 border-b border-border px-4 py-3.5 last:border-b-0", !isPending && "opacity-75")}>
                <button
                  onClick={() => isPending ? (setBuyTarget(s), setActual(String(s.estPrice))) : markPending(s)}
                  className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 transition", isPending ? "border-border hover:border-emerald-500 hover:bg-emerald-500/10" : "border-emerald-500 bg-emerald-500 text-white")}
                  aria-label={isPending ? "কেনা হয়েছে হিসেবে চিহ্নিত করুন" : "আবার বাকি করুন"}
                >
                  {!isPending && <Check className="h-4.5 w-4.5" strokeWidth={3} />}
                </button>
                <div className="min-w-0 flex-1">
                  <p className={cn("truncate font-medium", !isPending && "line-through decoration-muted-foreground/50")}>{s.product}</p>
                  <p className="text-xs text-muted-foreground">
                    {s.category ? `${s.category} · ` : ""}
                    {isPending ? <span className="font-semibold text-amber-600 dark:text-amber-400">কিনতে হবে</span> : <>কেনা হয়েছে{s.date ? ` · ${bnDate(s.date, numeral)}` : ""}</>}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold">{formatMoney(s.estPrice, numeral)}</p>
                  {!isPending && s.actualPrice != null && (
                    <p className={cn("text-xs font-medium", s.actualPrice <= s.estPrice ? "text-emerald-600" : "text-destructive")}>প্রকৃত: {formatMoney(s.actualPrice, numeral)}</p>
                  )}
                </div>
                <button onClick={() => setForm(s)} className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground" aria-label="সম্পাদনা"><Pencil className="h-4 w-4" /></button>
                <button onClick={() => setDelId(s.id)} className="rounded-lg p-2 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive" aria-label="মুছুন"><Trash2 className="h-4 w-4" /></button>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? "পণ্য সম্পাদনা করুন" : "কেনাকাটার তালিকায় যোগ করুন"}>
        {form && (
          <div className="space-y-4">
            <Field label="পণ্যের নাম *"><input value={form.product} onChange={e => setForm({ ...form, product: e.target.value })} placeholder="যেমন: খাতা" className={inputCls} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="আনুমানিক দাম (৳) *"><input type="number" min="0" step="any" value={form.estPrice || ""} onChange={e => setForm({ ...form, estPrice: num(e.target.value) })} placeholder="৫০" className={inputCls} /></Field>
              <Field label="ক্যাটাগরি">
                <select value={form.category ?? "কেনাকাটা"} onChange={e => setForm({ ...form, category: e.target.value })} className={inputCls}>
                  {EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </Field>
            </div>
            <Field label="বিবরণ"><input value={form.note ?? ""} onChange={e => setForm({ ...form, note: e.target.value })} placeholder="যেমন: ২টি খাতা লাগবে" className={inputCls} /></Field>
            <button onClick={save} className="w-full rounded-xl bg-primary py-3 font-semibold text-primary-foreground transition hover:opacity-90">সংরক্ষণ করুন</button>
          </div>
        )}
      </Modal>

      <Modal open={!!buyTarget} onClose={() => setBuyTarget(null)} title="কেনা সম্পন্ন করুন">
        {buyTarget && (
          <div className="space-y-4">
            <p className="text-[15px]"><span className="font-bold">{buyTarget.product}</span> — আনুমানিক দাম {formatMoney(buyTarget.estPrice, numeral)}</p>
            <Field label="প্রকৃত খরচ (৳)"><input type="number" min="0" step="any" value={actual} onChange={e => setActual(e.target.value)} className={inputCls} /></Field>
            <p className="text-xs text-muted-foreground">কেনা নিশ্চিত করলে এই টাকা স্বয়ংক্রিয়ভাবে দৈনিক খরচে যোগ হয়ে যাবে।</p>
            <button onClick={markBought} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 font-semibold text-white transition hover:opacity-90"><Check className="h-5 w-5" /> কেনা হয়েছে</button>
            <button onClick={() => setBuyTarget(null)} className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border py-2.5 font-medium transition hover:bg-muted"><Undo2 className="h-4 w-4" /> পরে কিনব</button>
          </div>
        )}
      </Modal>
      <ConfirmModal open={!!delId} onClose={() => setDelId(null)} onConfirm={() => delId && remove(delId)} title="পণ্য মুছে ফেলবেন?" message="এই পণ্যটি কেনাকাটার তালিকা থেকে মুছে যাবে।" />
    </div>
  );
}
