import { useText } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Database, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Card, SectionTitle, LanguageSelector } from "@/components/vv/ui";
import { actions, useHydratedState, type Profile } from "@/lib/store";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/_shell/settings")({
  head: pageHead("Settings", "Edit your profile, languages, daily goals and speech preferences."),
  component: SettingsPage,
});

function SettingsPage() {
  const tx = useText();
  const s = useHydratedState();
  const [p, setP] = useState<Profile>(s.profile);
  useEffect(() => { if (s.ready) setP(s.profile); }, [s.ready]); // eslint-disable-line react-hooks/exhaustive-deps
  const num = (v: string) => (v === "" ? null : Number(v));
  const goal = (k: keyof Profile["goals"], v: string) => setP({ ...p, goals: { ...p.goals, [k]: Number(v) || 0 } });
  const sampleCount = s.meals.filter((m) => m.sample).length + s.activities.filter((a) => a.sample).length;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Card>
        <SectionTitle title={tx("Profile")} sub={tx("Weight is used for exercise calorie estimates. Leave blank if you prefer — we won't assume it.")} />
        <div className="grid gap-4 sm:grid-cols-2">
          <F label={tx("Name")}><Input value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></F>
          <F label={tx("Age")}><Input type="number" value={p.age ?? ""} onChange={(e) => setP({ ...p, age: num(e.target.value) })} /></F>
          <F label={tx("Height (cm)")}><Input type="number" value={p.heightCm ?? ""} onChange={(e) => setP({ ...p, heightCm: num(e.target.value) })} /></F>
          <F label={tx("Weight (kg)")}><Input type="number" value={p.weightKg ?? ""} onChange={(e) => setP({ ...p, weightKg: num(e.target.value) })} /></F>
        </div>
      </Card>
      <Card delay={0.05}>
        <SectionTitle title={tx("Languages & speech")} />
        <div className="space-y-4">
          <Row label={tx("App & input language")}><LanguageSelector value={p.language} onChange={(l) => setP({ ...p, language: l })} size="md" /></Row>
          <Row label={tx("Recommendation language")}><LanguageSelector value={p.recLanguage} onChange={(l) => setP({ ...p, recLanguage: l })} size="md" /></Row>
          <Row label={tx("Read recommendations aloud automatically")}><Switch checked={p.autoSpeak} onCheckedChange={(v) => setP({ ...p, autoSpeak: v })} /></Row>
        </div>
      </Card>
      <Card delay={0.1}>
        <SectionTitle title={tx("Daily goals")} />
        <div className="grid gap-4 sm:grid-cols-3">
          <F label={tx("Calories (kcal)")}><Input type="number" value={p.goals.calories} onChange={(e) => goal("calories", e.target.value)} /></F>
          <F label={tx("Protein (g)")}><Input type="number" value={p.goals.protein} onChange={(e) => goal("protein", e.target.value)} /></F>
          <F label={tx("Carbohydrates (g)")}><Input type="number" value={p.goals.carbs} onChange={(e) => goal("carbs", e.target.value)} /></F>
          <F label={tx("Fat (g)")}><Input type="number" value={p.goals.fat} onChange={(e) => goal("fat", e.target.value)} /></F>
          <F label={tx("Fibre (g)")}><Input type="number" value={p.goals.fiber} onChange={(e) => goal("fiber", e.target.value)} /></F>
          <F label={tx("Exercise (min/day)")}><Input type="number" value={p.goals.exerciseMin} onChange={(e) => goal("exerciseMin", e.target.value)} /></F>
        </div>
      </Card>
      <div className="flex justify-end"><Button className="h-11 rounded-xl px-6" onClick={async () => { if (await actions.updateProfile({ ...p, onboarded: true })) toast.success(tx("Settings saved to Cloud")); }}><Save /> {tx("Save changes")}</Button></div>
      <Card delay={0.15}>
        <SectionTitle title={tx("Sample data")} sub={tx("Demo records for previewing the app. They're labelled “Sample” everywhere.")} />
        <div className="flex flex-wrap items-center gap-3">
          <Database className="size-5 text-muted-foreground" /><span className="mr-auto text-sm text-foreground">{sampleCount} {tx("sample records")}</span>
          <Button variant="outline" className="rounded-xl" onClick={() => { actions.loadSample(); toast.success(tx("Sample data loaded")); }}>{tx("Reload sample")}</Button>
          <Button variant="outline" className="rounded-xl text-destructive hover:bg-destructive/10 hover:text-destructive" disabled={!sampleCount} onClick={() => { actions.clearSample(); toast.success(tx("Sample data cleared")); }}>{tx("Clear sample")}</Button>
        </div>
      </Card>
    </div>
  );
}
function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block space-y-1.5"><span className="text-[13px] font-medium text-muted-foreground">{label}</span>{children}</label>;
}
function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4 last:border-0 last:pb-0"><span className="text-sm font-medium text-foreground">{label}</span>{children}</div>;
}
