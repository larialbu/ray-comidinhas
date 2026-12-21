"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Check,
  ChevronDown,
  Flame,
  Leaf,
  MessageCircle,
  Sun,
  Trash2,
  Zap,
} from "lucide-react";
import { sumDailyMacros } from "@/lib/domain/nutrition-calculator";
import { createClient } from "@/lib/supabase/client";
import type {
  MealRecipePayload,
  PlanDay,
  Profile,
  WeeklyPlanPayload,
} from "@/lib/types/domain";
import { MealCard } from "./MealCard";
import { RecipeDetailSheet } from "./RecipeDetailSheet";

const SHORT_DAYS = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];

function formatDateRange(startIso: string): string {
  const start = new Date(`${startIso}T12:00:00Z`);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 6);
  const fmt = new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "short",
  });
  return `${fmt.format(start)} a ${fmt.format(end)}`;
}

interface PlanViewProps {
  initialPlan: WeeklyPlanPayload | null;
  profile: Profile;
  isDemoMode: boolean;
}

export function PlanView({ initialPlan, profile, isDemoMode }: PlanViewProps) {
  const [plan, setPlan] = useState<WeeklyPlanPayload | null>(initialPlan);
  const [selectedDayIndex, setSelectedDayIndex] = useState<number | "all">(0);
  const [activeMeal, setActiveMeal] = useState<MealRecipePayload | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [deletingPlan, setDeletingPlan] = useState(false);

  async function handleDeleteWeek() {
    if (!plan || deletingPlan) return;
    setDeletingPlan(true);
    try {
      if (!isDemoMode) {
        const res = await fetch(`/api/plans/current?plan_id=${plan.id}`, {
          method: "DELETE",
        });
        if (!res.ok) {
          setFeedback("Não foi possível apagar a semana agora.");
          return;
        }
      }
      setPlan(null);
      setActiveMeal(null);
    } finally {
      setDeletingPlan(false);
    }
  }

  if (!plan) {
    return (
      <div className="space-y-4 rounded-3xl border border-[#E5E0D5] bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#DDE9E1] text-2xl">
          🥗
        </div>
        <h1 className="text-2xl font-bold text-[#1A3A2A]">
          Olá, {profile.display_name}!
        </h1>
        <p className="text-sm text-[#5A6B61]">
          Você ainda não gerou seu cardápio desta semana. Converse no Chat para
          montar suas comidinhas com o Gemini Pro.
        </p>
        <Link
          href="/chat"
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#1A3A2A] px-6 py-3 text-sm font-bold text-white hover:bg-[#132A1E]"
        >
          <MessageCircle className="h-4 w-4" />
          <span>Ir para o Chat</span>
        </Link>
      </div>
    );
  }

  const currentDay: PlanDay =
    selectedDayIndex === "all"
      ? plan.days[0]
      : plan.days[selectedDayIndex] ?? plan.days[0];

  const daySummary = sumDailyMacros(
    currentDay.meals,
    profile.daily_kcal_target,
    profile.daily_protein_target
  );

  const doneSummary = sumDailyMacros(
    currentDay.meals.filter((m) => m.status === "done"),
    profile.daily_kcal_target,
    profile.daily_protein_target
  );

  const nextPlannedMeal = currentDay.meals.find((m) => m.status === "planned");

  function updateMealInState(updated: MealRecipePayload) {
    setPlan((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        days: prev.days.map((day) => ({
          ...day,
          meals: day.meals.map((m) =>
            m.slot_id === updated.slot_id ? updated : m
          ),
        })),
      };
    });
    setActiveMeal((prev) => (prev?.slot_id === updated.slot_id ? updated : prev));
  }

  async function handleToggleDone(meal: MealRecipePayload) {
    const nextStatus = meal.status === "done" ? "planned" : "done";
    updateMealInState({ ...meal, status: nextStatus });

    if (!isDemoMode) {
      await fetch("/api/meals/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slot_id: meal.slot_id, status: nextStatus }),
      });
    }
  }

  async function handleToggleFavorite(meal: MealRecipePayload) {
    const nextFav = !meal.is_favorite;
    setPlan((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        days: prev.days.map((day) => ({
          ...day,
          meals: day.meals.map((m) =>
            m.recipe_id === meal.recipe_id ? { ...m, is_favorite: nextFav } : m
          ),
        })),
      };
    });
    setActiveMeal((prev) =>
      prev?.recipe_id === meal.recipe_id ? { ...prev, is_favorite: nextFav } : prev
    );

    if (!isDemoMode) {
      const supabase = createClient();
      await supabase
        .from("recipes")
        .update({ is_favorite: nextFav })
        .eq("id", meal.recipe_id);
    }
  }

  async function handleSkipOut(meal: MealRecipePayload) {
    const nextStatus = meal.status === "skipped_out" ? "planned" : "skipped_out";
    updateMealInState({ ...meal, status: nextStatus });

    if (!isDemoMode) {
      await fetch("/api/meals/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slot_id: meal.slot_id, status: nextStatus }),
      });
    }
    setFeedback(
      nextStatus === "skipped_out"
        ? "Refeição marcada como comer fora e removida da lista de compras."
        : "Refeição restaurada ao plano."
    );
  }

  async function handleSwapMeal(meal: MealRecipePayload) {
    if (isDemoMode) {
      setFeedback("Conecte o Supabase e GEMINI_API_KEY para trocar pratos com a IA.");
      return;
    }

    const res = await fetch("/api/meals/swap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slot_id: meal.slot_id }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback(data?.error?.message ?? "Erro ao trocar prato.");
      return;
    }
    updateMealInState(data as MealRecipePayload);
    setFeedback("Prato substituído e lista de compras atualizada!");
  }

  async function handleSwapIngredient(meal: MealRecipePayload, ingredientName: string) {
    if (isDemoMode) {
      setFeedback(
        "Conecte o Supabase e GEMINI_API_KEY para substituir ingredientes com a IA."
      );
      return;
    }

    const res = await fetch("/api/meals/swap-ingredient", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        recipe_id: meal.recipe_id,
        ingredient_name: ingredientName,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback(data?.error?.message ?? "Erro ao substituir ingrediente.");
      return;
    }
    updateMealInState({ ...(data as MealRecipePayload), slot_id: meal.slot_id });
    setFeedback(`Ingrediente "${ingredientName}" substituído!`);
  }

  const daysToRender = selectedDayIndex === "all" ? plan.days : [currentDay];
  const donePct =
    daySummary.active_meals_count > 0
      ? Math.round((daySummary.done_meals_count / daySummary.active_meals_count) * 100)
      : 0;

  return (
    <div className="space-y-5">
      {/* Cabeçalho estilo Mealbird */}
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#DDE9E1] text-lg"
              aria-hidden="true"
            >
              🥗
            </span>
            <span className="text-lg font-extrabold tracking-tight text-[#1A3A2A]">
              Comidinhas da Ray
            </span>
          </div>

          <p className="mt-3 text-sm font-bold text-[#1A3A2A]">
            Bom dia, {profile.display_name} 👋
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold leading-tight text-[#1A3A2A] sm:text-3xl">
            {nextPlannedMeal
              ? `Próximo: ${nextPlannedMeal.category}.`
              : "Dia concluído!"}
          </h1>
          <p className="mt-1 text-xs font-medium text-[#5A6B61]">
            {daySummary.active_meals_count} refeições ·{" "}
            <strong className="text-[#1A3A2A]">{daySummary.total_kcal} kcal</strong> ·{" "}
            <strong className="text-[#1A3A2A]">{daySummary.total_protein_g}g proteína</strong>
          </p>
        </div>

        {/* Métricas empilhadas à direita */}
        <div className="shrink-0 space-y-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F7E8CC]">
              <Flame className="h-3.5 w-3.5 text-[#DDA142]" />
            </span>
            <div className="leading-tight">
              <p className="font-extrabold text-[#1A3A2A]">{profile.streak_days}</p>
              <p className="text-[10px] text-[#5A6B61]">dias seguidos</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white border border-[#E5E0D5]">
              <Zap className="h-3.5 w-3.5 text-[#1A3A2A]" />
            </span>
            <div className="leading-tight">
              <p className="font-extrabold text-[#1A3A2A]">
                {doneSummary.total_kcal}{" "}
                <span className="font-normal text-[#5A6B61]">
                  / {profile.daily_kcal_target}
                </span>
              </p>
              <p className="text-[10px] text-[#5A6B61]">kcal</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#DDE9E1]">
              <Leaf className="h-3.5 w-3.5 text-[#1A3A2A]" />
            </span>
            <div className="leading-tight">
              <p className="font-extrabold text-[#1A3A2A]">
                {doneSummary.total_protein_g}{" "}
                <span className="font-normal text-[#5A6B61]">
                  / {profile.daily_protein_target}g
                </span>
              </p>
              <p className="text-[10px] text-[#5A6B61]">proteína</p>
            </div>
          </div>
        </div>
      </header>

      {/* Seção Esta semana */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-[#5A6B61]">
            <strong className="text-[#1A3A2A]">Esta semana</strong>{" "}
            {formatDateRange(plan.week_start)}
          </p>

          <button
            type="button"
            onClick={() =>
              setSelectedDayIndex((prev) => (prev === "all" ? 0 : "all"))
            }
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition ${
              selectedDayIndex === "all"
                ? "border-[#1A3A2A] bg-[#1A3A2A] text-white"
                : "border-[#E5E0D5] bg-white text-[#1A3A2A]"
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>A semana toda</span>
            <ChevronDown className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            disabled={deletingPlan}
            onClick={handleDeleteWeek}
            aria-label="Apagar semana"
            title="Apagar semana"
            className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#E5E0D5] bg-white px-3 py-1 text-xs font-bold text-[#5A6B61] transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              {deletingPlan ? "Apagando..." : "Apagar"}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {plan.days.map((day) => {
            const isSelected = selectedDayIndex === day.day_index;
            const dateNum = day.date.slice(8, 10);
            return (
              <button
                key={day.day_index}
                type="button"
                onClick={() => setSelectedDayIndex(day.day_index)}
                className={`flex min-h-[58px] flex-col items-center justify-center rounded-2xl py-1.5 text-xs font-bold transition ${
                  isSelected
                    ? "bg-[#1A3A2A] text-white shadow-sm"
                    : "border border-[#E5E0D5] bg-white text-[#1A3A2A]"
                }`}
              >
                <span className="text-[10px] opacity-75">
                  {SHORT_DAYS[day.day_index]}
                </span>
                <span className="text-sm">{dateNum}</span>
                <Check className="mt-0.5 h-3 w-3 opacity-80" />
              </button>
            );
          })}
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className="rounded-2xl bg-[#DDE9E1] px-4 py-3 text-xs font-semibold text-[#1A3A2A]"
        >
          {feedback}
        </div>
      )}

      {daysToRender.map((day) => {
        const summary = sumDailyMacros(
          day.meals,
          profile.daily_kcal_target,
          profile.daily_protein_target
        );
        return (
          <section key={day.day_index} className="space-y-3">
            <div className="flex items-center justify-between gap-3 px-0.5">
              <h2 className="flex items-center gap-1.5 text-base font-extrabold text-[#1A3A2A]">
                <Sun className="h-4 w-4 text-[#1A3A2A]" />
                <span>
                  {selectedDayIndex === "all"
                    ? `${SHORT_DAYS[day.day_index].toUpperCase()} · ${day.date}`
                    : "Refeições de hoje"}
                </span>
              </h2>

              <div className="flex flex-col items-end gap-1">
                <span className="text-xs font-semibold text-[#5A6B61]">
                  {summary.done_meals_count} de {summary.active_meals_count} feitas
                </span>
                <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#E5E0D5]">
                  <div
                    className="h-full rounded-full bg-[#1A3A2A] transition-all"
                    style={{
                      width: `${
                        selectedDayIndex === "all"
                          ? summary.active_meals_count > 0
                            ? Math.round(
                                (summary.done_meals_count /
                                  summary.active_meals_count) *
                                  100
                              )
                            : 0
                          : donePct
                      }%`,
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {day.meals.map((meal) => (
                <MealCard
                  key={meal.slot_id}
                  meal={meal}
                  onToggleDone={handleToggleDone}
                  onToggleFavorite={handleToggleFavorite}
                  onOpenDetail={setActiveMeal}
                />
              ))}
            </div>
          </section>
        );
      })}

      {activeMeal && (
        <RecipeDetailSheet
          meal={activeMeal}
          onClose={() => setActiveMeal(null)}
          onToggleFavorite={handleToggleFavorite}
          onSkipOut={handleSkipOut}
          onSwapMeal={handleSwapMeal}
          onSwapIngredient={handleSwapIngredient}
        />
      )}
    </div>
  );
}
