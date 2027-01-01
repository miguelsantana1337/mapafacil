import { describe, expect, it } from "vitest";
import { projectGraphSchema } from "./graph-schema";
import { getTemplate, projectTemplates } from "./templates";

describe("projectGraphSchema", () => {
  it.each(projectTemplates)("valida o modelo $name", (template) => {
    const graph = template.build("project-1", template.name);
    expect(graph.nodes).toHaveLength(template.nodeCount);
    expect(projectGraphSchema.safeParse(graph).success).toBe(true);
  });

  it("rejeita conexão para bloco inexistente", () => {
    const graph = getTemplate("funnel-blank").build("project-1", "Funil");
    graph.edges.push({ id: "edge-1", source: graph.nodes[0].id, target: "missing" });
    expect(projectGraphSchema.safeParse(graph).success).toBe(false);
  });
});
