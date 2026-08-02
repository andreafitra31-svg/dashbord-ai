/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        clinical: {
          950: '#08131A',
          900: '#0C1D26',
          800: '#122B38',
          700: '#1A3D4D',
          600: '#245166',
          500: '#2F6B84',
        },
        vital: {
          400: '#5EE6C9',
          500: '#2BD9B9',
          600: '#17B79B',
        },
        signal: {
          amber: '#F0A93E',
          coral: '#F0704A',
          rose: '#E85C7B',
        },
        paper: {
          50: '#F7F9F9',
          100: '#EEF2F2',
          200: '#E2E8E9',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        body: ['"Inter"', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
      boxShadow: {
        glass: '0 8px 32px rgba(8, 19, 26, 0.24)',
      },
      backdropBlur: {
        xs: '2px',
      },
      keyframes: {
        'fade-up': { '0%': { opacity: '0', transform: 'translateY(8px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        'pulse-ring': { '0%': { boxShadow: '0 0 0 0 rgba(43, 217, 185, 0.4)' }, '100%': { boxShadow: '0 0 0 12px rgba(43, 217, 185, 0)' } },
      },
      animation: {
        'fade-up': 'fade-up 0.4s ease-out both',
        'pulse-ring': 'pulse-ring 1.6s cubic-bezier(0.4,0,0.6,1) infinite',
      },
    },
  },
  plugins: [],
}
