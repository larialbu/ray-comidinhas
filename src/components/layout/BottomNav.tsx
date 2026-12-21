"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, MessageCircle, ShoppingCart, User } from "lucide-react";

const NAV_ITEMS = [
  { href: "/plano", label: "Plano", icon: CalendarDays },
  { href: "/chat", label: "Chat", icon: MessageCircle },
  { href: "/compras", label: "Compras", icon: ShoppingCart },
  { href: "/voce", label: "Você", icon: User },
] as const;

/**
 * Barra de navegação fixa no rodapé (mobile) e integrada no topo/lateral (desktop).
 */
export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-full border border-[#E5E0D5] bg-white/95 px-2 py-1.5 shadow-lg backdrop-blur-md md:sticky md:top-4 md:bottom-auto md:mb-6 md:translate-x-0 md:left-auto md:mx-auto"
    >
      <ul className="grid grid-cols-4 gap-1">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-full px-2 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? "bg-[#DDE9E1] text-[#1A3A2A]"
                    : "text-[#5A6B61] hover:bg-[#FAF8F3] hover:text-[#1A3A2A]"
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={isActive ? 2.25 : 1.75} />
                <span>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
