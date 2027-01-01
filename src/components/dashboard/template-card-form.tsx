import { PendingSubmit } from "@/components/auth/submit-button";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createProject } from "@/features/projects/actions";
import type { ProjectTemplate } from "@/features/editor/templates";

export function TemplateCardForm({ template }: { template: ProjectTemplate }) {
  const demo = !isSupabaseConfigured();
  const { nodes, edges } = template.build("preview", template.name);
  const xs = nodes.map((n) => n.position.x);
  const ys = nodes.map((n) => n.position.y);
  const minX = Math.min(...xs),
    minY = Math.min(...ys);
  const width = Math.max(...xs) - minX;
  const height = Math.max(...ys) - minY;
  const points = new Map(
    nodes.map((n) => [
      n.id,
      {
        x: width ? 20 + (140 * (n.position.x - minX)) / width : 90,
        y: height ? 10 + (64 * (n.position.y - minY)) / height : 42,
      },
    ]),
  );
  return (
    <form
      action={demo ? "/app/projects/demo" : createProject}
      className="template-card template-create-card"
    >
      <input type="hidden" name="template" value={template.id} />
      {!demo && <input type="hidden" name="name" value={template.name} />}
      <PendingSubmit
        pendingLabel={demo ? "Abrindo modelo…" : "Criando projeto…"}
        label={
          demo
            ? `Testar ${template.name}`
            : `Criar projeto com o modelo ${template.name}`
        }
      >
        <div className={`template-art template-art--${template.projectType}`}>
          <svg width="100%" height="80" viewBox="0 0 180 84" aria-hidden="true">
            {edges.map((edge) => {
              const start = points.get(edge.source)!;
              const end = points.get(edge.target)!;
              return (
                <line
                  key={edge.id}
                  x1={start.x}
                  y1={start.y}
                  x2={end.x}
                  y2={end.y}
                  stroke="#92aaca"
                  strokeWidth="1.6"
                />
              );
            })}
            {nodes.map((node) => {
              const point = points.get(node.id)!;
              return (
                <g key={node.id} transform={`translate(${point.x} ${point.y})`}>
                  <rect
                    x="-17"
                    y="-7"
                    width="34"
                    height="14"
                    fill="white"
                    rx="4"
                    stroke={node.data.color}
                  />
                  <circle cx="-10" r="3" fill={node.data.color} />
                  <path d="M-4 0H11" stroke="#a4b6cf" strokeWidth="2" />
                </g>
              );
            })}
          </svg>
          <small>
            {nodes.length} {nodes.length === 1 ? "bloco" : "blocos"}
          </small>
        </div>
        <strong>{template.name}</strong>
        <span>{template.description}</span>
        <small>{demo ? "Testar modelo" : "Usar este modelo"}</small>
      </PendingSubmit>
    </form>
  );
}
