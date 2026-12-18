# Fase 7 — Panel del gerente

## Qué trae esta actualización
Nueva pantalla solo para el gerente: `/panel/<truck>/gerente`
(enlace «Gerente» en el panel de órdenes).

- **Ventas del día**: total en USD y Bs, órdenes pagadas, entregadas,
  ticket promedio y propinas acumuladas por mesero. Solo cuentan
  órdenes pagadas; canceladas y rechazadas no suman.
- **Abrir / cerrar el truck**: cerrado no aparece para pedir en la mesa,
  pero el gerente sigue viendo su panel e inventario.
- **Menú**: crear platos, cambiar precios y activar/desactivar platos.
  El desactivado desaparece del menú QR sin borrar su historial, y
  cambiar un precio no altera órdenes ya creadas.
- **Personal**: crear cajero, cocina, mesero o gerente con la clave
  temporal que fijes, y desactivar/reactivar sin borrar historial.
  Nadie puede crear personal de otro truck ni desactivarse a sí mismo.
- Sin migración ni seed nuevo.

Decisiones aplicadas según la recomendación del plan: el gerente edita
precios directo, ventas solo del día por ahora, y la clave temporal
la fija el gerente al crear la cuenta.

## Cómo aplicarla (un paso a la vez)
1. **[Explorador de archivos]** Descomprime este ZIP dentro de tu carpeta
   del proyecto y acepta reemplazar archivos.
   (Aplica esta fase después de confirmar la Fase 6.)
2. **[PowerShell]** `npm run dev`, entra como gerente
   (`gerente@demo.local` / `demo1234`) y abre
   http://localhost:3000/panel/truck-demo/gerente
✅ Quedó listo cuando: ves ventas del día, el interruptor de
abrir/cerrar, el menú editable y la lista de personal.

## Prueba que lo confirma
1. Sube el precio de un plato y desactiva otro.
2. Abre el menú de la Mesa 1: precio nuevo visible, plato desactivado ausente.
3. Cierra el truck: ya no se puede pedir de él. Ábrelo de nuevo.
4. Crea un mesero nuevo, entra con su usuario y confirma que solo ve tu truck.
5. Revisa Ventas del día tras entregar una orden con propina:
   el total y la propina del mesero deben cuadrar con esa orden.

## Si algo falla
Pégame el error exacto. No pegues tu `.env` ni ninguna clave real.
