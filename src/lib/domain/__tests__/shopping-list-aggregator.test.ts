import { describe, expect, it } from "vitest";
import {
  aggregateFromPlan,
  calculateCosts,
  groupByAisle,
} from "@/lib/domain/shopping-list-aggregator";
import type { MealRecipePayload } from "@/lib/types/domain";

const meals: MealRecipePayload[] = [
  {
    slot_id: "s1",
    recipe_id: "r1",
    category: "cafe",
    title: "Mingau",
    prep_time_min: 8,
    repeat_count: 2,
    status: "planned",
    is_favorite: false,
    kcal: 400,
    protein_g: 30,
    carbs_g: 50,
    fat_g: 5,
    ingredients: [
      {
        name: "Banana",
        grams: 150,
        household_measure: "1,5 unidade",
        aisle: "Hortifrúti",
        kcal: 130,
        protein_g: 1.5,
        estimated_food_cost: 2.5,
        estimated_pack_cost: 7.0,
      },
    ],
    steps: [],
  },
  {
    slot_id: "s2",
    recipe_id: "r2",
    category: "lanche",
    title: "Vitamina",
    prep_time_min: 5,
    repeat_count: 1,
    status: "planned",
    is_favorite: false,
    kcal: 250,
    protein_g: 20,
    carbs_g: 30,
    fat_g: 3,
    ingredients: [
      {
        name: "banana",
        grams: 150,
        household_measure: "1,5 unidade",
        aisle: "Hortifrúti",
        kcal: 130,
        protein_g: 1.5,
        estimated_food_cost: 2.5,
        estimated_pack_cost: 7.0,
      },
      {
        name: "Cebola",
        grams: 200,
        household_measure: "2 unidades",
        aisle: "Hortifrúti",
        kcal: 80,
        protein_g: 2,
        estimated_food_cost: 3.0,
        estimated_pack_cost: 6.0,
      },
    ],
    steps: [],
  },
  {
    slot_id: "s3",
    recipe_id: "r3",
    category: "jantar",
    title: "Comer fora",
    prep_time_min: 0,
    repeat_count: 1,
    status: "skipped_out",
    is_favorite: false,
    kcal: 600,
    protein_g: 40,
    carbs_g: 50,
    fat_g: 20,
    ingredients: [
      {
        name: "Salmão",
        grams: 200,
        household_measure: "1 filé",
        aisle: "Carnes",
        kcal: 400,
        protein_g: 40,
        estimated_food_cost: 35.0,
        estimated_pack_cost: 50.0,
      },
    ],
    steps: [],
  },
];

describe("TU-01 e TU-02: ShoppingListAggregator", () => {
  it("TU-01: agrega ingredientes repetidos em gramas e ignora refeições skipped_out", () => {
    const items = aggregateFromPlan(meals);
    const grouped = groupByAisle(items);

    expect(items).toHaveLength(2);
    const banana = items.find((i) => i.name.toLowerCase() === "banana");
    expect(banana?.total_grams).toBe(300);
    expect(banana?.estimated_food_cost).toBe(5);
    expect(grouped["Hortifrúti"]).toHaveLength(2);
    expect(grouped["Carnes"]).toBeUndefined();
  });

  it("TU-02: calcula dois custos (consumo vs caixa) e sinaliza orçamento", () => {
    const items = aggregateFromPlan(meals);
    const within = calculateCosts(items, 250);
    const over = calculateCosts(items, 5);

    expect(within.estimated_food_cost).toBe(8);
    expect(within.estimated_checkout_cost).toBe(13);
    expect(within.within_budget).toBe(true);
    expect(within.difference_brl).toBe(242);

    expect(over.within_budget).toBe(false);
    expect(over.difference_brl).toBe(-3);
  });
});
