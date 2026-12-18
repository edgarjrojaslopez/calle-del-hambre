"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { formatUsd } from "@/lib/money";

export interface TruckAdmin {
  id: number;
  name: string;
  slug: string;
  isOpen: boolean;
  estado: string;
  amountCents: number;
  dueDate: string | null;
  graceDays: number;
  ventasHoyCents: number;
  ordenesHoy: number;
}

const inputCls = "rounded-2xl border border-arenaDark bg-white px-3 py-2";
const btnCls =
  "rounded-full bg-hoja px-4 py-2 text-sm font-medium text-white disabled:opacity-50";

const colorEstado: Record<string, string> = {
  ACTIVA: "bg-green-100 text-green-800",
  PRUEBA: "bg-blue-100 text-blue-800",
  VENCIDA: "bg-amber-100 text-amber-800",
  SUSPENDIDA: "bg-red-100 text-red-800",
};

export default function AdminPlaza({
  trucks,
  mesas,
}: {
  trucks: TruckAdmin[];
  mesas: { id: number; name: string; qrToken: string }[];
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [montos, setMontos] = useState<Record<number, string>>({});
  const [referencias, setReferencias] = useState<Record<number, string>>({});
  const [nuevoTruck, setNuevoTruck] = useState({ name: "", amountUsd: "25" });

  const ingresoMensual = trucks
    .filter((t) => t.estado === "ACTIVA" || t.estado === "VENCIDA")
    .reduce((s, t) => s + t.amountCents, 0);

  async function enviar(datos: Record<string, unknown>) {
    setError(null);
    setOk(null);
    setOcupado(true);
    try {
      const r = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      });
      const data = await r.json().catch(() => null);
      if (!r.ok) {
        setError(data?.error ?? "No se pudo guardar.");
        return false;
      }
      setOk(data?.nota ?? "Listo.");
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
        <h2 className="font-semibold">Resumen</h2>
        <p className="mt-1 text-sm text-stone-600">
          {trucks.length} trucks · Ingreso mensual de suscripciones activas:{" "}
          <strong>{formatUsd(ingresoMensual)}</strong>
        </p>
        <p className="mt-1 text-sm text-stone-600">
          Mesas con QR:{" "}
          {mesas.map((m, i) => (
            <span key={m.id}>
              {i > 0 && " · "}
              <Link href={`/mesa/${m.qrToken}`} className="underline">
                {m.name}
              </Link>
            </span>
          ))}
        </p>
      </section>

      {trucks.map((t) => (
        <section key={t.id} className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-arena">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold">{t.name}</h2>
            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${colorEstado[t.estado] ?? ""}`}>
              {t.estado}
            </span>
            <span className="text-sm text-stone-500">
              {t.isOpen ? "abierto" : "cerrado"} · hoy {t.ordenesHoy} órdenes pagadas ·{" "}
              {formatUsd(t.ventasHoyCents)}
            </span>
            <Link href={`/panel/${t.slug}/gerente`} className="ml-auto text-sm underline">
              Panel del gerente
            </Link>
          </div>
          <p className="mt-1 text-sm text-stone-600">
            Suscripción acordada: {formatUsd(t.amountCents)}/mes · gracia {t.graceDays} días
            {t.dueDate ? ` · vence el ${t.dueDate}` : " · sin pago registrado"}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <input
              type="number" step="0.01" min="0" aria-label={`Monto mensual de ${t.name}`}
              className={`${inputCls} w-28`}
              value={montos[t.id] ?? (t.amountCents / 100).toFixed(2)}
              onChange={(e) => setMontos({ ...montos, [t.id]: e.target.value })}
            />
            <button
              type="button" disabled={ocupado}
              className="rounded-full border px-3 py-2 disabled:opacity-50"
              onClick={() => enviar({
                accion: "fijar-monto", foodTruckId: t.id,
                amountCents: Math.round(Number(montos[t.id] ?? t.amountCents / 100) * 100),
                graceDays: t.graceDays,
              })}
            >
              Fijar monto USD/mes
            </button>
            <input
              placeholder="Referencia del pago (opcional)"
              className={`${inputCls} w-52`}
              value={referencias[t.id] ?? ""}
              onChange={(e) => setReferencias({ ...referencias, [t.id]: e.target.value })}
            />
            <button
              type="button" disabled={ocupado} className={btnCls}
              onClick={() => enviar({
                accion: "registrar-pago", foodTruckId: t.id,
                method: "PAGO_MOVIL", reference: referencias[t.id] || undefined,
              })}
            >
              Registrar pago del mes
            </button>
            <button
              type="button" disabled={ocupado}
              className="rounded-full border border-red-200 px-3 py-2 text-red-700 disabled:opacity-50"
              onClick={() => enviar({
                accion: "suspender", foodTruckId: t.id,
                suspender: t.estado !== "SUSPENDIDA",
              })}
            >
              {t.estado === "SUSPENDIDA" ? "Levantar suspensión" : "Suspender"}
            </button>
          </div>
        </section>
      ))}

      <section className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-arena">
        <h2 className="font-semibold">Agregar truck a la plaza</h2>
        <form
          className="mt-3 flex flex-wrap gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await enviar({
              accion: "crear-truck", name: nuevoTruck.name,
              amountCents: Math.round(Number(nuevoTruck.amountUsd) * 100),
            })) setNuevoTruck({ name: "", amountUsd: "25" });
          }}
        >
          <input required placeholder="Nombre del truck" className={inputCls}
            value={nuevoTruck.name}
            onChange={(e) => setNuevoTruck({ ...nuevoTruck, name: e.target.value })} />
          <input required type="number" step="0.01" min="0" placeholder="USD/mes acordado"
            className={`${inputCls} w-36`} value={nuevoTruck.amountUsd}
            onChange={(e) => setNuevoTruck({ ...nuevoTruck, amountUsd: e.target.value })} />
          <button className={btnCls} disabled={ocupado}>Crear truck</button>
        </form>
        <p className="mt-2 text-sm text-stone-600">
          Nace cerrado y en prueba. Entra a su panel del gerente (como admin
          tienes acceso) para crearle menú y personal, y ábrelo cuando esté listo.
        </p>
      </section>
    </div>
  );
}
