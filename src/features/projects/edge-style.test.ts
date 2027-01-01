import { it, expect } from "vitest";
import { storedStyle, canvasStyle } from "./edge-style";
it.each(["straight", "smoothstep", "step", "default"])(
  "preserva traçado %s no armazenamento",
  (type) => {
    const row = storedStyle(type, { sharpCorners: true });
    expect(["straight", "smoothstep", "bezier"]).toContain(row.edge_type);
    expect(canvasStyle(row)).toBe(type);
  },
);
