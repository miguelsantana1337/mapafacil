import Link from "next/link";
import { redirect } from "next/navigation";
import { SubmitButton } from "@/components/auth/submit-button";
import { changePassword } from "@/features/auth/actions";
import { invalidLink } from "@/features/auth/email-link";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export default async function NewPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  if (!isSupabaseConfigured()) redirect("/login");
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(invalidLink(true));
  const { erro } = await searchParams;
  return (
    <div className="auth-card">
      <span className="eyebrow">MAPA FÁCIL</span>
      <h2>Crie uma nova senha</h2>
      <p>
        Use pelo menos 8 caracteres. Depois, entre novamente com a nova senha.
      </p>
      {erro && (
        <div role="alert" className="form-alert error">
          {erro}
        </div>
      )}
      <form action={changePassword.bind(null, user.id)}>
        <label>
          Nova senha
          <input
            name="password"
            type="password"
            minLength={8}
            required
            autoComplete="new-password"
          />
        </label>
        <label>
          Confirme a nova senha
          <input
            name="confirmation"
            type="password"
            minLength={8}
            required
            autoComplete="new-password"
          />
        </label>
        <SubmitButton label="Salvar nova senha" />
      </form>
      <Link href="/app" className="quiet-auth-link">
        Voltar aos meus mapas
      </Link>
    </div>
  );
}
