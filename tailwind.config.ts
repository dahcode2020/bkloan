import type { Config } from 'tailwindcss';

// JavaScript/PostCSS compiler: no Oxide or Lightning CSS native addon in Bolt.
// Keep the original Tailwind 4 design tokens while compiling the existing classes.
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        bebas: ['Bebas Neue', 'sans-serif'],
        inter: ['Inter', 'sans-serif'],
        sans: ['Inter', 'sans-serif'],
      },
      opacity: Object.fromEntries(Array.from({ length: 101 }, (_, value) => [String(value), String(value / 100)])),
      transitionDuration: { 350: '350ms' },
      borderRadius: { xs: '0.125rem', sm: '0.25rem' },
      boxShadow: {
        sm: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
      },
      colors: {
        red: { 700: '#bf000f' },
        orange: { 200: '#ffd7a8' },
      },
    },
  },
  plugins: [],
};
export default config;
