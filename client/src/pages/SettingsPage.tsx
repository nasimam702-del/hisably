import { useRef, useState } from "react";
import { Check, Download, Upload, RotateCcw, Sparkles, Sun, Moon, Leaf, RefreshCw, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useFinance, type ThemeName, type FinanceData } from "@/lib/store";
import { formatMoney, summarize } from "@/lib/format";
import { downloadJSON } from "@/lib/reports";
import { Field, Modal, SectionTitle, inputCls } from "@/components/ui-bits";
import { cn } from "@/lib/utils";

declare global {
  interface Window {
    hisablyDesktop?: {
      isDesktop: boolean;
      getVersion: () => Promise<string>;
      checkForUpdate: () => Promise<void>;
      downloadUpdate: () => Promise<void>;
      installUpdate: () => Promise<void>;
      onUpdateStatus: (cb: (p: { state: string; version?: string; percent?: number; message?: string }) => void) => () => void;
    };
  }
}

type UpdateState =
  | { kind: "idle" }
  | { kind: "checking" }
  | { kind: "available"; version?: string }
  | { kind: "downloading"; percent: number }
  | { kind: "downloaded"; version?: string }
  | { kind: "up-to-date" }
  | { kind: "error"; message?: string };

const THEMES: { id: ThemeName; name: string; desc: string; icon: React.ReactNode; swatch: string[] }[] = [
  { id: "green", name: "সবুজ ব্যাংকিং", desc: "গভীর সবুজ সাইডবার ও সোনালি অ্যাকসেন্ট", icon: <Leaf className="h-6 w-6" />, swatch: ["#0c3822", "#d9a441", "#eef2ec"] },
  { id: "minimal", name: "আধুনিক মিনিমাল", desc: "পরিষ্কার সাদা পটভূমি, নীল-সবুজ অ্যাকসেন্ট", icon: <Sun className="h-6 w-6" />, swatch: ["#ffffff", "#0a9d78", "#1f8ac0"] },
  { id: "dark", name: "ডার্ক প্রিমিয়াম", desc: "গাঢ় চারকোল, উজ্জ্বল সবুজ ও সোনালি", icon: <Moon className="h-6 w-6" />, swatch: ["#0b1116", "#2fd08c", "#f0b41c"] },
];

