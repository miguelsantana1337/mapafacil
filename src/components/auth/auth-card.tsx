import { isSupabaseConfigured } from "@/lib/supabase/env";
import { Mail, UserRound } from "lucide-react";
import { PasswordField } from "./password-field";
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
            <span className="auth-input">
              <UserRound size={18} aria-hidden />
              <input
                name="name"
                required
                autoComplete="name"
                placeholder="Como podemos te chamar?"
                maxLength={100}
              />
            </span>
          </label>
        ) : null}
        <label>
          E-mail
          <span className="auth-input">
            <Mail size={18} aria-hidden />
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="voce@exemplo.com"
            />
          </span>
        </label>
        {mode !== "reset" && <PasswordField mode={mode} />}
        <SubmitButton label={label} />
      </form>
      {mode === "login" ? (
        <p className="auth-switch">
          Ainda não tem conta? <Link href="/cadastro">Criar conta</Link>
        </p>
      ) : (
        <p className="auth-switch">
          {mode === "reset" ? (
            <Link href="/login">Voltar ao login</Link>
          ) : (
            <>
              Já possui conta? <Link href="/login">Entrar</Link>
            </>
          )}
        </p>
      )}
    </div>
  );
}
