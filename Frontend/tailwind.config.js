// tailwind.config.js

// Theme-aware colour from a CSS variable that still supports opacity modifiers (bg-accent/20).
const tok = (v) => `color-mix(in srgb, var(${v}) calc(<alpha-value> * 100%), transparent)`;
module.exports = {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      // Design tokens (src/design/tokens.css) — use these instead of raw colours.
      // Theme-aware: every theme in design/themes.css overrides the CSS variables.
      colors: {
        page: tok("--bg-primary"),
        "page-alt": tok("--bg-secondary"),
        surface: tok("--card-bg"),
        ink: tok("--text-primary"),
        "ink-muted": tok("--text-secondary"),
        accent: tok("--accent"),
        "accent-soft": tok("--accent-soft"),
        line: tok("--border-soft"),
        success: tok("--success"),
        warning: tok("--warning"),
        danger: tok("--danger"),
        info: tok("--info"),
        "on-accent": tok("--on-accent"),
        scrim: tok("--scrim"),
      },
      // Role names (not sm/md/lg) so Tailwind's built-in rounded-*/shadow-* keep their values.
      borderRadius: {
        control: "var(--radius-md)",   // buttons, inputs, chips
        card: "var(--radius-lg)",      // cards, images
        sheet: "var(--radius-xl)",     // bottom sheets, dialogs
      },
      boxShadow: {
        subtle: "var(--shadow-sm)",
        card: "var(--shadow-md)",
        raised: "var(--shadow-lg)",    // sheets, sticky bars, toasts
      },
      minHeight: { tap: "var(--tap-min)" },
      minWidth: { tap: "var(--tap-min)" },
      zIndex: {
        sticky: "var(--z-sticky)",
        nav: "var(--z-nav)",
        sheet: "var(--z-sheet)",
        toast: "var(--z-toast)",
      },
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
