# Actualización completa: Fase 8 + diseño 2026 + banner + fotos de platos

Este ZIP reúne, ya en el orden correcto, las cuatro actualizaciones entregadas
después de la Fase 7:

1. **Fase 8** — suscripciones y admin de la plaza.
2. **Diseño 2026** — cliente en Brasa Nocturna (oscura), personal en Mercado
   Fresco (clara).
3. **Banner** — foto de la plaza en portada y cabecera del menú QR.
4. **Fotos de platos** — una foto recreada por plato en el menú QR.

Si ya aplicaste alguno de los ZIP anteriores, no pasa nada: descomprimir este
encima deja el proyecto en el mismo estado final. No hay que aplicar los
cuatro por separado.

## Pasos

1. Descomprime este ZIP dentro de tu proyecto
   `C:\Users\Edgar Rojas\dev\calle-del-hambre` y acepta reemplazar archivos.
2. **[PowerShell]** En la carpeta del proyecto, corre el seed (crea el usuario
   admin y los montos de suscripción de ejemplo; es seguro correrlo de nuevo):

   ```powershell
   npm run db:seed
   ```

3. **[PowerShell]** Arranca la app:

   ```powershell
   npm run dev
   ```

   Si el puerto 3000 está ocupado por tu otro servidor, usa
   `npx next dev -p 3001` y abre `http://localhost:3001` en los pasos de abajo.

## Prueba rápida (cómo se ve si quedó bien)

- **Portada** `http://localhost:3000` — foto de la plaza a pantalla completa
  con el título encima, en oscuro Brasa Nocturna.
- **Menú QR** `http://localhost:3000/mesa/mesa-1-demo` — cabecera con el
  banner, «¿Qué se te antoja hoy?», y cada plato con su foto junto al precio
  en USD y Bs.
- **Admin** `http://localhost:3000/login` con `admin@demo.local` / `demo1234`
  — caes en `/admin` en claro Mercado Fresco, con los trucks y su monto
  acordado ($15 Truck Demo, $25 Arepas, $35 Pizzas).
- **Personal** — entra como gerente (por ejemplo `gerente@demo.local` /
  `demo1234`): paneles en claro, verde hoja y tomate.

## Notas

- No hay migración nueva; solo el seed del paso 2.
- Un plato nuevo sin foto se muestra sin imagen y nada se rompe.
- Las claves `demo1234` son solo para tu PC: antes de publicar en internet
  hay que cambiarlas y poner un `SESSION_SECRET` real (plan de la Fase 9).
