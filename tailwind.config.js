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
        ink: { 950: "#2B1A0E", 900: "#3A2415", 800: "#5C3A1E", 700: "#E85D04" },
        volt: { 300: "#FFE8D1", 400: "#E85D04", 500: "#E85D04", 600: "#C44E02" },
        ember: { 400: "#F2B766", 500: "#B45309" },
        cream: { 50: "#FFFFFF", 100: "#F6E8D2", 200: "#EFDCBE" },
        brand: { 50: "#F6E8D2", 100: "#EFDCBE", 500: "#E85D04", 600: "#C44E02", 700: "#5C2E0E", 900: "#3A2415" },
      },
      boxShadow: {
        glow: "0 8px 24px rgba(232, 93, 4, 0.30)",
        panel: "0 18px 45px -24px rgba(59, 36, 21, 0.45)",
      },
    },
  },
  darkMode: "class",
  plugins: [heroui({ themes: { light: { colors: { primary: { DEFAULT: "#E85D04", foreground: "#FFFFFF" }, success: { DEFAULT: "#5C2E0E", foreground: "#FFE8D1" }, focus: "#E85D04" } } } })],
};
