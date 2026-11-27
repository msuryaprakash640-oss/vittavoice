import { useSyncExternalStore } from "react";
import type { Lang } from "./i18n";
import { buildSampleData } from "./sample-data";
import { toast } from 'sonner';
import { readCloud, writeCloud, prepareLegacy, type CloudChange } from './cloud';
import { uiText } from './ui-copy';

export type MealType = "breakfast" | "lunch" | "dinner" | "snack";
export interface FoodItem {
  id: string; name: string; qty: number; unit: string;
  calories: number | null; protein: number | null; carbs: number | null; fat: number | null; fiber: number | null;
}
export interface Meal { id: string; date: string; time: string; type: MealType; items: FoodItem[]; sample?: boolean; sourceTranscript?: string }
export type ActivityType = "walking" | "running" | "gym" | "cycling" | "swimming" | "yoga" | "other";
export interface Activity {
  id: string; date: string; time: string; type: ActivityType; label?: string;
  durationMin: number; distanceKm: number | null; intensity: "light" | "moderate" | "vigorous";
  calories: number | null; sample?: boolean; sourceTranscript?: string;
}
export interface Goals { calories: number; protein: number; carbs: number; fat: number; fiber: number; exerciseMin: number }
export interface Profile {
  name: string; age: number | null; heightCm: number | null; weightKg: number | null;
  language: Lang; recLanguage: Lang; goals: Goals; autoSpeak: boolean; onboarded: boolean;
}
export interface State { profile: Profile; meals: Meal[]; activities: Activity[] }

const KEY = "vitavoice:v1";
export const defaultProfile: Profile = {
  name: "Priya", age: null, heightCm: null, weightKg: 62, language: "en", recLanguage: "en",
  goals: { calories: 2000, protein: 60, carbs: 250, fat: 65, fiber: 28, exerciseMin: 45 },
  autoSpeak: false, onboarded: false,
};
const serverState: State = { profile: defaultProfile, meals: [], activities: [] };

let state: State = serverState;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { state = JSON.parse(raw) as State; return; }
  } catch { /* ignore corrupt storage */ }
  const sample = buildSampleData(defaultProfile.weightKg);
  state = { profile: defaultProfile, ...sample };
  persist();
}
let cloudUser: string | null = null;
let generation = 0;
let queue: Promise<unknown> = Promise.resolve();
let cloudStatus = { loading: false, error: '', saving: false };
const statusListeners = new Set<() => void>();
function status(p: Partial<typeof cloudStatus>) { cloudStatus = { ...cloudStatus, ...p }; statusListeners.forEach(l => l()); }
export function useCloudStatus() { return useSyncExternalStore(l => { statusListeners.add(l); return () => statusListeners.delete(l); }, () => cloudStatus, () => cloudStatus); }
function persist() { if (!cloudUser && typeof window !== "undefined") localStorage.setItem(KEY, JSON.stringify(state)); }
function set(fn: (s: State) => State) { state = fn(state); persist(); listeners.forEach((l) => l()); }

export async function connectCloud(userId: string) {
  const version = ++generation;
  cloudUser = userId;
  loaded = true;
  state = { profile: { ...defaultProfile, name: '', weightKg: null }, meals: [], activities: [] };
  listeners.forEach(l => l());
  status({ loading: true, error: '' });
  try {
    const raw = localStorage.getItem(KEY);
    const owner = localStorage.getItem(`${KEY}:import-owner`);
    let importKey = localStorage.getItem(`${KEY}:browser-id`);
    if (!importKey) { importKey = crypto.randomUUID(); localStorage.setItem(`${KEY}:browser-id`, importKey); }
    if (raw && (!owner || owner === userId)) {
      let legacy: State | null = null;
      try { const parsed = JSON.parse(raw) as State; if (parsed.profile && Array.isArray(parsed.meals) && Array.isArray(parsed.activities)) legacy = parsed; } catch { /* preserve corrupt backup */ }
      if (legacy) {
        // Claim this backup before starting; another account must never receive it.
        localStorage.setItem(`${KEY}:import-owner`, userId);
        await writeCloud(prepareLegacy(legacy, userId), importKey);
      }
    }
    await writeCloud({});
    const next = await readCloud(userId);
    if (version !== generation) return;
    set(() => next);
    status({ loading: false });
  } catch (e) { if (version === generation) status({ loading: false, error: e instanceof Error ? e.message : 'Unable to load Cloud records.' }); }
}
export function disconnectCloud() {
  generation++;
  cloudUser = null;
  state = { profile: { ...defaultProfile, name: '', weightKg: null }, meals: [], activities: [] };
  status({ loading: false, saving: false, error: '' });
  listeners.forEach(l => l());
}
function change(fn: (s: State) => State, cloud: (s: State) => CloudChange): Promise<boolean> {
  if (!cloudUser) { set(fn); return Promise.resolve(true); }
  const user = cloudUser;
  const version = generation;
  const task = async () => {
    if (version !== generation || cloudStatus.error || cloudStatus.loading) return false;
    status({ saving: true });
    try {
      await writeCloud(cloud(state));
      const next = await readCloud(user);
      if (version !== generation) return false;
      const samples = { meals: state.meals.filter(m => m.sample), activities: state.activities.filter(a => a.sample) };
      set(() => ({ ...next, meals: [...next.meals, ...samples.meals], activities: [...next.activities, ...samples.activities] }));
      return true;
    } catch { toast.error(uiText(state.profile.language, 'Cloud save failed. Your input is still here; please try again.')); return false; }
    finally { if (version === generation) status({ saving: false }); }
  };
  const result = queue.then(task, task); queue = result; return result;
}

