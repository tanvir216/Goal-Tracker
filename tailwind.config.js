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
        ink: { 950: "#0F1712", 900: "#1E2B23", 800: "#24402F", 700: "#1F6F4A" },
        volt: { 300: "#E6F4EA", 400: "#1F6F4A", 500: "#1F6F4A", 600: "#17573A" },
        ember: { 400: "#F2B766", 500: "#B45309" },
        cream: { 50: "#FFFFFF", 100: "#F7F6F1", 200: "#ECE9DF" },
        brand: { 50: "#F7F6F1", 100: "#ECE9DF", 500: "#1F6F4A", 600: "#17573A", 700: "#1E3A2A", 900: "#17251D" },
      },
      boxShadow: {
        glow: "0 8px 24px rgba(31, 111, 74, 0.30)",
        panel: "0 18px 45px -24px rgba(7, 19, 13, 0.45)",
      },
    },
  },
  darkMode: "class",
  plugins: [heroui({ themes: { light: { colors: { primary: { DEFAULT: "#1F6F4A", foreground: "#FFFFFF" }, success: { DEFAULT: "#1E3A2A", foreground: "#E6F4EA" }, focus: "#1F6F4A" } } } })],
};
