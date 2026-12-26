/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Clash Display"', 'sans-serif'],
        sans: ['"Clash Display"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
      colors: {
        obsidian: '#0A0A0A',
        charcoal: '#1A1A1A',
        hairline: '#262626',
        borderSubtle: '#2A2A2A',
        muted: '#888888',
        silver: '#A3A3A3',
        offwhite: '#F5F5F5',
      },
      letterSpacing: {
        editorial: '-0.03em',
        widestEditorial: '0.2em',
      },
    },
  },
  plugins: [],
};
