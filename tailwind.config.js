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
        sans: ["Inter", "Hind Siliguri", "system-ui", "sans-serif"],
        display: ["Archivo", "Hind Siliguri", "system-ui", "sans-serif"],
      },
      colors: {
        ink: { 950: "#050b14", 900: "#071224", 800: "#0b1a2c", 700: "#12263f" },
        lime2: { 300: "#d9f99d", 400: "#bef264", 500: "#a3e635", 600: "#84cc16" },
        brand: { 50: "#f7fee7", 100: "#ecfccb", 500: "#84cc16", 600: "#65a30d", 700: "#4d7c0f", 900: "#1a2e05" },
      },
      boxShadow: {
        glow: "0 24px 70px -24px rgba(132, 204, 22, 0.55)",
        panel: "0 24px 60px -32px rgba(0, 0, 0, 0.9)",
      },
    },
  },
  darkMode: "class",
  plugins: [heroui({ themes: { light: { colors: { primary: { DEFAULT: "#84cc16", foreground: "#16260a" }, success: { DEFAULT: "#84cc16", foreground: "#16260a" }, focus: "#a3e635" } } } })],
};
