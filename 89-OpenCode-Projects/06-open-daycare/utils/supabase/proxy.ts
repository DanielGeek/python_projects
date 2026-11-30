import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

const publicRoutes = ["/login", "/activate-account"];

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(supabaseUrl!, supabaseKey!, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const isPublicRoute = publicRoutes.includes(path);

  // Redirect to /login if not authenticated and accessing a protected route
  if (!isPublicRoute && !user) {
    const redirectResponse = NextResponse.redirect(new URL("/login", request.url));
    // Copy cookies and cache headers to prevent CDN caching
    supabaseResponse.cookies.getAll().forEach(({ name, value }) => {
      redirectResponse.cookies.set(name, value);
    });
    for (const header of ["cache-control", "expires", "pragma"]) {
      const value = supabaseResponse.headers.get(header);
      if (value) redirectResponse.headers.set(header, value);
    }
    return redirectResponse;
  }

  // Redirect to / if authenticated and accessing /login
  if (path === "/login" && user) {
    const redirectResponse = NextResponse.redirect(new URL("/", request.url));
    // Copy cookies and cache headers to prevent CDN caching
    supabaseResponse.cookies.getAll().forEach(({ name, value }) => {
      redirectResponse.cookies.set(name, value);
    });
    for (const header of ["cache-control", "expires", "pragma"]) {
      const value = supabaseResponse.headers.get(header);
      if (value) redirectResponse.headers.set(header, value);
    }
    return redirectResponse;
  }

  // Role-based routing for authenticated users
  if (user) {
    const { data: userRow } = await supabase
      .from("users")
      .select("role")
      .eq("id", user.id)
      .single();

    const userRole = userRow?.role;
    const isFamilyRoute = path.startsWith("/family");

    // Protect /family/* routes - only parents can access
    if (isFamilyRoute && userRole !== "parent") {
      const redirectResponse = NextResponse.redirect(new URL("/", request.url));
      supabaseResponse.cookies.getAll().forEach(({ name, value }) => {
        redirectResponse.cookies.set(name, value);
      });
      for (const header of ["cache-control", "expires", "pragma"]) {
        const value = supabaseResponse.headers.get(header);
        if (value) redirectResponse.headers.set(header, value);
      }
      return redirectResponse;
    }

    // Protect staff routes - parents cannot access
    if (!isFamilyRoute && !isPublicRoute && userRole === "parent") {
      const redirectResponse = NextResponse.redirect(new URL("/family", request.url));
      supabaseResponse.cookies.getAll().forEach(({ name, value }) => {
        redirectResponse.cookies.set(name, value);
      });
      for (const header of ["cache-control", "expires", "pragma"]) {
        const value = supabaseResponse.headers.get(header);
        if (value) redirectResponse.headers.set(header, value);
      }
      return redirectResponse;
    }
  }

  return supabaseResponse;
}
