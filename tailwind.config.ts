import type { Config } from "tailwindcss";

export default {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        tv: {
          bg: "#131722",
          panel: "#1e222d",
          border: "#2a2e39",
          "border-hover": "#363a45",
          text: "#d1d4dc",
          muted: "#787b86",
          up: "#26a69a",
          "up-hover": "#2eb8ac",
          down: "#f23645",
          "down-hover": "#ff4d5c",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
          "Apple Color Emoji",
          "Segoe UI Emoji",
        ],
      },
    },
  },
  plugins: [],
} satisfies Config;
