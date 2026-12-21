import { AppShell } from "@/components/layout/AppShell";
import { ChatView, type ChatMessageItem } from "@/components/chat/ChatView";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types/domain";

const DEFAULT_PROFILE: Profile = {
  id: "demo-user",
  display_name: "Ray",
  goal: "manutencao",
  daily_kcal_target: 1900,
  daily_protein_target: 150,
  weekly_budget_brl: 250,
  servings_default: 1,
  restrictions: [],
  loved_ingredients: [],
  avoided_ingredients: [],
  kitchen_equipment: ["fogao", "airfryer"],
  included_meals: ["cafe", "almoco", "jantar"],
  streak_days: 0,
};

export default async function ChatPage() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const isDemoMode = !url || url.includes("seu-projeto.supabase.co");

  let profile = DEFAULT_PROFILE;
  let initialMessages: ChatMessageItem[] = [];

  if (!isDemoMode) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const [{ data: profileRow }, { data: msgRows }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
        supabase
          .from("chat_messages")
          .select("id, role, content")
          .eq("user_id", user.id)
          .order("created_at", { ascending: true })
          .limit(30),
      ]);

      if (profileRow) {
        profile = { ...DEFAULT_PROFILE, ...profileRow, id: user.id };
      }
      if (msgRows) {
        initialMessages = msgRows.map((m) => ({
          id: m.id,
          role: m.role as "user" | "assistant",
          content: m.content,
        }));
      }
    }
  }

  return (
    <AppShell>
      <ChatView initialMessages={initialMessages} profile={profile} />
    </AppShell>
  );
}
