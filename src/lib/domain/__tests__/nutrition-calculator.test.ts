import { describe, expect, it } from "vitest";
import {
  scaleIngredientsForBatch,
  sumDailyMacros,
} from "@/lib/domain/nutrition-calculator";
import type { MealRecipePayload } from "@/lib/types/domain";

const sampleMeals: MealRecipePayload[] = [
  {
    slot_id: "s1",
    recipe_id: "r1",
    category: "cafe",
    title: "Mingau de aveia proteico",
    prep_time_min: 8,
    repeat_count: 3,
    status: "done",
    is_favorite: false,
    kcal: 510,
    protein_g: 41,
    carbs_g: 78,
    fat_g: 5,
    ingredients: [
      {
        name: "Aveia em flocos",
        grams: 60,
        household_measure: "0,7 xícara",
        aisle: "Mercearia",
        kcal: 233,
        protein_g: 8,
        estimated_food_cost: 1.2,
        estimated_pack_cost: 6.5,
      },
    ],
    steps: ["Cozinhe tudo."],
  },
  {
    slot_id: "s2",
    recipe_id: "r2",
    category: "almoco",
    title: "Frango ao molho de tomate",
    prep_time_min: 35,
    repeat_count: 4,
    status: "planned",
    is_favorite: true,
    kcal: 741,
    protein_g: 57,
    carbs_g: 68,
    fat_g: 18,
    ingredients: [],
    steps: [],
  },
  {
    slot_id: "s3",
    recipe_id: "r3",
    category: "jantar",
    title: "Tilápia assada",
    prep_time_min: 25,
    repeat_count: 1,
    status: "skipped_out",
    is_favorite: false,
    kcal: 628,
    protein_g: 52,
    carbs_g: 45,
    fat_g: 20,
    ingredients: [],
    steps: [],
  },
];

describe("TU-03 e TU-04: NutritionCalculator", () => {
  it("TU-03: soma calorias e macros ignorando refeições marcadas como skipped_out", () => {
    const summary = sumDailyMacros(sampleMeals, 1900, 150);

    expect(summary.total_kcal).toBe(1251);
    expect(summary.total_protein_g).toBe(98);
    expect(summary.active_meals_count).toBe(2);
    expect(summary.done_meals_count).toBe(1);
    expect(summary.kcal_progress_pct).toBe(66);
    expect(summary.protein_progress_pct).toBe(65);
  });

  it("TU-04: escala quantidades e macros dos ingredientes para modo marmita", () => {
    const scaled = scaleIngredientsForBatch(sampleMeals[0].ingredients, 3);

    expect(scaled[0].grams).toBe(180);
    expect(scaled[0].kcal).toBe(699);
    expect(scaled[0].protein_g).toBe(24);
    expect(scaled[0].estimated_food_cost).toBe(3.6);
    expect(scaled[0].household_measure).toContain("3×");
  });
});
