/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        cocoa: {
          DEFAULT: '#4B291C',
          dark: '#381D13',
          light: '#6D3E2C',
        },
        cream: {
          DEFAULT: '#FFF7EA',
          soft: '#FFFCF7',
          deep: '#F5E7D0',
        },
        bakery: {
          orange: '#E98A32',
          'orange-dark': '#D07320',
          gold: '#E6B75A',
          charcoal: '#29231F',
        },
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 20px rgba(75, 41, 28, 0.06)',
        card: '0 8px 28px rgba(75, 41, 28, 0.09)',
      },
    },
  },
  plugins: [],
};
