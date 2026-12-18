import { describe, expect, it } from "vitest";
import { canTransition } from "@/lib/order-status";

describe("flujo de sub-orden por truck", () => {
  it("cocina no prepara antes de confirmar el pago", () => {
    expect(canTransition("PENDIENTE_PAGO", "EN_PREPARACION")).toBe(false);
    expect(canTransition("PENDIENTE_PAGO", "PAGADA")).toBe(true);
  });
  it("avanza pagada -> preparación -> lista -> entregada", () => {
    expect(canTransition("PAGADA", "EN_PREPARACION")).toBe(true);
    expect(canTransition("EN_PREPARACION", "LISTA")).toBe(true);
    expect(canTransition("LISTA", "ENTREGADA")).toBe(true);
  });
  it("una entregada no vuelve atrás", () => {
    expect(canTransition("ENTREGADA", "LISTA")).toBe(false);
  });
});
