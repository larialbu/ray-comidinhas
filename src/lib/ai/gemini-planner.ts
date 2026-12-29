import type { MealRecipePayload, Profile } from "@/lib/types/domain";
import {
  parseGeneratedMeal,
  parseGeneratedWeeklyPlan,
  type GeneratedMeal,
  type GeneratedWeeklyPlan,
} from "./schemas";

const PRIMARY_MODEL = process.env.GEMINI_MODEL || "gemini-3-flash-preview";
const FALLBACK_MODELS = [
  "gemini-3-flash-preview",
  "gemini-3.1-flash-lite-preview",
  "gemini-flash-lite-latest",
  "gemini-flash-latest",
  "gemini-3.5-flash-lite",
  "gemini-3.5-flash",
  "gemini-3.6-flash",
  "gemini-3.7-flash",
  "gemini-3.8-flash",
  "gemini-3.1-flash-lite",
  "gemini-4-helium",
  PRIMARY_MODEL,
  "gemini-pro-latest",
  "gemma-4-31b-it",
  "gemma-4-26b-a4b-it",
];
const GEMINI_TIMEOUT_MS = 45_000;
const GLOBAL_BUDGET_MS = 54_000;

export class GeminiUpstreamError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GeminiUpstreamError";
  }
}

interface GenerateContentResponse {
  candidates?: {
    content?: {
      parts?: { text?: string }[];
    };
  }[];
  error?: { message?: string; code?: number; status?: string };
}

async function requestGenerateContent(
  model: string,
  prompt: string
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new GeminiUpstreamError(
      "GEMINI_API_KEY não configurada no servidor (.env.local)."
    );
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const body: Record<string, unknown> = {
    contents: [{ parts: [{ text: prompt }] }],
  };

  if (model.startsWith("gemini-")) {
    const genConfig: Record<string, unknown> = {
      responseMimeType: "application/json",
    };
    if (model.includes("flash")) {
      genConfig.thinkingConfig = { thinkingBudget: 0 };
    }
    body.generationConfig = genConfig;
  }

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    const data = (await res.json().catch(() => ({}))) as GenerateContentResponse;

    if (!res.ok || data.error) {
      const errCode = data.error?.status ?? String(res.status);
      const errMsg = data.error?.message ?? "Erro na API do Gemini.";
      throw new GeminiUpstreamError(`${errCode}: ${errMsg}`);
    }

    const text = data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? "")
      .join("")
      .trim();

    if (!text) {
      throw new GeminiUpstreamError(`Resposta vazia do modelo ${model}.`);
    }
    return text;
  } catch (err) {
    if (err instanceof GeminiUpstreamError) throw err;
    if (err instanceof Error && err.name === "AbortError") {
      throw new GeminiUpstreamError(
        `timeout: modelo ${model} excedeu ${GEMINI_TIMEOUT_MS / 1000}s.`
      );
    }
    throw new GeminiUpstreamError(
      "Não foi possível conectar ao Gemini agora. Tente novamente em instantes."
    );
  } finally {
    clearTimeout(timer);
  }
}

async function generateTextWithFallback(input: string): Promise<string> {
  const candidates = Array.from(new Set(FALLBACK_MODELS));
  const startedAt = Date.now();
  let lastError: unknown;

  for (const model of candidates) {
    if (Date.now() - startedAt > GLOBAL_BUDGET_MS) {
      break;
    }

    try {
      return await requestGenerateContent(model, input);
    } catch (err) {
      lastError = err;
      console.warn(
        JSON.stringify({
          event: "gemini_model_fallback",
          failed_model: model,
          reason: err instanceof Error ? err.message : "unknown",
        })
      );
    }
  }

  if (lastError instanceof GeminiUpstreamError) {
    throw new GeminiUpstreamError(
      "Os servidores do Gemini estão com pico de demanda agora. Tente novamente em alguns segundos."
    );
  }
  throw new GeminiUpstreamError(
    "Todos os modelos Gemini estão temporariamente ocupados. Tente novamente em instantes."
  );
}

function formatProfilePrompt(profile: Profile): string {
  return [
    `Nome: ${profile.display_name}`,
    `Objetivo: ${profile.goal}`,
    `Meta diária: ${profile.daily_kcal_target} kcal, mínimo ${profile.daily_protein_target}g proteína`,
    `Orçamento semanal: R$ ${profile.weekly_budget_brl.toFixed(2)}`,
    `Porções padrão: ${profile.servings_default}`,
    `Refeições incluídas: ${profile.included_meals.join(", ")}`,
    `Restrições/alergias: ${profile.restrictions.join(", ") || "nenhuma"}`,
    `Ama: ${profile.loved_ingredients.join(", ") || "sem preferência"}`,
    `Evita: ${profile.avoided_ingredients.join(", ") || "nenhum"}`,
    `Equipamentos: ${profile.kitchen_equipment.join(", ")}`,
  ].join("\n");
}

