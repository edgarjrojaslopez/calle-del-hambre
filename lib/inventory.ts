import type { Prisma } from "@prisma/client";

// Descuento automático de inventario según recetas.
// Se ejecuta cuando cocina empieza a preparar (EN_PREPARACION).
// Idempotente: si ya hay movimientos SALIDA para esta sub-orden, no repite.
export async function descontarInventario(
  tx: Prisma.TransactionClient,
  orderTruckId: number,
): Promise<{ descontados: number }> {
  const yaDescontado = await tx.inventoryMovement.count({
    where: { orderTruckId, type: "SALIDA" },
  });
  if (yaDescontado > 0) return { descontados: 0 };

  const suborden = await tx.orderTruck.findUnique({
    where: { id: orderTruckId },
    include: {
      items: {
        include: { menuItem: { include: { recipes: true } } },
      },
    },
  });
  if (!suborden) return { descontados: 0 };

  // Sumar consumo por ingrediente: receta × cantidad pedida
  const consumo = new Map<number, number>();
  for (const item of suborden.items) {
    for (const receta of item.menuItem.recipes) {
      const total = Number(receta.qtyPerUnit) * item.quantity;
      consumo.set(
        receta.ingredientId,
        (consumo.get(receta.ingredientId) ?? 0) + total,
      );
    }
  }

  for (const [ingredientId, qty] of consumo.entries()) {
    await tx.ingredient.update({
      where: { id: ingredientId },
      data: { stockQty: { decrement: qty } },
    });
    await tx.inventoryMovement.create({
      data: {
        ingredientId,
        type: "SALIDA",
        qty,
        reason: `Consumo por orden #${suborden.orderId}`,
        orderTruckId,
      },
    });
  }
  return { descontados: consumo.size };
}

export function esStockBajo(stockQty: number, minStock: number): boolean {
  return stockQty <= minStock;
}
