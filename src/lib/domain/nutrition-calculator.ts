import type { MealRecipePayload, RecipeIngredient } from "@/lib/types/domain";

export interface DailyNutritionSummary {
  total_kcal: number;
  total_protein_g: number;
  total_carbs_g: number;
  total_fat_g: number;
  kcal_progress_pct: number;
  protein_progress_pct: number;
  active_meals_count: number;
  done_meals_count: number;
}

/**
 * Soma calorias e macronutrientes diários ignorando refeições marcadas como 'skipped_out'.
 */
export function sumDailyMacros(
  meals: MealRecipePayload[],
  dailyKcalTarget = 1900,
  dailyProteinTarget = 150
): DailyNutritionSummary {
  const activeMeals = meals.filter((m) => m.status !== "skipped_out");

  const totals = activeMeals.reduce(
    (acc, meal) => ({
      total_kcal: acc.total_kcal + meal.kcal,
      total_protein_g: acc.total_protein_g + meal.protein_g,
      total_carbs_g: acc.total_carbs_g + meal.carbs_g,
      total_fat_g: acc.total_fat_g + meal.fat_g,
    }),
    { total_kcal: 0, total_protein_g: 0, total_carbs_g: 0, total_fat_g: 0 }
  );

  const round1 = (value: number) => Math.round(value * 10) / 10;

  return {
    total_kcal: Math.round(totals.total_kcal),
    total_protein_g: round1(totals.total_protein_g),
    total_carbs_g: round1(totals.total_carbs_g),
    total_fat_g: round1(totals.total_fat_g),
    kcal_progress_pct:
      dailyKcalTarget > 0
        ? Math.min(100, Math.round((totals.total_kcal / dailyKcalTarget) * 100))
        : 0,
    protein_progress_pct:
      dailyProteinTarget > 0
        ? Math.min(100, Math.round((totals.total_protein_g / dailyProteinTarget) * 100))
        : 0,
    active_meals_count: activeMeals.length,
    done_meals_count: activeMeals.filter((m) => m.status === "done").length,
  };
}

/**
 * Escala as quantidades e valores nutricionais dos ingredientes para preparo em lote (marmita).
 */
export function scaleIngredientsForBatch(
  ingredients: RecipeIngredient[],
  factor: number
): RecipeIngredient[] {
  const safeFactor = Math.max(1, factor);
  const round1 = (value: number) => Math.round(value * 10) / 10;

  return ingredients.map((ing) => ({
    ...ing,
    grams: round1(ing.grams * safeFactor),
    kcal: Math.round(ing.kcal * safeFactor),
    protein_g: round1(ing.protein_g * safeFactor),
    carbs_g: ing.carbs_g !== undefined ? round1(ing.carbs_g * safeFactor) : undefined,
    fat_g: ing.fat_g !== undefined ? round1(ing.fat_g * safeFactor) : undefined,
    estimated_food_cost: Math.round(ing.estimated_food_cost * safeFactor * 100) / 100,
    household_measure:
      safeFactor > 1
        ? `${safeFactor}× (${ing.household_measure})`
        : ing.household_measure,
  }));
}
