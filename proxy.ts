import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE, verifyToken } from "@/lib/auth/token";

/**
 * Optimistic checks only (valid JWT present). The authoritative role/isActive/permission
 * checks happen in `requireAccess` / `requirePage`, which read the user from the database.
 */
const PROTECTED_PAGES = /^\/(admin|assessor|viewer)(\/|$)/;
const PROTECTED_API = /^\/api\/(admin|assessor|viewer)(\/|$)/;
const VIEWER_API = /^\/api\/viewer(\/|$)/;
const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
/** The only writes of the personal panel, each on the person's own account (D-1712). */
const VIEWER_WRITES: { method: string; path: RegExp }[] = [
  { method: "POST", path: /^\/api\/viewer\/messages$/ },
  { method: "POST", path: new RegExp(`^/api/viewer/messages/${UUID}/(posts|close)$`, "i") },
  { method: "PUT", path: /^\/api\/viewer\/feedback$/ },
];
const isViewerWrite = (method: string, pathname: string) =>
  VIEWER_WRITES.some((w) => w.method === method && w.path.test(pathname));

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-pathname", pathname + search);

  // The personal panel is read-only except its listed own-account writes.
  if (
    VIEWER_API.test(pathname) &&
    !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
    !isViewerWrite(req.method, pathname)
  ) {
    return NextResponse.json({ message: "پنل شخصی فقط خواندنی است" }, { status: 403 });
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
