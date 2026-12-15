
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);

  const code = requestUrl.searchParams.get("code");
  const authError = requestUrl.searchParams.get("error");

  // Supabase returned an authentication error.
  if (authError) {
    return NextResponse.redirect(
      new URL("/login?error=verification_failed", requestUrl.origin)
    );
  }

  // Verification code is missing.
  if (!code) {
    return NextResponse.redirect(
      new URL("/login?error=missing_code", requestUrl.origin)
    );
  }

  try {
    const supabase = await createClient();

    const { data, error } =
      await supabase.auth.exchangeCodeForSession(code);

    if (error || !data.session) {
      return NextResponse.redirect(
        new URL("/login?error=verification_failed", requestUrl.origin)
      );
    }

    return NextResponse.redirect(
      new URL("/app/dashboard", requestUrl.origin)
    );
  } catch {
    return NextResponse.redirect(
      new URL("/login?error=verification_failed", requestUrl.origin)
    );
  }
}
