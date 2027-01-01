import { elementId } from "@/features/editor/element-id";
import type { CanvasNode, CanvasEdge, ProjectType } from "@/types/project";
import { createCanvasNode } from "./templates";

// Camadas por dependência. Se restar um ciclo, use o primeiro nó ainda livre.
export function organize(nodes: CanvasNode[], edges: CanvasEdge[]) {
  const incoming = new Map(nodes.map((n) => [n.id, 0]));
  const next = new Map(nodes.map((n) => [n.id, [] as string[]]));
  for (const edge of edges) {
    if (!next.has(edge.source) || !incoming.has(edge.target)) continue;
    next.get(edge.source)!.push(edge.target);
    incoming.set(edge.target, incoming.get(edge.target)! + 1);
  }
  const pending = new Map(nodes.map((n) => [n.id, n]));
  let layer = nodes.filter((n) => !incoming.get(n.id));
  const positions = new Map<string, { x: number; y: number }>();
  let x = 0;
  while (pending.size) {
    if (!layer.length) layer = [pending.values().next().value!];
    const following: CanvasNode[] = [];
    const height = (n: CanvasNode) =>
      (n.measured?.height ?? n.height ?? 80) + 52;
    let y = -layer.reduce((sum, n) => sum + height(n), 0) / 2;
    let width = 210;
    for (const node of layer) {
      pending.delete(node.id);
      positions.set(node.id, { x, y });
      y += height(node);
      width = Math.max(width, node.measured?.width ?? node.width ?? 260);
      for (const id of next.get(node.id)!) {
        const count = incoming.get(id)! - 1;
        incoming.set(id, count);
        if (!count && pending.has(id)) following.push(pending.get(id)!);
      }
    }
    x += width + 96;
    layer = following;
  }
  return nodes.map((node) => ({ ...node, position: positions.get(node.id)! }));
}

export function fromText(text: string, kind: ProjectType) {
  const lines = text
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .slice(0, 60);
  const nodes: CanvasNode[] = [],
    edges: CanvasEdge[] = [];
  const parents: { indent: number; id: string }[] = [];
  for (const line of lines) {
    const title = line
      .trim()
      .replace(/^[-*#•]+\s*/, "")
      .slice(0, 240);
    if (!title) continue;
    const indent = line.length - line.trimStart().length;
    while (parents.length > 1 && parents.at(-1)!.indent >= indent)
      parents.pop();
    const parent = kind === "funnel" ? nodes.at(-1) : parents.at(-1);
    const node = createCanvasNode(
      kind === "funnel"
        ? "custom"
        : !parent
          ? "root"
          : parents.length > 1
            ? "subtopic"
            : "topic",
      { x: 0, y: 0 },
      title,
    );
    if (parent)
      edges.push({
        id: elementId(),
        source: parent.id,
        target: node.id,
        type: "default",
        style: { stroke: "#7290b7", strokeWidth: 2 },
      });
    nodes.push(node);
    parents.push({ indent, id: node.id });
  }
  return { nodes: organize(nodes, edges), edges };
}
