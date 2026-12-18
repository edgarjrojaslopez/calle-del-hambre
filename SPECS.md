# SPECS.md — Plataforma para Calle del Hambre (Food Trucks)

| Campo | Valor |
|---|---|
| Versión | 0.2 |
| Fecha | 2026-12-10 |
| Estado | Decisiones de producto cerradas (sección 15), listo para desarrollo del MVP |
| Stack | Next.js + TypeScript + MySQL 8 |
| Modelo de negocio | SaaS, suscripción mensual por food truck |

---

## 1. Visión

Aplicación web full stack para gestionar una **calle del hambre**: un espacio
con varios food trucks donde el cliente, desde su teléfono, escanea un código
QR, ve los menús de todos los trucks, arma un carrito, paga, y sigue el
estado de su pedido. Cada food truck opera de forma independiente —con su
propio gerente, cocina, meseros, menú e inventario— dentro de una misma
plaza administrada de forma centralizada.

**Problema que resuelve:** hoy el cliente hace fila en cada truck, paga por
separado, el mesero anota a mano, la cocina no tiene una cola clara de
pedidos, nadie sabe en tiempo real cuánto inventario queda ni qué entregó
cada mesero, y el dueño de la plaza no tiene una vista consolidada.

**Propuesta de valor:**
- Para el cliente: QR en su mesa, todos los menús y un solo carrito; el
  pago se hace directo a cada food truck (ver sección 8).
- Para cada food truck: pedidos ordenados en cocina, control de personal,
  inventario de insumos y materia prima, y relación con proveedores.
- Para el administrador de la plaza: control de todos los trucks y cobro
  de una suscripción mensual por truck.

---

## 2. Usuarios y roles

| Rol | Quién es | Alcance |
|---|---|---|
| `SUPER_ADMIN` | Dueño/operador de la plataforma y de la plaza | Todos los trucks, suscripciones, configuración global |
| `GERENTE` | Gerente de un food truck | Solo su truck: menú, precios, personal, inventario, proveedores, reportes |
| `COCINA` | Personal de cocina de un truck | Solo la cola de pedidos de su truck (KDS) |
| `MESERO` | Mesero de un truck o de la plaza | Pedidos listos para entregar, registro de entregas |
| `CAJERO` | Quien confirma pagos manuales | Confirmar/rechazar pagos, cierre de caja |
| `CLIENTE` | Público en general | Sin registro obligatorio: entra por QR, pide y paga como invitado |

Reglas de roles:
- Un usuario del staff pertenece a **uno o varios** trucks, con un rol por
  truck (ej. gerente en uno, mesero en otro). La tabla `truck_staff` guarda
  esa relación.
- Todo dato operativo lleva `food_truck_id`. Ningún rol de truck puede ver
  ni modificar datos de otro truck. Esta es la regla de seguridad nº 1.
- El cliente invitado se identifica con un token de sesión anónima guardado
  en cookie; opcionalmente puede dejar nombre y teléfono para avisos.

---

## 3. Alcance

### 3.1 MVP (Fase 1) — lo mínimo para operar una plaza real
- Plaza con múltiples food trucks, cada uno con su gerente.
- **QR por mesa** (decisión 2B): cada mesa tiene su QR único; el pedido
  queda asociado a esa mesa para que el mesero sepa dónde entregar.
- Menú público por truck: categorías, productos, fotos, precios en USD y
  Bs a la **tasa oficial (BCV) actualizada automáticamente** (decisión 4B).
- Carrito multi-truck: el cliente mezcla productos de varios trucks en un
  solo carrito; el sistema genera una sub-orden por truck y **un pago por
  truck, directo a la cuenta de cada truck** (decisión 1B, sección 8).
- **Cliente invitado, sin registro** (decisión 3A): solo nombre y teléfono.
- **Propina opcional en el carrito** (decisión 6B): 5%, 10% o monto libre
  por truck, asignada al mesero que entrega esa sub-orden.
- Pago con registro y confirmación por truck: Pago Móvil, transferencia,
  efectivo (USD/Bs), Zelle y Binance/USDT (ver sección 8).
- Panel de cocina (KDS) en tiempo real con estados del pedido.
- Panel de mesero: pedidos listos, botón "entregado", registro de quién
  entregó qué y cuándo.
