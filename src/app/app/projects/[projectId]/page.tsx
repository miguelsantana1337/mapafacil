import { EditorCanvas } from "@/components/editor/editor-canvas";
import { getTemplate } from "@/features/editor/templates";
import { loadProjectGraph } from "@/features/projects/queries";
import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";

export default async function ProjectPage({
  params,
  searchParams,
}: {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<{ template?: string }>;
}) {
  const { projectId } = await params;
  const query = await searchParams;
  if (projectId === "demo") {
    const template = getTemplate(query.template ?? "consulting");
    return (
      <EditorCanvas initialGraph={template.build(projectId, template.name)} />
    );
  }
  const snapshot = await loadProjectGraph(await createClient(), projectId);
  if (!snapshot) notFound();
  return (
    <EditorCanvas initialGraph={snapshot.graph} revision={snapshot.revision} />
  );
}
