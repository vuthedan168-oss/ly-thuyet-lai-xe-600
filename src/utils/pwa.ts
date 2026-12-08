import type { Question } from '../types';

export function withBase(path: string): string {
  const clean = path.replace(/^\/+/, '');
  return `${import.meta.env.BASE_URL}${clean}`;
}

export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(withBase('sw.js'), { scope: import.meta.env.BASE_URL })
      .catch(() => {
        // ignore registration error in unsupported embedded contexts
      });
  });
}

export async function precacheAllFigures(
  questions: Question[],
  onProgress: (done: number, total: number) => void
): Promise<{ cached: number; total: number }> {
  const urls = Array.from(
    new Set(
      questions
        .map((q) => (q.figure ? withBase(q.figure) : null))
        .filter((u): u is string => Boolean(u))
    )
  );
  const total = urls.length;
  if (!('caches' in window)) {
    return { cached: 0, total };
  }
  const cache = await caches.open('lx600-figures-v1');
  let done = 0;
  const batchSize = 12;

  for (let i = 0; i < urls.length; i += batchSize) {
    const batch = urls.slice(i, i + batchSize);
    await Promise.all(
      batch.map(async (url) => {
        try {
          const hit = await cache.match(url);
          if (!hit) {
            const res = await fetch(url);
            if (res.ok) await cache.put(url, res);
          }
        } catch {
          // skip failed individual request when offline
        } finally {
          done += 1;
        }
      })
    );
    onProgress(done, total);
  }
  return { cached: done, total };
}
