import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { CalendarX, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, SectionTitle, EmptyState } from "@/components/vv/ui";
import { MealsByType, ActivityList } from "@/components/vv/records";
import { dayTotals, toISO, todayISO, useHydratedState } from "@/lib/store";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/_shell/history")({
  head: pageHead("History", "Browse and edit your daily food and exercise records by date."),
  component: HistoryPage,
});

function HistoryPage() {
  const s = useHydratedState();
  const [sel, setSel] = useState(todayISO());
  const selDate = new Date(sel + "T00:00");
  const [month, setMonth] = useState(() => new Date(selDate.getFullYear(), selDate.getMonth(), 1));
  const has = new Set([...s.meals.map((m) => m.date), ...s.activities.map((a) => a.date)]);
  const d = dayTotals(s, sel);

  const shift = (n: number) => {
    const x = new Date(selDate); x.setDate(x.getDate() + n);
    setSel(toISO(x)); setMonth(new Date(x.getFullYear(), x.getMonth(), 1));
  };
  const first = month.getDay();
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];

  return (
    <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
      <Card className="h-fit">
        <div className="mb-4 flex items-center justify-between">
          <Button variant="ghost" size="icon" aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft /></Button>
          <p className="text-sm font-semibold">{month.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</p>
          <Button variant="ghost" size="icon" aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight /></Button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-muted-foreground">{"SMTWTFS".split("").map((c, i) => <span key={i} className="py-1">{c}</span>)}</div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((n, i) => {
            if (!n) return <span key={i} />;
            const iso = toISO(new Date(month.getFullYear(), month.getMonth(), n));
            const active = iso === sel; const today = iso === todayISO();
            return (
              <button key={i} onClick={() => setSel(iso)} aria-pressed={active}
                className={cn("relative grid aspect-square place-items-center rounded-lg text-sm transition-colors",
                  active ? "bg-primary font-semibold text-primary-foreground" : today ? "bg-secondary font-semibold text-secondary-foreground" : "text-foreground hover:bg-muted")}>
                {n}
                {s.ready && has.has(iso) && <span className={cn("absolute bottom-1 size-1 rounded-full", active ? "bg-primary-foreground" : "bg-accent")} />}
              </button>
            );
          })}
        </div>
        <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground"><span className="size-1.5 rounded-full bg-accent" /> Days with records</p>
      </Card>

      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Button variant="outline" size="sm" className="rounded-xl" onClick={() => shift(-1)}><ChevronLeft /> Previous</Button>
          <p className="text-center text-base font-semibold">{selDate.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</p>
          <Button variant="outline" size="sm" className="rounded-xl" onClick={() => shift(1)}>Next <ChevronRight /></Button>
        </div>
        {!d.hasData ? (
          <Card><EmptyState icon={CalendarX} title="No records for this day" text="Nothing was logged on this date. Pick a day with a green dot." /></Card>
        ) : <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            {[["Calories", Math.round(d.calories), "kcal"], ["Protein", Math.round(d.protein), "g"], ["Carbs", Math.round(d.carbs), "g"], ["Fat", Math.round(d.fat), "g"], ["Exercise", d.minutes, "min"], ["Burned", d.burned, "kcal"]].map(([k, v, u]) => (
              <div key={k} className="vv-card p-4"><p className="text-xs text-muted-foreground">{k}</p><p className="mt-1 text-xl font-semibold tabular-nums">{v} <span className="text-xs font-normal text-muted-foreground">{u}</span></p></div>
            ))}
          </div>
          <Card><SectionTitle title="Meals" sub="Open a meal to view or edit it" /><MealsByType meals={d.meals} editable /></Card>
          <Card><SectionTitle title="Exercise" /><ActivityList acts={d.acts} emptyAction={false} /></Card>
        </>}
      </div>
    </div>
  );
}
