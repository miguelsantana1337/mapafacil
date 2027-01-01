import { it, expect, vi, afterEach } from "vitest";
import { POST } from "@/app/api/abacatepay/route";
import { api, subscriptions } from "./provider";
import { verified } from "./signature";
vi.mock("./signature", () => ({ verified: vi.fn() }));
vi.mock("./provider", () => ({
  api: vi.fn(),
  subscriptions: vi.fn(),
  configured: () => true,
  testMode: () => true,
}));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});
it("processa pagamento, repetição, renovação e cancelamento com dados simulados", async () => {
  vi.stubEnv("ABACATEPAY_ANNUALLY", "product");
  const record = { cycle: "ANNUALLY", status: "pending", paid_until: null };
  const query = {
    select: () => query,
    eq: () => query,
    is: () => query,
    neq: () => query,
    maybeSingle: () => ({ data: record }),
    single: () => ({ error: null }),
    update: (values: object) => {
      Object.assign(record, values);
      return query;
    },
  };
  vi.mocked(subscriptions).mockReturnValue(
    query as unknown as ReturnType<typeof subscriptions>,
  );
  const remote = {
    id: "subscription",
    checkoutId: "bill",
    status: "ACTIVE",
    customerId: "customer",
    amount: 5990,
    devMode: true,
    updatedAt: "2027-01-01T00:00:00Z",
  };
  vi.mocked(api).mockResolvedValue(remote);
  const payment = {
    amount: 5990,
    status: "APPROVED",
    updatedAt: remote.updatedAt,
  };
  const send = (type: string) =>
    POST(
      new Request("https://example.invalid", {
        method: "POST",
        body: JSON.stringify({
          type,
          devMode: true,
          data: {
            payment,
            subscription: {
              id: remote.id,
              frequency: "ANNUALLY",
              currency: "BRL",
            },
            checkout: { id: remote.checkoutId, items: [{ id: "product" }] },
          },
        }),
      }),
    );
  vi.mocked(verified).mockReturnValue(false);
  expect((await send("subscription.completed")).status).toBe(401);
  vi.mocked(verified).mockReturnValue(true);
  payment.amount = 990;
  expect((await send("subscription.completed")).status).toBe(400);
  payment.amount = 5990;
  for (let i = 0; i < 2; i++)
    expect((await send("subscription.completed")).status).toBe(204);
  expect(record.paid_until).toBe("2028-01-01T00:00:00.000Z");
  payment.updatedAt = "2028-01-01T00:00:00Z";
  expect((await send("subscription.renewed")).status).toBe(204);
  expect(record.paid_until).toBe("2029-01-01T00:00:00.000Z");
  remote.status = "CANCELLED";
  expect((await send("subscription.cancelled")).status).toBe(204);
  expect(record.status).toBe("cancelled");
  expect(record.paid_until).toBe("2029-01-01T00:00:00.000Z");
});
