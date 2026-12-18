import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import {
  COOKIE_SESION,
  DURACION_SESION_SEGUNDOS,
  crearTokenSesion,
} from "@/lib/session";

const BodySchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(200),
});

export async function POST(request: Request) {
  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Correo o clave inválidos." }, { status: 400 });
  }
  const { email, password } = parsed.data;
  const usuario = await db.user.findUnique({
    where: { email: email.toLowerCase() },
    include: {
      memberships: {
        where: { isActive: true },
        include: { foodTruck: true },
      },
    },
  });
  // Mismo mensaje si el correo no existe o la clave está mal.
  if (!usuario || !(await bcrypt.compare(password, usuario.passwordHash))) {
    return NextResponse.json(
      { error: "Correo o clave incorrectos." },
      { status: 401 },
    );
  }

  const destino = usuario.isSuperAdmin
    ? "/admin"
    : usuario.memberships[0]
      ? `/panel/${usuario.memberships[0].foodTruck.slug}`
      : null;
  if (!destino) {
    return NextResponse.json(
      { error: "Tu usuario no pertenece a ningún truck todavía." },
      { status: 403 },
    );
  }

  const respuesta = NextResponse.json({
    name: usuario.name,
    destino,
    trucks: usuario.memberships.map((m) => ({
      slug: m.foodTruck.slug,
      name: m.foodTruck.name,
      role: m.role,
    })),
  });
  respuesta.cookies.set(COOKIE_SESION, crearTokenSesion(usuario.id), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: DURACION_SESION_SEGUNDOS,
  });
  return respuesta;
}
