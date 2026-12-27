import { describe, expect, it } from 'vitest';
import { buildWithBun } from './builders/buildWithBun.ts';
import { createFixture } from '../utils/createFixture.ts';

describe('bun', () => {
  it('should replace Lodash without changing the result, and map the code to its source', async () => {
    const root = createFixture('app', 'bun-main');

    const original = await buildWithBun({ root, entry: 'src/main.js', options: false });
    const replaced = await buildWithBun({ root, entry: 'src/main.js', options: {} });

    expect(replaced).toHaveSameResultAs(original);
    expect(replaced).toHaveNoLodash();
    expect(replaced).toHaveSourceMap();
  });

  it('should use the default object of es-toolkit/compat when `_` is a value', async () => {
    const root = createFixture('app', 'bun-value');

    const original = await buildWithBun({ root, entry: 'src/value.js', options: false });
    const replaced = await buildWithBun({ root, entry: 'src/value.js', options: {} });

    expect(replaced).toHaveSameResultAs(original);
    expect(replaced).toHaveCompatObject();
  });

  it('should keep Lodash for unsupported functions, and report them', async () => {
    const root = createFixture('app', 'bun-kept');

    const original = await buildWithBun({ root, entry: 'src/kept.js', options: false });
    const replaced = await buildWithBun({ root, entry: 'src/kept.js', options: {} });

    expect(replaced).toHaveSameResultAs(original);
    expect(replaced).toHaveKeptLodash();

    await expect(buildWithBun({ root, entry: 'src/kept.js', options: { onUnsupported: 'error' } })).rejects.toThrow();
    await buildWithBun({ root, entry: 'src/main.js', options: { onUnsupported: 'error' } });
  });
});
