import { useText } from "@/lib/i18n";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AlertCircle, ListChecks, Mic, Plus, Save, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, SectionTitle, Segmented, EstimateBadge } from "@/components/vv/ui";
import { VoiceRecorder, ProcessingState, runSteps } from "@/components/vv/voice";
import { ActivityList, ACT_ICON } from "@/components/vv/records";
import { useT } from "@/lib/i18n";
import { actions, todayISO, useAppState, type Activity, type ActivityType } from "@/lib/store";
import { ACTIVITY_META, caloriesFor, extractActivities, newActivity } from "@/lib/exercise";
import { pageHead } from "@/lib/head";
import { useServerFn } from '@tanstack/react-start';
import { extractDescription } from '@/lib/ai.functions';
import { useCloudStatus } from '@/lib/store';

export const Route = createFileRoute("/_authenticated/_shell/exercise")({
  head: pageHead("Exercise Tracker", "Record walks, runs and workouts with MET-based calorie estimates."),
  component: ExercisePage,
});

const STEPS = ["Understanding your activity…", "Identifying duration and distance…", "Calculating calories with MET values…"];
const EXAMPLES = { en: "I walked for 30 minutes and ran for 20 minutes.", ta: "நான் 30 நிமிடம் நடந்தேன், 20 நிமிடம் ஓடினேன்.", hi: "मैं 30 मिनट चला और 20 मिनट दौड़ा।" };

