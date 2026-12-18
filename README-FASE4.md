# Fase 4 — Login y roles del personal

## Qué trae esta actualización
- Pantalla de acceso en `/login` con sesión segura de 7 días.
- El panel de cada truck ahora pide login: sin sesión te manda a entrar,
  y si tu usuario no pertenece a ese truck, te dice «Sin acceso».
  Cada quien ve solo su truck.
- Roles con permisos reales, verificados en el servidor:
  - **Cajero**: confirma o rechaza pagos.
  - **Cocina**: empieza a preparar y marca lista.
  - **Mesero**: marca entregada (la propina de esa sub-orden queda
    asignada a quien la entregó).
  - **Gerente**: puede todo, incluido cancelar.
- Personal demo para los 3 trucks (clave `demo1234` para todos):
  - Truck Demo: `gerente@demo.local`, `cocina@demo.local`,
    `mesero@demo.local`, `cajero@demo.local`
  - Arepas: `gerente-arepas-la-esquina@demo.local` y así con cada rol.
  - Pizzas: `gerente-pizzas-del-barrio@demo.local` y así con cada rol.
- Botón «Salir» en el panel y enlace «Acceso del personal» en el inicio.
- Sin migración nueva: usuarios y roles ya existían en la base de datos.

⚠️ Antes de publicar en internet: cambia las claves demo y pon un
`SESSION_SECRET` largo y aleatorio en tu `.env`.

## Cómo aplicarla (un paso a la vez)
1. **[Explorador de archivos]** Descomprime este ZIP dentro de tu carpeta
   del proyecto y acepta reemplazar archivos.
2. **[PowerShell]** Con MySQL encendido: `npm run db:seed`
   (crea el personal demo sin duplicar nada).
3. **[PowerShell]** `npm run dev` y abre http://localhost:3000/panel/truck-demo
✅ Quedó listo cuando: te manda a `/login`, entras como
`cajero@demo.local` / `demo1234`, ves solo Truck Demo y solo el botón
de confirmar pago. Sal, entra como `cocina@demo.local` y comprueba que
cocina no puede confirmar pagos, solo preparar y marcar lista.

## Si algo falla
Pégame el error exacto. No pegues tu `.env` ni ninguna clave real.
