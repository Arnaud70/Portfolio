import { createInternalNeonAuth } from '@neon/auth';
import { BetterAuthReactAdapter } from '@neon/auth/react/adapters';

const neonAuthUrl = import.meta.env.VITE_NEON_AUTH_URL?.trim() || '';

export const isNeonAuthConfigured = Boolean(neonAuthUrl);

const internalAuth = neonAuthUrl
  ? createInternalNeonAuth(neonAuthUrl, {
      adapter: BetterAuthReactAdapter(),
    })
  : null;

export const authClient = internalAuth ? internalAuth.adapter : null;

export async function getAuthToken(): Promise<string | null> {
  if (!internalAuth) return null;
  try {
    return await internalAuth.getJWTToken();
  } catch {
    return null;
  }
}