- Login del staff con roles y permisos por truck.
- Inventario básico: insumos, stock actual, ajustes manuales, alerta de
  stock bajo y descuento automático por receta al completar un pedido.
- Proveedores: directorio, última compra, precio y deuda pendiente.
- Suscripción mensual por truck con **monto acordado con cada cliente**
  (decisión 5): el precio se configura por truck, no es un plan único.
  Estados: prueba, activa, vencida, suspendida (cobro manual en el MVP).
- Reporte diario por truck: ventas, pedidos, método de pago, producto más
  vendido.

### 3.2 Fase 2
- Órdenes de compra a proveedores y recepción de mercancía que suma stock.
- Costeo por receta y margen por producto.
- Turnos del personal y cierre de caja por turno.
- Notificaciones al cliente por WhatsApp (pedido listo).
- Cupones y promociones por truck o de la plaza.
- Facturación / nota de entrega imprimible.

### 3.3 Fuera de alcance (explícito)
- App móvil nativa (la web debe ser PWA instalable).
- Delivery a domicilio con repartidores propios.
- Pasarela automática de tarjeta de crédito en el MVP.
- Contabilidad formal / libros fiscales.

---

## 4. Flujos principales

### 4.1 Cliente pide por QR
1. Escanea el **QR de su mesa** → abre `/p/[plazaSlug]?mesa=[token]`; la
   mesa queda asociada a la sesión y a todos sus pedidos.
2. Ve los trucks abiertos, entra a cada menú y agrega productos al carrito.
   No se registra: solo deja nombre y teléfono al confirmar (decisión 3A).
3. Revisa el carrito agrupado por truck: subtotal por truck, **propina
   opcional por truck** (5%, 10% o monto libre) y total por truck en USD
   con equivalente en Bs a la tasa BCV vigente.
4. **Paga directo a cada truck** (decisión 1B): la pantalla de pago es una
   lista de verificación, un pago por truck, cada uno con los datos de
   cobro de ese truck. Sube comprobante o referencia por cada pago.
5. Cada sub-orden pasa a su cocina **solo cuando ese truck confirma su
   pago**; un truck puede estar cocinando mientras otro pago sigue en
   revisión, sin bloquear a los demás.
6. Recibe número de pedido y seguimiento en vivo por truck:
   pendiente de pago → en preparación → listo → entregado a su mesa.
7. Cuando un truck marca "listo", el mesero lo lleva a la mesa, marca
   "entregado" y la propina de esa sub-orden queda asignada a ese mesero.

### 4.2 Cocina (KDS)
1. Entra con su usuario → ve solo la cola de su truck, ordenada por hora.
2. Acepta el pedido ("en preparación") y al terminar lo marca "listo".
3. La pantalla se actualiza en tiempo real sin recargar (SSE o polling
   corto; ver sección 10) y emite sonido al llegar un pedido nuevo.

### 4.3 Mesero
1. Ve los pedidos en estado "listo" de su truck/plaza.
2. Entrega y pulsa "Entregado": queda registrado `delivered_by` y hora.
3. Su historial del turno muestra qué entregó; el gerente lo puede auditar.

### 4.4 Gerente
1. Configura menú, precios, disponibilidad (producto agotado se oculta o se
   marca no disponible al instante).
2. Gestiona personal de su truck, inventario, proveedores y reportes.
3. Recibe alertas de stock bajo.

### 4.5 Administrador de la plaza
1. Crea trucks, asigna gerente, activa/suspende trucks.
2. Controla suscripciones: quién pagó, quién vence y cuándo.
3. Ve el consolidado de ventas de toda la plaza.

---

## 5. Historias de usuario y criterios de aceptación

### HU-01 — Ver menú por QR de mesa
Como cliente, quiero escanear el QR de mi mesa y ver los menús sin
registrarme.
- [ ] El QR identifica plaza y mesa; la mesa queda asociada al pedido y es
      visible para cocina y mesero.
- [ ] Solo se muestran trucks en estado "abierto"; los cerrados se ven
      marcados como cerrados y no aceptan pedidos.
- [ ] Precios visibles en USD y Bs con la tasa BCV vigente, indicando la
      tasa usada.

### HU-02 — Carrito multi-truck con propina
Como cliente, quiero pedir de varios trucks en un solo carrito.
- [ ] El carrito agrupa productos por truck con subtotal por truck.
- [ ] Propina opcional por truck: 5%, 10% o monto libre; por defecto, sin
      propina preseleccionada.