export async function generateWeeklyPlanWithGemini(input: {
  message: string;
  profile: Profile;
  batchCooking: boolean;
}): Promise<GeneratedWeeklyPlan> {
  const prompt = `Você é a nutricionista e chef do app "Comidinhas da Ray".
Crie um cardápio semanal completo de 7 dias (day_index 0 a 6) em português do Brasil, usando ingredientes comuns de supermercados brasileiros e preços médios realistas em R$.

PERFIL DA USUÁRIA:
${formatProfilePrompt(input.profile)}

PREFERÊNCIA DE MARMITAS/REPETIÇÕES: ${
    input.batchCooking
      ? "Ativado — repita pratos práticos (mesmo repeat_group_key) em 2 a 4 dias para cozinhar uma vez e economizar."
      : "Desativado — varie os pratos ao longo da semana."
  }

PEDIDO DO CHAT (OBRIGATÓRIO — siga exatamente todas as restrições, ingredientes pedidos e proibições deste pedido):
"${input.message}"

REGRAS DE RESPOSTA RÁPIDA:
- Respeite 100% o pedido do chat acima (ex.: se pedir sem whey, sem açúcar, com leite desnatado, etc., nunca inclua itens proibidos).
- Use de 3 a 5 ingredientes principais por prato e 2 a 3 passos curtos de preparo.
Retorne APENAS um JSON válido (sem texto extra) com o formato:
{
  "days": [
    {
      "day_index": 0,
      "meals": [
        {
          "category": "cafe" | "almoco" | "jantar" | "lanche",
          "title": "Nome do prato",
          "prep_time_min": 20,
          "repeat_group_key": "chave-unica-se-repetir",
          "kcal": 500,
          "protein_g": 40,
          "carbs_g": 55,
          "fat_g": 12,
          "ingredients": [
            {
              "name": "Nome do ingrediente",
              "grams": 150,
              "household_measure": "≈ 1 xícara",
              "aisle": "Hortifrúti" | "Carnes" | "Laticínios" | "Mercearia" | "Padaria" | "Temperos",
              "kcal": 200,
              "protein_g": 30,
              "carbs_g": 0,
              "fat_g": 5,
              "estimated_food_cost": 4.5,
              "estimated_pack_cost": 18.0
            }
          ],
          "steps": ["Passo 1...", "Passo 2..."]
        }
      ]
    }
  ]
}`;

  try {
    const text = await generateTextWithFallback(prompt);
    return parseGeneratedWeeklyPlan(text);
  } catch (err) {
    if (err instanceof GeminiUpstreamError) throw err;
    console.error("parseGeneratedWeeklyPlan_error", err);
    throw new GeminiUpstreamError(
      "Não foi possível gerar o cardápio agora. Tente novamente em instantes."
    );
  }
}

export async function swapMealWithGemini(input: {
  currentMeal: MealRecipePayload;
  profile: Profile;
  reason?: string | null;
}): Promise<GeneratedMeal> {
  const prompt = `Substitua a refeição "${input.currentMeal.title}" (categoria: ${input.currentMeal.category}, ~${input.currentMeal.kcal} kcal, ~${input.currentMeal.protein_g}g proteína) por outra receita diferente e compatível com o perfil:
${formatProfilePrompt(input.profile)}
${input.reason ? `Motivo da troca: ${input.reason}` : ""}

Retorne APENAS um JSON válido de uma única refeição (sem texto extra) seguindo exatamente os campos:
category, title, prep_time_min, repeat_group_key, kcal, protein_g, carbs_g, fat_g, ingredients (com name, grams, household_measure, aisle, kcal, protein_g, carbs_g, fat_g, estimated_food_cost, estimated_pack_cost), steps.`;

  try {
    const text = await generateTextWithFallback(prompt);
    return parseGeneratedMeal(text);
  } catch (err) {
    if (err instanceof GeminiUpstreamError) throw err;
    throw new GeminiUpstreamError(
      "Não foi possível substituir este prato agora. Tente novamente."
    );
  }
}

export async function swapIngredientWithGemini(input: {
  recipe: MealRecipePayload;
  ingredientName: string;
  preference?: string | null;
}): Promise<GeneratedMeal> {
  const prompt = `Na receita "${input.recipe.title}", substitua o ingrediente "${input.ingredientName}"${
    input.preference
      ? ` por "${input.preference}"`
      : " por uma alternativa equivalente e econômica"
  }, recalculando os gramas, macros e custo da receita.
Ingredientes atuais: ${JSON.stringify(input.recipe.ingredients)}
Passos atuais: ${JSON.stringify(input.recipe.steps)}

Retorne APENAS o JSON atualizado da refeição completa (category: "${input.recipe.category}", title, prep_time_min, repeat_group_key, kcal, protein_g, carbs_g, fat_g, ingredients, steps).`;

  try {
    const text = await generateTextWithFallback(prompt);
    return parseGeneratedMeal(text);
  } catch (err) {
    if (err instanceof GeminiUpstreamError) throw err;
    throw new GeminiUpstreamError(
      "Não foi possível substituir o ingrediente agora. Tente novamente."
    );
  }
}
