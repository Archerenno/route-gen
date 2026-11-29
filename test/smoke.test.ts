import { describe, expect, it } from 'vitest';
import { CORE_PACKAGE } from '../src/core/index.ts';

describe('smoke', () => {
  it('imports the core package placeholder', () => {
    expect(CORE_PACKAGE).toBe('route-gen-core');
  });
});
