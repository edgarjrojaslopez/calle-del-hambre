# Calle del Hambre — Plataforma para Food Trucks

Aplicación web full stack para gestionar una calle del hambre en Venezuela:
QR por mesa, menús de varios food trucks, carrito multi-truck, pago directo
a cada truck, cocina en tiempo real, meseros, inventario, proveedores y
suscripción mensual acordada por cliente.

El alcance completo y las decisiones de producto están en **SPECS.md**.

## Stack
Next.js (App Router) + TypeScript + MySQL 8 + Prisma + Tailwind CSS.
Calidad: ESLint, Prettier, Vitest.

## Puesta en marcha en tu PC (Windows)

1. Descomprime este ZIP en, por ejemplo, `C:\proyectos\calle-del-hambre`.
2. Ten MySQL corriendo (instalado o con XAMPP) y crea la base de datos:
   ```sql
   CREATE DATABASE calle_del_hambre;
   ```
3. En una terminal dentro de la carpeta:
   ```cmd
   npm install
   copy .env.example .env
   ```
4. Edita `.env` y ajusta `DATABASE_URL` con tu usuario y clave de MySQL.
5. Crea las tablas y los datos demo:
   ```cmd
   npx prisma migrate dev --name init
   npm run db:seed
   ```
6. Arranca el servidor de desarrollo:
   ```cmd
   npm run dev
   ```
7. Abre http://localhost:3000 en tu navegador.

Usuario demo del seed: `gerente@demo.local` / `demo1234` (cámbialo).

## Comandos útiles
```cmd
npm run lint        :: ESLint
npm run typecheck   :: TypeScript sin emitir
npm test            :: Vitest
npm run build       :: build de producción
```

## Estructura
```
/app          rutas y pantallas (App Router)
/components   UI reutilizable
/lib          db, dinero, permisos
/prisma       schema.prisma, migraciones y seed
/tests        pruebas con Vitest
SPECS.md      especificación completa del producto
```

## Orden de construcción (SPECS, sección 14)
1. Auth + roles + plaza/trucks + menú público por QR.
2. Carrito multi-truck + orden + pago manual por truck.
3. Cocina (KDS) + mesero + seguimiento en tiempo real.
4. Inventario + recetas + proveedores.
5. Suscripciones + reportes + panel del administrador.
