import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { rolEnTruck, usuarioActual } from "@/lib/auth";
import InventarioTruck from "@/components/InventarioTruck";

// Inventario, recetas y proveedores del truck (solo gerente).
export const dynamic = "force-dynamic";

export default async function InventarioPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const truck = await db.foodTruck.findFirst({
    where: { slug, deletedAt: null },
    include: { plaza: true },
  });
  if (!truck) notFound();

  const usuario = await usuarioActual();
  if (!usuario) redirect(`/login?next=/panel/${slug}/inventario`);
  const rol = rolEnTruck(usuario, truck.id);
  if (rol !== "GERENTE") {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-2xl font-bold">Solo el gerente</h1>
        <p className="text-stone-600">
          El inventario de {truck.name} lo gestiona su gerente. Tu rol aquí
          es {rol ?? "ninguno"}.
        </p>
        <Link href={`/panel/${slug}`} className="underline">
          Volver al panel de órdenes
        </Link>
      </main>
    );
  }

  const [ingredientes, proveedores, platos] = await Promise.all([
    db.ingredient.findMany({
      where: { foodTruckId: truck.id },
      orderBy: { name: "asc" },
    }),
    db.supplier.findMany({
      where: { foodTruckId: truck.id },
      orderBy: { name: "asc" },
    }),
    db.menuItem.findMany({
      where: { foodTruckId: truck.id, deletedAt: null },
      orderBy: { name: "asc" },
      include: { recipes: { include: { ingredient: true } } },
    }),
  ]);

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-5 p-6">
      <header>
        <p className="text-sm text-stone-500">
          {truck.plaza.name} · Inventario
        </p>
        <h1 className="text-3xl font-extrabold tracking-tight text-hoja">{truck.name}</h1>
        <nav className="mt-3 flex flex-wrap gap-2 text-sm">
          <Link href={`/panel/${slug}`} className="rounded-full border border-arenaDark bg-white px-3.5 py-1.5 font-medium">
            Órdenes
          </Link>
          <span className="rounded-full bg-hoja px-3.5 py-1.5 font-bold text-white">
            Inventario y proveedores
          </span>
        </nav>
      </header>

      <InventarioTruck
        foodTruckId={truck.id}
        ingredientes={ingredientes.map((i) => ({
          id: i.id,
          name: i.name,
          unit: i.unit,
          stockQty: Number(i.stockQty),
          minStock: Number(i.minStock),
          lastCostCents: i.lastCostCents,
        }))}
        proveedores={proveedores.map((p) => ({
          id: p.id,
          name: p.name,
          phone: p.phone,
          balanceCents: p.balanceCents,
        }))}
        platos={platos.map((p) => ({
          id: p.id,
          name: p.name,
          receta: p.recipes.map((r) => ({
            ingredientName: r.ingredient.name,
            qtyPerUnit: Number(r.qtyPerUnit),
            unit: r.ingredient.unit,
          })),
        }))}
      />
    </main>
  );
}
