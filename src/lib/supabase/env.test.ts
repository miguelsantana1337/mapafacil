import { afterEach, expect, it, vi } from "vitest";
import { getSupabaseEnv } from "./env";

afterEach(() => vi.unstubAllEnvs());

it("não usa o Supabase de produção em uma prévia da Vercel", () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.invalid");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test");
  vi.stubEnv("VERCEL_ENV", "preview");
  expect(getSupabaseEnv()).toBeNull();
  vi.stubEnv("VERCEL_ENV", "production");
  expect(getSupabaseEnv()?.url).toBe("https://example.invalid");
});
