import { useText } from "@/lib/i18n";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Keyboard, Loader2, Mic, RotateCcw, Square } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { LanguageSelector, Segmented } from "./ui";
import { speechCode, type Lang } from "@/lib/i18n";
import { useSpeechRecognition } from "@/lib/speech";
import { cn } from "@/lib/utils";

export function VoiceRecorder({ prompt, examples, placeholder, lang, onLang, onSubmit, initialText = "" }: {
  initialText?: string; prompt: string; examples: Record<Lang, string>; placeholder: string; lang: Lang; onLang: (l: Lang) => void; onSubmit: (text: string) => void;
}) {
  const tx = useText(lang);
  const [mode, setMode] = useState<"voice" | "text">("voice");
  const sr = useSpeechRecognition(speechCode(lang));
  const [text, setText] = useState(initialText);
  useEffect(() => { if (sr.transcript) setText(sr.transcript); }, [sr.transcript]);
  const mm = `${String(Math.floor(sr.seconds / 60)).padStart(2, "0")}:${String(sr.seconds % 60).padStart(2, "0")}`;
  const live = (text + (sr.interim ? " " + sr.interim : "")).trim();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented value={mode} onChange={setMode} options={[{ value: "voice", label: tx("Voice"), icon: Mic }, { value: "text", label: tx("Text"), icon: Keyboard }]} />
        <LanguageSelector value={lang} onChange={onLang} size="md" />
      </div>

      {mode === "voice" && (
        <div className="flex flex-col items-center py-4 text-center">
          <p className="max-w-md text-[15px] text-foreground" lang={lang}>{prompt}</p>
          <div className="relative my-8 grid place-items-center">
            {sr.recording && <>
              <span className="vv-pulse-ring absolute size-28 rounded-full bg-primary/25" />
              <span className="vv-pulse-ring absolute size-28 rounded-full bg-primary/20 [animation-delay:0.8s]" />
            </>}
            <motion.button type="button" whileTap={{ scale: 0.94 }} whileHover={{ scale: 1.03 }}
              onClick={sr.recording ? sr.stop : sr.start} disabled={!sr.supported}
              aria-label={sr.recording ? tx("Stop recording") : tx("Start recording")}
              className={cn("relative grid size-28 place-items-center rounded-full shadow-lift transition-colors disabled:opacity-40",
                sr.recording ? "bg-destructive text-destructive-foreground" : "bg-primary text-primary-foreground")}>
              {sr.recording ? <Square className="size-9 fill-current" /> : <Mic className="size-10" />}
            </motion.button>
          </div>
          <p className="text-sm font-medium text-foreground" aria-live="polite">
            {!sr.supported ? tx("Voice input isn't supported in this browser — try Chrome, or use Text.") : sr.recording ? <>{tx("Listening…")} <span className="tabular-nums text-muted-foreground">{mm}</span></> : text ? tx("Recording stopped. Review your words below.") : tx("Tap the microphone to start")}
          </p>
          {sr.error && <p className="mt-2 text-sm text-destructive">{sr.error}</p>}
        </div>
      )}

      <div className="space-y-2">
        <label htmlFor="transcript" className="text-[13px] font-medium text-muted-foreground">{mode === "voice" ? tx("Live transcription — edit before processing") : tx("Describe it in your own words")}</label>
        <Textarea id="transcript" lang={lang} rows={4} value={sr.recording ? live : text} readOnly={sr.recording}
          onChange={(e) => { setText(e.target.value); sr.setTranscript(e.target.value); }}
          placeholder={placeholder} className="resize-none rounded-xl border-border bg-muted/40 text-[15px] leading-relaxed focus-visible:ring-primary" />
        <div className="flex flex-wrap gap-2 pt-1">
          {(Object.keys(examples) as Lang[]).map((l) => (
            <button key={l} type="button" lang={l} onClick={() => { onLang(l); setText(examples[l]); sr.setTranscript(examples[l]); }}
              className="rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-primary hover:text-foreground">
              {examples[l]}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" className="rounded-xl" onClick={() => { sr.reset(); setText(""); }} disabled={!text && !sr.recording}><RotateCcw /> {tx("Retry")}</Button>
        <Button className="rounded-xl px-5" disabled={!text.trim() || sr.recording} onClick={() => onSubmit(text.trim())}><Check /> {tx("Submit")}</Button>
      </div>
    </div>
  );
}

export function ProcessingState({ steps, active }: { steps: string[]; active: number }) {
  return (
    <div className="mx-auto max-w-sm py-10">
      <div className="mb-8 flex justify-center"><Loader2 className="size-10 animate-spin text-primary" /></div>
      <ol className="space-y-3">
        {steps.map((s, i) => (
          <motion.li key={s} initial={{ opacity: 0, x: -6 }} animate={{ opacity: i <= active ? 1 : 0.4, x: 0 }} transition={{ delay: i * 0.05 }}
            className="flex items-center gap-3 text-sm">
            <span className={cn("grid size-6 place-items-center rounded-full text-xs", i < active ? "bg-primary text-primary-foreground" : i === active ? "bg-secondary text-secondary-foreground" : "bg-muted text-muted-foreground")}>
              <AnimatePresence mode="wait">{i < active ? <Check className="size-3.5" /> : i === active ? <Loader2 className="size-3.5 animate-spin" /> : i + 1}</AnimatePresence>
            </span>
            <span className={i === active ? "font-medium text-foreground" : "text-muted-foreground"}>{s}</span>
          </motion.li>
        ))}
      </ol>
    </div>
  );
}

/** Runs real work while advancing visible steps; never shows a result before work completes. */
export async function runSteps<T>(count: number, setStep: (n: number) => void, work: () => T | Promise<T>): Promise<T> {
  for (let i = 0; i < count - 1; i++) { setStep(i); await new Promise((r) => setTimeout(r, 450)); }
  setStep(count - 1);
  const result = await work();
  await new Promise((r) => setTimeout(r, 300));
  return result;
}