- [ ] Al confirmar, se crea 1 orden padre y 1 sub-orden por truck, cada
      una con su subtotal, propina y total a pagar a ese truck.
- [ ] Cada cocina ve únicamente su sub-orden.
- [ ] Si un producto se agota mientras compro, al confirmar se avisa y no
      se cobra ese producto.

### HU-03 — Pago directo a cada truck
Como cliente, quiero pagar a cada truck a su propia cuenta.
- [ ] La pantalla de pago lista un pago pendiente por truck, con los datos
      de cobro de ese truck según el método elegido (Pago Móvil,
      transferencia, efectivo, Zelle, Binance/USDT).
- [ ] Cada sub-orden queda "pendiente de pago" hasta que el cajero/gerente
      **de ese truck** confirme su pago; los demás trucks no se bloquean.
- [ ] Solo las sub-órdenes pagadas (o efectivo confirmado en caja) pasan a
      su cocina.
- [ ] Pago rechazado notifica al cliente y permite reintentar solo ese pago.

### HU-04 — Cocina en tiempo real
Como cocina, quiero ver los pedidos entrantes sin recargar la página.
- [ ] Un pedido pagado aparece en el KDS en menos de 5 segundos.
- [ ] Cambios de estado se reflejan en la pantalla del cliente y del mesero.
- [ ] No puedo ver ni cambiar pedidos de otro truck (403).

### HU-05 — Entrega por mesero y propina
Como gerente, quiero saber qué entregó cada mesero y cuánto ganó en propinas.
- [ ] Solo un mesero/gerente puede marcar "entregado".
- [ ] Queda registrado usuario, fecha, hora y mesa de cada entrega.
- [ ] La propina de la sub-orden se asigna automáticamente al mesero que
      la entregó; si entrega el gerente, queda registrada a su nombre.
- [ ] El reporte del turno lista entregas y propinas por mesero.

### HU-06 — Inventario con descuento por receta
Como gerente, quiero que al vender una hamburguesa se descuente el pan,
la carne y el queso.
- [ ] Cada producto puede tener receta: insumo + cantidad por unidad.
- [ ] Al pasar la sub-orden a "listo", se descuenta el inventario y se
      registra el movimiento.
- [ ] Stock por debajo del mínimo genera alerta visible para el gerente.
- [ ] Todo ajuste manual exige motivo y queda en el historial.

### HU-07 — Proveedores
Como gerente, quiero saber cómo estoy con cada proveedor.
- [ ] Ficha por proveedor: contacto, insumos que vende, último precio,
      última compra y saldo pendiente.
- [ ] Registrar una compra suma stock y actualiza último precio/saldo.

### HU-08 — Suscripción mensual acordada por cliente
Como administrador, quiero cobrar la mensualidad acordada con cada truck.
- [ ] Cada truck tiene **monto mensual propio, acordado con el cliente**
      (decisión 5), fecha de vencimiento, días de gracia configurables
      (defecto: 5) y estado. No hay un precio único de lista.
- [ ] Cambiar el monto acordado no altera períodos ya pagados; queda en el
      historial quién lo cambió y cuándo.
- [ ] Truck vencido más allá de sus días de gracia pasa a "suspendido": su
      menú deja de aceptar pedidos, pero el gerente aún puede entrar a ver
      sus datos.
- [ ] El historial de pagos de suscripción queda registrado.

---

## 6. Reglas de negocio

1. **Moneda y tasa automática (decisión 4B):** precios base en USD,
   guardados en centavos enteros (`price_cents`). El equivalente en Bs se
   calcula con la **tasa oficial BCV obtenida automáticamente** por un job
   programado (mínimo una vez al día y al detectar publicación nueva), con
   historial de tasas. Si la fuente falla, se usa la última tasa válida y
   el admin puede fijar una manual de emergencia; toda orden guarda la
   tasa usada (`exchange_rate_snapshot`). Nunca usar `float` para dinero.
   La fuente exacta de la tasa BCV se define al implementar y debe quedar
   documentada en el código, con su respaldo.
