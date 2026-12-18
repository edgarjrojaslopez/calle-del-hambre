import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { usuarioActual } from "@/lib/auth";
import { sumarUnMes } from "@/lib/subscription";

// Admin de la plaza (solo súper admin): trucks y suscripciones.
// Monto acordado con el cliente; registrar pago extiende un mes.

const BodySchema = z.discriminatedUnion("accion", [
  z.object({
    accion: z.literal("fijar-monto"),
    foodTruckId: z.number().int().positive(),
    amountCents: z.number().int().min(0).max(1000000),
    graceDays: z.number().int().min(0).max(30),
  }),
  z.object({
    accion: z.literal("registrar-pago"),
    foodTruckId: z.number().int().positive(),
    method: z.enum(["PAGO_MOVIL", "TRANSFERENCIA", "ZELLE", "EFECTIVO_USD", "EFECTIVO_BS", "TARJETA", "OTRO"]),
    reference: z.string().trim().max(80).optional(),
  }),
  z.object({
    accion: z.literal("suspender"),
    foodTruckId: z.number().int().positive(),
    suspender: z.boolean(),
  }),
  z.object({
    accion: z.literal("crear-truck"),
    name: z.string().trim().min(2).max(80),
    amountCents: z.number().int().min(0).max(1000000),
  }),
]);

function slugify(name: string) {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function POST(request: Request) {
  const usuario = await usuarioActual();
  if (!usuario?.isSuperAdmin) {
    return NextResponse.json(
      { error: "Solo el administrador de la plaza puede hacer esto." },
      { status: 403 },
    );
  }
  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
  }
  const datos = parsed.data;

  switch (datos.accion) {
    case "crear-truck": {
      const plaza = await db.plaza.findFirst({ orderBy: { id: "asc" } });
      if (!plaza) return NextResponse.json({ error: "No hay plaza creada." }, { status: 400 });
      let slug = slugify(datos.name) || "truck";
      const existe = await db.foodTruck.findFirst({ where: { plazaId: plaza.id, slug } });
      if (existe) slug = `${slug}-${Date.now().toString(36)}`;
      const truck = await db.foodTruck.create({
        data: {
          plazaId: plaza.id,
          name: datos.name,
          slug,
          isOpen: false,
          subscriptionStatus: "PRUEBA",
          subscriptionAmountCents: datos.amountCents,
        },
      });
      return NextResponse.json({
        ok: true,
        nota: `Truck «${truck.name}» creado en prueba (cerrado). Su gerente lo abre desde su panel; créale el personal desde el panel del gerente entrando tú como admin.`,
      });
    }
    case "fijar-monto": {
      await db.foodTruck.update({
        where: { id: datos.foodTruckId },
        data: {
          subscriptionAmountCents: datos.amountCents,
          subscriptionGraceDays: datos.graceDays,
        },
      });
      return NextResponse.json({
        ok: true,
        nota: "Monto acordado actualizado. No altera períodos ya pagados.",
      });
    }
    case "registrar-pago": {
      const truck = await db.foodTruck.findUnique({ where: { id: datos.foodTruckId } });
      if (!truck) return NextResponse.json({ error: "Truck no encontrado." }, { status: 404 });
      const hoy = new Date();
      // Si pagó antes de vencer, el mes se suma desde el vencimiento actual.
      const inicio =
        truck.subscriptionDueDate && truck.subscriptionDueDate > hoy
          ? truck.subscriptionDueDate
          : hoy;
      const fin = sumarUnMes(inicio);
      await db.$transaction([
        db.subscription.create({
          data: {
            foodTruckId: truck.id,
            amountCents: truck.subscriptionAmountCents,
            periodStart: inicio,
            periodEnd: fin,
            status: "ACTIVA",
            paidAt: hoy,
            method: datos.method,
            reference: datos.reference || null,
          },
        }),
        db.foodTruck.update({
          where: { id: truck.id },
          data: { subscriptionStatus: "ACTIVA", subscriptionDueDate: fin },
        }),
      ]);
      return NextResponse.json({
        ok: true,
        nota: `Pago registrado. ${truck.name} queda activo hasta el ${fin.toLocaleDateString("es-VE")}.`,
      });
    }
    case "suspender": {
      await db.foodTruck.update({
        where: { id: datos.foodTruckId },
        data: { subscriptionStatus: datos.suspender ? "SUSPENDIDA" : "PRUEBA" },
      });
      return NextResponse.json({
        ok: true,
        nota: datos.suspender
          ? "Truck suspendido: deja de recibir pedidos de inmediato."
          : "Suspensión levantada (queda en prueba hasta registrar pago).",
      });
    }
  }
}
