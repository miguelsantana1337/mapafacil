// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { updateSession } from "./proxy";

beforeEach(() => {
  vi.stubEnv("VERCEL_ENV", "production");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", undefined);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", undefined);
});

afterEach(() => vi.unstubAllEnvs());

it.each([
  "/app",
  "/app/new",
  "/app/templates",
  "/app/projects/demo?template=launch",
  "/login",
])("mantém %s acessível sem o Supabase", async (path) => {
  const response = await updateSession(
    new NextRequest(`https://example.org${path}`),
  );
  expect(response.headers.get("x-middleware-next")).toBe("1");
});

it.each([
  "/app/settings",
  "/app/projects/123",
  "/share/exemplo",
  "/auth/callback?code=exemplo",
])(
  "mostra o aviso de conta indisponível em %s sem repassar dados do link",
  async (path) => {
    const response = await updateSession(
      new NextRequest(`https://example.org${path}`),
    );
    expect(response.headers.get("location")).toBe("https://example.org/login");
  },
);
