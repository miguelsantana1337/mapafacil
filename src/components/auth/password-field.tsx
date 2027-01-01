"use client";
import { useId, useState } from "react";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import Link from "next/link";

export function PasswordField({
  mode,
  label = "Senha",
  name = "password",
}: {
  mode: "login" | "signup" | "change";
  label?: string;
  name?: string;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const [caps, setCaps] = useState(false);
  return (
    <div className="auth-password">
      <div className="auth-field-row">
        <label htmlFor={id}>{label}</label>
        {mode === "login" && (
          <Link href="/recuperar-senha">Esqueci minha senha</Link>
        )}
      </div>
      <div className="auth-input">
        <LockKeyhole size={18} aria-hidden />
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          required
          minLength={8}
          placeholder={
            mode === "login" ? "Digite sua senha" : "Pelo menos 8 caracteres"
          }
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          autoCapitalize="none"
          spellCheck={false}
          onKeyUp={(event) => setCaps(event.getModifierState("CapsLock"))}
          onBlur={() => setCaps(false)}
        />
        <button
          type="button"
          aria-label={(visible ? "Ocultar " : "Mostrar ") + label.toLowerCase()}
          aria-controls={id}
          onClick={() => setVisible((v) => !v)}
          className="password-eye"
        >
          {visible ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </div>
      {caps && <small role="status">Caps Lock ativado</small>}
    </div>
  );
}
