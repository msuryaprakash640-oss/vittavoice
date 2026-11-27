import type { Activity, Meal } from "./store";
import { computeItem } from "./nutrition";
import { caloriesFor } from "./exercise";

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Demo records for the preview. Every record is flagged `sample: true` and can be cleared in Settings. */
export function buildSampleData(weight: number | null): { meals: Meal[]; activities: Activity[] } {
  const meals: Meal[] = [];
  const activities: Activity[] = [];
  const plans = [
    { b: [["Idli", 3, "piece"], ["Sambar", 1, "bowl"]], l: [["Rice", 1, "cup"], ["Dal", 1, "bowl"], ["Curd", 1, "bowl"]], d: [["Chapati", 2, "piece"], ["Paneer", 1, "100 g"]], s: [["Tea", 1, "cup"], ["Banana", 1, "piece"]] },
    { b: [["Dosa", 2, "piece"], ["Chutney", 2, "tbsp"]], l: [["Rice", 1, "cup"], ["Chicken curry", 1, "bowl"]], d: [["Chapati", 3, "piece"], ["Dal", 1, "bowl"]], s: [["Coffee", 1, "cup"]] },
    { b: [["Oats", 1, "bowl"], ["Boiled egg", 2, "piece"]], l: [["Rice", 1, "cup"], ["Sambar", 1, "bowl"], ["Vegetable salad", 1, "bowl"]], d: [["Upma", 1, "bowl"]], s: [["Apple", 1, "piece"]] },
  ] as const;
  const acts = [
    [["walking", 35, 2.8], ["gym", 40, null]],
    [["running", 25, 4]],
    [["walking", 30, 2.4], ["yoga", 20, null]],
    [["cycling", 30, 9]],
  ] as const;
  for (let off = 6; off >= 0; off--) {
    const d = new Date(); d.setDate(d.getDate() - off);
    const date = iso(d);
    if (off === 4) continue; // a gap day keeps history realistic
    const p = plans[off % plans.length]!;
    const mk = (type: Meal["type"], time: string, list: readonly (readonly [string, number, string])[]) =>
      meals.push({ id: `s-${date}-${type}`, date, time, type, sample: true, items: list.map(([n, q, u]) => computeItem(n, q, u)) });
    mk("breakfast", "08:15", p.b);
    if (off !== 0) { mk("lunch", "13:10", p.l); mk("snack", "17:00", p.s); mk("dinner", "20:30", p.d); }
    const a = acts[off % acts.length]!;
    a.forEach(([type, min, km], i) =>
      activities.push({ id: `s-${date}-a${i}`, date, time: i ? "18:30" : "06:45", type, durationMin: min, distanceKm: km, intensity: "moderate", calories: caloriesFor(type, "moderate", min, weight), sample: true }));
  }
  return { meals, activities };
}
