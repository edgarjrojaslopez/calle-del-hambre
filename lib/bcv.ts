// Tasa BCV: el BCV no publica API REST oficial; se usa DolarApi
// (gratis, sin clave), que toma el valor oficial de bcv.org.ve.
// Ojo: su campo fechaActualizacion puede venir atrasado; guardamos
// nuestra propia fecha de consulta y, en cada orden, la tasa usada.

type DolarApiRespuesta = { promedio: number; fechaActualizacion?: string };

let ultimaValida: { tasa: number; consultadaEn: Date } | null = null;

export async function obtenerTasaBcv(): Promise<{
  tasa: number;
  esRespaldo: boolean;
}> {
  try {
    const r = await fetch("https://ve.dolarapi.com/v1/dolares/oficial", {
      next: { revalidate: 3600 }, // refresca como máximo cada hora
    });
    if (!r.ok) throw new Error(`DolarApi ${r.status}`);
    const d = (await r.json()) as DolarApiRespuesta;
    if (!Number.isFinite(d.promedio) || d.promedio <= 0) {
      throw new Error("Tasa inválida");
    }
    ultimaValida = { tasa: d.promedio, consultadaEn: new Date() };
    return { tasa: d.promedio, esRespaldo: false };
  } catch {
    if (ultimaValida) return { tasa: ultimaValida.tasa, esRespaldo: true };
    throw new Error(
      "Sin tasa BCV y sin respaldo: usa el override manual del admin",
    );
  }
}

export const usdABs = (usd: number, tasa: number) =>
  Math.round(usd * tasa * 100) / 100;
