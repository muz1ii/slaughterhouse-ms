import { useEffect, useSyncExternalStore } from 'react';
import { api } from './api.js';

// A tiny shared cache: pages show the last result instantly, then refresh in the background.
// After a change, call refresh('/sales', '/inventory') and every open screen using them updates.
const cache = new Map();
const inflight = new Map();
const mounted = new Map();
const listeners = new Set();
const EMPTY = Object.freeze({});
const emit = () => listeners.forEach(l => l());

function load(path) {
  if (inflight.has(path)) return inflight.get(path);
  const p = api(path)
    .then(data => cache.set(path, { data, at: Date.now() }))
    .catch(error => cache.set(path, { ...cache.get(path), error, at: Date.now() }))
    .finally(() => { inflight.delete(path); emit(); });
  inflight.set(path, p);
  return p;
}

export function useData(path, { skip } = {}) {
  const entry = useSyncExternalStore(
    cb => { listeners.add(cb); return () => listeners.delete(cb); },
    () => (skip ? EMPTY : cache.get(path) || EMPTY),
  );
  useEffect(() => {
    if (skip) return;
    mounted.set(path, (mounted.get(path) || 0) + 1);
    const e = cache.get(path);
    if (!e || e.error || Date.now() - e.at > 15000) load(path);
    return () => mounted.set(path, mounted.get(path) - 1);
  }, [path, skip]);
  const loading = !skip && entry.data === undefined && !entry.error;
  return { data: entry.data, error: entry.error, loading, reload: () => load(path) };
}

export function refresh(...prefixes) {
  for (const key of [...cache.keys()]) {
    if (!prefixes.some(p => key === p || key.startsWith(p + '?') || key.startsWith(p + '/'))) continue;
    if (mounted.get(key) > 0) load(key); else cache.delete(key);
  }
}

export const clearCache = () => { cache.clear(); inflight.clear(); emit(); };
