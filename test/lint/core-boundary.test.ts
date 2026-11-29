import { fileURLToPath } from 'node:url';
import { ESLint, type Linter } from 'eslint';
import { beforeAll, describe, expect, it } from 'vitest';

const repoRoot = fileURLToPath(new URL('../..', import.meta.url));
// Probe paths only: lintText never writes these files and they don't exist.
const CORE_PROBE = 'src/core/__boundary_probe__.ts';
const APP_PROBE = 'src/app/__probe__.ts';

let eslint: ESLint;

beforeAll(() => {
  eslint = new ESLint({ cwd: repoRoot });
});

async function lintMessages(code: string, filePath: string): Promise<Linter.LintMessage[]> {
  const [result] = await eslint.lintText(code, { filePath });
  if (!result) throw new Error('ESLint returned no result');
  return result.messages;
}

async function boundaryRules(code: string, filePath: string): Promise<(string | null)[]> {
  const messages = await lintMessages(code, filePath);
  return messages
    .filter((m) => m.severity === 2 && m.ruleId?.startsWith('no-restricted-') === true)
    .map((m) => m.ruleId);
}

describe('src/core boundary rule', () => {
  it.each([
    ["import L from 'leaflet';\nexport default L;\n", 'no-restricted-imports'],
    [
      "import { createClient } from '@supabase/supabase-js';\nexport default createClient;\n",
      'no-restricted-imports',
    ],
    ["import http from 'node:http';\nexport default http;\n", 'no-restricted-imports'],
    ["import React from 'react';\nexport default React;\n", 'no-restricted-imports'],
    ["import { x } from '../app/thing.ts';\nexport default x;\n", 'no-restricted-imports'],
    ["export const r = fetch('https://example.com');\n", 'no-restricted-globals'],
    ['export const b = document.body;\n', 'no-restricted-globals'],
    ['export const n = Math.random();\n', 'no-restricted-properties'],
  ])('flags %j in src/core', async (code, rule) => {
    expect(await boundaryRules(code, CORE_PROBE)).toContain(rule);
  });

  it('explains the purity rule in the message', async () => {
    const messages = await lintMessages(
      "import L from 'leaflet';\nexport default L;\n",
      CORE_PROBE,
    );
    expect(messages.map((m) => m.message).join('\n')).toContain('src/core must stay pure');
  });

  it('tells Math.random users to inject an RNG', async () => {
    const messages = await lintMessages('export const n = Math.random();\n', CORE_PROBE);
    expect(messages.map((m) => m.message).join('\n')).toContain('use the injected RNG');
  });

  it('does not apply outside src/core', async () => {
    const code = "import L from 'leaflet';\nexport default L;\n";
    expect(await boundaryRules(code, APP_PROBE)).toEqual([]);
  });

  it('accepts pure core code', async () => {
    expect(await lintMessages('export const answer = 42;\n', CORE_PROBE)).toEqual([]);
  });
});
