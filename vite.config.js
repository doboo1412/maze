import { defineConfig } from 'vite';
export default defineConfig({
  base: '/maze/',
  server: {
    host: '0.0.0.0',
    port: 5175,
    strictPort: true,
  },
});
