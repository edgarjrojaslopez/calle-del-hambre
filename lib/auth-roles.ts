import type { TruckRole } from "./permissions";

// Qué rol puede hacer cada avance de estado. Sin imports de servidor:
// lo usan tanto el panel en el navegador como la API que lo verifica.
export function puedeAvanzar(rol: TruckRole, siguiente: string): boolean {
  if (rol === "GERENTE") return true;
  switch (siguiente) {
    case "PAGADA":
    case "RECHAZADA":
      return rol === "CAJERO";
    case "EN_PREPARACION":
    case "LISTA":
      return rol === "COCINA";
    case "ENTREGADA":
      return rol === "MESERO";
    default:
      return false; // CANCELADA solo gerente
  }
}
