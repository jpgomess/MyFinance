import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import type { Database } from "./database.types";
import { getSupabaseEnv } from "./env";

const AUTH_PATHS = new Set(["/login", "/register"]);

function copyAuthCookies(source: NextResponse, target: NextResponse) {
  source.cookies.getAll().forEach((cookie) => {
    target.cookies.set(cookie);
  });

  return target;
}

function redirectTo(
  request: NextRequest,
  response: NextResponse,
  pathname: string,
  nextPath?: string,
) {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = "";

  if (nextPath) {
    url.searchParams.set("next", nextPath);
  }

  return copyAuthCookies(response, NextResponse.redirect(url));
}

/**
 * Verificação otimista de sessão no proxy. A autorização definitiva acontece
 * no layout privado e em cada Server Action.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, anonKey } = getSupabaseEnv();

  const supabase = createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });

        response = NextResponse.next({ request });

        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  const isAuthPath = AUTH_PATHS.has(pathname);
  const isAuthCallback = pathname.startsWith("/auth/");

  if (!user) {
    if (pathname === "/") {
      return redirectTo(request, response, "/login");
    }

    if (!isAuthPath && !isAuthCallback) {
      return redirectTo(
        request,
        response,
        "/login",
        `${pathname}${request.nextUrl.search}`,
      );
    }

    return response;
  }

  if (isAuthPath || pathname === "/") {
    return redirectTo(request, response, "/dashboard");
  }

  return response;
}
