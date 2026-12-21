import { z } from "zod";

export const RecipeIngredientSchema = z.object({
  name: z.string().min(1),
  grams: z.number().nonnegative(),
  household_measure: z.string().min(1),
  aisle: z.string().min(1),
  kcal: z.number().nonnegative(),
  protein_g: z.number().nonnegative(),
  carbs_g: z.number().nonnegative().optional(),
  fat_g: z.number().nonnegative().optional(),
  estimated_food_cost: z.number().nonnegative(),
  estimated_pack_cost: z.number().nonnegative(),
});

export const GeneratedMealSchema = z.object({
  category: z.enum(["cafe", "almoco", "jantar", "lanche"]),
  title: z.string().min(2),
  prep_time_min: z.number().int().nonnegative(),
  repeat_group_key: z.string().min(1),
  kcal: z.number().nonnegative(),
  protein_g: z.number().nonnegative(),
  carbs_g: z.number().nonnegative(),
  fat_g: z.number().nonnegative(),
  ingredients: z.array(RecipeIngredientSchema).min(1),
  steps: z.array(z.string().min(1)).min(1),
});

export const GeneratedDaySchema = z.object({
  day_index: z.number().int().min(0).max(6),
  meals: z.array(GeneratedMealSchema).min(1),
});

export const GeneratedWeeklyPlanSchema = z.object({
  days: z.array(GeneratedDaySchema).length(7),
});

export const GeneratePlanRequestSchema = z.object({
  message: z.string().trim().min(1).max(1000),
  week_start: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  batch_cooking: z.boolean().optional().default(true),
});

export const SwapMealRequestSchema = z.object({
  slot_id: z.string().uuid(),
  reason: z.string().max(300).nullable().optional(),
});

export const SwapIngredientRequestSchema = z.object({
  recipe_id: z.string().uuid(),
  ingredient_name: z.string().trim().min(1),
  preference: z.string().max(200).nullable().optional(),
});

export type GeneratedWeeklyPlan = z.infer<typeof GeneratedWeeklyPlanSchema>;
export type GeneratedMeal = z.infer<typeof GeneratedMealSchema>;

function extractJsonString(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

/**
 * Valida e normaliza a resposta JSON vinda da API do Gemini Pro.
 */
export function parseGeneratedWeeklyPlan(rawJson: string): GeneratedWeeklyPlan {
  const parsed = JSON.parse(extractJsonString(rawJson));
  return GeneratedWeeklyPlanSchema.parse(parsed);
}

export function parseGeneratedMeal(rawJson: string): GeneratedMeal {
  const parsed = JSON.parse(extractJsonString(rawJson));
  return GeneratedMealSchema.parse(parsed);
}
