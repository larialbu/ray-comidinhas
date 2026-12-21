import type { ReactNode } from "react";
import { BottomNav } from "./BottomNav";

interface AppShellProps {
  children: ReactNode;
}

/**
 * Container principal mobile-first com espaçamento seguro para a barra inferior.
 */
export function AppShell({ children }: AppShellProps) {
  return (
    <div className="min-h-screen bg-[#F6F3EB] text-[#1A3A2A]">
      <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col px-4 pt-4 pb-28 md:pb-10">
        <div className="hidden md:block">
          <BottomNav />
        </div>
        <main className="flex-1">{children}</main>
        <div className="md:hidden">
          <BottomNav />
        </div>
      </div>
    </div>
  );
}
