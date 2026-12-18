import { describe, expect, it } from "vitest";
import { esStockBajo } from "../lib/inventory";

describe("inventario", () => {
  it("alerta cuando el stock llega al mínimo", () => {
    expect(esStockBajo(2, 2)).toBe(true);
    expect(esStockBajo(1.5, 2)).toBe(true);
    expect(esStockBajo(5, 2)).toBe(false);
  });
});
