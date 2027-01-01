export function getSupabaseEnv() {
  // As prévias da Vercel usam apenas a demonstração, mesmo se herdarem
  // as variáveis de produção da equipe.
  if (process.env.VERCEL_ENV === "preview") return null;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) return null;
  return { url, publishableKey };
}

export function isSupabaseConfigured() {
  return Boolean(getSupabaseEnv());
}
