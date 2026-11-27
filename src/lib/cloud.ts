import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import type { State, Profile, Meal, Activity } from './store';
import type { Lang } from './i18n';

const language = (s: string): Lang => s === 'ta' || s === 'hi' ? s : 'en';
export interface CloudChange { profile?: Profile; meals?: Meal[]; activities?: Activity[]; deleteMeals?: string[]; deleteActivities?: string[] }
export async function writeCloud(change: CloudChange, importKey?: string) {
  const payload = JSON.parse(JSON.stringify(change)) as Json;
  const { error } = await supabase.rpc('save_vitavoice_records', { payload, ...(importKey ? { import_key: importKey } : {}) });
  if (error) throw new Error(error.message);
}
export async function readCloud(userId: string): Promise<State> {
  const { data: p, error } = await supabase.from('profiles').select('*').eq('user_id', userId).single();
  if (error) throw new Error(error.message);
  const meals: Meal[] = [];
  const activities: Activity[] = [];
  // Page every growing list, including the embedded food items per meal.
  for (let offset = 0; ; offset += 200) {
    const { data, error: e } = await supabase.from('meals').select('*, meal_items(*)').eq('user_id', userId).order('meal_date', { ascending: false }).order('id').range(offset, offset + 199);
    if (e) throw new Error(e.message);
    for (const m of data) meals.push({ id: m.id, date: m.meal_date, time: m.meal_time.slice(0, 5), type: m.meal_type as Meal['type'], sourceTranscript: m.source_transcript,
      items: m.meal_items.map(i => ({ id: i.id, name: i.food_name, qty: i.quantity, unit: i.unit, calories: i.calories, protein: i.protein, carbs: i.carbs, fat: i.fat, fiber: i.fiber })) });
    if (data.length < 200) break;
  }
  for (let offset = 0; ; offset += 200) {
    const { data, error: e } = await supabase.from('activities').select('*').eq('user_id', userId).order('activity_date', { ascending: false }).order('id').range(offset, offset + 199);
    if (e) throw new Error(e.message);
    for (const a of data) activities.push({ id: a.id, date: a.activity_date, time: a.activity_time.slice(0, 5), type: a.activity_type as Activity['type'], ...(a.label ? { label: a.label } : {}), durationMin: a.duration_min, distanceKm: a.distance_km, intensity: a.intensity as Activity['intensity'], calories: a.calories, sourceTranscript: a.source_transcript });
    if (data.length < 200) break;
  }
  return { profile: { name: p.name, age: p.age, heightCm: p.height_cm, weightKg: p.weight_kg, language: language(p.language), recLanguage: language(p.recommendation_language), autoSpeak: p.auto_speak, onboarded: p.onboarded, goals: { calories: p.goal_calories, protein: p.goal_protein, carbs: p.goal_carbs, fat: p.goal_fat, fiber: p.goal_fiber, exerciseMin: p.goal_exercise_min } }, meals, activities };
}

export function prepareLegacy(s: State, userId: string): CloudChange {
  const id = (old: string) => `${userId}:legacy:${old}`;
  return { profile: s.profile, meals: s.meals.filter(m => !m.sample).map(m => ({ ...m, id: id(m.id), items: m.items.map(i => ({ ...i, id: id(`${m.id}:${i.id}`) })) })), activities: s.activities.filter(a => !a.sample).map(a => ({ ...a, id: id(a.id) })) };
}