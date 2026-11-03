export type SessionUser = {
  userId: string;
  email: string;
  role: 'admin' | 'operator';
};

export class AuthenticationError extends Error {
  constructor(
    readonly code:
      | 'INVALID_CREDENTIALS'
      | 'INVALID_RESPONSE'
      | 'REQUEST_FAILED',
  ) {
    super(code);
    this.name = 'AuthenticationError';
  }
}

function isSessionUser(value: unknown): value is SessionUser {
  if (!value || typeof value !== 'object') return false;
  const user = value as Record<string, unknown>;
  return (
    typeof user.userId === 'string' &&
    typeof user.email === 'string' &&
    (user.role === 'admin' || user.role === 'operator')
  );
}

async function readUser(response: Response): Promise<SessionUser> {
  const body = (await response.json()) as { user?: unknown };
  if (!isSessionUser(body.user)) {
    throw new AuthenticationError('INVALID_RESPONSE');
  }
  return body.user;
}

export async function getCurrentSession(
  fetchImplementation: typeof fetch = fetch,
): Promise<SessionUser | null> {
  const response = await fetchImplementation('/api/auth/session', {
    credentials: 'include',
  });
  if (response.status === 401) return null;
  if (!response.ok) throw new AuthenticationError('REQUEST_FAILED');
  return readUser(response);
}

export async function login(
  email: string,
  password: string,
  fetchImplementation: typeof fetch = fetch,
): Promise<SessionUser> {
  const response = await fetchImplementation('/api/auth/login', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (response.status === 401) {
    throw new AuthenticationError('INVALID_CREDENTIALS');
  }
  if (!response.ok) throw new AuthenticationError('REQUEST_FAILED');
  return readUser(response);
}

export async function logout(
  fetchImplementation: typeof fetch = fetch,
): Promise<void> {
  const response = await fetchImplementation('/api/auth/logout', {
    method: 'POST',
    credentials: 'include',
  });
  if (!response.ok) throw new AuthenticationError('REQUEST_FAILED');
}
