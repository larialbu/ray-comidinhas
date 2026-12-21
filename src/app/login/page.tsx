"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Sparkles } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "error" | "success"; text: string } | null>(
    null
  );

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setFeedback(null);

    try {
      const supabase = createClient();

      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push("/plano");
        router.refresh();
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { display_name: "Ray" },
          },
        });
        if (error) throw error;
        setFeedback({
          type: "success",
          text: "Conta criada! Se necessário, confirme seu e-mail ou faça login.",
        });
        setMode("login");
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Não foi possível autenticar. Confira seus dados e a URL do Supabase.";
      setFeedback({ type: "error", text: message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#F6F3EB] px-4 py-10 text-[#1A3A2A]">
      <div className="w-full max-w-md rounded-3xl border border-[#E5E0D5] bg-white p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DDE9E1] text-[#1A3A2A]">
            <Sparkles className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Comidinhas da Ray</h1>
            <p className="text-sm text-[#5A6B61]">
              Suas refeições da semana, macros e compras no mesmo lugar.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-semibold">
              E-mail
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ray@exemplo.com"
              className="w-full min-h-[44px] rounded-2xl border border-[#E5E0D5] bg-[#FAF8F3] px-4 py-2.5 text-sm outline-none focus:border-[#1A3A2A]"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-semibold">
              Senha
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              className="w-full min-h-[44px] rounded-2xl border border-[#E5E0D5] bg-[#FAF8F3] px-4 py-2.5 text-sm outline-none focus:border-[#1A3A2A]"
            />
          </div>

          {feedback && (
            <div
              role="alert"
              className={`rounded-2xl px-4 py-3 text-sm font-medium ${
                feedback.type === "error"
                  ? "bg-red-50 text-red-800"
                  : "bg-[#DDE9E1] text-[#1A3A2A]"
              }`}
            >
              {feedback.text}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] rounded-full bg-[#1A3A2A] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#132A1E] disabled:opacity-60"
          >
            {loading
              ? "Entrando..."
              : mode === "login"
                ? "Entrar nas minhas comidinhas"
                : "Criar conta"}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => {
              setMode(mode === "login" ? "signup" : "login");
              setFeedback(null);
            }}
            className="min-h-[44px] text-sm font-semibold text-[#1A3A2A] underline-offset-4 hover:underline"
          >
            {mode === "login"
              ? "Ainda não tem conta? Criar agora"
              : "Já tem conta? Fazer login"}
          </button>
        </div>
      </div>
    </main>
  );
}
