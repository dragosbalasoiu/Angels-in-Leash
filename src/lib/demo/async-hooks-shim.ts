if (typeof globalThis !== "undefined" && !("global" in globalThis)) {
  (globalThis as Record<string, unknown>).global = globalThis;
}

/**
 * Minimal browser shim for `node:async_hooks`'s `AsyncLocalStorage` used by `convex-test`.
 * Safe for async handlers when callers serialize operations through a single queue.
 */
export class AsyncLocalStorage<T = unknown> {
  private stack: Array<T | undefined> = [];

  getStore(): T | undefined {
    return this.stack.length > 0 ? this.stack[this.stack.length - 1] : undefined;
  }

  run<R>(store: T, callback: (...args: unknown[]) => R, ...args: unknown[]): R {
    // Strip convex-test's timer/fetch blockers in the browser so concurrent React/Query callbacks never throw.
    let effectiveStore = store;
    if (
      store &&
      typeof store === "object" &&
      "clearTimeout" in (store as Record<string, unknown>) &&
      "setTimeout" in (store as Record<string, unknown>)
    ) {
      const { clearTimeout: _c, setTimeout: _s, setInterval: _si, clearInterval: _ci, fetch: _f, ...rest } =
        store as Record<string, unknown>;
      effectiveStore = rest as T;
    }
    this.stack.push(effectiveStore);
    try {
      const result = callback(...args);
      if (result && typeof (result as unknown as Promise<unknown>).then === "function") {
        return (result as unknown as Promise<unknown>).finally(() => {
          this.stack.pop();
        }) as unknown as R;
      }
      this.stack.pop();
      return result;
    } catch (err) {
      this.stack.pop();
      throw err;
    }
  }

  exit<R>(callback: (...args: unknown[]) => R, ...args: unknown[]): R {
    this.stack.push(undefined);
    try {
      const result = callback(...args);
      if (result && typeof (result as unknown as Promise<unknown>).then === "function") {
        return (result as unknown as Promise<unknown>).finally(() => {
          this.stack.pop();
        }) as unknown as R;
      }
      this.stack.pop();
      return result;
    } catch (err) {
      this.stack.pop();
      throw err;
    }
  }
}
