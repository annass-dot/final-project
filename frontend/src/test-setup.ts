/**
 * Node >= 25 exposes an experimental global `localStorage` that is undefined unless
 * started with --localstorage-file, and it shadows jsdom's implementation.
 * Install a simple in-memory Storage so tests behave the same on every Node version.
 */
class MemoryStorage implements Storage {
  private store = new Map<string, string>();
  get length() {
    return this.store.size;
  }
  clear(): void {
    this.store.clear();
  }
  getItem(key: string): string | null {
    return this.store.has(key) ? this.store.get(key)! : null;
  }
  key(index: number): string | null {
    return [...this.store.keys()][index] ?? null;
  }
  removeItem(key: string): void {
    this.store.delete(key);
  }
  setItem(key: string, value: string): void {
    this.store.set(key, String(value));
  }
}

for (const name of ['localStorage', 'sessionStorage'] as const) {
  let works = false;
  try {
    works = typeof globalThis[name]?.clear === 'function';
  } catch {
    works = false;
  }
  if (!works) {
    Object.defineProperty(globalThis, name, { value: new MemoryStorage(), configurable: true, writable: true });
  }
}
