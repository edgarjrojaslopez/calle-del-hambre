# Fase 3 — Panel del truck: confirmar pago y cocina

## Qué trae esta actualización
- Panel por truck en `/panel/truck-demo`, `/panel/arepas-la-esquina` y
  `/panel/pizzas-del-barrio`, con pestañas para cambiar de truck.
- Cada sub-orden muestra mesa, cliente, platos, subtotal, propina y
  total a cobrar a ese truck en USD y Bs (tasa guardada en la orden).
- Si el cliente reportó su pago (Fase 2.1), el panel muestra el método
  y el número de referencia para verificarlo en el banco.
- Flujo con botones, en orden y sin saltos:
  **Confirmar pago recibido → Empezar a preparar → Marcar lista →
  Marcar entregada**. También «Rechazar (no pagó)» y «Cancelar».
  Cocina no puede preparar antes de confirmar el pago de ese truck.
- Al confirmar, el pago queda marcado CONFIRMADO en la base de datos.
- El panel se actualiza solo cada 10 segundos: las órdenes nuevas del
  QR aparecen sin recargar.
- No hace falta migración ni seed nuevo.

⚠️ Demo local: el panel todavía no pide login. El login y los roles del
personal van antes de publicar el sistema en internet; no lo expongas
fuera de tu PC todavía.

## Cómo aplicarla (un paso a la vez)

### Paso 1 — [Explorador de archivos] Descomprime encima del proyecto
Descomprime este ZIP **dentro** de tu carpeta del proyecto y acepta
reemplazar archivos. No toca tu `.env` ni tu base de datos.
✅ Quedó listo cuando: dentro del proyecto ves `README-FASE3.md`.

### Paso 2 — [PowerShell] Arranca y prueba el flujo completo
Con MySQL encendido en XAMPP, en PowerShell dentro del proyecto:

```powershell
npm run dev
```

1. Abre http://localhost:3000/mesa/mesa-1-demo, pide platos de dos
   trucks, confirma la orden y reporta el pago de uno con una
   referencia de ejemplo.
2. En otra pestaña abre http://localhost:3000/panel/truck-demo
   (o el panel del truck que pediste).
✅ Quedó listo cuando: ves tu orden con mesa, platos y la referencia
reportada; al tocar «Confirmar pago recibido» pasa a «Pagada», y puedes
avanzarla hasta «Entregada». La sub-orden del otro truck sigue
«Pendiente de pago» en su propio panel, porque cada truck cobra directo.

## Si algo falla
Pégame en el chat el error exacto de la terminal o el mensaje que
muestre la página. No pegues tu `.env` ni ninguna clave.
