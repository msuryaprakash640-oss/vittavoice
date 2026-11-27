import { z } from 'zod';

export const extractionSchema = z.object({
  clarification: z.string().nullable(),
  mealType: z.enum(['breakfast', 'lunch', 'dinner', 'snack']).nullable(),
  foods: z.array(z.object({ name: z.string().min(1), quantity: z.number().positive().max(10000).nullable(), unit: z.string().min(1) })).max(50),
  activities: z.array(z.object({ type: z.enum(['walking', 'running', 'gym', 'cycling', 'swimming', 'yoga', 'other']), durationMin: z.number().positive().max(1440).nullable(), distanceKm: z.number().nonnegative().max(1000).nullable(), intensity: z.enum(['light', 'moderate', 'vigorous']) })).max(30),
});
export const recommendationSchema = z.object({ recommendations: z.array(z.object({ id: z.string(), category: z.enum(['nutrition', 'exercise', 'daily', 'weekly']), title: z.string().min(1), text: z.string().min(1), reason: z.string().min(1), action: z.string().min(1) })).max(8) });
export const extractionInput = z.object({ text: z.string().trim().min(1).max(5000), language: z.enum(['en', 'ta', 'hi']), kind: z.enum(['food', 'exercise']) });
export function clarificationFor(result: z.infer<typeof extractionSchema>, language: 'en' | 'ta' | 'hi') {
  if (result.clarification) return result.clarification;
  if (result.foods.some(f => f.quantity === null) || result.activities.some(a => a.durationMin === null)) return { en: 'How much did you eat, or how many minutes did you exercise? Please include the quantities in your description.', ta: 'எவ்வளவு சாப்பிட்டீர்கள் அல்லது எத்தனை நிமிடங்கள் உடற்பயிற்சி செய்தீர்கள்? அளவுகளுடன் மீண்டும் கூறுங்கள்.', hi: 'आपने कितना खाया या कितने मिनट व्यायाम किया? कृपया मात्रा के साथ फिर से बताएं।' }[language];
  return null;
}