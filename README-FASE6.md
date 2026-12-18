# Fase 6 — Inventario, recetas y proveedores

## Qué trae esta actualización
- Nueva pantalla del gerente: `/panel/<truck>/inventario`
  (enlace «Inventario y proveedores» en el panel, solo visible para el gerente).
- Ingredientes con stock, unidad y stock mínimo, con alerta de stock bajo.
- Recetas por plato y **descuento automático**: cuando cocina toca
  «Empezar a preparar», el sistema resta los insumos según la receta
  y deja el movimiento registrado. No descuenta dos veces la misma orden.
- Proveedores con saldo: registras una compra (cantidad, total y cuánto
  pagaste), el stock sube solo y lo que falte queda como deuda visible.
- Ajustes manuales de stock con motivo (merma, conteo, entrada).
- Datos de ejemplo: ingredientes, recetas y «Distribuidora Demo» para
  los 3 trucks. Sin migración nueva: las tablas ya existían.

## Cómo aplicarla (un paso a la vez)
1. **[Explorador de archivos]** Descomprime este ZIP dentro de tu carpeta
   del proyecto y acepta reemplazar archivos.
2. **[PowerShell]** Con MySQL encendido: `npm run db:seed`
3. **[PowerShell]** `npm run dev`, entra como gerente
   (`gerente@demo.local` / `demo1234`) y abre
   http://localhost:3000/panel/truck-demo/inventario
✅ Quedó listo cuando: ves carne molida, panes y quesos con su stock,
las recetas de cada hamburguesa y la Distribuidora Demo sin deuda.

## Prueba el descuento automático
1. Crea una orden de 2 hamburguesas clásicas en la Mesa 1 y reporta el pago.
2. Como cajero, confirma el pago. Como cocina, «Empezar a preparar».
3. Como gerente, vuelve a Inventario.
✅ Quedó listo cuando: la carne bajó 0,30 kg, el pan bajó 2 unidades
y el queso bajó 0,06 kg.

## Si algo falla
Pégame el error exacto. No pegues tu `.env` ni ninguna clave real.
