import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import PanelTruck, { type PanelOrder } from "@/components/PanelTruck";
import BotonSalir from "@/components/BotonSalir";
import { rolEnTruck, usuarioActual } from "@/lib/auth";

// Panel por truck con login y roles: cada quien ve solo su truck.
export const dynamic = "force-dynamic";

export default async function PanelPage({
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
  if (!usuario) redirect(`/login?next=/panel/${slug}`);
  const rol = rolEnTruck(usuario, truck.id);
  if (!rol) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-2xl font-bold">Sin acceso a {truck.name}</h1>
        <p className="text-stone-600">
          Hola {usuario.name}: tu usuario no pertenece a este truck. Cada
          quien ve solo el suyo.
        </p>
        <BotonSalir />
      </main>
    );
  }

  const [otros, subordenes] = await Promise.all([
    db.foodTruck.findMany({
      where: {
        plazaId: truck.plazaId,
        deletedAt: null,
        ...(usuario.isSuperAdmin
          ? {}
          : { id: { in: usuario.memberships.map((m) => m.foodTruckId) } }),
      },
      orderBy: { name: "asc" },
      select: { slug: true, name: true },
    }),
    db.orderTruck.findMany({
      where: { foodTruckId: truck.id },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      take: 50,
      include: {
        items: true,
        payments: { orderBy: { createdAt: "desc" }, take: 1 },
        order: { include: { table: true } },
      },
    }),
  ]);

  const activas = subordenes.filter(
    (s) => s.status !== "ENTREGADA" && s.status !== "CANCELADA" && s.status !== "RECHAZADA",
  );
  const cerradas = subordenes.filter((s) => !activas.includes(s));

  const toPanel = (s: (typeof subordenes)[number]): PanelOrder => ({
    id: s.id,
    orderId: s.orderId,
    status: s.status,
    tableLabel: s.order.table.label,
    customerName: s.order.customerName,
    customerPhone: s.order.customerPhone,
    createdAt: s.createdAt.toISOString(),
    exchangeRate: Number(s.order.exchangeRateSnapshot),
    subtotalCents: s.subtotalCents,
    tipCents: s.tipCents,
    totalCents: s.totalCents,
    items: s.items.map((i) => ({
      id: i.id,
      name: i.nameSnapshot,
      quantity: i.quantity,
      unitPriceCents: i.unitPriceCents,
    })),
    payment: s.payments[0]
      ? {
          method: s.payments[0].method,
          reference: s.payments[0].reference,
          status: s.payments[0].status,
        }
      : null,
  });

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-5 p-6">
      <header>
        <p className="text-sm text-stone-500">{truck.plaza.name} · Panel del truck</p>
        <h1 className="text-3xl font-extrabold tracking-tight text-hoja">{truck.name}</h1>
        <p className="mt-1 text-sm text-stone-600">
          Confirma el pago de este truck y avanza la orden: pagada → en
          preparación → lista → entregada a la mesa. Se actualiza solo cada
          10 segundos.
        </p>
        <nav className="mt-3 flex flex-wrap gap-2 text-sm">
          {otros.map((t) => (
            <Link
              key={t.slug}
              href={`/panel/${t.slug}`}
              className={
                t.slug === slug
                  ? "rounded-full bg-hoja px-3 py-1 font-medium text-white"
                  : "rounded-full border border-arenaDark bg-white px-3.5 py-1.5 font-medium"
              }
            >
              {t.name}
            </Link>
          ))}
          {rol === "GERENTE" && (
            <>
              <Link href={`/panel/${slug}/inventario`} className="rounded-full border border-arenaDark bg-white px-3.5 py-1.5 font-medium">
                Inventario y proveedores
              </Link>
              <Link href={`/panel/${slug}/gerente`} className="rounded-full border border-arenaDark bg-white px-3.5 py-1.5 font-medium">
                Gerente
              </Link>
            </>
          )}
          <Link href="/mesa/mesa-1-demo" className="rounded-full border border-arenaDark bg-white px-3.5 py-1.5 font-medium">
            Menú Mesa 1
          </Link>
          <BotonSalir />
        </nav>
        <p className="mt-2 text-sm text-stone-500">
          Sesión: {usuario.name} · rol {rol} en este truck
        </p>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Órdenes activas ({activas.length})</h2>
        <PanelTruck orders={activas.map(toPanel)} rol={rol} />
      </section>

      {cerradas.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="font-semibold text-stone-500">
            Cerradas recientes ({cerradas.length})
          </h2>
          <PanelTruck orders={cerradas.map(toPanel)} rol={rol} />
        </section>
      ) : null}

      <p className="text-xs text-stone-400">
        Cajero confirma pagos, cocina prepara, mesero entrega y la propina
        de cada sub-orden queda asignada a quien la marcó entregada.
      </p>
    </main>
  );
}
