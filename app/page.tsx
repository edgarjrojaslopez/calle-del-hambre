import Link from "next/link";

export default function Home() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center gap-4 overflow-hidden bg-carbon p-6 text-center text-crema">
      {/* Foto recreada de la plaza de noche (Brasa Nocturna) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/banner.webp"
        alt="Plaza de food trucks de noche con hamburguesa, arepa, pizza y perro caliente"
        className="absolute inset-0 h-full w-full object-cover object-right"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-carbon via-carbon/80 to-carbon/20" />
      <div className="absolute inset-0 bg-gradient-to-t from-carbon/90 via-transparent to-carbon/40" />

      <div className="relative z-10 flex max-w-xl flex-col items-center gap-4">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-ambar">
          Food trucks · QR por mesa
        </p>
        <h1 className="text-5xl font-extrabold tracking-tight sm:text-6xl">
          Calle del <span className="text-brasa">Hambre</span>
        </h1>
        <p className="max-w-md text-[#EAD9C6]">
          Escanea el QR de tu mesa, pide de varios trucks en un solo carrito
          y sigue tu pedido en vivo. Pagas directo a cada truck.
        </p>
        <Link
          href="/mesa/mesa-1-demo"
          className="rounded-full bg-brasa px-7 py-3.5 font-bold text-white shadow-brasa"
        >
          Ver menú de la Mesa 1 (demo)
        </Link>
        <Link
          href="/panel/truck-demo"
          className="rounded-full border border-[#4A382C] bg-carbon2/80 px-7 py-3.5 font-medium text-crema backdrop-blur"
        >
          Panel del Truck Demo (cocina y pagos)
        </Link>
        <Link href="/login" className="text-sm font-medium underline">
          Acceso del personal
        </Link>
        <p className="text-sm text-[#C9AE94]">
          Hamburguesas, arepas, pizzas y perros calientes, en un solo QR.
        </p>
      </div>
    </main>
  );
}
