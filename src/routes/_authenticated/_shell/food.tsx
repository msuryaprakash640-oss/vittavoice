import { useText } from "@/lib/i18n";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AlertCircle, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, SectionTitle, EstimateBadge, Segmented } from "@/components/vv/ui";
import { VoiceRecorder, ProcessingState, runSteps } from "@/components/vv/voice";
import { NutritionTable } from "@/components/vv/nutrition-table";
import { useT } from "@/lib/i18n";
import { actions, nowTime, todayISO, uid, useAppState, type FoodItem, type MealType } from "@/lib/store";
import { detectMealType, extractFoods } from "@/lib/nutrition";
import { pageHead } from "@/lib/head";
import { useServerFn } from '@tanstack/react-start';
import { extractDescription } from '@/lib/ai.functions';
import { useCloudStatus } from '@/lib/store';

export const Route = createFileRoute("/_authenticated/_shell/food")({
  head: pageHead("Food Tracker", "Log meals by voice or text in English, Tamil or Hindi."),
  component: FoodPage,
});

const STEPS = ["Understanding your food…", "Identifying quantities…", "Analysing nutrition…", "Preparing your meal summary…"];
const EXAMPLES = {
  en: "I ate three idlis, one dosa and two boiled eggs for breakfast.",
  ta: "காலையில் மூன்று இட்லி, ஒரு தோசை சாப்பிட்டேன்.",
  hi: "मैंने नाश्ते में तीन इडली और दो उबले अंडे खाए।",
};

function FoodPage() {
  const tx = useText();
  const extract = useServerFn(extractDescription);
  const cloud = useCloudStatus();
  const { profile } = useAppState();
  const { t } = useT();
  const nav = useNavigate();
  const lang = profile.language;
  const setLang = (language: typeof lang) => { void actions.updateProfile({ language }); };
  const [phase, setPhase] = useState<"input" | "processing" | "confirm">("input");
  const [step, setStep] = useState(0);
  const [items, setItems] = useState<FoodItem[]>([]);
  const [type, setType] = useState<MealType>("breakfast");
  const [source, setSource] = useState("");
  const [noMatch, setNoMatch] = useState(false);
  const [clarification, setClarification] = useState('');

  async function process(text: string) {
    setSource(text); setPhase("processing"); setNoMatch(false);
    setClarification(''); setStep(0);
    try {
      const result = await extract({ data: { text, language: lang, kind: 'food' } });
      if (result.clarification) { setClarification(result.clarification); setPhase('input'); return; }
      setType(result.mealType ?? detectMealType(text));
      setItems(result.items); setNoMatch(result.items.length === 0); setPhase('confirm');
    } catch (e) { toast.error(e instanceof Error ? tx(e.message) : 'Unable to analyse this meal.'); setPhase('input'); }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {phase === "input" && (
        <Card>
          <SectionTitle title={tx("Log a meal")} sub={tx("Voice or text — in English, தமிழ் or हिन्दी")} action={<Button variant="outline" size="sm" onClick={() => { setItems([]); setSource(""); setPhase("confirm"); }}>{tx("Manual")}</Button>} />
          {clarification && <p role="alert" className="mb-4 text-sm text-foreground">{clarification}</p>}
          <VoiceRecorder initialText={source} prompt={t("foodPrompt")} examples={EXAMPLES} lang={lang} onLang={setLang} onSubmit={process}
            placeholder={tx("Example: I had two chapatis, one bowl of dal and a glass of milk.")} />
        </Card>
      )}
      {phase === "processing" && <Card><ProcessingState steps={STEPS.map(tx)} active={step} /></Card>}
      {phase === "confirm" && (
        <Card>
          <SectionTitle title={tx("Confirm your meal")} sub={`“${source}”`} action={<EstimateBadge>{tx("Estimated values")}</EstimateBadge>} />
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <span className="text-[13px] font-medium text-muted-foreground">{tx("Detected meal type")}</span>
            <Segmented value={type} onChange={setType} options={(["breakfast", "lunch", "dinner", "snack"] as const).map((m) => ({ value: m, label: t(m) }))} />
          </div>
          {noMatch && (
            <div className="mb-4 flex gap-3 rounded-xl border border-warning/40 bg-warning/10 p-3 text-sm text-foreground">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <p>{tx("No foods were identified. Add items manually below.")}</p>
            </div>
          )}
          <NutritionTable items={items} onChange={setItems} />
          <p className="mt-3 text-xs text-muted-foreground">{tx("Nutrition uses reference values per standard serving and is an estimate. Unknown foods or unmatched units have no nutrition estimate.")}</p>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="outline" className="rounded-xl" onClick={() => setPhase("input")}><X /> {tx("Cancel")}</Button>
            <Button className="rounded-xl px-5" disabled={cloud.saving || items.filter((i) => i.name.trim()).length === 0 || items.some(i => !Number.isFinite(i.qty) || i.qty <= 0)} onClick={async () => {
              const saved = await actions.saveMeal({ id: uid(), date: todayISO(), time: nowTime(), type, items: items.filter((i) => i.name.trim()), sourceTranscript: source });
              if (!saved) return;
              toast.success(tx("Meal saved"), { description: tx("Your dashboard and history are updated.") });
              nav({ to: "/dashboard" });
            }}><Save /> {tx("Save Meal")}</Button>
          </div>
        </Card>
      )}
    </div>
  );
}
