// O banco usa "bezier" para a curva padrão e três tipos de traçado.
export function storedStyle(type?: string, data?: Record<string, unknown>) {
  return {
    edge_type:
      type === "straight"
        ? "straight"
        : type === "default" || type === "bezier"
          ? "bezier"
          : "smoothstep",
    data: { ...data, sharpCorners: type === "step" },
  };
}
export function canvasStyle(edge: { edge_type: string; data?: unknown }) {
  if (edge.edge_type === "bezier") return "default";
  return edge.edge_type === "smoothstep" &&
    (edge.data as { sharpCorners?: boolean } | null)?.sharpCorners
    ? "step"
    : edge.edge_type;
}
