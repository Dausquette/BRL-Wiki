import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Chemins relatifs : le site marche à la racine d'un domaine comme dans un sous-dossier GitHub Pages.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { chunkSizeWarningLimit: 800 },
});
