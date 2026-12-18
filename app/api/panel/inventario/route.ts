import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { rolEnTruck, usuarioActual } from "@/lib/auth";

// Inventario del gerente: ingredientes, ajustes, compras a proveedores
// y recetas. Solo GERENTE del truck (verificado en el servidor).

const BodySchema = z.discriminatedUnion("accion", [
  z.object({
    accion: z.literal("crear-ingrediente"),
    foodTruckId: z.number().int().positive(),
    name: z.string().trim().min(2).max(80),
    unit: z.string().trim().min(1).max(20),
    stockQty: z.number().min(0).max(100000),
    minStock: z.number().min(0).max(100000),
  }),
  z.object({
    accion: z.literal("ajustar-stock"),
    foodTruckId: z.number().int().positive(),
    ingredientId: z.number().int().positive(),
    delta: z.number().min(-100000).max(100000).refine((n) => n !== 0),
    reason: z.string().trim().min(2).max(120),
  }),
  z.object({
    accion: z.literal("crear-proveedor"),
    foodTruckId: z.number().int().positive(),
    name: z.string().trim().min(2).max(80),
    phone: z.string().trim().max(30).optional(),
  }),
  z.object({
    accion: z.literal("registrar-compra"),
    foodTruckId: z.number().int().positive(),
    supplierId: z.number().int().positive(),
    ingredientId: z.number().int().positive(),
    qty: z.number().positive().max(100000),
    totalCents: z.number().int().min(0).max(100000000),
    paidCents: z.number().int().min(0).max(100000000),
  }),
  z.object({
    accion: z.literal("crear-receta"),
    foodTruckId: z.number().int().positive(),
    menuItemId: z.number().int().positive(),
    ingredientId: z.number().int().positive(),
    qtyPerUnit: z.number().positive().max(100000),
  }),
]);

export async function POST(request: Request) {
  const usuario = await usuarioActual();
  if (!usuario) {
    return NextResponse.json({ error: "Inicia sesión para continuar." }, { status: 401 });
  }
  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos. Revisa el formulario." }, { status: 400 });
  }
  const datos = parsed.data;
  if (rolEnTruck(usuario, datos.foodTruckId) !== "GERENTE") {
    return NextResponse.json(
      { error: "Solo el gerente de este truck puede tocar el inventario." },
      { status: 403 },
    );
  }
  const foodTruckId = datos.foodTruckId;

  switch (datos.accion) {
    case "crear-ingrediente": {
      const existe = await db.ingredient.findFirst({
        where: { foodTruckId, name: datos.name },
      });
      if (existe) {
        return NextResponse.json({ error: "Ese ingrediente ya existe en este truck." }, { status: 409 });
      }
      const ing = await db.ingredient.create({
        data: {
          foodTruckId,
          name: datos.name,
          unit: datos.unit,
          stockQty: datos.stockQty,
          minStock: datos.minStock,
        },
      });
      if (datos.stockQty > 0) {
        await db.inventoryMovement.create({
          data: {
            ingredientId: ing.id,
            type: "ENTRADA",
            qty: datos.stockQty,
            reason: "Stock inicial",
            createdById: usuario.id,
          },
        });
      }
      return NextResponse.json({ ok: true, id: ing.id });
    }
    case "ajustar-stock": {
      const ing = await db.ingredient.findFirst({
        where: { id: datos.ingredientId, foodTruckId },
      });
      if (!ing) return NextResponse.json({ error: "Ingrediente no encontrado." }, { status: 404 });
      await db.$transaction([
        db.ingredient.update({
          where: { id: ing.id },
          data: { stockQty: { increment: datos.delta } },
        }),
        db.inventoryMovement.create({
          data: {
            ingredientId: ing.id,
            type: datos.delta > 0 ? "ENTRADA" : "AJUSTE",
            qty: Math.abs(datos.delta),
            reason: datos.reason,
            createdById: usuario.id,
          },
        }),
      ]);
      return NextResponse.json({ ok: true });
    }
    case "crear-proveedor": {
      const prov = await db.supplier.create({
        data: { foodTruckId, name: datos.name, phone: datos.phone || null },
      });
      return NextResponse.json({ ok: true, id: prov.id });
    }
    case "registrar-compra": {
      const [prov, ing] = await Promise.all([
        db.supplier.findFirst({ where: { id: datos.supplierId, foodTruckId } }),
        db.ingredient.findFirst({ where: { id: datos.ingredientId, foodTruckId } }),
      ]);
      if (!prov || !ing) {
        return NextResponse.json({ error: "Proveedor o ingrediente no encontrado." }, { status: 404 });
      }
      if (datos.paidCents > datos.totalCents) {
        return NextResponse.json({ error: "Lo pagado no puede superar el total." }, { status: 400 });
      }
      const deuda = datos.totalCents - datos.paidCents;
      await db.$transaction(async (tx) => {
        await tx.purchase.create({
          data: {
            supplierId: prov.id,
            foodTruckId,
            totalCents: datos.totalCents,
            paidCents: datos.paidCents,
            items: {
              create: {
                ingredientId: ing.id,
                qty: datos.qty,
                unitCostCents: Math.round(datos.totalCents / datos.qty),
              },
            },
          },
        });
        await tx.ingredient.update({
          where: { id: ing.id },
          data: {
            stockQty: { increment: datos.qty },
            lastCostCents: Math.round(datos.totalCents / datos.qty),
          },
        });
        await tx.inventoryMovement.create({
          data: {
            ingredientId: ing.id,
            type: "ENTRADA",
            qty: datos.qty,
            reason: `Compra a ${prov.name}`,
            createdById: usuario.id,
          },
        });
        if (deuda > 0) {
          await tx.supplier.update({
            where: { id: prov.id },
            data: { balanceCents: { increment: deuda } },
          });
        }
      });
      return NextResponse.json({ ok: true, deudaCents: deuda });
    }
    case "crear-receta": {
      const [plato, ing] = await Promise.all([
        db.menuItem.findFirst({ where: { id: datos.menuItemId, foodTruckId } }),
        db.ingredient.findFirst({ where: { id: datos.ingredientId, foodTruckId } }),
      ]);
      if (!plato || !ing) {
        return NextResponse.json({ error: "Plato o ingrediente no encontrado." }, { status: 404 });
      }
      await db.recipe.upsert({
        where: {
          menuItemId_ingredientId: { menuItemId: plato.id, ingredientId: ing.id },
        },
        update: { qtyPerUnit: datos.qtyPerUnit },
        create: {
          menuItemId: plato.id,
          ingredientId: ing.id,
          qtyPerUnit: datos.qtyPerUnit,
        },
      });
      return NextResponse.json({ ok: true });
    }
  }
}
