import { expect, it } from "vitest";
import { outline } from "./outline";
it("agrupa temas sem criar afirmações novas", () => {
  const result = outline(
    "Campanha. Preparar anúncios. Conferir estoque. Publicar anúncios.",
    "mindmap",
  );
  expect(result).toBe(
    "Campanha.\nAnúncios\n  Preparar anúncios.\n  Publicar anúncios.\nConferir estoque.",
  );
});
it("mantém as etapas do funil em sequência", () => {
  expect(outline("Atrair; Atender; Vender", "funnel")).toBe(
    "Atrair\nAtender\nVender",
  );
});
