import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { rolEnTruck, usuarioActual } from "@/lib/auth";
import GerenteTruck from "@/components/GerenteTruck";

// Panel del gerente: ventas del día, menú, abrir/cerrar y personal.
export const dynamic = "force-dynamic";

export default async function GerentePage({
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
  if (!usuario) redirect(`/login?next=/panel/${slug}/gerente`);
  if (rolEnTruck(usuario, truck.id) !== "GERENTE") {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-2xl font-bold">Solo el gerente</h1>
        <p className="text-stone-600">
          Este panel es del gerente de {truck.name}.
        </p>
        <Link href={`/panel/${slug}`} className="underline">
          Volver al panel de órdenes
        </Link>
      </main>
    );
  }

  const inicioHoy = new Date();
  inicioHoy.setHours(0, 0, 0, 0);

  const [platos, categorias, personal, ventasDb] = await Promise.all([
    db.menuItem.findMany({
      where: { foodTruckId: truck.id, deletedAt: null },
      orderBy: [{ categoryId: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
      include: { category: true },
    }),
    db.category.findMany({
      where: { foodTruckId: truck.id },
      orderBy: { sortOrder: "asc" },
    }),
    db.truckStaff.findMany({
      where: { foodTruckId: truck.id },
      orderBy: [{ role: "asc" }, { id: "asc" }],
      include: { user: true },
    }),
    db.orderTruck.findMany({
      where: {
        foodTruckId: truck.id,
        createdAt: { gte: inicioHoy },
        status: { in: ["PAGADA", "EN_PREPARACION", "LISTA", "ENTREGADA"] },
      },
      include: {
        order: { select: { exchangeRateSnapshot: true } },
        deliveredBy: { select: { name: true } },
      },
    }),
  ]);

  const totalCents = ventasDb.reduce((s, o) => s + o.totalCents, 0);
  const totalBs = ventasDb.reduce(
    (s, o) => s + (o.totalCents / 100) * Number(o.order.exchangeRateSnapshot),
    0,
  );
  const entregadas = ventasDb.filter((o) => o.status === "ENTREGADA");
  const propinas = new Map<string, number>();
  for (const o of entregadas) {
    if (o.deliveredBy && o.tipCents > 0) {
      propinas.set(
        o.deliveredBy.name,
        (propinas.get(o.deliveredBy.name) ?? 0) + o.tipCents,
      );
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-5 p-6">
      <header>
        <p className="text-sm text-stone-500">{truck.plaza.name} · Gerente</p>
        <h1 className="text-3xl font-extrabold tracking-tight text-hoja">{truck.name}</h1>
        <nav className="mt-3 flex flex-wrap gap-2 text-sm">
          <Link href={`/panel/${slug}`} className="rounded-full border border-arenaDark bg-white px-3.5 py-1.5 font-medium">
            Órdenes
          </Link>
          <Link href={`/panel/${slug}/inventario`} className="rounded-full border border-arenaDark bg-white px-3.5 py-1.5 font-medium">
            Inventario y proveedores
          </Link>
          <span className="rounded-full bg-hoja px-3.5 py-1.5 font-bold text-white">
            Gerente
          </span>
        </nav>
      </header>

      <GerenteTruck
        foodTruckId={truck.id}
        isOpen={truck.isOpen}
        platos={platos.map((p) => ({
          id: p.id,
          name: p.name,
          description: p.description,
          priceCents: p.priceCents,
          isAvailable: p.isAvailable,
          categoryName: p.category?.name ?? null,
        }))}
        categorias={categorias.map((c) => ({ id: c.id, name: c.name }))}
        personal={personal.map((s) => ({
          staffId: s.id,
          userId: s.userId,
          name: s.user.name,
          email: s.user.email,
          role: s.role,
          isActive: s.isActive,
        }))}
        ventas={{
          totalCents,
          totalBs: Math.round(totalBs * 100) / 100,
          ordenesPagadas: ventasDb.length,
          ordenesEntregadas: entregadas.length,
          ticketPromedioCents:
            ventasDb.length > 0 ? Math.round(totalCents / ventasDb.length) : 0,
          propinasPorMesero: [...propinas.entries()].map(([name, tipCents]) => ({
            name,
            tipCents,
          })),
        }}
      />
    </main>
  );
}
