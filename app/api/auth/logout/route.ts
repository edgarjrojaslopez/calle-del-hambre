import { NextResponse } from "next/server";
import { COOKIE_SESION } from "@/lib/session";

export async function POST() {
  const respuesta = NextResponse.json({ ok: true });
  respuesta.cookies.set(COOKIE_SESION, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return respuesta;
}
