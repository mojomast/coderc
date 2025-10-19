/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        'retro-green': '#00FF00',
        'retro-amber': '#FFBF00',
        'retro-blue': '#0080FF',
        'crt-black': '#0a0a0a',
        'crt-glow': '#00ff0088',
      },
      fontFamily: {
        'mono': ['var(--font-mono)', 'Courier New', 'monospace'],
        'retro': ['Press Start 2P', 'monospace']
      },
      animation: {
        'scanline': 'scanline 8s linear infinite',
        'flicker': 'flicker 0.15s infinite',
        'crt-pulse': 'crt-pulse 2s ease-in-out infinite'
      },
      keyframes: {
        scanline: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100%)' }
        },
        flicker: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.98' }
        },
        'crt-pulse': {
          '0%, 100%': { boxShadow: '0 0 10px #00ff0044' },
          '50%': { boxShadow: '0 0 20px #00ff0088' }
        }
      }
    },
  },
  plugins: [],
}
