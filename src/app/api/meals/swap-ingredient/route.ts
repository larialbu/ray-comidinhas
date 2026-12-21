import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { SwapIngredientRequestSchema } from "@/lib/ai/schemas";
import {
  GeminiUpstreamError,
  swapIngredientWithGemini,
} from "@/lib/ai/gemini-planner";
import { rebuildShoppingListForPlan } from "@/lib/supabase/plan-repository";
import type { MealRecipePayload } from "@/lib/types/domain";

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
    const parsed = SwapIngredientRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "Dados inválidos para substituição de ingrediente.",
          },
        },
        { status: 400 }
      );
    }

    const { data: recipe } = await supabase
      .from("recipes")
      .select("*")
      .eq("id", parsed.data.recipe_id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!recipe) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Receita não encontrada." } },
        { status: 400 }
      );
    }

    const currentRecipe: MealRecipePayload = {
      slot_id: "",
      recipe_id: recipe.id,
      category: recipe.category,
      title: recipe.title,
      prep_time_min: recipe.prep_time_min,
      repeat_count: 1,
      status: "planned",
      is_favorite: Boolean(recipe.is_favorite),
      kcal: recipe.kcal,
      protein_g: Number(recipe.protein_g),
      carbs_g: Number(recipe.carbs_g),
      fat_g: Number(recipe.fat_g),
      ingredients: recipe.ingredients ?? [],
      steps: recipe.steps ?? [],
    };

    const updated = await swapIngredientWithGemini({
      recipe: currentRecipe,
      ingredientName: parsed.data.ingredient_name,
      preference: parsed.data.preference,
    });

    await supabase
      .from("recipes")
      .update({
        title: updated.title,
        kcal: Math.round(updated.kcal),
        protein_g: updated.protein_g,
        carbs_g: updated.carbs_g,
        fat_g: updated.fat_g,
        ingredients: updated.ingredients,
        steps: updated.steps,
      })
      .eq("id", recipe.id);

    const { data: slot } = await supabase
      .from("meal_slots")
      .select("plan_id")
      .eq("recipe_id", recipe.id)
      .eq("user_id", user.id)
      .limit(1)
      .maybeSingle();

    if (slot?.plan_id) {
      const { data: profileRow } = await supabase
        .from("profiles")
        .select("weekly_budget_brl")
        .eq("id", user.id)
        .maybeSingle();

      await rebuildShoppingListForPlan(
        supabase,
        slot.plan_id,
        user.id,
        Number(profileRow?.weekly_budget_brl ?? 250)
      );
    }

    return NextResponse.json(
      {
        ...currentRecipe,
        title: updated.title,
        kcal: Math.round(updated.kcal),
        protein_g: updated.protein_g,
        carbs_g: updated.carbs_g,
        fat_g: updated.fat_g,
        ingredients: updated.ingredients,
        steps: updated.steps,
      },
      { status: 200 }
    );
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
          message: "Erro ao substituir ingrediente.",
        },
      },
      { status: 502 }
    );
  }
}
