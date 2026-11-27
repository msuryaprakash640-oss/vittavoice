import { useText } from "@/lib/i18n";
import { motion, animate, useMotionValue, useTransform } from "framer-motion";
import { useEffect, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { LANGS, type Lang } from "@/lib/i18n";

export function Card({ className, children, delay = 0 }: { className?: string; children: ReactNode; delay?: number | undefined }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay, ease: [0.2, 0.7, 0.3, 1] }}
      className={cn("vv-card p-5 sm:p-6", className)}
    >{children}</motion.section>
  );
}

export function SectionTitle({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-4">
      <div>
        <h2 className="text-base font-semibold text-foreground sm:text-lg">{title}</h2>
        {sub && <p className="mt-0.5 text-[13px] text-muted-foreground">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Counter({ value, decimals = 0 }: { value: number; decimals?: number | undefined }) {
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => v.toFixed(decimals));
  useEffect(() => { const c = animate(mv, value, { duration: 0.8, ease: "easeOut" }); return c.stop; }, [value, mv]);
  return <motion.span>{text}</motion.span>;
}

export function Progress({ value, max, tone = "primary" }: { value: number; max: number; tone?: "primary" | "accent" | "warning" | "destructive" }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  const bg = { primary: "bg-primary", accent: "bg-accent", warning: "bg-warning", destructive: "bg-destructive" }[tone];
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <motion.div className={cn("h-full rounded-full", bg)} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.9, ease: "easeOut" }} />
    </div>
  );
}

export function MetricCard({ icon: Icon, label, value, unit, goal, hint, delay, decimals }: { icon: LucideIcon; label: string; value: number; unit: string; goal?: number; hint?: string; delay?: number; decimals?: number }) {
  const tx = useText();
  return (
    <motion.div whileHover={{ y: -2 }} transition={{ type: "spring", stiffness: 300, damping: 22 }}>
      <Card delay={delay} className="h-full p-5">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-medium text-muted-foreground">{label}</span>
          <span className="grid size-9 place-items-center rounded-xl bg-secondary text-secondary-foreground"><Icon className="size-[18px]" /></span>
        </div>
        <p className="mt-3 text-3xl font-semibold tracking-tight text-foreground tabular-nums">
          <Counter value={value} decimals={decimals} /> <span className="text-sm font-medium text-muted-foreground">{unit}</span>
        </p>
        {goal != null ? (
          <div className="mt-4 space-y-1.5">
            <Progress value={value} max={goal} />
            <p className="text-xs text-muted-foreground">{goal > 0 ? Math.round((value / goal) * 100) : 0}% · {goal} {unit}</p>
          </div>
        ) : hint ? <p className="mt-4 text-xs text-muted-foreground">{hint}</p> : null}
      </Card>
    </motion.div>
  );
}

export function EmptyState({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-muted/40 px-6 py-8 text-center">
      <span className="grid size-11 place-items-center rounded-full bg-secondary text-secondary-foreground"><Icon className="size-5" /></span>
      <p className="mt-3 text-sm font-semibold text-foreground">{title}</p>
      <p className="mt-1 max-w-xs text-[13px] text-muted-foreground">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LanguageSelector({ value, onChange, size = "sm" }: { value: Lang; onChange: (l: Lang) => void; size?: "sm" | "md" }) {
  return (
    <div className="inline-flex rounded-xl bg-muted p-1" role="radiogroup" aria-label="Language">
      {LANGS.map((l) => (
        <button key={l.code} type="button" role="radio" aria-checked={value === l.code} onClick={() => onChange(l.code)} lang={l.code}
          className={cn("relative rounded-lg font-medium transition-colors", size === "sm" ? "px-2.5 py-1 text-xs" : "px-4 py-2 text-sm",
            value === l.code ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
          {value === l.code && <motion.span layoutId={`lang-${size}`} className="absolute inset-0 rounded-lg bg-card shadow-sm" transition={{ type: "spring", stiffness: 400, damping: 30 }} />}
          <span className="relative">{l.native}</span>
        </button>
      ))}
    </div>
  );
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string; icon?: LucideIcon }[]; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex rounded-xl bg-muted p-1">
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)}
          className={cn("flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-all",
            value === o.value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
          {o.icon && <o.icon className="size-4" />}{o.label}
        </button>
      ))}
    </div>
  );
}

export function EstimateBadge({ children }: { children?: ReactNode }) {
  const tx = useText();
  return <span className="inline-flex items-center rounded-full bg-warning/15 px-2 py-0.5 text-[11px] font-medium text-foreground">{children ?? tx("Estimate")}</span>;
}
export function SampleBadge() {
  const tx = useText();
  return <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{tx("Sample")}</span>;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-muted", className)} />;
}
