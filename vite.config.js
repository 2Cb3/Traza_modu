import { defineConfig } from 'vite';

// Fase 1: todavía no hay módulos. Vite sirve y compila `legacy/traza.html` tal cual está,
// para que `npm run dev` y `npm run build` existan y funcionen desde ya.
// En el servidor de desarrollo la página queda en /traza.html.
// El resultado de la compilación va a `dist/`. La estructura modular llega en la fase 2.
export default defineConfig({
  root: 'legacy',
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    rollupOptions: { input: 'legacy/traza.html' }
  }
});
