import { createApp } from './app.js';
import {
  authenticateToken,
  loginWithPassword,
  logoutSession,
} from './auth/auth-service.js';
import { loadEnvironment } from './config/env.js';
import { createDatabase } from './db/database.js';
import {
  createManagedUser,
  deactivateManagedUser,
  listManagedUsers,
} from './auth/user-administration.js';

const environment = loadEnvironment();
const database = createDatabase(environment);
const app = createApp({
  authenticationApi: {
    login: (email, password) => loginWithPassword(database, email, password),
    authenticate: (token) => authenticateToken(database, token),
    logout: (token) => logoutSession(database, token),
    secureCookies: environment.AUTH_COOKIE_SECURE,
  },
  userAdministration: {
    listUsers: (actor) => listManagedUsers(database, actor),
    createUser: (actor, input) => createManagedUser(database, actor, input),
    deactivateUser: (actor, targetUserId) =>
      deactivateManagedUser(database, actor, targetUserId),
  },
});

const server = app.listen(environment.PORT, () => {
  console.log(`ProductSync API lytter på http://localhost:${environment.PORT}`);
});

let shuttingDown = false;
async function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`Modtog ${signal}; ProductSync API lukker ned.`);

  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  await database.destroy();
}

process.once('SIGINT', () => {
  void shutdown('SIGINT').catch(() => {
    console.error('ProductSync API kunne ikke lukke kontrolleret ned.');
    process.exitCode = 1;
  });
});
process.once('SIGTERM', () => {
  void shutdown('SIGTERM').catch(() => {
    console.error('ProductSync API kunne ikke lukke kontrolleret ned.');
    process.exitCode = 1;
  });
});
