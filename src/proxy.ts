import { NextResponse, type NextRequest } from "next/server";
import { COOKIE } from "@/lib/auth/session-cookies";

/**
 * Cheap first gate for portal pages (FND-012): no token cookie at all means no
 * page content is rendered or streamed. Role and scope are checked on the server
 * by `requireSession` against the ERP, not here.
 */
export function proxy(request: NextRequest) {
  const hasSession =
    request.cookies.has(COOKIE.access) || request.cookies.has(COOKIE.refresh);
  if (hasSession) return NextResponse.next();
  return NextResponse.redirect(new URL("/", request.url));
}

// Every page except the public ones (sign-in at "/", verify, password reset, invite
// activation), the API, framework files and the component showcase. There is no role
// prefix in the URLs, so the list is "everything but these".
export const config = {
  matcher: [
    "/((?!api/|_next/|verify|forgot-password|reset-password|activate|apple-icon|brand|components|favicon|icon|manifest|robots|sitemap).+)",
  ],
};
