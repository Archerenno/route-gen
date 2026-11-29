import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import tls from 'node:tls';
import { describe, expect, it, vi } from 'vitest';

const GUARD = /Real network access is blocked in tests/;

describe('network guard', () => {
  it('blocks fetch', () => {
    expect(() => fetch('https://example.com')).toThrow(GUARD);
  });

  it('names the API and target in the error', () => {
    expect(() => fetch('https://example.com')).toThrow(
      'Real network access is blocked in tests: fetch https://example.com',
    );
  });

  it('blocks http.get and http.request', () => {
    expect(() => http.get('http://example.com')).toThrow(GUARD);
    expect(() => http.request({ host: 'example.com', port: 80 })).toThrow(
      'Real network access is blocked in tests: http.request example.com:80',
    );
  });

  it('blocks https.get and https.request', () => {
    expect(() => https.get('https://example.com')).toThrow(GUARD);
    expect(() => https.request('https://example.com')).toThrow(GUARD);
  });

  it('blocks net.connect, net.createConnection and tls.connect', () => {
    expect(() => net.connect(80, 'example.com')).toThrow(GUARD);
    expect(() => net.createConnection({ host: 'example.com', port: 80 })).toThrow(GUARD);
    expect(() => tls.connect(443, 'example.com')).toThrow(GUARD);
  });

  it('blocks WebSocket when the runtime defines it', () => {
    if (typeof WebSocket === 'undefined') return;
    expect(() => new WebSocket('wss://example.com')).toThrow(GUARD);
  });

  describe('per-test fetch stubs', () => {
    it('lets a test stub fetch with vi.stubGlobal', async () => {
      vi.stubGlobal('fetch', async () => new Response('stubbed'));
      const res = await fetch('https://example.com');
      expect(await res.text()).toBe('stubbed');
    });

    it('restores the guard after the stubbing test', () => {
      expect(() => fetch('https://example.com')).toThrow(GUARD);
    });

    it('lets a test reassign fetch directly', async () => {
      globalThis.fetch = (async () => new Response('leaked')) as typeof fetch;
      expect(await (await fetch('https://example.com')).text()).toBe('leaked');
    });

    it('reinstalls the guard after a direct reassignment', () => {
      expect(() => fetch('https://example.com')).toThrow(GUARD);
    });
  });
});
