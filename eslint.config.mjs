// Flat ESLint config (gt25). The key rule is no-undef: it catches bugs like
// the gt21 account-route crash (using `req` where it was never defined).
import react from "eslint-plugin-react";

const browserGlobals = {
  window: "readonly", document: "readonly", navigator: "readonly",
  localStorage: "readonly", sessionStorage: "readonly", location: "readonly",
  fetch: "readonly", console: "readonly", setTimeout: "readonly",
  clearTimeout: "readonly", setInterval: "readonly", clearInterval: "readonly",
  alert: "readonly", confirm: "readonly", URL: "readonly",
  URLSearchParams: "readonly", FormData: "readonly", Blob: "readonly",
  FileReader: "readonly", Image: "readonly", AudioContext: "readonly",
  requestAnimationFrame: "readonly", cancelAnimationFrame: "readonly",
  IntersectionObserver: "readonly", ResizeObserver: "readonly",
  MutationObserver: "readonly", CustomEvent: "readonly", Event: "readonly",
  KeyboardEvent: "readonly", getComputedStyle: "readonly",
  matchMedia: "readonly", history: "readonly", crypto: "readonly",
  Notification: "readonly", caches: "readonly", self: "readonly",
  AbortSignal: "readonly", global: "readonly",
  Headers: "readonly", Request: "readonly", Response: "readonly",
};
const nodeGlobals = {
  process: "readonly", Buffer: "readonly", console: "readonly",
  setTimeout: "readonly", clearTimeout: "readonly", setInterval: "readonly",
  clearInterval: "readonly", fetch: "readonly", URL: "readonly",
  URLSearchParams: "readonly", Headers: "readonly", Request: "readonly",
  Response: "readonly", crypto: "readonly", __dirname: "readonly",
  __filename: "readonly", module: "readonly", require: "readonly",
};

export default [
  {
    files: ["app/**/*.js", "components/**/*.js", "lib/**/*.js", "models/**/*.js", "middleware.js"],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: "module",
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: { ...browserGlobals, ...nodeGlobals },
    },
    plugins: { react },
    rules: {
      "no-undef": "error",
      "react/jsx-uses-vars": "error",
      "no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
    },
  },
  {
    files: ["tests/**/*.mjs", "scripts/**/*.js"],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: "module",
      globals: nodeGlobals,
    },
    rules: {
      "no-undef": "error",
      "no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
    },
  },
];
