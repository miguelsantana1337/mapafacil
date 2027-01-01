import { describe, it, expect, vi, afterEach } from "vitest";
import { createHmac } from "node:crypto";
import { hasPro, periodEnd, prices } from "./plans";
import { verified } from "./signature";
import { checkout } from "./provider";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
describe("Assinaturas do Mapa Fácil", () => {
  it("mantém o mesmo valor anual e respeita o último dia do mês", () => {
    expect(prices).toEqual({ MONTHLY: 990, ANNUALLY: 5990 });
    expect(periodEnd("2028-02-29T10:00:00Z", "ANNUALLY")).toBe(
      "2029-02-28T10:00:00.000Z",
    );
    expect(periodEnd("2027-01-31T10:00:00Z", "MONTHLY")).toBe(
      "2027-02-28T10:00:00.000Z",
    );
  });
  it("mantém o período pago após cancelar, sem aceitar pendências ou expiração", () => {
    const paid_until = new Date(Date.now() + 60000).toISOString();
    expect(hasPro({ status: "cancelled", paid_until })).toBe(true);
    expect(hasPro({ status: "active", paid_until: "2000-01-01" })).toBe(false);
    expect(hasPro({ status: "pending", paid_until })).toBe(false);
    expect(hasPro({ status: "revoked", paid_until })).toBe(false);
  });
  it("rejeita corpo adulterado", () => {
    const key = crypto.randomUUID();
    vi.stubEnv(
      "ABACATEPAY_WEBHOOK_SECRET",
      "whsec_" + Buffer.from(key).toString("base64"),
    );
    const ts = String(Math.floor(Date.now() / 1000));
    const sig = createHmac("sha256", key)
      .update("msg." + ts + ".{}")
      .digest("base64");
    const req = new Request("https://example.invalid", {
      headers: {
        "webhook-id": "msg",
        "webhook-timestamp": ts,
        "webhook-signature": "v1," + sig,
      },
    });
    expect(verified(req, "{}")).toBe(true);
    expect(verified(req, "{ }")).toBe(false);
  });
  it("valida o produto anual antes de gerar o checkout", async () => {
    vi.stubEnv("ABACATEPAY_MODE", "test");
    vi.stubEnv("ABACATEPAY_ANNUALLY", "product");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://example.invalid");
    const product = {
      id: "product",
      price: 5990,
      cycle: "ANNUALLY",
      currency: "BRL",
      devMode: true,
    };
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ data: product }))
      .mockResolvedValueOnce(
        Response.json({
          data: { id: "bill", url: "https://app.abacatepay.com/pay/bill" },
        }),
      )
      .mockResolvedValueOnce(
        Response.json({ data: { ...product, price: 7990 } }),
      );
    vi.stubGlobal("fetch", fetcher);
    expect((await checkout("ANNUALLY", "order")).id).toBe("bill");
    await expect(checkout("ANNUALLY", "order")).rejects.toThrow();
    expect(fetcher).toHaveBeenCalledTimes(3);
  });
});
