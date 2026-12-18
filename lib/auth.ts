import { cookies } from "next/headers";
import { db } from "./db";
import { COOKIE_SESION, verificarTokenSesion } from "./session";
import type { TruckRole } from "./permissions";

export async function usuarioActual() {
  const jar = await cookies();
  const userId = verificarTokenSesion(jar.get(COOKIE_SESION)?.value);
  if (!userId) return null;
  return db.user.findUnique({
    where: { id: userId },
    include: {
      memberships: {
        where: { isActive: true },
        include: { foodTruck: true },
      },
    },
  });
}

export type UsuarioActual = NonNullable<Awaited<ReturnType<typeof usuarioActual>>>;

// Rol del usuario en un truck, o null si no pertenece a ese truck.
// El súper admin de la plaza actúa como GERENTE en todos.
export function rolEnTruck(
  usuario: UsuarioActual,
  foodTruckId: number,
): TruckRole | null {
  if (usuario.isSuperAdmin) return "GERENTE";
  const m = usuario.memberships.find((x) => x.foodTruckId === foodTruckId);
  return m ? (m.role as TruckRole) : null;
}
export { puedeAvanzar } from "./auth-roles";
