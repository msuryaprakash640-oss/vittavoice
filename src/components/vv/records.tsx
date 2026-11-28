import { useText } from "@/lib/i18n";
import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Bike, Coffee, Dumbbell, Footprints, Moon, Sandwich, Sun, Trash2, Waves, Flower2, Zap, Utensils } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { actions, sumItems, type Activity, type ActivityType, type Meal, type MealType } from "@/lib/store";
import { ACTIVITY_META } from "@/lib/exercise";
import { useT } from "@/lib/i18n";
import { EmptyState, EstimateBadge, SampleBadge } from "./ui";
import { NutritionTable } from "./nutrition-table";

export const MEAL_ICON: Record<MealType, typeof Sun> = { breakfast: Coffee, lunch: Sun, dinner: Moon, snack: Sandwich };
export const ACT_ICON: Record<ActivityType, typeof Sun> = { walking: Footprints, running: Zap, gym: Dumbbell, cycling: Bike, swimming: Waves, yoga: Flower2, other: Footprints };

export function MealsByType({ meals, editable }: { meals: Meal[]; editable?: boolean }) {
  const tx = useText();
  const { t } = useT();
  const [open, setOpen] = useState<Meal | null>(null);
  const [editItems, setEditItems] = useState<Meal["items"]>([]);
  const types: MealType[] = ["breakfast", "lunch", "dinner", "snack"];
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        {types.map((type, i) => {
          const list = meals.filter((m) => m.type === type);
          const Icon = MEAL_ICON[type];
          const kcal = sumItems(list.flatMap((m) => m.items)).calories;
          return (
            <motion.div key={type} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              className="rounded-xl border border-border p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-8 place-items-center rounded-lg bg-secondary text-secondary-foreground"><Icon className="size-4" /></span>
                  <span className="text-sm font-semibold text-foreground">{t(type)}</span>
                </div>
                {list.length > 0 && <span className="text-sm font-semibold tabular-nums text-foreground">{Math.round(kcal)} <span className="text-xs font-normal text-muted-foreground">kcal</span></span>}
              </div>
              {list.length === 0 ? (
                <p className="mt-3 text-[13px] text-muted-foreground">{tx("Nothing logged yet.")}</p>
              ) : list.map((m) => (
                <div key={m.id} className="mt-3 border-t border-border pt-3">
                  <ul className="space-y-1.5">
                    {m.items.map((it) => (
                      <li key={it.id} className="flex justify-between gap-3 text-[13px]">
                        <span className="truncate text-foreground">{it.name} <span className="text-muted-foreground">· {it.qty} {it.unit}</span></span>
                        <span className="shrink-0 tabular-nums text-muted-foreground">{it.calories != null ? `${it.calories} kcal` : "—"}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="flex items-center gap-2 text-xs text-muted-foreground">{m.time}{m.sample && <SampleBadge />}</span>
                    <button className="text-xs font-medium text-primary hover:underline" onClick={() => { setOpen(m); setEditItems(m.items); }}>{tx("View details")}</button>
                  </div>
                </div>
              ))}
            </motion.div>
          );
        })}
      </div>
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-w-2xl rounded-2xl">
          {open && <>
            <DialogHeader>
              <DialogTitle>{t(open.type)} · {open.time}</DialogTitle>
              <DialogDescription>{new Date(open.date + "T00:00").toDateString()} — {tx("Estimate")}</DialogDescription>
            </DialogHeader>
            <NutritionTable items={editable ? editItems : open.items} onChange={editable ? setEditItems : undefined} />
            <div className="flex justify-between gap-2 pt-2">
              <Button variant="ghost" className="rounded-xl text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={async () => { if (!await actions.deleteMeal(open.id)) return; setOpen(null); toast.success(tx("Meal deleted")); }}><Trash2 /> {tx("Delete")}</Button>
              {editable && <Button className="rounded-xl" disabled={editItems.length === 0} onClick={async () => { if (!await actions.saveMeal({ ...open, items: editItems })) return; setOpen(null); toast.success(tx("Meal updated")); }}>{tx("Save changes")}</Button>}
            </div>
          </>}
        </DialogContent>
      </Dialog>
    </>
  );
}

export function ActivityList({ acts, emptyAction = true }: { acts: Activity[]; emptyAction?: boolean }) {
  const tx = useText();
  if (acts.length === 0) return (
    <EmptyState icon={Footprints} title={tx("No activity yet")} text={tx("Log a walk, run or workout to see it here.")}
      action={emptyAction ? <Button asChild size="sm" className="rounded-xl"><Link to="/exercise">{tx("Log exercise")}</Link></Button> : undefined} />
  );
  return (
    <ul className="space-y-2">
      {acts.map((a, i) => {
        const Icon = ACT_ICON[a.type];
        return (
          <motion.li key={a.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
            className="group flex items-center gap-3 rounded-xl border border-border p-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground"><Icon className="size-[18px]" /></span>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-sm font-semibold text-foreground">{a.label || tx(ACTIVITY_META[a.type].label)}{a.sample && <SampleBadge />}</p>
              <p className="text-xs text-muted-foreground">{a.time} · {a.durationMin} min{a.distanceKm ? ` · ${a.distanceKm} km` : ""} · {tx(a.intensity)}</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-semibold tabular-nums text-foreground">{a.calories != null ? `${a.calories} kcal` : "—"}</p>
              <p className="text-[11px] text-muted-foreground">{a.calories != null ? tx("estimated") : tx("add weight")}</p>
            </div>
            <button aria-label={tx("Delete activity")} onClick={async () => { if (await actions.deleteActivity(a.id)) toast.success(tx("Activity deleted")); }}
              className="rounded-lg p-1.5 text-muted-foreground opacity-60 transition hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"><Trash2 className="size-4" /></button>
          </motion.li>
        );
      })}
    </ul>
  );
}

export function NoMealsState() {
  const tx = useText();
  return <EmptyState icon={Utensils} title={tx("No meals recorded")} text={tx("Speak or type what you ate and we'll estimate the nutrition.")}
    action={<Button asChild size="sm" className="rounded-xl"><Link to="/food">{tx("Log food")}</Link></Button>} />;
}
export { EstimateBadge };
