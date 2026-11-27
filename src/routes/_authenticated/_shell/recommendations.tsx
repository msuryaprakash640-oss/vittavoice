import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Activity, CalendarRange, Pause, Play, RotateCcw, Salad, Sparkles, Square, Sun, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, SectionTitle, LanguageSelector, EmptyState, Segmented } from "@/components/vv/ui";
import { useHydratedState, actions } from "@/lib/store";
import { type Rec, type RecCategory } from "@/lib/recommendations";
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { getRecommendations } from '@/lib/ai.functions';
import { todayISO } from '@/lib/store';
import { speechCode } from "@/lib/i18n";
import { useSpeechSynthesis } from "@/lib/speech";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/_shell/recommendations")({
  head: pageHead("AI Recommendations", "Personal nutrition and exercise insights you can read or listen to."),
  component: RecsPage,
});

const ICON: Record<RecCategory, typeof Sun> = { nutrition: Salad, exercise: Activity, daily: Sun, weekly: CalendarRange };
const LABEL: Record<RecCategory, string> = { nutrition: "Nutrition", exercise: "Exercise", daily: "Daily insight", weekly: "Weekly insight" };

function RecsPage() {
  const s = useHydratedState();
  const lang = s.profile.recLanguage;
  const fetchRecommendations = useServerFn(getRecommendations);
  const query = useQuery({ queryKey: ['recommendations', lang, s.meals, s.activities, s.profile.goals], queryFn: () => fetchRecommendations({ data: { language: lang, today: todayISO() } }), enabled: s.ready, staleTime: 300000, retry: false, refetchOnWindowFocus: false });
  const recs = query.data ?? [];
  const tts = useSpeechSynthesis();
  const [filter, setFilter] = useState<"all" | RecCategory>("all");
  const [playingId, setPlayingId] = useState<string | null>(null);
  const auto = useRef(false);
  const full = (r: Rec) => `${r.title}. ${r.text} ${r.reason} ${r.action}`;
  const shown = recs.filter((r) => filter === "all" || r.category === filter);

  useEffect(() => {
    if (s.ready && s.profile.autoSpeak && !auto.current && recs.length) { auto.current = true; tts.speak(recs.map(full).join(" "), speechCode(lang)); setPlayingId("all"); }
  }, [s.ready, recs]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (tts.status === "idle") setPlayingId(null); }, [tts.status]);

  const play = (id: string, text: string) => { tts.speak(text, speechCode(lang)); setPlayingId(id); };

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-base font-semibold text-foreground">Insights from your saved records</p>
            <p className="text-[13px] text-muted-foreground">General wellness guidance, not medical advice. Based on your goals and logs.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <LanguageSelector value={lang} onChange={(l) => { tts.stop(); actions.updateProfile({ recLanguage: l }); }} size="md" />
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2 rounded-xl bg-secondary/60 p-3">
          <Volume2 className="mr-1 size-5 text-secondary-foreground" />
          <span className="mr-auto text-sm font-medium text-secondary-foreground">{!tts.supported ? "Speech isn't supported in this browser" : tts.status === "playing" ? "Speaking…" : tts.status === "paused" ? "Paused" : "Listen to all recommendations"}</span>
          {tts.status === "idle" && <Button size="sm" className="rounded-lg" disabled={!tts.supported || !recs.length} onClick={() => play("all", recs.map(full).join(" "))}><Play /> Listen</Button>}
          {tts.status === "playing" && <Button size="sm" variant="outline" className="rounded-lg" onClick={tts.pause}><Pause /> Pause</Button>}
          {tts.status === "paused" && <Button size="sm" variant="outline" className="rounded-lg" onClick={tts.resume}><Play /> Resume</Button>}
          <Button size="sm" variant="outline" className="rounded-lg" disabled={tts.status === "idle"} onClick={tts.stop}><Square /> Stop</Button>
          <Button size="sm" variant="outline" className="rounded-lg" disabled={!tts.supported} onClick={tts.replay}><RotateCcw /> Replay</Button>
        </div>
      </Card>

      <Segmented value={filter} onChange={setFilter} options={[{ value: "all", label: "All" }, ...(Object.keys(LABEL) as RecCategory[]).map((k) => ({ value: k, label: LABEL[k] }))]} />

      {query.isPending ? <p role="status" className="py-6 text-center text-muted-foreground">Preparing your recommendations…</p> : query.error ? <div role="alert" className="space-y-3"><p>{query.error.message}</p><Button variant="outline" onClick={() => query.refetch()}>Try again</Button></div> : s.ready && recs.length === 0 ? (
        <Card><EmptyState icon={Sparkles} title="Nothing to analyse yet" text="Log some meals and activities and your recommendations will appear here." /></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2" lang={lang}>
          {shown.map((r, i) => {
            const Icon = ICON[r.category];
            return (
              <motion.article key={r.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} whileHover={{ y: -2 }}
                className="vv-card flex flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="grid size-10 place-items-center rounded-xl bg-secondary text-secondary-foreground"><Icon className="size-5" /></span>
                    <div><p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{LABEL[r.category]}</p><h3 className="text-base font-semibold text-foreground">{r.title}</h3></div>
                  </div>
                  <Button size="icon" variant="ghost" aria-label="Listen" disabled={!tts.supported} onClick={() => (playingId === r.id ? tts.stop() : play(r.id, full(r)))}>
                    {playingId === r.id ? <Square className="text-primary" /> : <Volume2 />}
                  </Button>
                </div>
                <p className="mt-3 text-sm text-foreground">{r.text}</p>
                <p className="mt-2 rounded-lg bg-muted/60 px-3 py-2 text-[13px] text-muted-foreground">{r.reason}</p>
                <p className="mt-3 flex gap-2 text-sm font-medium text-primary"><Sparkles className="mt-0.5 size-4 shrink-0" />{r.action}</p>
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
}
