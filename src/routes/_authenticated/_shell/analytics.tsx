import { useText } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { BarChart3 } from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Line, LineChart, Legend } from "recharts";
import { Card, SectionTitle, Segmented, EmptyState } from "@/components/vv/ui";
import { dayTotals, toISO, useHydratedState } from "@/lib/store";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/_shell/analytics")({
  head: pageHead("Analytics", "Weekly and monthly charts of your nutrition and activity."),
  component: AnalyticsPage,
});

const axis = { stroke: "var(--color-muted-foreground)", fontSize: 11, tickLine: false, axisLine: false } as const;
const tip = { contentStyle: { borderRadius: 12, border: "1px solid var(--color-border)", fontSize: 12, boxShadow: "var(--shadow-card)" } };

function AnalyticsPage() {
  const tx = useText();
  const s = useHydratedState();
  const [range, setRange] = useState<"7" | "30">("7");
  const n = Number(range);
  const data = Array.from({ length: n }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (n - 1 - i));
    const t = dayTotals(s, toISO(d));
    const walk = t.acts.filter((a) => a.type === "walking").reduce((a, x) => a + x.durationMin, 0);
    const run = t.acts.filter((a) => a.type === "running").reduce((a, x) => a + x.durationMin, 0);
    return { day: d.toLocaleDateString(s.profile.language + "-IN", n === 7 ? { weekday: "short" } : { day: "numeric", month: "short" }),
      calories: Math.round(t.calories), protein: Math.round(t.protein), carbs: Math.round(t.carbs), fat: Math.round(t.fat),
      burned: t.burned, minutes: t.minutes, walk, run, active: t.minutes > 0 ? 1 : 0, has: t.hasData };
  });
  const recorded = data.filter((d) => d.has);
  const activeDays = data.filter((d) => d.active).length;
  const avg = (k: "calories" | "protein" | "minutes") => recorded.length ? Math.round(recorded.reduce((a, x) => a + x[k], 0) / recorded.length) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">{tx("Calculated only from days you recorded.")}</p>
        <Segmented value={range} onChange={setRange} options={[{ value: "7", label: tx("Weekly") }, { value: "30", label: tx("Monthly") }]} />
      </div>
      {s.ready && recorded.length === 0 ? (
        <Card><EmptyState icon={BarChart3} title={tx("No data in this period")} text={tx("Log a few meals or activities to see your trends.")} /></Card>
      ) : <>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[[tx("Avg calories / day"), avg("calories"), "kcal"], [tx("Avg protein / day"), avg("protein"), "g"], [tx("Avg exercise / day"), avg("minutes"), "min"], [tx("Active days"), `${activeDays}/${n}`, ""]].map(([k, v, u]) => (
            <div key={k} className="vv-card p-4"><p className="text-xs text-muted-foreground">{k}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{v} <span className="text-xs font-normal text-muted-foreground">{u}</span></p></div>
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card><SectionTitle title={tx("Daily calorie consumption")} sub={tx("kcal per day (estimated)")} />
            <ChartBox><AreaChart data={data}><defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.25} /><stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid vertical={false} stroke="var(--color-border)" /><XAxis dataKey="day" {...axis} /><YAxis {...axis} width={40} /><Tooltip {...tip} formatter={(v) => [`${v} kcal`, tx("Calories")]} />
              <Area type="monotone" dataKey="calories" stroke="var(--color-primary)" strokeWidth={2} fill="url(#g1)" /></AreaChart></ChartBox>
          </Card>
          <Card><SectionTitle title={tx("Macronutrients")} sub={tx("grams per day")} />
            <ChartBox><BarChart data={data}><CartesianGrid vertical={false} stroke="var(--color-border)" /><XAxis dataKey="day" {...axis} /><YAxis {...axis} width={40} /><Tooltip {...tip} formatter={(v, k) => [`${v} g`, k]} /><Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="protein" name={tx("Protein")} stackId="m" fill="var(--color-chart-1)" /><Bar dataKey="carbs" name={tx("Carbs")} stackId="m" fill="var(--color-chart-3)" /><Bar dataKey="fat" name={tx("Fat")} stackId="m" fill="var(--color-chart-4)" radius={[6, 6, 0, 0]} /></BarChart></ChartBox>
          </Card>
          <Card><SectionTitle title={tx("Calories burned & exercise duration")} sub={tx("kcal and minutes per day")} />
            <ChartBox><BarChart data={data}><CartesianGrid vertical={false} stroke="var(--color-border)" /><XAxis dataKey="day" {...axis} /><YAxis {...axis} width={40} /><Tooltip {...tip} /><Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="burned" name={tx("Burned (kcal)")} fill="var(--color-chart-2)" radius={[6, 6, 0, 0]} /><Bar dataKey="minutes" name={tx("Exercise (min)")} fill="var(--color-chart-5)" radius={[6, 6, 0, 0]} /></BarChart></ChartBox>
          </Card>
          <Card><SectionTitle title={tx("Walking & running trend")} sub={tx("minutes per day")} />
            <ChartBox><LineChart data={data}><CartesianGrid vertical={false} stroke="var(--color-border)" /><XAxis dataKey="day" {...axis} /><YAxis {...axis} width={40} /><Tooltip {...tip} formatter={(v, k) => [`${v} min`, k]} /><Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="walk" name={tx("Walking")} stroke="var(--color-chart-1)" strokeWidth={2} dot={false} /><Line type="monotone" dataKey="run" name={tx("Running")} stroke="var(--color-chart-3)" strokeWidth={2} dot={false} /></LineChart></ChartBox>
          </Card>
        </div>
        <Card><SectionTitle title={tx("Workout consistency")} sub={`${tx("Active days")}: ${activeDays} / ${n}`} />
          <div className="flex flex-wrap gap-1.5">{data.map((d, i) => <span key={i} title={`${d.day}: ${d.minutes} min`} className={`size-6 rounded-md ${d.minutes >= 30 ? "bg-primary" : d.minutes > 0 ? "bg-accent/60" : "bg-muted"}`} />)}</div>
        </Card>
      </>}
    </div>
  );
}
function ChartBox({ children }: { children: React.ReactElement }) {
  return <div className="h-60"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div>;
}