2. **Estados de la sub-orden:** `PENDIENTE_PAGO → PAGADA → EN_PREPARACION →
   LISTA → ENTREGADA`, con `CANCELADA` y `RECHAZADA` como salidas. No se
   puede saltar estados hacia atrás salvo cancelación con motivo.
3. **Cancelaciones:** solo gerente/cajero, con motivo obligatorio. Si ya se
   descontó inventario, se genera movimiento de reverso.
4. **Aislamiento multi-tenant:** toda consulta operativa filtra por
   `food_truck_id` según los permisos del usuario en sesión. Nunca confiar
   en un `food_truck_id` enviado por el cliente sin verificar membresía.
5. **Disponibilidad:** un producto con `is_available = false` o sin stock de
   un insumo crítico no se puede agregar al carrito.
6. **Auditoría:** cambios de precio, stock, estado de pedido y confirmación
   de pago registran quién y cuándo (`audit_logs` o campos `*_by`).
7. **Horarios:** cada truck define horario de apertura; fuera de horario no
   acepta pedidos aunque el menú sea visible.
8. **Pago por truck (decisión 1B):** no existe un pago único a la plaza.
   Cada sub-orden tiene su propio pago a la cuenta de su truck, y su
   estado de pago es independiente del de los demás trucks de la orden.
9. **Propina (decisión 6B):** opcional, por truck, sobre el subtotal de
   ese truck. Se cobra junto con el pago de ese truck y se asigna al
   mesero que marca la entrega. Si la sub-orden se cancela, la propina se
   devuelve con el pago.
10. **Cliente invitado (decisión 3A):** pedir no exige cuenta. La sesión
    anónima + nombre/teléfono identifican la orden; el seguimiento usa un
    token no adivinable.

---

## 7. Modelo de datos (MySQL 8)

> Convenciones: `id` BIGINT autoincremental o UUID; `created_at` /
> `updated_at` en todas las tablas; borrado lógico (`deleted_at`) en
> entidades de negocio; dinero en centavos enteros; cantidades de insumos
> en DECIMAL(10,3) con unidad (kg, g, L, ml, unidad).

```
plazas(id, name, slug único, is_active)
exchange_rates(id, plaza_id FK, rate, source ENUM(BCV_AUTO,MANUAL),
               effective_at, created_by FK NULL)
food_trucks(id, plaza_id FK, name, slug, logo_url, description,
            is_open, schedule_json, subscription_status,
            subscription_due_date, subscription_amount_cents,
            subscription_grace_days)  -- monto acordado por cliente
users(id, name, email único, phone, password_hash, is_super_admin)
truck_staff(id, food_truck_id FK, user_id FK, role
            ENUM(GERENTE,COCINA,MESERO,CAJERO), is_active,
            UNIQUE(food_truck_id, user_id))

categories(id, food_truck_id FK, name, sort_order)
menu_items(id, food_truck_id FK, category_id FK, name, description,
           photo_url, price_cents, is_available, sort_order)
item_options(id, menu_item_id FK, name, price_delta_cents) -- extras, Fase 2

tables(id, plaza_id FK, label, qr_token único, is_active) -- QR por mesa

orders(id, plaza_id FK, table_id FK, customer_name, customer_phone,
       session_token, status, total_cents, exchange_rate_snapshot,
       created_at)
order_trucks(id, order_id FK, food_truck_id FK, status,
             subtotal_cents, tip_cents, total_cents,
             accepted_at, ready_at, delivered_at,
             delivered_by FK users NULL)                 -- sub-orden por truck
             -- la propina se asigna a delivered_by al entregar
order_items(id, order_truck_id FK, menu_item_id FK, name_snapshot,
            unit_price_cents, quantity, notes)

payments(id, order_truck_id FK,  -- un pago por truck, directo a su cuenta
         method ENUM(PAGO_MOVIL,TRANSFERENCIA,EFECTIVO_USD,
         EFECTIVO_BS,ZELLE,BINANCE_USDT,OTRO), amount_cents, currency,
         reference, proof_url, status ENUM(PENDIENTE,CONFIRMADO,RECHAZADO),
         confirmed_by FK NULL, confirmed_at)
truck_payment_methods(id, food_truck_id FK, method, account_details_json,
                      is_active)  -- datos de cobro propios de cada truck

ingredients(id, food_truck_id FK, name, unit, stock_qty, min_stock,
            last_cost_cents)
recipes(id, menu_item_id FK, ingredient_id FK, qty_per_unit)
inventory_movements(id, ingredient_id FK, type ENUM(ENTRADA,SALIDA,AJUSTE,
                    REVERSO), qty, reason, order_truck_id FK NULL,
                    created_by FK)

suppliers(id, food_truck_id FK, name, contact_name, phone, email,
          balance_cents)  -- saldo pendiente a favor del proveedor
purchases(id, supplier_id FK, food_truck_id FK, total_cents,
          paid_cents, purchased_at, notes)
purchase_items(id, purchase_id FK, ingredient_id FK, qty, unit_cost_cents)

subscriptions(id, food_truck_id FK, amount_cents,  -- acordado con el cliente
              period_start, period_end, status, paid_at, method, reference)
audit_logs(id, user_id FK, food_truck_id FK NULL, action, entity,
           entity_id, metadata_json, created_at)
```

