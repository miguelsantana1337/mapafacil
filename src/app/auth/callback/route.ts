import { NextResponse } from "next/server";
import { callbackDestination, invalidLink } from "@/features/auth/email-link";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = callbackDestination(url.searchParams.get("next"));
  const failure = new URL(invalidLink(next === "/nova-senha"), url.origin);
  if (!code) return NextResponse.redirect(failure);
  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.session) return NextResponse.redirect(failure);
  return NextResponse.redirect(new URL(next, url.origin));
}
