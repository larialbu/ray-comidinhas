import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { rebuildShoppingListForPlan } from "@/lib/supabase/plan-repository";

const StatusUpdateSchema = z.object({
  slot_id: z.string().uuid(),
  status: z.enum(["planned", "done", "skipped_out"]),
});

export async function POST(request: Request) {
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
  const parsed = StatusUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Parâmetros inválidos." } },
      { status: 400 }
    );
  }

  const { data: slot } = await supabase
    .from("meal_slots")
    .select("id, plan_id")
    .eq("id", parsed.data.slot_id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!slot) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Refeição não encontrada." } },
      { status: 400 }
    );
  }

  await supabase
    .from("meal_slots")
    .update({ status: parsed.data.status })
    .eq("id", slot.id);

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

  return NextResponse.json({ ok: true, status: parsed.data.status });
}
