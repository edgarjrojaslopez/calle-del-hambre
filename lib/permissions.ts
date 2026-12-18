export type TruckRole = "GERENTE" | "COCINA" | "MESERO" | "CAJERO";

export interface StaffMembership {
  foodTruckId: number;
  role: TruckRole;
}

// Regla de seguridad n. 1 del SPECS: ningun rol de truck puede ver ni
// modificar datos de otro truck. Verificar siempre en el servidor.
export function canAccessTruck(
  memberships: StaffMembership[],
  foodTruckId: number,
  allowedRoles?: TruckRole[],
): boolean {
  return memberships.some(
    (m) =>
      m.foodTruckId === foodTruckId &&
      (!allowedRoles || allowedRoles.includes(m.role)),
  );
}
