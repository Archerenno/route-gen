import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const workflow = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');

describe('CI workflow', () => {
  it('installs, lints and tests', () => {
    expect(workflow).toContain('npm ci');
    expect(workflow).toContain('npm run lint');
    expect(workflow).toContain('npm test');
  });

  it('runs on push and pull_request', () => {
    expect(workflow).toMatch(/^\s+push:/m);
    expect(workflow).toMatch(/^\s+pull_request:/m);
  });

  it('uses no secrets and only read permissions', () => {
    expect(workflow).not.toContain('secrets.');
    expect(workflow).toMatch(/^permissions:\s*\n\s+contents: read\s*$/m);
  });
});
