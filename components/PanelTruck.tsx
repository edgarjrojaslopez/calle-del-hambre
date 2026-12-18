"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  allowedNextStatuses,
  STATUS_LABEL,
  type OrderTruckStatus,
} from "@/lib/order-status";
import { formatBs, formatUsd, usdCentsToBs } from "@/lib/money";
import { puedeAvanzar } from "@/lib/auth-roles";
import type { TruckRole } from "@/lib/permissions";

export type PanelOrder = {
  id: number;
  orderId: number;
  status: OrderTruckStatus;
  tableLabel: string;
  customerName: string;
  customerPhone: string;
  createdAt: string;
  exchangeRate: number;
  subtotalCents: number;
  tipCents: number;
  totalCents: number;
  items: { id: number; name: string; quantity: number; unitPriceCents: number }[];
  payment: { method: string; reference: string | null; status: string } | null;
};

const ACTION_LABEL: Partial<Record<OrderTruckStatus, string>> = {
  PAGADA: "Confirmar pago recibido",
  EN_PREPARACION: "Empezar a preparar",
  LISTA: "Marcar lista",
  ENTREGADA: "Marcar entregada",
  RECHAZADA: "Rechazar (no pagó)",
  CANCELADA: "Cancelar",
};

export default function PanelTruck({ orders, rol }: { orders: PanelOrder[]; rol: TruckRole }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Refresco suave para ver órdenes nuevas sin recargar a mano.
  useEffect(() => {
    const t = setInterval(() => router.refresh(), 10000);
    return () => clearInterval(t);
  }, [router]);

  async function advance(id: number, status: OrderTruckStatus) {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/panel/orden-truck/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error ?? "No se pudo actualizar la orden.");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo actualizar la orden.");
    } finally {
      setBusyId(null);
    }
  }

  if (orders.length === 0) {
    return (
      <p className="rounded-2xl bg-white p-6 text-stone-600 shadow-sm">
        Todavía no hay órdenes para este truck. Crea una desde el menú de la
        Mesa 1 y aparecerá aquí en segundos.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {error ? (
        <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>
      ) : null}
      {orders.map((o) => (
        <article key={o.id} className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-arena">
          <header className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold">
              Orden #{o.orderId} · {o.tableLabel}
            </h2>
            <span className="rounded-full bg-hoja px-3 py-1 text-xs font-medium text-white">
              {STATUS_LABEL[o.status]}
            </span>
          </header>
          <p className="mt-1 text-sm text-stone-500">
            {o.customerName} · {o.customerPhone} ·{" "}
            {new Date(o.createdAt).toLocaleTimeString("es-VE", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
          <ul className="mt-3 flex flex-col gap-1 text-sm">
            {o.items.map((i) => (
              <li key={i.id} className="flex justify-between">
                <span>
                  {i.quantity} × {i.name}
                </span>
                <span>{formatUsd(i.unitPriceCents * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 border-t pt-3 text-sm">
            <p className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatUsd(o.subtotalCents)}</span>
            </p>
            <p className="flex justify-between">
              <span>Propina (mesero)</span>
              <span>{formatUsd(o.tipCents)}</span>
            </p>
            <p className="flex justify-between font-semibold">
              <span>Total a cobrar a este truck</span>
              <span>
                {formatUsd(o.totalCents)} ·{" "}
                {formatBs(usdCentsToBs(o.totalCents, o.exchangeRate))}
              </span>
            </p>
          </div>
          {o.status === "PENDIENTE_PAGO" ? (
            <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
              {o.payment?.reference
                ? `Pago reportado por el cliente: ${o.payment.method} · referencia ${o.payment.reference}. Verifícalo en tu banco antes de confirmar.`
                : "El cliente aún no reportó referencia de pago. Si pagó en efectivo en el truck, confírmalo igual."}
            </p>
          ) : null}
          <div className="mt-4 flex flex-wrap gap-2">
            {allowedNextStatuses(o.status).filter((s) => puedeAvanzar(rol, s)).map((s) => (
              <button
                key={s}
                type="button"
                disabled={busyId === o.id}
                onClick={() => advance(o.id, s)}
                className={
                  s === "RECHAZADA" || s === "CANCELADA"
                    ? "rounded-full border border-red-200 px-4 py-2 text-sm text-red-700 disabled:opacity-50"
                    : "rounded-full bg-hoja px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                }
              >
                {ACTION_LABEL[s] ?? STATUS_LABEL[s]}
              </button>
            ))}
          </div>
        </article>
      ))}
    </div>
  );
}
