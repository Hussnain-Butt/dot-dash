import { defineConfig } from 'vitest/config'

// Vite configuration for Dot-Dash.
// base is set to /dot-dash/ for GitHub Pages hosting.
// Vitest projects split the test suite by environment:
//   - tests/morse/**  → node (no DOM, pure logic)
//   - tests/ui/**     → jsdom (DOM-touching adapter)
export default defineConfig({
  base: '/dot-dash/',
  test: {
    projects: [
      {
        test: {
          name: 'morse',
          include: ['tests/morse/**/*.test.ts'],
          environment: 'node',
        },
      },
      {
        test: {
          name: 'ui',
          include: [
            'tests/ui/**/*.test.ts',
            'tests/speech/**/*.test.ts',
            'tests/storage/**/*.test.ts',
            'tests/words/**/*.test.ts',
          ],
          environment: 'jsdom',
        },
      },
    ],
  },
})
