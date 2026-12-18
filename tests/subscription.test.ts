import { describe, expect, it } from "vitest";
import { estadoEfectivo, puedeRecibirPedidos, sumarUnMes } from "../lib/subscription";

const hoy = new Date("2026-12-17T12:00:00");
const base = { subscriptionStatus: "ACTIVA" as const, subscriptionGraceDays: 5 };

describe("suscripción", () => {
  it("activa antes del vencimiento", () => {
    const t = { ...base, subscriptionDueDate: new Date("2026-12-20T12:00:00") };
    expect(estadoEfectivo(t, hoy)).toBe("ACTIVA");
    expect(puedeRecibirPedidos(t, hoy)).toBe(true);
  });
  it("vencida en gracia sigue recibiendo pedidos", () => {
    const t = { ...base, subscriptionDueDate: new Date("2026-12-15T12:00:00") };
    expect(estadoEfectivo(t, hoy)).toBe("VENCIDA");
    expect(puedeRecibirPedidos(t, hoy)).toBe(true);
  });
  it("pasada la gracia queda suspendida y no recibe pedidos", () => {
    const t = { ...base, subscriptionDueDate: new Date("2026-12-10T12:00:00") };
    expect(estadoEfectivo(t, hoy)).toBe("SUSPENDIDA");
    expect(puedeRecibirPedidos(t, hoy)).toBe(false);
  });
  it("suspensión manual manda aunque no haya vencido", () => {
    const t = {
      subscriptionStatus: "SUSPENDIDA" as const,
      subscriptionGraceDays: 5,
      subscriptionDueDate: new Date("2027-01-01T12:00:00"),
    };
    expect(estadoEfectivo(t, hoy)).toBe("SUSPENDIDA");
  });
  it("suma un mes calendario", () => {
    expect(sumarUnMes(new Date("2026-12-17T12:00:00")).getMonth()).toBe(0);
  });
});
