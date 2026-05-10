import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        bg: {
          base: "#0a0e14",
          panel: "#0f1419",
          elevated: "#151b23",
        },
        border: {
          subtle: "#1f2933",
        },
        text: {
          primary: "#e6edf3",
          secondary: "#7d8590",
        },
        accent: {
          green: "#3fb950",
          red: "#f85149",
          amber: "#d29922",
          cyan: "#39d0d8",
          violet: "#a371f7",
        },
      },
      fontFamily: {
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
