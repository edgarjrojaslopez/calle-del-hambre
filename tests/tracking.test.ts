import { describe, expect, it } from "vitest";
import {
  mensajeCliente,
  ordenTerminada,
  pasoActual,
  resumenOrden,
} from "@/lib/tracking";

describe("seguimiento en vivo del cliente", () => {
  it("mapea cada estado a su paso", () => {
    expect(pasoActual("PENDIENTE_PAGO")).toBe(0);
    expect(pasoActual("PAGADA")).toBe(1);
    expect(pasoActual("EN_PREPARACION")).toBe(2);
    expect(pasoActual("LISTA")).toBe(3);
    expect(pasoActual("ENTREGADA")).toBe(4);
    expect(pasoActual("CANCELADA")).toBe(-1);
    expect(pasoActual("RECHAZADA")).toBe(-1);
  });

  it("distingue pago sin reportar de pago esperando confirmación", () => {
    expect(mensajeCliente("PENDIENTE_PAGO", false)).toContain("Falta pagar");
    expect(mensajeCliente("PENDIENTE_PAGO", true)).toContain("Pago reportado");
    expect(mensajeCliente("LISTA", true)).toContain("mesero");
  });

  it("resume la orden completa", () => {
    expect(resumenOrden(["ENTREGADA", "ENTREGADA"])).toContain("Todo entregado");
    expect(resumenOrden(["LISTA", "EN_PREPARACION"])).toContain("ya está lista");
    expect(resumenOrden(["PENDIENTE_PAGO"])).toContain("confirmación de pago");
  });

  it("solo termina cuando todos los trucks cerraron", () => {
    expect(ordenTerminada(["ENTREGADA", "LISTA"])).toBe(false);
    expect(ordenTerminada(["ENTREGADA", "CANCELADA"])).toBe(true);
    expect(ordenTerminada([])).toBe(false);
  });
});
