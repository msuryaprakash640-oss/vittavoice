// Browser speech integration points. Swap these hooks for a dedicated STT/TTS service later.
import { useCallback, useEffect, useRef, useState } from "react";

type Rec = { lang: string; continuous: boolean; interimResults: boolean; start(): void; stop(): void; abort(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null };

export function useSpeechRecognition(lang: string) {
  const [supported, setSupported] = useState(true);
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);
  const rec = useRef<Rec | null>(null);

  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    setSupported(Boolean(w["SpeechRecognition"] || w["webkitSpeechRecognition"]));
  }, []);
  useEffect(() => {
    if (!recording) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [recording]);

  const start = useCallback(() => {
    const w = window as unknown as Record<string, new () => Rec>;
    const Ctor = w["SpeechRecognition"] || w["webkitSpeechRecognition"];
    if (!Ctor) { setSupported(false); return; }
    const r = new Ctor();
    r.lang = lang; r.continuous = true; r.interimResults = true;
    r.onresult = (e) => {
      let fin = ""; let mid = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i]!;
        if (res.isFinal) fin += res[0].transcript + " "; else mid += res[0].transcript;
      }
      if (fin) setTranscript((t) => (t + " " + fin).trim());
      setInterim(mid);
    };
    r.onerror = (e) => { setError(e.error === "not-allowed" ? "Microphone permission was denied." : `Speech recognition error: ${e.error}`); setRecording(false); };
    r.onend = () => { setRecording(false); setInterim(""); };
    rec.current = r; setError(null); setSeconds(0); setRecording(true);
    r.start();
  }, [lang]);
  const stop = useCallback(() => rec.current?.stop(), []);
  const reset = useCallback(() => { rec.current?.abort(); setTranscript(""); setInterim(""); setSeconds(0); setError(null); }, []);
  return { supported, recording, transcript, setTranscript, interim, error, seconds, start, stop, reset };
}

export function useSpeechSynthesis() {
  const [status, setStatus] = useState<"idle" | "playing" | "paused">("idle");
  const [supported, setSupported] = useState(true);
  const last = useRef<{ text: string; lang: string } | null>(null);
  useEffect(() => { setSupported("speechSynthesis" in window); return () => { if ("speechSynthesis" in window) speechSynthesis.cancel(); }; }, []);
  const speak = useCallback((text: string, lang: string) => {
    if (!("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    const v = speechSynthesis.getVoices().find((x) => x.lang.replace("_", "-").startsWith(lang.slice(0, 2)));
    if (v) u.voice = v;
    u.onend = () => setStatus("idle"); u.onerror = () => setStatus("idle");
    last.current = { text, lang };
    speechSynthesis.speak(u); setStatus("playing");
  }, []);
  return {
    supported, status, speak,
    pause: () => { speechSynthesis.pause(); setStatus("paused"); },
    resume: () => { speechSynthesis.resume(); setStatus("playing"); },
    stop: () => { speechSynthesis.cancel(); setStatus("idle"); },
    replay: () => last.current && speak(last.current.text, last.current.lang),
  };
}
