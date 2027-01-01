import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { hasPro } from "./plans";
export async function account() {
  if (!isSupabaseConfigured()) return null;
  const db = await createClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) return null;
  const { data, error } = await db
    .from("plan_subscriptions")
    .select("cycle,status,paid_until")
    .eq("user_id", user.id)
    .maybeSingle();
  return { id: user.id, pro: hasPro(data), plan: data, error: !!error };
}
