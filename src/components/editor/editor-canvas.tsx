"use client";

import { elementId } from "@/features/editor/element-id";
import "@xyflow/react/dist/style.css";
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type NodeTypes,
} from "@xyflow/react";
import {
  AlignHorizontalSpaceAround,
  AlignVerticalSpaceAround,
  ArrowLeft,
  Copy,
  Download,
  Expand,
  FileJson,
  HelpCircle,
  ImageDown,
  Library,
  Redo2,
  Share2,
  Undo2,
  Upload,
} from "lucide-react";
import Link from "next/link";
import {
  useLayoutEffect,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import { JourneyNode } from "./journey-node";
import { NodeLibrary } from "./node-library";
import { PropertiesPanel } from "./properties-panel";
import { useEditorStore } from "@/stores/editor-store";
import type {
  CanvasNode,
  ProjectGraph,
  ProjectNodeType,
} from "@/types/project";
import {
  enableProjectSharing,
  saveProjectGraph,
} from "@/features/projects/actions";
import { StudioTools } from "./studio-tools";
import { organize } from "@/features/editor/layout";
import { createCanvasNode } from "@/features/editor/templates";
import {
  Presentation,
  Plus,
  Search,
  History,
  Network,
  Sparkles,
  Pencil,
  Link2,
  Ellipsis,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import "./studio.css";
import { projectGraphSchema } from "@/features/editor/graph-schema";
import { toCanvas } from "html-to-image";

const nodeTypes: NodeTypes = new Proxy(
  {},
  { get: () => JourneyNode },
) as NodeTypes;

function Canvas({
  initialGraph,
  pro = false,
}: {
  initialGraph: ProjectGraph;
  pro?: boolean;
}) {
  const wrapper = useRef<HTMLDivElement>(null);
  const flow = useReactFlow<CanvasNode>();
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [rename, setRename] = useState("");
  const [mode, setMode] = useState("");
  const [editing, setEditing] = useState(false);
  const [connecting, setConnecting] = useState("");
  const [slide, setSlide] = useState<number | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const store = useEditorStore();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (mode || (rename && rename === store.selectedNodeId)) return;
      if (slide !== null) {
        if (event.key === "Escape") present(null);
        if (event.key === "ArrowRight") present(slide + 1);
        if (event.key === "ArrowLeft") present(slide - 1);
        return;
      }
      if (event.key === "Escape") {
        setEditing(false);
        setLibraryOpen(false);
        setConnecting("");
        setHelpOpen(false);
      }
      if (helpOpen) return;
      if (
        (event.target as HTMLElement).matches(
          "input,textarea,select,[contenteditable=true]",
        )
      )
        return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "f") {
        event.preventDefault();
        setMode("find");
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) store.redo();
        else store.undo();
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "c") {
        event.preventDefault();
        store.copySelected();
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "v") {
        event.preventDefault();
        store.pasteClipboard();
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "d") {
        event.preventDefault();
        store.duplicateSelected();
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "a") {
        event.preventDefault();
        store.selectAll();
      }
      if (selected && event.key === "F2") {
        event.preventDefault();
        renameBlock(selected.id);
      }
      if (
        selected &&
        event.key === "Enter" &&
        (event.metaKey || event.ctrlKey)
      ) {
        event.preventDefault();
        branch();
      }
      if (event.key === "?") setHelpOpen(true);
      if (["Backspace", "Delete"].includes(event.key)) store.deleteSelected();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const saving = useRef(false);
  useEffect(() => {
    if (
      store.projectId === "demo" ||
      !store.projectId ||
      store.saveStatus !== "dirty" ||
      saving.current
    )
      return;
    const timer = setTimeout(async () => {
      saving.current = true;
      store.markSaving();
      try {
        const result = await saveProjectGraph(store.exportGraph());
        const current = useEditorStore.getState();
        if (
          current.projectId === store.projectId &&
          current.saveStatus === "saving"
        ) {
          if (result.ok) store.markSaved();
          else {
            store.markError();
            toast.error(result.message);
          }
        }
      } catch {
        if (useEditorStore.getState().saveStatus === "saving")
          store.markError();
      } finally {
        saving.current = false;
        const current = useEditorStore.getState();
        if (current.saveStatus === "dirty")
          current.setProjectName(current.projectName);
      }
    }, 550);
    return () => clearTimeout(timer);
  }, [store]);
  useEffect(() => {
    if (
      store.projectId === "demo" ||
      !["saving", "dirty", "error"].includes(store.saveStatus)
    )
      return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [store.saveStatus, store.projectId]);
  const selected = store.nodes.find((n) => n.id === store.selectedNodeId);
  function fit() {
    requestAnimationFrame(() =>
      flow.fitView({ padding: 0.2, maxZoom: 1, duration: 260 }),
    );
  }
  function present(index: number | null) {
    setEditing(false);
    setLibraryOpen(false);
    setConnecting("");
    if (index === null) {
      setSlide(null);
      fit();
      return;
    }
    const node = store.nodes[index];
    if (!node) return;
    setRename("");
    setSlide(index);
    requestAnimationFrame(() =>
      flow.fitView({
        nodes: [node],
        maxZoom: 1.65,
        padding: 0.32,
        duration: 300,
      }),
    );
  }
  function renameBlock(id: string) {
    if (slide !== null) return;
    store.selectNode(id);
    setEditing(false);
    setRename(id);
  }
  function branch() {
    if (!selected) return;
    const pos = { x: selected.position.x + 340, y: selected.position.y };
    while (
      store.nodes.some(
        (n) =>
          Math.abs(n.position.x - pos.x) < 265 &&
          Math.abs(n.position.y - pos.y) < 105,
      )
    )
      pos.y += 120;
    const child = createCanvasNode(
      store.projectType === "mindmap" ? "topic" : "custom",
      pos,
    );
    child.selected = true;
    store.replaceDrawing(
      [...store.nodes.map((n) => ({ ...n, selected: false })), child],
      [
        ...store.edges,
        {
          id: elementId(),
          source: selected.id,
          target: child.id,
          type: "default",
          style: { stroke: "#7290b7", strokeWidth: 2 },
        },
      ],
    );
    store.selectNode(child.id);
    setEditing(true);
    const mobile = window.matchMedia("(max-width:800px)").matches;
    if (!mobile)
      requestAnimationFrame(() =>
        document
          .querySelector<HTMLInputElement>(".properties-scroll input")
          ?.select(),
      );
    flow.setCenter(
      pos.x + 100,
      pos.y + (mobile ? window.innerHeight * 0.28 : 40),
      { zoom: 1 },
    );
  }

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      const type = event.dataTransfer.getData(
        "application/mapafacil-node",
      ) as ProjectNodeType;
      if (!type || !wrapper.current) return;
      store.addNode(
        type,
        flow.screenToFlowPosition({ x: event.clientX, y: event.clientY }),
      );
    },
    [flow, store],
  );

  const exportJson = () => {
    const graph = store.exportGraph();
    const blob = new Blob([JSON.stringify(graph, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${graph.project.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.mapafacil.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    toast.success("Projeto exportado");
  };

  const exportPng = async (print = false) => {
    const element = wrapper.current?.querySelector(
      ".react-flow__viewport",
    ) as HTMLElement | null;
    if (!element) return;
    try {
      const bounds = flow.getNodesBounds(store.nodes);
      if (!store.nodes.length)
        return toast.error("Adicione um bloco antes de exportar.");
      const width = bounds.width + 160,
        height = bounds.height + 160;
      const canvas = await toCanvas(element, {
        backgroundColor: "#f8fbfe",
        width,
        height,
        pixelRatio: Math.min(pro ? 3 : 1, 8000 / Math.max(width, height)),
        style: {
          transform:
            "translate(" + (80 - bounds.x) + "px," + (80 - bounds.y) + "px)",
        },
        filter: (node) => !node.classList?.contains("react-flow__handle"),
      });
      if (!pro) {
        const context = canvas.getContext("2d");
        if (!context) throw Error();
        context.fillStyle = "#0b68d7";
        context.textAlign = "right";
        context.font = "bold 14px sans-serif";
        context.fillText(
          "Criado com Mapa Fácil",
          canvas.width - 22,
          canvas.height - 22,
        );
      }
      const url = canvas.toDataURL();
      if (print) {
        const sheet = document.createElement("img");
        sheet.src = url;
        sheet.className = "print-map";
        await sheet.decode();
        document.body.appendChild(sheet);
        window.addEventListener("afterprint", () => sheet.remove(), {
          once: true,
        });
        window.print();
        return;
      }
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${store.projectName}.png`;
      anchor.click();
      toast.success("Imagem exportada");
    } catch {
      toast.error("Não foi possível gerar a imagem.");
    }
  };

  const importJson = async (file?: File) => {
    if (!file) return;
    try {
      const parsed = projectGraphSchema.safeParse(
        JSON.parse(await file.text()),
      );
      if (!parsed.success) throw new Error();
      const graph = parsed.data as ProjectGraph;
      if (graph.project.projectType !== store.projectType)
        return toast.error("Abra um projeto do mesmo tipo para importar.");
      if (!confirm("Substituir o desenho atual pelo arquivo?")) return;
      const ids = new Map(graph.nodes.map((n) => [n.id, elementId()]));
      store.replaceDrawing(
        graph.nodes.map((n) => ({ ...n, id: ids.get(n.id)! })),
        graph.edges.map((e) => ({
          ...e,
          id: elementId(),
          source: ids.get(e.source)!,
          target: ids.get(e.target)!,
        })),
      );
      fit();
      toast.success("Desenho importado");
    } catch {
      toast.error("Arquivo inválido. Use um JSON exportado pelo Mapa Fácil.");
    }
  };

  const shareProject = async () => {
    const result = await enableProjectSharing(store.projectId);
    if (!result.ok || !result.token) return toast.error(result.message);
    const url = `${window.location.origin}/share/${result.token}`;
    await navigator.clipboard.writeText(url);
    toast.success("Link somente leitura copiado");
  };

  const demo = initialGraph.project.id === "demo";
  function insertBlock(type: ProjectNodeType) {
    const bounds = wrapper.current?.getBoundingClientRect();
    if (!bounds) return;
    const center = flow.screenToFlowPosition({
      x: bounds.left + bounds.width / 2,
      y: bounds.top + bounds.height / 2,
    });
    const position = { x: center.x - 100, y: center.y - 35 };
    while (
      store.nodes.some(
        (node) =>
          Math.abs(node.position.x - position.x) < 205 &&
          Math.abs(node.position.y - position.y) < 95,
      )
    ) {
      position.y += 105;
    }
    setEditing(false);
    store.addNode(type, position);
    setLibraryOpen(false);
    flow.setCenter(position.x + 100, position.y + 35, {
      zoom: Math.max(flow.getZoom(), 0.8),
    });
  }

  const status = {
    idle: "Pronto",
    dirty: "Alterações locais",
    saving: "Salvando…",
    saved: "Salvo",
    error: "Falha ao salvar",
  }[store.saveStatus];

  return (
    <main
      className={`editor-shell studio ${editing ? "editing" : ""} ${slide !== null ? "presenting" : ""}`}
    >
      <header className="editor-topbar">
        <div className="editor-topbar__left">
          <Link
            href={demo ? "/" : "/app"}
            aria-label="Voltar"
            onClick={(e) => {
              if (
                !demo &&
                ["dirty", "saving", "error"].includes(store.saveStatus) &&
                !confirm("Há alterações sem salvar. Sair mesmo assim?")
              )
                e.preventDefault();
            }}
          >
            <ArrowLeft size={19} />
          </Link>
          <div className="studio-name">
            <input
              maxLength={160}
              value={store.projectName}
              onChange={(e) => store.setProjectName(e.target.value)}
              aria-label="Nome do projeto"
            />
            {!demo && store.saveStatus === "error" ? (
              <button onClick={() => store.setProjectName(store.projectName)}>
                Tentar salvar
              </button>
            ) : (
              <small>{demo ? "Demo · sem salvar" : status}</small>
            )}
          </div>
        </div>
        <div className="editor-topbar__center">
          <button
            disabled={store.historyIndex <= 0}
            onClick={store.undo}
            aria-label="Desfazer"
          >
            <Undo2 size={18} />
          </button>
          <button
            disabled={store.historyIndex >= store.history.length - 1}
            onClick={store.redo}
            aria-label="Refazer"
          >
            <Redo2 size={18} />
          </button>
          <button
            onClick={() => setMode("find")}
            aria-label="Buscar bloco no mapa"
          >
            <Search size={18} />
          </button>
        </div>
        <div className="editor-topbar__right">
          <button
            className="wide-action"
            onClick={() => setMode("history")}
            title="Histórico"
          >
            <History size={18} />
            Versões
          </button>
          <button
            className="play"
            disabled={!store.nodes.length}
            onClick={() => present(0)}
            aria-label="Apresentar"
          >
            <Presentation size={18} />
            <span>Apresentar</span>
          </button>
          <details className="export-menu">
            <summary aria-label="Mais opções">
              <Ellipsis size={21} />
            </summary>
            <div
              onClick={(e) =>
                e.currentTarget.closest("details")?.removeAttribute("open")
              }
            >
              <button onClick={() => setMode("history")}>
                <History size={16} />
                Histórico
              </button>
              <button onClick={() => setMode("find")}>
                <Search size={16} />
                Buscar no mapa
              </button>
              <button onClick={() => fileInput.current?.click()}>
                <Upload size={16} />
                Importar JSON
              </button>
              <button onClick={() => exportPng()}>
                <ImageDown size={16} />
                Imagem PNG
              </button>
              <button onClick={exportJson}>
                <FileJson size={16} />
                Projeto JSON
              </button>
              <button
                onClick={() =>
                  pro
                    ? exportPng(true)
                    : window.open("/planos", "_blank", "noopener")
                }
              >
                <Download size={16} />
                Imprimir / PDF {!pro && "· Pro"}
              </button>
              {!demo && (
                <button onClick={shareProject}>
                  <Share2 size={16} />
                  Compartilhar
                </button>
              )}
              <button onClick={() => setHelpOpen(true)}>
                <HelpCircle size={16} />
                Atalhos
              </button>
            </div>
          </details>
        </div>
      </header>
      <div className="editor-workspace">
        {libraryOpen && (
          <button
            aria-label="Cancelar"
            className="sheet-dismiss"
            onClick={() => setLibraryOpen(false)}
          />
        )}
        <div className={libraryOpen ? "library-wrap is-open" : "library-wrap"}>
          <NodeLibrary
            onAdd={insertBlock}
            onClose={() => setLibraryOpen(false)}
          />
        </div>
        <div
          ref={wrapper}
          className="flow-wrap"
          onDrop={onDrop}
          onDragOver={(event) => {
            event.preventDefault();
            event.dataTransfer.dropEffect = "move";
          }}
        >
          <ReactFlow
            nodes={store.nodes}
            edges={store.edges}
            nodeTypes={nodeTypes}
            onNodesChange={store.onNodesChange}
            onEdgesChange={store.onEdgesChange}
            isValidConnection={(link) => link.source !== link.target}
            onConnect={store.onConnect}
            nodesDraggable={slide === null}
            nodesConnectable={slide === null}
            elementsSelectable={slide === null}
            onNodeClick={(_, node) => {
              setRename("");
              if (slide !== null) return;
              if (connecting) {
                if (connecting !== node.id)
                  store.onConnect({
                    source: connecting,
                    target: node.id,
                    sourceHandle: null,
                    targetHandle: null,
                  });
                store.selectNode(node.id);
                setConnecting("");
                return;
              }
              store.selectNode(node.id);
              setEditing(false);
              if (
                window.matchMedia("(max-width:800px)").matches &&
                flow.getZoom() < 0.9
              ) {
                flow.fitView({
                  nodes: [node],
                  maxZoom: 1.15,
                  padding: 0.24,
                  duration: 230,
                });
              }
            }}
            onNodeDoubleClick={(_, node) => renameBlock(node.id)}
            zoomOnDoubleClick={false}
            onEdgeClick={(_, edge) => {
              setRename("");
              store.selectEdge(edge.id);
              setEditing(true);
            }}
            onPaneClick={() => {
              setRename("");
              store.selectNode(null);
              setConnecting("");
              setEditing(false);
            }}
            snapToGrid
            snapGrid={[12, 12]}
            onNodeDragStop={store.commitSnapshot}
            onMoveEnd={(event, viewport) => {
              if (event && slide === null) store.setViewport(viewport);
            }}
            defaultViewport={initialGraph.project.viewport}
            fitView={
              demo ||
              (initialGraph.project.viewport.x === 0 &&
                initialGraph.project.viewport.y === 0)
            }
            fitViewOptions={{ padding: 0.28, maxZoom: 1 }}
            minZoom={0.2}
            maxZoom={2.4}
            deleteKeyCode={null}
            selectionOnDrag
            multiSelectionKeyCode="Shift"
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={20}
              size={1.2}
              color="#c8d6e7"
            />
            <MiniMap
              pannable
              zoomable
              nodeColor={(node) => String(node.data?.color ?? "#0b68d7")}
              maskColor="rgba(240,246,252,.72)"
            />
            <Controls showInteractive={false} />
          </ReactFlow>
          {selected && rename === selected.id && (
            <form
              className="rename"
              onSubmit={(event) => {
                event.preventDefault();
                const title = String(
                  new FormData(event.currentTarget).get("title") ?? "",
                ).trim();
                if (title) store.updateNode(selected.id, { title });
                setRename("");
              }}
            >
              <input
                name="title"
                defaultValue={selected.data.title}
                required
                maxLength={240}
                aria-label="Renomear bloco"
                ref={(input) => {
                  if (input && document.activeElement !== input) {
                    input.focus();
                    input.select();
                  }
                }}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setRename("");
                }}
              />
              <button>Confirmar</button>
              <button
                type="button"
                aria-label="Cancelar edição"
                onClick={() => setRename("")}
              >
                <X size={17} />
              </button>
            </form>
          )}
          {slide !== null ? (
            <nav className="slides">
              <button
                aria-label="Anterior"
                disabled={!slide}
                onClick={() => present(slide - 1)}
              >
                <ChevronLeft />
              </button>
              {slide + 1} / {store.nodes.length}
              <button
                aria-label="Próximo"
                disabled={slide === store.nodes.length - 1}
                onClick={() => present(slide + 1)}
              >
                <ChevronRight />
              </button>
              <button
                aria-label="Sair da apresentação"
                onClick={() => present(null)}
              >
                <X />
              </button>
            </nav>
          ) : (
            <>
              {connecting ? (
                <button
                  className="connect-tip"
                  onClick={() => setConnecting("")}
                >
                  Toque no destino · Cancelar
                </button>
              ) : (
                !rename &&
                selected && (
                  <nav className="node-actions">
                    <button
                      onClick={() => {
                        setEditing(true);
                        requestAnimationFrame(() =>
                          document
                            .querySelector<HTMLInputElement>(
                              ".properties-scroll input",
                            )
                            ?.focus(),
                        );
                      }}
                    >
                      <Pencil />
                      Editar
                    </button>
                    <button onClick={branch}>
                      <Plus />
                      Ramo
                    </button>
                    <button
                      onClick={() => {
                        setEditing(false);
                        setConnecting(selected.id);
                        if (window.matchMedia("(max-width:800px)").matches)
                          fit();
                      }}
                    >
                      <Link2 />
                      Conectar
                    </button>
                    <button onClick={store.duplicateSelected}>
                      <Copy />
                      Duplicar
                    </button>
                  </nav>
                )
              )}
              <nav
                className="canvas-command-rail"
                aria-label="Comandos do canvas"
              >
                <button
                  className="mobile-library"
                  onClick={() => {
                    setEditing(false);
                    setLibraryOpen(true);
                  }}
                >
                  <Library />
                  Blocos
                </button>
                <button
                  aria-label="Criar com texto"
                  onClick={() => setMode("text")}
                >
                  <Sparkles />
                  Texto
                </button>
                <button
                  onClick={() => {
                    store.replaceDrawing(
                      organize(store.nodes, store.edges),
                      store.edges,
                    );
                    fit();
                  }}
                >
                  <Network />
                  Organizar
                </button>
                {store.nodes.filter((n) => n.selected).length > 1 && (
                  <>
                    <button
                      title="Alinhar horizontalmente"
                      onClick={() => store.alignSelected("horizontal")}
                    >
                      <AlignHorizontalSpaceAround />
                    </button>
                    <button
                      title="Alinhar verticalmente"
                      onClick={() => store.alignSelected("vertical")}
                    >
                      <AlignVerticalSpaceAround />
                    </button>
                  </>
                )}
                <button onClick={fit} aria-label="Enquadrar mapa">
                  <Expand />
                  Ajustar
                </button>
              </nav>
            </>
          )}
          <input
            ref={fileInput}
            className="sr-only"
            type="file"
            accept="application/json,.json"
            onChange={(event) => importJson(event.target.files?.[0])}
          />
          {!store.nodes.length ? (
            <div className="canvas-empty">
              <strong>Comece adicionando um bloco</strong>
              <span>Selecione um item em Blocos.</span>
            </div>
          ) : null}
        </div>
        {editing && (selected || store.selectedEdgeId) && (
          <button
            className="sheet-dismiss"
            aria-label="Dispensar propriedades"
            onClick={() => setEditing(false)}
          />
        )}
        <PropertiesPanel />
      </div>
      <StudioTools mode={mode} close={() => setMode("")} />
      {helpOpen ? (
        <div className="modal-backdrop" onClick={() => setHelpOpen(false)}>
          <section
            className="shortcut-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <button className="modal-close" onClick={() => setHelpOpen(false)}>
              ×
            </button>
            <span className="eyebrow">ATALHOS</span>
            <h2>Atalhos do editor</h2>
            <dl>
              <div>
                <dt>F2 ou duplo clique</dt>
                <dd>Renomear bloco</dd>
              </div>
              <div>
                <dt>⌘/Ctrl + Enter</dt>
                <dd>Criar ramo</dd>
              </div>
              <div>
                <dt>⌘/Ctrl + F</dt>
                <dd>Buscar no mapa</dd>
              </div>
              <div>
                <dt>⌘/Ctrl + C / V</dt>
                <dd>Copiar e colar seleção</dd>
              </div>
              <div>
                <dt>⌘/Ctrl + D</dt>
                <dd>Duplicar blocos</dd>
              </div>
              <div>
                <dt>Shift + clique</dt>
                <dd>Selecionar vários</dd>
              </div>
              <div>
                <dt>⌘/Ctrl + Z</dt>
                <dd>Desfazer</dd>
              </div>
              <div>
                <dt>Delete</dt>
                <dd>Excluir seleção</dd>
              </div>
            </dl>
          </section>
        </div>
      ) : null}
    </main>
  );
}

export function EditorCanvas({
  initialGraph,
  pro = false,
}: {
  initialGraph: ProjectGraph;
  pro?: boolean;
}) {
  useLayoutEffect(() => {
    const state = useEditorStore.getState();
    if (
      initialGraph.project.id === "demo" ||
      state.projectId !== initialGraph.project.id
    ) {
      state.hydrate(initialGraph);
    }
    if (pro || initialGraph.project.id === "demo") return;
    return useEditorStore.subscribe((next, previous) => {
      if (
        next.projectId !== initialGraph.project.id ||
        next.nodes.length <= 50 ||
        next.nodes.length <= previous.nodes.length
      )
        return;
      useEditorStore.setState(previous, true);
      toast.error("O plano gratuito permite 50 blocos por mapa.", {
        id: "plan-limit",
        action: {
          label: "Ver Pro",
          onClick: () => window.open("/planos", "_blank", "noopener"),
        },
      });
    });
  }, [initialGraph, pro]);
  return (
    <ReactFlowProvider>
      <Canvas
        key={initialGraph.nodes[0]?.id ?? initialGraph.project.id}
        initialGraph={initialGraph}
        pro={pro}
      />
    </ReactFlowProvider>
  );
}
