"use client";

import { useMemo, useState } from "react";
import { formatBs, formatUsd, usdCentsToBs } from "@/lib/money";
import { agruparPorTruck, totalCarritoCents, type CartLine } from "@/lib/cart";

export interface PlatoPublico {
  id: number;
  name: string;
  description: string | null;
  priceCents: number;
}
export interface CategoriaPublica {
  id: number;
  name: string;
  items: PlatoPublico[];
}
export interface TruckPublico {
  id: number;
  name: string;
  description: string | null;
  categories: CategoriaPublica[];
  itemsSinCategoria: PlatoPublico[];
}

interface Confirmacion {
  orderId: number;
  trackingToken?: string;
  tableLabel: string;
  exchangeRate: number;
  totalCents: number;
  trucks: {
    orderTruckId?: number;
    foodTruckId: number;
    truckName: string;
    subtotalCents: number;
    tipCents: number;
    totalCents: number;
    paymentMethods: { method: string; accountDetails: unknown }[];
  }[];
}

const ETIQUETA_METODO: Record<string, string> = {
  PAGO_MOVIL: "Pago móvil",
  TRANSFERENCIA: "Transferencia",
  EFECTIVO_USD: "Efectivo USD",
  EFECTIVO_BS: "Efectivo Bs",
  ZELLE: "Zelle",
  BINANCE_USDT: "Binance USDT",
  OTRO: "Otro",
};


// Foto recreada por plato (public/images/platos). Si un plato nuevo no
// tiene foto todavía, se muestra sin imagen y nada se rompe.
const FOTOS_PLATO = new Set([
  "hamburguesa-clasica", "hamburguesa-doble", "perro-caliente",
  "arepa-reina-pepiada", "arepa-de-pabellon", "jugo-natural",
  "pizza-margarita", "pizza-de-pepperoni",
]);
function fotoPlato(name: string): string | null {
  const slug = name.toLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return FOTOS_PLATO.has(slug) ? `/images/platos/${slug}.webp` : null;
}

