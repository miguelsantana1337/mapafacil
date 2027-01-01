export type EmailLink = { type: "email" | "recovery"; token: string };

export function readEmailLink(fragment: string): EmailLink | null {
  const entries = Array.from(new URLSearchParams(fragment.replace(/^#/, "")));
  if (entries.length !== 1) return null;
  const [action, token] = entries[0];
  if (!/^[a-zA-Z0-9_-]{16,256}$/.test(token)) return null;
  if (action === "cadastro") return { type: "email", token };
  if (action === "recuperacao") return { type: "recovery", token };
  return null;
}

// Também atende links já enviados antes da página de nova senha.
export function callbackDestination(next: string | null) {
  return next === "/app/settings" || next === "/nova-senha"
    ? "/nova-senha"
    : "/app";
}

export function invalidLink(recovery: boolean) {
  const message = "O link é inválido ou já expirou. Solicite um novo link.";
  return (
    (recovery ? "/recuperar-senha" : "/login") +
    "?erro=" +
    encodeURIComponent(message)
  );
}
