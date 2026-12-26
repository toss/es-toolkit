// oxlint-disable-next-line no-shadow-restricted-names -- deliberately shadows the global with the polyfilled one
import { globalThis } from './globalThis.ts';

class DOMExceptionFallback extends Error {
  constructor(message?: string, name = 'Error') {
    super(message);
    this.name = name;
  }
}

// Falls back to `Error` on runtimes without `DOMException` (e.g. Hermes / React Native).
// Type stays `typeof DOMException` so the emitted `.d.ts` keeps `AbortError extends DOMException`.
export const DOMException: typeof globalThis.DOMException =
  typeof globalThis.DOMException !== 'undefined'
    ? globalThis.DOMException
    : (DOMExceptionFallback as unknown as typeof globalThis.DOMException);
