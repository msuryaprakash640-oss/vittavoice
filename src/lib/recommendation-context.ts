import type { Lang } from './i18n';
import type { Rec } from './recommendations';

type SavedMeal = { meal_date: string; meal_items: { calories: number | null; protein: number | null; carbs: number | null; fat: number | null; fiber: number | null }[] };
type SavedActivity = { activity_date: string; duration_min: number; calories: number | null };

export function nutritionSummaries(meals: SavedMeal[], activities: SavedActivity[]) {
  const days = new Map<string, { date: string; calories: number; protein: number; carbs: number; fat: number; fiber: number; unknownItems: number; exerciseMinutes: number; burnedCalories: number }>();
  const day = (date: string) => {
    let value = days.get(date);
    if (!value) { value = { date, calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, unknownItems: 0, exerciseMinutes: 0, burnedCalories: 0 }; days.set(date, value); }
    return value;
  };
  for (const meal of meals) {
    const total = day(meal.meal_date);
    for (const item of meal.meal_items) {
      if (item.calories === null) { total.unknownItems++; continue; }
      for (const key of ['calories', 'protein', 'carbs', 'fat', 'fiber'] as const) total[key] += item[key] ?? 0;
    }
  }
  for (const activity of activities) { const total = day(activity.activity_date); total.exerciseMinutes += activity.duration_min; total.burnedCalories += activity.calories ?? 0; }
  return [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export function recommendationInstructions(language: Lang, today: string) {
  const name = { en: 'English', ta: 'Tamil (தமிழ், Tamil script)', hi: 'Hindi (हिन्दी, Devanagari script)' }[language];
  return `Generate 3-6 personalized general wellness recommendations in ${name}. Every title, text, reason and action must be in ${name}, not English or transliteration. Keep JSON category values and keys in English; preserve food names and dates accurately. Use exclusively the supplied saved records, body weight, personal goals and deterministic daily summaries. Every reason must cite a concrete date, measured value, or saved goal. Use reference nutrition and MET exercise calories; never invent or recalculate values. Unknown nutrition is unknown, and missing days are unrecorded, not fasting or inactivity. Do not diagnose, prescribe or make unsupported medical claims or recommend extreme restriction. Only include advice supported by the records. Today is ${today}.`;
}

export function validateRecommendationLanguage(recs: Rec[], language: Lang) {
  if (language === 'en') return recs.every(r => [r.title, r.text, r.reason, r.action].every(value => /[A-Za-z]/u.test(value) && !/[\u0B80-\u0BFF\u0900-\u097F]/u.test(value)));
  const script = language === 'ta' ? /[\u0B80-\u0BFF]/u : /[\u0900-\u097F]/u;
  return recs.every(r => [r.title, r.text, r.reason, r.action].every(value => script.test(value)));
}