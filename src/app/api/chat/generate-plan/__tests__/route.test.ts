import { beforeEach, describe, expect, it, vi } from "vitest";

const mockGetUser = vi.fn();
const mockFrom = vi.fn();
const mockGenerateWeeklyPlanWithGemini = vi.fn();
const mockPersistGeneratedPlan = vi.fn();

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
    generateWeeklyPlanWithGemini: (...args: unknown[]) =>
      mockGenerateWeeklyPlanWithGemini(...args),
  };
});

vi.mock("@/lib/supabase/plan-repository", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/supabase/plan-repository")>();
  return {
    ...actual,
    persistGeneratedPlan: (...args: unknown[]) => mockPersistGeneratedPlan(...args),
  };
});

import { POST } from "../route";

describe("TI-01: POST /api/chat/generate-plan", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("persiste o plano de 7 dias e retorna 200 quando autenticado e válido", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    mockFrom.mockReturnValue({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: {
              display_name: "Ray",
              goal: "manutencao",
              daily_kcal_target: 1900,
              daily_protein_target: 150,
              weekly_budget_brl: 250,
            },
          }),
        }),
      }),
    });

    mockGenerateWeeklyPlanWithGemini.mockResolvedValue({ days: [] });
    mockPersistGeneratedPlan.mockResolvedValue({
      id: "plan-1",
      week_start: "2026-12-21",
      estimated_food_cost: 186.62,
      estimated_checkout_cost: 273.46,
      days: [],
    });

    const req = new Request("http://localhost:3000/api/chat/generate-plan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "Quero marmitas de frango para a semana",
        week_start: "2026-12-21",
        batch_cooking: true,
      }),
    });

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.id).toBe("plan-1");
    expect(mockGenerateWeeklyPlanWithGemini).toHaveBeenCalledTimes(1);
    expect(mockPersistGeneratedPlan).toHaveBeenCalledTimes(1);
  });

  it("retorna 401 quando usuário não está autenticado", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });

    const req = new Request("http://localhost:3000/api/chat/generate-plan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Gerar semana" }),
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
  });
});
