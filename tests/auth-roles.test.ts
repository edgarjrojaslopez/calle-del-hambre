import { describe, expect, it } from "vitest";
import { puedeAvanzar } from "../lib/auth-roles";

describe("roles del personal", () => {
  it("cada rol solo hace su parte", () => {
    expect(puedeAvanzar("CAJERO", "PAGADA")).toBe(true);
    expect(puedeAvanzar("CAJERO", "EN_PREPARACION")).toBe(false);
    expect(puedeAvanzar("COCINA", "EN_PREPARACION")).toBe(true);
    expect(puedeAvanzar("COCINA", "ENTREGADA")).toBe(false);
    expect(puedeAvanzar("MESERO", "ENTREGADA")).toBe(true);
    expect(puedeAvanzar("MESERO", "PAGADA")).toBe(false);
  });
  it("el gerente puede todo y cancelar es solo del gerente", () => {
    expect(puedeAvanzar("GERENTE", "CANCELADA")).toBe(true);
    expect(puedeAvanzar("COCINA", "CANCELADA")).toBe(false);
  });
});
