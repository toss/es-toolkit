interface DebounceSettings {
  /**
   * If `true`, the function will be invoked on the leading edge of the timeout.
   * @default false
   */
  leading?: boolean | undefined;
  /**
   * The maximum time `func` is allowed to be delayed before it's invoked.
   * @default Infinity
   */
  maxWait?: number | undefined;
  /**
   * If `true`, the function will be invoked on the trailing edge of the timeout.
   * @default true
   */
  trailing?: boolean | undefined;
}

interface DebounceSettingsLeading extends DebounceSettings {
  leading: true;
}

export interface DebouncedFunc<T extends (...args: any[]) => any> {
  /**
   * Call the original function, but applying the debounce rules.
   *
   * If the debounced function can be run immediately, this calls it and returns its return
   * value.
   *
   * Otherwise, it returns the return value of the last invocation, or undefined if the debounced
   * function was not invoked yet.
   */
  (...args: Parameters<T>): ReturnType<T> | undefined;

  /**
   * Throw away any pending invocation of the debounced function.
   */
  cancel(): void;

  /**
   * If there is a pending invocation of the debounced function, invoke it immediately and return
   * its return value.
   *
   * Otherwise, return the value from the last invocation, or undefined if the debounced function
   * was never invoked.
   */
  flush(): ReturnType<T> | undefined;
}

export interface DebouncedFuncLeading<T extends (...args: any[]) => any> extends DebouncedFunc<T> {
  (...args: Parameters<T>): ReturnType<T>;
  flush(): ReturnType<T>;
}

/**
 * Creates a debounced function that delays invoking the provided function until after `debounceMs` milliseconds
 * have elapsed since the last time the debounced function was invoked. The debounced function also has a `cancel`
 * method to cancel any pending execution.
 *
 * You can set the debounced function to run at the start (`leading`) or end (`trailing`) of the delay period.
 * If `leading` is true, the function runs immediately on the first call.
 * If `trailing` is true, the function runs after `debounceMs` milliseconds have passed since the last call.
 * If both `leading` and `trailing` are true, the function runs at both the start and end, but it must be called at least twice within `debounceMs` milliseconds for this to happen
 * (since one debounced function call cannot trigger the function twice).
 *
 * You can also set a `maxWait` time, which is the maximum time the function is allowed to be delayed before it is called.
 *
 * @template F - The type of function.
 * @param func - The function to debounce.
 * @param debounceMs - The number of milliseconds to delay.
 * @param options - The options object
 * @param options.signal - An optional AbortSignal to cancel the debounced function.
 * @param options.leading - If `true`, the function will be invoked on the leading edge of the timeout.
 * @param options.trailing - If `true`, the function will be invoked on the trailing edge of the timeout.
 * @param options.maxWait - The maximum time `func` is allowed to be delayed before it's invoked.
 * @returns A new debounced function with a `cancel` method.
 *
 * @example
 * const debouncedFunction = debounce(() => {
 *   console.log('Function executed');
 * }, 1000);
 *
 * // Will log 'Function executed' after 1 second if not called again in that time
 * debouncedFunction();
 *
 * // Will not log anything as the previous call is canceled
 * debouncedFunction.cancel();
 *
 * // With AbortSignal
 * const controller = new AbortController();
 * const signal = controller.signal;
 * const debouncedWithSignal = debounce(() => {
 *  console.log('Function executed');
 * }, 1000, { signal });
 *
 * debouncedWithSignal();
 *
 * // Will cancel the debounced function call
 * controller.abort();
 */
export function debounce<T extends (...args: any) => any>(
  func: T,
  wait: number | undefined,
  options: DebounceSettingsLeading
): DebouncedFuncLeading<T>;

