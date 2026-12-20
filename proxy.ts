import { type NextRequest, NextResponse } from "next/server";
import { type GateDecision, gate } from "@/lib/server/core/gate";
import { signTenant, TENANT_HEADER } from "@/lib/server/core/host-tenant";
import { errorResponse } from "@/lib/server/core/http";
import { requestIdFrom } from "@/lib/server/core/request";
import { applySecurityHeaders } from "@/lib/server/core/security-headers";

const respond = (req: NextRequest, decision: GateDecision, headers: Headers, requestId: string): Response => {
  switch (decision.type) {
    case "next":
      return NextResponse.next({ request: { headers } });
    case "redirect":
      return NextResponse.redirect(decision.location, 308);
    case "deny": {
      const { error } = decision;
      if (req.nextUrl.pathname.startsWith("/api/")) {
        const res = errorResponse(error, requestId);
        res.headers.set("x-request-id", requestId);
        return res;
      }
      // Plain until the gate screens exist.
      return new NextResponse(error.message, {
        status: error.status,
        headers: { "content-type": "text/plain; charset=utf-8", "x-request-id": requestId, ...error.headers },
      });
    }
    case "rewrite": {
      headers.set(TENANT_HEADER, signTenant(decision.tenant));
      const url = req.nextUrl.clone();
      url.pathname = decision.pathname;
      return NextResponse.rewrite(url, { request: { headers } });
    }
  }
};

/** Host → school, gates, namespace rewrite and security headers for every request (design §4.1, §18). */
export async function proxy(req: NextRequest) {
  const requestId = requestIdFrom(req.headers);
  const headers = new Headers(req.headers);
  // Only the proxy may say which tenant a request belongs to.
  headers.delete(TENANT_HEADER);
  headers.set("x-request-id", requestId);

  let res: Response;
  try {
    res = respond(req, await gate(req), headers, requestId);
  } catch (err) {
    res = errorResponse(err, requestId);
  }
  applySecurityHeaders(res.headers);
  return res;
}

export const config = {
  // Static assets skip the proxy; everything else is gated.
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico|txt|xml|webmanifest)$).*)"],
};
