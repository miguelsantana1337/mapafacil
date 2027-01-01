"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import {
  saveProjectGraph,
  saveProjectVersion,
} from "@/features/projects/actions";
import { loadProjectGraph } from "@/features/projects/queries";
import { createClient } from "@/lib/supabase/client";
import { useEditorStore } from "@/stores/editor-store";

const current = useEditorStore.getState;
export const hasPendingChanges = (status: string) =>
  ["dirty", "saving", "error"].includes(status);

export function useEditorSync(
  id: string,
  paused: boolean,
  frameUpdate: () => void,
) {
  // Uma edição pode começar enquanto a leitura da nuvem ainda está em andamento.
  const editing = useRef(paused);
  useLayoutEffect(() => {
    editing.current = paused;
  }, [paused]);
  const status = useEditorStore((s) => s.saveStatus);
  const revision = useEditorStore((s) => s.revision);
  const history = useEditorStore((s) => s.history);
  const name = useEditorStore((s) => s.projectName);
  const inFlight = useRef<Promise<boolean> | null>(null);
  const [offline, setOffline] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [resolutionError, setResolutionError] = useState(false);
  const [readError, setReadError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const reading = useRef(false);
  const enabled = id !== "demo";

  const save = useCallback(async () => {
    if (!enabled) return true;
    if (inFlight.current) return inFlight.current;
    if (conflict || current().projectId !== id) return false;
    if (!hasPendingChanges(current().saveStatus)) return true;
    if (!navigator.onLine) {
      setOffline(true);
      return false;
    }
    const write = async () => {
      const state = current();
      const graph = state.exportGraph();
      if (
        !graph.project.name.trim() ||
        graph.nodes.some((node) => !node.data.title.trim())
      ) {
        state.markError();
        return false;
      }
      state.markSaving();
      try {
        const result = await saveProjectGraph(graph, state.revision);
        if (current().projectId !== id || current().revision !== state.revision)
          return false;
        if (result.ok) {
          current().markSaved(result.revision);
          setReadError(false);
          return current().saveStatus === "saved";
        }
        if (result.conflict) setConflict(true);
        else toast.error(result.message);
      } catch {
        if (current().projectId !== id) return false;
        setOffline(!navigator.onLine);
      }
      current().markError();
      return false;
    };
    inFlight.current = write();
    try {
      return await inFlight.current;
    } finally {
      inFlight.current = null;
    }
  }, [id, enabled, conflict]);

  const refresh = useCallback(
    async (manual = false) => {
      const canRead = () =>
        !document.hidden &&
        !editing.current &&
        current().projectId === id &&
        !hasPendingChanges(current().saveStatus) &&
        !current().nodes.some((n) => n.dragging) &&
        !document.activeElement?.matches("input,textarea,select");
      if (!enabled || conflict || !navigator.onLine) return;
      if (reading.current || !canRead()) {
        if (manual)
          toast.info(
            reading.current
              ? "Verificando atualizações…"
              : "Conclua a edição para atualizar o mapa.",
          );
        return;
      }
      reading.current = true;
      const since = current().revision;
      if (manual) setRefreshing(true);
      try {
        const snapshot = await loadProjectGraph(createClient(), id, since);
        if (!canRead() || current().revision !== since) return;
        setReadError(false);
        if (snapshot && snapshot.revision > since) {
          const positions = new Map(
            current().nodes.map((n) => [n.id, n.position]),
          );
          const changed =
            positions.size !== snapshot.graph.nodes.length ||
            snapshot.graph.nodes.some((n) => {
              const pos = positions.get(n.id);
              return !pos || pos.x !== n.position.x || pos.y !== n.position.y;
            });
          current().hydrate(snapshot.graph, snapshot.revision);
          if (changed) frameUpdate();
          toast.success(
            "Mapa atualizado com as alterações de outro dispositivo.",
          );
        } else if (manual) toast.success("Seu mapa está atualizado.");
      } catch {
        setReadError(true);
      } finally {
        reading.current = false;
        setRefreshing(false);
      }
    },
    [id, enabled, conflict, frameUpdate],
  );

  useEffect(() => {
    if (paused || !enabled) return;
    const timer = setTimeout(() => void refresh(), 0);
    return () => clearTimeout(timer);
  }, [paused, enabled, refresh]);

  useEffect(() => {
    if (!enabled || status !== "dirty" || offline || conflict) return;
    const timer = setTimeout(() => void save(), 550);
    return () => clearTimeout(timer);
  }, [enabled, save, status, revision, history, name, offline, conflict]);

  useEffect(() => {
    if (!enabled) return;
    const resume = () => {
      setOffline(!navigator.onLine);
      if (!navigator.onLine) return;
      if (hasPendingChanges(current().saveStatus)) void save();
      else void refresh();
    };
    const visibility = () => {
      if (document.hidden) void save();
      else resume();
    };
    const warn = (event: BeforeUnloadEvent) => {
      if (hasPendingChanges(current().saveStatus)) event.preventDefault();
    };
    const timer = setInterval(() => void refresh(), 7500);
    const first = setTimeout(() => {
      setOffline(!navigator.onLine);
    }, 0);
    window.addEventListener("online", resume);
    window.addEventListener("offline", resume);
    window.addEventListener("focus", resume);
    window.addEventListener("pageshow", resume);
    window.addEventListener("beforeunload", warn);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      window.removeEventListener("online", resume);
      window.removeEventListener("offline", resume);
      window.removeEventListener("focus", resume);
      window.removeEventListener("pageshow", resume);
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [enabled, refresh, save]);

  async function reconcile() {
    if (!conflict || resolving || current().projectId !== id) return;
    setResolving(true);
    setResolutionError(false);
    const local = current().exportGraph();
    try {
      const snapshot = await loadProjectGraph(createClient(), id);
      if (!snapshot || current().projectId !== id) throw Error();
      const version = await saveProjectVersion(local);
      if (
        !version.ok ||
        current().projectId !== id ||
        JSON.stringify(local) !== JSON.stringify(current().exportGraph())
      )
        throw Error();
      current().hydrate(snapshot.graph, snapshot.revision);
      setConflict(false);
      frameUpdate();
      toast.success(
        "Edição guardada no histórico como v" +
          version.version +
          ". Mapa atualizado.",
      );
    } catch {
      setResolutionError(true);
    } finally {
      setResolving(false);
    }
  }
  const keepEditing = () => {
    if (!resolving) {
      setConflict(false);
      setResolutionError(false);
    }
  };
  return {
    offline,
    conflict,
    resolving,
    resolutionError,
    reconcile,
    keepEditing,
    readError,
    refreshing,
    refresh,
    save,
  };
}
