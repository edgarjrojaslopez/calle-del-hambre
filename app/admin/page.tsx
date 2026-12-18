import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { usuarioActual } from "@/lib/auth";
import { estadoEfectivo } from "@/lib/subscription";
import AdminPlaza from "@/components/AdminPlaza";

// Admin de la plaza: todos los trucks, suscripciones y mesas QR.
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const usuario = await usuarioActual();
  if (!usuario) redirect("/login?next=/admin");
  if (!usuario.isSuperAdmin) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-2xl font-bold">Solo el administrador</h1>
        <p className="text-stone-600">
          Esta pantalla es del administrador de la plaza.
        </p>
        <Link href="/" className="underline">Volver al inicio</Link>
      </main>
    );
  }

  const inicioHoy = new Date();
  inicioHoy.setHours(0, 0, 0, 0);

  const [trucks, mesas, ventasHoy] = await Promise.all([
    db.foodTruck.findMany({
      where: { deletedAt: null },
      orderBy: { name: "asc" },
      include: { plaza: true },
    }),
    db.plazaTable.findMany({ where: { isActive: true }, orderBy: { label: "asc" } }),
    db.orderTruck.groupBy({
      by: ["foodTruckId"],
      where: {
        createdAt: { gte: inicioHoy },
        status: { in: ["PAGADA", "EN_PREPARACION", "LISTA", "ENTREGADA"] },
      },
      _sum: { totalCents: true },
      _count: true,
    }),
  ]);
  const ventasPorTruck = new Map(ventasHoy.map((v) => [v.foodTruckId, v]));

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-5 p-6">
      <header>
        <p className="text-sm text-stone-500">
          {trucks[0]?.plaza.name ?? "Plaza"} · Administrador
        </p>
        <h1 className="text-3xl font-extrabold tracking-tight text-hoja">Admin de la plaza</h1>
      </header>
      <AdminPlaza
        trucks={trucks.map((t) => ({
          id: t.id,
          name: t.name,
          slug: t.slug,
          isOpen: t.isOpen,
          estado: estadoEfectivo(t),
          amountCents: t.subscriptionAmountCents,
          dueDate: t.subscriptionDueDate
            ? t.subscriptionDueDate.toLocaleDateString("es-VE")
            : null,
          graceDays: t.subscriptionGraceDays,
          ventasHoyCents: ventasPorTruck.get(t.id)?._sum.totalCents ?? 0,
          ordenesHoy: ventasPorTruck.get(t.id)?._count ?? 0,
        }))}
        mesas={mesas.map((m) => ({ id: m.id, name: m.label, qrToken: m.qrToken }))}
      />
    </main>
  );
}
