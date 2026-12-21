import { AppShell } from "@/components/layout/AppShell";
import { PlanView } from "@/components/plan/PlanView";
import { sumDailyMacros } from "@/lib/domain/nutrition-calculator";
import { createClient } from "@/lib/supabase/server";
import type { MealRecipePayload, Profile, WeeklyPlanPayload } from "@/lib/types/domain";

const DEFAULT_PROFILE: Profile = {
  id: "demo-user",
  display_name: "Ray",
  goal: "manutencao",
  daily_kcal_target: 1900,
  daily_protein_target: 150,
  weekly_budget_brl: 250,
  servings_default: 1,
  restrictions: [],
  loved_ingredients: [],
  avoided_ingredients: [],
  kitchen_equipment: ["fogao", "airfryer"],
  included_meals: ["cafe", "almoco", "jantar"],
  streak_days: 3,
};

export default async function PlanoPage() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const isDemoMode = !url || url.includes("seu-projeto.supabase.co");

  let profile = DEFAULT_PROFILE;
  let initialPlan: WeeklyPlanPayload | null = null;

  if (!isDemoMode) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const [{ data: profileRow }, { data: planRow }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
        supabase
          .from("weekly_plans")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);

      if (profileRow) {
        profile = { ...DEFAULT_PROFILE, ...profileRow, id: user.id };
      }

      if (planRow) {
        const { data: slots } = await supabase
          .from("meal_slots")
          .select("id, recipe_id, day_index, slot_date, category, status, recipes(*)")
          .eq("plan_id", planRow.id)
          .order("day_index", { ascending: true });

        if (slots && slots.length > 0) {
          const repeatCounts = new Map<string, number>();
          for (const s of slots) {
            repeatCounts.set(s.recipe_id, (repeatCounts.get(s.recipe_id) ?? 0) + 1);
          }

          const days = Array.from({ length: 7 }, (_, dayIndex) => {
            const daySlots = slots.filter((s) => s.day_index === dayIndex);
            const meals: MealRecipePayload[] = daySlots.map((s) => {
              const r = Array.isArray(s.recipes) ? s.recipes[0] : s.recipes;
              return {
                slot_id: s.id,
                recipe_id: s.recipe_id,
                category: s.category,
                title: r?.title ?? "",
                prep_time_min: r?.prep_time_min ?? 15,
                repeat_count: repeatCounts.get(s.recipe_id) ?? 1,
                status: s.status,
                is_favorite: Boolean(r?.is_favorite),
                kcal: r?.kcal ?? 0,
                protein_g: Number(r?.protein_g ?? 0),
                carbs_g: Number(r?.carbs_g ?? 0),
                fat_g: Number(r?.fat_g ?? 0),
                ingredients: r?.ingredients ?? [],
                steps: r?.steps ?? [],
              };
            });

            const summary = sumDailyMacros(
              meals,
              profile.daily_kcal_target,
              profile.daily_protein_target
            );

            return {
              day_index: dayIndex,
              date: daySlots[0]?.slot_date ?? planRow.week_start,
              total_kcal: summary.total_kcal,
              total_protein_g: summary.total_protein_g,
              meals,
            };
          });

          initialPlan = {
            id: planRow.id,
            week_start: planRow.week_start,
            estimated_food_cost: Number(planRow.estimated_food_cost ?? 0),
            estimated_checkout_cost: Number(planRow.estimated_checkout_cost ?? 0),
            days,
          };
        }
      }
    }
  }

  return (
    <AppShell>
      <PlanView
        initialPlan={initialPlan}
        profile={profile}
        isDemoMode={isDemoMode}
      />
    </AppShell>
  );
}
