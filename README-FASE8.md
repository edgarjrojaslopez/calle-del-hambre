# Fase 8 — Suscripciones y admin de la plaza

## Qué trae esta actualización
- **Admin de la plaza** en `/admin`, solo para el súper admin.
  Usuario demo nuevo: `admin@demo.local` / `demo1234`
  (al entrar, cae directo en `/admin`).
- Ves todos los trucks: estado de suscripción, ventas de hoy,
  monto acordado, vencimiento y enlace a su panel del gerente.
- **Fijar monto acordado** por cliente (ejemplo del seed: Truck Demo
  $15 fundador, Arepas $25, Pizzas $35). Cambiarlo no altera
  períodos ya pagados.
- **Registrar pago del mes**: guarda método y referencia, y extiende
  el vencimiento un mes (si pagó antes de vencer, se suma desde el
  vencimiento actual, no se pierde ni un día).
- **Estados automáticos**: ACTIVA → al vencer pasa a VENCIDA con
  5 días de gracia (sigue recibiendo pedidos) → pasada la gracia,
  SUSPENDIDA: desaparece del menú QR y no acepta pedidos nuevos.
- **Suspender / levantar** manualmente en cualquier momento.
- **Crear truck nuevo** en la plaza: nace cerrado y en prueba; como
  admin entras a su panel del gerente para crearle menú y personal.
- Resumen con ingreso mensual de suscripciones activas y mesas QR.
- Sin migración. Solo correr el seed para el admin demo y montos.

## Cómo aplicarla (un paso a la vez)
1. **[Explorador de archivos]** Descomprime este ZIP dentro de tu
   carpeta del proyecto y acepta reemplazar archivos.
2. **[PowerShell]** `npm run db:seed`
   ✅ Termina con «Seed listo…» sin errores.
3. **[PowerShell]** `npm run dev`, entra en http://localhost:3000/login
   con `admin@demo.local` / `demo1234`
   ✅ Caes en `/admin` y ves los 3 trucks con su estado.

## Prueba que lo confirma
1. Registra el pago del mes de Truck Demo: queda ACTIVA con
   vencimiento a un mes.
2. Suspende Arepas La Esquina y abre el menú de la Mesa 1:
   Arepas ya no aparece. Levanta la suspensión y vuelve.
3. Crea un truck de prueba con monto $25: aparece en la lista,
   cerrado y en PRUEBA.

## Si algo falla
Pégame el error exacto. No pegues tu `.env` ni ninguna clave real.
Recuerda: antes de publicar en internet, cambiar todas las claves demo.
