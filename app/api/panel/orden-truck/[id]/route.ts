import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { canTransition, ORDER_TRUCK_STATUSES } from "@/lib/order-status";
import { puedeAvanzar, rolEnTruck, usuarioActual } from "@/lib/auth";
import { descontarInventario } from "@/lib/inventory";

// El truck avanza su sub-orden, con login y rol verificados en el servidor.
// Confirmar pago marca también el pago pendiente como CONFIRMADO.
const BodySchema = z.object({ status: z.enum(ORDER_TRUCK_STATUSES) });

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const orderTruckId = Number(id);
  if (!Number.isInteger(orderTruckId) || orderTruckId <= 0) {
    return NextResponse.json({ error: "Orden no válida." }, { status: 400 });
  }
  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Estado no válido." }, { status: 400 });
  }
  const next = parsed.data.status;

  const usuario = await usuarioActual();
  if (!usuario) {
    return NextResponse.json({ error: "Inicia sesión para continuar." }, { status: 401 });
  }
  const actual = await db.orderTruck.findUnique({ where: { id: orderTruckId } });
  if (!actual) {
    return NextResponse.json({ error: "Orden no encontrada." }, { status: 404 });
  }
  const rol = rolEnTruck(usuario, actual.foodTruckId);
  if (!rol) {
    return NextResponse.json(
      { error: "Tu usuario no pertenece a este truck." },
      { status: 403 },
    );
  }
  if (!puedeAvanzar(rol, next)) {
    return NextResponse.json(
      { error: `Tu rol (${rol}) no puede hacer este paso.` },
      { status: 403 },
    );
  }
  if (!canTransition(actual.status, next)) {
    return NextResponse.json(
      { error: `No se puede pasar de ${actual.status} a ${next}. Actualiza el panel.` },
      { status: 409 },
    );
  }

  const now = new Date();
  const updated = await db.$transaction(async (tx) => {
    if (next === "PAGADA") {
      await tx.payment.updateMany({
        where: { orderTruckId, status: "PENDIENTE" },
        data: { status: "CONFIRMADO", confirmedAt: now, confirmedById: usuario.id },
      });
    }
    if (next === "RECHAZADA") {
      await tx.payment.updateMany({
        where: { orderTruckId, status: "PENDIENTE" },
        data: { status: "RECHAZADO" },
      });
    }
    if (next === "EN_PREPARACION") {
      await descontarInventario(tx, orderTruckId);
    }
    return tx.orderTruck.update({
      where: { id: orderTruckId },
      data: {
        status: next,
        acceptedAt: next === "EN_PREPARACION" ? now : undefined,
        readyAt: next === "LISTA" ? now : undefined,
        deliveredAt: next === "ENTREGADA" ? now : undefined,
        deliveredById: next === "ENTREGADA" ? usuario.id : undefined,
      },
    });
  });

  return NextResponse.json({ id: updated.id, status: updated.status });
}
