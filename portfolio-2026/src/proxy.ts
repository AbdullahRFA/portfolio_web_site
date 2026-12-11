import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getAdminRole } from "./lib/adminRole";

function copyCookies(source: NextResponse, target: NextResponse) {
  source.cookies.getAll().forEach(({ name, value, ...options }) => {
    target.cookies.set(name, value, options);
  });
  return target;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (!pathname.startsWith("/admin")) return NextResponse.next();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    if (pathname === "/admin/login") return NextResponse.next();
    return NextResponse.redirect(new URL("/admin/login?setup=required", request.url));
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  // getUser verifies the session with Supabase; do not trust decoded cookie data.
  const { data: { user } } = await supabase.auth.getUser();
  const role = getAdminRole(user);
  const isLoginPage = pathname === "/admin/login";
  const isForgotPasswordPage = pathname === "/admin/forgot-password";
  const isPasswordPage = pathname === "/admin/change-password";
  const isResetPasswordPage = pathname === "/admin/reset-password";

  if (!user || !role) {
    if (isLoginPage || isForgotPasswordPage) return response;
    return copyCookies(response, NextResponse.redirect(new URL("/admin/login", request.url)));
  }

  if (pathname.startsWith("/admin/users") && role !== "super_admin") {
    return copyCookies(response, NextResponse.redirect(new URL("/admin", request.url)));
  }

  if (isLoginPage) {
    const destination = user.app_metadata?.must_change_password
      ? "/admin/change-password"
      : "/admin";
    return copyCookies(response, NextResponse.redirect(new URL(destination, request.url)));
  }

  if (user.app_metadata?.must_change_password && !isPasswordPage && !isResetPasswordPage) {
    return copyCookies(
      response,
      NextResponse.redirect(new URL("/admin/change-password", request.url)),
    );
  }

  return response;
}

export const config = {
  matcher: ["/admin/:path*"],
};
