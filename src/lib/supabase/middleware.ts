import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { sanitizeRedirectPath } from "@/lib/utils";

const AUTHORIZED_ROLES = new Set(["admin", "staff", "organizer"]);

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });
  const pathname = request.nextUrl.pathname;
  const isAdminRoute = pathname.startsWith("/admin");
  const isLoginRoute = pathname === "/admin/login";

  if (!isSupabaseConfigured()) {
    if (isAdminRoute && !isLoginRoute) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      url.searchParams.set("setup", "missing");
      return NextResponse.redirect(url);
    }
    return supabaseResponse;
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (isAdminRoute && !isLoginRoute && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.searchParams.set("next", sanitizeRedirectPath(pathname, "/admin"));
    return NextResponse.redirect(url);
  }

  if (isAdminRoute && user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    const role = profile?.role;
    const hasAuthorizedRole = Boolean(role && AUTHORIZED_ROLES.has(role));

    if (isLoginRoute) {
      if (hasAuthorizedRole && !request.nextUrl.searchParams.has("error")) {
        const url = request.nextUrl.clone();
        url.pathname = "/admin";
        url.search = "";
        return NextResponse.redirect(url);
      }
      return supabaseResponse;
    }

    if (!hasAuthorizedRole) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      url.searchParams.set("error", "unauthorized");
      return NextResponse.redirect(url);
    }

    // Portfolio, Bookings & Team management are strictly admin-only
    if (
      (pathname.startsWith("/admin/portfolio") ||
        pathname.startsWith("/admin/bookings") ||
        pathname.startsWith("/admin/team")) &&
      role !== "admin"
    ) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin";
      url.searchParams.set("restricted", "admin_only");
      return NextResponse.redirect(url);
    }

    // Organizers have scoped read-only access to reports/participants of events they own
    if (role === "organizer" && pathname.endsWith("/messaging")) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin";
      url.searchParams.set("restricted", "staff_only");
      return NextResponse.redirect(url);
    }
  }

  return supabaseResponse;
}
