"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function FormularioLogin() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      const r = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await r.json().catch(() => null);
      if (!r.ok) {
        setError(data?.error ?? "No se pudo iniciar sesión.");
        return;
      }
      const siguiente = params.get("next");
      router.push(
        siguiente && siguiente.startsWith("/panel/") ? siguiente : data.destino,
      );
      router.refresh();
    } catch {
      setError("Sin conexión con el servidor. Inténtalo de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center p-6"><div className="rounded-[28px] bg-white p-7 shadow-card ring-1 ring-arena">
      <h1 className="text-3xl font-extrabold tracking-tight text-hoja">Calle del Hambre</h1>
      <p className="mt-1 text-stone-600">Acceso del personal de los trucks</p>
      <form onSubmit={entrar} className="mt-6 space-y-3">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Correo"
          autoComplete="email"
          className="w-full rounded-2xl border border-arenaDark bg-mercado px-4 py-3"
        />
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Clave"
          autoComplete="current-password"
          className="w-full rounded-2xl border border-arenaDark bg-mercado px-4 py-3"
        />
        {error && <p className="text-sm text-red-700">{error}</p>}
        <button
          type="submit"
          disabled={enviando}
          className="w-full rounded-full bg-tomate py-3.5 font-bold text-white shadow-brasa disabled:opacity-50"
        >
          {enviando ? "Entrando…" : "Entrar a mi panel"}
        </button>
      </form>
      <p className="mt-6 text-sm text-stone-500">
        Usuarios demo (clave <code>demo1234</code>): gerente@demo.local,
        cocina@demo.local, mesero@demo.local y cajero@demo.local para Truck
        Demo. Cada rol solo puede hacer su parte.
      </p>
    </div></main>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <FormularioLogin />
    </Suspense>
  );
}
