import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function DELETE(request: Request) {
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

  const { searchParams } = new URL(request.url);
  const planId = searchParams.get("plan_id");

  if (planId) {
    await supabase
      .from("weekly_plans")
      .delete()
      .eq("id", planId)
      .eq("user_id", user.id);
  } else {
    await supabase.from("weekly_plans").delete().eq("user_id", user.id);
  }

  return NextResponse.json({ ok: true });
}
