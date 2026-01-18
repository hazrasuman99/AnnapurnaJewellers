// tailwind.config.js
module.exports = {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      backgroundImage: {
        "login-bg": "url('/images/login-bg.jpg')",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: 0 },
          "100%": { opacity: 1 },
        },
        fadeInOut: {
          "0%, 100%": { opacity: "0" },
          "10%, 90%": { opacity: "1" },
        },
        heartbeat: {
          "0%, 100%": { transform: "scale(1)" },
          "25%": { transform: "scale(1.2)" },
          "50%": { transform: "scale(0.95)" },
          "75%": { transform: "scale(1.05)" },
        },
        pingonce: {
          "0%": { transform: "scale(1)", opacity: "1" },
          "50%": { transform: "scale(1.3)", opacity: "0.75" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        scaleIn: {
          "0%": {
            opacity: 0,
            transform: "scale(0.95)",
          },
          "100%": {
            opacity: 1,
            transform: "scale(1)",
          },
        },
      },
      animation: {
        "fade-in": "fadeIn 0.3s ease-out",
        "fade-in-out": "fadeInOut 2.5s ease-in-out", // For toast
        "scale-in": "scaleIn 0.25s ease-out", // For modal
        "heart-beat": "heartbeat 0.6s ease-in-out",
        "ping-once": "pingonce 0.4s ease-out",
      },
    },
  },
  plugins: [],
};
