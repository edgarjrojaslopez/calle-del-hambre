import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Calle del Hambre",
  description: "Plataforma para gestionar food trucks: QR por mesa, pedidos, cocina, inventario y proveedores.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-mercado text-stone-900">{children}</body>
    </html>
  );
}
