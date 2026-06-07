/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        background: "#f7f8fb",
        surface: "#ffffff",
        ink: "#172033",
        muted: "#667085",
        line: "#d8dee9",
        teal: "#007c89",
        coral: "#d95f4c",
        amber: "#c47a15",
        forest: "#2f7d57",
      },
      boxShadow: {
        soft: "0 10px 24px rgba(23, 32, 51, 0.08)",
      },
    },
  },
  plugins: [],
};
