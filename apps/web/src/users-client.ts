export type ManagedUser = {
  userId: string;
  email: string;
  role: 'admin' | 'operator';
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export class UsersRequestError extends Error {
  constructor(readonly code: 'FORBIDDEN' | 'INVALID_RESPONSE' | 'REQUEST_FAILED') {
    super(code);
    this.name = 'UsersRequestError';
  }
}

function isManagedUser(value: unknown): value is ManagedUser {
  if (!value || typeof value !== 'object') return false;
  const user = value as Record<string, unknown>;
  return (
    typeof user.userId === 'string' &&
    typeof user.email === 'string' &&
    (user.role === 'admin' || user.role === 'operator') &&
    typeof user.active === 'boolean' &&
    typeof user.createdAt === 'string' &&
    typeof user.updatedAt === 'string'
  );
}

export async function listUsers(
  fetchImplementation: typeof fetch = fetch,
): Promise<ManagedUser[]> {
  const response = await fetchImplementation('/api/admin/users', {
    credentials: 'include',
  });
  if (response.status === 401 || response.status === 403) {
    throw new UsersRequestError('FORBIDDEN');
  }
  if (!response.ok) throw new UsersRequestError('REQUEST_FAILED');
  const body = (await response.json()) as { users?: unknown };
  if (!Array.isArray(body.users) || !body.users.every(isManagedUser)) {
    throw new UsersRequestError('INVALID_RESPONSE');
  }
  return body.users;
}
