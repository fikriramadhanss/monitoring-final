/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'sans-serif'],
        body: ['"DM Sans"', 'sans-serif'],
      },
      colors: {
        darknavy: '#0B1220',
        bone: '#F7F5F0',
        gold: {
          DEFAULT: '#C9A227',
          hover: '#B59120',
          active: '#A3811B',
        },
        navyText: '#151A24',
        paleText: '#F3F1EA',
        mutedText: '#8B93A7',
        boneBorder: '#E4E1D8',
        navyBorder: '#1F2733',
        errorBrick: '#B3453D',

        navy: {
          50:  '#EEF1F5',
          100: '#D5DCE8',
          200: '#ABBACF',
          300: '#7D96B6',
          400: '#537299',
          500: '#2E5080',
          600: '#1D3A66',
          700: '#132848',
          800: '#0D2137',
          900: '#081526',
        },
        amber: {
          400: '#FCD34D',
          500: '#F59E0B',
          600: '#D97706',
        },
        status: {
          green:  '#16A34A',
          greenBg: '#DCFCE7',
          yellow: '#CA8A04',
          yellowBg: '#FEF9C3',
          red:    '#DC2626',
          redBg:  '#FEE2E2',
          blue:   '#2563EB',
          blueBg: '#DBEAFE',
        },
        surface: {
          bg:     '#F8F9FB',
          card:   '#FFFFFF',
          border: '#E4E7EC',
          muted:  '#6B7280',
        },
      },
      transitionTimingFunction: { DEFAULT: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      boxShadow: {
        card: '0 1px 3px rgba(0,0,0,0.07), 0 1px 2px rgba(0,0,0,0.04)',
        'card-hover': '0 4px 12px rgba(0,0,0,0.10), 0 2px 4px rgba(0,0,0,0.06)',
        sidebar: '2px 0 8px rgba(0,0,0,0.12)',
      },
      borderRadius: {
        DEFAULT: '6px',
        lg: '10px',
        xl: '14px',
      },
    },
  },
  plugins: [],
}
