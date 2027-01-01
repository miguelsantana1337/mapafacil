"use client";

import { Check, Copy, Link2, MousePointer2, Trash2, X } from "lucide-react";
import { getNodeDefinition } from "@/features/editor/node-registry";
import { useEditorStore } from "@/stores/editor-store";

const colorNames = ["azul", "roxa", "rosa", "verde", "laranja", "cinza"];
const colors = [
  "#0b68d7",
  "#7c3aed",
  "#db2777",
  "#059669",
  "#d97706",
  "#475569",
];

export function PropertiesPanel({ onClose }: { onClose: () => void }) {
  const node = useEditorStore((state) =>
    state.nodes.find((item) => item.id === state.selectedNodeId),
  );
  const edge = useEditorStore((state) =>
    state.edges.find((item) => item.id === state.selectedEdgeId),
  );
  const updateNode = useEditorStore((state) => state.updateNode);
  const deleteSelected = useEditorStore((state) => state.deleteSelected);
  const updateEdge = useEditorStore((state) => state.updateEdge);
  const duplicateSelected = useEditorStore((state) => state.duplicateSelected);

  if (edge)
    return (
      <aside className="properties-panel">
        <div className="panel-heading">
          <div>
            <span>Propriedades</span>
            <strong>Conexão</strong>
          </div>
          <button onClick={onClose} aria-label="Fechar propriedades">
            <X size={18} />
            <span className="finish-block">
              <Check size={17} />
              Concluir
            </span>
          </button>
        </div>
        <div className="properties-scroll">
          <label>
            Rótulo
            <input
              value={typeof edge.label === "string" ? edge.label : ""}
              onChange={(event) =>
                updateEdge(edge.id, { label: event.target.value })
              }
              placeholder="Ex.: avançou, não respondeu…"
            />
          </label>
          <label>
            Traçado
            <select
              value={edge.type ?? "smoothstep"}
              onChange={(event) =>
                updateEdge(edge.id, { type: event.target.value })
              }
            >
              <option value="smoothstep">Organizado</option>
              <option value="default">Curvo</option>
              <option value="straight">Reto</option>
              <option value="step">Em etapas</option>
            </select>
          </label>
          <fieldset>
            <legend>Cor da conexão</legend>
            <div className="color-options">
              {colors.map((color) => (
                <button
                  key={color}
                  onClick={() =>
                    updateEdge(edge.id, {
                      style: { ...edge.style, stroke: color, strokeWidth: 2 },
                    })
                  }
                  aria-label={`Usar cor ${colorNames[colors.indexOf(color)]}`}
                  style={{ background: color }}
                />
              ))}
            </div>
          </fieldset>
          <label>
            Estilo da linha
            <select
              value={edge.style?.strokeDasharray ? "dashed" : "solid"}
              onChange={(e) =>
                updateEdge(edge.id, {
                  style: {
                    ...edge.style,
                    strokeDasharray:
                      e.target.value === "dashed" ? "7 5" : undefined,
                  },
                })
              }
            >
              <option value="solid">Contínua</option>
              <option value="dashed">Tracejada</option>
            </select>
          </label>
          <button className="panel-delete" onClick={deleteSelected}>
            <Trash2 size={15} />
            Excluir conexão
          </button>
        </div>
      </aside>
    );
  if (!node)
    return (
      <aside className="properties-panel properties-panel--empty">
        <MousePointer2 size={25} />
        <strong>Personalize sua jornada</strong>
        <p>
          Selecione um bloco ou uma conexão para editar. Segure Shift para
          selecionar vários blocos.
        </p>
        <small>
          <Link2 size={14} />
          Arraste pelas alças para criar caminhos.
        </small>
      </aside>
    );
  const definition = getNodeDefinition(node.type);

  return (
    <aside className="properties-panel">
      <div className="panel-heading">
        <div>
          <span>Propriedades</span>
          <strong>{definition.label}</strong>
        </div>
        <button onClick={onClose} aria-label="Fechar propriedades">
          <X size={18} />
          <span className="finish-block">
            <Check size={17} />
            Concluir
          </span>
        </button>
      </div>
      <div className="properties-scroll">
        <label>
          Título
          <input
            maxLength={240}
            value={node.data.title}
            onBlur={(event) => {
              if (!event.currentTarget.value.trim())
                updateNode(node.id, { title: definition.label });
            }}
            enterKeyHint="done"
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                event.currentTarget.blur();
                onClose();
              }
            }}
            onChange={(event) =>
              updateNode(node.id, { title: event.target.value })
            }
          />
        </label>
        <label>
          Descrição
          <textarea
            rows={3}
            value={node.data.description ?? ""}
            onChange={(event) =>
              updateNode(node.id, { description: event.target.value })
            }
            placeholder="Explique o papel deste bloco na jornada."
          />
        </label>
        {Object.entries(node.data.fields ?? {}).map(([key, value]) => (
          <label key={key}>
            {key.replaceAll("_", " ")}
            <input
              value={String(value ?? "")}
              onChange={(event) =>
                updateNode(node.id, {
                  fields: { ...node.data.fields, [key]: event.target.value },
                })
              }
            />
          </label>
        ))}
        <fieldset>
          <legend>Cor do bloco</legend>
          <div className="color-options">
            {colors.map((color) => (
              <button
                key={color}
                onClick={() => updateNode(node.id, { color })}
                aria-label={`Usar cor ${colorNames[colors.indexOf(color)]}`}
                aria-pressed={node.data.color === color}
                className={node.data.color === color ? "active" : ""}
                style={{ background: color }}
              />
            ))}
          </div>
        </fieldset>
        <div className="style-pair">
          <label>
            Formato
            <select
              value={String(node.data.shape ?? "card")}
              onChange={(e) => updateNode(node.id, { shape: e.target.value })}
            >
              <option value="card">Cartão</option>
              <option value="round">Oval</option>
              <option value="square">Reto</option>
              <option value="tint">Colorido</option>
            </select>
          </label>
          <label>
            Ícone
            <select
              value={node.data.icon ?? node.type}
              onChange={(e) => updateNode(node.id, { icon: e.target.value })}
            >
              <option value={node.type}>Original</option>
              <option value="flag">Bandeira</option>
              <option value="target">Meta</option>
              <option value="star">Estrela</option>
              <option value="idea-light">Lâmpada</option>
              <option value="heart">Coração</option>
            </select>
          </label>
        </div>
        <div className="property-actions">
          <button onClick={duplicateSelected}>
            <Copy size={15} />
            Duplicar
          </button>
          <button className="danger" onClick={deleteSelected}>
            <Trash2 size={15} />
            Excluir
          </button>
        </div>
      </div>
    </aside>
  );
}
