const { heroui } = require("@heroui/react");
module.exports = {
  content: [
    "./app/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
    "./node_modules/@heroui/theme/dist/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-jakarta)", "var(--font-hind)", "ui-sans-system", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
        display: ["var(--font-jakarta)", "var(--font-hind)", "ui-sans-system", "system-ui", "sans-serif"],
      },
      fontWeight: { normal: "400", medium: "500", semibold: "600", bold: "700", extrabold: "700", black: "700" },
      colors: {
        ink: { 950: "#101A17", 900: "#101412", 800: "#174B3B", 700: "#0B362A" },
        volt: { 300: "#E9F4C4", 400: "#0B362A", 500: "#0B362A", 600: "#174B3B" },
        ember: { 400: "#DDF491", 500: "#C25E1E" },
        cream: { 50: "#FFFFFF", 100: "#FCF6EF", 200: "#D9D8D1" },
        brand: { 50: "#FCF6EF", 100: "#D9D8D1", 500: "#0B362A", 600: "#174B3B", 700: "#174B3B", 900: "#101412" },
      },
      boxShadow: {
        glow: "0 8px 24px rgba(11, 54, 42, 0.30)",
        panel: "0 18px 45px -24px rgba(16, 20, 18, 0.45)",
      },
    },
  },
  darkMode: "class",
  plugins: [heroui({ themes: { light: { colors: { primary: { DEFAULT: "#0B362A", foreground: "#FFFFFF" }, success: { DEFAULT: "#174B3B", foreground: "#E9F4C4" }, focus: "#0B362A" } } } })],
};
