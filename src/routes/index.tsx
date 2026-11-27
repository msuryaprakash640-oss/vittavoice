import { useText } from "@/lib/i18n";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { ArrowRight, Mic, Salad, Activity, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/vv/logo";
import { LANGS, translate } from "@/lib/i18n";
import { actions, useAppState } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "VitaVoice — Your Health, Your Voice" },
      { name: "description", content: "Track food and exercise by speaking in English, Tamil or Hindi. Get clear nutrition insights and recommendations." },
      { property: "og:title", content: "VitaVoice — Your Health, Your Voice" },
      { property: "og:description", content: "Voice-first nutrition and fitness tracking in English, Tamil and Hindi." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Welcome,
});

function Illustration() {
  const chips = [
    { icon: Salad, label: "3 idli · 174 kcal", cls: "left-0 top-6" },
    { icon: Activity, label: "Walked 30 min", cls: "right-0 top-24" },
    { icon: Check, label: "Protein 82% of goal", cls: "left-6 bottom-4" },
  ];
  return (
    <div className="relative mx-auto h-72 w-full max-w-sm">
      <div className="absolute inset-0 m-auto size-56 rounded-full bg-secondary" />
      <div className="absolute inset-0 m-auto grid size-32 place-items-center rounded-full bg-primary text-primary-foreground shadow-lift">
        <span className="vv-pulse-ring absolute size-32 rounded-full bg-primary/30" />
        <Mic className="relative size-12" />
      </div>
      {chips.map((c, i) => (
        <motion.div key={c.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: [0, -4, 0] }}
          transition={{ opacity: { delay: 0.3 + i * 0.15 }, y: { duration: 4, repeat: Infinity, delay: i * 0.6 } }}
          className={cn("vv-card absolute flex items-center gap-2 px-3 py-2 text-xs font-medium text-foreground", c.cls)}>
          <c.icon className="size-4 text-primary" />{c.label}
        </motion.div>
      ))}
    </div>
  );
}

function Welcome() {
  const tx = useText();
  const { profile } = useAppState();
  const nav = useNavigate();
  const lang = profile.language;
  return (
    <div className="min-h-screen bg-background" lang={lang}>
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-6 py-8">
        <Logo />
        <div className="grid flex-1 items-center gap-12 py-10 lg:grid-cols-2">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-primary">{tx("Speak · Track · Understand · Improve")}</p>
            <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight text-foreground sm:text-5xl">{translate(lang, "tagline")}</h1>
            <p className="mt-4 max-w-md text-base text-muted-foreground">{translate(lang, "intro")}</p>
            <p className="mt-10 text-[13px] font-medium text-muted-foreground">{translate(lang, "chooseLang")}</p>
            <div className="mt-3 grid max-w-md grid-cols-3 gap-3" role="radiogroup">
              {LANGS.map((l) => (
                <button key={l.code} role="radio" aria-checked={lang === l.code} lang={l.code}
                  onClick={() => actions.updateProfile({ language: l.code, recLanguage: l.code })}
                  className={cn("rounded-2xl border-2 px-3 py-4 text-left transition-all",
                    lang === l.code ? "border-primary bg-secondary" : "border-border bg-card hover:border-accent")}>
                  <span className="block text-lg font-semibold text-foreground">{l.native}</span>
                  <span className="text-xs text-muted-foreground">{l.label}</span>
                </button>
              ))}
            </div>
            <Button size="lg" className="mt-8 h-12 rounded-xl px-7 text-base" onClick={() => { nav({ to: "/auth" }); }}>
              {translate(lang, "getStarted")} <ArrowRight />
            </Button>
          </motion.div>
          <Illustration />
        </div>
      </div>
    </div>
  );
}
