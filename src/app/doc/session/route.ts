import { NextRequest, NextResponse } from "next/server";
import { privateHeaders, sessionCookie, sessionSeconds, unlockDocuments } from "../access";

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin !== `https://${host}` &&
      !(process.env.NODE_ENV === "development" && origin === `http://${host}`)) {
    return new Response(null, { status: 403, headers: privateHeaders });
  }

  const form = await request.formData().catch(() => null);
  const pin = form?.get("pin");
  const lock = form?.get("action") === "lock";
  const result = typeof pin === "string" && /^\d{4}$/.test(pin)
    ? await unlockDocuments(pin)
    : { error: "invalid" };

  const location = lock || result.token ? "/doc" : `/doc?error=${result.error}`;
  const response = new NextResponse(null, {
    status: 303,
    headers: { ...privateHeaders, Location: location },
  });

  if (lock || result.token) {
    response.cookies.set(sessionCookie, lock ? "" : (result.token ?? ""), {
      path: "/doc",
      httpOnly: true,
      secure: process.env.NODE_ENV !== "development",
      sameSite: "strict",
      maxAge: lock ? 0 : sessionSeconds,
    });
  }
  return response;
}
