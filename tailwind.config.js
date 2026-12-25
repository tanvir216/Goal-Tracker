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
        sans: ["ui-sans-system", "system-ui", "-apple-system", "Segoe UI", "Roboto", "Hind Siliguri", "sans-serif"],
        display: ["ui-sans-system", "system-ui", "-apple-system", "Segoe UI", "Roboto", "Hind Siliguri", "sans-serif"],
      },
      colors: {
        ink: { 950: "#050f0a", 900: "#07130d", 800: "#0c2115", 700: "#12301e" },
        volt: { 300: "#dcff8a", 400: "#c8ff3d", 500: "#a8e61e", 600: "#6f9c00" },
        ember: { 400: "#ff8a2a", 500: "#ff6b00" },
        cream: { 50: "#fbfaf3", 100: "#f6f3e7", 200: "#ece7d4" },
        brand: { 50: "#f6f3e7", 100: "#ece7d4", 500: "#a8e61e", 600: "#6f9c00", 700: "#12301e", 900: "#07130d" },
      },
      boxShadow: {
        glow: "0 8px 24px rgba(168, 230, 30, 0.35)",
        panel: "0 18px 45px -24px rgba(7, 19, 13, 0.45)",
      },
    },
  },
  darkMode: "class",
  plugins: [heroui({ themes: { light: { colors: { primary: { DEFAULT: "#c8ff3d", foreground: "#07130d" }, success: { DEFAULT: "#12301e", foreground: "#c8ff3d" }, focus: "#a8e61e" } } } })],
};
