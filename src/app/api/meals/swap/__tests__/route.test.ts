import { beforeEach, describe, expect, it, vi } from "vitest";

const mockGetUser = vi.fn();
const mockFrom = vi.fn();
const mockSwapMealWithGemini = vi.fn();
const mockRebuildShoppingListForPlan = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getUser: mockGetUser },
    from: mockFrom,
  }),
}));

vi.mock("@/lib/ai/gemini-planner", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/ai/gemini-planner")>();
  return {
    ...actual,
    swapMealWithGemini: (...args: unknown[]) => mockSwapMealWithGemini(...args),
  };
});

vi.mock("@/lib/supabase/plan-repository", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/supabase/plan-repository")>();
  return {
    ...actual,
    rebuildShoppingListForPlan: (...args: unknown[]) =>
      mockRebuildShoppingListForPlan(...args),
  };
});

import { POST } from "../route";

describe("TI-02: POST /api/meals/swap", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("atualiza o slot selecionado, recalcula a lista de compras e retorna 200", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } } });

    const slotId = "11111111-1111-4111-8111-111111111111";
    const planId = "22222222-2222-4222-8222-222222222222";
    const newRecipeId = "33333333-3333-4333-8333-333333333333";

    mockFrom.mockImplementation((table: string) => {
      if (table === "meal_slots") {
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: {
                    id: slotId,
                    plan_id: planId,
                    recipe_id: "old-recipe",
                    category: "almoco",
                    status: "planned",
                    recipes: {
                      title: "Frango grelhado",
                      prep_time_min: 20,
                      kcal: 600,
                      protein_g: 50,
                      carbs_g: 50,
                      fat_g: 15,
                      ingredients: [],
                      steps: [],
                    },
                  },
                }),
              }),
            }),
          }),
          update: () => ({
            eq: async () => ({ error: null }),
          }),
        };
      }
      if (table === "profiles") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: { weekly_budget_brl: 250 },
              }),
            }),
          }),
        };
      }
      if (table === "recipes") {
        return {
          insert: () => ({
            select: () => ({
              single: async () => ({
                data: { id: newRecipeId },
                error: null,
              }),
            }),
          }),
        };
      }
      return {};
    });

    mockSwapMealWithGemini.mockResolvedValue({
      category: "almoco",
      title: "Carne moída com purê",
      prep_time_min: 25,
      repeat_group_key: "carne-pure",
      kcal: 610,
      protein_g: 48,
      carbs_g: 55,
      fat_g: 18,
      ingredients: [
        {
          name: "Patinho moído",
          grams: 180,
          household_measure: "180 g",
          aisle: "Carnes",
          kcal: 250,
          protein_g: 40,
          estimated_food_cost: 9,
          estimated_pack_cost: 28,
        },
      ],
      steps: ["Refogue a carne e sirva com purê."],
    });

    const req = new Request("http://localhost:3000/api/meals/swap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slot_id: slotId, reason: "quero carne vermelha" }),
    });

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.title).toBe("Carne moída com purê");
    expect(mockRebuildShoppingListForPlan).toHaveBeenCalledWith(
      expect.anything(),
      planId,
      "user-1",
      250
    );
  });
});
