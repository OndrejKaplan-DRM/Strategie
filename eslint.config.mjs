// Jen kontrola chyb (nedefinované a nepoužité symboly), úpravu vzhledu dělá Prettier: npx eslint@9 src tools test
const g = (l) => Object.fromEntries(l.split(' ').map((k) => [k, 'readonly']));
const browser = g(
  'window document navigator location localStorage indexedDB performance requestAnimationFrame setTimeout clearTimeout setInterval clearInterval addEventListener removeEventListener matchMedia innerWidth innerHeight devicePixelRatio fetch XMLHttpRequest Blob URL atob btoa createImageBitmap OffscreenCanvas AudioContext OfflineAudioContext DOMException TextDecoder console structuredClone getComputedStyle MutationObserver Image Audio Event KeyboardEvent __DEV__ __BUILD__ __VERSION__ getSelection'
);
export default [
  { ignores: ['dist', 'out', 'node_modules', 'src/data/fit.js', 'src/data/vs.js', 'tools/mereni'] },
  {
    files: ['src/**/*.js'],
    languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: browser },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }],
      'no-redeclare': 'error',
      'no-dupe-keys': 'error',
      'no-unreachable': 'error',
      'no-const-assign': 'error',
    },
  },
  {
    files: ['tools/**/*.mjs', 'test/**/*.mjs'],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: 'module',
      globals: { ...browser, ...g('process Buffer app __B DOTAZY WebGL2RenderingContext') },
    },
    rules: { 'no-undef': 'error', 'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }] },
  },
];
