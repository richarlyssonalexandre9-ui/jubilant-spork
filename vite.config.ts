import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Caminhos relativos: o build funciona servido de qualquer subpasta (ex.: GitHub Pages).
  base: './',
  // three.js sozinho tem ~500 kB minificado; o aviso padrão não ajuda aqui.
  build: { chunkSizeWarningLimit: 1000 },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
