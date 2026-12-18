import { createHmac, timingSafeEqual } from "crypto";

// Sesión firmada con SESSION_SECRET (cookie httpOnly, 7 días).
// Sin dependencias nuevas. Cambiar SESSION_SECRET invalida sesiones viejas.

const DURACION_MS = 7 * 24 * 60 * 60 * 1000;

function secreto(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.includes("cambia-esto")) {
    // En local funciona, pero antes de publicar hay que poner uno real en .env
    return "secreto-solo-para-desarrollo-local";
  }
  return s;
}

function firmar(payload: string): string {
  return createHmac("sha256", secreto()).update(payload).digest("base64url");
}

export function crearTokenSesion(userId: number): string {
  const payload = Buffer.from(
    JSON.stringify({ userId, exp: Date.now() + DURACION_MS }),
  ).toString("base64url");
  return `${payload}.${firmar(payload)}`;
}

export function verificarTokenSesion(token: string | undefined): number | null {
  if (!token) return null;
  const [payload, firma] = token.split(".");
  if (!payload || !firma) return null;
  const esperada = firmar(payload);
  const a = Buffer.from(firma);
  const b = Buffer.from(esperada);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const datos = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (typeof datos.userId !== "number" || datos.exp < Date.now()) return null;
    return datos.userId;
  } catch {
    return null;
  }
}

export const COOKIE_SESION = "cdh_session";
export const DURACION_SESION_SEGUNDOS = DURACION_MS / 1000;
