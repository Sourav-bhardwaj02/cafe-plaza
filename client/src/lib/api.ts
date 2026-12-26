const API_BASE = import.meta.env.VITE_API_URL || '';

const getCartSession = () => {
  let sid = localStorage.getItem('plaza_cart_session');
  if (!sid) {
    sid = `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem('plaza_cart_session', sid);
  }
  return sid;
};

export async function api<T = unknown>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = localStorage.getItem('plaza_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-cart-session': getCartSession(),
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}
