import fs from 'node:fs';
import path from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { stripVTControlCharacters } from 'node:util';
import type { InlineConfig } from 'vite';

export async function loadWithDevServer(
  vite: typeof import('vite'),
  root: string,
  entry: string,
  config: InlineConfig
) {
  const cacheDir = path.join(root, '.vite');
  const logs: string[] = [];
  const log = function (message: string) {
    logs.push(stripVTControlCharacters(message));
  };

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

  try {
    await server.listen();

    // The scan runs in the background after the server starts.
    for (let i = 0; i < 100 && getOptimizedDependencies(cacheDir).length === 0; i++) {
      await setTimeout(50);
    }

    const scanned = getOptimizedDependencies(cacheDir).sort();
    const { port } = server.httpServer!.address() as { port: number };
    const { modules, failures } = await fetchModules(`http://localhost:${port}`, entry);

    // Vite waits for more discoveries before it optimizes again.
    await setTimeout(1500);

    const discovered = getOptimizedDependencies(cacheDir).filter(name => !scanned.includes(name));

    return { scanned, discovered: discovered.sort(), modules, failures, logs };
  } finally {
    await server.close();
  }
}

function getOptimizedDependencies(cacheDir: string) {
  const file = path.join(cacheDir, 'deps/_metadata.json');

  if (!fs.existsSync(file)) {
    return [];
  }

  return Object.keys(JSON.parse(fs.readFileSync(file, 'utf8')).optimized);
}

async function fetchModules(origin: string, entry: string) {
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

  return { modules, failures };
}
