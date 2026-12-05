/** @type {import('tailwindcss').Config} */
import forms from '@tailwindcss/forms';
import containerQueries from '@tailwindcss/container-queries';

export default {
  darkMode: ['selector', '[data-findit-theme="dark"]'],
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        'canvas-white': 'var(--bg-surface-elevated)',
        'canvas-grey': 'var(--bg-app)',
        'surface-muted': 'var(--bg-muted)',
        neo: 'var(--border-neo)',
        'border-subtle': 'var(--border-subtle)',
        'border-strong': 'var(--border-strong)',
        'brand-orange': '#F97316',
        'brand-orange-hover': '#EA580C',
        'brand-orange-tint': '#FFF7ED',
        'brand-orange-soft': '#FFEDD5',
        'brand-orange-dark': '#C2410C',
        'text-primary': 'var(--text-primary)',
        'text-body': 'var(--text-secondary)',
        'text-muted': 'var(--text-muted)',
        'status-success-bg': '#ECFDF5',
        'status-success-text': '#065F46',
        'status-warning-bg': '#FFFBEB',
        'status-warning-text': '#92400E',
        'status-danger-bg': '#FFF1F2',
        'status-danger-text': '#9F1239',
      },
      fontFamily: {
        heading: ['Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        'neo-1': '2px 2px 0px 0px var(--neo-shadow)',
        'neo-2': '3px 3px 0px 0px var(--neo-shadow)',
        'neo-3': '4px 4px 0px 0px var(--neo-shadow)',
        'neo-4': '6px 6px 0px 0px var(--neo-shadow)',
        'neo-orange': '4px 4px 0px 0px var(--neo-shadow-accent)',
      },
    },
  },
  plugins: [forms, containerQueries],
};