Índices mínimos: `orders(plaza_id, created_at)`,
`order_trucks(food_truck_id, status)`, `menu_items(food_truck_id,
is_available)`, `ingredients(food_truck_id)`,
`inventory_movements(ingredient_id, created_at)`.

---

## 8. Pagos (contexto Venezuela)

- **Decisión 1B — cada truck cobra directo:** la plaza nunca recibe ni
  reparte dinero de las ventas. Si el carrito tiene productos de 3 trucks,
  el cliente hace 3 pagos, uno a la cuenta de cada truck, y cada cocina
  arranca cuando su truck confirma su pago.
- Métodos del MVP con **confirmación manual**: Pago Móvil, transferencia,
  efectivo USD/Bs, Zelle, Binance/USDT. El cliente sube comprobante o
  referencia por cada pago; el cajero/gerente de ese truck confirma.
- Cada truck configura sus propios datos de cobro por método
  (`truck_payment_methods`): banco, teléfono, cédula/RIF, correo Zelle,
  wallet. Un truck puede activar solo los métodos que acepta.
- La **propina opcional** (5%, 10% o monto libre) se suma al pago de cada
  truck y queda asignada al mesero que entrega esa sub-orden, con reporte
  de propinas por mesero y turno.
- Todo pago confirmado genera registro inmutable; un pago no se edita, se
  anula con un movimiento contrario.
- La suscripción mensual se cobra igual: manual, con referencia y
  confirmación del `SUPER_ADMIN`, por el **monto acordado con cada
  cliente** (decisión 5), configurable por truck.

---

## 9. API (Route Handlers de Next.js)

```
Público / cliente
GET    /api/plazas/[slug]                  plaza + trucks abiertos
GET    /api/plazas/[slug]/trucks/[truckSlug]/menu
POST   /api/orders                         crear orden (carrito completo)
GET    /api/orders/[id]?token=...          seguimiento del cliente
POST   /api/order-trucks/[id]/payments     pago a ese truck + comprobante

Staff (sesión requerida, permisos por truck)
POST   /api/auth/login | /api/auth/logout
GET    /api/trucks/[truckId]/orders?status=        cola cocina/mesero
PATCH  /api/order-trucks/[id]/status               avanzar estado
POST   /api/payments/[id]/confirm | /reject
CRUD   /api/trucks/[truckId]/menu-items | categories
CRUD   /api/trucks/[truckId]/ingredients | suppliers | purchases
POST   /api/trucks/[truckId]/inventory/adjust
GET    /api/trucks/[truckId]/reports/daily?date=
CRUD   /api/admin/trucks | /api/admin/subscriptions   (SUPER_ADMIN)
```

- Validación de entrada con **Zod** en todos los endpoints.
- Errores con formato único: `{ "error": { "code": "VALIDATION",
  "message": "..." } }` y códigos HTTP correctos (400/401/403/404/409).
- Tiempo real: **Server-Sent Events** (`/api/trucks/[truckId]/stream`) para
  KDS, mesero y seguimiento del cliente; fallback a polling cada 5 s.

---

## 10. Frontend / UI

- **Next.js (App Router) + TypeScript**, Tailwind CSS, componentes
  reutilizables en `components/`, PWA instalable, mobile-first (el cliente
  y el mesero usan teléfono; cocina puede usar tablet/TV).
