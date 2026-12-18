import { NextResponse } from "next/server";
import { z } from "zod";
import { randomUUID } from "crypto";
import { db } from "@/lib/db";
import { obtenerTasaBcv } from "@/lib/bcv";
import { tipCents } from "@/lib/money";
import { puedeRecibirPedidos } from "@/lib/subscription";

// Crea una orden de invitado desde el QR de mesa.
// Los precios SIEMPRE se leen de la base de datos, nunca del cliente.
// La orden se divide en una sub-orden por truck, con un pago pendiente
// por truck (cada truck cobra directo en su cuenta).

const BodySchema = z.object({
  tableToken: z.string().min(1),
  customerName: z.string().trim().min(2).max(80),
  customerPhone: z.string().trim().min(7).max(30),
  items: z
    .array(
      z.object({
        menuItemId: z.number().int().positive(),
        quantity: z.number().int().min(1).max(50),
        notes: z.string().trim().max(200).optional(),
      }),
    )
    .min(1)
    .max(100),
  tipPercentByTruck: z
    .record(z.string(), z.union([z.literal(0), z.literal(5), z.literal(10)]))
    .default({}),
});

export async function POST(request: Request) {
  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Datos de la orden inválidos. Revisa nombre, teléfono y platos." },
      { status: 400 },
    );
  }
  const { tableToken, customerName, customerPhone, items, tipPercentByTruck } =
    parsed.data;

  const mesa = await db.plazaTable.findUnique({
    where: { qrToken: tableToken },
    include: { plaza: true },
  });
  if (!mesa || !mesa.isActive || !mesa.plaza.isActive) {
    return NextResponse.json({ error: "Mesa no válida." }, { status: 404 });
  }

  const ids = [...new Set(items.map((i) => i.menuItemId))];
  const platos = await db.menuItem.findMany({
    where: {
      id: { in: ids },
      isAvailable: true,
      deletedAt: null,
      foodTruck: { plazaId: mesa.plazaId, isOpen: true, deletedAt: null },
    },
    include: { foodTruck: { include: { paymentMethods: { where: { isActive: true } } } } },
  });
  if (platos.length !== ids.length) {
    return NextResponse.json(
      { error: "Algún plato ya no está disponible. Actualiza el menú e inténtalo de nuevo." },
      { status: 409 },
    );
  }
  const platoPorId = new Map(platos.map((p) => [p.id, p]));

  let tasa: number;
  try {
    tasa = (await obtenerTasaBcv()).tasa;
  } catch {
    const ultima = await db.exchangeRate.findFirst({
      where: { plazaId: mesa.plazaId },
      orderBy: { effectiveAt: "desc" },
    });
    if (!ultima) {
      return NextResponse.json(
        { error: "No hay tasa BCV disponible ahora. Inténtalo en unos minutos." },
        { status: 503 },
      );
    }
    tasa = Number(ultima.rate);
  }

  // Agrupar por truck con precios del servidor
  type Linea = {
    menuItemId: number;
    nameSnapshot: string;
    unitPriceCents: number;
    quantity: number;
    notes?: string;
  };
    const suspendido = platos.find((plato) => !puedeRecibirPedidos(plato.foodTruck));
  if (suspendido) {
    return NextResponse.json(
      { error: `${suspendido.foodTruck.name} no está recibiendo pedidos en este momento.` },
      { status: 409 },
    );
  }

const porTruck = new Map<
    number,
    { truckName: string; lines: Linea[]; subtotalCents: number; paymentMethods: unknown }
  >();
  for (const item of items) {
    const plato = platoPorId.get(item.menuItemId)!;
    const grupo =
      porTruck.get(plato.foodTruckId) ??
      {
        truckName: plato.foodTruck.name,
        lines: [],
        subtotalCents: 0,
        paymentMethods: plato.foodTruck.paymentMethods.map((m) => ({
          method: m.method,
          accountDetails: m.accountDetails,
        })),
      };
    grupo.lines.push({
      menuItemId: plato.id,
      nameSnapshot: plato.name,
      unitPriceCents: plato.priceCents,
      quantity: item.quantity,
      notes: item.notes,
    });
    grupo.subtotalCents += plato.priceCents * item.quantity;
    porTruck.set(plato.foodTruckId, grupo);
  }

  const trucks = [...porTruck.entries()].map(([foodTruckId, grupo]) => {
    const percent = tipPercentByTruck[String(foodTruckId)] ?? 0;
    const propina = tipCents(grupo.subtotalCents, percent);
    return {
      foodTruckId,
      truckName: grupo.truckName,
      lines: grupo.lines,
      subtotalCents: grupo.subtotalCents,
      tipCents: propina,
      totalCents: grupo.subtotalCents + propina,
      paymentMethods: grupo.paymentMethods,
    };
  });
  const totalCents = trucks.reduce((s, t) => s + t.totalCents, 0);

  const orden = await db.$transaction(async (tx) => {
    await tx.exchangeRate.create({
      data: { plazaId: mesa.plazaId, rate: tasa, source: "BCV_AUTO" },
    });
    return tx.order.create({
      data: {
        plazaId: mesa.plazaId,
        tableId: mesa.id,
        customerName,
        customerPhone,
        sessionToken: randomUUID(),
        totalCents,
        exchangeRateSnapshot: tasa,
        orderTrucks: {
          create: trucks.map((t) => ({
            foodTruckId: t.foodTruckId,
            status: "PENDIENTE_PAGO" as const,
            subtotalCents: t.subtotalCents,
            tipCents: t.tipCents,
            totalCents: t.totalCents,
            items: { create: t.lines },
            payments: {
              create: {
                method: "PAGO_MOVIL" as const,
                amountCents: t.totalCents,
                currency: "USD",
                status: "PENDIENTE" as const,
              },
            },
          })),
        },
      },
      include: { orderTrucks: true },
    });
  });

  return NextResponse.json(
    {
      orderId: orden.id,
      // Enlace privado de seguimiento en vivo: /orden/<trackingToken>
      trackingToken: orden.sessionToken,
      tableLabel: mesa.label,
      exchangeRate: tasa,
      totalCents,
      trucks: trucks.map((t) => ({
        orderTruckId: orden.orderTrucks.find((ot) => ot.foodTruckId === t.foodTruckId)?.id,
        foodTruckId: t.foodTruckId,
        truckName: t.truckName,
        subtotalCents: t.subtotalCents,
        tipCents: t.tipCents,
        totalCents: t.totalCents,
        status: "PENDIENTE_PAGO",
        paymentMethods: t.paymentMethods,
      })),
    },
    { status: 201 },
  );
}
