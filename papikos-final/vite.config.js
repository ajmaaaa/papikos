import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import laravel from 'laravel-vite-plugin';

export default defineConfig({
  plugins: [
    laravel({ input: ['src/main.jsx'], refresh: ['resources/views/**', 'routes/**'] }),
    react(),
    tailwindcss(),
  ],
  server: {
    port: 3000,
    host: true,
  }
});
