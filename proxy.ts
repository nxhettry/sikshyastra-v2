import { type NextRequest, NextResponse } from "next/server";
import { gate } from "@/lib/server/core/gate";
import { signTenant, TENANT_HEADER } from "@/lib/server/core/host-tenant";
import { errorResponse } from "@/lib/server/core/http";
import { requestIdFrom } from "@/lib/server/core/request";

/** Host → school, gates and namespace rewrite for every request (design §4.1). */
export async function proxy(req: NextRequest) {
  const requestId = requestIdFrom(req.headers);
  const headers = new Headers(req.headers);
  // Only the proxy may say which tenant a request belongs to.
  headers.delete(TENANT_HEADER);
  headers.set("x-request-id", requestId);

  let decision;
  try {
    decision = await gate(req);
  } catch (err) {
    return errorResponse(err, requestId);
  }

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
      // Plain until the gate screens exist (they come with the UI kit).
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
}

export const config = {
  // Static assets skip the proxy; everything else is gated.
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico|txt|xml|webmanifest)$).*)"],
};
