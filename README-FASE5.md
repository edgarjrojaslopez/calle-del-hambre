# Fase 5 — Seguimiento en vivo para el cliente

## Qué trae esta actualización
- Al confirmar una orden, la pantalla de confirmación ahora trae el botón
  **«Seguir mi pedido en vivo»**.
- Ese enlace es privado por orden (`/orden/<token>`): sin registro ni
  clave, y sin ese enlace nadie puede ver la orden. No muestra el
  teléfono del cliente.
- La página se actualiza sola cada 5 segundos, sin recargar, y deja de
  consultar cuando todos los trucks entregaron (o cancelaron/rechazaron).
- Por cada truck se ve la barra de pasos
  **Pago → Confirmado → En preparación → Lista → Entregada**, un mensaje
  claro («Pago reportado. Esperando que el truck lo confirme»,
  «¡Lista! El mesero la lleva a tu mesa»…), los platos, la propina y el
  total en USD y Bs con la tasa de la orden.
- Arriba, un resumen de la orden completa («Tu orden está en marcha»,
  «Todo entregado. ¡Buen provecho!»).
- Sin migración ni seed nuevo: el token ya existía en la base de datos.

## Cómo aplicarla (un paso a la vez)
1. **[Explorador de archivos]** Descomprime este ZIP dentro de tu carpeta
   del proyecto y acepta reemplazar archivos. No toca tu `.env` ni tu
   base de datos.
2. **[PowerShell]** Con MySQL encendido: `npm run dev`
   (no hace falta `npm run db:seed` en esta fase).
3. Abre http://localhost:3000/mesa/mesa-1-demo , crea una orden nueva,
   reporta el pago y toca **«Seguir mi pedido en vivo»**.
✅ Quedó listo cuando: en otra pestaña entras al panel como cajero y
confirmas el pago, y la página del cliente cambia sola a «Confirmado»
en pocos segundos, sin recargar. Repite con cocina (preparar → lista)
y mesero (entregada) y mira avanzar la barra hasta el final.

## Si algo falla
Pégame el error exacto. No pegues tu `.env` ni ninguna clave real.
