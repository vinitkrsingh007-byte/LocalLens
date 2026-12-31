/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
        display: [
          '"Plus Jakarta Sans"',
          'Inter',
          'ui-sans-serif',
          'system-ui',
          'sans-serif',
        ],
      },
      colors: {
        // Primary: Forest Green #123D32
        brand: {
          50: '#EEF5F2',
          100: '#D8E8E2',
          200: '#B3D1C6',
          300: '#82B09F',
          400: '#4F8975',
          500: '#276552',
          600: '#123D32',
          700: '#0E3128',
          800: '#0B2720',
          900: '#081D18',
        },
        // Secondary: Fresh Lime #B7E36B
        limeaccent: {
          50: '#F6FCE9',
          100: '#EBF8CC',
          200: '#D7F09D',
          300: '#B7E36B',
          400: '#9CD145',
          500: '#7FB429',
        },
        // Neutral surfaces & typography
        ivory: '#F7F7F0',
        charcoal: '#252B29',
        muted: '#737B76',
      },
      boxShadow: {
        soft: '0 2px 6px rgba(18, 61, 50, 0.04), 0 12px 32px rgba(18, 61, 50, 0.06)',
        card: '0 1px 2px rgba(18, 61, 50, 0.04), 0 0 0 1px rgba(18, 61, 50, 0.04)',
        'card-hover': '0 14px 36px rgba(18, 61, 50, 0.10), 0 3px 8px rgba(18, 61, 50, 0.04)',
        elevated: '0 22px 52px -14px rgba(18, 61, 50, 0.16)',
      },
    },
  },
  plugins: [],
};
