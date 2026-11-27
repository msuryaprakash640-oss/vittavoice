// Browser speech integration points. Swap these hooks for a dedicated STT/TTS service later.
import { useCallback, useEffect, useRef, useState } from "react";
import { uiText } from './ui-copy';

export function matchingVoice(voices: SpeechSynthesisVoice[], lang: string) {
  const normalize = (value: string) => value.replaceAll('_', '-').toLowerCase();
  return voices.find(v => normalize(v.lang) === normalize(lang)) ?? voices.find(v => normalize(v.lang).split('-')[0] === normalize(lang).split('-')[0]);
}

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
        const res = e.results[i];
        if (!res) continue;
        if (res.isFinal) fin += res[0].transcript + " "; else mid += res[0].transcript;
      }
      if (fin) setTranscript((t) => (t + " " + fin).trim());
      setInterim(mid);
    };
    r.onerror = (e) => { setError(uiText(lang.startsWith('ta') ? 'ta' : lang.startsWith('hi') ? 'hi' : 'en', e.error === "not-allowed" ? "Microphone permission was denied." : 'Speech recognition failed. Please use text input.')); setRecording(false); };
    r.onend = () => { setRecording(false); setInterim(""); };
    rec.current = r; setError(null); setSeconds(0); setRecording(true);
    try { r.start(); } catch { setRecording(false); setError(uiText(lang.startsWith('ta') ? 'ta' : lang.startsWith('hi') ? 'hi' : 'en', 'Speech recognition failed. Please use text input.')); }
  }, [lang]);
  const stop = useCallback(() => rec.current?.stop(), []);
  const reset = useCallback(() => { rec.current?.abort(); setTranscript(""); setInterim(""); setSeconds(0); setError(null); }, []);
  useEffect(() => () => rec.current?.abort(), [lang]);
  return { supported, recording, transcript, setTranscript, interim, error, seconds, start, stop, reset };
}

export function useSpeechSynthesis(language = 'en-IN') {
  const [status, setStatus] = useState<"idle" | "playing" | "paused">("idle");
  const [supported, setSupported] = useState(true);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const last = useRef<{ text: string; lang: string } | null>(null);
  useEffect(() => {
    const available = "speechSynthesis" in window;
    setSupported(available);
    if (!available) return;
    const update = () => setVoices(speechSynthesis.getVoices());
    update(); speechSynthesis.addEventListener('voiceschanged', update);
    return () => { speechSynthesis.removeEventListener('voiceschanged', update); speechSynthesis.cancel(); };
  }, []);
  useEffect(() => { if ('speechSynthesis' in window) speechSynthesis.cancel(); last.current = null; setStatus('idle'); }, [language]);
  const speak = useCallback((text: string, lang: string) => {
    if (!("speechSynthesis" in window)) return;
    const voice = matchingVoice(speechSynthesis.getVoices(), lang);
    if (!voice) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.voice = voice;
    u.onend = () => setStatus("idle"); u.onerror = () => setStatus("idle");
    last.current = { text, lang };
    speechSynthesis.speak(u); setStatus("playing");
  }, []);
  return {
    supported, voiceAvailable: Boolean(matchingVoice(voices, language)), canReplay: Boolean(last.current), status, speak,
    pause: () => { speechSynthesis.pause(); setStatus("paused"); },
    resume: () => { speechSynthesis.resume(); setStatus("playing"); },
    stop: () => { speechSynthesis.cancel(); setStatus("idle"); },
    replay: () => last.current && speak(last.current.text, last.current.lang),
  };
}
