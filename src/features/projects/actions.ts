"use server";
import { graphRows } from "./rows";
import { storedStyle, canvasStyle } from "./edge-style";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { projectGraphSchema } from "@/features/editor/graph-schema";
import { getTemplate } from "@/features/editor/templates";
import { createClient } from "@/lib/supabase/server";
import type { ProjectGraph } from "@/types/project";

async function getAuthContext() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");
  const { data: membership } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", auth.user.id)
    .order("created_at")
    .limit(1)
    .single();
  if (!membership) throw new Error("Workspace pessoal não encontrado.");
  return { supabase, user: auth.user, workspaceId: membership.workspace_id };
}

async function insertGraph(graph: ProjectGraph, userId: string) {
  const supabase = await createClient();
  if (graph.nodes.length) {
    const { error } = await supabase.from("project_nodes").insert(
      graph.nodes.map((node) => ({
        id: node.id,
        project_id: graph.project.id,
        node_type: node.type,
        position_x: node.position.x,
        position_y: node.position.y,
        data: node.data,
        style: node.style ?? {},
        z_index: node.zIndex ?? 0,
        locked: node.draggable === false,
        created_by: userId,
      })),
    );
    if (error) throw new Error("Não foi possível criar os blocos iniciais.");
  }
  if (graph.edges.length) {
    const { error } = await supabase.from("project_edges").insert(
      graph.edges.map((edge) => ({
        id: edge.id,
        project_id: graph.project.id,
        source_node_id: edge.source,
        target_node_id: edge.target,
        source_handle: edge.sourceHandle,
        target_handle: edge.targetHandle,
        ...storedStyle(edge.type, edge.data),
        label: typeof edge.label === "string" ? edge.label : null,
        style: edge.style ?? {},
        created_by: userId,
      })),
    );
    if (error) throw new Error("Não foi possível criar as conexões iniciais.");
  }
}

export async function createProject(formData: FormData) {
  const name =
    String(formData.get("name") ?? "Novo projeto")
      .trim()
      .slice(0, 160) || "Novo projeto";
  const template = getTemplate(
    String(formData.get("template") ?? "funnel-blank"),
  );
  const { supabase, user, workspaceId } = await getAuthContext();
  const { data: project, error } = await supabase
    .from("projects")
    .insert({
      workspace_id: workspaceId,
      created_by: user.id,
      name,
      project_type: template.projectType,
    })
    .select("id")
    .single();
  if (error?.message.includes("free_projects_limit"))
    redirect("/planos?aviso=limite");
  if (error || !project)
    redirect(
      `/app/new?erro=${encodeURIComponent("Não foi possível criar o projeto. Tente novamente.")}`,
    );
  const graph = template.build(project.id, name);
  try {
    await insertGraph(graph, user.id);
  } catch (error) {
    await supabase.from("projects").delete().eq("id", project.id);
    console.error("Falha ao criar estrutura inicial do projeto", error);
    redirect(
      `/app/new?erro=${encodeURIComponent("O projeto não pôde ser concluído. Tente novamente.")}`,
    );
  }
  revalidatePath("/app");
  redirect(`/app/projects/${project.id}`);
}

export async function archiveProject(formData: FormData) {
  const projectId = String(formData.get("projectId") ?? "");
  const { supabase } = await getAuthContext();
  await supabase
    .from("projects")
    .update({ status: "archived" })
    .eq("id", projectId);
  revalidatePath("/app");
}

export async function deleteProject(formData: FormData) {
  const projectId = String(formData.get("projectId") ?? "");
  const { supabase } = await getAuthContext();
  await supabase.from("projects").delete().eq("id", projectId);
  revalidatePath("/app");
}

export async function duplicateProject(formData: FormData) {
  const sourceId = String(formData.get("projectId") ?? "");
  const { supabase, user, workspaceId } = await getAuthContext();
  const { data: source } = await supabase
    .from("projects")
    .select("name,project_type,viewport")
    .eq("id", sourceId)
    .single();
  if (!source) throw new Error("Projeto original não encontrado.");
  const [nodes, edges] = await Promise.all([
    graphRows(supabase, "project_nodes", sourceId),
    graphRows(supabase, "project_edges", sourceId),
  ]);
  const { data: copy, error: copyError } = await supabase
    .from("projects")
    .insert({
      workspace_id: workspaceId,
      created_by: user.id,
      name: `${source.name} — cópia`,
      project_type: source.project_type,
      viewport: source.viewport,
    })
    .select("id")
    .single();
  if (copyError?.message.includes("free_projects_limit"))
    redirect("/planos?aviso=limite");
  if (!copy) throw new Error("Não foi possível duplicar o projeto.");
  const idMap = new Map(
    (nodes ?? []).map((node) => [node.id, crypto.randomUUID()]),
  );
  const graph: ProjectGraph = {
    format: "mapafacil",
    version: 1,
    project: {
      id: copy.id,
      name: `${source.name} — cópia`,
      projectType: source.project_type,
      viewport: source.viewport as ProjectGraph["project"]["viewport"],
    },
    nodes: (nodes ?? []).map((node) => ({
      id: idMap.get(node.id)!,
      type: node.node_type,
      position: { x: node.position_x, y: node.position_y },
      data: node.data,
      style: node.style,
      draggable: !node.locked,
    })),
    edges: (edges ?? []).map((edge) => ({
      id: crypto.randomUUID(),
      source: idMap.get(edge.source_node_id)!,
      target: idMap.get(edge.target_node_id)!,
      sourceHandle: edge.source_handle,
      targetHandle: edge.target_handle,
      type: canvasStyle(edge),
      label: edge.label,
      data: edge.data,
      style: edge.style,
    })),
  };
  try {
    await insertGraph(graph, user.id);
  } catch (error) {
    await supabase.from("projects").delete().eq("id", copy.id);
    if ((nodes?.length ?? 0) > 50) redirect("/planos?aviso=blocos");
    throw error;
  }
  revalidatePath("/app");
}

