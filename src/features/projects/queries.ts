import type { SupabaseClient } from "@supabase/supabase-js";
import { canvasStyle } from "./edge-style";
import type { CanvasEdge, CanvasNode, ProjectGraph } from "@/types/project";

type Snapshot = {
  revision: number;
  project: {
    id: string;
    name: string;
    project_type: ProjectGraph["project"]["projectType"];
    viewport: ProjectGraph["project"]["viewport"];
  };
  nodes: {
    id: string;
    node_type: CanvasNode["type"];
    position_x: number;
    position_y: number;
    width: number | null;
    height: number | null;
    data: CanvasNode["data"];
    style: CanvasNode["style"];
    z_index: number;
    locked: boolean;
  }[];
  edges: {
    id: string;
    source_node_id: string;
    target_node_id: string;
    source_handle: string | null;
    target_handle: string | null;
    edge_type: string;
    label: string | null;
    data: CanvasEdge["data"];
    style: CanvasEdge["style"];
  }[];
};

export async function loadProjectGraph(
  supabase: SupabaseClient,
  projectId: string,
  since?: number,
): Promise<{ graph: ProjectGraph; revision: number } | null> {
  const { data, error } = await supabase.rpc("read_editor_graph", {
    p_id: projectId,
    p_since: since ?? null,
  });
  if (error || (!data && since !== undefined))
    throw new Error("Não foi possível carregar o desenho completo.");
  if (!data || data.revision === since) return null;
  const { project, nodes, edges, revision } = data as Snapshot;
  return {
    revision,
    graph: {
      format: "mapafacil",
      version: 1,
      project: {
        id: project.id,
        name: project.name,
        projectType: project.project_type,
        viewport: project.viewport,
      },
      nodes: nodes.map((node) => ({
        id: node.id,
        type: node.node_type,
        position: { x: node.position_x, y: node.position_y },
        width: node.width ?? undefined,
        height: node.height ?? undefined,
        data: node.data,
        style: node.style,
        zIndex: node.z_index,
        draggable: !node.locked,
      })),
      edges: edges.map((edge) => ({
        id: edge.id,
        source: edge.source_node_id,
        target: edge.target_node_id,
        sourceHandle: edge.source_handle,
        targetHandle: edge.target_handle,
        type: canvasStyle(edge),
        label: edge.label,
        data: edge.data,
        style: edge.style,
      })),
    },
  };
}
