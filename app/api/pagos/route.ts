import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";

// El cliente reporta el pago que hizo directo a un truck
// (pago móvil, transferencia, efectivo, etc.) con su referencia.
// El pago queda PENDIENTE hasta que el truck lo confirme en su panel;
// recién ahí la cocina arranca. No hay pasarela automática en esta fase.

const BodySchema = z.object({
  orderId: z.number().int().positive(),
  orderTruckId: z.number().int().positive(),
  method: z.enum([
    "PAGO_MOVIL",
    "TRANSFERENCIA",
    "EFECTIVO_USD",
    "EFECTIVO_BS",
    "ZELLE",
    "BINANCE_USDT",
    "OTRO",
  ]),
  reference: z.string().trim().max(80).optional(),
});

export async function POST(request: Request) {
  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos del pago inválidos." }, { status: 400 });
  }
  const { orderId, orderTruckId, method, reference } = parsed.data;

  const esEfectivo = method === "EFECTIVO_USD" || method === "EFECTIVO_BS";
  if (!esEfectivo && (!reference || reference.length < 4)) {
    return NextResponse.json(
      { error: "Escribe el número de referencia de tu pago." },
      { status: 400 },
    );
  }

  const orderTruck = await db.orderTruck.findFirst({
    where: { id: orderTruckId, orderId },
    include: { payments: { orderBy: { createdAt: "desc" } } },
  });
  if (!orderTruck) {
    return NextResponse.json({ error: "Orden no encontrada." }, { status: 404 });
  }
  if (orderTruck.status !== "PENDIENTE_PAGO") {
    return NextResponse.json(
      { error: "Esta parte de la orden ya no está pendiente de pago." },
      { status: 409 },
    );
  }

  const pendiente = orderTruck.payments.find((p) => p.status === "PENDIENTE");
  const datos = {
    method,
    reference: reference || null,
    amountCents: orderTruck.totalCents,
    currency: "USD",
    status: "PENDIENTE" as const,
  };
  const pago = pendiente
    ? await db.payment.update({ where: { id: pendiente.id }, data: datos })
    : await db.payment.create({ data: { orderTruckId, ...datos } });

  return NextResponse.json({
    paymentId: pago.id,
    orderTruckId,
    status: "PAGO_REPORTADO",
    message:
      "Pago reportado. El truck lo confirma y su cocina arranca apenas lo verifique.",
  });
}
