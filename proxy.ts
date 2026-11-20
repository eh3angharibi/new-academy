import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE, verifyToken } from "@/lib/auth/token";

/**
 * Optimistic checks only (valid JWT present). The authoritative role/isActive/permission
 * checks happen in `requireAccess` / `requirePage`, which read the user from the database.
 */
const PROTECTED_PAGES = /^\/(admin|assessor|viewer)(\/|$)/;
const PROTECTED_API = /^\/api\/(admin|assessor|viewer)(\/|$)/;
const VIEWER_API = /^\/api\/viewer(\/|$)/;

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-pathname", pathname + search);

  // The viewer panel is read-only end to end.
  if (VIEWER_API.test(pathname) && !["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    return NextResponse.json({ message: "پنل مشاهده‌گر فقط خواندنی است" }, { status: 403 });
  }

  const needsAuth = PROTECTED_PAGES.test(pathname) || PROTECTED_API.test(pathname);
  if (needsAuth) {
    const claims = await verifyToken(req.cookies.get(AUTH_COOKIE)?.value);
    if (!claims) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ message: "ابتدا وارد حساب کاربری شوید" }, { status: 401 });
      }
      const url = req.nextUrl.clone();
      url.pathname = "/auth/login";
      url.search = `?next=${encodeURIComponent(pathname + search)}`;
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|fonts|brand|icon.svg|favicon.ico).*)"],
};
