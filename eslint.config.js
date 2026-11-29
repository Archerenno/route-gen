import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

const CORE_PURITY_MESSAGE =
  'src/core must stay pure: no DOM, network, React, Leaflet or Supabase (scope §3.1)';

const forbiddenCoreImports = [
  'react',
  'react-dom',
  'react-dom/*',
  'react-leaflet',
  'leaflet',
  'leaflet/*',
  '@supabase/*',
  'node:http',
  'http',
  'node:https',
  'https',
  'node:net',
  'net',
  'node:tls',
  'tls',
  'node:dgram',
  'dgram',
  'node:dns',
  'dns',
  'undici',
  'axios',
  'ws',
  '**/app/**',
  '../app/*',
];

const forbiddenCoreGlobals = [
  'window',
  'document',
  'navigator',
  'localStorage',
  'sessionStorage',
  'fetch',
  'XMLHttpRequest',
  'WebSocket',
  'EventSource',
];

export default defineConfig(
  {
    ignores: ['node_modules/', 'data/', 'dist/', 'coverage/', '.claude/', 'test/fixtures/lint/**'],
  },
  {
    files: ['**/*.ts', '**/*.js'],
    extends: [js.configs.recommended, tseslint.configs.recommended],
  },
  {
    files: ['src/core/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: forbiddenCoreImports.map((pattern) => ({
            group: [pattern],
            message: CORE_PURITY_MESSAGE,
          })),
        },
      ],
      'no-restricted-globals': [
        'error',
        ...forbiddenCoreGlobals.map((name) => ({ name, message: CORE_PURITY_MESSAGE })),
      ],
      'no-restricted-properties': [
        'error',
        {
          object: 'Math',
          property: 'random',
          message: 'use the injected RNG: src/core has no global randomness (scope §3.1)',
        },
      ],
    },
  },
);
