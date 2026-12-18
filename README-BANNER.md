# Banner gráfico integrado en la app

La foto recreada de la plaza de noche (hamburguesa, arepa reina pepiada,
pizza de pepperoni, perro caliente y jugo) ahora vive en la app:

- `public/images/banner.webp` — imagen optimizada (1600px, ~144 KB).
- **Portada** (`/`): foto a pantalla completa con velo carbón degradado,
  título «Calle del Hambre» y botones sobre la imagen.
- **Menú QR** (`/mesa/<token>`): cabecera tipo banner redondeado con la
  foto, nombre de la plaza, mesa y «¿Qué se te antoja hoy?»; la tasa BCV
  queda debajo, centrada.
- Solo interfaz: sin seed, sin migración, sin tocar lógica.
- Aplícalo después del ZIP de diseño 2026.

## Cómo aplicarlo (un paso a la vez)
1. **[Explorador de archivos]** Descomprime este ZIP dentro de tu carpeta
   del proyecto y acepta reemplazar archivos.
2. **[PowerShell]** `npm run dev`
3. Abre http://localhost:3000 y http://localhost:3000/mesa/mesa-1-demo
✅ Quedó listo cuando: la portada se ve como un banner de restaurante
de noche y el menú de la mesa abre con la foto de la plaza.

## Si algo se ve raro
Dime en qué pantalla. No pegues tu `.env` ni ninguna clave real.
