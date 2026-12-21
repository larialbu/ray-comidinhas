import { AppShell } from "@/components/layout/AppShell";
import { ShoppingListView } from "@/components/shopping/ShoppingListView";
import { createClient } from "@/lib/supabase/server";
import type { ShoppingItem } from "@/lib/types/domain";

export default async function ComprasPage() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const isDemoMode = !url || url.includes("seu-projeto.supabase.co");

  let items: ShoppingItem[] = [];
  let planId: string | null = null;
  let weeklyBudgetBrl = 250;

  if (!isDemoMode) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const [{ data: profileRow }, { data: planRow }] = await Promise.all([
        supabase
          .from("profiles")
          .select("weekly_budget_brl")
          .eq("id", user.id)
          .maybeSingle(),
        supabase
          .from("weekly_plans")
          .select("id")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);

      if (profileRow?.weekly_budget_brl) {
        weeklyBudgetBrl = Number(profileRow.weekly_budget_brl);
      }

      if (planRow) {
        planId = planRow.id;
        const { data: itemRows } = await supabase
          .from("shopping_items")
          .select("*")
          .eq("plan_id", planRow.id);

        if (itemRows) {
          items = itemRows.map((row) => ({
            id: row.id,
            plan_id: row.plan_id,
            name: row.name,
            aisle: row.aisle,
            total_grams: Number(row.total_grams),
            household_measure: row.household_measure,
            estimated_food_cost: Number(row.estimated_food_cost),
            estimated_pack_cost: Number(row.estimated_pack_cost),
            is_checked: Boolean(row.is_checked),
            is_manual: Boolean(row.is_manual),
          }));
        }
      }
    }
  }

  return (
    <AppShell>
      <ShoppingListView
        initialItems={items}
        planId={planId}
        weeklyBudgetBrl={weeklyBudgetBrl}
        isDemoMode={isDemoMode}
      />
    </AppShell>
  );
}
