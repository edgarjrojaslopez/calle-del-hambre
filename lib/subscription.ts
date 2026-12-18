// Suscripción mensual por truck: monto acordado con el cliente.
// Estado efectivo según fecha de vencimiento y días de gracia.

export type EstadoSuscripcion = "PRUEBA" | "ACTIVA" | "VENCIDA" | "SUSPENDIDA";

export interface TruckSuscripcion {
  subscriptionStatus: EstadoSuscripcion;
  subscriptionDueDate: Date | null;
  subscriptionGraceDays: number;
}

export function estadoEfectivo(
  truck: TruckSuscripcion,
  hoy: Date = new Date(),
): EstadoSuscripcion {
  if (truck.subscriptionStatus === "SUSPENDIDA") return "SUSPENDIDA";
  if (!truck.subscriptionDueDate) return truck.subscriptionStatus;
  const vence = truck.subscriptionDueDate.getTime();
  if (hoy.getTime() <= vence) return "ACTIVA";
  const finGracia = vence + truck.subscriptionGraceDays * 24 * 60 * 60 * 1000;
  if (hoy.getTime() <= finGracia) return "VENCIDA"; // en días de gracia
  return "SUSPENDIDA";
}

// Suspendido no recibe pedidos nuevos; en gracia sigue operando.
export function puedeRecibirPedidos(
  truck: TruckSuscripcion,
  hoy: Date = new Date(),
): boolean {
  return estadoEfectivo(truck, hoy) !== "SUSPENDIDA";
}

export function sumarUnMes(fecha: Date): Date {
  const f = new Date(fecha);
  f.setMonth(f.getMonth() + 1);
  return f;
}
