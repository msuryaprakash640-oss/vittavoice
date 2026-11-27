import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { extractionInput, extractionSchema, recommendationSchema, clarificationFor } from './ai.schemas';

export const extractDescription = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => extractionInput.parse(input)).handler(async ({ data, context }) => {
  const [{ modelJSON }, { FOOD_REFS, computeItem }, { newActivity }] = await Promise.all([import('./ai.server'), import('./nutrition'), import('./exercise')]);
  const { data: profile, error } = await context.supabase.from('profiles').select('weight_kg').eq('user_id', context.userId).single();
  if (error) throw new Error('Your profile could not be loaded.');
  const result = await modelJSON(extractionSchema,
    `Extract ${data.kind} descriptions in English, Tamil, Hindi or mixed languages, including transliterated words. Respond with clarification in ${data.language}. Convert hours to minutes. Normalize foods to the reference names when possible, and serving units to the reference unit only when equivalent. Never infer a missing quantity or duration: return null and ask a specific clarification question. Do not guess nutrition. Default intensity to moderate only if unspecified. Foods not in the reference list retain their name and units. Set mealType to null if not mentioned. Only populate the requested kind; leave the other array empty. Reference foods: ${JSON.stringify(FOOD_REFS.map(f => ({ name: f.name, unit: f.unit, aliases: f.aliases })))}`,
    data.text);
  const clarification = clarificationFor(result, data.language);
  return { clarification, mealType: result.mealType,
    items: clarification ? [] : result.foods.flatMap(f => f.quantity === null ? [] : [computeItem(f.name, f.quantity, f.unit)]),
    activities: clarification ? [] : result.activities.flatMap(a => a.durationMin === null ? [] : [{ ...newActivity(a.type, a.durationMin, profile.weight_kg, a.distanceKm, a.intensity), sourceTranscript: data.text }]),
  };
});

export const getRecommendations = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(input => z.object({ language: z.enum(['en', 'ta', 'hi']), today: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).parse(input)).handler(async ({ data, context }) => {
  const start = new Date(`${data.today}T12:00:00Z`); start.setUTCDate(start.getUTCDate() - 29);
  const from = start.toISOString().slice(0, 10);
  const [profile, meals, activities] = await Promise.all([
    context.supabase.from('profiles').select('goal_calories,goal_protein,goal_carbs,goal_fat,goal_fiber,goal_exercise_min').eq('user_id', context.userId).single(),
    context.supabase.from('meals').select('meal_date,meal_type,meal_items(food_name,quantity,unit,calories,protein,carbs,fat,fiber)').eq('user_id', context.userId).gte('meal_date', from).lte('meal_date', data.today).order('meal_date', { ascending: false }).limit(500),
    context.supabase.from('activities').select('activity_date,activity_type,duration_min,intensity,calories').eq('user_id', context.userId).gte('activity_date', from).lte('activity_date', data.today).order('activity_date', { ascending: false }).limit(500),
  ]);
  if (profile.error || meals.error || activities.error) throw new Error('Saved records could not be loaded.');
  if (!meals.data.length && !activities.data.length) return [];
  const { modelJSON } = await import('./ai.server');
  const result = await modelJSON(recommendationSchema,
    `Give 3-6 personalized general wellness recommendations in ${data.language === 'ta' ? 'Tamil' : data.language === 'hi' ? 'Hindi' : 'English'} based exclusively on the supplied saved records and user goals. Every reason must cite a concrete date, measured value, or saved goal. Use supplied reference nutrition and MET exercise calories, never replace them with guessed numbers. Null nutrition means unknown; missing days are unrecorded, not fasting or inactivity. Do not diagnose, prescribe or recommend extreme restriction. Include useful nutrition, exercise and daily/weekly insights where records support them. Today is ${data.today}.`,
    JSON.stringify({ goals: profile.data, meals: meals.data, activities: activities.data }));
  return result.recommendations;
});