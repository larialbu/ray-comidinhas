"use client";

import { useState } from "react";
import { Loader2, Repeat, Send, Sparkles } from "lucide-react";
import type { Profile, WeeklyPlanPayload } from "@/lib/types/domain";
import { WeekReadySummary } from "./WeekReadySummary";

export interface ChatMessageItem {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const QUICK_PROMPTS = [
  "Semana prática com marmitas de frango no almoço e mingau proteico no café",
  "Quero refeições rápidas na airfryer dentro do orçamento",
  "Cardápio leve, rico em proteína e sem lactose",
];

interface ChatViewProps {
  initialMessages: ChatMessageItem[];
  profile: Profile;
}

export function ChatView({ initialMessages, profile }: ChatViewProps) {
  const [messages, setMessages] = useState<ChatMessageItem[]>(initialMessages);
  const [input, setInput] = useState("");
  const [batchCooking, setBatchCooking] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedPlan, setGeneratedPlan] = useState<WeeklyPlanPayload | null>(null);

  async function sendPrompt(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    setError(null);
    setLoading(true);
    setInput("");

    const userMsg: ChatMessageItem = {
      id: `local-user-${Date.now()}`,
      role: "user",
      content: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);

    try {
      const res = await fetch("/api/chat/generate-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          batch_cooking: batchCooking,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data?.error?.message ?? "Não foi possível gerar o cardápio agora."
        );
      }

      const plan = data as WeeklyPlanPayload;
      setGeneratedPlan(plan);
      setMessages((prev) => [
        ...prev,
        {
          id: `local-ai-${Date.now()}`,
          role: "assistant",
          content: `Prontinho, ${profile.display_name}! Gerei sua semana com 7 dias de receitas e já organizei a lista de compras por corredor.`,
        },
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erro ao conversar com o Gemini Pro. Verifique sua conexão e chave."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <header className="rounded-3xl border border-[#E5E0D5] bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[#1A3A2A]">Chat da semana</h1>
            <p className="text-sm text-[#5A6B61]">
              Peça o que você quer comer e eu monto os 7 dias batendo{" "}
              <strong className="text-[#1A3A2A]">
                {profile.daily_protein_target}g proteína
              </strong>{" "}
              e{" "}
              <strong className="text-[#1A3A2A]">
                R$ {profile.weekly_budget_brl.toFixed(0)}
              </strong>
              .
            </p>
          </div>

          <button
            type="button"
            onClick={() => setBatchCooking((v) => !v)}
            aria-pressed={batchCooking}
            className={`flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition ${
              batchCooking
                ? "bg-[#1A3A2A] text-white"
                : "border border-[#E5E0D5] bg-[#FAF8F3] text-[#5A6B61]"
            }`}
          >
            <Repeat className="h-4 w-4" />
            <span>{batchCooking ? "Marmitas: Ligado" : "Marmitas: Desligado"}</span>
          </button>
        </div>
      </header>

      {generatedPlan && (
        <WeekReadySummary
          plan={generatedPlan}
          profile={profile}
          onClose={() => setGeneratedPlan(null)}
        />
      )}

      <div className="space-y-3 rounded-3xl border border-[#E5E0D5] bg-white p-5 shadow-sm">
        {messages.length === 0 ? (
          <div className="space-y-3 py-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#DDE9E1] text-[#1A3A2A]">
              <Sparkles className="h-6 w-6" />
            </div>
            <p className="text-sm font-medium text-[#5A6B61]">
              Escolha uma ideia rápida ou escreva o que está com vontade de comer esta
              semana:
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendPrompt(prompt)}
                  className="min-h-[44px] rounded-2xl border border-[#E5E0D5] bg-[#FAF8F3] px-4 py-2 text-left text-xs font-semibold text-[#1A3A2A] hover:bg-[#DDE9E1]"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-h-[380px] space-y-3 overflow-y-auto pr-1">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-[#1A3A2A] text-white"
                      : "bg-[#DDE9E1] text-[#1A3A2A]"
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}
          </div>
        )}

        {loading && (
          <div className="flex items-center gap-2 rounded-2xl bg-[#F7E8CC] px-4 py-3 text-sm font-semibold text-[#1A3A2A]">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>
              Montando seu cardápio de 7 dias e somando grama a grama no Gemini Pro...
            </span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
          >
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendPrompt(input);
          }}
          className="flex items-center gap-2 pt-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ex.: Quero marmitas fáceis com frango e legumes..."
            aria-label="Mensagem para gerar o cardápio"
            className="min-h-[48px] flex-1 rounded-full border border-[#E5E0D5] bg-[#FAF8F3] px-5 py-2.5 text-sm outline-none focus:border-[#1A3A2A]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Enviar mensagem"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#1A3A2A] text-white transition hover:bg-[#132A1E] disabled:opacity-50"
          >
            <Send className="h-5 w-5" />
          </button>
        </form>
      </div>
    </div>
  );
}
