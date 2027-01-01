import { useEffect, useState } from "react";
import { Router, Route, Switch } from "wouter";
import { useHashLocation } from "wouter/use-hash-location";
import { Capacitor } from "@capacitor/core";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { FinanceProvider } from "@/lib/store";
import Layout from "@/components/Layout";
import SearchModal from "@/components/SearchModal";
import QuickAdd from "@/components/QuickAdd";
import Dashboard from "@/pages/Dashboard";
import Expenses from "@/pages/Expenses";
import IncomePage from "@/pages/Income";
import Shopping from "@/pages/Shopping";
import Plans from "@/pages/Plans";
import Savings from "@/pages/Savings";
import BudgetPage from "@/pages/Budget";
import Loans from "@/pages/Loans";
import Bills from "@/pages/Bills";
import MonthlyReport from "@/pages/MonthlyReport";
import YearlyReport from "@/pages/YearlyReport";
import SettingsPage from "@/pages/SettingsPage";
import StudentZone from "@/pages/StudentZone";

// Web keeps normal URLs; the packaged apps (Capacitor Android / Electron
// Windows, loaded from file:// or https://localhost) use hash routing so
// every page opens correctly offline.
const IS_NATIVE =
  Capacitor.isNativePlatform() ||
  (typeof window !== "undefined" && window.location.protocol === "file:");

function Shell() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearchOpen(v => !v); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <Layout onSearch={() => setSearchOpen(true)}>
      <Switch>
        <Route path="/" component={() => <Dashboard onQuickAdd={() => setQuickOpen(true)} />} />
        <Route path="/student" component={StudentZone} />
        <Route path="/expenses" component={Expenses} />
        <Route path="/income" component={IncomePage} />
        <Route path="/shopping" component={Shopping} />
        <Route path="/plans" component={Plans} />
        <Route path="/savings" component={Savings} />
        <Route path="/budget" component={BudgetPage} />
        <Route path="/loans" component={Loans} />
        <Route path="/bills" component={Bills} />
        <Route path="/monthly" component={MonthlyReport} />
        <Route path="/yearly" component={YearlyReport} />
        <Route path="/settings" component={SettingsPage} />
        <Route component={() => <Dashboard onQuickAdd={() => setQuickOpen(true)} />} />
      </Switch>
      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
      <QuickAdd open={quickOpen} onClose={() => setQuickOpen(false)} />
    </Layout>
  );
}

export default function App() {
  return (
    <FinanceProvider>
      <TooltipProvider>
        <Router {...(IS_NATIVE ? { hook: useHashLocation } : {})}>
          <Shell />
        </Router>
        <Toaster position="top-center" />
      </TooltipProvider>
    </FinanceProvider>
  );
}
