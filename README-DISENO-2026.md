# Rediseño UI/UX 2026 — Brasa Nocturna + Mercado Fresco

Mezcla elegida por Edgar: el cliente en oscuro cálido, el personal en claro.
Solo cambia la interfaz: no toca lógica, base de datos ni flujos.
Aplícalo después de la Fase 8 (este ZIP ya la incluye en las pantallas que toca).

## El sistema
- **Cliente (Brasa Nocturna):** fondo carbón `#17110E` con resplandor brasa,
  tarjetas crema `#FFF6EC` muy redondeadas, botones naranja brasa `#FF6B35`
  con sombra cálida, ámbar `#FFB25E` para acentos. Portada, menú QR de mesa,
  carrito, confirmación de pago y seguimiento en vivo.
- **Personal (Mercado Fresco):** fondo crema mercado `#FFF8EE`, tarjetas
  blancas con borde arena, verde hoja `#14532D` como color principal,
  tomate `#E4572E` para la acción clave. Login, panel de órdenes,
  inventario, gerente y admin de la plaza.
- El naranja brasa/tomate es el color de marca que une ambas mitades.
- Tipografía grande y con carácter, píldoras de navegación, insignias de
  estado y precios USD/Bs jerarquizados en toda la app.
- Los colores viven en `tailwind.config.ts` (carbon, brasa, ambar, crema,
  mercado, hoja, tomate, sol, arena): cambiar la marca es cambiar ahí.

## Cómo aplicarlo (un paso a la vez)
1. **[Explorador de archivos]** Descomprime este ZIP dentro de tu carpeta
   del proyecto y acepta reemplazar archivos.
2. **[PowerShell]** `npm run dev`
   Sin seed ni migración: es solo interfaz.
3. Abre http://localhost:3000 (portada nocturna),
   http://localhost:3000/mesa/mesa-1-demo (menú oscuro) y
   http://localhost:3000/login (tarjeta clara del personal).
✅ Quedó listo cuando: el menú de la mesa se ve carbón y crema con
botones naranja, y el panel del personal se ve claro con verde hoja.

## Si algo se ve raro
Dime en qué pantalla y qué se ve mal (o pégame el error exacto).
No pegues tu `.env` ni ninguna clave real.
