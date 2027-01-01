import { createHmac, timingSafeEqual } from "node:crypto";
function same(a: string, b: string) {
  const first = Buffer.from(a),
    second = Buffer.from(b);
  return first.length === second.length && timingSafeEqual(first, second);
}
export function verified(request: Request, raw: string) {
  const secret = process.env.ABACATEPAY_WEBHOOK_SECRET;
  if (!secret) return false;
  const headers = request.headers;
  if (secret.startsWith("whsec_")) {
    const id = headers.get("webhook-id"),
      time = headers.get("webhook-timestamp");
    if (
      !id ||
      !time ||
      !/^\d+$/.test(time) ||
      Math.abs(Date.now() / 1000 - Number(time)) > 300
    )
      return false;
    const key = Buffer.from(secret.slice(6), "base64");
    if (!key.length) return false;
    const signature = createHmac("sha256", key)
      .update(id + "." + time + "." + raw)
      .digest("base64");
    return !!headers
      .get("webhook-signature")
      ?.split(" ")
      .some((value) => same(value, "v1," + signature));
  }
  const key = process.env.ABACATEPAY_LEGACY_PUBLIC_KEY;
  if (
    !key ||
    !same(new URL(request.url).searchParams.get("webhookSecret") ?? "", secret)
  )
    return false;
  return same(
    headers.get("x-webhook-signature") ?? "",
    createHmac("sha256", key).update(raw).digest("base64"),
  );
}
