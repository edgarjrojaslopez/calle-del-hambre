import { describe, expect, it } from "vitest";
import { usdABs } from "../lib/bcv";

describe("tasa BCV", () => {
  it("convierte USD a Bs redondeando a 2 decimales", () => {
    expect(usdABs(6.5, 939.3233)).toBe(6105.6);
    expect(usdABs(0, 939.3233)).toBe(0);
  });
});
