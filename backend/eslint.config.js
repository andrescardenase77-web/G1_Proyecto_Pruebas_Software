// Configuración base recomendada de ESLint para JavaScript y TypeScript
const js = require('@eslint/js');
const tseslint = require('typescript-eslint');

const archivos = ['src/**/*.ts', 'tests/**/*.ts', 'prisma/**/*.ts'];

module.exports = [
    { ignores: ['dist/**', 'coverage/**'] },
    // 1. Extender las reglas recomendadas por ESLint (y su adaptación a TypeScript)
    { files: archivos, ...js.configs.recommended },
    ...tseslint.configs.recommended.map((config) => ({ ...config, files: archivos })),
    {
        files: archivos,
        rules: {
            // 2. Obligatorio usar punto y coma al final de cada sentencia
            semi: ['error', 'always'],
            // 3. Obligatorio usar comillas simples en las cadenas de texto
            quotes: ['error', 'single'],
            // 4. Prohibir el uso de 'var' fomentando let o const para respetar el scope de bloque
            'no-var': ['error'],
            // 5. Exigir 'const' para variables que no se reasignan después de su declaración
            'prefer-const': ['error'],
            // 6. Obligatorio usar igualdad estricta (=== y !==) en lugar de débil (== y !=)
            eqeqeq: ['error', 'always'],
            // 7. Exigir el uso de llaves {} en todas las estructuras de control (if, else, etc.)
            curly: ['error', 'all'],
            // 8. Prohibir espacios en blanco innecesarios al final de cada línea
            'no-trailing-spaces': ['error'],
            // 9. Prohibir importaciones duplicadas desde un mismo módulo
            'no-duplicate-imports': ['error'],
            // 10. Advertir sobre el uso de console.log, permitiendo únicamente advertencias y errores
            'no-console': ['warn', { allow: ['warn', 'error'] }]
        }
    }
];
