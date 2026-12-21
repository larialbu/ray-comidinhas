"use client";

import { ArrowRight, Check, Clock, Flame, Leaf, Sun, Moon, Coffee, Cookie, UtensilsCrossed } from "lucide-react";
import { getRecipeVisual } from "@/lib/domain/food-visuals";
import type { MealCategory, MealRecipePayload } from "@/lib/types/domain";

const CATEGORY_META: Record<
  MealCategory,
  { label: string; Icon: typeof Sun }
> = {
  cafe: { label: "Café da manhã", Icon: Coffee },
  almoco: { label: "Almoço", Icon: Sun },
  jantar: { label: "Jantar", Icon: Moon },
  lanche: { label: "Lanche", Icon: Cookie },
};

interface MealCardProps {
  meal: MealRecipePayload;
  onToggleDone: (meal: MealRecipePayload) => void;
  onToggleFavorite: (meal: MealRecipePayload) => void;
  onOpenDetail: (meal: MealRecipePayload) => void;
}

export function MealCard({
  meal,
  onToggleDone,
  onOpenDetail,
}: MealCardProps) {
  const isDone = meal.status === "done";
  const isSkipped = meal.status === "skipped_out";
  const { label, Icon } = CATEGORY_META[meal.category];
  const { emoji, gradient } = getRecipeVisual(meal.title, meal.category);

  return (
    <article
      className={`flex gap-3.5 rounded-3xl border border-[#E5E0D5] bg-white p-3.5 shadow-sm transition ${
        isSkipped ? "opacity-60" : ""
      }`}
    >
      {/* Thumbnail estilo Mealbird com check e badge ×N */}
      <div
        className={`relative flex h-36 w-32 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br ${gradient}`}
      >
        <span className="text-5xl select-none" aria-hidden="true">
          {emoji}
        </span>

        <button
          type="button"
          onClick={() => onToggleDone(meal)}
          aria-label={isDone ? "Desmarcar como feito" : "Marcar como feito"}
          className={`absolute top-2 left-2 flex h-7 w-7 items-center justify-center rounded-full border-2 transition ${
            isDone
              ? "border-white bg-[#1A3A2A] text-white"
              : "border-white/90 bg-black/20 text-transparent hover:bg-black/35"
          }`}
        >
          <Check className="h-4 w-4" strokeWidth={2.5} />
        </button>

        {meal.repeat_count > 1 && (
          <span className="absolute bottom-2 left-2 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-[#1A3A2A] shadow-sm">
            ×{meal.repeat_count} esta semana
          </span>
        )}
      </div>

      {/* Conteúdo à direita */}
      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#DDE9E1] px-2.5 py-0.5 font-bold text-[#1A3A2A]">
              <Icon className="h-3 w-3" />
              {label}
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-[#5A6B61]">
              <Clock className="h-3 w-3" />
              {meal.prep_time_min} min
            </span>
          </div>

          {!isSkipped && (
            <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-[#5A6B61]">
              <Flame className="h-3.5 w-3.5 text-[#DDA142]" />
              {meal.kcal} kcal
            </p>
          )}

          <h3 className="mt-1 line-clamp-2 text-base font-extrabold leading-snug text-[#1A3A2A]">
            {meal.title}
          </h3>

          {isSkipped ? (
            <p className="mt-1 flex items-center gap-1 text-xs font-medium text-[#5A6B61]">
              <UtensilsCrossed className="h-3.5 w-3.5" />
              Comer fora / pulada
            </p>
          ) : (
            <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-[#1A3A2A]">
              <Leaf className="h-3.5 w-3.5 text-[#1A3A2A]" />
              {Math.round(meal.protein_g)}g proteína
            </p>
          )}
        </div>

        <div className="mt-2.5">
          {isDone ? (
            <button
              type="button"
              onClick={() => onOpenDetail(meal)}
              className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-full bg-[#E8EFEA] px-4 py-2 text-xs font-bold text-[#1A3A2A] transition hover:bg-[#DDE9E1]"
            >
              <Check className="h-4 w-4" />
              <span>Feito</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenDetail(meal)}
              className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-full bg-[#1A3A2A] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#132A1E]"
            >
              <span>Ver receita</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
