import { type PresetParseResult, parsePreset } from './schema.js';

/** Limits for presets downloaded from a URL (design §7.3). */
export const REMOTE_LIMITS = { maxBytes: 64 * 1024, timeoutMs: 10_000 } as const;

const MAX_REDIRECTS = 5;

export type FetchFn = (url: string, init: RequestInit) => Promise<Response>;

export type DownloadProblem =
  | { kind: 'not-https' }
  | { kind: 'insecure-redirect' }
  | { kind: 'timeout' }
  | { kind: 'too-large' }
  | { kind: 'http-status'; status: number }
  | { kind: 'network'; message: string };

export type RemoteResult = PresetParseResult | { ok: false; problem: DownloadProblem };

/** A `--preset` value is a URL when it has a scheme; anything else is a saved preset name. */
export function isPresetUrl(value: string): boolean {
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(value);
}

/** Name suggested when saving a downloaded preset: the last part of its URL. */
export function suggestedPresetName(url: string): string | undefined {
  try {
    const last = new URL(url).pathname.split('/').filter(Boolean).pop() ?? '';
    const name = decodeURIComponent(last)
      .replace(/\.json$/i, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return name.length > 0 && name.length <= 64 ? name : undefined;
  } catch {
    return undefined;
  }
}

function isHttps(url: string): boolean {
  try {
    return new URL(url).protocol === 'https:';
  } catch {
    return false;
  }
}

async function readLimited(response: Response, maxBytes: number): Promise<string | undefined> {
  const declared = Number(response.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > maxBytes) return undefined;
  if (!response.body) return '';

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      return undefined;
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

/**
 * Downloads and validates a preset (R5.4). Only https, also after redirects; at most
 * 64 KB and 10 seconds. This and installing dependencies are the only network requests
 * the CLI makes (R15.1).
 */
export async function downloadPreset(
  url: string,
  fetchFn: FetchFn = fetch,
  limits: { maxBytes: number; timeoutMs: number } = REMOTE_LIMITS,
): Promise<RemoteResult> {
  if (!isHttps(url)) return { ok: false, problem: { kind: 'not-https' } };

  const signal = AbortSignal.timeout(limits.timeoutMs);
  try {
    // Redirects are followed by hand, so a hop to a non-https URL is never requested.
    let current = url;
    let response: Response;
    for (let hops = 0; ; hops++) {
      response = await fetchFn(current, {
        signal,
        redirect: 'manual',
        headers: { accept: 'application/json' },
      });
      const location = response.headers.get('location');
      if (response.status < 300 || response.status >= 400 || !location) break;
      await response.body?.cancel();
      if (hops >= MAX_REDIRECTS) {
        return { ok: false, problem: { kind: 'network', message: 'too many redirects' } };
      }
      current = new URL(location, current).href;
      if (!isHttps(current)) return { ok: false, problem: { kind: 'insecure-redirect' } };
    }
    if (!response.ok) {
      await response.body?.cancel();
      return { ok: false, problem: { kind: 'http-status', status: response.status } };
    }
    const text = await readLimited(response, limits.maxBytes);
    if (text === undefined) return { ok: false, problem: { kind: 'too-large' } };
    return parsePreset(text);
  } catch (error) {
    if (signal.aborted) return { ok: false, problem: { kind: 'timeout' } };
    const message = error instanceof Error ? (error.cause as Error)?.message || error.message : '';
    return { ok: false, problem: { kind: 'network', message: message || String(error) } };
  }
}
