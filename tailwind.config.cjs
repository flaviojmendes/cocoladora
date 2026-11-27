/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'primary': '#8c5429',
        'primary-dark': '#693a20',
        'primary-light': '#b56d37',
        'secondary': '#231d19',
        'secondary-light': '#574a40',
        'background': '#fcf9ea',
        'background-dark': '#f2ebd6',
        'espresso': '#1c1714',
        'espresso-soft': '#261f1a',
        'espresso-card': '#2e2620',
        'gold': '#d99b38',
        'gold-soft': '#f0c475',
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
