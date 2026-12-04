import type { Config } from "tailwindcss";

// MediChannel palette. The named colours are the approved values.
// The brand-* and accent-* scales keep existing class names working across every page.
// Shades marked "derived" are not in the approved palette. They are tints and hover states
// built from the approved colours.
const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        /* Approved palette, by name */
        navy: "#0B2E6F",      // Primary: headings, dark bands
        teal: "#00AFA9",      // Accent: status dots, decorative highlights
        "deep-teal": "#006F83", // Secondary: primary buttons, links
        sky: "#38BDF8",       // Highlight: focus rings, small emphasis
        soft: "#EAF6FF",      // Soft background: tints, hover panels
        page: "#F8FAFC",      // Page background
        surface: "#FFFFFF",   // Cards, headers, inputs

        /* Scales used by existing classes */
        brand: {
          50: "#EAF6FF",   // Soft background (approved)
          100: "#CFE9F7",  // Borders (derived)
          200: "#9FD6EE",  // Stronger borders (derived)
          400: "#38BDF8",  // Focus rings (approved highlight)
          600: "#006F83",  // Primary buttons, eyebrow labels (approved)
          700: "#005A6B",  // Button hover (derived)
          800: "#0A4A6E",  // Between teal and navy (derived)
          900: "#0B2E6F",  // Headings, dark bands (approved)
        },
        accent: {
          500: "#00AFA9",  // Teal dots and accents (approved)
          600: "#007E7A",  // Teal text on white, passes contrast (derived)
        },
      },
    },
  },
  plugins: [],
};

export default config;