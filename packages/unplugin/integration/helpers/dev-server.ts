import fs from 'node:fs';
import path from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import type { InlineConfig, ViteDevServer } from 'vite';

export interface DevResult {
  /** Dependencies that were optimized before the first request. */
  scanned: string[];
  /** Dependencies that were found while the browser was loading the page. Each of them may reload the page. */
  discovered: string[];
  /** The code of each module that the browser requested, by URL without the query. */
  modules: Map<string, string>;
  /** Requests that failed, such as `504 /node_modules/.vite/deps/lodash.js`. */
  failures: string[];
  logs: string[];
}

interface Vite {
  createServer(config: InlineConfig): Promise<ViteDevServer>;
}

/**
 * Starts a dev server with an empty cache, and requests a module and everything that it imports, like a browser does.
 */
export async function loadWithDevServer(vite: Vite, root: string, entry: string, config: InlineConfig) {
  const cacheDir = path.join(root, '.vite');
  const metadata = path.join(cacheDir, 'deps/_metadata.json');
  const logs: string[] = [];
  const log = (message: string) => void logs.push(stripVTControlCharacters(message));

  fs.rmSync(cacheDir, { recursive: true, force: true });

  const server = await vite.createServer({
    configFile: false,
    root,
    cacheDir,
    server: { port: 0, ws: false },
    customLogger: {
      info: log,
      warn: log,
      warnOnce: log,
      error: log,
      clearScreen() {},
      hasErrorLogged: () => false,
      hasWarned: false,
    },
    ...config,
  });

  function optimized(): string[] {
    return fs.existsSync(metadata) ? Object.keys(JSON.parse(fs.readFileSync(metadata, 'utf8')).optimized) : [];
  }

  try {
    await server.listen();

    const address = server.httpServer!.address() as { port: number };
    const origin = `http://localhost:${address.port}`;

    // The scan runs in the background after the server starts.
    for (let i = 0; i < 100 && optimized().length === 0; i++) {
      await sleep(50);
    }

    const scanned = optimized();
    const modules = new Map<string, string>();
    const failures: string[] = [];
    const queue = [entry];

    for (const url of queue) {
      const response = await fetch(origin + url);
      const code = await response.text();

      modules.set(url.replace(/[?&]v=\w+/, ''), code);
      if (!response.ok) {
        failures.push(`${response.status} ${url}`);
      }

      for (const [, imported] of code.matchAll(/(?:from|import)\s*["'](\/[^"']+)["']/g)) {
        if (!queue.includes(imported)) {
          queue.push(imported);
        }
      }
    }

    // Vite waits for more discoveries before it optimizes again.
    await sleep(1500);

    const discovered = optimized().filter(name => !scanned.includes(name));

    return { scanned: scanned.sort(), discovered, modules, failures, logs } satisfies DevResult;
  } finally {
    await server.close();
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
