"use client";

import Link from "next/link";
import { Check, Sparkles } from "lucide-react";
import type { Profile, WeeklyPlanPayload } from "@/lib/types/domain";

const DAY_NAMES = [
  "segunda-feira",
  "terça-feira",
  "quarta-feira",
  "quinta-feira",
  "sexta-feira",
  "sábado",
  "domingo",
];

interface WeekReadySummaryProps {
  plan: WeeklyPlanPayload;
  profile: Profile;
  onClose?: () => void;
}

export function WeekReadySummary({ plan, profile, onClose }: WeekReadySummaryProps) {
  const daysOnTarget = plan.days.filter(
    (d) => d.total_protein_g >= profile.daily_protein_target * 0.9
  ).length;

  return (
    <div className="space-y-4 rounded-3xl border border-[#E5E0D5] bg-[#F6F3EB] p-6 shadow-sm">
      <div className="flex items-center gap-2 text-[#1A3A2A]">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#DDE9E1]">
          <Sparkles className="h-5 w-5 text-[#1A3A2A]" />
        </div>
        <span className="text-xs font-bold uppercase tracking-wider text-[#5A6B61]">
          Comidinhas da Ray
        </span>
      </div>

      <div>
        <h2 className="text-3xl font-extrabold leading-tight text-[#1A3A2A]">
          Sua semana está pronta.
        </h2>
        <p className="mt-2 text-sm text-[#5A6B61]">
          Todos os dias planejados atingem seu mínimo de proteína e ficam dentro da sua
          faixa de calorias. Somei grama a grama.
        </p>
      </div>

      <div className="rounded-2xl border border-[#E5E0D5] bg-white p-4">
        <p className="text-xs font-bold text-[#5A6B61]">Os números que você pediu</p>
        <div className="mt-2 grid grid-cols-2 gap-4">
          <div>
            <p className="text-2xl font-extrabold text-[#1A3A2A]">
              {profile.daily_protein_target}g
            </p>
            <p className="text-xs text-[#5A6B61]">mínimo de proteína, todos os dias</p>
          </div>
          <div>
            <p className="text-2xl font-extrabold text-[#1A3A2A]">
              {profile.daily_kcal_target}
            </p>
            <p className="text-xs text-[#5A6B61]">kcal por dia</p>
          </div>
        </div>
        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#F6F3EB]">
          <div
            className="h-full rounded-full bg-[#1A3A2A]"
            style={{ width: `${Math.round((daysOnTarget / 7) * 100)}%` }}
          />
        </div>
      </div>

      <div className="rounded-2xl border border-[#E5E0D5] bg-white p-4">
        <p className="mb-3 text-sm font-bold text-[#1A3A2A]">
          {daysOnTarget} de 7 dias dentro da faixa
        </p>
        <ul className="space-y-2 text-sm">
          {plan.days.map((day) => (
            <li
              key={day.day_index}
              className="flex items-center justify-between border-b border-[#F6F3EB] pb-1.5 last:border-0 last:pb-0"
            >
              <span className="flex items-center gap-2 font-medium text-[#1A3A2A]">
                <Check className="h-4 w-4 text-[#1A3A2A]" />
                {DAY_NAMES[day.day_index] ?? `Dia ${day.day_index + 1}`}
              </span>
              <span className="tabular-nums text-[#5A6B61]">
                <strong className="text-[#1A3A2A]">
                  {Math.round(day.total_protein_g)}g
                </strong>{" "}
                · {day.total_kcal} kcal
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Link
          href="/plano"
          className="flex min-h-[48px] flex-1 items-center justify-center rounded-full bg-[#DDA142] px-6 py-3 text-sm font-bold text-[#1A3A2A] transition hover:brightness-95"
        >
          Ver minha semana
        </Link>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] rounded-full border border-[#E5E0D5] bg-white px-5 py-3 text-sm font-semibold text-[#5A6B61] hover:text-[#1A3A2A]"
          >
            Continuar no chat
          </button>
        )}
      </div>
    </div>
  );
}
