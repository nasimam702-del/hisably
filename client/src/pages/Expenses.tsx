import { useMemo, useState } from "react";
import { Plus, Search, Pencil, Trash2, Receipt, CalendarDays, List, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { useFinance, newId, EXPENSE_CATEGORIES, type Expense } from "@/lib/store";
import { formatMoney, bnDate, todayStr, toBn, weekdayBn, num } from "@/lib/format";
import { Field, Modal, ConfirmModal, SectionTitle, EmptyState, inputCls } from "@/components/ui-bits";
import { cn } from "@/lib/utils";

const blank = (): Expense => ({ id: "", item: "", category: "খাবার", amount: 0, date: todayStr(), note: "" });

export default function Expenses() {
  const { data, update } = useFinance();
  const numeral = data.settings.numeral;
  const [form, setForm] = useState<Expense | null>(null);
  const [delId, setDelId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState("সব");
  const [view, setView] = useState<"list" | "calendar">("list");
  const [calMonth, setCalMonth] = useState(todayStr().slice(0, 7));

  const today = todayStr();
  const yDate = new Date(); yDate.setDate(yDate.getDate() - 1);
  const yesterday = `${yDate.getFullYear()}-${String(yDate.getMonth() + 1).padStart(2, "0")}-${String(yDate.getDate()).padStart(2, "0")}`;
  const todayTotal = data.expenses.filter(e => e.date === today).reduce((a, e) => a + e.amount, 0);
  const yesterdayTotal = data.expenses.filter(e => e.date === yesterday).reduce((a, e) => a + e.amount, 0);
  const diff = todayTotal - yesterdayTotal;

  const filtered = useMemo(() => {
    return data.expenses
      .filter(e => (catFilter === "সব" || e.category === catFilter) && (query.trim() === "" || `${e.item} ${e.category} ${e.note ?? ""}`.toLowerCase().includes(query.toLowerCase())))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [data.expenses, catFilter, query]);

  const grouped = useMemo(() => {
    const m = new Map<string, Expense[]>();
    filtered.forEach(e => { const arr = m.get(e.date) ?? []; arr.push(e); m.set(e.date, arr); });
    return Array.from(m.entries());
  }, [filtered]);

  const save = () => {
    if (!form || !form.item.trim() || !(form.amount > 0)) { toast.error("জিনিসের নাম ও সঠিক দাম দিন"); return; }
    update(d => {
      const exists = d.expenses.some(x => x.id === form.id);
      return { ...d, expenses: exists ? d.expenses.map(x => x.id === form.id ? form : x) : [...d.expenses, { ...form, id: newId() }] };
    });
    toast.success("খরচ সংরক্ষণ হয়েছে");
    setForm(null);
  };

  const remove = (id: string) => { update(d => ({ ...d, expenses: d.expenses.filter(x => x.id !== id) })); toast.success("মুছে ফেলা হয়েছে"); };

  const [cy, cm] = calMonth.split("-").map(Number);
  const firstDay = new Date(cy, cm - 1, 1);
  const startOffset = firstDay.getDay();
  const daysInMonth = new Date(cy, cm, 0).getDate();
  const calCells: (string | null)[] = [...Array(startOffset).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => `${calMonth}-${String(i + 1).padStart(2, "0")}`)];
  const dayTotal = (iso: string) => data.expenses.filter(e => e.date === iso).reduce((a, e) => a + e.amount, 0);
  const shiftMonth = (n: number) => { const d = new Date(cy, cm - 1 + n, 1); setCalMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`); };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <SectionTitle title="দৈনিক খরচের হিসাব" sub="প্রতিদিন কী কিনলেন, কত খরচ হলো — সব এখানে লিখুন" />
        <button onClick={() => setForm(blank())} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 font-semibold text-primary-foreground shadow transition hover:opacity-90">
          <Plus className="h-4.5 w-4.5" /> নতুন খরচ যোগ করুন
        </button>
      </div>

      <div className="mb-5 grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-border bg-card p-4 text-center shadow-sm">
          <p className="text-xs font-medium text-muted-foreground">আজকের খরচ</p>
          <p className="mt-1 text-lg font-bold sm:text-xl">{formatMoney(todayTotal, numeral)}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4 text-center shadow-sm">
          <p className="text-xs font-medium text-muted-foreground">গতকালের খরচ</p>
          <p className="mt-1 text-lg font-bold sm:text-xl">{formatMoney(yesterdayTotal, numeral)}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4 text-center shadow-sm">
          <p className="text-xs font-medium text-muted-foreground">পার্থক্য (আজ − গতকাল)</p>
          <p className={cn("mt-1 text-lg font-bold sm:text-xl", diff > 0 ? "text-destructive" : diff < 0 ? "text-emerald-600" : "")}>
            {diff === 0 ? formatMoney(0, numeral) : `${diff > 0 ? "+" : "−"}${formatMoney(Math.abs(diff), numeral)}`}
          </p>
        </div>
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="খুঁজুন — জিনিস, ক্যাটাগরি, বিবরণ..." className={cn(inputCls, "pl-10")} />
        </div>
        <select value={catFilter} onChange={e => setCatFilter(e.target.value)} className={cn(inputCls, "w-auto")}>
          <option value="সব">সব ক্যাটাগরি</option>
          {EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <div className="flex overflow-hidden rounded-xl border border-border">
          <button onClick={() => setView("list")} className={cn("inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium", view === "list" ? "bg-primary text-primary-foreground" : "bg-card hover:bg-muted")}><List className="h-4 w-4" /> তালিকা</button>
          <button onClick={() => setView("calendar")} className={cn("inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium", view === "calendar" ? "bg-primary text-primary-foreground" : "bg-card hover:bg-muted")}><CalendarDays className="h-4 w-4" /> ক্যালেন্ডার</button>
        </div>
      </div>

      {view === "list" ? (
        grouped.length === 0 ? (
          <EmptyState icon={<Receipt className="h-12 w-12" />} text="কোনো খরচ পাওয়া যায়নি" hint="উপরে 'নতুন খরচ যোগ করুন' বোতামে ক্লিক করে প্রথম খরচ লিখুন" />
        ) : (
          <div className="space-y-5">
            {grouped.map(([date, items]) => (
              <div key={date}>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="font-semibold">{bnDate(date, numeral)} <span className="text-sm font-normal text-muted-foreground">· {weekdayBn(date)}</span></h3>
                  <span className="text-sm font-semibold text-destructive">−{formatMoney(items.reduce((a, e) => a + e.amount, 0), numeral)}</span>
                </div>
                <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                  {items.map(e => (
                    <div key={e.id} className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-b-0">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{e.item} {e.note && <span className="text-sm font-normal text-muted-foreground">({e.note})</span>}</p>
                        <span className="mt-0.5 inline-block rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-secondary-foreground">{e.category}</span>
                      </div>
                      <span className="font-bold text-destructive">−{formatMoney(e.amount, numeral)}</span>
                      <button onClick={() => setForm(e)} className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground" aria-label="সম্পাদনা"><Pencil className="h-4 w-4" /></button>
                      <button onClick={() => setDelId(e.id)} className="rounded-lg p-2 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive" aria-label="মুছুন"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
          <div className="mb-4 flex items-center justify-between">
            <button onClick={() => shiftMonth(-1)} className="rounded-full p-2 hover:bg-muted" aria-label="আগের মাস"><ChevronLeft className="h-5 w-5" /></button>
            <h3 className="font-bold">{bnDate(`${calMonth}-01`, numeral).replace(numeral === "bn" ? toBn("1") : "1", "")}</h3>
            <button onClick={() => shiftMonth(1)} className="rounded-full p-2 hover:bg-muted" aria-label="পরের মাস"><ChevronRight className="h-5 w-5" /></button>
          </div>
          <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-semibold text-muted-foreground sm:text-xs">
            {["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহ", "শুক্র", "শনি"].map(d => <div key={d} className="py-1">{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {calCells.map((iso, i) => {
              if (!iso) return <div key={i} />;
              const total = dayTotal(iso);
              return (
                <div key={i} className={cn("min-h-[64px] rounded-xl border p-1.5 sm:min-h-[84px] sm:p-2", iso === today ? "border-[var(--gold)] bg-accent" : total > 0 ? "border-border bg-muted/50" : "border-transparent")}>
                  <p className="text-xs font-semibold sm:text-sm">{numeral === "bn" ? toBn(iso.slice(8)) : iso.slice(8)}</p>
                  {total > 0 && <p className="mt-0.5 truncate text-[10px] font-bold text-destructive sm:text-[11px]">−{formatMoney(total, numeral)}</p>}
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-center text-sm text-muted-foreground">এই মাসের মোট খরচ: <span className="font-bold text-foreground">{formatMoney(calCells.reduce((a, iso) => a + (iso ? dayTotal(iso) : 0), 0), numeral)}</span></p>
        </div>
      )}

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? "খরচ সম্পাদনা করুন" : "নতুন খরচ যোগ করুন"}>
        {form && (
          <div className="space-y-4">
            <Field label="কী কিনেছি *"><input value={form.item} onChange={e => setForm({ ...form, item: e.target.value })} placeholder="যেমন: খাতা" className={inputCls} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="ক্যাটাগরি">
                <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className={inputCls}>
                  {EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </Field>
              <Field label="দাম (৳) *"><input type="number" min="0" step="any" value={form.amount || ""} onChange={e => setForm({ ...form, amount: num(e.target.value) })} placeholder="৫০" className={inputCls} /></Field>
            </div>
            <Field label="তারিখ"><input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} className={inputCls} /></Field>
            <Field label="বিবরণ"><input value={form.note ?? ""} onChange={e => setForm({ ...form, note: e.target.value })} placeholder="যেমন: ২টি খাতা" className={inputCls} /></Field>
            <button onClick={save} className="w-full rounded-xl bg-primary py-3 font-semibold text-primary-foreground transition hover:opacity-90">সংরক্ষণ করুন</button>
          </div>
        )}
      </Modal>
      <ConfirmModal open={!!delId} onClose={() => setDelId(null)} onConfirm={() => delId && remove(delId)} title="খরচ মুছে ফেলবেন?" message="এই খরচের হিসাব স্থায়ীভাবে মুছে যাবে।" />
    </div>
  );
}
