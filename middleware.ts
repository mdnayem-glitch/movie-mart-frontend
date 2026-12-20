import { NextResponse, type NextRequest } from "next/server";

// Add every route that needs login here
const PROTECTED = [
  "/account-settings",
  "/bookings",
  "/watchlist",
  "/dashboard",
];
const AUTH_PAGES = ["/login"];

const matches = (path: string, list: string[]) =>
  list.some((p) => path === p || path.startsWith(`${p}/`));

// Cheap check: token exists and is not expired (signature is verified by the backend)
function isTokenValid(token?: string) {
  if (!token) return false;
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(base64));
    return !payload.exp || payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const loggedIn = isTokenValid(req.cookies.get("mm_token")?.value);

  if (matches(pathname, PROTECTED) && !loggedIn) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?redirect=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  if (matches(pathname, AUTH_PAGES) && loggedIn) {
    const url = req.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
