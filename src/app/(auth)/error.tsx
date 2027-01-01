"use client";

import Link from "next/link";
import { useTransition } from "react";

export default function AccessError({ retry }: { retry: () => void }) {
  const [pending, startTransition] = useTransition();
  return (
    <div className="auth-card">
      <h2 role="alert">Não foi possível concluir o acesso</h2>
      <p>Verifique a conexão e abra o formulário novamente.</p>
      <div className="access-retry">
        <button
          type="button"
          disabled={pending}
          aria-busy={pending}
          onClick={() => startTransition(retry)}
        >
          {pending ? (
            <span className="mf-progress" role="status">
              <i aria-hidden className="mf-spinner" />
              Abrindo formulário…
            </span>
          ) : (
            "Abrir formulário"
          )}
        </button>
        <Link className="quiet-auth-link" href="/login">
          Voltar ao login
        </Link>
      </div>
    </div>
  );
}
