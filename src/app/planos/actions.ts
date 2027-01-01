"use server";
import { redirect } from "next/navigation";
import { account } from "@/features/billing/account";
import {
  subscriptions,
  api,
  checkout,
  providerUrl,
  configured,
} from "@/features/billing/provider";

export async function pay(form: FormData) {
  const user = await account();
  if (!user) redirect("/login");
  const cycle = form.get("cycle");
  if (
    !configured() ||
    user.error ||
    (cycle !== "MONTHLY" && cycle !== "ANNUALLY")
  )
    redirect("/planos?aviso=erro");
  let url;
  try {
    const { data: row, error } = await subscriptions()
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) throw error;
    if (row?.subscription_id && (user.pro || row.status === "active")) {
      const portal = await api("customer-portal/create", {
        checkoutId: row.checkout_id,
        customerId: row.customer_id,
      });
      url = providerUrl(portal.url);
    } else {
      let current = row;
      if (!row || row.status !== "pending") {
        const values = {
          user_id: user.id,
          cycle,
          attempt: crypto.randomUUID(),
          status: "pending",
          checkout_id: null,
          subscription_id: null,
          customer_id: null,
          paid_until: null,
          synced_at: null,
        };
        const claim = row
          ? subscriptions()
              .update(values)
              .eq("user_id", user.id)
              .eq("attempt", row.attempt)
              .eq("status", row.status)
          : subscriptions().insert(values);
        const { data, error } = await claim.select().single();
        if (error) throw error;
        current = data;
      }
      if (current.cycle !== cycle) throw Error("Checkout pendente");
      const bill = await checkout(cycle, current.attempt);
      const saved = await subscriptions()
        .update({ checkout_id: bill.id })
        .eq("attempt", current.attempt)
        .eq("status", "pending")
        .select("user_id")
        .single();
      if (saved.error) throw saved.error;
      url = bill.url;
    }
  } catch {
    redirect("/planos?aviso=erro");
  }
  redirect(url);
}

export async function abandon() {
  const user = await account();
  if (!user || user.plan?.status !== "pending") redirect("/planos");
  try {
    const { data: row } = await subscriptions()
      .select("*")
      .eq("user_id", user.id)
      .eq("status", "pending")
      .single();
    if (!row) throw Error();
    const id = row.checkout_id ?? (await checkout(row.cycle, row.attempt)).id;
    const suffix = "?id=" + encodeURIComponent(id);
    const current = await api("subscriptions/checkouts/get" + suffix);
    if (current.status !== "PENDING") throw Error();
    const removed = await api("subscriptions/checkouts/delete" + suffix, {});
    if (removed.status === "PAID") throw Error();
    const result = await subscriptions()
      .delete()
      .eq("attempt", row.attempt)
      .eq("status", "pending");
    if (result.error) throw result.error;
  } catch {
    redirect("/planos?aviso=erro");
  }
  redirect("/planos");
}
