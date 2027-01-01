"use client";

import { PendingSubmit } from "@/components/auth/submit-button";
import Link from "next/link";
import {
  Archive,
  Copy,
  MoreHorizontal,
  Search,
  Trash2,
  Waypoints,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  archiveProject,
  deleteProject,
  duplicateProject,
} from "@/features/projects/actions";

export type ProjectSummary = {
  id: string;
  name: string;
  project_type: "mindmap" | "funnel";
  updated_at: string;
  node_count: number;
};

export function ProjectDashboard({ projects }: { projects: ProjectSummary[] }) {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("all");
  const [sort, setSort] = useState("recent");
  const filtered = useMemo(
    () =>
      projects
        .filter(
          (project) =>
            (kind === "all" || project.project_type === kind) &&
            project.name
              .toLocaleLowerCase("pt-BR")
              .includes(query.trim().toLocaleLowerCase("pt-BR")),
        )
        .sort((a, b) =>
          sort === "name"
            ? a.name.localeCompare(b.name, "pt-BR")
            : Date.parse(b.updated_at) - Date.parse(a.updated_at),
        ),
    [projects, query, kind, sort],
  );

  return (
    <>
      <div className="project-filters">
        <label className="dashboard-search">
          <Search size={17} />
          <span className="sr-only">Buscar projetos</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar por nome"
            type="search"
          />
        </label>
        <select
          aria-label="Tipo de projeto"
          value={kind}
          onChange={(e) => setKind(e.target.value)}
        >
          <option value="all">Todos os tipos</option>
          <option value="mindmap">Mapas mentais</option>
          <option value="funnel">Funis</option>
        </select>
        <select
          aria-label="Ordenar por"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="recent">Mais recentes</option>
          <option value="name">Nome (A–Z)</option>
        </select>
      </div>
      <div className="dashboard-section-heading">
        <h2>Projetos</h2>
        <span>
          {filtered.length} {filtered.length === 1 ? "projeto" : "projetos"}
        </span>
      </div>
      {filtered.length ? (
        <div className="template-grid">
          {filtered.map((project) => (
            <article className="template-card project-card" key={project.id}>
              <Link
                href={`/app/projects/${project.id}`}
                className="project-card__link"
              >
                <div
                  className={`template-art template-art--${project.project_type}`}
                >
                  <Waypoints size={32} />
                  <small>
                    {project.node_count}{" "}
                    {project.node_count === 1 ? "bloco" : "blocos"}
                  </small>
                </div>
                <strong>{project.name}</strong>
                <span>
                  Atualizado em{" "}
                  {new Intl.DateTimeFormat("pt-BR", {
                    dateStyle: "medium",
                  }).format(new Date(project.updated_at))}
                </span>
                <small>
                  {project.project_type === "funnel"
                    ? "Funil visual"
                    : "Mapa mental"}
                </small>
              </Link>
              <details className="project-menu">
                <summary aria-label={`Ações de ${project.name}`}>
                  <MoreHorizontal size={18} />
                </summary>
                <div>
                  <form action={duplicateProject}>
                    <input type="hidden" name="projectId" value={project.id} />
                    <PendingSubmit pendingLabel="Duplicando…">
                      <Copy size={15} />
                      Duplicar
                    </PendingSubmit>
                  </form>
                  <form action={archiveProject}>
                    <input type="hidden" name="projectId" value={project.id} />
                    <PendingSubmit pendingLabel="Arquivando…">
                      <Archive size={15} />
                      Arquivar
                    </PendingSubmit>
                  </form>
                  <form
                    action={deleteProject}
                    onSubmit={(event) => {
                      if (
                        !confirm(`Excluir “${project.name}” permanentemente?`)
                      )
                        event.preventDefault();
                    }}
                  >
                    <input type="hidden" name="projectId" value={project.id} />
                    <PendingSubmit pendingLabel="Excluindo…" className="danger">
                      <Trash2 size={15} />
                      Excluir
                    </PendingSubmit>
                  </form>
                </div>
              </details>
            </article>
          ))}
        </div>
      ) : (
        <div className="dashboard-empty">
          <Waypoints size={32} />
          <strong>Nenhum projeto encontrado</strong>
          <span>
            {query
              ? "Tente buscar por outro nome."
              : "Tente outro tipo de projeto."}
          </span>
          <button
            onClick={() => {
              setKind("all");
              setQuery("");
            }}
          >
            Limpar filtros
          </button>
        </div>
      )}
    </>
  );
}
