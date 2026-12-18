import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

// Seed idempotente: correrlo de nuevo no duplica trucks, categorías ni platos.
async function asegurarCategoria(foodTruckId: number, name: string, sortOrder: number) {
  const existente = await db.category.findFirst({ where: { foodTruckId, name } });
  if (existente) return existente;
  return db.category.create({ data: { foodTruckId, name, sortOrder } });
}

async function asegurarPlato(
  foodTruckId: number,
  categoryId: number,
  name: string,
  description: string,
  priceCents: number,
  sortOrder: number,
) {
  const existente = await db.menuItem.findFirst({ where: { foodTruckId, name } });
  if (existente) return existente;
  return db.menuItem.create({
    data: { foodTruckId, categoryId, name, description, priceCents, sortOrder },
  });
}

async function asegurarIngrediente(
  foodTruckId: number, name: string, unit: string, stockQty: number, minStock: number,
) {
  const existente = await db.ingredient.findFirst({ where: { foodTruckId, name } });
  if (existente) return existente;
  return db.ingredient.create({ data: { foodTruckId, name, unit, stockQty, minStock } });
}

const INVENTARIO_DEMO: Record<string, { ingredientes: [string, string, number, number][]; recetas: [string, string, number][] }> = {
  "truck-demo": {
    ingredientes: [
      ["Carne molida", "kg", 10, 2],
      ["Pan de hamburguesa", "unidad", 40, 10],
      ["Queso amarillo", "kg", 3, 1],
      ["Salchicha", "unidad", 30, 10],
      ["Pan de perro", "unidad", 30, 10],
    ],
    recetas: [
      ["Hamburguesa clásica", "Carne molida", 0.15],
      ["Hamburguesa clásica", "Pan de hamburguesa", 1],
      ["Hamburguesa clásica", "Queso amarillo", 0.03],
      ["Hamburguesa doble", "Carne molida", 0.3],
      ["Hamburguesa doble", "Pan de hamburguesa", 1],
      ["Hamburguesa doble", "Queso amarillo", 0.06],
      ["Perro caliente", "Salchicha", 1],
      ["Perro caliente", "Pan de perro", 1],
    ],
  },
  "arepas-la-esquina": {
    ingredientes: [
      ["Harina de maíz", "kg", 20, 5],
      ["Pollo mechado", "kg", 8, 2],
      ["Aguacate", "unidad", 20, 5],
      ["Carne mechada", "kg", 8, 2],
    ],
    recetas: [
      ["Arepa reina pepiada", "Harina de maíz", 0.12],
      ["Arepa reina pepiada", "Pollo mechado", 0.1],
      ["Arepa reina pepiada", "Aguacate", 0.5],
      ["Arepa de pabellón", "Harina de maíz", 0.12],
      ["Arepa de pabellón", "Carne mechada", 0.12],
    ],
  },
  "pizzas-del-barrio": {
    ingredientes: [
      ["Harina de trigo", "kg", 15, 4],
      ["Queso mozzarella", "kg", 6, 2],
      ["Salsa de tomate", "L", 5, 1],
      ["Pepperoni", "kg", 3, 1],
    ],
    recetas: [
      ["Pizza margarita", "Harina de trigo", 0.25],
      ["Pizza margarita", "Queso mozzarella", 0.15],
      ["Pizza margarita", "Salsa de tomate", 0.08],
      ["Pizza de pepperoni", "Harina de trigo", 0.25],
      ["Pizza de pepperoni", "Queso mozzarella", 0.18],
      ["Pizza de pepperoni", "Pepperoni", 0.06],
    ],
  },
};

const TRUCKS = [
  {
    slug: "truck-demo",
    name: "Truck Demo",
    description: "Hamburguesas y perros calientes",
    subscriptionAmountCents: 1500,
    menu: [
      { categoria: "Hamburguesas", platos: [
        ["Hamburguesa clásica", "Carne, queso, vegetales y salsa de la casa", 650],
        ["Hamburguesa doble", "Doble carne, doble queso y tocineta", 950],
      ]},
      { categoria: "Perros calientes", platos: [
        ["Perro caliente", "Salchicha, repollo, papitas y salsas", 350],
      ]},
    ],
  },
  {
    slug: "arepas-la-esquina",
    name: "Arepas La Esquina",
    description: "Arepas, empanadas y jugos naturales",
    subscriptionAmountCents: 1500,
    menu: [
      { categoria: "Arepas", platos: [
        ["Arepa reina pepiada", "Pollo, aguacate y mayonesa", 500],
        ["Arepa de pabellón", "Carne mechada, caraotas, tajada y queso", 600],
      ]},
      { categoria: "Bebidas", platos: [
        ["Jugo natural", "Parchita, mango o papelón con limón", 200],
      ]},
    ],
  },
  {
    slug: "pizzas-del-barrio",
    name: "Pizzas del Barrio",
    description: "Pizzas personales al horno de leña",
    subscriptionAmountCents: 1500,
    menu: [
      { categoria: "Pizzas", platos: [
        ["Pizza margarita", "Salsa de tomate, mozzarella y albahaca", 800],
        ["Pizza de pepperoni", "Pepperoni y mozzarella extra", 1000],
      ]},
    ],
  },
] as const;

