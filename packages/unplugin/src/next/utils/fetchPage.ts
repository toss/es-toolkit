import { setTimeout } from 'node:timers/promises';

export async function fetchPage(url: string, expectedText: string) {
  for (let i = 0; i < 200; i++) {
    // The request fails until the server is ready.
    const html = await fetch(url)
      .then(response => response.text())
      .catch(() => '');
    const page = /<main.*<\/main>/s.exec(html)?.[0];

    if (page?.includes(expectedText)) {
      return page;
    }

    await setTimeout(200);
  }

  throw new Error(`The dev server did not return a page with ${expectedText}`);
}
