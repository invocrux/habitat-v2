/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#FFF7ED',
          100: '#FFEDD5',
          200: '#FED8AA',
          300: '#FDBB74',
          400: '#FB933C',
          500: '#F97415',
          600: '#EA5A0C',
          700: '#C2420C',
          800: '#9A3512',
          900: '#7C2E12',
          950: '#431407',
        },
        title: '#111827',
        subtitle: '#6B7280',
        inputPlaceholder: '#94A3B8',
        inputBorder: '#CBD5E1',
        inputLabel: '#334155',
      },
    },
  },
  plugins: [],
}
