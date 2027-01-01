import { verified } from "@/features/billing/signature";
import {
  configured,
  subscriptions,
  api,
  testMode,
} from "@/features/billing/provider";
import { periodEnd, prices, type Cycle } from "@/features/billing/plans";
const reply = (status: number) => new Response(null, { status });
export async function POST(req: Request) {
  if (!configured()) return reply(503);
  const raw = await req.text();
  if (!verified(req, raw)) return reply(401);
  try {
    const event = JSON.parse(raw);
    if (event.devMode !== testMode()) return reply(403);
    const type = event.type ?? event.event;
    const revoke = ["checkout.refunded", "checkout.disputed"].includes(type);
    if (
      !revoke &&
      ![
        "subscription.completed",
        "subscription.renewed",
        "subscription.cancelled",
        "subscription.payment_failed",
      ].includes(type)
    )
      return reply(204);
    const { checkout, subscription, payment } = event.data;
    if (!checkout?.id) return reply(400);
    const { data: row, error } = await subscriptions()
      .select("*")
      .eq("checkout_id", checkout.id)
      .maybeSingle();
    if (error) throw error;
    if (!row || row.status === "revoked") return reply(204);
    if (revoke) {
      const result = await subscriptions()
        .update({ status: "revoked", paid_until: null })
        .eq("checkout_id", checkout.id);
      return reply(result.error ? 503 : 204);
    }
    if (
      !subscription?.id ||
      (row.subscription_id && row.subscription_id !== subscription.id)
    )
      return reply(400);
    const cycle = row.cycle as Cycle;
    const sub = await api(
      "subscriptions/get?id=" + encodeURIComponent(subscription.id),
    );
    if (
      sub.checkoutId !== checkout.id ||
      sub.id !== subscription.id ||
      sub.devMode !== testMode() ||
      sub.amount !== prices[cycle] ||
      subscription.frequency !== cycle ||
      subscription.currency !== "BRL" ||
      !sub.customerId ||
      sub.trialDays
    )
      return reply(400);
    if (!["ACTIVE", "CANCELLED"].includes(sub.status)) return reply(503);
    const paid =
      type === "subscription.completed" || type === "subscription.renewed";
    let until = row.paid_until;
    if (paid) {
      if (
        !["APPROVED", "PAID"].includes(payment?.status) ||
        payment.amount !== prices[cycle] ||
        !checkout.items?.some(
          (item: { id: string }) =>
            item.id === process.env["ABACATEPAY_" + cycle],
        )
      )
        return reply(400);
      const end = sub.currentPeriodEnd ?? periodEnd(payment.updatedAt, cycle);
      if (!until || Date.parse(end) > Date.parse(until)) until = end;
    }
    const write = subscriptions()
      .update({
        subscription_id: sub.id,
        customer_id: sub.customerId,
        status: sub.status === "ACTIVE" ? "active" : "cancelled",
        paid_until: until,
        synced_at: new Date().toISOString(),
      })
      .eq("checkout_id", checkout.id)
      .neq("status", "revoked");
    const result = await (
      row.synced_at
        ? write.eq("synced_at", row.synced_at)
        : write.is("synced_at", null)
    )
      .select("status")
      .single();
    return reply(result.error ? 503 : 204);
  } catch {
    return reply(503);
  }
}