export async function saveProjectVersion(
  input: unknown,
): Promise<{ ok: boolean; version?: number; message?: string }> {
  const parsed = projectGraphSchema.safeParse(input);
  if (!parsed.success || parsed.data.project.id === "demo")
    return { ok: false, message: "Este projeto não pode ser versionado." };
  const { supabase, user } = await getAuthContext();
  const { data: latest } = await supabase
    .from("project_versions")
    .select("version_number")
    .eq("project_id", parsed.data.project.id)
    .order("version_number", { ascending: false })
    .limit(1)
    .maybeSingle();
  const version = (latest?.version_number ?? 0) + 1;
  const { error } = await supabase.from("project_versions").insert({
    project_id: parsed.data.project.id,
    version_number: version,
    snapshot: parsed.data,
    created_by: user.id,
    reason: "Versão manual",
  });
  return error
    ? { ok: false, message: "Não foi possível salvar a versão." }
    : { ok: true, version };
}

export async function enableProjectSharing(
  projectId: string,
): Promise<{ ok: boolean; token?: string; message?: string }> {
  const { supabase } = await getAuthContext();
  const { data, error } = await supabase
    .from("projects")
    .update({ is_public: true })
    .eq("id", projectId)
    .select("share_token")
    .single();
  return error || !data
    ? { ok: false, message: "Não foi possível criar o link." }
    : { ok: true, token: data.share_token };
}

export async function saveProjectGraph(
  input: unknown,
): Promise<{ ok: boolean; message?: string }> {
  const result = projectGraphSchema.safeParse(input);
  if (!result.success)
    return { ok: false, message: "O desenho contém dados inválidos." };
  const graph = result.data as ProjectGraph;
  if (graph.project.id === "demo") return { ok: true };
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, message: "Sua sessão expirou." };
  const { error } = await supabase.rpc("replace_map", {
    target: graph.project.id,
    title: graph.project.name,
    view_data: graph.project.viewport,
    blocks: graph.nodes.map((node) => ({
      id: node.id,
      project_id: graph.project.id,
      node_type: node.type,
      position_x: node.position.x,
      position_y: node.position.y,
      width: node.width,
      height: node.height,
      data: node.data,
      style: node.style ?? {},
      z_index: node.zIndex ?? 0,
      locked: node.draggable === false,
      created_by: auth.user!.id,
    })),
    links: graph.edges.map((edge) => ({
      id: edge.id,
      project_id: graph.project.id,
      source_node_id: edge.source,
      target_node_id: edge.target,
      source_handle: edge.sourceHandle,
      target_handle: edge.targetHandle,
      ...storedStyle(edge.type, edge.data),
      label: typeof edge.label === "string" ? edge.label : null,
      style: edge.style ?? {},
      created_by: auth.user!.id,
    })),
  });
  if (error)
    return {
      ok: false,
      message: error.message.includes("free_nodes_limit")
        ? "O plano gratuito permite até 50 blocos por mapa."
        : "Não foi possível salvar o mapa. Tente novamente.",
    };
  revalidatePath("/app");
  return { ok: true };
}

export async function listVersions(projectId: string) {
  const { supabase } = await getAuthContext();
  const { data, error } = await supabase
    .from("project_versions")
    .select("version_number,created_at")
    .eq("project_id", projectId)
    .order("version_number", { ascending: false })
    .limit(50);
  if (error) throw new Error("Histórico indisponível");
  return data ?? [];
}

export async function readVersion(projectId: string, version: number) {
  const { supabase } = await getAuthContext();
  const { data } = await supabase
    .from("project_versions")
    .select("snapshot")
    .eq("project_id", projectId)
    .eq("version_number", version)
    .single();
  const result = projectGraphSchema.safeParse(data?.snapshot);
  if (!result.success || result.data.project.id !== projectId)
    throw new Error("Versão indisponível");
  return result.data as ProjectGraph;
}
