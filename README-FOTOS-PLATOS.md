# Foto para cada plato del menú

Ocho fotos recreadas en el estilo Brasa Nocturna (fondo carbón, luz
cálida), una por plato del menú demo, en `public/images/platos/`:

- hamburguesa-clasica.webp · hamburguesa-doble.webp · perro-caliente.webp
- arepa-reina-pepiada.webp · arepa-de-pabellon.webp · jugo-natural.webp
- pizza-margarita.webp · pizza-de-pepperoni.webp

El menú QR muestra cada foto como miniatura redondeada junto al plato.
La foto se busca por el nombre del plato (sin acentos, con guiones):
si creas un plato nuevo sin foto, se muestra sin imagen y nada se rompe.
Para darle foto a un plato nuevo: guarda su imagen en
`public/images/platos/<nombre-en-guiones>.webp` y agrega ese nombre a
la lista `FOTOS_PLATO` en `components/MenuCliente.tsx`.

Solo interfaz: sin seed, sin migración. Aplícalo después del ZIP del banner.

## Cómo aplicarlo (un paso a la vez)
1. **[Explorador de archivos]** Descomprime este ZIP dentro de tu carpeta
   del proyecto y acepta reemplazar archivos.
2. **[PowerShell]** `npm run dev`
3. Abre http://localhost:3000/mesa/mesa-1-demo
✅ Quedó listo cuando: cada plato del menú se ve con su foto.
