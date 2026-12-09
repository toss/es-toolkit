import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { throttle } from './throttle';
import { delay } from '../promise';

describe('throttle', () => {
  it('should throttle function calls', () => {
    const func = vi.fn();
    const throttledFunc = throttle(func, 100);

    throttledFunc();
    throttledFunc();
    throttledFunc();

    expect(func).toHaveBeenCalledTimes(1);
  });

  it('should execute the function immediately if not called within the wait time', async () => {
    const func = vi.fn();
    const throttleMs = 500;
    const throttledFunc = throttle(func, throttleMs, { edges: ['leading'] });

    throttledFunc(); // should be executed
    expect(func).toHaveBeenCalledTimes(1);

    await delay(throttleMs / 2);
    expect(func).toHaveBeenCalledTimes(1);

    throttledFunc(); // should be ignored
    expect(func).toHaveBeenCalledTimes(1);

    await delay(throttleMs / 2 + 1);
    expect(func).toHaveBeenCalledTimes(1);

    throttledFunc(); // should be executed
    expect(func).toHaveBeenCalledTimes(2);

    await delay(throttleMs / 2 - 1);
    expect(func).toHaveBeenCalledTimes(2);

    throttledFunc(); // should be ignored
    expect(func).toHaveBeenCalledTimes(2);

    await delay(throttleMs / 2 + 1);
    expect(func).toHaveBeenCalledTimes(2);

    throttledFunc(); // should be executed
    expect(func).toHaveBeenCalledTimes(3);
  });

  it('should call the function with correct arguments', () => {
    const func = vi.fn();
    const throttleMs = 50;
    const throttledFunc = throttle(func, throttleMs);

    throttledFunc('test', 123);

    expect(func).toHaveBeenCalledTimes(1);
    expect(func).toHaveBeenCalledWith('test', 123);
  });

  it('should not trigger a trailing call when invoked once', async () => {
    const func = vi.fn();
    const throttleMs = 50;

    const throttled = throttle(func, throttleMs);

    throttled();
    expect(func).toBeCalledTimes(1);

    await delay(throttleMs + 1);
    expect(func).toBeCalledTimes(1);
  });

  it('should trigger a trailing call as soon as possible', async () => {
    const func = vi.fn();
    const throttleMs = 50;

    const throttled = throttle(func, throttleMs);

    throttled();
    throttled();
    expect(func).toBeCalledTimes(1);

    await delay(throttleMs + 1);
    expect(func).toBeCalledTimes(2);
  });

  it('should be able to abort initial invocation', async () => {
    const throttleMs = 50;
    const func = vi.fn();
    const controller = new AbortController();
    controller.abort();

    const throttled = throttle(func, throttleMs, { signal: controller.signal });

    throttled();
    throttled();
    expect(func).toBeCalledTimes(0);

    await delay(throttleMs + 1);
    expect(func).toBeCalledTimes(0);
  });

  it('should be able to abort trailing edge invocation', async () => {
    const throttleMs = 50;
    const func = vi.fn();
    const controller = new AbortController();

    const throttled = throttle(func, throttleMs, { signal: controller.signal });

    throttled();
    throttled();
    expect(func).toBeCalledTimes(1);

    controller.abort();

    await delay(throttleMs + 1);
    expect(func).toBeCalledTimes(1);
  });

  it('should execute on leading and trailing when called multiple times with leading and trailing', async () => {
    const callback = vi.fn();
    const throttleMs = 50;
    const throttled = throttle(callback, throttleMs, { edges: ['leading', 'trailing'] });

    throttled();

    await delay(throttleMs + 1);

    expect(callback).toHaveBeenCalledTimes(1);

    throttled();

    await delay(throttleMs + 1);

    expect(callback).toHaveBeenCalledTimes(2);

    throttled();
    throttled();

    expect(callback).toHaveBeenCalledTimes(3);

    await delay(throttleMs + 1);

    expect(callback).toHaveBeenCalledTimes(4);
  });

  it('should preserve this context when called as a method', async () => {
    const throttleMs = 50;
    let capturedMsg: string | undefined;

    const obj = {
      msg: 'hello world',
      logWithThrottle: throttle(function (this: any) {
        capturedMsg = this?.msg;
      }, throttleMs),
    };

    obj.logWithThrottle();
    expect(capturedMsg).toBe('hello world');

    capturedMsg = undefined;
    obj.logWithThrottle();
    obj.logWithThrottle();

    await delay(throttleMs + 1);
    expect(capturedMsg).toBe('hello world');
  });

  it('should invoke function periodically with trailing edge only', async () => {
    const callback = vi.fn();
    const throttleMs = 50;
    const throttled = throttle(callback, throttleMs, { edges: ['trailing'] });

    throttled();
    expect(callback).toHaveBeenCalledTimes(0);

    await delay(throttleMs + 1);
    expect(callback).toHaveBeenCalledTimes(1);

    throttled();
    expect(callback).toHaveBeenCalledTimes(1);

    await delay(throttleMs + 1);
    expect(callback).toHaveBeenCalledTimes(2);
  });

  it('should invoke function periodically during continuous calls with trailing edge only', async () => {
    const callback = vi.fn();
    const throttleMs = 50;
    const throttled = throttle(callback, throttleMs, { edges: ['trailing'] });

    const intervalId = setInterval(() => {
      throttled();
    }, 10);

    await delay(throttleMs * 3 + 10);
    clearInterval(intervalId);

    expect(callback.mock.calls.length).toBeGreaterThanOrEqual(2);
  });

  it('should invoke function periodically with leading edge only', async () => {
    const callback = vi.fn();
    const throttleMs = 50;
    const throttled = throttle(callback, throttleMs, { edges: ['leading'] });

    throttled();
    expect(callback).toHaveBeenCalledTimes(1);

    await delay(throttleMs / 2);
    throttled();
    expect(callback).toHaveBeenCalledTimes(1);

    await delay(throttleMs / 2 + 1);
    throttled();
    expect(callback).toHaveBeenCalledTimes(2);
  });

  it('should invoke once per window for the calls in the issue #1611', () => {
    vi.useFakeTimers({ now: 0 });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const calledAt: number[] = [];
    const throttled = throttle(() => calledAt.push(Date.now()), 50);

    for (const at of [0, 20, 40, 60, 80, 300, 320]) {
      vi.advanceTimersByTime(at - Date.now());
      throttled();
    }
    vi.advanceTimersByTime(1000);

    expect(calledAt).toEqual([0, 50, 100, 300, 350]);
  });

  it('should not push back the end of the window when called inside it', () => {
    vi.useFakeTimers({ now: 0 });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const calledAt: number[] = [];
    const throttled = throttle(() => calledAt.push(Date.now()), 50);

    for (const at of [0, 20, 40]) {
      vi.advanceTimersByTime(at - Date.now());
      throttled();
    }
    vi.advanceTimersByTime(1000);

    expect(calledAt).toEqual([0, 50]);
  });

  it('should open the next window after a trailing call', () => {
    vi.useFakeTimers({ now: 0 });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const calledAt: number[] = [];
    const throttled = throttle(() => calledAt.push(Date.now()), 50);

    for (const at of [0, 20, 60]) {
      vi.advanceTimersByTime(at - Date.now());
      throttled();
    }
    vi.advanceTimersByTime(1000);

    expect(calledAt).toEqual([0, 50, 100]);
  });

  it('should close the window when no call is waiting at its end', () => {
    vi.useFakeTimers({ now: 0 });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const calledAt: number[] = [];
    const throttled = throttle(() => calledAt.push(Date.now()), 50);

    for (const at of [0, 20, 120]) {
      vi.advanceTimersByTime(at - Date.now());
      throttled();
    }
    vi.advanceTimersByTime(1000);

    expect(calledAt).toEqual([0, 50, 120]);
  });

  it('should invoke only at the start of each window with `edges: ["leading"]`', () => {
    vi.useFakeTimers({ now: 0 });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const calledAt: number[] = [];
    const throttled = throttle(() => calledAt.push(Date.now()), 50, { edges: ['leading'] });

    for (const at of [0, 20, 40, 60, 80, 300, 320]) {
      vi.advanceTimersByTime(at - Date.now());
      throttled();
    }
    vi.advanceTimersByTime(1000);

    expect(calledAt).toEqual([0, 60, 300]);
  });

  it('should invoke only at the end of each window with `edges: ["trailing"]`', () => {
    vi.useFakeTimers({ now: 0 });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const calledAt: number[] = [];
    const throttled = throttle(() => calledAt.push(Date.now()), 50, { edges: ['trailing'] });

    for (const at of [0, 20, 40, 60, 80, 300, 320]) {
      vi.advanceTimersByTime(at - Date.now());
      throttled();
    }
    vi.advanceTimersByTime(1000);

    expect(calledAt).toEqual([50, 100, 350]);
  });

  it('should open a new window when `flush` invokes the waiting call', () => {
    vi.useFakeTimers({ now: 0 });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const calls: string[] = [];
    const throttled = throttle((value: string) => calls.push(`${Date.now()} ${value}`), 50);

    throttled('a');
    vi.advanceTimersByTime(10);
    throttled('b');
    vi.advanceTimersByTime(10);
    throttled.flush();
    vi.advanceTimersByTime(10);
    throttled('c');
    vi.advanceTimersByTime(1000);

    expect(calls).toEqual(['0 a', '20 b', '70 c']);
  });

  it('should keep the window when `flush` has no waiting call', () => {
    vi.useFakeTimers({ now: 0 });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const calls: string[] = [];
    const throttled = throttle((value: string) => calls.push(`${Date.now()} ${value}`), 50);

    throttled('a');
    vi.advanceTimersByTime(20);
    throttled.flush();
    vi.advanceTimersByTime(10);
    throttled('c');
    vi.advanceTimersByTime(1000);

    expect(calls).toEqual(['0 a', '50 c']);
  });

  it('should invoke at a steady interval during continuous calls', async () => {
    const func = vi.fn();
    const throttled = throttle(func, 100);

    const intervalId = setInterval(throttled, 30);
    onTestFinished(() => {
      clearInterval(intervalId);
    });
    throttled();

    await delay(50);
    expect(func).toHaveBeenCalledTimes(1);

    await delay(100);
    expect(func).toHaveBeenCalledTimes(2);

    await delay(100);
    expect(func).toHaveBeenCalledTimes(3);

    await delay(100);
    expect(func).toHaveBeenCalledTimes(4);
  });

  it('should invoke with the arguments and `this` of the last call at the end of the window', async () => {
    const calls: Array<[string, string]> = [];
    const throttled = throttle(function (this: { name: string }, value: string) {
      calls.push([this.name, value]);
    }, 50);

    throttled.call({ name: 'first' }, 'a');
    throttled.call({ name: 'second' }, 'b');
    throttled.call({ name: 'third' }, 'c');

    await delay(75);

    expect(calls).toEqual([
      ['first', 'a'],
      ['third', 'c'],
    ]);
  });

  it('should drop the waiting call and close the window on `cancel`', async () => {
    const func = vi.fn();
    const throttled = throttle(func, 50);

    throttled('a');
    throttled('b');
    throttled.cancel();

    throttled('c');
    expect(func).toHaveBeenCalledTimes(2);
    expect(func).toHaveBeenLastCalledWith('c');

    await delay(75);
    expect(func).toHaveBeenCalledTimes(2);
  });

  it('should never invoke with `edges: []`', async () => {
    const func = vi.fn();
    const throttled = throttle(func, 50, { edges: [] });

    throttled();
    throttled();
    throttled.flush();

    await delay(75);
    expect(func).not.toHaveBeenCalled();
  });
});
