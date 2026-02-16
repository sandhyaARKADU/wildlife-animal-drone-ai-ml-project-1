/**
 * Auth service - login, logout, current user (httpOnly cookies)
 */
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
const AUTH_BASE = `${API_BASE}/auth`;

export interface AuthUser {
  id: string;
  email: string;
  name: string | null;
  role: string;
  is_active: boolean;
  created_at: string;
}

export interface LoginResponse {
  message: string;
  user: AuthUser;
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface LoginError {
  detail: string | { msg?: string }[];
}

async function handleResponse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = typeof data.detail === 'string' ? data.detail : Array.isArray(data.detail) ? (data.detail[0]?.msg ?? 'Request failed') : 'Request failed';
    throw new Error(message);
  }
  return data as T;
}

export const authService = {
  async login(email: string, password: string): Promise<LoginResponse> {
    const res = await fetch(`${AUTH_BASE}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
      credentials: 'include',
    });
    return handleResponse<LoginResponse>(res);
  },

  async logout(): Promise<void> {
    await fetch(`${AUTH_BASE}/logout`, {
      method: 'POST',
      credentials: 'include',
    });
  },

  async getMe(): Promise<AuthUser | null> {
    const res = await fetch(`${AUTH_BASE}/me`, { credentials: 'include' });
    if (res.status === 401) return null;
    if (!res.ok) return null;
    return handleResponse<AuthUser>(res);
  },
};

export default authService;
