/** @type {import('tailwindcss').Config} */

module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    g: ({ theme }) => theme("spacing"),
    extend: {
      maxHeight: {
        "screen-1/2": "50vh",
        "screen-3/4": "75vh",
      },
      colors: {
        background: "rgb(var(--color-background) / <alpha-value>)",
        surface: "rgb(var(--color-surface) / <alpha-value>)",
        foreground: "rgb(var(--color-foreground) / <alpha-value>)",
        muted: "rgb(var(--color-muted) / <alpha-value>)",
        border: "rgb(var(--color-border) / <alpha-value>)",
        primary: "rgb(var(--color-primary) / <alpha-value>)",
        "on-primary": "rgb(var(--color-on-primary) / <alpha-value>)",
        accent: "rgb(var(--color-accent) / <alpha-value>)",
        highlight: "rgb(var(--color-highlight) / <alpha-value>)",
        "highlight-surface":
          "rgb(var(--color-highlight-surface) / <alpha-value>)",
        "highlight-foreground":
          "rgb(var(--color-highlight-foreground) / <alpha-value>)",
        danger: "rgb(var(--color-danger) / <alpha-value>)",
        "on-danger": "rgb(var(--color-on-danger) / <alpha-value>)",

        // Legacy palette retained for unmigrated screens.
        secondary: "#BFD3C1",
        tertiary: "#FFE5D4",
        quaternary: "#FFCAD4",
        black: "#15140F",
        acapulco: {
          50: "#f4f9f7",
          100: "#daede5",
          200: "#b5dacb",
          300: "#89bfac",
          400: "#68a691",
          500: "#468671",
          600: "#366b5b",
          700: "#2e574b",
          800: "#28473e",
          900: "#253c35",
          950: "#11221e",
        },
        gray: {
          50: "#f7f8f7",
          100: "#eef0f0",
          200: "#dadddc",
          300: "#a7aeac",
          400: "#949c99",
          500: "#77807e",
          600: "#606967",
          700: "#4f5553",
          800: "#434947",
          900: "#3b3f3e",
          950: "#272a29",
        },
      },
      fontSize: {
        xs: ["12px", { lineHeight: "16px" }],
        sm: ["14px", { lineHeight: "20px" }],
        base: ["16px", { lineHeight: "24px" }],
        lg: ["18px", { lineHeight: "24px" }],
        xl: ["20px", { lineHeight: "28px" }],
        "2xl": ["24px", { lineHeight: "30px" }],
        "3xl": ["30px", { lineHeight: "36px" }],
        "4xl": ["36px", { lineHeight: "42px" }],
        "5xl": ["48px", { lineHeight: "52px" }],
        "ds-display": ["38px", { lineHeight: "42px", letterSpacing: "-0.03em" }],
        "ds-title": ["32px", { lineHeight: "36px", letterSpacing: "-0.03em" }],
        "ds-heading": ["26px", { lineHeight: "30px", letterSpacing: "-0.025em" }],
        "ds-subheading": [
          "22px",
          { lineHeight: "26px", letterSpacing: "-0.02em" },
        ],
        "ds-headline": ["18px", { lineHeight: "24px" }],
        "ds-body": ["16px", { lineHeight: "24px" }],
        "ds-caption": ["14px", { lineHeight: "20px" }],
        "ds-footnote": ["12px", { lineHeight: "16px" }],
      },
      gridTemplateColumns: {
        dashboard: "270px 1fr",
      },
      gridTemplateRows: {
        dashboard: "100vh",
      },
    },
    fontFamily: {
      body: ["DMSans-Regular"],
      display: ["Fraunces-Bold"],
      "body-bold": ["DMSans-Bold"],
    },
  },
  darkMode: "class",
  plugins: [require("tailwindcss-animate")],
};
