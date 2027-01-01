"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";

export function RefreshProjects({
  count,
  latest,
}: {
  count: number;
  latest?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    let checking = false;
    async function check() {
      if (
        document.hidden ||
        checking ||
        pending ||
        document.querySelector(".project-menu[open]")
      )
        return;
      checking = true;
      try {
        const result = await createClient()
          .from("projects")
          .select("updated_at", { count: "exact" })
          .eq("status", "active")
          .order("updated_at", { ascending: false })
          .limit(1);
        if (!active) return;
        setFailed(Boolean(result.error));
        if (
          !result.error &&
          (result.count !== count || result.data[0]?.updated_at !== latest)
        ) {
          startTransition(() => router.refresh());
        }
      } catch {
        if (active) setFailed(true);
      } finally {
        checking = false;
      }
    }
    const timer = setInterval(check, 12000);
    window.addEventListener("online", check);
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("online", check);
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [router, count, latest, pending]);
  return pending || failed ? (
    <div role="status" className="mf-progress">
      {pending ? (
        <>
          <i className="mf-spinner" />
          Atualizando projetos…
        </>
      ) : (
        "Sem atualização. Vamos tentar de novo em instantes."
      )}
    </div>
  ) : null;
}