function subscribe(l: () => void) { load(); listeners.add(l); l(); return () => listeners.delete(l); }
export function useAppState(): State {
  return useSyncExternalStore(subscribe, () => { load(); return state; }, () => serverState);
}
export function useHydratedState() {
  const s = useAppState();
  const cloud = useCloudStatus();
  return { ...s, ready: s !== serverState && !cloud.loading };
}

export const actions = {
  updateProfile: (p: Partial<Profile>) => change((s) => ({ ...s, profile: { ...s.profile, ...p } }), s => ({ profile: { ...s.profile, ...p } })),
  saveMeal: (m: Meal) => change((s) => ({ ...s, meals: [...s.meals.filter((x) => x.id !== m.id), m] }), () => ({ meals: [{ ...m, sample: false }] })),
  deleteMeal: (id: string) => change((s) => ({ ...s, meals: s.meals.filter((x) => x.id !== id) }), () => ({ deleteMeals: [id] })),
  saveActivities: (a: Activity[]) => change((s) => {
    const ids = new Set(a.map((x) => x.id));
    return { ...s, activities: [...s.activities.filter((x) => !ids.has(x.id)), ...a] };
  }, () => ({ activities: a })),
  deleteActivity: (id: string) => change((s) => ({ ...s, activities: s.activities.filter((x) => x.id !== id) }), () => ({ deleteActivities: [id] })),
  clearSample: () => set((s) => ({ ...s, meals: s.meals.filter((m) => !m.sample), activities: s.activities.filter((a) => !a.sample) })),
  loadSample: () => set((s) => ({ ...s, ...mergeSample(s) })),
};
function mergeSample(s: State) {
  const d = buildSampleData(s.profile.weightKg);
  return { meals: [...s.meals.filter((m) => !m.sample), ...d.meals], activities: [...s.activities.filter((a) => !a.sample), ...d.activities] };
}

export function useProfile() {
  const { profile } = useAppState();
  return { profile, update: actions.updateProfile };
}
export function currentCloudUser() { return cloudUser; }

export const uid = () => Math.random().toString(36).slice(2, 10);
export const toISO = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const todayISO = () => toISO(new Date());
export const nowTime = () => new Date().toTimeString().slice(0, 5);

export function sumItems(items: FoodItem[]) {
  const t = { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, unknown: 0 };
  for (const i of items) {
    if (i.calories == null) { t.unknown++; continue; }
    t.calories += i.calories; t.protein += i.protein ?? 0; t.carbs += i.carbs ?? 0; t.fat += i.fat ?? 0; t.fiber += i.fiber ?? 0;
  }
  return t;
}
export function dayTotals(s: State, date: string) {
  const meals = s.meals.filter((m) => m.date === date);
  const acts = s.activities.filter((a) => a.date === date);
  const n = sumItems(meals.flatMap((m) => m.items));
  return {
    meals, acts, ...n,
    burned: acts.reduce((a, x) => a + (x.calories ?? 0), 0),
    minutes: acts.reduce((a, x) => a + x.durationMin, 0),
    hasData: meals.length + acts.length > 0,
  };
}
