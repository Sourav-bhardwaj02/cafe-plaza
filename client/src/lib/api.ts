const API_BASE = import.meta.env.VITE_API_URL || '';

export const getApiBase = () => API_BASE;

export const getCartSession = () => {
  let sid = localStorage.getItem('plaza_cart_session');
  if (!sid) {
    sid = `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem('plaza_cart_session', sid);
  }
  return sid;
};

export class ApiError extends Error {
  status: number;
  code?: string;
  data?: Record<string, unknown>;

  constructor(message: string, status: number, data?: Record<string, unknown>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = typeof data?.code === 'string' ? data.code : undefined;
    this.data = data;
  }
}

interface ApiOptions extends RequestInit {
  timeoutMs?: number;
  retries?: number;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function api<T = unknown>(
  path: string,
  options: ApiOptions = {},
): Promise<T> {
  const { timeoutMs = 15000, retries, ...fetchOpts } = options;
  const method = (fetchOpts.method || 'GET').toUpperCase();
  const isSafeRead = method === 'GET' || method === 'HEAD';
  const maxRetries = retries !== undefined ? retries : isSafeRead ? 1 : 0;

  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const token = localStorage.getItem('plaza_token');
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'x-cart-session': getCartSession(),
      ...(fetchOpts.headers as Record<string, string> | undefined),
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(`${API_BASE}${path}`, {
        ...fetchOpts,
        headers,
        signal: fetchOpts.signal || controller.signal,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        // Dispatch auth expiry event once so AuthStore logs out expired JWT cleanly
        if (res.status === 401 && token && !path.includes('/auth/login')) {
          window.dispatchEvent(new CustomEvent('plaza:auth-expired'));
        }
        const err = new ApiError(
          data?.error || `Request failed (${res.status})`,
          res.status,
          data,
        );
        if (isSafeRead && [502, 503, 504].includes(res.status) && attempt < maxRetries) {
          lastError = err;
          await sleep(500 * (attempt + 1));
          continue;
        }
        throw err;
      }
      return data as T;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      const isTimeout = err instanceof DOMException && err.name === 'AbortError';
      lastError = isTimeout
        ? new ApiError('Network request timed out. Please check your connection.', 408)
        : new ApiError('Unable to reach server. Please check your connection.', 0);

      if (isSafeRead && attempt < maxRetries) {
        await sleep(500 * (attempt + 1));
        continue;
      }
      throw lastError;
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Request failed');
}