- Rutas: `/p/[plaza]` menú público · `/p/[plaza]/carrito` ·
  `/pedido/[id]` seguimiento · `/login` staff · `/panel` gerente ·
  `/panel/cocina` KDS · `/panel/mesero` · `/panel/inventario` ·
  `/panel/proveedores` · `/admin` plaza y suscripciones.
- Estados de carga, vacío y error en cada pantalla que lista datos.
- El KDS usa tipografía grande, colores por estado y sonido de pedido nuevo.
- Accesibilidad básica: contraste AA, botones mínimo 44 px, foco visible.

---

## 11. Stack y arquitectura

| Capa | Elección |
|---|---|
| Framework | Next.js (App Router) + TypeScript estricto |
| Base de datos | MySQL 8 |
| ORM | Prisma (migraciones versionadas) |
| Auth | Sesión con cookie httpOnly; contraseñas con bcrypt/argon2 |
| Validación | Zod (compartida cliente/servidor) |
| Estilos | Tailwind CSS |
| Calidad | ESLint + Prettier, `tsc --noEmit` en CI |
| Pruebas | Vitest (unitarias/integración API) + Playwright (flujo QR→pago→cocina) |
| Archivos | Fotos de menú y comprobantes en storage S3-compatible |
| Despliegue | VPS o plataforma con MySQL gestionado; HTTPS obligatorio |

Estructura sugerida:
```
/app            rutas y pantallas (App Router)
/app/api        route handlers
/components     UI reutilizable
/lib            db, auth, permisos, dinero, tasa de cambio
/prisma         schema.prisma y migraciones
/tests          vitest + playwright
```

---

## 12. Requisitos no funcionales

- **Seguridad:** aislamiento por truck verificado en servidor en cada
  endpoint; rate-limit en login y creación de órdenes; comprobantes y fotos
  validados por tipo/tamaño; secretos solo en variables de entorno.
- **Rendimiento:** menú público < 2 s en 4G; KDS refleja pedidos en < 5 s.
- **Disponibilidad:** si se cae el tiempo real, la app sigue con polling;
  el pedido nunca se pierde por un refresco de pantalla.
- **Respaldo:** backup diario de MySQL con retención mínima de 7 días.
- **Compatibilidad:** Chrome/Safari móviles actuales; sin depender de apps
  nativas.

---

## 13. Entorno y despliegue

```bash
npm install
cp .env.example .env   # DATABASE_URL, SESSION_SECRET, STORAGE_*, PORT=3000
npx prisma migrate dev
npm run dev            # http://localhost:3000
npm run lint && npm run typecheck && npm test
```

- Semilla (`prisma/seed.ts`) con una plaza demo, 2 trucks, usuarios de cada
  rol y menú de ejemplo para probar el flujo completo en local.

---

## 14. Definición de "terminado"

Una historia está terminada solo si: cumple sus criterios de aceptación,
pasa `lint`, `typecheck` y pruebas, respeta el aislamiento por truck, y
fue probada en móvil (cliente/mesero) y en el KDS (cocina).

Orden de construcción sugerido:
1. Auth + roles + plaza/trucks + menú público por QR.
2. Carrito multi-truck + orden + pago manual con confirmación.
3. KDS + mesero + seguimiento del cliente en tiempo real.
4. Inventario + recetas + proveedores.
5. Suscripciones + reportes + panel del administrador.

---

## 15. Decisiones cerradas (2026-12-10)

| # | Tema | Decisión |
|---|---|---|
| 1 | Cobro al cliente | **B — Cada food truck cobra directo** a su propia cuenta; un pago por truck |
| 2 | Código QR | **B — QR por mesa**; el pedido queda asociado a la mesa |
| 3 | Registro del cliente | **A — Invitado**, sin cuenta; solo nombre y teléfono |
| 4 | Tasa USD/Bs | **B — Automática desde la fuente oficial (BCV)**, con última tasa válida y ajuste manual de emergencia como respaldo |
| 5 | Suscripción mensual | **Monto acordado con cada cliente**, configurable por truck; días de gracia configurables (defecto: 5) |
| 6 | Propina | **B — Opcional en el carrito** (5%, 10% o monto libre por truck), asignada al mesero que entrega |

No quedan preguntas abiertas de producto para el MVP. Los detalles que
restan son de implementación (fuente exacta de la tasa BCV, proveedor de
storage) y se documentan en el código al resolverlos.
