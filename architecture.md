# Hisably — Architecture

## Product
সম্পূর্ণ ব্যক্তিগত টাকা-পয়সা ও কেনাকাটার হিসাব রাখার বাংলা অ্যাপ (local-first static web app)।

## Stack
- React 19 + Vite + Tailwind CSS 4 (web-db-user starter, static build, no server/database)
- wouter routing, recharts charts, lucide-react icons
- Data persisted in browser localStorage (`hisably-v1`), with JSON export/import backup

## Data model
- `incomes[]` — source, amount, date, note
- `expenses[]` — item, category, amount, date, note
- `shopping[]` — product, estPrice, actualPrice, status (pending/bought), date, category, note
- `plans[]` — title, targetAmount, savedAmount, targetDate, note (ভবিষ্যৎ কেনাকাটা)
- `savings[]` — title, amount, date, note (সঞ্চয়; খরচ থেকে আলাদা গণনা)
- `budgets[]` — category, month (YYYY-MM), limitAmount
- `loans[]` — person, type (given/taken), amount, returnedAmount, date, dueDate, note
- `bills[]` — name, amount, dueDate, paidDate, status (pending/paid), note
- `settings` — userName, theme (green/minimal/dark), numeral (bn/en)

## Money formula (no double counting)
- মোট আয় = Σ incomes
- মোট খরচ = Σ expenses (+ paid bills are converted into expenses when marked paid)
- মোট সঞ্চয় = Σ savings
- অবশিষ্ট টাকা = মোট আয় − মোট খরচ − মোট সঞ্চয়
- হাতে থাকা টাকা = মোট আয় − মোট খরচ
- কেনাকাটার প্রয়োজনীয় টাকা = Σ pending shopping estPrice

## Design (3 switchable themes, user: "3 tai thakbe")
1. **সবুজ ব্যাংকিং** — deep green sidebar, gold accents, cream cards (default)
2. **আধুনিক মিনিমাল** — white sidebar, teal/blue accents, clean cards
3. **ডার্ক প্রিমিয়াম** — charcoal dark UI, emerald + gold highlights

Theme switched via `data-theme` on `<html>` + CSS variables; persisted in settings.
Typography: Hind Siliguri (Bengali + Latin). Money formatted in ৳ with Bengali numerals (toggleable).
