import { normalizeEmailAddress } from './credentials.js';
import { readHiddenLine } from './hidden-input.js';

function readArgument(arguments_: string[], name: string): string | undefined {
  const index = arguments_.indexOf(name);
  return index === -1 ? undefined : arguments_[index + 1];
}

const arguments_ = process.argv.slice(2);
const emailInput = readArgument(arguments_, '--email');
if (!emailInput) {
  throw new Error('Angiv brugerens e-mail med --email <e-mailadresse>.');
}
const email = normalizeEmailAddress(emailInput);
const baseUrl =
  readArgument(arguments_, '--base-url') ?? 'http://127.0.0.1:3000';
const password = await readHiddenLine('Adgangskode: ');

const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password }),
});
if (loginResponse.status !== 200) {
  throw new Error(`Login-ruten returnerede HTTP ${loginResponse.status}.`);
}

const setCookie = loginResponse.headers.get('set-cookie');
const cookie = setCookie?.split(';', 1)[0];
if (!cookie?.startsWith('productsync_session=')) {
  throw new Error(
    'Login-ruten returnerede ikke den forventede sessionscookie.',
  );
}

const sessionResponse = await fetch(`${baseUrl}/api/auth/session`, {
  headers: { Cookie: cookie },
});
if (sessionResponse.status !== 200) {
  throw new Error(`Sessionsruten returnerede HTTP ${sessionResponse.status}.`);
}
const sessionBody = (await sessionResponse.json()) as {
  user?: { email?: unknown };
};
if (sessionBody.user?.email !== email) {
  throw new Error('Sessionsruten returnerede ikke den forventede bruger.');
}

const logoutResponse = await fetch(`${baseUrl}/api/auth/logout`, {
  method: 'POST',
  headers: { Cookie: cookie },
});
if (logoutResponse.status !== 204) {
  throw new Error(`Logout-ruten returnerede HTTP ${logoutResponse.status}.`);
}

const revokedResponse = await fetch(`${baseUrl}/api/auth/session`, {
  headers: { Cookie: cookie },
});
if (revokedResponse.status !== 401) {
  throw new Error(
    'Den tilbagekaldte sessionscookie blev ikke afvist med HTTP 401.',
  );
}

console.log(
  `HTTP-login for ${email}: login, sessionsopslag, logout og afvisning efter logout blev verificeret uden at vise cookien.`,
);