export default function SettingsPage() {
  const { data, update, resetAll, loadImported } = useFinance();
  const numeral = data.settings.numeral;
  const s = summarize(data);
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [nameInput, setNameInput] = useState(data.settings.userName);
  const [classInput, setClassInput] = useState(data.settings.studentClass ?? "");
  const [institutionInput, setInstitutionInput] = useState(data.settings.institution ?? "");
  const [allowanceInput, setAllowanceInput] = useState(String(data.settings.monthlyAllowance ?? ""));
  const [appVersion, setAppVersion] = useState("");
  const [upd, setUpd] = useState<UpdateState>({ kind: "idle" });

  const desktop = typeof window !== "undefined" ? window.hisablyDesktop : undefined;

  // Listen to updater events from the Electron main process.
  const [subscribed, setSubscribed] = useState(false);
  if (desktop && !subscribed) {
    setSubscribed(true);
    desktop.onUpdateStatus(p => {
      if (p.state === "checking") setUpd({ kind: "checking" });
      else if (p.state === "available") setUpd({ kind: "available", version: p.version });
      else if (p.state === "downloading") setUpd({ kind: "downloading", percent: p.percent ?? 0 });
      else if (p.state === "downloaded") setUpd({ kind: "downloaded", version: p.version });
      else if (p.state === "up-to-date") setUpd({ kind: "up-to-date" });
      else if (p.state === "error") setUpd({ kind: "error", message: p.message });
    });
    desktop.getVersion().then(setAppVersion).catch(() => {});
  }

  const setTheme = (theme: ThemeName) => {
    update(d => ({ ...d, settings: { ...d.settings, theme } }));
    toast.success("থিম পরিবর্তন হয়েছে");
  };

  const setNumeral = (n: "bn" | "en") => {
    update(d => ({ ...d, settings: { ...d.settings, numeral: n } }));
    toast.success(n === "bn" ? "বাংলা সংখ্যা চালু হয়েছে" : "English numerals enabled");
  };

  const saveName = () => {
    update(d => ({ ...d, settings: { ...d.settings, userName: nameInput.trim() } }));
    toast.success("নাম সংরক্ষণ হয়েছে");
  };

  const saveStudentProfile = () => {
    const allowance = parseFloat(allowanceInput.replace(/[^0-9.]/g, ""));
    update(d => ({ ...d, settings: { ...d.settings, studentClass: classInput.trim(), institution: institutionInput.trim(), monthlyAllowance: Number.isFinite(allowance) ? allowance : 0 } }));
    toast.success("Student profile সংরক্ষণ হয়েছে");
  };

  const onImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as FinanceData;
        if (!parsed || typeof parsed !== "object" || !("expenses" in parsed)) throw new Error("bad");
        loadImported(parsed);
        toast.success("ব্যাকআপ থেকে ডেটা পুনরুদ্ধার হয়েছে");
      } catch { toast.error("ভুল ফাইল — সঠিক Hisably ব্যাকআপ ফাইল দিন"); }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div>
      <SectionTitle title="সেটিংস" sub="আপনার পছন্দ অনুযায়ী অ্যাপটি সাজিয়ে নিন" />

      <div className="mb-5 rounded-2xl border border-border bg-card p-5 shadow-sm">
        <h3 className="mb-3 font-bold">ব্যবহারকারীর নাম</h3>
        <div className="flex gap-2">
          <input value={nameInput} onChange={e => setNameInput(e.target.value)} placeholder="আপনার নাম লিখুন" className={cn(inputCls, "max-w-sm")} />
          <button onClick={saveName} className="rounded-xl bg-primary px-4 py-2.5 font-semibold text-primary-foreground transition hover:opacity-90">সংরক্ষণ</button>
        </div>
      </div>

      <div className="mb-5 rounded-2xl border border-border bg-card p-5 shadow-sm">
        <h3 className="mb-1 flex items-center gap-2 font-bold">🎓 Student Profile</h3>
        <p className="mb-4 text-sm text-muted-foreground">আপনার ক্লাস, প্রতিষ্ঠান আর মাসের হাত খরচ লিখুন — Student Zone এ দেখা যাবে।</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="ক্লাস / বর্ষ"><input value={classInput} onChange={e => setClassInput(e.target.value)} placeholder="যেমন: দ্বাদশ শ্রেণি" className={inputCls} /></Field>
          <Field label="প্রতিষ্ঠান"><input value={institutionInput} onChange={e => setInstitutionInput(e.target.value)} placeholder="যেমন: সরকারি কলেজ" className={inputCls} /></Field>
          <Field label="মাসের হাত খরচ (৳)"><input type="number" min="0" step="any" value={allowanceInput} onChange={e => setAllowanceInput(e.target.value)} placeholder="৩০০০" className={inputCls} /></Field>
        </div>
        <button onClick={saveStudentProfile} className="mt-3 rounded-xl bg-primary px-4 py-2.5 font-semibold text-primary-foreground transition hover:opacity-90">Student Profile সংরক্ষণ করুন</button>
      </div>

      <div className="mb-5 rounded-2xl border border-border bg-card p-5 shadow-sm">
        <h3 className="mb-1 flex items-center gap-2 font-bold"><Sparkles className="h-5 w-5 text-[var(--gold)]" /> অ্যাপের থিম — তিনটিই থাকবে</h3>
        <p className="mb-4 text-sm text-muted-foreground">তিনটি ডিজাইনের যেকোনো একটি বেছে নিন; যেকোনো সময় আবার বদলাতে পারবেন।</p>
        <div className="grid gap-3 md:grid-cols-3">
          {THEMES.map(t => {
            const active = data.settings.theme === t.id;
            return (
              <button key={t.id} onClick={() => setTheme(t.id)} className={cn("rounded-2xl border-2 p-4 text-left transition", active ? "border-[var(--gold)] bg-accent/40" : "border-border hover:border-muted-foreground/40")}>
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-primary">{t.icon}</span>
                  {active && <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground"><Check className="h-4 w-4" strokeWidth={3} /></span>}
                </div>
                <div className="mb-2 flex gap-1.5">
                  {t.swatch.map(c => <span key={c} className="h-6 flex-1 rounded-md border border-black/10" style={{ background: c }} />)}
                </div>
                <p className="font-bold">{t.name}</p>
                <p className="text-sm text-muted-foreground">{t.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mb-5 rounded-2xl border border-border bg-card p-5 shadow-sm">
        <h3 className="mb-3 font-bold">সংখ্যার ধরন</h3>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setNumeral("bn")} className={cn("rounded-full px-5 py-2.5 font-semibold transition", numeral === "bn" ? "bg-primary text-primary-foreground" : "border border-border hover:bg-muted")}>বাংলা সংখ্যা (৳ ১,২৫০)</button>
          <button onClick={() => setNumeral("en")} className={cn("rounded-full px-5 py-2.5 font-semibold transition", numeral === "en" ? "bg-primary text-primary-foreground" : "border border-border hover:bg-muted")}>English numerals (৳ 1,250)</button>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">নমুনা: {formatMoney(1250, numeral)} · মোট আয়: {formatMoney(s.totalIncome, numeral)}</p>
      </div>

      <div className="mb-5 rounded-2xl border border-border bg-card p-5 shadow-sm">
        <h3 className="mb-3 font-bold">ডেটা ব্যাকআপ</h3>
        <p className="mb-4 text-sm text-muted-foreground">আপনার সব হিসাব এই ব্রাউজারেই থাকে। নিরাপত্তার জন্য নিয়মিত ব্যাকআপ ডাউনলোড করে রাখুন।</p>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => downloadJSON(data)} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-semibold text-primary-foreground transition hover:opacity-90"><Download className="h-4 w-4" /> ব্যাকআপ ডাউনলোড করুন</button>
          <button onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 font-semibold transition hover:bg-muted"><Upload className="h-4 w-4" /> ব্যাকআপ ইমপোর্ট করুন</button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onImport} />
        </div>
      </div>

      <div className="rounded-2xl border border-destructive/40 bg-destructive/5 p-5">
        <h3 className="mb-1 font-bold text-destructive">সব ডেটা মুছে ফেলুন</h3>
        <p className="mb-4 text-sm text-muted-foreground">সব আয়, খরচ, কেনাকাটা ও সঞ্চয়ের হিসাব স্থায়ীভাবে মুছে যাবে। এই কাজটি আর ফেরানো যাবে না।</p>
        <button onClick={() => setConfirmReset(true)} className="inline-flex items-center gap-2 rounded-xl bg-destructive px-4 py-2.5 font-semibold text-destructive-foreground transition hover:opacity-90"><RotateCcw className="h-4 w-4" /> সব হিসাব রিসেট করুন</button>
      </div>

      <div className="mt-5 rounded-2xl border border-border bg-card p-5 shadow-sm">
        <h3 className="mb-1 flex items-center gap-2 font-bold"><RefreshCw className="h-5 w-5 text-primary" /> অ্যাপ আপডেট (শুধু Windows)</h3>
        <p className="mb-4 text-sm text-muted-foreground">
          এখান থেকে চেক করলেই নতুন সংস্করণ থাকলে অ্যাপের ভিতরেই ডাউনলোড হয়ে যাবে — আলাদা করে খুঁজে ডাউনলোড করতে হবে না। আপনার হিসাব আগের মতোই থাকবে।
          {appVersion && <> বর্তমান সংস্করণ: <span className="font-semibold text-foreground">{appVersion}</span></>}
        </p>
        {!desktop ? (
          <p className="text-sm text-muted-foreground">আপডেট বাটনটি Windows অ্যাপে পাওয়া যাবে। মোবাইল ও ওয়েব সংস্করণে এই বাটন কাজ করে না।</p>
        ) : upd.kind === "idle" || upd.kind === "up-to-date" || upd.kind === "error" ? (
          <div className="space-y-2">
            {upd.kind === "up-to-date" && <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">সর্বশেষ সংস্করণই আপনার অ্যাপে আছে (ভার্সন {appVersion || "1.0.1"})। নতুন কিছু এলে এখানেই “আপডেট আছে” লেখা দেখা যাবে।</p>}
            {upd.kind === "error" && <p className="text-sm text-destructive">আপডেট চেক করা যায়নি — ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।</p>}
            <button onClick={() => { setUpd({ kind: "checking" }); desktop.checkForUpdate().catch(() => setUpd({ kind: "error" })); }} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-semibold text-primary-foreground transition hover:opacity-90"><RefreshCw className="h-4 w-4" /> আপডেট চেক করুন</button>
          </div>
        ) : upd.kind === "checking" ? (
          <p className="inline-flex items-center gap-2 text-sm font-medium"><Loader2 className="h-4 w-4 animate-spin" /> নতুন সংস্করণ খোঁজা হচ্ছে… (আপনার ভার্সন {appVersion || "1.0.1"})</p>
        ) : upd.kind === "available" ? (
          <div className="space-y-3">
            <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">নতুন সংস্করণ পাওয়া গেছে{upd.version ? ` (ভার্সন ${upd.version})` : ""} — এখন ডাউনলোড করুন।</p>
            <button onClick={() => { setUpd({ kind: "downloading", percent: 0 }); desktop.downloadUpdate().catch(() => setUpd({ kind: "error" })); }} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-semibold text-primary-foreground transition hover:opacity-90"><Download className="h-4 w-4" /> আপডেট ডাউনলোড করুন</button>
          </div>
        ) : upd.kind === "downloading" ? (
          <div className="space-y-2">
            <p className="inline-flex items-center gap-2 text-sm font-medium"><Loader2 className="h-4 w-4 animate-spin" /> আপডেট ডাউনলোড হচ্ছে… {upd.percent}%</p>
            <div className="h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${upd.percent}%` }} /></div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">আপডেট ডাউনলোড হয়ে গেছে{upd.version ? ` (ভার্সন ${upd.version})` : ""} — এখন ইনস্টল করলে অ্যাপটি বন্ধ হয়ে নতুন সংস্করণে চালু হবে। আপনার হিসাব মুছবে না।</p>
            <button onClick={() => desktop.installUpdate().catch(() => {})} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-semibold text-primary-foreground transition hover:opacity-90"><RefreshCw className="h-4 w-4" /> এখনই ইনস্টল করুন</button>
          </div>
        )}
      </div>

      <Modal open={confirmReset} onClose={() => setConfirmReset(false)} title="সত্যিই সব ডেটা মুছে ফেলবেন?">
        <p className="mb-5 text-[15px] text-muted-foreground">আপনার সব হিসাব মুছে যাবে এবং অ্যাপটি নতুন অবস্থায় ফিরে যাবে। আগে ব্যাকআপ নিয়ে রাখুন।</p>
        <div className="flex gap-2">
          <button onClick={() => setConfirmReset(false)} className="flex-1 rounded-xl border border-border py-2.5 font-semibold transition hover:bg-muted">বাতিল</button>
          <button onClick={() => { resetAll(); setConfirmReset(false); setNameInput(""); toast.success("সব ডেটা রিসেট হয়েছে"); }} className="flex-1 rounded-xl bg-destructive py-2.5 font-semibold text-destructive-foreground transition hover:opacity-90">হ্যাঁ, মুছে ফেলুন</button>
        </div>
      </Modal>
    </div>
  );
}
