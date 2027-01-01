"use client";
import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";

const waiting: Record<string, string> = {
  Entrar: "Entrando…",
  "Criar conta": "Criando sua conta…",
  "Enviar instruções": "Enviando instruções…",
  "Salvar nova senha": "Atualizando senha…",
  "Confirmar e entrar": "Confirmando cadastro…",
  "Escolher nova senha": "Verificando link…",
};

export function PendingSubmit({
  children,
  pendingLabel,
  label,
  className,
}: {
  children: ReactNode;
  pendingLabel: string;
  label?: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className={className}
      disabled={pending}
      aria-busy={pending}
      aria-label={pending ? pendingLabel : label}
      aria-live="polite"
    >
      {pending ? (
        <span className="mf-progress" role="status">
          <i aria-hidden className="mf-spinner" />
          {pendingLabel}
        </span>
      ) : (
        children
      )}
    </button>
  );
}
export function SubmitButton({ label }: { label: string }) {
  return (
    <PendingSubmit label={label} pendingLabel={waiting[label] ?? "Aguarde…"}>
      {label}
      <ArrowRight size={19} aria-hidden />
    </PendingSubmit>
  );
}
