import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { debounce } from './debounce';
// adjust the import path as necessary
import { delay } from '../promise';

describe('debounce', () => {
  it('should debounce function calls', async () => {
    const func = vi.fn();
    const debounceMs = 50;
    const debouncedFunc = debounce(func, debounceMs);

    debouncedFunc();
    debouncedFunc();
    debouncedFunc();

    await delay(debounceMs * 2);

    expect(func).toHaveBeenCalledTimes(1);
  });

  it('should delay the function call by the specified wait time', async () => {
    const func = vi.fn();
    const debounceMs = 50;
    const debouncedFunc = debounce(func, debounceMs);

    debouncedFunc();
    await delay(debounceMs / 2);
    expect(func).not.toHaveBeenCalled();

    await delay(debounceMs / 2 + 1);
    expect(func).toHaveBeenCalledTimes(1);
  });

  it('should reset the wait time if called again before wait time ends', async () => {
    const func = vi.fn();
    const debounceMs = 50;
    const debouncedFunc = debounce(func, debounceMs);

    debouncedFunc();
    await delay(debounceMs / 2);
    debouncedFunc();
    await delay(debounceMs / 2);
    debouncedFunc();
    await delay(debounceMs / 2);
    debouncedFunc();

    expect(func).not.toHaveBeenCalled();

    await delay(debounceMs + 1);
    expect(func).toHaveBeenCalledTimes(1);
  });

  it('should cancel the debounced function call', async () => {
    const func = vi.fn();
    const debounceMs = 50;
    const debouncedFunc = debounce(func, debounceMs);

    debouncedFunc();
    debouncedFunc.cancel();
    await delay(debounceMs);

    expect(func).not.toHaveBeenCalled();
  });

  it('should work correctly if the debounced function is called after the wait time', async () => {
    const func = vi.fn();
    const debounceMs = 50;
    const debouncedFunc = debounce(func, debounceMs);

    debouncedFunc();
    await delay(debounceMs + 1);
    debouncedFunc();
    await delay(debounceMs + 1);

    expect(func).toHaveBeenCalledTimes(2);
  });

  it('should have no effect if we call cancel when the function is not executed', () => {
    const func = vi.fn();
    const debounceMs = 50;
    const debouncedFunc = debounce(func, debounceMs);

    expect(() => debouncedFunc.cancel()).not.toThrow();
  });

  it('should call the function with correct arguments', async () => {
    const func = vi.fn();
    const debounceMs = 50;
    const debouncedFunc = debounce(func, debounceMs);

    debouncedFunc('test', 123);

    await delay(debounceMs * 2);

    expect(func).toHaveBeenCalledTimes(1);
    expect(func).toHaveBeenCalledWith('test', 123);
  });

  it('should immediately invoke the pending function when flush is called', () => {
    const func = vi.fn();
    const debounceMs = 50;
    const debouncedFunc = debounce(func, debounceMs);

    debouncedFunc();
    debouncedFunc.flush();

    expect(func).toHaveBeenCalledTimes(1);
  });

  it('should invoke the function on the leading edge when edges includes "leading"', async () => {
    const func = vi.fn();
    const debounceMs = 50;
    const debouncedFunc = debounce(func, debounceMs, { edges: ['leading'] });

    debouncedFunc();
    expect(func).toHaveBeenCalledTimes(1);

    debouncedFunc();
    await delay(debounceMs);
    expect(func).toHaveBeenCalledTimes(1);
  });

  it('should cancel the debounced function call if aborted via AbortSignal', async () => {
    const func = vi.fn();
    const debounceMs = 50;
    const controller = new AbortController();
    const signal = controller.signal;
    const debouncedFunc = debounce(func, debounceMs, { signal });

    debouncedFunc();
    controller.abort();

    await delay(debounceMs);

    expect(func).not.toHaveBeenCalled();
  });

  it('should not call the debounced function if it is already aborted by AbortSignal', async () => {
    const controller = new AbortController();
    const signal = controller.signal;

    controller.abort();

    const func = vi.fn();

    const debounceMs = 50;
    const debouncedFunc = debounce(func, debounceMs, { signal });

    debouncedFunc();

    await delay(debounceMs);

    expect(func).not.toHaveBeenCalled();
  });

  it('should not add multiple abort event listeners', async () => {
    const func = vi.fn();
    const debounceMs = 100;
    const controller = new AbortController();
    const signal = controller.signal;
    const addEventListenerSpy = vi.spyOn(signal, 'addEventListener');

    const debouncedFunc = debounce(func, debounceMs, { signal });

    debouncedFunc();
    debouncedFunc();

    await new Promise(resolve => setTimeout(resolve, 150));

    expect(func).toHaveBeenCalledTimes(1);

    const listenerCount = addEventListenerSpy.mock.calls.filter(([event]) => event === 'abort').length;
    expect(listenerCount).toBe(1);

    addEventListenerSpy.mockRestore();
  });

  it('should restart the timer on every call', () => {
    vi.useFakeTimers({ now: 0 });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const calledAt: number[] = [];
    const debounced = debounce(() => calledAt.push(Date.now()), 50);

    for (const at of [0, 20, 40]) {
      vi.advanceTimersByTime(at - Date.now());
      debounced();
    }
    vi.advanceTimersByTime(1000);

    expect(calledAt).toEqual([90]);
  });

  it('should invoke on the leading edge only for the first call after a quiet period', () => {
    vi.useFakeTimers({ now: 0 });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const calledAt: number[] = [];
    const debounced = debounce(() => calledAt.push(Date.now()), 50, { edges: ['leading'] });

    for (const at of [0, 20, 40, 200]) {
      vi.advanceTimersByTime(at - Date.now());
      debounced();
    }
    vi.advanceTimersByTime(1000);

    expect(calledAt).toEqual([0, 200]);
  });

  it('should invoke only once when called once with both edges', async () => {
    const func = vi.fn();
    const debounced = debounce(func, 50, { edges: ['leading', 'trailing'] });

    debounced();
    expect(func).toHaveBeenCalledTimes(1);

    await delay(75);
    expect(func).toHaveBeenCalledTimes(1);
  });

  it('should invoke on both edges when called repeatedly with both edges', () => {
    vi.useFakeTimers({ now: 0 });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const calledAt: number[] = [];
    const debounced = debounce(() => calledAt.push(Date.now()), 50, { edges: ['leading', 'trailing'] });

    for (const at of [0, 20]) {
      vi.advanceTimersByTime(at - Date.now());
      debounced();
    }
    vi.advanceTimersByTime(1000);

    expect(calledAt).toEqual([0, 70]);
  });

  it('should invoke on the trailing edge with the arguments of the last call', async () => {
    const func = vi.fn();
    const debounced = debounce(func, 50);

    debounced('a');
    debounced('b');

    await delay(75);
    expect(func).toHaveBeenCalledTimes(1);
    expect(func).toHaveBeenCalledWith('b');
  });

  it('should invoke after the calls stop for the calls in the issue #1611', () => {
    vi.useFakeTimers({ now: 0 });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const calledAt: number[] = [];
    const debounced = debounce(() => calledAt.push(Date.now()), 50);

    for (const at of [0, 20, 40, 60, 80, 300, 320]) {
      vi.advanceTimersByTime(at - Date.now());
      debounced();
    }
    vi.advanceTimersByTime(1000);

    expect(calledAt).toEqual([130, 370]);
  });

  it('should invoke only on the first call of each burst with `edges: ["leading"]`', () => {
    vi.useFakeTimers({ now: 0 });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const calledAt: number[] = [];
    const debounced = debounce(() => calledAt.push(Date.now()), 50, { edges: ['leading'] });

    for (const at of [0, 20, 40, 60, 80, 300, 320]) {
      vi.advanceTimersByTime(at - Date.now());
      debounced();
    }
    vi.advanceTimersByTime(1000);

    expect(calledAt).toEqual([0, 300]);
  });

  it('should invoke at the start and the end of each burst with `edges: ["leading", "trailing"]`', () => {
    vi.useFakeTimers({ now: 0 });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const calledAt: number[] = [];
    const debounced = debounce(() => calledAt.push(Date.now()), 50, { edges: ['leading', 'trailing'] });

    for (const at of [0, 20, 40, 60, 80, 300, 320]) {
      vi.advanceTimersByTime(at - Date.now());
      debounced();
    }
    vi.advanceTimersByTime(1000);

    expect(calledAt).toEqual([0, 130, 300, 370]);
  });

  it('should keep a call made while the function is running', () => {
    vi.useFakeTimers({ now: 0 });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const calls: Array<[value: number, at: number]> = [];
    const debounced = debounce((value: number) => {
      calls.push([value, Date.now()]);
      if (value < 3) {
        debounced(value + 1);
      }
    }, 50);

    debounced(1);
    vi.advanceTimersByTime(1000);

    expect(calls).toEqual([
      [1, 50],
      [2, 100],
      [3, 150],
    ]);
  });

  it('should keep a call made while the function is running on the leading edge', () => {
    vi.useFakeTimers({ now: 0 });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const calls: Array<[value: number, at: number]> = [];
    const debounced = debounce(
      (value: number) => {
        calls.push([value, Date.now()]);
        if (value < 3) {
          debounced(value + 1);
        }
      },
      50,
      { edges: ['leading', 'trailing'] }
    );

    debounced(1);
    vi.advanceTimersByTime(1000);

    expect(calls).toEqual([
      [1, 0],
      [2, 50],
      [3, 50],
    ]);
  });

  it('should keep a call made while `flush` is running the function', () => {
    vi.useFakeTimers({ now: 0 });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const calls: Array<[value: number, at: number]> = [];
    const debounced = debounce((value: number) => {
      calls.push([value, Date.now()]);
      if (value < 2) {
        debounced(value + 1);
      }
    }, 50);

    debounced(1);
    debounced.flush();
    vi.advanceTimersByTime(1000);

    expect(calls).toEqual([
      [1, 0],
      [2, 50],
    ]);
  });
});
