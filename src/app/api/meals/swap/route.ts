import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { SwapMealRequestSchema } from "@/lib/ai/schemas";
import {
  GeminiUpstreamError,
  swapMealWithGemini,
} from "@/lib/ai/gemini-planner";
import { rebuildShoppingListForPlan } from "@/lib/supabase/plan-repository";
import type { MealRecipePayload, Profile } from "@/lib/types/domain";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Faça login para continuar." } },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = SwapMealRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "slot_id inválido." } },
        { status: 400 }
      );
    }

    const { data: slot } = await supabase
      .from("meal_slots")
      .select("id, plan_id, recipe_id, category, status, recipes(*)")
      .eq("id", parsed.data.slot_id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!slot) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Refeição não encontrada." } },
        { status: 400 }
      );
    }

    const { data: profileRow } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    const profile: Profile = {
      id: user.id,
      display_name: profileRow?.display_name ?? "Ray",
      goal: profileRow?.goal ?? "manutencao",
      daily_kcal_target: profileRow?.daily_kcal_target ?? 1900,
      daily_protein_target: profileRow?.daily_protein_target ?? 150,
      weekly_budget_brl: Number(profileRow?.weekly_budget_brl ?? 250),
      servings_default: profileRow?.servings_default ?? 1,
      restrictions: profileRow?.restrictions ?? [],
      loved_ingredients: profileRow?.loved_ingredients ?? [],
      avoided_ingredients: profileRow?.avoided_ingredients ?? [],
      kitchen_equipment: profileRow?.kitchen_equipment ?? ["fogao"],
      included_meals: profileRow?.included_meals ?? ["cafe", "almoco", "jantar"],
      streak_days: profileRow?.streak_days ?? 0,
    };

    const r = Array.isArray(slot.recipes) ? slot.recipes[0] : slot.recipes;
    const currentMeal: MealRecipePayload = {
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

    const swapped = await swapMealWithGemini({
      currentMeal,
      profile,
      reason: parsed.data.reason,
    });

    const { data: newRecipe, error: recipeErr } = await supabase
      .from("recipes")
      .insert({
        user_id: user.id,
        title: swapped.title,
        category: swapped.category,
        prep_time_min: swapped.prep_time_min,
        kcal: Math.round(swapped.kcal),
        protein_g: swapped.protein_g,
        carbs_g: swapped.carbs_g,
        fat_g: swapped.fat_g,
        ingredients: swapped.ingredients,
        steps: swapped.steps,
      })
      .select("id")
      .single();

    if (recipeErr || !newRecipe) {
      throw new Error(recipeErr?.message ?? "Erro ao salvar nova receita.");
    }

    await supabase
      .from("meal_slots")
      .update({ recipe_id: newRecipe.id, status: "planned" })
      .eq("id", slot.id);

    await rebuildShoppingListForPlan(
      supabase,
      slot.plan_id,
      user.id,
      profile.weekly_budget_brl
    );

    const responsePayload: MealRecipePayload = {
      slot_id: slot.id,
      recipe_id: newRecipe.id,
      category: swapped.category,
      title: swapped.title,
      prep_time_min: swapped.prep_time_min,
      repeat_count: 1,
      status: "planned",
      is_favorite: false,
      kcal: Math.round(swapped.kcal),
      protein_g: swapped.protein_g,
      carbs_g: swapped.carbs_g,
      fat_g: swapped.fat_g,
      ingredients: swapped.ingredients,
      steps: swapped.steps,
    };

    return NextResponse.json(responsePayload, { status: 200 });
  } catch (err) {
    if (err instanceof GeminiUpstreamError) {
      return NextResponse.json(
        { error: { code: "GEMINI_UPSTREAM_ERROR", message: err.message } },
        { status: 502 }
      );
    }
    return NextResponse.json(
      {
        error: {
          code: "GEMINI_UPSTREAM_ERROR",
          message: "Erro ao substituir refeição.",
        },
      },
      { status: 502 }
    );
  }
}
