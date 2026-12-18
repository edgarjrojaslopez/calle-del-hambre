"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatBs, formatUsd } from "@/lib/money";

export interface PlatoGerente {
  id: number;
  name: string;
  description: string | null;
  priceCents: number;
  isAvailable: boolean;
  categoryName: string | null;
}
export interface PersonalVista {
  staffId: number;
  userId: number;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
}
export interface VentasHoy {
  totalCents: number;
  totalBs: number;
  ordenesEntregadas: number;
  ordenesPagadas: number;
  ticketPromedioCents: number;
  propinasPorMesero: { name: string; tipCents: number }[];
}

const inputCls = "w-full rounded-2xl border border-arenaDark bg-white px-3 py-2";
const btnCls =
  "rounded-full bg-hoja px-4 py-2 text-sm font-medium text-white disabled:opacity-50";

export default function GerenteTruck({
  foodTruckId,
  isOpen,
  platos,
  categorias,
  personal,
  ventas,
}: {
  foodTruckId: number;
  isOpen: boolean;
  platos: PlatoGerente[];
  categorias: { id: number; name: string }[];
  personal: PersonalVista[];
  ventas: VentasHoy;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [nuevoPlato, setNuevoPlato] = useState({ name: "", description: "", priceUsd: "", categoryId: "" });
  const [ediciones, setEdiciones] = useState<Record<number, { priceUsd: string; isAvailable: boolean }>>({});
  const [nuevaPersona, setNuevaPersona] = useState({ name: "", email: "", password: "", role: "MESERO" });

  async function enviar(datos: Record<string, unknown>, mensajeOk: string) {
    setError(null);
    setOk(null);
    setOcupado(true);
    try {
      const r = await fetch("/api/panel/gerente", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ foodTruckId, ...datos }),
      });
      const data = await r.json().catch(() => null);
      if (!r.ok) {
        setError(data?.error ?? "No se pudo guardar.");
        return false;
      }
      setOk(data?.nota ?? mensajeOk);
      router.refresh();
      return true;
    } catch {
      setError("Sin conexión con el servidor.");
      return false;
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {error && <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {ok && <p className="rounded-xl bg-green-50 p-4 text-sm text-green-800">{ok}</p>}

      <section className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-arena">
        <h2 className="font-semibold">Ventas de hoy</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <div className="rounded-2xl bg-mercado p-3 ring-1 ring-arena">
            <p className="text-stone-500">Vendido hoy</p>
            <p className="text-lg font-semibold">{formatUsd(ventas.totalCents)}</p>
            <p className="text-stone-500">{formatBs(ventas.totalBs)}</p>
          </div>
          <div className="rounded-2xl bg-mercado p-3 ring-1 ring-arena">
            <p className="text-stone-500">Órdenes pagadas</p>
            <p className="text-lg font-semibold">{ventas.ordenesPagadas}</p>
          </div>
          <div className="rounded-2xl bg-mercado p-3 ring-1 ring-arena">
            <p className="text-stone-500">Entregadas</p>
            <p className="text-lg font-semibold">{ventas.ordenesEntregadas}</p>
          </div>
          <div className="rounded-2xl bg-mercado p-3 ring-1 ring-arena">
            <p className="text-stone-500">Ticket promedio</p>
            <p className="text-lg font-semibold">{formatUsd(ventas.ticketPromedioCents)}</p>
          </div>
        </div>
        {ventas.propinasPorMesero.length > 0 && (
          <div className="mt-3 text-sm">
            <p className="font-medium">Propinas de hoy por mesero</p>
            <ul className="mt-1 space-y-1">
              {ventas.propinasPorMesero.map((p) => (
                <li key={p.name} className="flex justify-between">
                  <span>{p.name}</span>
                  <span>{formatUsd(p.tipCents)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-arena">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold">Estado del truck</h2>
            <p className="text-sm text-stone-600">
              {isOpen
                ? "Abierto: los clientes pueden pedir de este truck."
                : "Cerrado: no aparece para pedir en la mesa."}
            </p>
          </div>
          <button
            type="button"
            disabled={ocupado}
            onClick={() => enviar({ accion: "abrir-cerrar", isOpen: !isOpen },
              isOpen ? "Truck cerrado." : "Truck abierto.")}
            className={isOpen
              ? "rounded-full border border-red-200 px-4 py-2 text-sm text-red-700 disabled:opacity-50"
              : btnCls}
          >
            {isOpen ? "Cerrar truck" : "Abrir truck"}
          </button>
        </div>
      </section>

      <section className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-arena">
        <h2 className="font-semibold">Menú ({platos.length} platos)</h2>
        <ul className="mt-3 divide-y divide-arena">
          {platos.map((p) => {
            const ed = ediciones[p.id] ?? {
              priceUsd: (p.priceCents / 100).toFixed(2),
              isAvailable: p.isAvailable,
            };
            return (
              <li key={p.id} className="flex flex-wrap items-center gap-2 py-3 text-sm">
                <div className="min-w-40 flex-1">
                  <p className="font-medium">
                    {p.name}
                    {!p.isAvailable && (
                      <span className="ml-2 rounded-full bg-arena px-2 py-0.5 text-xs">
                        desactivado
                      </span>
                    )}
                  </p>
                  <p className="text-stone-500">
                    {p.categoryName ?? "Sin categoría"} · {formatUsd(p.priceCents)}
                  </p>
                </div>
                <input
                  type="number" step="0.01" min="0" aria-label={`Precio de ${p.name}`}
                  className="w-24 rounded-2xl border border-arenaDark bg-white px-3 py-2"
                  value={ed.priceUsd}
                  onChange={(e) => setEdiciones({ ...ediciones, [p.id]: { ...ed, priceUsd: e.target.value } })}
                />
                <label className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={ed.isAvailable}
                    onChange={(e) => setEdiciones({ ...ediciones, [p.id]: { ...ed, isAvailable: e.target.checked } })}
                  />
                  Disponible
                </label>
                <button
                  type="button" disabled={ocupado} className={btnCls}
                  onClick={() => enviar(
                    { accion: "editar-plato", menuItemId: p.id, name: p.name,
                      description: p.description ?? undefined,
                      priceCents: Math.round(Number(ed.priceUsd) * 100),
                      isAvailable: ed.isAvailable },
                    `«${p.name}» actualizado. Las órdenes ya creadas no cambian.`,
                  )}
                >
                  Guardar
                </button>
              </li>
            );
          })}
        </ul>

        <form
          className="mt-4 grid grid-cols-2 gap-2 border-t pt-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await enviar(
              { accion: "crear-plato", name: nuevoPlato.name,
                description: nuevoPlato.description || undefined,
                priceCents: Math.round(Number(nuevoPlato.priceUsd) * 100),
                categoryId: nuevoPlato.categoryId ? Number(nuevoPlato.categoryId) : undefined },
              "Plato creado y visible en el menú QR.",
            )) setNuevoPlato({ name: "", description: "", priceUsd: "", categoryId: "" });
          }}
        >
          <input required placeholder="Nombre del plato" className={inputCls}
            value={nuevoPlato.name} onChange={(e) => setNuevoPlato({ ...nuevoPlato, name: e.target.value })} />
          <input required type="number" step="0.01" min="0" placeholder="Precio USD" className={inputCls}
            value={nuevoPlato.priceUsd} onChange={(e) => setNuevoPlato({ ...nuevoPlato, priceUsd: e.target.value })} />
          <input placeholder="Descripción (opcional)" className={inputCls}
            value={nuevoPlato.description} onChange={(e) => setNuevoPlato({ ...nuevoPlato, description: e.target.value })} />
          <select className={inputCls} value={nuevoPlato.categoryId}
            onChange={(e) => setNuevoPlato({ ...nuevoPlato, categoryId: e.target.value })}>
            <option value="">Sin categoría</option>
            {categorias.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <button className={btnCls} disabled={ocupado}>Agregar plato</button>
        </form>
      </section>

      <section className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-arena">
        <h2 className="font-semibold">Personal ({personal.length})</h2>
        <ul className="mt-3 divide-y divide-arena text-sm">
          {personal.map((p) => (
            <li key={p.staffId} className="flex flex-wrap items-center gap-2 py-2">
              <div className="min-w-48 flex-1">
                <p className="font-medium">
                  {p.name} <span className="text-stone-500">· {p.role}</span>
                  {!p.isActive && (
                    <span className="ml-2 rounded-full bg-arena px-2 py-0.5 text-xs">desactivado</span>
                  )}
                </p>
                <p className="text-stone-500">{p.email}</p>
              </div>
              <button
                type="button" disabled={ocupado}
                className="rounded-full border px-3 py-1 text-sm disabled:opacity-50"
                onClick={() => enviar(
                  { accion: "estado-personal", staffId: p.staffId, isActive: !p.isActive },
                  p.isActive ? `${p.name} desactivado; su historial se conserva.` : `${p.name} reactivado.`,
                )}
              >
                {p.isActive ? "Desactivar" : "Reactivar"}
              </button>
            </li>
          ))}
        </ul>

        <form
          className="mt-4 grid grid-cols-2 gap-2 border-t pt-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await enviar(
              { accion: "crear-personal", name: nuevaPersona.name, email: nuevaPersona.email,
                password: nuevaPersona.password, role: nuevaPersona.role },
              "Personal creado. Ya puede entrar con ese correo y clave.",
            )) setNuevaPersona({ name: "", email: "", password: "", role: "MESERO" });
          }}
        >
          <input required placeholder="Nombre" className={inputCls}
            value={nuevaPersona.name} onChange={(e) => setNuevaPersona({ ...nuevaPersona, name: e.target.value })} />
          <input required type="email" placeholder="Correo" className={inputCls}
            value={nuevaPersona.email} onChange={(e) => setNuevaPersona({ ...nuevaPersona, email: e.target.value })} />
          <input required type="password" minLength={6} placeholder="Clave temporal (mín. 6)" className={inputCls}
            value={nuevaPersona.password} onChange={(e) => setNuevaPersona({ ...nuevaPersona, password: e.target.value })} />
          <select className={inputCls} value={nuevaPersona.role}
            onChange={(e) => setNuevaPersona({ ...nuevaPersona, role: e.target.value })}>
            <option value="MESERO">Mesero</option>
            <option value="COCINA">Cocina</option>
            <option value="CAJERO">Cajero</option>
            <option value="GERENTE">Gerente</option>
          </select>
          <button className={btnCls} disabled={ocupado}>Crear personal</button>
        </form>
      </section>
    </div>
  );
}
