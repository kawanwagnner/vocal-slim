/** URL base da API (vazia => app roda 100% offline). */
export const API_URL: string = (import.meta.env.VITE_API_URL ?? '').replace(
  /\/$/,
  '',
);

/** Ha um back-end configurado? */
export const isApiConfigured = (): boolean => API_URL.length > 0;

/** Wrapper simples de fetch com JSON e timeout. */
export async function apiRequest<T>(
  path: string,
  options: RequestInit & { timeoutMs?: number } = {},
): Promise<T> {
  const { timeoutMs = 8000, ...init } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_URL}${path}`, {
      ...init,
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', ...init.headers },
    });
    if (!res.ok) {
      throw new Error(`API ${res.status} em ${path}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}
