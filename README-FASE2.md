# Fase 2 — Carrito multi-truck

## Qué trae esta actualización
- Botones + / − en cada plato del menú de mesa.
- Carrito agrupado por truck: subtotal por truck, propina opcional
  0% / 5% / 10% por truck (va para el mesero que entregue esa parte)
  y total en USD y Bs a tasa BCV.
- Confirmación como invitado: solo nombre y teléfono, sin registro.
- Al confirmar, la orden se guarda en tu base de datos dividida en una
  sub-orden por truck, cada una en estado «Pendiente de pago» con su
  propio pago pendiente: cada truck cobra directo en su cuenta.
- Pantalla de confirmación con el monto exacto a pagar a cada truck
  y sus métodos de pago de ejemplo (pago móvil y efectivo USD).
- Los precios siempre se leen de la base de datos en el servidor,
  nunca se confía en los precios que mande el navegador.
- No hace falta migración nueva: las tablas de órdenes ya existían.

## Cómo aplicarla (un paso a la vez)

### Paso 1 — [Explorador de archivos] Descomprime encima del proyecto
Descomprime este ZIP **dentro** de tu carpeta del proyecto y acepta
reemplazar archivos. No toca tu `.env` ni tu base de datos.
✅ Quedó listo cuando: dentro del proyecto ves `README-FASE2.md`.

### Paso 2 — [PowerShell] Actualiza los datos de ejemplo
Con MySQL encendido en XAMPP, en PowerShell dentro del proyecto:

```powershell
npm run db:seed
```

✅ Quedó listo cuando: dice «Seed listo: 3 trucks con menú, Mesa 1 y Mesa 2».
Esto agrega los métodos de pago de ejemplo sin duplicar nada.

### Paso 3 — [PowerShell] Arranca y prueba el flujo completo
Si el servidor estaba corriendo, deténlo con Ctrl + C y vuelve a arrancar:

```powershell
npm run dev
```

Abre http://localhost:3000/mesa/mesa-1-demo y prueba:
1. Agrega platos de **dos trucks distintos** con el botón +.
2. Pon propina 10% en un truck y 0% en el otro.
3. Escribe tu nombre y teléfono y toca «Confirmar orden».
✅ Quedó listo cuando: ves «¡Orden #… creada!» con un monto separado
para pagar a cada truck, en USD y Bs.

## Si algo falla
Pégame en el chat el error exacto de la terminal o el mensaje que
muestre la página. No pegues tu `.env` ni ninguna clave.
