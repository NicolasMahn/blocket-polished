import { defineConfig } from 'vite';

export default defineConfig({
  // The deployed page only accepts files from its own address, so nothing may be inlined.
  build: {
    assetsInlineLimit: 0,
    ...(process.env.COVERAGE && { sourcemap: true, minify: false }),
  },
});
