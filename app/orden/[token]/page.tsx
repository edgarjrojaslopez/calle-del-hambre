import { notFound } from "next/navigation";
import { consultarOrdenPorToken } from "@/lib/consultar-orden";
import SeguimientoOrden from "@/components/SeguimientoOrden";

// Seguimiento público por enlace privado: el cliente llega aquí desde
// la confirmación de su orden, sin registro ni clave.
export const dynamic = "force-dynamic";

export default async function OrdenPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const orden = await consultarOrdenPorToken(token);
  if (!orden) notFound();

  return (
    <main className="min-h-screen bg-carbon bg-[radial-gradient(ellipse_at_top,#3A2113_0%,#17110E_55%)] text-crema"><div className="mx-auto max-w-2xl p-4 pb-16">
      <header className="py-6 text-center">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-ambar">
          Calle del Hambre
        </p>
        <h1 className="mt-1 text-3xl font-bold">Sigue tu pedido</h1>
      </header>
      <SeguimientoOrden token={token} inicial={orden} />
    </div></main>
  );
}
