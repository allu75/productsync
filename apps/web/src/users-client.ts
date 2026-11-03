export type ManagedUser = {
  userId: string;
  email: string;
  role: 'admin' | 'operator';
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export class UsersRequestError extends Error {
  constructor(
    readonly code:
      | 'FORBIDDEN'
      | 'USER_ALREADY_EXISTS'
      | 'INVALID_INPUT'
      | 'INVALID_RESPONSE'
      | 'REQUEST_FAILED',
  ) {
    super(code);
    this.name = 'UsersRequestError';
  }
}

async function readManagedUser(response: Response): Promise<ManagedUser> {
  const body = (await response.json()) as { user?: unknown };
  if (!isManagedUser(body.user)) {
    throw new UsersRequestError('INVALID_RESPONSE');
  }
  return body.user;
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

export async function createUser(
  input: { email: string; password: string; role: 'admin' | 'operator' },
  fetchImplementation: typeof fetch = fetch,
): Promise<ManagedUser> {
  const response = await fetchImplementation('/api/admin/users', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (response.status === 401 || response.status === 403) {
    throw new UsersRequestError('FORBIDDEN');
  }
  if (response.status === 409) {
    throw new UsersRequestError('USER_ALREADY_EXISTS');
  }
  if (response.status === 422) {
    throw new UsersRequestError('INVALID_INPUT');
  }
  if (!response.ok) throw new UsersRequestError('REQUEST_FAILED');
  return readManagedUser(response);
}

export async function deactivateUser(
  userId: string,
  fetchImplementation: typeof fetch = fetch,
): Promise<ManagedUser> {
  const response = await fetchImplementation(
    `/api/admin/users/${encodeURIComponent(userId)}/status`,
    {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: false }),
    },
  );
  if (response.status === 401 || response.status === 403) {
    throw new UsersRequestError('FORBIDDEN');
  }
  if (response.status === 422) {
    throw new UsersRequestError('INVALID_INPUT');
  }
  if (!response.ok) throw new UsersRequestError('REQUEST_FAILED');
  return readManagedUser(response);
}
