import type { Config } from "tailwindcss";

// Sistema de diseño 2026 — mezcla elegida por Edgar:
// cliente en «Brasa Nocturna» (oscuro cálido), personal en «Mercado Fresco» (claro).
// El naranja brasa/tomate une ambas mitades como color de marca.
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        carbon: "#17110E",
        carbon2: "#241811",
        brasa: "#FF6B35",
        brasaDark: "#E4572E",
        ambar: "#FFB25E",
        crema: "#FFF6EC",
        mercado: "#FFF8EE",
        hoja: "#14532D",
        tomate: "#E4572E",
        sol: "#F2B705",
        arena: "#F0E4CE",
        arenaDark: "#E5D9C3",
      },
      fontFamily: {
        sans: [
          "system-ui", "-apple-system", "'Segoe UI'", "Roboto",
          "'Helvetica Neue'", "Arial", "sans-serif",
        ],
      },
      boxShadow: {
        card: "0 10px 30px rgba(90, 60, 25, 0.10)",
        brasa: "0 12px 32px rgba(255, 107, 53, 0.35)",
      },
    },
  },
  plugins: [],
} satisfies Config;
