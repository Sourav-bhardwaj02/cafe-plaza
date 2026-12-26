/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        espresso: 'rgb(var(--bg-espresso) / <alpha-value>)',
        coffee: 'rgb(var(--bg-coffee) / <alpha-value>)',
        cream: 'rgb(var(--fg-cream) / <alpha-value>)',
        caramel: 'rgb(var(--accent-caramel) / <alpha-value>)',
        warmwhite: 'rgb(var(--fg-warmwhite) / <alpha-value>)',
        mutedgrey: 'rgb(var(--fg-muted) / <alpha-value>)',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      backgroundImage: {
        'radial-espresso': 'radial-gradient(circle at 50% 35%, rgb(var(--bg-espresso)) 0%, rgb(var(--bg-coffee)) 72%)',
      },
    },
  },
  plugins: [],
};
