import { CMS, LOCAL_PREVIEW, cmsEnabled } from './config';

let pending = null;

/**
 * Lazily creates the Skapi client in the browser (the SDK is ~90 KB gzipped,
 * so it is only downloaded when live content is configured). Resolves to null
 * when no project is configured or when called on the server.
 */
export function getCms() {
  if (!cmsEnabled || typeof window === 'undefined') return Promise.resolve(null);
  if (!pending) {
    pending = (async () => {
      if (LOCAL_PREVIEW) {
        const { createLocalBackend } = await import('./localBackend');
        return createLocalBackend();
      }
      const { Skapi } = await import('skapi-js');
      const options = { autoLogin: true };
      const client = CMS.ownerId ? new Skapi(CMS.projectId, CMS.ownerId, options) : new Skapi(CMS.projectId, options);
      await allowSignedOutReads(client);
      return client;
    })().catch((error) => {
      pending = null;
      throw error;
    });
  }
  return pending;
}

/**
 * skapi-js 2.8.x refuses getRecords() for signed-out visitors (error REQUIRE_LOGIN)
 * whenever the project's `require_login` option is on. Its typings describe that
 * option as the embeddable BunnyQuery chat's sign-in switch, it is on by default,
 * and the dashboard's Advanced settings do not show it. The check runs only in
 * the SDK: the Skapi server serves public tables to signed-out visitors either
 * way. So the site turns the check off for its own client. Signed-in reads and all
 * writes are unaffected (Freeze Database still limits writes to admins). If Skapi
 * ever enforces this on the server, reads fail there and the site keeps showing
 * the built-in content from src/data.
 */
async function allowSignedOutReads(client) {
  try {
    await client.getConnectionInfo();
  } catch {
    return; // Connection problems surface on the first real request.
  }
  const connection = client.connection;
  if (connection?.opt?.require_login === true) {
    client.connection = { ...connection, opt: { ...connection.opt, require_login: false } };
  }
}

/** Human-readable message for a Skapi (or local preview) error. */
export function cmsErrorMessage(error) {
  if (!error) return 'Something went wrong.';
  const code = error.code || error.name;
  const known = {
    INCORRECT_USERNAME_OR_PASSWORD: 'Wrong email or password.',
    SIGNUP_CONFIRMATION_NEEDED: 'This account has not confirmed its signup email yet.',
    USER_IS_DISABLED: 'This account is disabled.',
    REQUIRE_LOGIN: 'Skapi refused to read the database without a signed-in account (REQUIRE_LOGIN).',
    INVALID_REQUEST: error.message || 'The request was rejected.',
    QUOTA_EXCEEDED: 'Browser storage is full. Local preview keeps files in this browser only — try a smaller file.',
  };
  if (code && known[code]) return known[code];
  return error.message || String(error);
}
