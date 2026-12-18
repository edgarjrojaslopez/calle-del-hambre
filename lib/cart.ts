import { tipCents } from "./money";

export interface CartLine {
  menuItemId: number;
  foodTruckId: number;
  truckName: string;
  name: string;
  unitPriceCents: number;
  quantity: number;
}

export interface TruckSubtotal {
  foodTruckId: number;
  truckName: string;
  subtotalCents: number;
  tipPercent: 0 | 5 | 10;
  tipCents: number;
  totalCents: number;
  lines: CartLine[];
}

// Agrupa el carrito por truck: un pago por truck, propina opcional por truck.
export function agruparPorTruck(
  lines: CartLine[],
  tipPercentByTruck: Record<number, 0 | 5 | 10>,
): TruckSubtotal[] {
  const porTruck = new Map<number, TruckSubtotal>();
  for (const line of lines) {
    if (line.quantity <= 0) continue;
    const actual =
      porTruck.get(line.foodTruckId) ??
      ({
        foodTruckId: line.foodTruckId,
        truckName: line.truckName,
        subtotalCents: 0,
        tipPercent: tipPercentByTruck[line.foodTruckId] ?? 0,
        tipCents: 0,
        totalCents: 0,
        lines: [],
      } satisfies TruckSubtotal);
    actual.lines.push(line);
    actual.subtotalCents += line.unitPriceCents * line.quantity;
    porTruck.set(line.foodTruckId, actual);
  }
  for (const truck of porTruck.values()) {
    truck.tipCents = tipCents(truck.subtotalCents, truck.tipPercent);
    truck.totalCents = truck.subtotalCents + truck.tipCents;
  }
  return [...porTruck.values()].sort((a, b) =>
    a.truckName.localeCompare(b.truckName),
  );
}

export function totalCarritoCents(trucks: TruckSubtotal[]): number {
  return trucks.reduce((sum, t) => sum + t.totalCents, 0);
}
