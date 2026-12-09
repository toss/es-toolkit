export interface ThrottleOptions {
  /**
   * An optional AbortSignal to cancel the throttled function.
   */
  signal?: AbortSignal;

  /**
   * An optional array specifying whether the function should be invoked on the leading edge, trailing edge, or both.
   * If `edges` includes "leading", the function will be invoked at the start of the delay period.
   * If `edges` includes "trailing", the function will be invoked at the end of the delay period.
   * If both "leading" and "trailing" are included, the function will be invoked at both the start and end of the delay period.
   * @default ["leading", "trailing"]
   */
  edges?: Array<'leading' | 'trailing'>;
}

export interface ThrottledFunction<F extends (...args: any[]) => void> {
  (...args: Parameters<F>): void;
  cancel: () => void;
  flush: () => void;
}

/**
 * Creates a throttled function that only invokes the provided function at most once
 * per every `throttleMs` milliseconds.
 *
 * If you keep calling it, the first call runs right away, and after that the function runs at a steady
 * pace of once every `throttleMs` milliseconds, with the arguments of the most recent call. When you stop
 * calling, the last call isn't dropped. It runs within `throttleMs` milliseconds.
 *
 * @template F - The type of function.
 * @param func - The function to throttle.
 * @param throttleMs - The number of milliseconds to throttle executions to.
 * @returns A new throttled function that accepts the same parameters as the original function.
 *
 * @example
 * const throttledFunction = throttle(() => {
 *   console.log('Function executed');
 * }, 1000);
 *
 * // Will log 'Function executed' immediately
 * throttledFunction();
 *
 * // Will log 'Function executed' after 1 second
 * throttledFunction();
 */
export function throttle<F extends (...args: any[]) => void>(
  func: F,
  throttleMs: number,
  { signal, edges = ['leading', 'trailing'] }: ThrottleOptions = {}
): ThrottledFunction<F> {
  const leading = edges.includes('leading');
  const trailing = edges.includes('trailing');

  let pendingThis: any = undefined;
  let pendingArgs: Parameters<F> | null = null;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  const openWindow = () => {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
    }

    timeoutId = setTimeout(onWindowEnd, throttleMs);
  };

  const invoke = (thisArg: any, args: Parameters<F>) => {
    openWindow();
    func.apply(thisArg, args);
  };

  const flush = () => {
    if (pendingArgs === null) {
      return;
    }

    const thisArg = pendingThis;
    const args = pendingArgs;

    pendingThis = undefined;
    pendingArgs = null;
    invoke(thisArg, args);
  };

  const onWindowEnd = () => {
    timeoutId = null;
    flush();
  };

  const cancel = () => {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }

    pendingThis = undefined;
    pendingArgs = null;
  };

  const throttled = function (this: any, ...args: Parameters<F>) {
    if (signal?.aborted) {
      return;
    }

    if (timeoutId === null) {
      if (leading) {
        invoke(this, args);
        return;
      }

      openWindow();
    }

    if (trailing) {
      // eslint-disable-next-line @typescript-eslint/no-this-alias
      pendingThis = this;
      pendingArgs = args;
    }
  };

  throttled.cancel = cancel;
  throttled.flush = flush;

  signal?.addEventListener('abort', cancel, { once: true });

  return throttled;
}
