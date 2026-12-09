import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      fontFamily: {
        sans: ["Poppins", "ui-sans-serif", "system-ui", "sans-serif"],
        titulo: ["Michroma", "Poppins", "sans-serif"],
        subtitulo: ["Belleza", "Poppins", "sans-serif"],
      },
      colors: {
        // Cores da marca (docs/identidade-visual.md).
        marca: {
          preto: "#000303",
          noite: "#090F24",
          azul: "#012873",
          cobre: "#E09F7D",
          nevoa: "#CFD0CE",
        },
        // Tema do perfil (src/index.css): barra lateral e faixa do cabeçalho.
        tema: {
          DEFAULT: "hsl(var(--tema) / <alpha-value>)",
          2: "hsl(var(--tema-2) / <alpha-value>)",
          texto: "hsl(var(--tema-texto) / <alpha-value>)",
          suave: "hsl(var(--tema-suave) / <alpha-value>)",
          ativo: "hsl(var(--tema-ativo) / <alpha-value>)",
          "ativo-texto": "hsl(var(--tema-ativo-texto) / <alpha-value>)",
          brilho: "hsl(var(--tema-brilho) / <alpha-value>)",
        },
        destaque: {
          DEFAULT: "hsl(var(--destaque) / <alpha-value>)",
          texto: "hsl(var(--destaque-texto) / <alpha-value>)",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
          dark: "hsl(var(--primary-dark))",
          light: "hsl(var(--primary-light))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
          muted: "hsl(var(--destructive-muted))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
        chart: {
          "1": "hsl(var(--chart-1))",
          "2": "hsl(var(--chart-2))",
          "3": "hsl(var(--chart-3))",
          "4": "hsl(var(--chart-4))",
        },
        good: "hsl(var(--color-good))",
        mid: "hsl(var(--color-mid))",
        'score-blue-gray': 'hsl(var(--color-score-blue-gray))',
        'score-light-blue': 'hsl(var(--color-score-light-blue))',
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: {
            height: "0",
          },
          to: {
            height: "var(--radix-accordion-content-height)",
          },
        },
        "accordion-up": {
          from: {
            height: "var(--radix-accordion-content-height)",
          },
          to: {
            height: "0",
          },
        },
        "spin-once": {
          from: { transform: "rotate(0deg)" },
          to: { transform: "rotate(360deg)" },
        },
        "pulse-sm": {
          "0%, 100%": { transform: "scale(1)" },
          "50%": { transform: "scale(1.1)" },
        },
        // Aprovação do modelo de cargo (ModeloViraCard). Só transform e opacity,
        // cada etapa com até 300 ms (docs/identidade-visual.md, Leveza).
        convergir: {
          "0%": { opacity: "1", transform: "translate(var(--dx), var(--dy)) scale(1)" },
          "100%": { opacity: "0", transform: "translate(0, 0) scale(0.5)" },
        },
        "virar-card": {
          "0%": { opacity: "0", transform: "perspective(900px) rotateY(90deg) scale(0.9)" },
          "100%": { opacity: "1", transform: "perspective(900px) rotateY(0deg) scale(1)" },
        },
        acender: {
          "0%": { opacity: "0", transform: "scale(0)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        // Carregamento: planeta em volta da estrela (CarregandoOrbita).
        orbitar: {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
        surgir: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        // Ilustração de fundo do cabeçalho espacial (CabecalhoEspacial): movimento
        // de ambiente, lento e contínuo; some com "reduzir movimento" (motion-reduce).
        flutuar: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-6px)" },
        },
        cintilar: {
          "0%, 100%": { opacity: "0.25" },
          "50%": { opacity: "0.9" },
        },
        // Etapa comprovada: o ponto de luz acende com um halo que se abre e some.
        halo: {
          "0%": { opacity: "0.8", transform: "scale(0.6)" },
          "100%": { opacity: "0", transform: "scale(2.4)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "spin-once": "spin-once 0.5s ease-in-out",
        "pulse-sm": "pulse-sm 0.4s ease-in-out",
        convergir: "convergir 300ms ease-in both",
        "virar-card": "virar-card 300ms ease-out both",
        acender: "acender 250ms ease-out both",
        surgir: "surgir 300ms ease-out both",
        orbitar: "orbitar 1.6s linear infinite",
        "orbitar-lento": "orbitar 60s linear infinite",
        flutuar: "flutuar 7s ease-in-out infinite",
        cintilar: "cintilar 4s ease-in-out infinite",
        halo: "halo 1.2s ease-out 2 both",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
