import { describe, expect, it } from "vitest";
import { agruparPorTruck, totalCarritoCents } from "../lib/cart";

describe("carrito multi-truck", () => {
  it("agrupa por truck con propina opcional por truck", () => {
    const trucks = agruparPorTruck(
      [
        { menuItemId: 1, foodTruckId: 1, truckName: "Truck A", name: "Burger", unitPriceCents: 650, quantity: 2 },
        { menuItemId: 2, foodTruckId: 2, truckName: "Truck B", name: "Arepa", unitPriceCents: 500, quantity: 1 },
      ],
      { 1: 10, 2: 0 },
    );
    expect(trucks).toHaveLength(2);
    expect(trucks[0].subtotalCents).toBe(1300);
    expect(trucks[0].tipCents).toBe(130);
    expect(trucks[0].totalCents).toBe(1430);
    expect(trucks[1].totalCents).toBe(500);
    expect(totalCarritoCents(trucks)).toBe(1930);
  });

  it("ignora cantidades en cero", () => {
    const trucks = agruparPorTruck(
      [{ menuItemId: 1, foodTruckId: 1, truckName: "A", name: "X", unitPriceCents: 100, quantity: 0 }],
      {},
    );
    expect(trucks).toHaveLength(0);
  });
});