/**
 * Creates a debounced function that delays invoking the provided function until after `debounceMs` milliseconds
 * have elapsed since the last time the debounced function was invoked. The debounced function also has a `cancel`
 * method to cancel any pending execution.
 *
 * You can set the debounced function to run at the start (`leading`) or end (`trailing`) of the delay period.
 * If `leading` is true, the function runs immediately on the first call.
 * If `trailing` is true, the function runs after `debounceMs` milliseconds have passed since the last call.
 * If both `leading` and `trailing` are true, the function runs at both the start and end, but it must be called at least twice within `debounceMs` milliseconds for this to happen
 * (since one debounced function call cannot trigger the function twice).
 *
 * You can also set a `maxWait` time, which is the maximum time the function is allowed to be delayed before it is called.
 *
 * @template F - The type of function.
 * @param func - The function to debounce.
 * @param debounceMs - The number of milliseconds to delay.
 * @param options - The options object
 * @param options.signal - An optional AbortSignal to cancel the debounced function.
 * @param options.leading - If `true`, the function will be invoked on the leading edge of the timeout.
 * @param options.trailing - If `true`, the function will be invoked on the trailing edge of the timeout.
 * @param options.maxWait - The maximum time `func` is allowed to be delayed before it's invoked.
 * @returns A new debounced function with a `cancel` method.
 *
 * @example
 * const debouncedFunction = debounce(() => {
 *   console.log('Function executed');
 * }, 1000);
 *
 * // Will log 'Function executed' after 1 second if not called again in that time
 * debouncedFunction();
 *
 * // Will not log anything as the previous call is canceled
 * debouncedFunction.cancel();
 *
 * // With AbortSignal
 * const controller = new AbortController();
 * const signal = controller.signal;
 * const debouncedWithSignal = debounce(() => {
 *  console.log('Function executed');
 * }, 1000, { signal });
 *
 * debouncedWithSignal();
 *
 * // Will cancel the debounced function call
 * controller.abort();
 */
export function debounce<T extends (...args: any) => any>(
  func: T,
  wait?: number,
  options?: DebounceSettings
): DebouncedFunc<T>;

export function debounce<F extends (...args: any[]) => any>(
  func: F,
  debounceMs = 0,
  options: DebounceSettings = {}
): DebouncedFunc<F> {
  if (typeof options !== 'object' || options === null) {
    options = {};
  }

  const { leading = false } = options;
  // Like Lodash, check whether `trailing` is set, not whether it is `undefined`:
  // `{ trailing: undefined }` turns off the trailing call.
  const trailing = 'trailing' in options ? Boolean(options.trailing) : true;
  const wait = Number(debounceMs) || 0;
  const maxWait = 'maxWait' in options ? Math.max(Number(options.maxWait) || 0, wait) : null;

  let pendingThis: any = undefined;
  let pendingArgs: Parameters<F> | null = null;
  let result: ReturnType<F> | undefined = undefined;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let lastCallAt: number | null = null;
  let lastInvokeAt = 0;

  const invoke = () => {
    const thisArg = pendingThis;
    const args = pendingArgs as Parameters<F>;

    pendingThis = undefined;
    pendingArgs = null;
    lastInvokeAt = Date.now();
    result = func.apply(thisArg, args);
  };

  const isInvokeDue = (now: number) =>
    lastCallAt === null || now - lastCallAt >= wait || (maxWait !== null && now - lastInvokeAt >= maxWait);

  const schedule = (ms: number) => {
    timeoutId = setTimeout(onTimerEnd, Math.min(ms, 2147483647));
  };

  const onTimerEnd = () => {
    const now = Date.now();

    if (isInvokeDue(now)) {
      flush();
      return;
    }

    const untilWait = wait - (now - (lastCallAt as number));
    schedule(maxWait === null ? untilWait : Math.min(untilWait, maxWait - (now - lastInvokeAt)));
  };

  const cancel = () => {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }

    pendingThis = undefined;
    pendingArgs = null;
    lastCallAt = null;
    lastInvokeAt = 0;
  };

  // Like Lodash, `flush` leaves the running timer in place.
  const flush = () => {
    if (timeoutId === null) {
      return result;
    }

    timeoutId = null;

    if (trailing && pendingArgs !== null) {
      invoke();
    } else {
      pendingThis = undefined;
      pendingArgs = null;
    }

    return result;
  };

  const debounced = function (this: any, ...args: Parameters<F>) {
    const now = Date.now();
    const isDue = isInvokeDue(now);

    // eslint-disable-next-line @typescript-eslint/no-this-alias
    pendingThis = this;
    pendingArgs = args;
    lastCallAt = now;

    if (isDue && timeoutId === null) {
      lastInvokeAt = now;
      schedule(wait);

      if (leading) {
        invoke();
      }
    } else if (isDue && maxWait !== null) {
      // A synchronous loop never lets the timer run, so `maxWait` is enforced here.
      clearTimeout(timeoutId as ReturnType<typeof setTimeout>);
      schedule(wait);
      invoke();
    } else if (timeoutId === null) {
      schedule(wait);
    }

    return result;
  };

  debounced.cancel = cancel;
  debounced.flush = flush;

  return debounced;
}
