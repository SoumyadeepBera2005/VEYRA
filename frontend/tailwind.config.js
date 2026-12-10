/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        primary: '#2563EB',
        ink: '#0F172A',
        surface: '#F8FAFC',
        success: '#16A34A',
        warning: '#F59E0B',
      },
    },
  },
  plugins: [],
};
