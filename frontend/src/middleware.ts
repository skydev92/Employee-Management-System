import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/dashboard")) {
    if (!request.cookies.get("refresh")?.value) {
      const u = new URL("/login", request.url);
      u.searchParams.set("next", request.nextUrl.pathname);
      return NextResponse.redirect(u);
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard", "/dashboard/:path*"],
};