export default function MenuCliente({
  tableToken,
  trucks,
  tasa,
}: {
  tableToken: string;
  trucks: TruckPublico[];
  tasa: number | null;
}) {
  const [cantidades, setCantidades] = useState<Record<number, number>>({});
  const [propinas, setPropinas] = useState<Record<number, 0 | 5 | 10>>({});
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmacion, setConfirmacion] = useState<Confirmacion | null>(null);
  const [metodoPago, setMetodoPago] = useState<Record<number, string>>({});
  const [referencia, setReferencia] = useState<Record<number, string>>({});
  const [pagoReportado, setPagoReportado] = useState<Record<number, boolean>>({});
  const [errorPago, setErrorPago] = useState<Record<number, string>>({});

  async function reportarPago(t: Confirmacion["trucks"][number]) {
    if (!confirmacion || !t.orderTruckId) return;
    const method =
      metodoPago[t.foodTruckId] ?? t.paymentMethods[0]?.method ?? "PAGO_MOVIL";
    setErrorPago((prev) => ({ ...prev, [t.foodTruckId]: "" }));
    try {
      const r = await fetch("/api/pagos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: confirmacion.orderId,
          orderTruckId: t.orderTruckId,
          method,
          reference: (referencia[t.foodTruckId] ?? "").trim(),
        }),
      });
      const data = await r.json().catch(() => null);
      if (!r.ok) {
        setErrorPago((prev) => ({
          ...prev,
          [t.foodTruckId]: data?.error ?? "No se pudo reportar el pago.",
        }));
        return;
      }
      setPagoReportado((prev) => ({ ...prev, [t.foodTruckId]: true }));
    } catch {
      setErrorPago((prev) => ({
        ...prev,
        [t.foodTruckId]: "Sin conexión con el servidor. Inténtalo de nuevo.",
      }));
    }
  }

  const lineas: CartLine[] = useMemo(() => {
    const out: CartLine[] = [];
    for (const truck of trucks) {
      const platos = [
        ...truck.categories.flatMap((c) => c.items),
        ...truck.itemsSinCategoria,
      ];
      for (const plato of platos) {
        const quantity = cantidades[plato.id] ?? 0;
        if (quantity > 0) {
          out.push({
            menuItemId: plato.id,
            foodTruckId: truck.id,
            truckName: truck.name,
            name: plato.name,
            unitPriceCents: plato.priceCents,
            quantity,
          });
        }
      }
    }
    return out;
  }, [trucks, cantidades]);

  const porTruck = useMemo(
    () => agruparPorTruck(lineas, propinas),
    [lineas, propinas],
  );
  const total = totalCarritoCents(porTruck);

  function cambiarCantidad(id: number, delta: number) {
    setCantidades((prev) => ({
      ...prev,
      [id]: Math.max(0, Math.min(50, (prev[id] ?? 0) + delta)),
    }));
  }

  async function confirmar() {
    setError(null);
    if (lineas.length === 0) return setError("Agrega al menos un plato.");
    if (nombre.trim().length < 2) return setError("Escribe tu nombre.");
    if (telefono.trim().length < 7) return setError("Escribe tu teléfono.");
    setEnviando(true);
    try {
      const r = await fetch("/api/ordenes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tableToken,
          customerName: nombre.trim(),
          customerPhone: telefono.trim(),
          items: lineas.map((l) => ({
            menuItemId: l.menuItemId,
            quantity: l.quantity,
          })),
          tipPercentByTruck: propinas,
        }),
      });
      const data = await r.json().catch(() => null);
      if (!r.ok) {
        setError(data?.error ?? "No se pudo crear la orden. Inténtalo de nuevo.");
        return;
      }
      setConfirmacion(data as Confirmacion);
    } catch {
      setError("Sin conexión con el servidor. Revisa tu red e inténtalo de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  if (confirmacion) {
    return (
      <section className="rounded-[28px] bg-crema p-5 text-carbon shadow-brasa">
        <h2 className="text-2xl font-semibold">¡Orden #{confirmacion.orderId} creada!</h2>
        <p className="mt-1 text-stone-600">
          {confirmacion.tableLabel}. Ahora paga directo a cada truck; cada
          cocina arranca cuando su truck confirme tu pago.
        </p>
        <div className="mt-4 space-y-4">
          {confirmacion.trucks.map((t) => (
            <div key={t.foodTruckId} className="rounded-2xl bg-white/70 p-4 ring-1 ring-arena">
              <div className="flex justify-between font-medium">
                <span>{t.truckName}</span>
                <span>{formatUsd(t.totalCents)}</span>
              </div>
              <p className="text-sm text-stone-500">
                {formatBs(usdCentsToBs(t.totalCents, confirmacion.exchangeRate))}
                {t.tipCents > 0 ? ` · incluye propina ${formatUsd(t.tipCents)}` : ""}
                {" · Pendiente de pago"}
              </p>
              {t.paymentMethods.length > 0 ? (
                <ul className="mt-2 text-sm text-stone-700">
                  {t.paymentMethods.map((m, i) => (
                    <li key={i}>
                      {ETIQUETA_METODO[m.method] ?? m.method}
                      {typeof m.accountDetails === "object" && m.accountDetails
                        ? `: ${Object.values(m.accountDetails as Record<string, unknown>).join(" · ")}`
                        : ""}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-stone-700">
                  Paga directo en el truck indicando tu orden #{confirmacion.orderId}.
                </p>
              )}

              {pagoReportado[t.foodTruckId] ? (
                <p className="mt-3 rounded-xl bg-green-50 px-4 py-3 text-sm font-medium text-green-800">
                  ✓ Pago reportado a {t.truckName}. Esperando que el truck lo
                  confirme para que su cocina arranque.
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  <select
                    value={metodoPago[t.foodTruckId] ?? t.paymentMethods[0]?.method ?? "PAGO_MOVIL"}
                    onChange={(e) =>
                      setMetodoPago((prev) => ({ ...prev, [t.foodTruckId]: e.target.value }))
                    }
                    className="w-full rounded-xl border border-arenaDark bg-white px-4 py-3"
                  >
                    {(t.paymentMethods.length > 0
                      ? t.paymentMethods.map((m) => m.method)
                      : ["PAGO_MOVIL", "EFECTIVO_USD", "EFECTIVO_BS"]
                    ).map((method) => (
                      <option key={method} value={method}>
                        {ETIQUETA_METODO[method] ?? method}
                      </option>
                    ))}
                  </select>
                  <input
                    value={referencia[t.foodTruckId] ?? ""}
                    onChange={(e) =>
                      setReferencia((prev) => ({ ...prev, [t.foodTruckId]: e.target.value }))
                    }
                    placeholder="Número de referencia (si pagaste en efectivo, déjalo vacío)"
                    className="w-full rounded-xl border border-arenaDark px-4 py-3"
                  />
                  {errorPago[t.foodTruckId] && (
                    <p className="text-sm text-red-700">{errorPago[t.foodTruckId]}</p>
                  )}
                  <button
                    type="button"
                    onClick={() => reportarPago(t)}
                    className="w-full rounded-full bg-brasa py-3 font-medium text-white"
                  >
                    Ya pagué a {t.truckName} — reportar pago
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
        <p className="mt-4 text-right text-lg font-semibold">
          Total {formatUsd(confirmacion.totalCents)} ·{" "}
          {formatBs(usdCentsToBs(confirmacion.totalCents, confirmacion.exchangeRate))}
        </p>
        {confirmacion.trackingToken && (
          <>
            <a
              href={`/orden/${confirmacion.trackingToken}`}
              className="mt-4 block rounded-full bg-[#1F9D63] py-3 text-center font-medium text-white"
            >
              Seguir mi pedido en vivo
            </a>
            <p className="mt-2 text-center text-sm text-stone-500">
              Guarda ese enlace: ahí ves, sin recargar, cuándo cada truck
              confirma tu pago, prepara y entrega tu pedido.
            </p>
          </>
        )}
      </section>
    );
  }

  const botonCantidad =
    "flex h-10 w-10 items-center justify-center rounded-2xl bg-carbon text-lg font-bold text-crema disabled:opacity-25";
  const botonAgregar =
    "flex h-10 w-10 items-center justify-center rounded-2xl bg-brasa text-lg font-bold text-white shadow-brasa disabled:opacity-30";

  function filaPlato(truck: TruckPublico, plato: PlatoPublico) {
    const cantidad = cantidades[plato.id] ?? 0;
    return (
      <li key={plato.id} className="flex items-start justify-between gap-4 py-3">
        {fotoPlato(plato.name) && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={fotoPlato(plato.name) ?? undefined}
            alt={plato.name}
            className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow-card"
            loading="lazy"
          />
        )}
        <div className="min-w-0 flex-1">
          <p className="font-medium">{plato.name}</p>
          {plato.description && (
            <p className="text-sm text-stone-600">{plato.description}</p>
          )}
          <p className="mt-1 font-semibold">
            {formatUsd(plato.priceCents)}
            {tasa && (
              <span className="ml-2 text-sm font-normal text-stone-500">
                {formatBs(usdCentsToBs(plato.priceCents, tasa))}
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={`Quitar ${plato.name}`}
            className={botonCantidad}
            disabled={cantidad === 0}
            onClick={() => cambiarCantidad(plato.id, -1)}
          >
            −
          </button>
          <span className="w-6 text-center font-medium">{cantidad}</span>
          <button
            type="button"
            aria-label={`Agregar ${plato.name}`}
            className={botonAgregar}
            onClick={() => cambiarCantidad(plato.id, 1)}
          >
            +
          </button>
        </div>
      </li>
    );
  }

  return (
    <>
      {trucks.map((truck) => (
        <section key={truck.id} className="mb-6 rounded-[28px] bg-crema p-5 text-carbon shadow-card">
          <h2 className="text-2xl font-extrabold tracking-tight">{truck.name}</h2>
          {truck.description && (
            <p className="mt-1 text-stone-600">{truck.description}</p>
          )}
          {truck.categories.map(
            (categoria) =>
              categoria.items.length > 0 && (
                <div key={categoria.id} className="mt-5">
                  <h3 className="text-sm font-bold uppercase tracking-[0.15em] text-brasaDark">{categoria.name}</h3>
                  <ul className="mt-2 divide-y divide-arena">
                    {categoria.items.map((plato) => filaPlato(truck, plato))}
                  </ul>
                </div>
              ),
          )}
          {truck.itemsSinCategoria.length > 0 && (
            <ul className="mt-5 divide-y divide-arena">
              {truck.itemsSinCategoria.map((plato) => filaPlato(truck, plato))}
            </ul>
          )}
        </section>
      ))}

      {lineas.length > 0 && (
        <section className="rounded-[28px] bg-crema p-5 text-carbon shadow-brasa">
          <h2 className="text-xl font-semibold">Tu carrito</h2>
          <div className="mt-3 space-y-4">
            {porTruck.map((t) => (
              <div key={t.foodTruckId} className="rounded-2xl bg-white/70 p-4 ring-1 ring-arena">
                <div className="flex justify-between font-medium">
                  <span>{t.truckName}</span>
                  <span>{formatUsd(t.totalCents)}</span>
                </div>
                <ul className="mt-1 text-sm text-stone-600">
                  {t.lines.map((l) => (
                    <li key={l.menuItemId} className="flex justify-between">
                      <span>
                        {l.quantity} × {l.name}
                      </span>
                      <span>{formatUsd(l.unitPriceCents * l.quantity)}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex items-center gap-2 text-sm">
                  <span>Propina para el mesero:</span>
                  {([0, 5, 10] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() =>
                        setPropinas((prev) => ({ ...prev, [t.foodTruckId]: p }))
                      }
                      className={`rounded-full px-3 py-1 ${
                        t.tipPercent === p
                          ? "bg-brasa text-white"
                          : "bg-arena text-stone-800"
                      }`}
                    >
                      {p}%
                    </button>
                  ))}
                  {t.tipCents > 0 && <span>{formatUsd(t.tipCents)}</span>}
                </div>
              </div>
            ))}
          </div>

          <p className="mt-4 text-right text-lg font-semibold">
            Total {formatUsd(total)}
            {tasa && (
              <span className="block text-sm font-normal text-stone-500">
                {formatBs(usdCentsToBs(total, tasa))} a tasa BCV
              </span>
            )}
          </p>
          <p className="mt-1 text-right text-sm text-stone-500">
            Pagas un monto por truck, directo a cada uno.
          </p>

          <div className="mt-4 space-y-3">
            <input
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Tu nombre"
              className="w-full rounded-xl border border-arenaDark px-4 py-3"
            />
            <input
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              placeholder="Tu teléfono (WhatsApp)"
              inputMode="tel"
              className="w-full rounded-xl border border-arenaDark px-4 py-3"
            />
            {error && <p className="text-sm text-red-700">{error}</p>}
            <button
              type="button"
              disabled={enviando}
              onClick={confirmar}
              className="w-full rounded-full bg-brasa py-3 font-medium text-white disabled:opacity-50"
            >
              {enviando ? "Creando tu orden…" : "Confirmar orden"}
            </button>
          </div>
        </section>
      )}
    </>
  );
}
