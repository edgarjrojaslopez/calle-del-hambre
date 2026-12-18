# Fase 1 — Menú público por QR

## Qué trae esta actualización
- Página pública de mesa en `/mesa/[token]`: muestra la plaza, la mesa,
  los trucks abiertos y sus menús reales desde la base de datos.
- Precios en USD y en Bs con la tasa BCV automática (se refresca máximo
  cada hora; si la fuente falla, usa la última tasa válida o muestra
  solo USD con un aviso).
- Seed ampliado e idempotente: 3 trucks con menú de ejemplo
  (Truck Demo, Arepas La Esquina, Pizzas del Barrio), Mesa 1 y Mesa 2.
  Correrlo de nuevo no duplica datos.
- Página de inicio con botón directo al menú de la Mesa 1.
- Corrección de la advertencia de Prisma: el seed ya no se configura
  en `package.json`, así que ese aviso no debería salir más.

## Cómo aplicarla (un paso a la vez)

### Paso 1 — [Explorador de archivos] Descomprime encima del proyecto
Descomprime este ZIP **dentro** de tu carpeta del proyecto
(`C:\Users\Edgar Rojas\dev\calle-del-hambre`) y acepta reemplazar los
archivos cuando Windows pregunte. Esto no toca tu `.env` ni tu base de datos.
✅ Quedó listo cuando: dentro del proyecto ves `README-FASE1.md`.

### Paso 2 — [PowerShell] Carga los datos de ejemplo
Con MySQL encendido en XAMPP, en PowerShell dentro del proyecto:

```powershell
npm run db:seed
```

✅ Quedó listo cuando: dice «Seed listo: 3 trucks con menú, Mesa 1 y Mesa 2».

### Paso 3 — [PowerShell] Arranca y abre el menú
Si el servidor ya estaba corriendo, deténlo con Ctrl + C y vuelve a arrancar:

```powershell
npm run dev
```

Abre http://localhost:3000 y toca «Ver menú de la Mesa 1 (demo)», o entra
directo a http://localhost:3000/mesa/mesa-1-demo
✅ Quedó listo cuando: ves los 3 trucks con sus platos y precios en USD y Bs,
con la tasa BCV indicada arriba.

## Si algo falla
Pégame en el chat el error exacto de la terminal o lo que se ve en la
página. No pegues tu `.env` ni ninguna clave.
