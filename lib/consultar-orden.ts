// Consulta de seguimiento por el token privado de la orden (Fase 5).
// El token (Order.sessionToken) es el enlace que recibe el cliente al
// confirmar; sin ese token no se puede ver la orden. No se expone el
// teléfono del cliente.
import { db } from "@/lib/db";
import type { OrderTruckStatus } from "@/lib/order-status";

export interface TruckSeguimiento {
  orderTruckId: number;
  truckName: string;
  status: OrderTruckStatus;
  subtotalCents: number;
  tipCents: number;
  totalCents: number;
  pagoReportado: boolean;
  pagoConfirmado: boolean;
  items: { name: string; quantity: number; unitPriceCents: number }[];
}

export interface OrdenSeguimiento {
  orderId: number;
  tableLabel: string;
  customerName: string;
  exchangeRate: number;
  totalCents: number;
  createdAt: string;
  trucks: TruckSeguimiento[];
}

export async function consultarOrdenPorToken(
  token: string,
): Promise<OrdenSeguimiento | null> {
  if (!token || token.length < 10 || token.length > 100) return null;
  const orden = await db.order.findUnique({
    where: { sessionToken: token },
    include: {
      table: true,
      orderTrucks: {
        orderBy: { id: "asc" },
        include: {
          foodTruck: true,
          items: true,
          payments: { orderBy: { id: "desc" } },
        },
      },
    },
  });
  if (!orden) return null;
  return {
    orderId: orden.id,
    tableLabel: orden.table.label,
    customerName: orden.customerName,
    exchangeRate: Number(orden.exchangeRateSnapshot),
    totalCents: orden.totalCents,
    createdAt: orden.createdAt.toISOString(),
    trucks: orden.orderTrucks.map((ot) => ({
      orderTruckId: ot.id,
      truckName: ot.foodTruck.name,
      status: ot.status,
      subtotalCents: ot.subtotalCents,
      tipCents: ot.tipCents,
      totalCents: ot.totalCents,
      // Reportado = trae referencia, es efectivo reportado (sin referencia)
      // o el truck ya lo confirmó/rechazó. El pago inicial nace PENDIENTE,
      // sin referencia y con método PAGO_MOVIL por defecto.
      pagoReportado: ot.payments.some(
        (p) =>
          (p.reference !== null && p.reference.trim() !== "") ||
          p.method === "EFECTIVO_USD" ||
          p.method === "EFECTIVO_BS" ||
          p.status !== "PENDIENTE",
      ),
      pagoConfirmado: ot.payments.some((p) => p.status === "CONFIRMADO"),
      items: ot.items.map((i) => ({
        name: i.nameSnapshot,
        quantity: i.quantity,
        unitPriceCents: i.unitPriceCents,
      })),
    })),
  };
}
