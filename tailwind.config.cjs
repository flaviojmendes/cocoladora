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
        'secondary': '#1E1814',
        'secondary-light': '#5E5247',
        'background': '#FFFDF7',
        'background-dark': '#EDE4CE',
        'paper': '#F6F0DF',
        'paper-deep': '#EAE0C6',
        'ink': '#1E1814',
        'espresso': '#1E1814',
        'espresso-soft': '#261F1A',
        'espresso-card': '#2D241E',
        'gold': '#E0A229',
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
