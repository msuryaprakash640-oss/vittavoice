import { beforeEach, describe, expect, it, vi } from 'vitest';
import { extractionSchema, clarificationFor } from '@/lib/ai.schemas';

const completion = vi.hoisted(() => vi.fn());
vi.mock('@lovable.dev/ai-gateway', () => ({ generateChatCompletion: completion, GatewayError: class extends Error {} }));
import { modelJSON } from '@/lib/ai.server';

describe('AI extraction validation', () => {
  beforeEach(() => completion.mockReset());
  it('retains explicit food quantities in validated JSON', async () => {
    completion.mockResolvedValue({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify({ clarification: null, mealType: 'breakfast', foods: [{ name: 'Idli', quantity: 3, unit: 'piece' }], activities: [] }) } }] });
    const result = await modelJSON(extractionSchema, 'Extract food', 'I ate 3 idlis.');
    expect(result.foods[0]?.quantity).toBe(3);
  });
  it('rejects zero quantities rather than trusting model output', async () => {
    completion.mockResolvedValue({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify({ clarification: null, mealType: null, foods: [{ name: 'Idli', quantity: 0, unit: 'piece' }], activities: [] }) } }] });
    await expect(modelJSON(extractionSchema, 'Extract food', 'Idli')).rejects.toThrow('AI is unavailable');
  });
  it('requires clarification when an exercise duration is missing', () => {
    const result = extractionSchema.parse({ clarification: null, mealType: null, foods: [], activities: [{ type: 'walking', durationMin: null, distanceKm: null, intensity: 'moderate' }] });
    expect(clarificationFor(result, 'en')).not.toBeNull();
  });
});