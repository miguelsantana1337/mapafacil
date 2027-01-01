import { PendingSubmit } from "@/components/auth/submit-button";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createProject } from "@/features/projects/actions";
import { projectTemplates } from "@/features/editor/templates";
export default async function NewProjectPage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string; erro?: string }>;
}) {
  const demo = !isSupabaseConfigured();
  const query = await searchParams;
  const selected = query.template ?? "funnel-blank";
  return (
    <main className="simple-page narrow">
      <Link href="/app">
        <ArrowLeft size={17} />
        Voltar
      </Link>
      <span className="eyebrow">NOVO PROJETO</span>
      <h1>Dê forma ao próximo caminho.</h1>
      <p>Você poderá mover, duplicar, conectar e personalizar cada bloco.</p>
      {query.erro ? (
        <div className="form-alert error" role="alert">
          {query.erro}
        </div>
      ) : null}
      <form
        action={demo ? "/app/projects/demo" : createProject}
        className="new-project-form"
      >
        {demo ? (
          <p role="status">
            A demonstração não salva na nuvem. Exporte seu desenho para guardar
            uma cópia.
          </p>
        ) : (
          <label>
            Nome do projeto
            <input
              name="name"
              required
              defaultValue="Minha jornada comercial"
              maxLength={160}
              autoFocus
            />
          </label>
        )}
        <fieldset>
          <legend>Estrutura inicial</legend>
          {projectTemplates.map((template) => (
            <label className="template-choice" key={template.id}>
              <input
                type="radio"
                name="template"
                value={template.id}
                defaultChecked={template.id === selected}
              />
              <span>
                <strong>{template.name}</strong>
                <small>
                  {template.description} · {template.nodeCount}{" "}
                  {template.nodeCount === 1 ? "bloco" : "blocos"}
                </small>
              </span>
            </label>
          ))}
        </fieldset>
        <PendingSubmit
          pendingLabel={demo ? "Abrindo editor…" : "Criando projeto…"}
        >
          {demo ? "Testar no editor" : "Criar projeto"}
        </PendingSubmit>
      </form>
    </main>
  );
}