async function main() {
  const plaza = await db.plaza.upsert({
    where: { slug: "calle-del-hambre" },
    update: {},
    create: { name: "Calle del Hambre", slug: "calle-del-hambre" },
  });

  const passwordHash = await bcrypt.hash("demo1234", 10);
  const gerente = await db.user.upsert({
    where: { email: "gerente@demo.local" },
    update: {},
    create: { name: "Gerente Demo", email: "gerente@demo.local", passwordHash },
  });

  for (const t of TRUCKS) {
    const truck = await db.foodTruck.upsert({
      where: { plazaId_slug: { plazaId: plaza.id, slug: t.slug } },
      update: { isOpen: true, description: t.description },
      create: {
        plazaId: plaza.id,
        name: t.name,
        slug: t.slug,
        description: t.description,
        isOpen: true,
        subscriptionAmountCents: t.subscriptionAmountCents,
      },
    });

    let ordenCategoria = 0;
    for (const grupo of t.menu) {
      const categoria = await asegurarCategoria(truck.id, grupo.categoria, ordenCategoria++);
      let ordenPlato = 0;
      for (const [name, description, priceCents] of grupo.platos) {
        await asegurarPlato(truck.id, categoria.id, name, description, priceCents, ordenPlato++);
      }
    }

    // Métodos de pago de ejemplo: cada truck cobra directo en su cuenta.
    await db.truckPaymentMethod.upsert({
      where: { foodTruckId_method: { foodTruckId: truck.id, method: "PAGO_MOVIL" } },
      update: {},
      create: {
        foodTruckId: truck.id,
        method: "PAGO_MOVIL",
        accountDetails: { banco: "Banco de ejemplo", telefono: "0414-0000000", cedula: "V-00000000" },
      },
    });
    await db.truckPaymentMethod.upsert({
      where: { foodTruckId_method: { foodTruckId: truck.id, method: "EFECTIVO_USD" } },
      update: {},
      create: {
        foodTruckId: truck.id,
        method: "EFECTIVO_USD",
        accountDetails: { nota: "Paga en el truck indicando tu numero de orden" },
      },
    });

    // Personal demo por truck: gerente, cocina, mesero y cajero.
    // Truck Demo usa gerente@demo.local etc.; los demás llevan su slug.
    const sufijo = t.slug === "truck-demo" ? "" : `-${t.slug}`;
    const personal = [
      { email: `gerente${sufijo}@demo.local`, name: `Gerente ${t.name}`, role: "GERENTE" as const },
      { email: `cocina${sufijo}@demo.local`, name: `Cocina ${t.name}`, role: "COCINA" as const },
      { email: `mesero${sufijo}@demo.local`, name: `Mesero ${t.name}`, role: "MESERO" as const },
      { email: `cajero${sufijo}@demo.local`, name: `Cajero ${t.name}`, role: "CAJERO" as const },
    ];
    for (const persona of personal) {
      const usuario =
        persona.email === "gerente@demo.local"
          ? gerente
          : await db.user.upsert({
              where: { email: persona.email },
              update: {},
              create: { name: persona.name, email: persona.email, passwordHash },
            });
      await db.truckStaff.upsert({
        where: { foodTruckId_userId: { foodTruckId: truck.id, userId: usuario.id } },
        update: { role: persona.role, isActive: true },
        create: { foodTruckId: truck.id, userId: usuario.id, role: persona.role },
      });
    }
  }

  // Inventario de ejemplo + proveedor demo por truck
  for (const t of TRUCKS) {
    const truck = await db.foodTruck.findFirst({
      where: { plazaId: plaza.id, slug: t.slug },
    });
    if (!truck) continue;
    const demo = INVENTARIO_DEMO[t.slug];
    const ingPorNombre = new Map<string, number>();
    for (const [name, unit, stockQty, minStock] of demo.ingredientes) {
      const ing = await asegurarIngrediente(truck.id, name, unit, stockQty, minStock);
      ingPorNombre.set(name, ing.id);
    }
    for (const [platoNombre, ingNombre, qtyPerUnit] of demo.recetas) {
      const plato = await db.menuItem.findFirst({
        where: { foodTruckId: truck.id, name: platoNombre },
      });
      const ingredientId = ingPorNombre.get(ingNombre);
      if (plato && ingredientId) {
        await db.recipe.upsert({
          where: { menuItemId_ingredientId: { menuItemId: plato.id, ingredientId } },
          update: { qtyPerUnit },
          create: { menuItemId: plato.id, ingredientId, qtyPerUnit },
        });
      }
    }
    const provExistente = await db.supplier.findFirst({
      where: { foodTruckId: truck.id, name: "Distribuidora Demo" },
    });
    if (!provExistente) {
      await db.supplier.create({
        data: { foodTruckId: truck.id, name: "Distribuidora Demo", phone: "0414-0000000" },
      });
    }
  }

  for (const [label, qrToken] of [["Mesa 1", "mesa-1-demo"], ["Mesa 2", "mesa-2-demo"]] as const) {
    await db.plazaTable.upsert({
      where: { qrToken },
      update: {},
      create: { plazaId: plaza.id, label, qrToken },
    });
  }

  console.log("Seed listo: 3 trucks con menú, Mesa 1 y Mesa 2.");
  console.log("Personal demo Truck Demo: gerente@ / cocina@ / mesero@ / cajero@demo.local, clave demo1234");
  console.log("Menú público: /mesa/mesa-1-demo");
  // Administrador de la plaza (Fase 8): ve todos los trucks y suscripciones.
  await db.user.upsert({
    where: { email: "admin@demo.local" },
    update: { isSuperAdmin: true },
    create: {
      name: "Administrador de la plaza",
      email: "admin@demo.local",
      passwordHash: await bcrypt.hash("demo1234", 10),
      isSuperAdmin: true,
    },
  });
  // Montos de suscripción de ejemplo acordados por cliente.
  const montosDemo: Record<string, number> = {
    "truck-demo": 1500,
    "arepas-la-esquina": 2500,
    "pizzas-del-barrio": 3500,
  };
  for (const [slug, amountCents] of Object.entries(montosDemo)) {
    await db.foodTruck.updateMany({
      where: { slug, subscriptionAmountCents: 0 },
      data: { subscriptionAmountCents: amountCents },
    });
  }

}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
