import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatBs } from "@/lib/money";
import { obtenerTasaBcv } from "@/lib/bcv";
import MenuCliente, { type TruckPublico } from "@/components/MenuCliente";
import { puedeRecibirPedidos } from "@/lib/subscription";

// Menú público por QR de mesa con carrito multi-truck.
// Sin registro: el token del QR identifica la mesa y la plaza.
export const dynamic = "force-dynamic";

export default async function MesaPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  const mesa = await db.plazaTable.findUnique({
    where: { qrToken: token },
    include: { plaza: true },
  });
  if (!mesa || !mesa.isActive || !mesa.plaza.isActive) notFound();

  const trucksDb = await db.foodTruck.findMany({
    where: { plazaId: mesa.plazaId, isOpen: true, deletedAt: null },
    orderBy: { name: "asc" },
    include: {
      categories: {
        orderBy: { sortOrder: "asc" },
        include: {
          items: {
            where: { isAvailable: true, deletedAt: null },
            orderBy: { sortOrder: "asc" },
          },
        },
      },
      menuItems: {
        where: { isAvailable: true, deletedAt: null, categoryId: null },
        orderBy: { sortOrder: "asc" },
      },
    },
  });

  const trucks: TruckPublico[] = trucksDb.filter((t) => puedeRecibirPedidos(t)).map((t) => ({
    id: t.id,
    name: t.name,
    description: t.description,
    categories: t.categories.map((c) => ({
      id: c.id,
      name: c.name,
      items: c.items.map((i) => ({
        id: i.id,
        name: i.name,
        description: i.description,
        priceCents: i.priceCents,
      })),
    })),
    itemsSinCategoria: t.menuItems.map((i) => ({
      id: i.id,
      name: i.name,
      description: i.description,
      priceCents: i.priceCents,
    })),
  }));

  let tasa: number | null = null;
  let esRespaldo = false;
  try {
    const r = await obtenerTasaBcv();
    tasa = r.tasa;
    esRespaldo = r.esRespaldo;
  } catch {
    tasa = null;
  }

  return (
    <main className="min-h-screen bg-carbon bg-[radial-gradient(ellipse_at_top,#3A2113_0%,#17110E_55%)] text-crema"><div className="mx-auto max-w-2xl p-4 pb-16">
      <header className="relative mb-6 overflow-hidden rounded-[28px] shadow-brasa">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/banner.webp"
          alt="Plaza de food trucks de noche"
          className="h-52 w-full object-cover object-right sm:h-64"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-carbon/95 via-carbon/70 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-center p-6">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-ambar">
            {mesa.label} · Menú en vivo
          </p>
          <h1 className="mt-1 max-w-[70%] text-3xl font-extrabold tracking-tight sm:text-4xl">
            {mesa.plaza.name}
          </h1>
          <p className="mt-1 max-w-[70%] text-sm text-[#EAD9C6]">
            ¿Qué se te antoja hoy? Pide de varios trucks en un solo carrito.
          </p>
        </div>
      </header>
      <div className="pb-4 text-center">
        {tasa ? (
          <p className="mt-2 text-sm text-[#D8C7B8]">
            Tasa BCV: {formatBs(tasa)} por USD
            {esRespaldo ? " (última tasa válida)" : ""}
          </p>
        ) : (
          <p className="mt-2 text-sm text-amber-700">
            Precios en USD; tasa BCV no disponible por ahora.
          </p>
        )}
      </div>

      {trucks.length === 0 ? (
        <p className="text-center text-[#D8C7B8]">
          Todavía no hay trucks abiertos en esta plaza.
        </p>
      ) : (
        <MenuCliente tableToken={token} trucks={trucks} tasa={tasa} />
      )}
    </div></main>
  );
}
