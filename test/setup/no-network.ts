/**
 * Global test setup: makes real network access impossible.
 *
 * Every network entry point is replaced with a function that throws loudly. Tests that need
 * `fetch` stub it themselves with `vi.stubGlobal('fetch', ...)`; Vitest's `unstubGlobals`
 * undoes that stub after the test, and the `beforeEach` below reinstalls the guard in case a
 * test reassigned a global directly.
 */
import http from 'node:http';
import { syncBuiltinESMExports } from 'node:module';
import https from 'node:https';
import net from 'node:net';
import tls from 'node:tls';
import { beforeEach } from 'vitest';

function describeTarget(target: unknown): string {
  if (typeof target === 'string') return target;
  if (target instanceof URL) return target.href;
  if (typeof Request !== 'undefined' && target instanceof Request) return target.url;
  if (typeof target === 'number') return String(target);
  if (target !== null && typeof target === 'object') {
    const opts = target as Record<string, unknown>;
    const host = opts['host'] ?? opts['hostname'] ?? opts['path'];
    const port = opts['port'];
    if (host !== undefined || port !== undefined) {
      return `${String(host ?? '')}${port !== undefined ? `:${String(port)}` : ''}`;
    }
  }
  return String(target);
}

function block(api: string) {
  return (...args: unknown[]): never => {
    throw new Error(`Real network access is blocked in tests: ${api} ${describeTarget(args[0])}`);
  };
}

function blockClass(api: string) {
  return class Blocked {
    constructor(...args: unknown[]) {
      block(api)(...args);
    }
  };
}

function installNetworkGuard(): void {
  const g = globalThis as Record<string, unknown>;
  g['fetch'] = block('fetch');
  if ('WebSocket' in globalThis) g['WebSocket'] = blockClass('WebSocket');
  if ('EventSource' in globalThis) g['EventSource'] = blockClass('EventSource');

  Object.assign(http, { request: block('http.request'), get: block('http.get') });
  Object.assign(https, { request: block('https.request'), get: block('https.get') });
  Object.assign(net, {
    connect: block('net.connect'),
    createConnection: block('net.createConnection'),
  });
  Object.assign(tls, { connect: block('tls.connect') });
  // Keep named ESM imports (`import { get } from 'node:http'`) in step with the patched modules.
  syncBuiltinESMExports();
}

installNetworkGuard();
beforeEach(installNetworkGuard);
