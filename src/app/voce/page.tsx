import { AppShell } from "@/components/layout/AppShell";
import { ProfileForm } from "@/components/profile/ProfileForm";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types/domain";

const DEFAULT_PROFILE: Profile = {
  id: "demo-user",
  display_name: "Ray",
  goal: "manutencao",
  daily_kcal_target: 1900,
  daily_protein_target: 150,
  weekly_budget_brl: 250,
  servings_default: 1,
  restrictions: [],
  loved_ingredients: ["frango", "banana", "aveia"],
  avoided_ingredients: [],
  kitchen_equipment: ["fogao", "airfryer"],
  included_meals: ["cafe", "almoco", "jantar"],
  streak_days: 0,
};

export default async function VocePage() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const isDemoMode = !url || url.includes("seu-projeto.supabase.co");

  let profile = DEFAULT_PROFILE;

  if (!isDemoMode) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      if (data) {
        profile = {
          ...DEFAULT_PROFILE,
          ...data,
          id: user.id,
        };
      } else {
        profile = { ...DEFAULT_PROFILE, id: user.id };
      }
    }
  }

  return (
    <AppShell>
      <ProfileForm initialProfile={profile} isDemoMode={isDemoMode} />
    </AppShell>
  );
}
