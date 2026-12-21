"use client";

import { useState } from "react";
import { AlertTriangle, Check, Info } from "lucide-react";
import type { BudgetSummary } from "@/lib/domain/shopping-list-aggregator";

interface BudgetSummaryCardProps {
  summary: BudgetSummary;
}

export function BudgetSummaryCard({ summary }: BudgetSummaryCardProps) {
  const [showWhy, setShowWhy] = useState(false);

  return (
    <div className="rounded-3xl border border-[#E5E0D5] bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#5A6B61]">
          Comida desta semana
        </span>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
            summary.within_budget
              ? "bg-[#DDE9E1] text-[#1A3A2A]"
              : "bg-red-50 text-red-800"
          }`}
        >
          {summary.within_budget ? (
            <Check className="h-3.5 w-3.5" />
          ) : (
            <AlertTriangle className="h-3.5 w-3.5" />
          )}
          {summary.within_budget
            ? `Dentro do seu orçamento de R$ ${summary.weekly_budget_brl.toFixed(0)}`
            : `Acima do orçamento de R$ ${summary.weekly_budget_brl.toFixed(0)}`}
        </span>
      </div>

      <p className="mt-2 text-3xl font-extrabold text-[#1A3A2A]">
        R$ {summary.estimated_food_cost.toFixed(2).replace(".", ",")}{" "}
        <span className="text-sm font-medium text-[#5A6B61]">est.</span>
      </p>

      <div className="mt-4 flex items-center justify-between border-t border-[#F6F3EB] pt-3 text-sm">
        <span className="font-medium text-[#5A6B61]">Total no caixa</span>
        <span className="font-bold text-[#1A3A2A]">
          R$ {summary.estimated_checkout_cost.toFixed(2).replace(".", ",")}
        </span>
      </div>

      <button
        type="button"
        onClick={() => setShowWhy((v) => !v)}
        className="mt-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[#FAF8F3] px-3 py-1.5 text-xs font-semibold text-[#5A6B61] hover:text-[#1A3A2A]"
      >
        <Info className="h-3.5 w-3.5" />
        <span>Por que dois custos?</span>
      </button>

      {showWhy && (
        <p className="mt-2 rounded-2xl bg-[#FAF8F3] p-3 text-xs leading-relaxed text-[#5A6B61]">
          <strong>Comida desta semana</strong> soma apenas a fração dos
          ingredientes usada nas receitas. <strong>Total no caixa</strong> estima
          o valor das embalagens fechadas no supermercado (o que sobra fica para as
          próximas semanas).
        </p>
      )}
    </div>
  );
}
