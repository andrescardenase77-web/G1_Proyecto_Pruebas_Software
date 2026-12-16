import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Solo pruebas de componentes (src); las de Playwright están en tests
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.tsx'],
    coverage: { include: ['src/componentes/**/*.tsx', 'src/paginas/Ingresar.tsx'] }
  }
});
