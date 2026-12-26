/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        espresso: '#27170F',
        coffee: '#160F0B',
        cream: '#F5EBDD',
        caramel: '#BD8755',
        warmwhite: '#FFF9F0',
        mutedgrey: '#A49A8D',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      backgroundImage: {
        'radial-espresso': 'radial-gradient(circle at 50% 35%, #2f1b12 0%, #160F0B 72%)',
      },
    },
  },
  plugins: [],
};
