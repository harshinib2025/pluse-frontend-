/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#172033',
        muted: '#778196',
        brand: '#6558d3',
        canvas: '#f6f7fb'
      },
      boxShadow: {
        card: '0 12px 35px rgba(32, 40, 75, 0.06)'
      }
    }
  },
  plugins: []
};
