// Flujo de una sub-orden por truck (SPECS v0.2).
// Cada truck confirma su propio pago antes de que cocina prepare.
export const ORDER_TRUCK_STATUSES = [
  "PENDIENTE_PAGO",
  "PAGADA",
  "EN_PREPARACION",
  "LISTA",
  "ENTREGADA",
  "CANCELADA",
  "RECHAZADA",
] as const;

export type OrderTruckStatus = (typeof ORDER_TRUCK_STATUSES)[number];

export const STATUS_LABEL: Record<OrderTruckStatus, string> = {
  PENDIENTE_PAGO: "Pendiente de pago",
  PAGADA: "Pagada",
  EN_PREPARACION: "En preparación",
  LISTA: "Lista para entregar",
  ENTREGADA: "Entregada",
  CANCELADA: "Cancelada",
  RECHAZADA: "Rechazada",
};

const NEXT: Record<OrderTruckStatus, OrderTruckStatus[]> = {
  PENDIENTE_PAGO: ["PAGADA", "RECHAZADA", "CANCELADA"],
  PAGADA: ["EN_PREPARACION", "CANCELADA"],
  EN_PREPARACION: ["LISTA", "CANCELADA"],
  LISTA: ["ENTREGADA"],
  ENTREGADA: [],
  CANCELADA: [],
  RECHAZADA: [],
};

export function allowedNextStatuses(status: OrderTruckStatus): OrderTruckStatus[] {
  return NEXT[status];
}

export function canTransition(from: OrderTruckStatus, to: OrderTruckStatus): boolean {
  return NEXT[from].includes(to);
}
