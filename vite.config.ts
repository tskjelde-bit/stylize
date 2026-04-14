import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

// https://vite.dev/config/
export default defineConfig({
  plugins: [svelte(), tailwindcss()],
  resolve: {
    alias: {
      $lib: fileURLToPath(new URL('./src/lib', import.meta.url)),
    },
    // Svelte 5 `mount()` is only shipped from the browser entry; vitest's default node
    // resolution pulls `svelte/index-server` which throws `lifecycle_function_unavailable`
    // in component-mount tests. Forcing the `browser` export condition makes Svelte
    // components + mount() / flushSync() work under jsdom. Logic-only tests are unaffected.
    conditions: ['browser'],
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
    passWithNoTests: true,
  },
});
