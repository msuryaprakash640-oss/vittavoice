import { useText } from "@/lib/i18n";
import { Plus, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { computeItem, FOOD_REFS } from "@/lib/nutrition";
import { sumItems, type FoodItem } from "@/lib/store";

const UNITS = ["piece", "bowl", "cup", "glass", "tbsp", "100 g", "plate"];
const fmt = (v: number | null, u = "") => (v == null ? "—" : `${Math.round(v * 10) / 10}${u}`);

export function NutritionTable({ items, onChange }: { items: FoodItem[]; onChange?: ((items: FoodItem[]) => void) | undefined }) {
  const tx = useText();
  const edit = (id: string, patch: Partial<Pick<FoodItem, "name" | "qty" | "unit">>) => {
    onChange?.(items.map((it) => {
      if (it.id !== id) return it;
      const next = { ...it, ...patch };
      // Unit defaults to the reference unit when the name changes to a known food
      const foodName = patch.name?.trim().toLowerCase();
      const ref = foodName ? FOOD_REFS.find((r) => r.name.toLowerCase() === foodName) : undefined;
      return computeItem(next.name, next.qty, ref ? ref.unit : next.unit, it.id);
    }));
  };
  const total = sumItems(items);
  const editable = !!onChange;

  return (
    <div className="space-y-3">
      <datalist id="foods">{FOOD_REFS.map((r) => <option key={r.name} value={r.name} />)}</datalist>
      {/* Desktop table */}
      <div className="hidden overflow-hidden rounded-xl border border-border md:block">
        <table className="w-full text-sm">
          <thead className="bg-muted/60 text-left text-xs font-medium text-muted-foreground">
            <tr><th className="px-3 py-2.5">{tx("Food")}</th><th className="px-3 py-2.5">{tx("Quantity")}</th><th className="px-3 py-2.5">{tx("Unit")}</th>
              <th className="px-3 py-2.5 text-right">{tx("Calories")}</th><th className="px-3 py-2.5 text-right">{tx("Protein")}</th><th className="px-3 py-2.5 text-right">{tx("Carbs")}</th><th className="px-3 py-2.5 text-right">{tx("Fat")}</th><th className="px-3 py-2.5 text-right">{tx("Fibre")}</th>{editable && <th />}</tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <tr key={it.id} className="border-t border-border">
                <td className="px-3 py-2">{editable ? <Input list="foods" value={it.name} onChange={(e) => edit(it.id, { name: e.target.value })} className="h-8 rounded-lg" /> : it.name}</td>
                <td className="px-3 py-2 w-20">{editable ? <Input type="number" min={0} step={0.5} value={it.qty} onChange={(e) => edit(it.id, { qty: Number(e.target.value) })} className="h-8 rounded-lg" /> : it.qty}</td>
                <td className="px-3 py-2 w-28">{editable ? <UnitSelect value={it.unit} onChange={(u) => edit(it.id, { unit: u })} /> : it.unit}</td>
                <td className="px-3 py-2 text-right font-medium tabular-nums">{it.calories == null ? <span className="text-xs text-muted-foreground">{tx("Needs estimate")}</span> : `${it.calories} kcal`}</td>
                <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">{fmt(it.protein, "g")}</td>
                <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">{fmt(it.carbs, "g")}</td>
                <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">{fmt(it.fat, "g")}</td>
                <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">{fmt(it.fiber, "g")}</td>
                {editable && <td className="px-2"><RemoveBtn onClick={() => onChange(items.filter((x) => x.id !== it.id))} /></td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* Mobile cards */}
      <div className="space-y-2 md:hidden">
        {items.map((it) => (
          <div key={it.id} className="rounded-xl border border-border p-3">
            {editable ? (
              <div className="flex gap-2">
                <Input list="foods" value={it.name} onChange={(e) => edit(it.id, { name: e.target.value })} className="h-9 rounded-lg" />
                <RemoveBtn onClick={() => onChange(items.filter((x) => x.id !== it.id))} />
              </div>
            ) : <p className="text-sm font-semibold">{it.name}</p>}
            {editable && <div className="mt-2 flex gap-2">
              <Input type="number" min={0} step={0.5} value={it.qty} onChange={(e) => edit(it.id, { qty: Number(e.target.value) })} className="h-9 w-20 rounded-lg" />
              <UnitSelect value={it.unit} onChange={(u) => edit(it.id, { unit: u })} />
            </div>}
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {!editable && <span>{it.qty} {it.unit}</span>}
              <span className="font-semibold text-foreground">{it.calories == null ? tx("Needs estimate") : `${it.calories} kcal`}</span>
              <span>P {fmt(it.protein, "g")}</span><span>C {fmt(it.carbs, "g")}</span><span>F {fmt(it.fat, "g")}</span><span>Fb {fmt(it.fiber, "g")}</span>
            </div>
          </div>
        ))}
      </div>
      {editable && (
        <Button variant="outline" size="sm" className="rounded-xl" onClick={() => onChange([...items, computeItem("", 1, "piece")])}><Plus /> {tx("Add food item")}</Button>
      )}
      <div className="grid grid-cols-2 gap-3 rounded-xl bg-secondary/60 p-4 sm:grid-cols-5">
        {[[tx("Calories"), `${Math.round(total.calories)} kcal`], [tx("Protein"), `${total.protein.toFixed(1)} g`], [tx("Carbs"), `${total.carbs.toFixed(1)} g`], [tx("Fat"), `${total.fat.toFixed(1)} g`], [tx("Fibre"), `${total.fiber.toFixed(1)} g`]].map(([k, v]) => (
          <div key={k}><p className="text-xs text-secondary-foreground/80">{k}</p><p className="text-base font-semibold tabular-nums text-foreground">{v}</p></div>
        ))}
      </div>
      {total.unknown > 0 && <p className="text-xs text-muted-foreground">{total.unknown} · {tx("Unknown foods or unmatched units are excluded from nutrition totals.")}</p>}
    </div>
  );
}

function UnitSelect({ value, onChange }: { value: string; onChange: (u: string) => void }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className="h-8 w-full rounded-lg border border-input bg-card px-2 text-sm md:h-8">
      {UNITS.map((u) => <option key={u}>{u}</option>)}
    </select>
  );
}
function RemoveBtn({ onClick }: { onClick: () => void }) {
  const tx = useText();
  return <button type="button" aria-label={tx("Remove item")} onClick={onClick} className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><Trash2 className="size-4" /></button>;
}
