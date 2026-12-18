import { describe, expect, it } from "vitest";
import { formatUsd, tipCents, usdCentsToBs } from "../lib/money";
import { canAccessTruck } from "../lib/permissions";

describe("money", () => {
  it("formatea centavos como dolares", () => {
    expect(formatUsd(1250)).toBe("$12.50");
  });
  it("convierte USD a Bs con la tasa BCV", () => {
    expect(usdCentsToBs(1000, 50)).toBe(500);
  });
  it("calcula la propina opcional por truck", () => {
    expect(tipCents(2000, 10)).toBe(200);
    expect(tipCents(2000, 0)).toBe(0);
  });
});

describe("permisos por truck", () => {
  it("un gerente no puede acceder a otro truck", () => {
    const memberships = [{ foodTruckId: 1, role: "GERENTE" as const }];
    expect(canAccessTruck(memberships, 1)).toBe(true);
    expect(canAccessTruck(memberships, 2)).toBe(false);
  });
});
