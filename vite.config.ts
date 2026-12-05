import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react()],
  build: {
    sourcemap: false,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name(moduleId) {
                if (moduleId.includes('node_modules')) {
                  if (moduleId.includes('framer-motion') || moduleId.includes('motion-')) {
                    return 'vendor-motion';
                  }
                  if (moduleId.includes('gsap') || moduleId.includes('lenis')) {
                    return 'vendor-scroll';
                  }
                  if (moduleId.includes('react-dom') || moduleId.includes('react')) {
                    return 'vendor-react';
                  }
                  return 'vendor-misc';
                }
                return null;
              },
            },
          ],
        },
      },
    },
  },
})
