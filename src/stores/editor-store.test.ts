import { beforeEach, expect, it } from "vitest";
import { getTemplate } from "@/features/editor/templates";
import { useEditorStore } from "./editor-store";

const current = useEditorStore.getState;
beforeEach(() => {
  current().hydrate(getTemplate("launch").build("mapa-teste", "Mapa"), 43);
});

it("pan e zoom pertencem à tela e não disparam uma gravação do mapa", () => {
  current().setViewport({ x: 50, y: -20, zoom: 1.3 });
  expect(current().saveStatus).toBe("idle");
  expect(current().revision).toBe(43);
});

it("uma edição durante o envio continua pendente na próxima revisão", () => {
  current().setProjectName("Primeira edição");
  current().markSaving();
  current().setProjectName("Segunda edição");
  current().markSaved(49);
  expect(current()).toMatchObject({
    revision: 49,
    projectName: "Segunda edição",
    saveStatus: "dirty",
  });
  current().markSaving();
  current().markSaved(51);
  expect(current().saveStatus).toBe("saved");
});

it("navegar após um erro não altera o estado de falha", () => {
  current().markError();
  current().setViewport({ x: 1, y: 3, zoom: 1.2 });
  expect(current().saveStatus).toBe("error");
});

it("uma versão remota estabelece uma nova base de edição", () => {
  const node = current().nodes[0];
  current().updateNode(node.id, { title: "Antes" });
  current().selectNode(node.id);
  current().hydrate(getTemplate("launch").build("mapa-teste", "Remoto"), 50);
  expect(current().history).toHaveLength(1);
  expect(current().selectedNodeId).toBeNull();
  expect(current().revision).toBe(50);
  expect(current().projectName).toBe("Remoto");
});
