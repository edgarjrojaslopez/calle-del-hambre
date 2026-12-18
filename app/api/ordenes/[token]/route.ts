import { NextResponse } from "next/server";
import { consultarOrdenPorToken } from "@/lib/consultar-orden";

// Estado en vivo de una orden para su cliente, por token privado.
// La página de seguimiento lo consulta cada pocos segundos.
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  const orden = await consultarOrdenPorToken(token);
  if (!orden) {
    return NextResponse.json({ error: "Orden no encontrada." }, { status: 404 });
  }
  return NextResponse.json(orden, {
    headers: { "Cache-Control": "no-store" },
  });
}
