// Seguimiento en vivo para el cliente (Fase 5).
// Lógica pura: traduce el estado de cada sub-orden por truck a los pasos
// que ve el cliente en su enlace privado de seguimiento.
import type { OrderTruckStatus } from "@/lib/order-status";

export const PASOS_SEGUIMIENTO = [
  "Pago",
  "Confirmado",
  "En preparación",
  "Lista",
  "Entregada",
] as const;

// Índice del paso actual (0..4). -1 si la sub-orden fue cancelada/rechazada.
export function pasoActual(status: OrderTruckStatus): number {
  switch (status) {
    case "PENDIENTE_PAGO":
      return 0;
    case "PAGADA":
      return 1;
    case "EN_PREPARACION":
      return 2;
    case "LISTA":
      return 3;
    case "ENTREGADA":
      return 4;
    case "CANCELADA":
    case "RECHAZADA":
      return -1;
  }
}

export function esEstadoFinal(status: OrderTruckStatus): boolean {
  return status === "ENTREGADA" || status === "CANCELADA" || status === "RECHAZADA";
}

// Mensaje corto y claro para el cliente según el estado y si ya reportó pago.
export function mensajeCliente(
  status: OrderTruckStatus,
  pagoReportado: boolean,
): string {
  switch (status) {
    case "PENDIENTE_PAGO":
      return pagoReportado
        ? "Pago reportado. Esperando que el truck lo confirme."
        : "Falta pagar directo a este truck y reportar el pago.";
    case "PAGADA":
      return "Pago confirmado. Tu pedido entró a la cocina.";
    case "EN_PREPARACION":
      return "En preparación. Ya están cocinando tu pedido.";
    case "LISTA":
      return "¡Lista! El mesero la lleva a tu mesa.";
    case "ENTREGADA":
      return "Entregada. ¡Buen provecho!";
    case "CANCELADA":
      return "Esta parte de tu orden fue cancelada. Habla con el truck.";
    case "RECHAZADA":
      return "El truck rechazó esta parte de tu orden. Habla con el truck.";
  }
}

// Resumen de la orden completa a partir de los estados por truck.
export function resumenOrden(statuses: OrderTruckStatus[]): string {
  if (statuses.length === 0) return "Sin pedidos.";
  if (statuses.every((s) => s === "ENTREGADA")) {
    return "Todo entregado. ¡Buen provecho!";
  }
  if (statuses.every(esEstadoFinal)) {
    return "Orden cerrada.";
  }
  const listas = statuses.filter((s) => s === "LISTA").length;
  if (listas > 0) {
    return listas === 1
      ? "Una parte de tu orden ya está lista."
      : `${listas} partes de tu orden ya están listas.`;
  }
  if (statuses.some((s) => s === "EN_PREPARACION" || s === "PAGADA")) {
    return "Tu orden está en marcha.";
  }
  return "Esperando la confirmación de pago de cada truck.";
}

// La página deja de consultar cuando todos los trucks llegaron a un
// estado final (entregada, cancelada o rechazada).
export function ordenTerminada(statuses: OrderTruckStatus[]): boolean {
  return statuses.length > 0 && statuses.every(esEstadoFinal);
}
