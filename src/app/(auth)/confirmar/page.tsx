"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SubmitButton } from "@/components/auth/submit-button";
import { confirmEmailLink } from "@/features/auth/actions";
import { readEmailLink, type EmailLink } from "@/features/auth/email-link";

export default function ConfirmEmailPage() {
  const [link, setLink] = useState<EmailLink | null>();

  useEffect(() => {
    // O fragmento nunca é enviado no GET. Só consuma o código após o toque.
    const frame = requestAnimationFrame(() => {
      const parsed = readEmailLink(window.location.hash);
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname,
      );
      setLink(parsed);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const recovery = link?.type === "recovery";
  return (
    <div className="auth-card">
      <span className="eyebrow">MAPA FÁCIL</span>
      {link === undefined ? (
        <p role="status">Preparando seu acesso…</p>
      ) : !link ? (
        <>
          <h2>Link incompleto</h2>
          <p role="alert">
            Abra o link diretamente no e-mail que você recebeu ou solicite
            outro.
          </p>
          <Link className="quiet-auth-link" href="/recuperar-senha">
            Recuperar minha senha
          </Link>
        </>
      ) : (
        <>
          <h2>{recovery ? "Recupere seu acesso" : "Confirme seu cadastro"}</h2>
          <p>
            {recovery
              ? "Continue para definir uma nova senha para a sua conta."
              : "Confirme seu e-mail para entrar e começar a salvar seus mapas."}
          </p>
          <form action={confirmEmailLink}>
            <input
              type="hidden"
              name="action"
              value={recovery ? "recuperacao" : "cadastro"}
            />
            <input type="hidden" name="token" value={link.token} />
            <SubmitButton
              label={recovery ? "Escolher nova senha" : "Confirmar e entrar"}
            />
          </form>
        </>
      )}
      <Link className="quiet-auth-link" href="/login">
        Voltar ao login
      </Link>
    </div>
  );
}
