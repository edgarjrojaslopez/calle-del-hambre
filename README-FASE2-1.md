# Fase 2.1 — Reportar el pago a cada truck

## Qué cambia
La pantalla de confirmación ahora trae, por cada truck, la forma de pagar:
- Los datos de pago del truck (pago móvil de ejemplo y efectivo USD).
- Un selector de método, un campo para el número de referencia y el
  botón «Ya pagué — reportar pago».
- Al reportar, el pago queda registrado en la base de datos con su
  referencia, en estado pendiente de confirmación por el truck.
  La cocina arranca cuando el truck lo confirme en su panel (fase siguiente).

Importante: todavía no hay pasarela automática. El cliente paga directo
al truck por fuera (pago móvil, efectivo, etc.) y aquí solo reporta la
referencia. Así funciona el cobro manual acordado en el SPECS.

## Cómo aplicarla
1. **[Explorador de archivos]** Descomprime este ZIP dentro de tu carpeta
   del proyecto y acepta reemplazar archivos.
2. **[PowerShell]** Con MySQL encendido: `npm run db:seed`
   (agrega los métodos de pago de ejemplo si faltaban).
3. **[PowerShell]** `npm run dev` y crea una orden nueva en
   http://localhost:3000/mesa/mesa-1-demo
✅ Quedó listo cuando: en la confirmación, cada truck muestra sus datos
de pago, el selector de método, el campo de referencia y el botón
«Ya pagué». Al tocarlo con una referencia de ejemplo, debe decir
«✓ Pago reportado».

## Si algo falla
Pégame el error exacto. No pegues tu `.env` ni ninguna clave.
