import { useState } from "react";
import { Plus, Pencil, Trash2, PiggyBank, Landmark } from "lucide-react";
import { toast } from "sonner";
import { useFinance, newId, type Saving, type BankAccount } from "@/lib/store";
import { formatMoney, bnDate, todayStr, num, summarize } from "@/lib/format";
import { Field, Modal, ConfirmModal, SectionTitle, EmptyState, inputCls } from "@/components/ui-bits";

const blankSaving = (): Saving => ({ id: "", title: "মাসিক সঞ্চয়", amount: 0, date: todayStr(), note: "", bankId: "", bankName: "" });
const blankBank = (): BankAccount => ({ id: "", bankName: "", accountName: "", accountNumber: "", balance: 0, note: "" });

export default function Savings() {
  const { data, update } = useFinance();
  const numeral = data.settings.numeral;
  const [form, setForm] = useState<Saving | null>(null);
  const [delId, setDelId] = useState<string | null>(null);
  const [bankForm, setBankForm] = useState<BankAccount | null>(null);
  const [delBankId, setDelBankId] = useState<string | null>(null);
  const s = summarize(data);
  const sorted = [...data.savings].sort((a, b) => b.date.localeCompare(a.date));
  const banks = data.banks ?? [];
  const totalBank = banks.reduce((a, b) => a + (b.balance || 0), 0);
  const bankOf = (sv: Saving) => banks.find(b => b.id === sv.bankId) || (sv.bankName ? { bankName: sv.bankName } as BankAccount : undefined);

  const save = () => {
    if (!form || !form.title.trim() || !(form.amount > 0)) { toast.error("শিরোনাম ও সঠিক টাকার পরিমাণ দিন"); return; }
    const bank = banks.find(b => b.id === form.bankId);
    const toSave: Saving = { ...form, bankName: bank ? bank.bankName : (form.bankId ? form.bankName : "") };
    update(d => {
      const exists = d.savings.some(x => x.id === toSave.id);
      const savings = exists ? d.savings.map(x => x.id === toSave.id ? toSave : x) : [...d.savings, { ...toSave, id: newId() }];
      // Money put into a bank increases that bank's balance (same money, shown once in অবশিষ্ট হিসাব).
      let banksNext = d.banks ?? [];
      if (bank && !exists) banksNext = banksNext.map(b => b.id === bank.id ? { ...b, balance: (b.balance || 0) + toSave.amount } : b);
      return { ...d, savings, banks: banksNext };
    });
    toast.success("সঞ্চয় সংরক্ষণ হয়েছে");
    setForm(null);
  };

  const remove = (id: string) => { update(d => ({ ...d, savings: d.savings.filter(x => x.id !== id) })); toast.success("মুছে ফেলা হয়েছে"); };

  const saveBank = () => {
    if (!bankForm || !bankForm.bankName.trim()) { toast.error("ব্যাংকের নাম দিন"); return; }
    update(d => {
      const exists = (d.banks ?? []).some(x => x.id === bankForm.id);
      return { ...d, banks: exists ? (d.banks ?? []).map(x => x.id === bankForm.id ? bankForm : x) : [...(d.banks ?? []), { ...bankForm, id: newId() }] };
    });
    toast.success("ব্যাংক সংরক্ষণ হয়েছে");
    setBankForm(null);
  };

  const removeBank = (id: string) => {
    update(d => ({
      ...d,
      banks: (d.banks ?? []).filter(x => x.id !== id),
      savings: d.savings.map(x => x.bankId === id ? { ...x, bankId: "", bankName: x.bankName } : x),
    }));
    toast.success("ব্যাংক মুছে ফেলা হয়েছে");
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <SectionTitle title="সঞ্চয়" sub="টাকা বাঁচানোর হিসাব — সঞ্চয় ও খরচ আলাদা করে গণনা হয়" />
        <button onClick={() => setForm(blankSaving())} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 font-semibold text-primary-foreground shadow transition hover:opacity-90">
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

      {/* Bank accounts */}
      <div className="mb-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-lg font-bold"><Landmark className="h-5 w-5 text-primary" /> ব্যাংক অ্যাকাউন্ট</h3>
          <button onClick={() => setBankForm(blankBank())} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-2 text-sm font-semibold shadow-sm transition hover:bg-muted">
            <Plus className="h-4 w-4" /> ব্যাংক যোগ করুন
          </button>
        </div>
        {banks.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border bg-card/60 px-5 py-6 text-center text-sm text-muted-foreground">
            এখনো কোনো ব্যাংক যোগ হয়নি। “ব্যাংক যোগ করুন” বোতামে চাপ দিয়ে আপনার ব্যাংক অ্যাকাউন্ট যোগ করুন — সঞ্চয়ের টাকা কোন ব্যাংকে আছে সেটাও দেখা যাবে।
          </p>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {banks.map(b => (
                <div key={b.id} className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Landmark className="h-5 w-5" /></span>
                      <div>
                        <p className="font-bold">{b.bankName}</p>
                        {(b.accountName || b.accountNumber) && <p className="text-xs text-muted-foreground">{[b.accountName, b.accountNumber].filter(Boolean).join(" · ")}</p>}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => setBankForm(b)} className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground" aria-label="সম্পাদনা"><Pencil className="h-4 w-4" /></button>
                      <button onClick={() => setDelBankId(b.id)} className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive" aria-label="মুছুন"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                  <p className="mt-3 text-2xl font-bold text-primary">{formatMoney(b.balance || 0, numeral)}</p>
                  <p className="text-xs text-muted-foreground">বর্তমান ব্যালেন্স{b.note ? ` · ${b.note}` : ""}</p>
                </div>
              ))}
            </div>
            <p className="mt-2 text-sm text-muted-foreground">সব ব্যাংকে মোট: <span className="font-bold text-foreground">{formatMoney(totalBank, numeral)}</span></p>
          </>
        )}
      </div>

      <h3 className="mb-3 text-lg font-bold">সঞ্চয়ের তালিকা</h3>
      {sorted.length === 0 ? (
        <EmptyState icon={<PiggyBank className="h-12 w-12" />} text="এখনো কোনো সঞ্চয় নেই" hint="প্রতি মাসে অল্প অল্প করে সঞ্চয় যোগ করুন" />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          {sorted.map(x => {
            const bk = bankOf(x);
            return (
              <div key={x.id} className="flex items-center gap-3 border-b border-border px-4 py-3.5 last:border-b-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600"><PiggyBank className="h-5 w-5" /></div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{x.title} {x.note && <span className="text-sm font-normal text-muted-foreground">({x.note})</span>}</p>
                  <p className="text-xs text-muted-foreground">
                    {bnDate(x.date, numeral)}
                    {bk && <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 font-medium text-primary"><Landmark className="h-3 w-3" />{bk.bankName}</span>}
                  </p>
                </div>
                <span className="font-bold text-amber-600 dark:text-amber-400">{formatMoney(x.amount, numeral)}</span>
                <button onClick={() => setForm(x)} className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground" aria-label="সম্পাদনা"><Pencil className="h-4 w-4" /></button>
                <button onClick={() => setDelId(x.id)} className="rounded-lg p-2 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive" aria-label="মুছুন"><Trash2 className="h-4 w-4" /></button>
              </div>
            );
          })}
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
            <Field label="কোন ব্যাংকে রাখছেন?">
              <select value={form.bankId ?? ""} onChange={e => setForm({ ...form, bankId: e.target.value })} className={inputCls}>
                <option value="">ব্যাংক ছাড়া (হাতে রাখা)</option>
                {banks.map(b => <option key={b.id} value={b.id}>{b.bankName}{b.accountNumber ? ` (${b.accountNumber})` : ""}</option>)}
                {form.bankName && !banks.some(b => b.id === form.bankId) && <option value={form.bankId ?? ""}>{form.bankName} (আগের হিসাব)</option>}
              </select>
            </Field>
            {banks.length === 0 && <p className="-mt-2 text-xs text-muted-foreground">ব্যাংক যোগ করতে উপরের “ব্যাংক যোগ করুন” বোতাম ব্যবহার করুন।</p>}
            <Field label="বিবরণ"><input value={form.note ?? ""} onChange={e => setForm({ ...form, note: e.target.value })} placeholder="যেমন: জানুয়ারি" className={inputCls} /></Field>
            <button onClick={save} className="w-full rounded-xl bg-primary py-3 font-semibold text-primary-foreground transition hover:opacity-90">সংরক্ষণ করুন</button>
          </div>
        )}
      </Modal>

      <Modal open={!!bankForm} onClose={() => setBankForm(null)} title={bankForm?.id ? "ব্যাংক সম্পাদনা করুন" : "নতুন ব্যাংক যোগ করুন"}>
        {bankForm && (
          <div className="space-y-4">
            <Field label="ব্যাংকের নাম *"><input value={bankForm.bankName} onChange={e => setBankForm({ ...bankForm, bankName: e.target.value })} placeholder="যেমন: ইসলামী ব্যাংক / বিকাশ / নগদ" className={inputCls} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="অ্যাকাউন্টের নাম"><input value={bankForm.accountName ?? ""} onChange={e => setBankForm({ ...bankForm, accountName: e.target.value })} placeholder="আপনার নাম" className={inputCls} /></Field>
              <Field label="অ্যাকাউন্ট নম্বর"><input value={bankForm.accountNumber ?? ""} onChange={e => setBankForm({ ...bankForm, accountNumber: e.target.value })} placeholder="যেমন: 1234-5678" className={inputCls} /></Field>
            </div>
            <Field label="বর্তমান ব্যালেন্স (৳)"><input type="number" min="0" step="any" value={bankForm.balance || ""} onChange={e => setBankForm({ ...bankForm, balance: num(e.target.value) })} placeholder="যেমন: ৫০০০" className={inputCls} /></Field>
            <Field label="বিবরণ"><input value={bankForm.note ?? ""} onChange={e => setBankForm({ ...bankForm, note: e.target.value })} placeholder="যেমন: সঞ্চয়ের টাকা এখানে রাখা" className={inputCls} /></Field>
            <button onClick={saveBank} className="w-full rounded-xl bg-primary py-3 font-semibold text-primary-foreground transition hover:opacity-90">সংরক্ষণ করুন</button>
          </div>
        )}
      </Modal>
      <ConfirmModal open={!!delId} onClose={() => setDelId(null)} onConfirm={() => delId && remove(delId)} title="সঞ্চয় মুছে ফেলবেন?" message="এই সঞ্চয়ের হিসাব স্থায়ীভাবে মুছে যাবে।" />
      <ConfirmModal open={!!delBankId} onClose={() => setDelBankId(null)} onConfirm={() => delBankId && removeBank(delBankId)} title="ব্যাংক মুছে ফেলবেন?" message="এই ব্যাংকের হিসাব মুছে যাবে। আগের সঞ্চয়ের তালিকায় ব্যাংকের নাম থেকে যাবে।" />
    </div>
  );
}
