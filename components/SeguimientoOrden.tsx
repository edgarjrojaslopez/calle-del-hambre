"use client";

import { useEffect, useState } from "react";
import { formatBs, formatUsd, usdCentsToBs } from "@/lib/money";
import { STATUS_LABEL } from "@/lib/order-status";
import {
  PASOS_SEGUIMIENTO,
  mensajeCliente,
  ordenTerminada,
  pasoActual,
  resumenOrden,
} from "@/lib/tracking";
import type { OrdenSeguimiento } from "@/lib/consultar-orden";

// Seguimiento en vivo: se refresca solo cada 5 segundos hasta que
// todos los trucks entregan (o cancelan/rechazan). Sin recargar.
export default function SeguimientoOrden({
  token,
  inicial,
}: {
  token: string;
  inicial: OrdenSeguimiento;
}) {
  const [orden, setOrden] = useState<OrdenSeguimiento>(inicial);
  const [sinConexion, setSinConexion] = useState(false);
  const terminada = ordenTerminada(orden.trucks.map((t) => t.status));

  useEffect(() => {
    if (terminada) return;
    let activo = true;
    async function refrescar() {
      try {
        const r = await fetch(`/api/ordenes/${encodeURIComponent(token)}`, {
          cache: "no-store",
        });
        if (!r.ok) throw new Error("respuesta no válida");
        const data = (await r.json()) as OrdenSeguimiento;
        if (activo) {
          setOrden(data);
          setSinConexion(false);
        }
      } catch {
        if (activo) setSinConexion(true);
      }
    }
    const id = setInterval(refrescar, 5000);
    return () => {
      activo = false;
      clearInterval(id);
    };
  }, [token, terminada]);

  return (
    <section className="rounded-[28px] bg-crema p-5 text-carbon shadow-brasa">
      <h1 className="text-2xl font-semibold">Orden #{orden.orderId}</h1>
      <p className="mt-1 text-stone-600">
        {orden.tableLabel} · {orden.customerName}
      </p>
      <p className="mt-3 rounded-xl bg-brasa px-4 py-3 font-medium text-white">
        {resumenOrden(orden.trucks.map((t) => t.status))}
      </p>
      {sinConexion && !terminada && (
        <p className="mt-2 text-sm text-amber-700">
          Sin conexión por un momento; sigo intentando actualizar…
        </p>
      )}

      <div className="mt-5 space-y-5">
        {orden.trucks.map((t) => {
          const paso = pasoActual(t.status);
          return (
            <div key={t.orderTruckId} className="rounded-2xl bg-white/70 p-4 ring-1 ring-arena">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{t.truckName}</p>
                  <p className="text-sm text-stone-600">
                    {STATUS_LABEL[t.status]}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{formatUsd(t.totalCents)}</p>
                  <p className="text-sm text-stone-500">
                    {formatBs(usdCentsToBs(t.totalCents, orden.exchangeRate))}
                  </p>
                </div>
              </div>

              {paso >= 0 ? (
                <ol className="mt-4 flex items-start">
                  {PASOS_SEGUIMIENTO.map((nombre, i) => (
                    <li
                      key={nombre}
                      className="flex flex-1 flex-col items-center text-center"
                    >
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                          i < paso
                            ? "bg-green-600 text-white"
                            : i === paso
                              ? "bg-brasa text-white"
                              : "bg-arena text-stone-500"
                        }`}
                      >
                        {i < paso || t.status === "ENTREGADA" ? "✓" : i + 1}
                      </span>
                      <span
                        className={`mt-1 text-[11px] leading-tight ${
                          i === paso
                            ? "font-semibold text-carbon"
                            : "text-stone-500"
                        }`}
                      >
                        {nombre}
                      </span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
                  {STATUS_LABEL[t.status]}
                </p>
              )}

              <p className="mt-3 text-sm text-stone-700">
                {mensajeCliente(t.status, t.pagoReportado)}
              </p>

              <ul className="mt-3 space-y-1 text-sm text-stone-600">
                {t.items.map((item, i) => (
                  <li key={i} className="flex justify-between">
                    <span>
                      {item.quantity} × {item.name}
                    </span>
                    <span>{formatUsd(item.unitPriceCents * item.quantity)}</span>
                  </li>
                ))}
                {t.tipCents > 0 && (
                  <li className="flex justify-between">
                    <span>Propina para el mesero</span>
                    <span>{formatUsd(t.tipCents)}</span>
                  </li>
                )}
              </ul>
            </div>
          );
        })}
      </div>

      <p className="mt-5 text-right text-lg font-semibold">
        Total {formatUsd(orden.totalCents)} ·{" "}
        {formatBs(usdCentsToBs(orden.totalCents, orden.exchangeRate))}
      </p>
      <p className="mt-2 text-sm text-stone-500">
        {terminada
          ? "Esta orden ya cerró. Guarda este enlace como tu comprobante."
          : "Esta página se actualiza sola. Guarda este enlace para volver a ver tu pedido."}
      </p>
    </section>
  );
}
