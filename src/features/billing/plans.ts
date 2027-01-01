export const prices = { MONTHLY: 990, ANNUALLY: 5990 } as const;
export type Cycle = keyof typeof prices;
export const money = (cents: number) =>
  "R$ " + (cents / 100).toFixed(2).replace(".", ",");
export function hasPro(
  row: { status: string; paid_until: string | null } | null,
) {
  return (
    !!row?.paid_until &&
    ["active", "cancelled"].includes(row.status) &&
    Date.parse(row.paid_until) > Date.now()
  );
}
export function periodEnd(start: string, cycle: Cycle) {
  const date = new Date(start);
  const day = date.getUTCDate();
  date.setUTCMonth(date.getUTCMonth() + (cycle === "MONTHLY" ? 1 : 12), 1);
  const last = new Date(date);
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  date.setUTCDate(Math.min(day, last.getUTCDate()));
  return date.toISOString();
}
