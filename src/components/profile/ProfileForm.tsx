"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { GoalType, MealCategory, Profile } from "@/lib/types/domain";
import { Flame, LogOut, Save } from "lucide-react";

const EQUIPMENT_OPTIONS = [
  { id: "fogao", label: "Fogão" },
  { id: "airfryer", label: "Airfryer" },
  { id: "forno", label: "Forno" },
  { id: "microondas", label: "Micro-ondas" },
  { id: "liquidificador", label: "Liquidificador" },
  { id: "panela_pressao", label: "Panela de pressão" },
];

const MEAL_OPTIONS: { id: MealCategory; label: string }[] = [
  { id: "cafe", label: "Café da manhã" },
  { id: "almoco", label: "Almoço" },
  { id: "lanche", label: "Lanche" },
  { id: "jantar", label: "Jantar" },
];

interface ProfileFormProps {
  initialProfile: Profile;
  isDemoMode: boolean;
}

function splitTags(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function ProfileForm({ initialProfile, isDemoMode }: ProfileFormProps) {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile>(initialProfile);
  const [restrictionsText, setRestrictionsText] = useState(
    initialProfile.restrictions.join(", ")
  );
  const [lovedText, setLovedText] = useState(initialProfile.loved_ingredients.join(", "));
  const [avoidedText, setAvoidedText] = useState(
    initialProfile.avoided_ingredients.join(", ")
  );
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  function toggleEquipment(item: string) {
    setProfile((prev) => ({
      ...prev,
      kitchen_equipment: prev.kitchen_equipment.includes(item)
        ? prev.kitchen_equipment.filter((eq) => eq !== item)
        : [...prev.kitchen_equipment, item],
    }));
  }

  function toggleMeal(meal: MealCategory) {
    setProfile((prev) => ({
      ...prev,
      included_meals: prev.included_meals.includes(meal)
        ? prev.included_meals.filter((m) => m !== meal)
        : [...prev.included_meals, meal],
    }));
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setStatusMessage(null);

    const payload: Profile = {
      ...profile,
      restrictions: splitTags(restrictionsText),
      loved_ingredients: splitTags(lovedText),
      avoided_ingredients: splitTags(avoidedText),
    };

    try {
      if (isDemoMode) {
        setStatusMessage(
          "Modo local sem URL do Supabase: configure NEXT_PUBLIC_SUPABASE_URL para salvar no banco."
        );
        return;
      }

      const supabase = createClient();
      const { error } = await supabase.from("profiles").upsert({
        id: payload.id,
        display_name: payload.display_name,
        goal: payload.goal,
        daily_kcal_target: payload.daily_kcal_target,
        daily_protein_target: payload.daily_protein_target,
        weekly_budget_brl: payload.weekly_budget_brl,
        servings_default: payload.servings_default,
        restrictions: payload.restrictions,
        loved_ingredients: payload.loved_ingredients,
        avoided_ingredients: payload.avoided_ingredients,
        kitchen_equipment: payload.kitchen_equipment,
        included_meals: payload.included_meals,
        updated_at: new Date().toISOString(),
      });

      if (error) throw error;
      setProfile(payload);
      setStatusMessage("Preferências salvas com sucesso!");
      router.refresh();
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : "Erro ao salvar preferências."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    if (!isDemoMode) {
      const supabase = createClient();
      await supabase.auth.signOut();
    }
    router.push("/login");
    router.refresh();
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#E5E0D5] bg-white p-6 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-[#1A3A2A]">
            Olá, {profile.display_name}
          </h1>
          <p className="text-sm text-[#5A6B61]">
            Suas metas e gostos guiam o chat e a lista de compras.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 rounded-full bg-[#F7E8CC] px-3.5 py-2 text-sm font-bold text-[#1A3A2A]">
            <Flame className="h-4 w-4 text-[#DDA142]" />
            <span>{profile.streak_days} dias seguidos</span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#E5E0D5] px-4 py-2 text-sm font-semibold text-[#5A6B61] hover:bg-[#FAF8F3] hover:text-[#1A3A2A]"
          >
            <LogOut className="h-4 w-4" />
            <span>Sair</span>
          </button>
        </div>
      </div>

      <div className="grid gap-4 rounded-3xl border border-[#E5E0D5] bg-white p-6 shadow-sm sm:grid-cols-2">
        <div>
          <label htmlFor="display_name" className="mb-1.5 block text-sm font-semibold">
            Nome
          </label>
          <input
            id="display_name"
            type="text"
            value={profile.display_name}
            onChange={(e) => setProfile({ ...profile, display_name: e.target.value })}
            className="w-full min-h-[44px] rounded-2xl border border-[#E5E0D5] bg-[#FAF8F3] px-4 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="goal" className="mb-1.5 block text-sm font-semibold">
            Objetivo
          </label>
          <select
            id="goal"
            value={profile.goal}
            onChange={(e) =>
              setProfile({ ...profile, goal: e.target.value as GoalType })
            }
            className="w-full min-h-[44px] rounded-2xl border border-[#E5E0D5] bg-[#FAF8F3] px-4 py-2 text-sm"
          >
            <option value="emagrecimento">Emagrecimento / Definição</option>
            <option value="manutencao">Manutenção saudável</option>
            <option value="hipertrofia">Ganho de massa</option>
          </select>
        </div>

        <div>
          <label htmlFor="kcal" className="mb-1.5 block text-sm font-semibold">
            Meta diária de calorias (kcal)
          </label>
          <input
            id="kcal"
            type="number"
            min={800}
            max={5000}
            value={profile.daily_kcal_target}
            onChange={(e) =>
              setProfile({ ...profile, daily_kcal_target: Number(e.target.value) })
            }
            className="w-full min-h-[44px] rounded-2xl border border-[#E5E0D5] bg-[#FAF8F3] px-4 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="protein" className="mb-1.5 block text-sm font-semibold">
            Mínimo diário de proteína (g)
          </label>
          <input
            id="protein"
            type="number"
            min={30}
            max={350}
            value={profile.daily_protein_target}
            onChange={(e) =>
              setProfile({ ...profile, daily_protein_target: Number(e.target.value) })
            }
            className="w-full min-h-[44px] rounded-2xl border border-[#E5E0D5] bg-[#FAF8F3] px-4 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="budget" className="mb-1.5 block text-sm font-semibold">
            Orçamento semanal (R$)
          </label>
          <input
            id="budget"
            type="number"
            step="10"
            min={50}
            value={profile.weekly_budget_brl}
            onChange={(e) =>
              setProfile({ ...profile, weekly_budget_brl: Number(e.target.value) })
            }
            className="w-full min-h-[44px] rounded-2xl border border-[#E5E0D5] bg-[#FAF8F3] px-4 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="servings" className="mb-1.5 block text-sm font-semibold">
            Porções por receita
          </label>
          <input
            id="servings"
            type="number"
            min={1}
            max={6}
            value={profile.servings_default}
            onChange={(e) =>
              setProfile({ ...profile, servings_default: Number(e.target.value) })
            }
            className="w-full min-h-[44px] rounded-2xl border border-[#E5E0D5] bg-[#FAF8F3] px-4 py-2 text-sm"
          />
        </div>
      </div>

      <div className="space-y-4 rounded-3xl border border-[#E5E0D5] bg-white p-6 shadow-sm">
        <div>
          <label htmlFor="restrictions" className="mb-1.5 block text-sm font-semibold">
            Restrições e alergias (separadas por vírgula)
          </label>
          <input
            id="restrictions"
            type="text"
            value={restrictionsText}
            onChange={(e) => setRestrictionsText(e.target.value)}
            placeholder="Ex.: sem lactose, sem amendoim"
            className="w-full min-h-[44px] rounded-2xl border border-[#E5E0D5] bg-[#FAF8F3] px-4 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="loved" className="mb-1.5 block text-sm font-semibold">
            Ingredientes que você ama
          </label>
          <input
            id="loved"
            type="text"
            value={lovedText}
            onChange={(e) => setLovedText(e.target.value)}
            placeholder="Ex.: frango, banana, aveia, batata doce"
            className="w-full min-h-[44px] rounded-2xl border border-[#E5E0D5] bg-[#FAF8F3] px-4 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="avoided" className="mb-1.5 block text-sm font-semibold">
            Ingredientes que prefere evitar
          </label>
          <input
            id="avoided"
            type="text"
            value={avoidedText}
            onChange={(e) => setAvoidedText(e.target.value)}
            placeholder="Ex.: coentro, fígado"
            className="w-full min-h-[44px] rounded-2xl border border-[#E5E0D5] bg-[#FAF8F3] px-4 py-2 text-sm"
          />
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold">Refeições incluídas no plano</p>
          <div className="flex flex-wrap gap-2">
            {MEAL_OPTIONS.map((meal) => {
              const selected = profile.included_meals.includes(meal.id);
              return (
                <button
                  key={meal.id}
                  type="button"
                  onClick={() => toggleMeal(meal.id)}
                  className={`min-h-[44px] rounded-full px-4 py-2 text-sm font-semibold transition ${
                    selected
                      ? "bg-[#1A3A2A] text-white"
                      : "border border-[#E5E0D5] bg-[#FAF8F3] text-[#5A6B61]"
                  }`}
                >
                  {meal.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold">Equipamentos na cozinha</p>
          <div className="flex flex-wrap gap-2">
            {EQUIPMENT_OPTIONS.map((eq) => {
              const selected = profile.kitchen_equipment.includes(eq.id);
              return (
                <button
                  key={eq.id}
                  type="button"
                  onClick={() => toggleEquipment(eq.id)}
                  className={`min-h-[44px] rounded-full px-4 py-2 text-sm font-semibold transition ${
                    selected
                      ? "bg-[#DDE9E1] text-[#1A3A2A]"
                      : "border border-[#E5E0D5] bg-[#FAF8F3] text-[#5A6B61]"
                  }`}
                >
                  {eq.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="rounded-2xl bg-[#DDE9E1] px-4 py-3 text-sm font-semibold text-[#1A3A2A]"
        >
          {statusMessage}
        </div>
      )}

      <button
        type="submit"
        disabled={saving}
        className="flex w-full min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#1A3A2A] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#132A1E] disabled:opacity-60"
      >
        <Save className="h-4 w-4" />
        <span>{saving ? "Salvando..." : "Salvar preferências"}</span>
      </button>
    </form>
  );
}
