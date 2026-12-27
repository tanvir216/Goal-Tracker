import { NextResponse } from "next/server";

export function middleware(req) {
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) return NextResponse.next();
  const origin = req.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).host !== req.headers.get("host")) {
        return NextResponse.json({ error: "Request blocked." }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "Request blocked." }, { status: 403 });
    }
  }
  return NextResponse.next();
}

export const config = { matcher: "/api/:path*" };
