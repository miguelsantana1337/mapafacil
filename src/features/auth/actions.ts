"use server";

import { redirect } from "next/navigation";
import { invalidLink, readEmailLink } from "./email-link";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

const value = (data: FormData, key: string) =>
  String(data.get(key) ?? "").trim();

export async function login(data: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: value(data, "email"),
    password: String(data.get("password") ?? ""),
  });

  if (error?.code === "email_not_confirmed")
    redirect(
      "/login?erro=Confirme seu e-mail antes de entrar. Confira também a pasta de spam.",
    );
  if (error)
    redirect(`/login?erro=${encodeURIComponent("E-mail ou senha inválidos.")}`);
  redirect("/app");
}

export async function signUp(data: FormData) {
  const supabase = await createClient();
  const origin = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const { data: result, error } = await supabase.auth.signUp({
    email: value(data, "email"),
    password: String(data.get("password") ?? ""),
    options: {
      data: { full_name: value(data, "name") },
      emailRedirectTo: `${origin}/auth/callback`,
    },
  });

  if (error) {
    const message =
      error.code === "over_email_send_rate_limit"
        ? "O serviço de e-mail atingiu o limite temporário. Tente novamente em alguns minutos."
        : error.code === "user_already_exists"
          ? "Este e-mail já possui uma conta. Entre com sua senha."
          : error.code === "weak_password"
            ? "Use uma senha mais forte, com pelo menos 8 caracteres."
            : "Não foi possível criar sua conta. Revise os dados e tente novamente.";
    redirect(`/cadastro?erro=${encodeURIComponent(message)}`);
  }

  if (result.session) redirect("/app");
  redirect("/login?mensagem=Confira seu e-mail para confirmar o cadastro.");
}

export async function resetPassword(data: FormData) {
  const supabase = await createClient();
  const origin = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const { error } = await supabase.auth.resetPasswordForEmail(
    value(data, "email"),
    {
      redirectTo: `${origin}/auth/callback?next=/app/settings`,
    },
  );
  if (error && (error.status === 429 || (error.status ?? 500) >= 500)) {
    redirect(
      "/recuperar-senha?erro=Não foi possível enviar as instruções agora. Aguarde alguns minutos e tente novamente.",
    );
  }
  redirect(
    "/login?mensagem=Se o e-mail estiver cadastrado, você receberá as instruções.",
  );
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function confirmEmailLink(data: FormData) {
  if (!isSupabaseConfigured()) redirect("/login");
  const action = value(data, "action");
  const params = new URLSearchParams([[action, value(data, "token")]]);
  const link = readEmailLink(params.toString());
  if (!link) redirect(invalidLink(action === "recuperacao"));
  const supabase = await createClient();
  const { data: result, error } = await supabase.auth.verifyOtp({
    type: link.type,
    token_hash: link.token,
  });
  const recovery = link.type === "recovery";
  if (error || !result.session) redirect(invalidLink(recovery));
  redirect(recovery ? "/nova-senha" : "/app");
}

export async function changePassword(expectedUser: string, data: FormData) {
  if (!isSupabaseConfigured()) redirect("/login");
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || user.id !== expectedUser) redirect(invalidLink(true));
  const password = String(data.get("password") ?? "");
  if (password.length < 8 || !password.trim())
    redirect("/nova-senha?erro=Use pelo menos 8 caracteres.");
  if (password !== data.get("confirmation"))
    redirect(
      "/nova-senha?erro=As senhas não coincidem. Digite as duas novamente.",
    );
  const { error } = await supabase.auth.updateUser({ password });
  if (error?.code === "same_password")
    redirect("/nova-senha?erro=Escolha uma senha diferente da atual.");
  if (error?.code === "weak_password")
    redirect("/nova-senha?erro=Escolha uma senha mais forte.");
  if (error)
    redirect(
      "/nova-senha?erro=Não foi possível alterar a senha. Tente novamente.",
    );
  const { error: signOutError } = await supabase.auth.signOut();
  if (signOutError) redirect("/app/settings");
  redirect("/login?mensagem=Senha atualizada. Entre com a nova senha.");
}
