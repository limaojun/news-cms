import type { Config } from 'tailwindcss';
import typography from '@tailwindcss/typography';

const config: Config = {
  darkMode: 'class',
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Hard-coded base values — CSS variables override these at runtime for dark mode
        // Tailwind needs actual color values (not var()) to generate utility classes correctly
        accent:          '#B91C1C',
        'accent-dark':   '#991B1B',
        ink:             '#111111',
        'ink-secondary': '#3D3D3A',
        'ink-muted':     '#6B6B63',
        paper:           '#FAFAF9',
        paper2:          '#F4F2EE',
        border:          '#E5E5E0',
        'admin-sidebar': '#1C1C1A',
        'admin-bg':      '#F4F4F1',
      },
      fontFamily: {
        serif:   ['var(--font-noto-serif)', 'Georgia', 'serif'],
        display: ['var(--font-playfair)', 'Georgia', 'serif'],
        sans:    ['var(--font-noto-sans)', 'system-ui', 'sans-serif'],
      },
      // Original typography config — preserved exactly
      typography: {
        news: {
          css: {
            '--tw-prose-body':          '#1A1A1A',
            '--tw-prose-headings':      '#111111',
            '--tw-prose-links':         '#B91C1C',
            '--tw-prose-bold':          '#111111',
            '--tw-prose-quotes':        '#3D3D3A',
            '--tw-prose-quote-borders': '#B91C1C',
            '--tw-prose-hr':            '#E5E5E0',
            fontSize:   '18px',
            lineHeight: '1.9',
            maxWidth:   'none',
            'font-family': 'var(--font-noto-serif)',
            p:            { marginTop: '1.4em', marginBottom: '1.4em' },
            'h2, h3':     { fontFamily: 'var(--font-noto-serif)', letterSpacing: '-0.01em' },
            img:          { borderRadius: '4px' },
            blockquote: {
              fontStyle:       'normal',
              borderLeftWidth: '3px',
              paddingLeft:     '1.25em',
            },
          },
        },
      },
    },
  },
  plugins: [typography],
};

export default config;
