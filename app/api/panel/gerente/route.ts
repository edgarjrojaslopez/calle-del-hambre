import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { rolEnTruck, usuarioActual } from "@/lib/auth";

// Panel del gerente: menú, abrir/cerrar, personal.
// Solo GERENTE de ese truck, verificado en el servidor.
// Cambiar precios no altera órdenes ya creadas (tienen su snapshot).

const BodySchema = z.discriminatedUnion("accion", [
  z.object({
    accion: z.literal("crear-plato"),
    foodTruckId: z.number().int().positive(),
    name: z.string().trim().min(2).max(80),
    description: z.string().trim().max(200).optional(),
    priceCents: z.number().int().positive().max(1000000),
    categoryId: z.number().int().positive().optional(),
  }),
  z.object({
    accion: z.literal("editar-plato"),
    foodTruckId: z.number().int().positive(),
    menuItemId: z.number().int().positive(),
    name: z.string().trim().min(2).max(80),
    description: z.string().trim().max(200).optional(),
    priceCents: z.number().int().positive().max(1000000),
    isAvailable: z.boolean(),
  }),
  z.object({
    accion: z.literal("abrir-cerrar"),
    foodTruckId: z.number().int().positive(),
    isOpen: z.boolean(),
  }),
  z.object({
    accion: z.literal("crear-personal"),
    foodTruckId: z.number().int().positive(),
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email(),
    password: z.string().min(6).max(100),
    role: z.enum(["GERENTE", "COCINA", "MESERO", "CAJERO"]),
  }),
  z.object({
    accion: z.literal("estado-personal"),
    foodTruckId: z.number().int().positive(),
    staffId: z.number().int().positive(),
    isActive: z.boolean(),
  }),
]);

export async function POST(request: Request) {
  const usuario = await usuarioActual();
  if (!usuario) {
    return NextResponse.json({ error: "Inicia sesión para continuar." }, { status: 401 });
  }
  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos. Revisa el formulario." }, { status: 400 });
  }
  const datos = parsed.data;
  if (rolEnTruck(usuario, datos.foodTruckId) !== "GERENTE") {
    return NextResponse.json(
      { error: "Solo el gerente de este truck puede hacer esto." },
      { status: 403 },
    );
  }
  const foodTruckId = datos.foodTruckId;

  switch (datos.accion) {
    case "crear-plato": {
      if (datos.categoryId) {
        const cat = await db.category.findFirst({
          where: { id: datos.categoryId, foodTruckId },
        });
        if (!cat) return NextResponse.json({ error: "Categoría no encontrada." }, { status: 404 });
      }
      const plato = await db.menuItem.create({
        data: {
          foodTruckId,
          categoryId: datos.categoryId ?? null,
          name: datos.name,
          description: datos.description || null,
          priceCents: datos.priceCents,
          isAvailable: true,
        },
      });
      return NextResponse.json({ ok: true, id: plato.id });
    }
    case "editar-plato": {
      const plato = await db.menuItem.findFirst({
        where: { id: datos.menuItemId, foodTruckId, deletedAt: null },
      });
      if (!plato) return NextResponse.json({ error: "Plato no encontrado." }, { status: 404 });
      await db.menuItem.update({
        where: { id: plato.id },
        data: {
          name: datos.name,
          description: datos.description || null,
          priceCents: datos.priceCents,
          isAvailable: datos.isAvailable,
        },
      });
      return NextResponse.json({ ok: true });
    }
    case "abrir-cerrar": {
      await db.foodTruck.update({
        where: { id: foodTruckId },
        data: { isOpen: datos.isOpen },
      });
      return NextResponse.json({ ok: true, isOpen: datos.isOpen });
    }
    case "crear-personal": {
      const email = datos.email.toLowerCase();
      const existente = await db.user.findUnique({ where: { email } });
      const persona =
        existente ??
        (await db.user.create({
          data: {
            name: datos.name,
            email,
            passwordHash: await bcrypt.hash(datos.password, 10),
          },
        }));
      await db.truckStaff.upsert({
        where: { foodTruckId_userId: { foodTruckId, userId: persona.id } },
        update: { role: datos.role, isActive: true },
        create: { foodTruckId, userId: persona.id, role: datos.role },
      });
      return NextResponse.json({
        ok: true,
        nota: existente
          ? "Ese correo ya existía: se le dio acceso a este truck con su clave actual."
          : "Personal creado con la clave que fijaste.",
      });
    }
    case "estado-personal": {
      const staff = await db.truckStaff.findFirst({
        where: { id: datos.staffId, foodTruckId },
      });
      if (!staff) return NextResponse.json({ error: "Persona no encontrada." }, { status: 404 });
      if (staff.userId === usuario.id && !datos.isActive) {
        return NextResponse.json(
          { error: "No puedes desactivarte a ti mismo." },
          { status: 400 },
        );
      }
      await db.truckStaff.update({
        where: { id: staff.id },
        data: { isActive: datos.isActive },
      });
      return NextResponse.json({ ok: true });
    }
  }
}
