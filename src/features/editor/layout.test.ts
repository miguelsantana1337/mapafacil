import { describe, it, expect } from "vitest";
import { fromText, organize } from "./layout";
import { useEditorStore } from "@/stores/editor-store";
import { getTemplate } from "./templates";
describe("Organização visual", () => {
  it("preserva a hierarquia dos recuos", () => {
    const { nodes, edges } = fromText(
      "Plano\nMarketing\n  Conteúdo\n  Anúncios\nLoja",
      "mindmap",
    );
    expect(edges.map((e) => nodes.findIndex((n) => n.id === e.source))).toEqual(
      [0, 1, 1, 0],
    );
    expect(nodes[2].position.x).toBeGreaterThan(nodes[1].position.x);
    expect(nodes[2].position.y).not.toBe(nodes[3].position.y);
  });
  it("mantém um caminho linear no funil e organiza ciclos e ilhas", () => {
    const { nodes, edges } = fromText("Canal\nPágina\nVenda\nOutro", "funnel");
    expect(edges[1].source).toBe(nodes[1].id);
    const cycle = [
      ...edges.slice(0, 2),
      { id: "back", source: nodes[2].id, target: nodes[0].id },
    ];
    const result = organize(nodes, cycle);
    expect(new Set(result.map((n) => JSON.stringify(n.position))).size).toBe(4);
    expect(organize(result, cycle)).toEqual(result);
  });
  it("desfaz e refaz um desenho inteiro em uma operação", () => {
    const store = useEditorStore.getState;
    store().hydrate(getTemplate("launch").build("demo", "Teste"));
    const { nodes, edges } = fromText("Tema\nRamo", "mindmap");
    store().replaceDrawing(nodes, edges);
    store().undo();
    expect(store().nodes).toHaveLength(5);
    store().redo();
    expect(store().edges).toEqual(edges);
  });
});
it("distribui blocos alinhados sem empilhá-los", () => {
  const store = useEditorStore.getState;
  store().hydrate(getTemplate("launch").build("demo", "Teste"));
  store().selectAll();
  store().alignSelected("horizontal");
  expect(new Set(store().nodes.map((n) => n.position.y)).size).toBe(1);
  expect(new Set(store().nodes.map((n) => n.position.x)).size).toBe(5);
});
