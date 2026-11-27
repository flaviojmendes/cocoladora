/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'primary': '#8A4519',
        'primary-dark': '#663110',
        'primary-light': '#B35D27',
        'secondary': '#1F2120',
        'secondary-light': '#555854',
        'background': '#FAF8F2',
        'background-dark': '#E6E2D6',
        'paper': '#EFECE2',
        'paper-deep': '#DDD8CA',
        'ink': '#1F2120',
        'tile-teal': '#1D5B57',
        'tile-teal-dark': '#133F3C',
        'chrome': '#D4D2C9',
        'chrome-dark': '#9B988E',
        'occupied': '#B92924',
        'vacant': '#177A4D',
        'espresso': '#1F2120',
        'espresso-soft': '#262826',
        'espresso-card': '#2E312E',
        'gold': '#D99B29',
        'gold-soft': '#F3C86A',
      },
      fontFamily: {
        'brand': ['"Chicle"', 'cursive', 'sans-serif'],
        'display': ['"Fraunces"', 'Georgia', 'serif'],
        'primary': ['"Fraunces"', 'Georgia', 'serif'],
        'secondary': ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        'body': ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        'typewriter': ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
        'write': ['"Fraunces"', 'serif'],
      },
      transitionTimingFunction: {
        'agency': 'cubic-bezier(0.32, 0.72, 0, 1)',
        'spring': 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};
