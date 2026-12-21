import { describe, expect, it } from "vitest";
import { parseGeneratedWeeklyPlan } from "@/lib/ai/schemas";

function buildValidDay(dayIndex: number) {
  return {
    day_index: dayIndex,
    meals: [
      {
        category: "cafe",
        title: "Mingau de aveia proteico",
        prep_time_min: 8,
        repeat_group_key: "mingau-aveia",
        kcal: 510,
        protein_g: 41,
        carbs_g: 78,
        fat_g: 5,
        ingredients: [
          {
            name: "Aveia em flocos",
            grams: 60,
            household_measure: "0,7 xícara",
            aisle: "Mercearia",
            kcal: 233,
            protein_g: 8,
            estimated_food_cost: 1.2,
            estimated_pack_cost: 6.5,
          },
        ],
        steps: ["Cozinhe a aveia com água e misture a proteína."],
      },
    ],
  };
}

describe("TU-05: Validação de schema Zod do Gemini Pro", () => {
  it("aceita um plano semanal válido de 7 dias", () => {
    const raw = JSON.stringify({
      days: Array.from({ length: 7 }, (_, i) => buildValidDay(i)),
    });

    const parsed = parseGeneratedWeeklyPlan(raw);
    expect(parsed.days).toHaveLength(7);
    expect(parsed.days[0].meals[0].title).toBe("Mingau de aveia proteico");
  });

  it("rejeita payload com menos de 7 dias ou campos obrigatórios ausentes", () => {
    const incomplete = JSON.stringify({
      days: [buildValidDay(0)],
    });

    expect(() => parseGeneratedWeeklyPlan(incomplete)).toThrow();
    expect(() => parseGeneratedWeeklyPlan("{ invalido")).toThrow();
  });
});
