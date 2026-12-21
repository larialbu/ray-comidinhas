"use client";

import { useState } from "react";
import { Check, Plus, Share2 } from "lucide-react";
import {
  calculateCosts,
  groupByAisle,
} from "@/lib/domain/shopping-list-aggregator";
import { getIngredientEmoji } from "@/lib/domain/food-visuals";
import { createClient } from "@/lib/supabase/client";
import type { ShoppingItem } from "@/lib/types/domain";
import { BudgetSummaryCard } from "./BudgetSummaryCard";

interface ShoppingListViewProps {
  initialItems: ShoppingItem[];
  planId: string | null;
  weeklyBudgetBrl: number;
  isDemoMode: boolean;
}

export function ShoppingListView({
  initialItems,
  planId,
  weeklyBudgetBrl,
  isDemoMode,
}: ShoppingListViewProps) {
  const [items, setItems] = useState<ShoppingItem[]>(initialItems);
  const [unitMode, setUnitMode] = useState<"grams" | "measure">("grams");
  const [manualName, setManualName] = useState("");
  const [manualAisle, setManualAisle] = useState("Mercearia");
  const [copied, setCopied] = useState(false);

  const summary = calculateCosts(items, weeklyBudgetBrl);
  const grouped = groupByAisle(items);
  const aisles = Object.keys(grouped).sort((a, b) => a.localeCompare(b, "pt-BR"));

  async function toggleChecked(item: ShoppingItem, idxInList: number) {
    const nextChecked = !item.is_checked;
    setItems((prev) =>
      prev.map((it) =>
        (item.id && it.id === item.id) ||
        (!item.id && it.name === item.name && it.aisle === item.aisle)
          ? { ...it, is_checked: nextChecked }
          : it
      )
    );

    if (!isDemoMode && item.id) {
      const supabase = createClient();
      await supabase
        .from("shopping_items")
        .update({ is_checked: nextChecked })
        .eq("id", item.id);
    }
    void idxInList;
  }

  async function handleAddManual(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = manualName.trim();
    if (!trimmed) return;

    const newItem: ShoppingItem = {
      name: trimmed,
      aisle: manualAisle,
      total_grams: 1,
      household_measure: "1 unidade",
      estimated_food_cost: 0,
      estimated_pack_cost: 0,
      is_checked: false,
      is_manual: true,
    };

    setManualName("");

    if (!isDemoMode && planId) {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data } = await supabase
          .from("shopping_items")
          .insert({
            plan_id: planId,
            user_id: user.id,
            ...newItem,
          })
          .select("*")
          .single();

        if (data) {
          setItems((prev) => [...prev, data as ShoppingItem]);
          return;
        }
      }
    }

    setItems((prev) => [...prev, newItem]);
  }

  async function handleShare() {
    const lines = aisles.flatMap((aisle) => [
      `\n[${aisle}]`,
      ...grouped[aisle].map(
        (it) =>
          `${it.is_checked ? "[x]" : "[ ]"} ${it.name} — ${
            unitMode === "grams" ? `${it.total_grams} g` : it.household_measure
          }`
      ),
    ]);
    const text = `Lista de compras — Comidinhas da Ray\n${lines.join("\n")}`;

    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  }

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-[#1A3A2A]">
          Lista de compras
        </h1>

        <div className="flex items-center gap-2">
          <div className="flex rounded-full bg-[#FAF8F3] p-1 border border-[#E5E0D5]">
            <button
              type="button"
              onClick={() => setUnitMode("grams")}
              className={`min-h-[36px] rounded-full px-3 text-xs font-bold transition ${
                unitMode === "grams"
                  ? "bg-[#DDA142] text-[#1A3A2A]"
                  : "text-[#5A6B61]"
              }`}
            >
              g
            </button>
            <button
              type="button"
              onClick={() => setUnitMode("measure")}
              className={`min-h-[36px] rounded-full px-3 text-xs font-bold transition ${
                unitMode === "measure"
                  ? "bg-[#DDA142] text-[#1A3A2A]"
                  : "text-[#5A6B61]"
              }`}
            >
              medidas
            </button>
          </div>

          <button
            type="button"
            onClick={handleShare}
            aria-label="Copiar lista de compras"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E5E0D5] bg-white text-[#1A3A2A] hover:bg-[#DDE9E1]"
          >
            <Share2 className="h-4 w-4" />
          </button>
        </div>
      </header>

      {copied && (
        <div
          role="status"
          className="rounded-2xl bg-[#DDE9E1] px-4 py-2.5 text-xs font-bold text-[#1A3A2A]"
        >
          Lista copiada para a área de transferência!
        </div>
      )}

      <BudgetSummaryCard summary={summary} />

      <form
        onSubmit={handleAddManual}
        className="flex flex-wrap gap-2 rounded-3xl border border-[#E5E0D5] bg-white p-3 shadow-sm"
      >
        <input
          type="text"
          value={manualName}
          onChange={(e) => setManualName(e.target.value)}
          placeholder="Adicionar item avulso (ex.: Papel toalha)"
          aria-label="Adicionar item avulso"
          className="min-h-[44px] flex-1 rounded-2xl bg-[#FAF8F3] px-4 text-sm outline-none"
        />
        <select
          value={manualAisle}
          onChange={(e) => setManualAisle(e.target.value)}
          aria-label="Seção do mercado"
          className="min-h-[44px] rounded-2xl bg-[#FAF8F3] px-3 text-xs font-semibold"
        >
          <option value="Hortifrúti">Hortifrúti</option>
          <option value="Carnes">Carnes</option>
          <option value="Laticínios">Laticínios</option>
          <option value="Mercearia">Mercearia</option>
          <option value="Padaria">Padaria</option>
          <option value="Temperos">Temperos</option>
        </select>
        <button
          type="submit"
          aria-label="Adicionar"
          className="flex min-h-[44px] items-center justify-center gap-1 rounded-2xl bg-[#1A3A2A] px-4 text-xs font-bold text-white"
        >
          <Plus className="h-4 w-4" />
          <span>Adicionar</span>
        </button>
      </form>

      {aisles.length === 0 ? (
        <div className="rounded-3xl border border-[#E5E0D5] bg-white p-8 text-center text-sm text-[#5A6B61]">
          Nenhum item na lista ainda. Gere seu cardápio no Chat para preencher a
          lista automaticamente.
        </div>
      ) : (
        <div className="space-y-4">
          {aisles.map((aisle) => (
            <section key={aisle} className="space-y-2">
              <h2 className="px-1 text-base font-bold text-[#1A3A2A]">{aisle}</h2>
              <ul className="divide-y divide-[#F6F3EB] rounded-3xl border border-[#E5E0D5] bg-white px-4 shadow-sm">
                {grouped[aisle].map((item, idx) => (
                  <li key={`${item.id ?? item.name}-${idx}`}>
                    <button
                      type="button"
                      onClick={() => toggleChecked(item, idx)}
                      className="flex min-h-[56px] w-full items-center gap-3 py-3 text-left"
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition ${
                          item.is_checked
                            ? "border-[#1A3A2A] bg-[#1A3A2A] text-white"
                            : "border-[#D0C9BA] bg-white"
                        }`}
                      >
                        {item.is_checked && <Check className="h-4 w-4" />}
                      </span>
                      <span className="text-xl select-none" aria-hidden="true">
                        {getIngredientEmoji(item.name)}
                      </span>
                      <div className="flex-1">
                        <p
                          className={`text-sm font-bold ${
                            item.is_checked
                              ? "text-[#5A6B61] line-through"
                              : "text-[#1A3A2A]"
                          }`}
                        >
                          {item.name}
                        </p>
                        <p className="text-xs text-[#5A6B61]">
                          {unitMode === "grams"
                            ? `${item.total_grams} g`
                            : item.household_measure || `${item.total_grams} g`}
                        </p>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
