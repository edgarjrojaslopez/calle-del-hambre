"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatUsd } from "@/lib/money";

export interface IngredienteVista {
  id: number;
  name: string;
  unit: string;
  stockQty: number;
  minStock: number;
  lastCostCents: number;
}
export interface ProveedorVista {
  id: number;
  name: string;
  phone: string | null;
  balanceCents: number;
}
export interface PlatoVista {
  id: number;
  name: string;
  receta: { ingredientName: string; qtyPerUnit: number; unit: string }[];
}

const inputCls = "w-full rounded-2xl border border-arenaDark bg-white px-3 py-2";
const btnCls =
  "rounded-full bg-hoja px-4 py-2 text-sm font-medium text-white disabled:opacity-50";

export default function InventarioTruck({
  foodTruckId,
  ingredientes,
  proveedores,
  platos,
}: {
  foodTruckId: number;
  ingredientes: IngredienteVista[];
  proveedores: ProveedorVista[];
  platos: PlatoVista[];
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const [nuevoIng, setNuevoIng] = useState({ name: "", unit: "kg", stockQty: "0", minStock: "0" });
  const [ajuste, setAjuste] = useState({ ingredientId: "", delta: "", reason: "" });
  const [nuevoProv, setNuevoProv] = useState({ name: "", phone: "" });
  const [compra, setCompra] = useState({
    supplierId: "", ingredientId: "", qty: "", totalUsd: "", paidUsd: "",
  });
  const [receta, setReceta] = useState({ menuItemId: "", ingredientId: "", qtyPerUnit: "" });

  async function enviar(datos: Record<string, unknown>, mensajeOk: string) {
    setError(null);
    setOk(null);
    setOcupado(true);
    try {
      const r = await fetch("/api/panel/inventario", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ foodTruckId, ...datos }),
      });
      const data = await r.json().catch(() => null);
      if (!r.ok) {
        setError(data?.error ?? "No se pudo guardar.");
        return false;
      }
      setOk(mensajeOk);
      router.refresh();
      return true;
    } catch {
      setError("Sin conexión con el servidor.");
      return false;
    } finally {
      setOcupado(false);
    }
  }

  const bajos = ingredientes.filter((i) => i.stockQty <= i.minStock);

  return (
    <div className="flex flex-col gap-6">
      {error && <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {ok && <p className="rounded-xl bg-green-50 p-4 text-sm text-green-800">{ok}</p>}
      {bajos.length > 0 && (
        <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
          ⚠️ Stock bajo: {bajos.map((i) => `${i.name} (${i.stockQty} ${i.unit})`).join(", ")}
        </p>
      )}

      <section className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-arena">
        <h2 className="font-semibold">Ingredientes ({ingredientes.length})</h2>
        <ul className="mt-3 divide-y divide-arena text-sm">
          {ingredientes.map((i) => (
            <li key={i.id} className="flex justify-between py-2">
              <span>
                {i.name}
                {i.stockQty <= i.minStock && (
                  <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-900">
                    stock bajo
                  </span>
                )}
              </span>
              <span>
                {i.stockQty} {i.unit}
                <span className="text-stone-500"> · mínimo {i.minStock}</span>
              </span>
            </li>
          ))}
          {ingredientes.length === 0 && (
            <li className="py-2 text-stone-500">Todavía no hay ingredientes. Agrega el primero abajo.</li>
          )}
        </ul>

        <form
          className="mt-4 grid grid-cols-2 gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await enviar(
              { accion: "crear-ingrediente", name: nuevoIng.name, unit: nuevoIng.unit,
                stockQty: Number(nuevoIng.stockQty), minStock: Number(nuevoIng.minStock) },
              "Ingrediente creado.",
            )) setNuevoIng({ name: "", unit: "kg", stockQty: "0", minStock: "0" });
          }}
        >
          <input required placeholder="Nombre (ej. Carne molida)" className={inputCls}
            value={nuevoIng.name} onChange={(e) => setNuevoIng({ ...nuevoIng, name: e.target.value })} />
          <input required placeholder="Unidad (kg, L, unidad)" className={inputCls}
            value={nuevoIng.unit} onChange={(e) => setNuevoIng({ ...nuevoIng, unit: e.target.value })} />
          <input required type="number" step="0.001" min="0" placeholder="Stock inicial" className={inputCls}
            value={nuevoIng.stockQty} onChange={(e) => setNuevoIng({ ...nuevoIng, stockQty: e.target.value })} />
          <input required type="number" step="0.001" min="0" placeholder="Stock mínimo" className={inputCls}
            value={nuevoIng.minStock} onChange={(e) => setNuevoIng({ ...nuevoIng, minStock: e.target.value })} />
          <button className={btnCls} disabled={ocupado}>Agregar ingrediente</button>
        </form>

        <form
          className="mt-4 grid grid-cols-2 gap-2 border-t pt-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await enviar(
              { accion: "ajustar-stock", ingredientId: Number(ajuste.ingredientId),
                delta: Number(ajuste.delta), reason: ajuste.reason },
              "Stock ajustado.",
            )) setAjuste({ ingredientId: "", delta: "", reason: "" });
          }}
        >
          <select required className={inputCls} value={ajuste.ingredientId}
            onChange={(e) => setAjuste({ ...ajuste, ingredientId: e.target.value })}>
            <option value="">Ajustar stock de…</option>
            {ingredientes.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>)}
          </select>
          <input required type="number" step="0.001" placeholder="Cantidad (+ entra, − sale)" className={inputCls}
            value={ajuste.delta} onChange={(e) => setAjuste({ ...ajuste, delta: e.target.value })} />
          <input required placeholder="Motivo (ej. merma, conteo)" className={inputCls}
            value={ajuste.reason} onChange={(e) => setAjuste({ ...ajuste, reason: e.target.value })} />
          <button className={btnCls} disabled={ocupado}>Aplicar ajuste</button>
        </form>
      </section>

      <section className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-arena">
        <h2 className="font-semibold">Recetas</h2>
        <p className="mt-1 text-sm text-stone-600">
          Al empezar a preparar una orden, el sistema descuenta solo estos insumos.
        </p>
        <ul className="mt-3 space-y-2 text-sm">
          {platos.map((p) => (
            <li key={p.id}>
              <span className="font-medium">{p.name}:</span>{" "}
              {p.receta.length > 0
                ? p.receta.map((r) => `${r.qtyPerUnit} ${r.unit} de ${r.ingredientName}`).join(", ")
                : <span className="text-stone-500">sin receta todavía</span>}
            </li>
          ))}
        </ul>
        <form
          className="mt-4 grid grid-cols-2 gap-2 border-t pt-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await enviar(
              { accion: "crear-receta", menuItemId: Number(receta.menuItemId),
                ingredientId: Number(receta.ingredientId), qtyPerUnit: Number(receta.qtyPerUnit) },
              "Receta guardada.",
            )) setReceta({ menuItemId: "", ingredientId: "", qtyPerUnit: "" });
          }}
        >
          <select required className={inputCls} value={receta.menuItemId}
            onChange={(e) => setReceta({ ...receta, menuItemId: e.target.value })}>
            <option value="">Plato…</option>
            {platos.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select required className={inputCls} value={receta.ingredientId}
            onChange={(e) => setReceta({ ...receta, ingredientId: e.target.value })}>
            <option value="">Ingrediente…</option>
            {ingredientes.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>)}
          </select>
          <input required type="number" step="0.001" min="0" placeholder="Cantidad por plato" className={inputCls}
            value={receta.qtyPerUnit} onChange={(e) => setReceta({ ...receta, qtyPerUnit: e.target.value })} />
          <button className={btnCls} disabled={ocupado}>Guardar receta</button>
        </form>
      </section>

      <section className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-arena">
        <h2 className="font-semibold">Proveedores ({proveedores.length})</h2>
        <ul className="mt-3 divide-y divide-arena text-sm">
          {proveedores.map((p) => (
            <li key={p.id} className="flex justify-between py-2">
              <span>{p.name}{p.phone ? ` · ${p.phone}` : ""}</span>
              <span className={p.balanceCents > 0 ? "font-medium text-amber-800" : ""}>
                {p.balanceCents > 0 ? `debes ${formatUsd(p.balanceCents)}` : "sin deuda"}
              </span>
            </li>
          ))}
          {proveedores.length === 0 && (
            <li className="py-2 text-stone-500">Todavía no hay proveedores.</li>
          )}
        </ul>

        <form
          className="mt-4 grid grid-cols-2 gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await enviar(
              { accion: "crear-proveedor", name: nuevoProv.name, phone: nuevoProv.phone || undefined },
              "Proveedor creado.",
            )) setNuevoProv({ name: "", phone: "" });
          }}
        >
          <input required placeholder="Nombre del proveedor" className={inputCls}
            value={nuevoProv.name} onChange={(e) => setNuevoProv({ ...nuevoProv, name: e.target.value })} />
          <input placeholder="Teléfono (opcional)" className={inputCls}
            value={nuevoProv.phone} onChange={(e) => setNuevoProv({ ...nuevoProv, phone: e.target.value })} />
          <button className={btnCls} disabled={ocupado}>Agregar proveedor</button>
        </form>

        <form
          className="mt-4 grid grid-cols-2 gap-2 border-t pt-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await enviar(
              { accion: "registrar-compra", supplierId: Number(compra.supplierId),
                ingredientId: Number(compra.ingredientId), qty: Number(compra.qty),
                totalCents: Math.round(Number(compra.totalUsd) * 100),
                paidCents: Math.round(Number(compra.paidUsd || "0") * 100) },
              "Compra registrada: stock actualizado y deuda anotada si quedó saldo.",
            )) setCompra({ supplierId: "", ingredientId: "", qty: "", totalUsd: "", paidUsd: "" });
          }}
        >
          <select required className={inputCls} value={compra.supplierId}
            onChange={(e) => setCompra({ ...compra, supplierId: e.target.value })}>
            <option value="">Compré a…</option>
            {proveedores.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select required className={inputCls} value={compra.ingredientId}
            onChange={(e) => setCompra({ ...compra, ingredientId: e.target.value })}>
            <option value="">Ingrediente…</option>
            {ingredientes.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>)}
          </select>
          <input required type="number" step="0.001" min="0" placeholder="Cantidad comprada" className={inputCls}
            value={compra.qty} onChange={(e) => setCompra({ ...compra, qty: e.target.value })} />
          <input required type="number" step="0.01" min="0" placeholder="Total USD" className={inputCls}
            value={compra.totalUsd} onChange={(e) => setCompra({ ...compra, totalUsd: e.target.value })} />
          <input type="number" step="0.01" min="0" placeholder="Pagado USD (resto queda como deuda)" className={inputCls}
            value={compra.paidUsd} onChange={(e) => setCompra({ ...compra, paidUsd: e.target.value })} />
          <button className={btnCls} disabled={ocupado}>Registrar compra</button>
        </form>
      </section>
    </div>
  );
}
