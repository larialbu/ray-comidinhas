import type { MealRecipePayload, ShoppingItem } from "@/lib/types/domain";

export interface BudgetSummary {
  estimated_food_cost: number;
  estimated_checkout_cost: number;
  weekly_budget_brl: number;
  within_budget: boolean;
  difference_brl: number;
}

function normalizeName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/**
 * Agrega ingredientes de todas as refeições ativas do plano (excluindo 'skipped_out'),
 * somando gramas e custos proporcionais de itens repetidos.
 */
export function aggregateFromPlan(meals: MealRecipePayload[]): ShoppingItem[] {
  const map = new Map<string, ShoppingItem>();

  for (const meal of meals) {
    if (meal.status === "skipped_out") continue;

    for (const ing of meal.ingredients) {
      const key = normalizeName(ing.name);
      const existing = map.get(key);

      if (existing) {
        existing.total_grams = Math.round((existing.total_grams + ing.grams) * 10) / 10;
        existing.estimated_food_cost =
          Math.round((existing.estimated_food_cost + ing.estimated_food_cost) * 100) / 100;
        existing.estimated_pack_cost = Math.max(
          existing.estimated_pack_cost,
          ing.estimated_pack_cost
        );
      } else {
        map.set(key, {
          name: ing.name,
          aisle: ing.aisle || "Mercearia",
          total_grams: Math.round(ing.grams * 10) / 10,
          household_measure: ing.household_measure,
          estimated_food_cost: Math.round(ing.estimated_food_cost * 100) / 100,
          estimated_pack_cost: Math.round(ing.estimated_pack_cost * 100) / 100,
          is_checked: false,
          is_manual: false,
        });
      }
    }
  }

  return Array.from(map.values()).sort((a, b) =>
    a.aisle.localeCompare(b.aisle, "pt-BR") || a.name.localeCompare(b.name, "pt-BR")
  );
}

/**
 * Agrupa itens da lista de compras por seção/corredor do supermercado.
 */
export function groupByAisle(items: ShoppingItem[]): Record<string, ShoppingItem[]> {
  return items.reduce<Record<string, ShoppingItem[]>>((acc, item) => {
    const aisle = item.aisle || "Mercearia";
    if (!acc[aisle]) acc[aisle] = [];
    acc[aisle].push(item);
    return acc;
  }, {});
}

/**
 * Calcula os dois custos da semana (comida consumida vs total no caixa) e compara com o orçamento.
 */
export function calculateCosts(
  items: ShoppingItem[],
  weeklyBudgetBrl: number
): BudgetSummary {
  const round2 = (value: number) => Math.round(value * 100) / 100;

  const estimated_food_cost = round2(
    items.reduce((sum, item) => sum + item.estimated_food_cost, 0)
  );
  const estimated_checkout_cost = round2(
    items.reduce(
      (sum, item) =>
        sum + (item.estimated_pack_cost > 0 ? item.estimated_pack_cost : item.estimated_food_cost),
      0
    )
  );

  const within_budget = estimated_food_cost <= weeklyBudgetBrl;
  const difference_brl = round2(weeklyBudgetBrl - estimated_food_cost);

  return {
    estimated_food_cost,
    estimated_checkout_cost,
    weekly_budget_brl: round2(weeklyBudgetBrl),
    within_budget,
    difference_brl,
  };
}
