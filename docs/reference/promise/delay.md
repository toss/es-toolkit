# delay

Delays code execution for a specified amount of time.

```typescript
await delay(ms, options?);
```

## Usage

### `delay(ms, options?)`

Use `delay` when you want to pause code execution for a specific amount of time. You can use it with async/await to make the next code execute after a certain time. If needed, you can also cancel the delay through an `AbortSignal`.

```typescript
import { delay } from 'es-toolkit/promise';

async function example() {
  console.log('Start');
  await delay(1000); // Delays execution for 1 second
  console.log('Executed after 1 second');

  await delay(500); // Delays for an additional 0.5 seconds
  console.log('Executed after an additional 0.5 seconds');
}

example();
```

Pass an `AbortSignal` to the `signal` option to cancel the delay while it's still waiting. In the example below, `abort` is called after 50ms, so the Promise returned by `delay` rejects with an `AbortError` without waiting the full second. The rest of the `try` block doesn't run, and execution moves to the `catch` block.

```typescript
import { delay } from 'es-toolkit/promise';

async function cancellableDelay() {
  const controller = new AbortController();
  const { signal } = controller;

  // Cancel the delay after 50ms
  setTimeout(() => controller.abort(), 50);

  try {
    await delay(1000, { signal });
    console.log('1 second has passed'); // This code won't execute
  } catch (error) {
    console.log('Delay was cancelled'); // AbortError is thrown
  }
}
```

It's also useful for simulating asynchronous behavior in tests.

```typescript
async function simulateNetworkRequest() {
  console.log('Starting network request...');
  await delay(2000); // Simulates a 2-second network delay
  console.log('Response received!');
  return { data: 'test' };
}
```

#### Parameters

- `ms` (`number`): The amount of time to delay in milliseconds.
- `options` (`DelayOptions`, optional): Delay options.
  - `signal` (`AbortSignal`, optional): An AbortSignal to cancel the delay.

#### Returns

(`Promise<void>`): Returns a Promise that completes after the specified time.

#### Throws

Throws `AbortError` when the AbortSignal is activated.
