/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Orbitron', 'sans-serif'],
        body: ['Rajdhani', 'sans-serif']
      },
      colors: {
        app: {
          base: '#060816',
          panel: '#0d1329',
          line: '#1e2957',
          glow: '#20d3ff',
          pink: '#ff4fd8',
          mint: '#59f7c0',
          text: '#eaf2ff',
          muted: '#89a2d9'
        }
      },
      boxShadow: {
        glass: '0 20px 60px rgba(0, 0, 0, 0.45)',
        neon: '0 0 0 1px rgba(32, 211, 255, 0.18), 0 0 30px rgba(32, 211, 255, 0.15)',
        pink: '0 0 24px rgba(255, 79, 216, 0.2)'
      },
      backgroundImage: {
        'hero-grid':
          'linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)',
        aurora:
          'radial-gradient(circle at top left, rgba(32,211,255,0.22), transparent 35%), radial-gradient(circle at top right, rgba(255,79,216,0.18), transparent 30%), radial-gradient(circle at bottom center, rgba(89,247,192,0.14), transparent 28%)'
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
        pulseSoft: 'pulseSoft 3s ease-in-out infinite'
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' }
        },
        pulseSoft: {
          '0%, 100%': { opacity: 0.65 },
          '50%': { opacity: 1 }
        }
      }
    }
  },
  plugins: []
};
