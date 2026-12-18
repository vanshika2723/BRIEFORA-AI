
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next");

  const isReset =
    next === "/app/reset-password" ||
    next === "/reset-password";

  const isInvitation =
    next?.startsWith("/team/accept-invitation") ?? false;

  const errorRedirect = isReset
    ? "/app/forgot-password?error=invalid_link"
    : isInvitation
      ? "/app/login?error=invitation_failed"
      : "/app/login?error=verification_failed";

  if (url.searchParams.has("error") || !code) {
    return NextResponse.redirect(
      new URL(errorRedirect, url.origin)
    );
  }

  try {
    const supabase = await createClient();

    const { data, error } =
      await supabase.auth.exchangeCodeForSession(code);

    if (error || !data.session || !data.user) {
      console.error("Auth callback error:", error);

      return NextResponse.redirect(
        new URL(errorRedirect, url.origin)
      );
    }

    const isClient =
      data.user.user_metadata?.account_type === "client";

    if (isClient) {
      const { error: accountError } = await supabase.rpc(
        "ensure_brief_client_account"
      );

      if (accountError) {
        console.error(
          "Client account creation error:",
          accountError
        );

        return NextResponse.redirect(
          new URL(
            "/app/login?error=client_setup_failed",
            url.origin
          )
        );
      }
    }

    let destination = "/app/dashboard";

    if (next) {
      try {
        const requestedUrl = new URL(next, url.origin);

        if (
          requestedUrl.origin === url.origin &&
          next.startsWith("/") &&
          !next.startsWith("//") &&
          !next.includes("\\")
        ) {
          destination =
            requestedUrl.pathname +
            requestedUrl.search +
            requestedUrl.hash;
        }
      } catch {
        destination = "/app/dashboard";
      }
    }

    if (isClient && destination === "/start-project") {
      destination = "/start-project?resume=1";
    }

    return NextResponse.redirect(
      new URL(destination, url.origin)
    );
  } catch (error) {
    console.error("Auth callback failed:", error);

    return NextResponse.redirect(
      new URL(errorRedirect, url.origin)
    );
  }
}
