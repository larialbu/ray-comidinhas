import type { SupabaseClient } from "@supabase/supabase-js";
import type { GeneratedMeal, GeneratedWeeklyPlan } from "@/lib/ai/schemas";
import {
  aggregateFromPlan,
  calculateCosts,
} from "@/lib/domain/shopping-list-aggregator";
import { sumDailyMacros } from "@/lib/domain/nutrition-calculator";
import type {
  MealRecipePayload,
  PlanDay,
  Profile,
  WeeklyPlanPayload,
} from "@/lib/types/domain";

export function getMondayIso(date = new Date()): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return d.toISOString().slice(0, 10);
}

function addDaysIso(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Persiste um plano semanal gerado pela IA, deduplicando receitas por repeat_group_key
 * e gerando a lista de compras consolidada.
 */
export async function persistGeneratedPlan(
  supabase: SupabaseClient,
  userId: string,
  profile: Profile,
  weekStart: string,
  generated: GeneratedWeeklyPlan,
  userMessage: string
): Promise<WeeklyPlanPayload> {
  const recipeMap = new Map<string, { id: string; meal: GeneratedMeal }>();

  for (const day of generated.days) {
    for (const meal of day.meals) {
      if (!recipeMap.has(meal.repeat_group_key)) {
        const { data: insertedRecipe, error } = await supabase
          .from("recipes")
          .insert({
            user_id: userId,
            title: meal.title,
            category: meal.category,
            prep_time_min: meal.prep_time_min,
            kcal: Math.round(meal.kcal),
            protein_g: meal.protein_g,
            carbs_g: meal.carbs_g,
            fat_g: meal.fat_g,
            ingredients: meal.ingredients,
            steps: meal.steps,
          })
          .select("id")
          .single();

        if (error || !insertedRecipe) {
          throw new Error(error?.message ?? "Erro ao salvar receita.");
        }
        recipeMap.set(meal.repeat_group_key, { id: insertedRecipe.id, meal });
      }
    }
  }

  const { data: planRow, error: planError } = await supabase
    .from("weekly_plans")
    .insert({
      user_id: userId,
      week_start: weekStart,
      estimated_food_cost: 0,
      estimated_checkout_cost: 0,
    })
    .select("id")
    .single();

  if (planError || !planRow) {
    throw new Error(planError?.message ?? "Erro ao criar plano semanal.");
  }

  const repeatCounts = new Map<string, number>();
  for (const day of generated.days) {
    for (const meal of day.meals) {
      repeatCounts.set(
        meal.repeat_group_key,
        (repeatCounts.get(meal.repeat_group_key) ?? 0) + 1
      );
    }
  }

  const slotInserts = generated.days.flatMap((day) =>
    day.meals.map((meal) => ({
      plan_id: planRow.id,
      recipe_id: recipeMap.get(meal.repeat_group_key)!.id,
      user_id: userId,
      day_index: day.day_index,
      slot_date: addDaysIso(weekStart, day.day_index),
      category: meal.category,
      status: "planned",
    }))
  );

  const { data: insertedSlots, error: slotsError } = await supabase
    .from("meal_slots")
    .insert(slotInserts)
    .select("id, recipe_id, day_index, slot_date, category, status");

  if (slotsError || !insertedSlots) {
    throw new Error(slotsError?.message ?? "Erro ao salvar refeições da semana.");
  }

  const recipeById = new Map<string, { meal: GeneratedMeal; repeatCount: number }>();
  for (const [key, entry] of recipeMap.entries()) {
    recipeById.set(entry.id, {
      meal: entry.meal,
      repeatCount: repeatCounts.get(key) ?? 1,
    });
  }

  const allMeals: MealRecipePayload[] = insertedSlots.map((slot) => {
    const info = recipeById.get(slot.recipe_id)!;
    return {
      slot_id: slot.id,
      recipe_id: slot.recipe_id,
      category: slot.category,
      title: info.meal.title,
      prep_time_min: info.meal.prep_time_min,
      repeat_count: info.repeatCount,
      status: slot.status,
      is_favorite: false,
      kcal: Math.round(info.meal.kcal),
      protein_g: info.meal.protein_g,
      carbs_g: info.meal.carbs_g,
      fat_g: info.meal.fat_g,
      ingredients: info.meal.ingredients,
      steps: info.meal.steps,
    };
  });

  const shoppingItems = aggregateFromPlan(allMeals);
  const costs = calculateCosts(shoppingItems, profile.weekly_budget_brl);

  if (shoppingItems.length > 0) {
    await supabase.from("shopping_items").insert(
      shoppingItems.map((item) => ({
        plan_id: planRow.id,
        user_id: userId,
        name: item.name,
        aisle: item.aisle,
        total_grams: item.total_grams,
        household_measure: item.household_measure,
        estimated_food_cost: item.estimated_food_cost,
        estimated_pack_cost: item.estimated_pack_cost,
        is_checked: false,
        is_manual: false,
      }))
    );
  }

  await supabase
    .from("weekly_plans")
    .update({
      estimated_food_cost: costs.estimated_food_cost,
      estimated_checkout_cost: costs.estimated_checkout_cost,
    })
    .eq("id", planRow.id);

  await supabase.from("chat_messages").insert([
    {
      user_id: userId,
      plan_id: planRow.id,
      role: "user",
      content: userMessage,
    },
    {
      user_id: userId,
      plan_id: planRow.id,
      role: "assistant",
      content: `Sua semana está pronta! Montei 7 dias dentro da sua meta de ${profile.daily_protein_target}g de proteína e orçamento de R$ ${profile.weekly_budget_brl.toFixed(2)}.`,
    },
  ]);

  const days: PlanDay[] = Array.from({ length: 7 }, (_, dayIndex) => {
    const daySlots = insertedSlots.filter((s) => s.day_index === dayIndex);
    const dayMeals = daySlots.map(
      (s) => allMeals.find((m) => m.slot_id === s.id)!
    );
    const summary = sumDailyMacros(
      dayMeals,
      profile.daily_kcal_target,
      profile.daily_protein_target
    );
    return {
      day_index: dayIndex,
      date: addDaysIso(weekStart, dayIndex),
      total_kcal: summary.total_kcal,
      total_protein_g: summary.total_protein_g,
      meals: dayMeals,
    };
  });

  return {
    id: planRow.id,
    week_start: weekStart,
    estimated_food_cost: costs.estimated_food_cost,
    estimated_checkout_cost: costs.estimated_checkout_cost,
    days,
  };
}

/**
 * Recalcula os itens automáticos da lista de compras de um plano após troca ou "comer fora".
 */
export async function rebuildShoppingListForPlan(
  supabase: SupabaseClient,
  planId: string,
  userId: string,
  weeklyBudgetBrl: number
) {
  const { data: slots } = await supabase
    .from("meal_slots")
    .select("id, recipe_id, category, status, recipes(*)")
    .eq("plan_id", planId)
    .eq("user_id", userId);

  if (!slots) return;

  const meals: MealRecipePayload[] = slots.map((slot) => {
    const r = Array.isArray(slot.recipes) ? slot.recipes[0] : slot.recipes;
    return {
      slot_id: slot.id,
      recipe_id: slot.recipe_id,
      category: slot.category,
      title: r?.title ?? "",
      prep_time_min: r?.prep_time_min ?? 15,
      repeat_count: 1,
      status: slot.status,
      is_favorite: Boolean(r?.is_favorite),
      kcal: r?.kcal ?? 0,
      protein_g: Number(r?.protein_g ?? 0),
      carbs_g: Number(r?.carbs_g ?? 0),
      fat_g: Number(r?.fat_g ?? 0),
      ingredients: r?.ingredients ?? [],
      steps: r?.steps ?? [],
    };
  });

  const aggregated = aggregateFromPlan(meals);
  const costs = calculateCosts(aggregated, weeklyBudgetBrl);

  await supabase
    .from("shopping_items")
    .delete()
    .eq("plan_id", planId)
    .eq("user_id", userId)
    .eq("is_manual", false);

  if (aggregated.length > 0) {
    await supabase.from("shopping_items").insert(
      aggregated.map((item) => ({
        plan_id: planId,
        user_id: userId,
        name: item.name,
        aisle: item.aisle,
        total_grams: item.total_grams,
        household_measure: item.household_measure,
        estimated_food_cost: item.estimated_food_cost,
        estimated_pack_cost: item.estimated_pack_cost,
        is_checked: false,
        is_manual: false,
      }))
    );
  }

  await supabase
    .from("weekly_plans")
    .update({
      estimated_food_cost: costs.estimated_food_cost,
      estimated_checkout_cost: costs.estimated_checkout_cost,
    })
    .eq("id", planId);
}
