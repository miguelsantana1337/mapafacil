import { isSupabaseConfigured } from "@/lib/supabase/env";
import Link from "next/link";
import { SubmitButton } from "./submit-button";

type Props = {
  title: string;
  subtitle: string;
  action: (data: FormData) => Promise<void>;
  mode: "login" | "signup" | "reset";
  error?: string;
  message?: string;
};
export function AuthCard({
  title,
  subtitle,
  action,
  mode,
  error,
  message,
}: Props) {
  if (!isSupabaseConfigured())
    return (
      <div className="auth-card">
        <span className="eyebrow">MAPA FÁCIL</span>
        <h2>Experimente o editor</h2>
        <p>
          O acesso à conta está indisponível neste ambiente. Você pode editar um
          exemplo e exportar o arquivo JSON para guardar seu trabalho.
        </p>
        <Link
          className="primary-link"
          href="/app/projects/demo?template=launch"
        >
          Abrir demonstração
        </Link>
        <Link className="quiet-auth-link" href="/">
          Voltar ao início
        </Link>
      </div>
    );
  const label =
    mode === "login"
      ? "Entrar"
      : mode === "signup"
        ? "Criar conta"
        : "Enviar instruções";
  return (
    <div className="auth-card">
      <span className="eyebrow">MAPA FÁCIL</span>
      <h2>{title}</h2>
      <p>{subtitle}</p>
      {error ? (
        <div className="form-alert error" role="alert">
          {error}
        </div>
      ) : null}
      {message ? (
        <div className="form-alert success" role="status">
          {message}
        </div>
      ) : null}
      <form action={action}>
        {mode === "signup" ? (
          <label>
            Seu nome
            <input name="name" required autoComplete="name" />
          </label>
        ) : null}
        <label>
          E-mail
          <input name="email" type="email" required autoComplete="email" />
        </label>
        {mode !== "reset" ? (
          <label>
            Senha
            <input
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
            />
            {mode === "signup" ? (
              <small>Use pelo menos 8 caracteres.</small>
            ) : null}
          </label>
        ) : null}
        <SubmitButton label={label} />
      </form>
      {mode === "login" ? (
        <>
          <Link className="quiet-auth-link" href="/recuperar-senha">
            Esqueci minha senha
          </Link>
          <p className="auth-switch">
            Ainda não tem conta? <Link href="/cadastro">Criar agora</Link>
          </p>
        </>
      ) : (
        <p className="auth-switch">
          Já possui conta? <Link href="/login">Entrar</Link>
        </p>
      )}
    </div>
  );
}
