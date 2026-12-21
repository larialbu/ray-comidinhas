import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { GeneratePlanRequestSchema } from "@/lib/ai/schemas";
import {
  GeminiUpstreamError,
  generateWeeklyPlanWithGemini,
} from "@/lib/ai/gemini-planner";
import {
  getMondayIso,
  persistGeneratedPlan,
} from "@/lib/supabase/plan-repository";
import type { Profile } from "@/lib/types/domain";

export const maxDuration = 60;

export async function POST(request: Request) {
  const startedAt = Date.now();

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
    const parsed = GeneratePlanRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "Envie uma mensagem válida para gerar o cardápio.",
          },
        },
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
      kitchen_equipment: profileRow?.kitchen_equipment ?? ["fogao", "airfryer"],
      included_meals: profileRow?.included_meals ?? ["cafe", "almoco", "jantar"],
      streak_days: profileRow?.streak_days ?? 0,
    };

    const generated = await generateWeeklyPlanWithGemini({
      message: parsed.data.message,
      profile,
      batchCooking: parsed.data.batch_cooking,
    });

    const weekStart = parsed.data.week_start ?? getMondayIso();
    const plan = await persistGeneratedPlan(
      supabase,
      user.id,
      profile,
      weekStart,
      generated,
      parsed.data.message
    );

    console.info(
      JSON.stringify({
        event: "chat_generate_plan_ok",
        latency_ms: Date.now() - startedAt,
      })
    );

    return NextResponse.json(plan, { status: 200 });
  } catch (err) {
    if (err instanceof GeminiUpstreamError) {
      console.error(
        JSON.stringify({
          event: "chat_generate_plan_gemini_error",
          message: err.message,
          latency_ms: Date.now() - startedAt,
        })
      );
      return NextResponse.json(
        { error: { code: "GEMINI_UPSTREAM_ERROR", message: err.message } },
        { status: 502 }
      );
    }

    console.error("chat_generate_plan_unexpected_error", err);

    return NextResponse.json(
      {
        error: {
          code: "GEMINI_UPSTREAM_ERROR",
          message: "Erro inesperado ao gerar o cardápio.",
        },
      },
      { status: 502 }
    );
  }
}
