import { afterEach, expect, it, vi } from "vitest";
import { getTemplate } from "./templates";
import { fromText } from "./layout";

afterEach(() => vi.unstubAllGlobals());

it("gera identificadores para blocos e conexões no Wi-Fi sem randomUUID", () => {
  vi.stubGlobal("crypto", {
    getRandomValues: crypto.getRandomValues.bind(crypto),
  });
  const map = getTemplate("launch").build("demo", "Lançamento");
  const text = fromText("Plano\nPreparar\nDivulgar", "mindmap");
  const ids = [...map.nodes, ...map.edges, ...text.nodes, ...text.edges].map(
    (item) => item.id,
  );
  expect(new Set(ids).size).toBe(ids.length);
  for (const id of ids) {
    expect(id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  }
});
