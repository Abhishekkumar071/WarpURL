/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["'Plus Jakarta Sans'", "system-ui", "sans-serif"],
        display: ["'Plus Jakarta Sans'", "system-ui", "sans-serif"],
        editorial: ["'Instrument Serif'", "Georgia", "serif"],
        mono: ["'JetBrains Mono'", "monospace"],
        body: ["'Plus Jakarta Sans'", "system-ui", "sans-serif"],
      },
      colors: {
        paper: {
          50: "#FBF9F5",
          100: "#F4F0E8",
          200: "#EAE5DC",
          300: "#DDD6CA",
        },
        ink: {
          900: "#1C1917",
          700: "#44403C",
          600: "#57534E",
          500: "#78716C",
          400: "#A8A29E",
        },
        terracotta: {
          50: "#FDF1ED",
          100: "#FAE2DA",
          200: "#F3C3B4",
          500: "#D95D39",
          600: "#C24B28",
          700: "#9E3B1E",
        },
        sage: {
          50: "#EEF6F1",
          600: "#2D6A4F",
          700: "#1E4D38",
        },
        denim: {
          50: "#EFF4F8",
          600: "#1E3A5F",
        },
        // Backwards-compatible semantic alias mapped to warm terracotta
        warp: {
          50: "#FDF1ED",
          100: "#FAE2DA",
          200: "#F3C3B4",
          300: "#E89A82",
          400: "#DF7B5D",
          500: "#D95D39",
          600: "#C24B28",
          700: "#9E3B1E",
          neon: "#D95D39",
          electric: "#1E3A5F",
        },
      },
      animation: {
        "fade-up": "fade-up 0.45s cubic-bezier(0.22,1,0.36,1) both",
        "scale-in": "scale-in 0.25s cubic-bezier(0.22,1,0.36,1) both",
        "slide-down": "slide-down 0.22s cubic-bezier(0.22,1,0.36,1) both",
        shimmer: "shimmer 1.8s linear infinite",
      },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(12px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "scale-in": {
          from: { opacity: "0", transform: "scale(0.97)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        "slide-down": {
          from: { opacity: "0", transform: "translateY(-6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      boxShadow: {
        studio: "0 1px 2px rgba(28,25,23,0.04), 0 8px 24px rgba(28,25,23,0.03)",
        "studio-hover": "0 4px 12px rgba(28,25,23,0.06), 0 14px 32px rgba(28,25,23,0.04)",
        "studio-modal": "0 24px 64px rgba(28,25,23,0.14), 0 4px 16px rgba(28,25,23,0.06)",
      },
    },
  },
  plugins: [],
};
