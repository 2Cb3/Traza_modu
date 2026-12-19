import { defineConfig } from 'vitest/config';

// Configuración de las pruebas. Es independiente de vite.config.js (que sirve y compila el HTML original).
// Se usa el entorno «node»: el motor se ejecuta sin DOM y la página completa se monta a mano con jsdom
// (ver tests/helpers/traza.js), para controlar qué script se carga y con qué simulaciones.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    testTimeout: 30000
  }
});
