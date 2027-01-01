import { createClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { prices, type Cycle } from "./plans";
import { z } from "zod";

export function configured() {
  return !!(
    getSupabaseEnv() &&
    process.env.SUPABASE_SECRET_KEY &&
    process.env.ABACATEPAY_API_KEY &&
    process.env.ABACATEPAY_WEBHOOK_SECRET &&
    (process.env.ABACATEPAY_WEBHOOK_SECRET.startsWith("whsec_") ||
      process.env.ABACATEPAY_LEGACY_PUBLIC_KEY) &&
    process.env.ABACATEPAY_MONTHLY &&
    process.env.ABACATEPAY_ANNUALLY &&
    process.env.NEXT_PUBLIC_APP_URL &&
    ["test", "live"].includes(process.env.ABACATEPAY_MODE ?? "")
  );
}
export const testMode = () => process.env.ABACATEPAY_MODE === "test";
export function subscriptions() {
  if (!configured()) throw Error("Cobrança indisponível");
  return createClient(getSupabaseEnv()!.url, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  }).from("plan_subscriptions");
}
export async function api(path: string, body?: object) {
  const result = await fetch("https://api.abacatepay.com/v2/" + path, {
    method: body ? "POST" : "GET",
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
    headers: {
      Authorization: "Bearer " + process.env.ABACATEPAY_API_KEY,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!result.ok) throw Error("Falha na cobrança");
  const response = await result.json();
  if (!response.data || response.success === false)
    throw Error("Resposta inválida");
  return response.data;
}
export function providerUrl(value: string) {
  const url = new URL(value);
  if (url.protocol !== "https:" || !url.hostname.endsWith(".abacatepay.com"))
    throw Error("Destino inválido");
  return url.href;
}
export async function checkout(cycle: Cycle, attempt: string) {
  const id = process.env["ABACATEPAY_" + cycle]!;
  const product = await api("products/get?id=" + encodeURIComponent(id));
  if (
    product.id !== id ||
    product.currency !== "BRL" ||
    product.price !== prices[cycle] ||
    product.cycle !== cycle ||
    product.trialDays ||
    product.devMode !== testMode()
  )
    throw Error("Produto incorreto");
  const returnUrl = new URL("/planos", process.env.NEXT_PUBLIC_APP_URL).href;
  const bill = await api("subscriptions/create", {
    items: [{ id, quantity: 1 }],
    methods: ["CARD"],
    externalId: attempt,
    returnUrl,
    completionUrl: returnUrl + "?aviso=retorno",
  });
  return z
    .object({ id: z.string().min(1), url: z.string().transform(providerUrl) })
    .parse(bill);
}
