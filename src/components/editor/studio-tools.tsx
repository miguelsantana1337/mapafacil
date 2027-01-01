"use client";
import { useState, useRef, useEffect } from "react";
import { useReactFlow } from "@xyflow/react";

import { History, Sparkles, X, Search, Save } from "lucide-react";
import { useEditorStore } from "@/stores/editor-store";
import {
  listVersions,
  readVersion,
  saveProjectVersion,
} from "@/features/projects/actions";
import { getNodeDefinition } from "@/features/editor/node-registry";
import { outline } from "@/features/editor/outline";
import { fromText } from "@/features/editor/layout";
import type { ProjectGraph } from "@/types/project";

type Model = {
  availability: (options: unknown) => Promise<string>;
  create: (options: unknown) => Promise<{
    prompt: (text: string) => Promise<string>;
    destroy: () => void;
  }>;
};
type Version = {
  version_number: number;
  created_at: string;
  snapshot?: ProjectGraph;
};
export function StudioTools({
  mode,
  close,
}: {
  mode: string;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState("");
  const [original, setOriginal] = useState("");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [progress, setProgress] = useState("");
  const busy = Boolean(progress);
  const [loading, setLoading] = useState(false);
  const [versions, setVersions] = useState<Version[]>([]);
  const store = useEditorStore();
  const flow = useReactFlow();
  const demo = store.projectId === "demo";
  useEffect(() => {
    if (mode) dialog.current?.showModal();
    else dialog.current?.close();
    if (mode !== "history" || demo) return;
    let live = true;
    const timer = setTimeout(() => {
      if (live) setLoading(true);
    }, 100);
    listVersions(store.projectId)
      .then((rows) => {
        if (live) setVersions(rows);
      })
      .catch(() => {
        if (live) setError("Não foi possível abrir o histórico.");
      })
      .finally(() => {
        clearTimeout(timer);
        if (live) setLoading(false);
      });
    return () => {
      clearTimeout(timer);
      live = false;
    };
  }, [mode, demo, store.projectId]);
  async function run(label: string, action: () => Promise<void>) {
    setError("");
    setProgress(label);
    try {
      await action();
    } catch {
      setError(
        "Não foi possível concluir. Verifique sua conexão e tente de novo.",
      );
    } finally {
      setProgress("");
    }
  }
  async function save() {
    const snapshot = structuredClone(store.exportGraph());
    const version = demo
      ? (versions[0]?.version_number ?? 0) + 1
      : (await saveProjectVersion(snapshot)).version;
    if (!version) throw Error();
    setVersions((prev) =>
      [
        {
          version_number: version,
          created_at: new Date().toISOString(),
          snapshot,
        },
        ...prev,
      ].slice(0, 50),
    );
  }
  async function restore(row: Version) {
    if (
      !confirm(
        "Restaurar esta versão? O estado atual será guardado antes da troca.",
      )
    )
      return;
    const graph =
      row.snapshot ?? (await readVersion(store.projectId, row.version_number));
    await save();
    store.importGraph(graph);
    finish();
  }
  function finish() {
    close();
    requestAnimationFrame(() => flow.fitView({ padding: 0.2, maxZoom: 1 }));
  }
  async function suggest() {
    const model = (window as Window & { LanguageModel?: Model }).LanguageModel;
    const options = {
      expectedInputs: [{ type: "text", languages: ["pt"] }],
      expectedOutputs: [{ type: "text", languages: ["pt"] }],
    };
    try {
      if (!model || (await model.availability(options)) !== "available")
        throw Error();
      const session = await model.create(options);
      try {
        const reply = await session.prompt(
          "Escreva apenas um roteiro em português com uma ideia central na primeira linha, tópicos nas seguintes e subtópicos recuados com dois espaços. Até 20 linhas sem marcadores. Tema: " +
            text,
        );
        setOriginal(text);
        setText(reply.split("\n").slice(0, 60).join("\n").slice(0, 5000));
      } finally {
        session.destroy();
      }
    } catch {
      setError(
        "IA local indisponível neste navegador. Você pode montar o mapa com uma linha por tópico.",
      );
    }
  }
  const matches =
    mode === "find"
      ? store.nodes.filter((n) =>
          (n.data.title + " " + (n.data.description ?? ""))
            .toLocaleLowerCase("pt-BR")
            .includes(query.trim().toLocaleLowerCase("pt-BR")),
        )
      : [];
  return (
    <dialog
      aria-label={
        mode === "find"
          ? "Buscar no mapa"
          : mode === "history"
            ? "Histórico de versões"
            : "Criar com texto"
      }
      className="studio-dialog"
      ref={dialog}
      onClose={() => setError("")}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <header>
        <strong>
          {mode === "history" ? (
            <>
              <History />
              Histórico de versões
            </>
          ) : mode === "find" ? (
            <>
              <Search />
              Buscar no mapa
            </>
          ) : (
            <>
              <Sparkles />
              Criar com texto
            </>
          )}
        </strong>
        <button disabled={busy} aria-label="Fechar" onClick={close}>
          <X />
        </button>
      </header>
      {busy && (
        <div role="status" className="mf-progress">
          <i className="mf-spinner" />
          {progress}
        </div>
      )}
      {mode === "history" ? (
        <>
          <p>
            {demo
              ? "Na demonstração, as versões duram até você sair do editor."
              : "Acesse as últimas 50 versões manuais deste projeto."}
          </p>
          <button
            className="primary"
            disabled={busy || loading}
            onClick={() => run("Guardando versão…", save)}
          >
            <Save size={17} />
            Guardar versão
          </button>
          {loading ? (
            <p className="mf-progress" role="status">
              <i className="mf-spinner" />
              Carregando histórico…
            </p>
          ) : (
            !versions.length && !error && <p>Você ainda não guardou versões.</p>
          )}
          {versions.map((row) => (
            <button
              key={row.version_number}
              disabled={busy || loading}
              onClick={() => run("Restaurando versão…", () => restore(row))}
            >
              Restaurar v{row.version_number} ·{" "}
              {new Date(row.created_at).toLocaleString("pt-BR")}
            </button>
          ))}
        </>
      ) : mode === "find" ? (
        <>
          <input
            aria-label="Buscar no mapa"
            placeholder="Título ou descrição"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <p role="status">
            {matches.length
              ? "Toque em um bloco para localizá-lo."
              : "Nenhum bloco encontrado. Tente outra busca."}
          </p>
          {matches.map((n) => (
            <button
              key={n.id}
              className="map-result"
              onClick={() => {
                store.selectNode(n.id);
                store.onNodesChange(
                  store.nodes.map((node) => ({
                    id: node.id,
                    type: "select",
                    selected: node.id === n.id,
                  })),
                );
                flow.fitView({ nodes: [n], maxZoom: 1.2, duration: 280 });
                setQuery("");
                close();
              }}
            >
              <i
                aria-hidden
                style={{ backgroundColor: n.data.color || "#1168db" }}
              />
              <span>
                {n.data.title}
                <small>{getNodeDefinition(n.type).label}</small>
              </span>
            </button>
          ))}
        </>
      ) : (
        <>
          <p>
            {store.projectType === "mindmap"
              ? "A primeira linha vira a ideia central. Use espaços para recuar subtópicos."
              : "Cada linha vira uma etapa do funil."}{" "}
            O novo desenho será adicionado ao mapa atual.
          </p>
          <textarea
            disabled={busy}
            aria-label="Roteiro"
            rows={7}
            value={text}
            maxLength={5000}
            placeholder={"Minha ideia\nPúblico\n  Entrevistas\nPróximas ações"}
            onChange={(e) => setText(e.target.value)}
          />
          <p>
            Até 60 linhas de 240 caracteres. A sugestão usa a IA do navegador
            quando disponível.
          </p>
          <button
            disabled={busy || !text.trim()}
            onClick={() => {
              const result = outline(text, store.projectType);
              if (result === text)
                return setError(
                  "Escreva pelo menos duas frases separadas por ponto ou ponto e vírgula.",
                );
              setError("");
              setOriginal(text);
              setText(result);
            }}
          >
            Organizar parágrafos em tópicos
          </button>
          {original && (
            <button
              disabled={busy}
              onClick={() => {
                setText(original);
                setOriginal("");
                setError("");
              }}
            >
              Voltar ao texto anterior
            </button>
          )}
          <button
            disabled={busy || !text.trim()}
            onClick={() => run("Organizando o texto…", suggest)}
          >
            Sugerir tópicos com IA local
          </button>
          <button
            className="primary"
            disabled={busy || !text.trim()}
            onClick={() => {
              if (
                text.split("\n").length > 60 ||
                text.split("\n").some((line) => line.trim().length > 240)
              )
                return setError("Reduza o roteiro para os limites indicados.");
              const graph = fromText(text, store.projectType);
              if (!graph.nodes.length) return;
              const offset =
                Math.max(
                  0,
                  ...store.nodes.map(
                    (n) => n.position.y + (n.measured?.height ?? 100),
                  ),
                ) +
                100 -
                Math.min(...graph.nodes.map((n) => n.position.y));
              store.replaceDrawing(
                [
                  ...store.nodes,
                  ...graph.nodes.map((n) => ({
                    ...n,
                    position: { ...n.position, y: n.position.y + offset },
                  })),
                ],
                [...store.edges, ...graph.edges],
              );
              setOriginal("");
              setText("");
              finish();
            }}
          >
            Adicionar ao mapa
          </button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </dialog>
  );
}
