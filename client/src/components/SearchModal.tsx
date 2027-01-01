import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { Search, X } from "lucide-react";
import { useFinance } from "@/lib/store";
import { formatMoney, bnDate } from "@/lib/format";

export default function SearchModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data } = useFinance();
  const numeral = data.settings.numeral;
  const [q, setQ] = useState("");

  useEffect(() => { if (open) setQ(""); }, [open]);

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return [];
    const out: { label: string; sub: string; amount: string; href: string; kind: string }[] = [];
    data.expenses.forEach(e => { if (`${e.item} ${e.category} ${e.note ?? ""}`.toLowerCase().includes(needle)) out.push({ label: e.item, sub: `খরচ · ${e.category} · ${bnDate(e.date, numeral)}`, amount: `−${formatMoney(e.amount, numeral)}`, href: "/expenses", kind: "খরচ" }); });
    data.incomes.forEach(i => { if (`${i.source} ${i.note ?? ""}`.toLowerCase().includes(needle)) out.push({ label: i.source, sub: `আয় · ${bnDate(i.date, numeral)}`, amount: `+${formatMoney(i.amount, numeral)}`, href: "/income", kind: "আয়" }); });
    data.shopping.forEach(sItem => { if (`${sItem.product} ${sItem.category ?? ""} ${sItem.note ?? ""}`.toLowerCase().includes(needle)) out.push({ label: sItem.product, sub: `কেনাকাটা · ${sItem.status === "pending" ? "কিনতে হবে" : "কেনা হয়েছে"}`, amount: formatMoney(sItem.estPrice, numeral), href: "/shopping", kind: "কেনাকাটা" }); });
    data.bills.forEach(b => { if (`${b.name} ${b.note ?? ""}`.toLowerCase().includes(needle)) out.push({ label: b.name, sub: `বিল · ${b.status === "paid" ? "পরিশোধিত" : "বকেয়া"} · ${bnDate(b.dueDate, numeral)}`, amount: formatMoney(b.amount, numeral), href: "/bills", kind: "বিল" }); });
    data.savings.forEach(sItem => { if (`${sItem.title} ${sItem.note ?? ""}`.toLowerCase().includes(needle)) out.push({ label: sItem.title, sub: `সঞ্চয় · ${bnDate(sItem.date, numeral)}`, amount: formatMoney(sItem.amount, numeral), href: "/savings", kind: "সঞ্চয়" }); });
    (data.studentFees ?? []).forEach(f => { if (`${f.title} ${f.note ?? ""}`.toLowerCase().includes(needle)) out.push({ label: f.title, sub: `Student Fee · বাকি ${formatMoney(Math.max(0, f.amount - f.paidAmount), numeral)} · ${bnDate(f.dueDate, numeral)}`, amount: formatMoney(f.amount, numeral), href: "/student", kind: "ফি" }); });
    (data.exams ?? []).forEach(e => { if (`${e.subject} ${e.note ?? ""}`.toLowerCase().includes(needle)) out.push({ label: e.subject, sub: `পরীক্ষা · ${bnDate(e.date, numeral)}`, amount: "🎓", href: "/student", kind: "পরীক্ষা" }); });
    data.loans.forEach(l => { if (`${l.person} ${l.note ?? ""}`.toLowerCase().includes(needle)) out.push({ label: l.person, sub: `ধার ও পাওনা · ${l.type === "given" ? "ধার দিয়েছেন" : "ধার নিয়েছেন"}`, amount: formatMoney(l.amount, numeral), href: "/loans", kind: "ধার" }); });
    return out.slice(0, 30);
  }, [q, data, numeral]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-[8vh] backdrop-blur-[2px]" onClick={onClose}>
      <div className="w-full max-w-xl overflow-hidden rounded-3xl bg-card shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-border px-4">
          <Search className="h-5 w-5 text-muted-foreground" />
          <input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="পুরোনো হিসাব খুঁজুন — লেনদেন, কেনাকাটা, বিল..." className="flex-1 bg-transparent py-3.5 text-[15px] focus:outline-none" />
          <button onClick={onClose} className="rounded-full p-1.5 text-muted-foreground hover:bg-muted" aria-label="বন্ধ করুন"><X className="h-5 w-5" /></button>
        </div>
        <div className="max-h-[55vh] overflow-y-auto p-2">
          {q.trim() === "" ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">কিছু লিখলেই সব বিভাগ থেকে মিল পাওয়া হিসাব দেখা যাবে</p>
          ) : results.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">“{q}” এর জন্য কোনো হিসাব পাওয়া যায়নি</p>
          ) : (
            results.map((r, i) => (
              <Link key={i} href={r.href} onClick={onClose} className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-muted">
                <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-bold text-secondary-foreground">{r.kind}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{r.label}</span>
                  <span className="block truncate text-xs text-muted-foreground">{r.sub}</span>
                </span>
                <span className="font-bold">{r.amount}</span>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
