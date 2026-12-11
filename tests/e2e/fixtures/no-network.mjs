// Preloaded with `node --import` in network.e2e.test.ts (task 11.4, R15.1).
// Records every network access of the process in $NETWORK_LOG and blocks it.
import dns from 'node:dns';
import { appendFileSync } from 'node:fs';
import net from 'node:net';
import tls from 'node:tls';

function target(value) {
  if (typeof value === 'string') return value;
  if (value instanceof URL) return value.href;
  if (value && typeof value === 'object' && 'url' in value) return String(value.url);
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function blocked(kind, value) {
  const line = `${kind} ${target(value)}`;
  if (process.env.NETWORK_LOG) appendFileSync(process.env.NETWORK_LOG, `${line}\n`);
  throw new Error(`Network access blocked in tests: ${line}`);
}

net.Socket.prototype.connect = function connect(...args) {
  blocked('connect', args[0]);
};
tls.connect = (...args) => blocked('tls', args[0]);

for (const name of ['lookup', 'resolve', 'resolve4', 'resolve6', 'resolveAny']) {
  dns[name] = (host) => blocked('dns', host);
  dns.promises[name] = async (host) => blocked('dns', host);
}

globalThis.fetch = async (input) => blocked('fetch', input);
