import { describe, expect, it } from "vitest";
import { callbackDestination, readEmailLink } from "./email-link";

describe("Links de acesso", () => {
  const token = "exemplo-de-codigo-de-uso-unico";
  it("reconhece as duas ações dos modelos de e-mail", () => {
    expect(readEmailLink("#cadastro=" + token)).toEqual({
      type: "email",
      token,
    });
    expect(readEmailLink("#recuperacao=" + token)).toEqual({
      type: "recovery",
      token,
    });
  });
  it.each([
    "",
    "#cadastro=",
    "#cadastro=curto",
    "#outro=" + token,
    "#cadastro=" + token + "&recuperacao=" + token,
    "#recuperacao=" + token + "&next=/app",
  ])("rejeita parâmetros inválidos ou ambíguos", (fragment) => {
    expect(readEmailLink(fragment)).toBeNull();
  });
  it("aceita o retorno antigo de recuperação e limita os destinos", () => {
    expect(callbackDestination("/app/settings")).toBe("/nova-senha");
    expect(callbackDestination("/nova-senha")).toBe("/nova-senha");
    expect(callbackDestination(null)).toBe("/app");
    expect(callbackDestination("https://example.invalid")).toBe("/app");
    expect(callbackDestination("/\\\\example.invalid")).toBe("/app");
  });
});
