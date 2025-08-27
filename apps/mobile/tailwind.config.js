/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
    "../../packages/ui/src/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#22c55e",
          dark: "#16a34a"
        },
        background: "#0b0f14",
        surface: "#0f172a",
        border: "#1f2937",
        text: {
          DEFAULT: "#e5e7eb",
          muted: "#9ca3af"
        }
      },
      borderRadius: {
        xl: "14px"
      },
      fontFamily: {
        display: ["System"]
      }
    }
  },
  plugins: []
};
