function freeze<T>(value: T): T {
  if (typeof value !== 'object' || value === null || Object.isFrozen(value)) return value;
  Object.freeze(value);
  for (const part of Object.values(value)) freeze(part);
  return value;
}

/**
 * Reads something once per process. Every Playwright worker loads spec file after spec file, and reading all
 * problems, questions and Study pages again took about a second for each (measured 2026-11-30, busy desktop).
 * The result is frozen: a file that changed it would change it for the files loaded after it, so it fails.
 */
export function once<T>(read: () => T): () => T {
  let kept: { value: T } | undefined;
  return () => (kept ??= { value: freeze(read()) }).value;
}
