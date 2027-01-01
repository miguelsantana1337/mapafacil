import type { createClient } from "@/lib/supabase/server";

// Supabase returns at most 1,000 rows. Never autosave a truncated graph.
export async function graphRows(
  db: Awaited<ReturnType<typeof createClient>>,
  table: "project_nodes" | "project_edges",
  projectId: string,
) {
  const page = async (offset: number) =>
    db
      .from(table)
      .select("*")
      .eq("project_id", projectId)
      .order("id")
      .range(offset, offset + 499);
  const first = await page(0);
  if (first.error) throw Error("Não foi possível carregar o mapa completo.");
  const rows = first.data;
  while (rows.length && rows.length % 500 === 0) {
    const next = await page(rows.length);
    if (next.error) throw Error("Não foi possível carregar o mapa completo.");
    if (!next.data.length) break;
    rows.push(...next.data);
  }
  return rows;
}
