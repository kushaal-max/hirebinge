import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-dejavu-condensed)", "DejaVu Sans Condensed", "sans-serif"],
        dejavu: ["var(--font-dejavu-sans)", "DejaVu Sans", "sans-serif"],
      },
      colors: {
        surface: {
          DEFAULT: "#FFFFFF",
          muted: "#F2F2F2",
          subtle: "#E8E8E8",
        },
        ink: {
          DEFAULT: "#000000",
          secondary: "#262626",
          muted: "#525252",
        },
      },
      borderRadius: {
        card: "1.125rem",
      },
    },
  },
  plugins: [],
};

export default config;
