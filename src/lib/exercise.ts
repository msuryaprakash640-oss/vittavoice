// Calories burned = MET × body weight (kg) × hours. Never estimated without a saved weight.
import type { Activity, ActivityType } from "./store";
import { uid, todayISO, nowTime } from "./store";

export const ACTIVITY_META: Record<ActivityType, { label: string; met: Record<Activity["intensity"], number>; aliases: string[] }> = {
  walking: { label: "Walking", met: { light: 2.8, moderate: 3.5, vigorous: 4.3 }, aliases: ["walk", "walked", "walking", "நடந்தேன்", "நடை", "चला", "चली", "टहल"] },
  running: { label: "Running", met: { light: 7, moderate: 9.8, vigorous: 11.5 }, aliases: ["run", "ran", "running", "jog", "jogged", "ஓடினேன்", "ஓட்டம்", "दौड़ा", "दौड़ी", "दौड़"] },
  gym: { label: "Gym workout", met: { light: 3.5, moderate: 5, vigorous: 6 }, aliases: ["gym", "workout", "weights", "ஜிம்", "जिम", "वर्कआउट"] },
  cycling: { label: "Cycling", met: { light: 4, moderate: 6.8, vigorous: 10 }, aliases: ["cycle", "cycled", "cycling", "bike", "சைக்கிள்", "साइकिल"] },
  swimming: { label: "Swimming", met: { light: 5, moderate: 7, vigorous: 9.8 }, aliases: ["swim", "swam", "swimming", "நீச்சல்", "तैराकी", "तैरा"] },
  yoga: { label: "Yoga", met: { light: 2.3, moderate: 2.8, vigorous: 4 }, aliases: ["yoga", "யோகா", "योग"] },
  other: { label: "Other", met: { light: 3, moderate: 4, vigorous: 6 }, aliases: [] },
};

export function caloriesFor(type: ActivityType, intensity: Activity["intensity"], minutes: number, weightKg: number | null) {
  if (!weightKg || minutes <= 0) return null;
  return Math.round(ACTIVITY_META[type].met[intensity] * weightKg * (minutes / 60));
}

export function newActivity(type: ActivityType, durationMin: number, weightKg: number | null, distanceKm: number | null = null, intensity: Activity["intensity"] = "moderate"): Activity {
  return { id: uid(), date: todayISO(), time: nowTime(), type, durationMin, distanceKm, intensity, calories: caloriesFor(type, intensity, durationMin, weightKg) };
}

/** Offline demo extractor: finds activity words and the nearest "N minutes/km" phrase. */
export function extractActivities(text: string, weightKg: number | null): Activity[] {
  const s = text.toLowerCase();
  const clauses = s.split(/,| and | then |மற்றும்|और|\.|।/).map((c) => c.trim()).filter(Boolean);
  const out: Activity[] = [];
  for (const c of clauses) {
    const type = (Object.keys(ACTIVITY_META) as ActivityType[]).find((k) => ACTIVITY_META[k].aliases.some((a) => c.includes(a)));
    if (!type) continue;
    const min = c.match(/(\d+(?:\.\d+)?)\s*(?:min|minutes|mins|நிமிட|मिनट)/);
    const hr = c.match(/(\d+(?:\.\d+)?)\s*(?:hour|hours|hr|மணி|घंट)/);
    const km = c.match(/(\d+(?:\.\d+)?)\s*(?:km|kilomet|கி\.மீ|किलोमीटर)/);
    const duration = min ? Number(min[1]) : hr ? Number(hr[1]) * 60 : 30;
    const intensity = /fast|brisk|intense|hard|vigorous|வேகமாக|तेज़/.test(c) ? "vigorous" : /slow|light|easy|மெதுவாக|धीरे/.test(c) ? "light" : "moderate";
    out.push(newActivity(type, duration, weightKg, km ? Number(km[1]) : null, intensity));
  }
  return out;
}
