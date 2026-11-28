import { useText } from "@/lib/i18n";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Flame, Beef, Timer, UtensilsCrossed, Utensils, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, MetricCard, Progress, SectionTitle, EstimateBadge, Skeleton } from "@/components/vv/ui";
import { MealsByType, ActivityList, NoMealsState } from "@/components/vv/records";
import { useT } from "@/lib/i18n";
import { dayTotals, todayISO, useHydratedState } from "@/lib/store";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/_shell/dashboard")({
  head: pageHead("Dashboard", "Today's calories, protein, meals and activity at a glance."),
  component: Dashboard,
});

function Dashboard() {
  const tx = useText();
  const s = useHydratedState();
  const { t } = useT();
  const g = s.profile.goals;
  const d = dayTotals(s, todayISO());
  const h = new Date().getHours();
  const greet = t(h < 12 ? "morning" : h < 17 ? "afternoon" : "evening");

  if (!s.ready) return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-40" />)}</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-2xl font-semibold tracking-tight text-foreground sm:text-[28px]">{greet} {s.profile.name && <span className="text-primary">{s.profile.name}</span>}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t("checkProgress")}</p>
        </div>
        <div className="flex gap-2">
          <Button asChild className="h-11 rounded-xl px-5"><Link to="/food"><Utensils /> {t("logFood")}</Link></Button>
          <Button asChild variant="outline" className="h-11 rounded-xl border-primary/30 px-5 text-primary hover:bg-secondary hover:text-primary"><Link to="/exercise"><Activity /> {t("logExercise")}</Link></Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard icon={UtensilsCrossed} label={t("caloriesConsumed")} value={Math.round(d.calories)} unit="kcal" goal={g.calories} />
        <MetricCard icon={Flame} label={t("caloriesBurned")} value={d.burned} unit="kcal" hint={s.profile.weightKg ? tx("Estimated from exercise (MET × weight)") : tx("Add your weight in Settings to estimate")} delay={0.05} />
        <MetricCard icon={Beef} label={t("protein")} value={Math.round(d.protein)} unit="g" goal={g.protein} delay={0.1} />
        <MetricCard icon={Timer} label={t("exerciseDuration")} value={d.minutes} unit="min" goal={g.exerciseMin} delay={0.15} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2" delay={0.1}>
          <SectionTitle title={tx("Today's meals")} sub={tx("Breakfast, lunch, dinner and snacks")} />
          {d.meals.length === 0 ? <NoMealsState /> : <MealsByType meals={d.meals} editable />}
        </Card>
        <Card delay={0.15}>
          <SectionTitle title={tx("Nutrition overview")} sub={tx("Progress towards daily goals")} action={<EstimateBadge />} />
          <div className="space-y-5">
            {([["caloriesConsumed", d.calories, g.calories, "kcal", "primary"], ["protein", d.protein, g.protein, "g", "accent"], ["carbs", d.carbs, g.carbs, "g", "warning"], ["fat", d.fat, g.fat, "g", "destructive"], ["fiber", d.fiber, g.fiber, "g", "accent"]] as const).map(([k, v, goal, u, tone]) => (
              <div key={k}>
                <div className="mb-1.5 flex justify-between text-[13px]"><span className="font-medium text-foreground">{t(k)}</span><span className="tabular-nums text-muted-foreground">{Math.round(v)} / {goal} {u}</span></div>
                <Progress value={v} max={goal} tone={tone} />
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2" delay={0.2}>
          <SectionTitle title={tx("Today's activity")} sub={tx("Duration, distance and estimated calories")} />
          <ActivityList acts={d.acts} />
        </Card>
        <Card delay={0.25}>
          <SectionTitle title={tx("Daily summary")} />
          <dl className="space-y-3 text-sm">
            <Row k={tx("Consumed")} v={`${Math.round(d.calories)} kcal`} />
            <Row k={tx("Burned through exercise")} v={`${d.burned} kcal`} />
            <Row k={tx("Meals logged")} v={String(d.meals.length)} />
            <Row k={tx("Activities")} v={`${d.acts.length} · ${d.minutes} min`} />
            <div className="rounded-xl bg-secondary/60 p-3">
              <div className="flex justify-between"><dt className="font-medium text-foreground">{tx("Net (food − exercise)")}</dt><dd className="font-semibold tabular-nums">{Math.round(d.calories - d.burned)} kcal</dd></div>
              <p className="mt-1 text-xs text-muted-foreground">{tx("Estimate only. Excludes your resting energy use (BMR), so it is not total daily expenditure.")}</p>
            </div>
          </dl>
        </Card>
      </div>
    </div>
  );
}
function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between border-b border-border pb-2"><dt className="text-muted-foreground">{k}</dt><dd className="font-semibold tabular-nums text-foreground">{v}</dd></div>;
}
