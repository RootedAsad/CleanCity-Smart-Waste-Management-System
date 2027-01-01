/** Design tokens (fallback values from the CleanCity brief; replace with design.md tokens when available). */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#15803D', dark: '#166534', light: '#DCFCE7', teal: '#0F766E', tealLight: '#CCFBF1' },
        page: '#F8FAFC',
        surface: '#FFFFFF',
        heading: '#0F172A',
        body: '#475569',
        line: '#E2E8F0',
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
      boxShadow: { card: '0 1px 2px rgba(15,23,42,.05), 0 4px 16px rgba(15,23,42,.06)' },
    },
  },
  plugins: [],
};
