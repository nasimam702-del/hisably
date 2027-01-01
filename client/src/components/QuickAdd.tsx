import { useState } from "react";
import { Receipt, TrendingUp, ShoppingCart, PiggyBank, FileText } from "lucide-react";
import { toast } from "sonner";
import { useFinance, newId, EXPENSE_CATEGORIES } from "@/lib/store";
import { todayStr, num } from "@/lib/format";
import { Field, Modal, inputCls } from "@/components/ui-bits";
import { cn } from "@/lib/utils";

type Kind = "expense" | "income" | "shopping" | "saving" | "bill";

export default function QuickAdd({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { update } = useFinance();
  const [kind, setKind] = useState<Kind>("expense");
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("খাবার");
  const [date, setDate] = useState(todayStr());

  const kinds: { id: Kind; label: string; icon: React.ReactNode; nameLabel: string; amtLabel: string }[] = [
    { id: "expense", label: "খরচ", icon: <Receipt className="h-5 w-5" />, nameLabel: "কী কিনেছি", amtLabel: "দাম (৳)" },
    { id: "income", label: "আয়", icon: <TrendingUp className="h-5 w-5" />, nameLabel: "আয়ের উৎস", amtLabel: "টাকার পরিমাণ (৳)" },
    { id: "shopping", label: "কেনাকাটা", icon: <ShoppingCart className="h-5 w-5" />, nameLabel: "পণ্যের নাম", amtLabel: "আনুমানিক দাম (৳)" },
    { id: "saving", label: "সঞ্চয়", icon: <PiggyBank className="h-5 w-5" />, nameLabel: "সঞ্চয়ের শিরোনাম", amtLabel: "টাকার পরিমাণ (৳)" },
    { id: "bill", label: "বিল", icon: <FileText className="h-5 w-5" />, nameLabel: "বিলের নাম", amtLabel: "টাকার পরিমাণ (৳)" },
  ];

  const submit = () => {
    const amt = num(amount);
    if (!name.trim() || !(amt > 0)) { toast.error("নাম ও সঠিক টাকার পরিমাণ দিন"); return; }
    update(d => {
      if (kind === "expense") return { ...d, expenses: [...d.expenses, { id: newId(), item: name.trim(), category, amount: amt, date }] };
      if (kind === "income") return { ...d, incomes: [...d.incomes, { id: newId(), source: name.trim(), amount: amt, date }] };
      if (kind === "shopping") return { ...d, shopping: [...d.shopping, { id: newId(), product: name.trim(), estPrice: amt, status: "pending" as const, category }] };
      if (kind === "saving") return { ...d, savings: [...d.savings, { id: newId(), title: name.trim(), amount: amt, date }] };
      return { ...d, bills: [...d.bills, { id: newId(), name: name.trim(), amount: amt, dueDate: date, status: "pending" as const }] };
    });
    toast.success("নতুন হিসাব যোগ হয়েছে");
    setName(""); setAmount(""); setDate(todayStr());
    onClose();
  };

  const active = kinds.find(k => k.id === kind)!;

  return (
    <Modal open={open} onClose={onClose} title="নতুন হিসাব যোগ করুন">
      <div className="mb-4 grid grid-cols-5 gap-1.5">
        {kinds.map(k => (
          <button key={k.id} onClick={() => setKind(k.id)} className={cn("flex flex-col items-center gap-1 rounded-xl border px-1 py-2.5 text-xs font-semibold transition", kind === k.id ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted")}>
            {k.icon}{k.label}
          </button>
        ))}
      </div>
      <div className="space-y-4">
        <Field label={`${active.nameLabel} *`}><input value={name} onChange={e => setName(e.target.value)} placeholder={kind === "expense" ? "যেমন: খাতা" : kind === "income" ? "যেমন: বেতন" : kind === "bill" ? "যেমন: বিদ্যুৎ বিল" : "নাম লিখুন"} className={inputCls} onKeyDown={e => e.key === "Enter" && submit()} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={`${active.amtLabel} *`}><input type="number" min="0" step="any" value={amount} onChange={e => setAmount(e.target.value)} placeholder="০" className={inputCls} /></Field>
          {(kind === "expense" || kind === "shopping") ? (
            <Field label="ক্যাটাগরি">
              <select value={category} onChange={e => setCategory(e.target.value)} className={inputCls}>
                {EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
          ) : (
            <Field label={kind === "bill" ? "শেষ তারিখ" : "তারিখ"}><input type="date" value={date} onChange={e => setDate(e.target.value)} className={inputCls} /></Field>
          )}
        </div>
        {(kind === "expense" || kind === "shopping") && (
          <Field label="তারিখ"><input type="date" value={date} onChange={e => setDate(e.target.value)} className={inputCls} /></Field>
        )}
        <button onClick={submit} className="w-full rounded-xl bg-primary py-3 font-semibold text-primary-foreground transition hover:opacity-90">যোগ করুন</button>
      </div>
    </Modal>
  );
}
