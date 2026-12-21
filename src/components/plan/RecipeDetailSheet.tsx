"use client";

import { useState } from "react";
import {
  ArrowLeftRight,
  ChevronDown,
  ChevronUp,
  Clock,
  Heart,
  Loader2,
  Repeat,
  Store,
  X,
} from "lucide-react";
import { scaleIngredientsForBatch } from "@/lib/domain/nutrition-calculator";
import { getRecipeVisual } from "@/lib/domain/food-visuals";
import type { MealRecipePayload } from "@/lib/types/domain";

interface RecipeDetailSheetProps {
  meal: MealRecipePayload;
  onClose: () => void;
  onToggleFavorite: (meal: MealRecipePayload) => void;
  onSkipOut: (meal: MealRecipePayload) => Promise<void>;
  onSwapMeal: (meal: MealRecipePayload) => Promise<void>;
  onSwapIngredient: (meal: MealRecipePayload, ingredientName: string) => Promise<void>;
}

export function RecipeDetailSheet({
  meal,
  onClose,
  onToggleFavorite,
  onSkipOut,
  onSwapMeal,
  onSwapIngredient,
}: RecipeDetailSheetProps) {
  const [batchTab, setBatchTab] = useState<"day" | "all">("day");
  const [showCalc, setShowCalc] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const factor = batchTab === "all" ? Math.max(1, meal.repeat_count) : 1;
  const displayedIngredients = scaleIngredientsForBatch(meal.ingredients, factor);
  const { emoji, gradient } = getRecipeVisual(meal.title, meal.category);

  async function runAction(key: string, fn: () => Promise<void>) {
    setBusyAction(key);
    try {
      await fn();
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={meal.title}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
    >
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-[#F6F3EB] p-6 text-[#1A3A2A] shadow-xl sm:rounded-3xl">
        <div
          className={`relative mb-4 flex h-40 w-full items-center justify-center rounded-2xl bg-gradient-to-br ${gradient}`}
        >
          <span className="text-7xl select-none" aria-hidden="true">
            {emoji}
          </span>
          <div className="absolute top-3 right-3 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onToggleFavorite(meal)}
              aria-label="Favoritar receita"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#1A3A2A] shadow-sm"
            >
              <Heart
                className={`h-5 w-5 ${
                  meal.is_favorite ? "fill-[#DDA142] text-[#DDA142]" : ""
                }`}
              />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar receita"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#1A3A2A] shadow-sm"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-[#5A6B61]">
            {meal.category} {meal.repeat_count > 1 ? `· ×${meal.repeat_count} esta semana` : ""}
          </span>
        </div>

        <h2 className="mt-2 text-2xl font-extrabold leading-tight">{meal.title}</h2>

        <div className="mt-2 flex items-center gap-2 text-xs font-semibold text-[#5A6B61]">
          <Clock className="h-4 w-4" />
          <span>{meal.prep_time_min} min</span>
        </div>

        {meal.repeat_count > 1 && (
          <div className="mt-3 flex items-start gap-2 rounded-2xl bg-[#DDE9E1] px-4 py-3 text-xs font-semibold text-[#1A3A2A]">
            <Repeat className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Aparece {meal.repeat_count} vezes no plano desta semana. Cozinhe uma vez
              para os {meal.repeat_count} dias.
            </span>
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          <span className="rounded-full bg-[#DDE9E1] px-3 py-1.5 text-xs font-bold">
            {Math.round(meal.protein_g * factor)}g proteína
          </span>
          <span className="rounded-full bg-[#F7E8CC] px-3 py-1.5 text-xs font-bold">
            {Math.round(meal.kcal * factor)} kcal
          </span>
          <span className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#5A6B61]">
            {Math.round(meal.carbs_g * factor)}g carbos
          </span>
          <span className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#5A6B61]">
            {Math.round(meal.fat_g * factor)}g gordura
          </span>
        </div>

        {meal.repeat_count > 1 && (
          <div className="mt-4 grid grid-cols-2 rounded-2xl bg-white p-1">
            <button
              type="button"
              onClick={() => setBatchTab("day")}
              className={`min-h-[44px] rounded-xl text-xs font-bold transition ${
                batchTab === "day"
                  ? "bg-[#1A3A2A] text-white"
                  : "text-[#5A6B61]"
              }`}
            >
              Este dia
            </button>
            <button
              type="button"
              onClick={() => setBatchTab("all")}
              className={`min-h-[44px] rounded-xl text-xs font-bold transition ${
                batchTab === "all"
                  ? "bg-[#1A3A2A] text-white"
                  : "text-[#5A6B61]"
              }`}
            >
              Todos os {meal.repeat_count} dias
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowCalc((v) => !v)}
          className="mt-3 flex min-h-[40px] items-center gap-1.5 text-xs font-bold text-[#1A3A2A]"
        >
          {showCalc ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
          <span>Como calculamos isso</span>
        </button>

        {showCalc && (
          <div className="mt-2 rounded-2xl border border-[#E5E0D5] bg-white p-3 text-xs">
            <p className="mb-2 font-bold text-[#5A6B61]">
              Ficha nutricional linha a linha:
            </p>
            <ul className="space-y-1.5">
              {displayedIngredients.map((ing) => (
                <li key={ing.name} className="flex justify-between gap-2">
                  <span>{ing.name}</span>
                  <span className="tabular-nums text-[#5A6B61]">
                    {ing.grams}g · {ing.kcal} kcal · {ing.protein_g}g prot
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => runAction("swap", () => onSwapMeal(meal))}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-[#E5E0D5] bg-white px-3 py-2 text-xs font-bold text-[#1A3A2A] hover:bg-[#DDE9E1] disabled:opacity-50"
          >
            {busyAction === "swap" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowLeftRight className="h-4 w-4" />
            )}
            <span>Trocar este prato</span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => runAction("skip", () => onSkipOut(meal))}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-[#E5E0D5] bg-white px-3 py-2 text-xs font-bold text-[#1A3A2A] hover:bg-[#F7E8CC] disabled:opacity-50"
          >
            <Store className="h-4 w-4" />
            <span>
              {meal.status === "skipped_out"
                ? "Voltar ao plano"
                : "Pular ou comer fora"}
            </span>
          </button>
        </div>

        <section className="mt-5 rounded-3xl border border-[#E5E0D5] bg-white p-4">
          <h3 className="text-sm font-bold">Ingredientes</h3>
          <ul className="mt-3 divide-y divide-[#F6F3EB]">
            {displayedIngredients.map((ing) => (
              <li
                key={ing.name}
                className="flex items-center justify-between gap-2 py-2.5 text-sm"
              >
                <div>
                  <p className="font-semibold text-[#1A3A2A]">{ing.name}</p>
                  <p className="text-xs text-[#5A6B61]">
                    {ing.grams} g ({ing.household_measure})
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() =>
                    runAction(`ing-${ing.name}`, () =>
                      onSwapIngredient(meal, ing.name)
                    )
                  }
                  className="min-h-[36px] rounded-full bg-[#DDE9E1] px-3 py-1 text-[11px] font-bold text-[#1A3A2A] hover:brightness-95 disabled:opacity-50"
                >
                  {busyAction === `ing-${ing.name}` ? "Trocando..." : "Substituir"}
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-4 rounded-3xl border border-[#E5E0D5] bg-white p-4">
          <h3 className="text-sm font-bold">Modo de preparo</h3>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-[#1A3A2A]">
            {meal.steps.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