function ExercisePage() {
  const tx = useText();
  const extract = useServerFn(extractDescription);
  const cloud = useCloudStatus();
  const [clarification, setClarification] = useState('');
  const [source, setSource] = useState('');
  const s = useAppState();
  const { t } = useT();
  const w = s.profile.weightKg;
  const [mode, setMode] = useState<"speak" | "manual">("speak");
  const lang = s.profile.language;
  const setLang = (language: typeof lang) => { void actions.updateProfile({ language }); };
  const [phase, setPhase] = useState<"input" | "processing" | "confirm">("input");
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Activity[]>([]);
  const today = s.activities.filter((a) => a.date === todayISO()).sort((a, b) => a.time.localeCompare(b.time));
  const totalMin = today.reduce((a, x) => a + x.durationMin, 0);
  const totalKcal = today.reduce((a, x) => a + (x.calories ?? 0), 0);
  const walkRun = today.filter((a) => a.type === "walking" || a.type === "running").reduce((a, x) => a + x.durationMin, 0);

  const update = (id: string, p: Partial<Activity>) => setDraft((d) => d.map((a) => {
    if (a.id !== id) return a;
    const n = { ...a, ...p };
    return { ...n, calories: caloriesFor(n.type, n.intensity, n.durationMin, w) };
  }));

  async function process(text: string) {
    setSource(text); setPhase("processing");
    setClarification(''); setStep(0);
    try {
      const result = await extract({ data: { text, language: lang, kind: 'exercise' } });
      if (result.clarification) { setClarification(result.clarification); setPhase('input'); return; }
      setDraft(result.activities); setPhase('confirm');
    } catch (e) { toast.error(e instanceof Error ? tx(e.message) : 'Unable to analyse this activity.'); setPhase('input'); }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="space-y-6 lg:col-span-3">
        {!w && (
          <div className="flex gap-3 rounded-xl border border-warning/40 bg-warning/10 p-4 text-sm text-foreground">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <p>{tx("Calories burned need your body weight.")} <Link to="/settings" className="font-semibold text-primary underline">{tx("Add it in Settings")}</Link> {tx("— we never guess it.")}</p>
          </div>
        )}
        {phase === "input" && (
          <Card>
            {clarification && <p role="alert" className="mb-4 text-sm text-foreground">{clarification}</p>}
            <SectionTitle title={tx("Log an activity")} sub={tx("Speak, type or pick manually")} action={<Segmented value={mode} onChange={setMode} options={[{ value: "speak", label: tx("Voice / Text"), icon: Mic }, { value: "manual", label: tx("Manual"), icon: ListChecks }]} />} />
            {mode === "speak" ? (
              <VoiceRecorder initialText={source} prompt={t("exercisePrompt")} examples={EXAMPLES} lang={lang} onLang={setLang} onSubmit={process} placeholder={tx("Example: I walked for 30 minutes and did 40 minutes of gym.")} />
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {(Object.keys(ACTIVITY_META) as ActivityType[]).map((k) => {
                  const Icon = ACT_ICON[k];
                  return (
                    <button key={k} onClick={() => { setDraft([newActivity(k, 30, w)]); setPhase("confirm"); }}
                      className="flex flex-col items-center gap-2 rounded-xl border border-border p-4 text-sm font-medium text-foreground transition hover:-translate-y-0.5 hover:border-primary hover:bg-secondary/50">
                      <Icon className="size-6 text-primary" />{tx(ACTIVITY_META[k].label)}
                    </button>
                  );
                })}
              </div>
            )}
          </Card>
        )}
        {phase === "processing" && <Card><ProcessingState steps={STEPS.map(tx)} active={step} /></Card>}
        {phase === "confirm" && (
          <Card>
            <SectionTitle title={tx("Review activities")} sub={tx("Edit anything before saving")} action={<EstimateBadge />} />
            {draft.length === 0 && <p className="mb-4 rounded-xl bg-warning/10 p-3 text-sm text-foreground">{tx("No activity recognised. Add one below.")}</p>}
            <div className="space-y-3">
              {draft.map((a) => (
                <div key={a.id} className="grid grid-cols-2 gap-3 rounded-xl border border-border p-4 sm:grid-cols-5">
                  <Field label={tx("Activity")} className="col-span-2 sm:col-span-1">
                    <select value={a.type} onChange={(e) => update(a.id, { type: e.target.value as ActivityType })} className="h-9 w-full rounded-lg border border-input bg-card px-2 text-sm">
                      {(Object.keys(ACTIVITY_META) as ActivityType[]).map((k) => <option key={k} value={k}>{tx(ACTIVITY_META[k].label)}</option>)}
                    </select>
                  </Field>
                  <Field label={tx("Minutes")}><Input type="number" min={1} value={a.durationMin} onChange={(e) => update(a.id, { durationMin: Number(e.target.value) })} className="h-9 rounded-lg" /></Field>
                  <Field label={tx("Distance (km)")}><Input type="number" min={0} step={0.1} value={a.distanceKm ?? ""} placeholder="—" onChange={(e) => update(a.id, { distanceKm: e.target.value ? Number(e.target.value) : null })} className="h-9 rounded-lg" /></Field>
                  <Field label={tx("Intensity")}>
                    <select value={a.intensity} onChange={(e) => update(a.id, { intensity: e.target.value as Activity["intensity"] })} className="h-9 w-full rounded-lg border border-input bg-card px-2 text-sm">
                      <option value="light">{tx("Light")}</option><option value="moderate">{tx("Moderate")}</option><option value="vigorous">{tx("Vigorous")}</option>
                    </select>
                  </Field>
                  <div className="flex items-end justify-between gap-2">
                    <div><p className="text-xs text-muted-foreground">{tx("Calories")}</p><p className="text-base font-semibold tabular-nums">{a.calories != null ? `${a.calories} kcal` : "—"}</p></div>
                    <button aria-label={tx("Remove")} onClick={() => setDraft((d) => d.filter((x) => x.id !== a.id))} className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><Trash2 className="size-4" /></button>
                  </div>
                </div>
              ))}
            </div>
            <Button variant="outline" size="sm" className="mt-3 rounded-xl" onClick={() => setDraft((d) => [...d, newActivity("walking", 30, w)])}><Plus /> {tx("Add activity")}</Button>
            <p className="mt-3 text-xs text-muted-foreground">MET × 3.5 × {w ?? "?"} kg / 200 × {tx("Minutes")}</p>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="outline" className="rounded-xl" onClick={() => setPhase("input")}><X /> {tx("Cancel")}</Button>
              <Button className="rounded-xl px-5" disabled={cloud.saving || draft.length === 0 || draft.some(a => !Number.isFinite(a.durationMin) || a.durationMin <= 0)} onClick={async () => { if (!await actions.saveActivities(draft)) return; toast.success(tx("Activity saved")); setDraft([]); setPhase("input"); }}><Save /> {tx("Save Activity")}</Button>
            </div>
          </Card>
        )}
      </div>
      <div className="space-y-6 lg:col-span-2">
        <Card delay={0.1}>
          <SectionTitle title={tx("Today's exercise")} />
          <div className="grid grid-cols-3 gap-3">
            <Stat k={tx("Duration")} v={`${totalMin}`} u="min" /><Stat k={tx("Burned")} v={`${totalKcal}`} u="kcal" /><Stat k={tx("Walk + run")} v={`${walkRun}`} u="min" />
          </div>
          <div className="mt-5"><ActivityList acts={today} emptyAction={false} /></div>
        </Card>
      </div>
    </div>
  );
}
function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return <label className={`block space-y-1 ${className ?? ""}`}><span className="text-xs text-muted-foreground">{label}</span>{children}</label>;
}
function Stat({ k, v, u }: { k: string; v: string; u: string }) {
  return <div className="rounded-xl bg-secondary/60 p-3"><p className="text-xs text-secondary-foreground/80">{k}</p><p className="text-xl font-semibold tabular-nums text-foreground">{v} <span className="text-xs font-normal text-muted-foreground">{u}</span></p></div>;
}
