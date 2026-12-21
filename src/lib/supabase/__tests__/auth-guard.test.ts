import { describe, expect, it } from "vitest";
import { resolveAuthAction } from "@/lib/supabase/auth-guard";

describe("TI-03: Proteção de rotas e APIs por usuário autenticado", () => {
  it("redireciona usuário não autenticado de rotas privadas para /login", () => {
    expect(resolveAuthAction("/plano", false)).toEqual({
      type: "redirect",
      location: "/login",
    });
    expect(resolveAuthAction("/chat", false)).toEqual({
      type: "redirect",
      location: "/login",
    });
    expect(resolveAuthAction("/compras", false)).toEqual({
      type: "redirect",
      location: "/login",
    });
    expect(resolveAuthAction("/voce", false)).toEqual({
      type: "redirect",
      location: "/login",
    });
  });

  it("retorna unauthorized (401) para chamadas de API sem sessão", () => {
    expect(resolveAuthAction("/api/chat/generate-plan", false)).toEqual({
      type: "unauthorized",
    });
    expect(resolveAuthAction("/api/meals/swap", false)).toEqual({
      type: "unauthorized",
    });
  });

  it("permite acesso às rotas e APIs quando autenticado e redireciona /login para /plano", () => {
    expect(resolveAuthAction("/plano", true)).toEqual({ type: "allow" });
    expect(resolveAuthAction("/api/chat/generate-plan", true)).toEqual({
      type: "allow",
    });
    expect(resolveAuthAction("/login", true)).toEqual({
      type: "redirect",
      location: "/plano",
    });
  });
});
