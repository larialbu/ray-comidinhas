import { z } from "zod";

function normalizeCategory(
  val: unknown
): "cafe" | "almoco" | "jantar" | "lanche" {
  const s = String(val ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();

  if (s.includes("cafe") || s.includes("desjejum")) return "cafe";
  if (s.includes("almoco")) return "almoco";
  if (s.includes("jantar") || s.includes("janta")) return "jantar";
  return "lanche";
}

const nonNegNum = z.coerce.number().transform((v) => (Number.isFinite(v) && v >= 0 ? v : 0));

export const RecipeIngredientSchema = z.object({
  name: z.string().min(1),
  grams: nonNegNum,
  household_measure: z.string().optional().default("a gosto").transform((v) => v || "a gosto"),
  aisle: z.string().optional().default("Mercearia").transform((v) => v || "Mercearia"),
  kcal: nonNegNum,
  protein_g: nonNegNum,
  carbs_g: nonNegNum.optional(),
  fat_g: nonNegNum.optional(),
  estimated_food_cost: nonNegNum,
  estimated_pack_cost: nonNegNum,
});

export const GeneratedMealSchema = z.object({
  category: z.preprocess(
    normalizeCategory,
    z.enum(["cafe", "almoco", "jantar", "lanche"])
  ),
  title: z.string().min(2),
  prep_time_min: nonNegNum.transform((v) => Math.round(v)),
  repeat_group_key: z.string().optional().default("prato-unico").transform((v) => v || "prato-unico"),
  kcal: nonNegNum,
  protein_g: nonNegNum,
  carbs_g: nonNegNum,
  fat_g: nonNegNum,
  ingredients: z.array(RecipeIngredientSchema).min(1),
  steps: z
    .array(z.string().min(1))
    .optional()
    .default(["Prepare os ingredientes e sirva."])
    .transform((arr) =>
      arr.length > 0 ? arr : ["Prepare os ingredientes e sirva."]
    ),
});

export const GeneratedDaySchema = z.object({
  day_index: z.coerce.number().int().min(0).max(7),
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
  if (fenced) return fenced[1].trim();
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

/**
 * Valida e normaliza a resposta JSON vinda da API do Gemini.
 */
export function parseGeneratedWeeklyPlan(rawJson: string): GeneratedWeeklyPlan {
  const parsed = JSON.parse(extractJsonString(rawJson));
  const validated = GeneratedWeeklyPlanSchema.parse(parsed);
  return {
    days: validated.days.map((day, idx) => ({
      ...day,
      day_index: idx,
    })),
  };
}

export function parseGeneratedMeal(rawJson: string): GeneratedMeal {
  const parsed = JSON.parse(extractJsonString(rawJson));
  return GeneratedMealSchema.parse(parsed);
}
