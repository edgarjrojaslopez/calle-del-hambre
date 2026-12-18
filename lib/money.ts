// El dinero siempre se guarda en centavos enteros (SPECS seccion 6).
export function formatUsd(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

export function usdCentsToBs(cents: number, exchangeRate: number): number {
  // exchangeRate = bolivares por 1 USD (tasa BCV vigente).
  return Math.round((cents / 100) * exchangeRate * 100) / 100;
}

export function formatBs(amountBs: number): string {
  return new Intl.NumberFormat("es-VE", {
    style: "currency",
    currency: "VES",
  }).format(amountBs);
}

export function tipCents(subtotalCents: number, percent: 0 | 5 | 10): number {
  return Math.round((subtotalCents * percent) / 100);
}
