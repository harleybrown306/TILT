import { NextResponse, type NextRequest } from "next/server";
import { isDisabledBetaRoute, limitedBetaEnabled } from "@/lib/limited-beta";
import { updateSession } from "@/lib/supabase/proxy";
import { unavailableLinkPage } from "@/lib/unavailable-link-page";
import { isPrivatePage, privatePageCacheControl } from "@/lib/private-page";

export async function proxy(request: NextRequest) {
  if (limitedBetaEnabled() && isDisabledBetaRoute(request.nextUrl.pathname)) {
    return new NextResponse(unavailableLinkPage, {
      status: 404,
      headers: { "Cache-Control": "private, no-store", "Content-Type": "text/html; charset=utf-8", "X-Content-Type-Options": "nosniff" },
    });
  }
  const response = await updateSession(request);
  if (isPrivatePage(request.nextUrl.pathname)) {
    response.headers.set("Cache-Control", privatePageCacheControl);
    response.headers.set("Pragma", "no-cache");
    response.headers.set("Expires", "0");
  }
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
