"use client";

import { useRouter } from "next/navigation";

export default function BotonSalir() {
  const router = useRouter();
  async function salir() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    router.push("/login");
    router.refresh();
  }
  return (
    <button
      type="button"
      onClick={salir}
      className="rounded-full border px-3 py-1 text-sm"
    >
      Salir
    </button>
  );
}
