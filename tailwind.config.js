/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{vue,js,ts,jsx,tsx}"],
  safelist: ["table"],
  theme: {
    extend: {
      fontSize: {
        "2xs": ["0.625rem", { lineHeight: "0.75rem" }],
      },
      fontFamily: {
        sans: [
          "Manrope",
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
          '"Apple Color Emoji"',
          '"Segoe UI Emoji"',
          '"Segoe UI Symbol"',
          '"Noto Color Emoji"',
        ],
      },
      colors: {
        main: "rgb(var(--main))",
        mainText: "rgb(var(--mainText))",
        mainHover: "rgb(var(--mainHover))",
        from: "rgb(var(--from))",
        to: "rgb(var(--to))",
      },
      borderWidth: {
        DEFAULT: "0.0625rem",
      },
      ringWidth: {
        1: "0.0625rem",
        2: "0.125rem",
      },
      backgroundImage: {
        // Gradiente diagonal (estilo "cartão").
        default:
          "linear-gradient(to bottom right, rgb(var(--from) / var(--tw-bg-opacity, 0.9)), rgb(var(--to) / var(--tw-bg-opacity, 0.9)))",
        "shadow-circle":
          "radial-gradient(circle, rgb(var(--main)), rgb(var(--main) / 0) 75%)",
        "shadow-circle-grayscale":
          "radial-gradient(circle, rgb(200 200 200), rgb(200 200 200 / 0) 75%)",
        // Brilho dos "sensores" do tablet.
        sensors:
          "radial-gradient(farthest-corner at 20% 20%, #6074bf 0, transparent 40%), radial-gradient(farthest-corner at 80% 80%, #513785 0, #24555e 20%, transparent 50%)",
      },
      boxShadow: {
        tablet:
          "inset 0 0 0 0.0625rem rgb(var(--from)), inset 0 0 0.0625rem 0.1875rem rgb(var(--main) / 0.5)",
        "tablet-grayscale":
          "inset 0 0 0 0.0625rem rgb(var(--from)), inset 0 0 0.0625rem 0.1875rem rgb(255 255 255 / 0.5)",
        sensors:
          "0 3.75rem rgb(255 255 255 / 0.05), 0 4.875rem rgb(255 255 255 / 0.05)",
        sensors2: "0 0 0.0625rem 0.0625rem rgb(255 255 255 / 0.05)",
        btn: "2.75rem 0 rgb(0 0 0 / 0.5)",
      },
      dropShadow: {
        light: "0.125rem 0.125rem 0.0625rem rgb(var(--from) / 0.25)",
        menu: "0 0 0.5rem rgb(var(--main) / 0.5)",
        white: "0 0 0.5rem rgb(255 255 255 / 0.5)",
      },
      keyframes: {
        dash: {
          "0%": { strokeDasharray: "1, 200", strokeDashoffset: "0" },
          "50%": { strokeDasharray: "89, 200", strokeDashoffset: "-35" },
          "100%": { strokeDasharray: "89, 200", strokeDashoffset: "-124" },
        },
        progress: {
          "0%": { width: "100%" },
          "100%": { width: "0%" },
        },
        rotate: {
          "100%": { transform: "rotate(360deg)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
      },
      animation: {
        dash: "dash 1.75s ease-in-out infinite",
        progress: "progress var(--timeout, 5s) linear",
        rotate: "rotate 1.5s linear infinite",
        "fade-in": "fade-in 0.2s ease",
      },
    },
  },
  plugins: [],
};
