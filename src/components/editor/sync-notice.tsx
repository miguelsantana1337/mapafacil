"use client";

import { useEffect, useRef } from "react";
import { CloudOff, RefreshCw, History } from "lucide-react";
import type { useEditorSync } from "./use-editor-sync";
import { useEditorStore } from "@/stores/editor-store";

export function SyncNotice({
  sync,
  download,
}: {
  sync: ReturnType<typeof useEditorSync>;
  download: () => void;
}) {
  const status = useEditorStore((s) => s.saveStatus);
  const invalid = useEditorStore(
    (s) => !s.projectName.trim() || s.nodes.some((n) => !n.data.title.trim()),
  );
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (sync.conflict) dialog.current?.showModal();
    else dialog.current?.close();
  }, [sync.conflict]);
  return (
    <>
      <dialog
        className="studio-dialog"
        ref={dialog}
        aria-labelledby="sync-conflict"
        onCancel={(event) => {
          event.preventDefault();
          sync.keepEditing();
        }}
      >
        <header>
          <strong id="sync-conflict">
            <History />
            Há duas versões do mapa
          </strong>
        </header>
        <p>
          Outro dispositivo salvou alterações enquanto você editava. Guarde a
          sua edição no histórico e abra o mapa mais recente. Você poderá
          restaurá-la depois.
        </p>
        <button
          className="primary"
          disabled={sync.resolving || sync.offline}
          onClick={sync.reconcile}
        >
          {sync.resolving ? (
            <>
              <i className="mf-spinner" />
              Guardando versão…
            </>
          ) : (
            "Guardar minha versão e atualizar"
          )}
        </button>
        <button disabled={sync.resolving} onClick={download}>
          Baixar minha edição em JSON
        </button>
        <button disabled={sync.resolving} onClick={sync.keepEditing}>
          Voltar à edição local
        </button>
        {sync.resolutionError && !sync.offline && (
          <p role="alert">
            Não foi possível atualizar. Sua edição continua aberta. Tente de
            novo ou baixe uma cópia.
          </p>
        )}
        {sync.offline && (
          <p role="alert">Reconecte-se para atualizar o mapa.</p>
        )}
      </dialog>
      {!sync.conflict &&
        (sync.offline || status === "error" || sync.readError) && (
          <div className="sync-notice" role="status">
            <CloudOff size={17} />
            {sync.offline
              ? "Sem internet. Mantenha o mapa aberto para sincronizar."
              : invalid
                ? "Preencha o nome do mapa e os títulos dos blocos."
                : status === "error"
                  ? "Alterações não salvas."
                  : "Não foi possível verificar atualizações."}
            {!sync.offline && !invalid && (
              <button
                disabled={sync.refreshing}
                onClick={() =>
                  status === "error"
                    ? void sync.save()
                    : void sync.refresh(true)
                }
              >
                <RefreshCw size={15} />
                Tentar de novo
              </button>
            )}
          </div>
        )}
    </>
  );
}
