/**
 * Portal session token. The server issues it at login and checks it on every request;
 * the isAdmin / isNanny flags in the browser only decide which screens to show.
 */
const TOKEN_KEY = "callanannycare_session";
const EXPIRED_EVENT = "callanannycare:session-expired";

export function getSessionToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export const hasSession = () => getSessionToken() !== null;

export function setSessionToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // storage unavailable
  }
}

/** Drop-in fetch for our own API: adds the session token and reports an expired session. */
export async function authFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const token = getSessionToken();
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const res = await fetch(url, { ...init, headers });

  // Ignore replies to requests sent with an older token (e.g. a poll in flight during login)
  if (res.status === 401 && token && token === getSessionToken()) {
    const body = await res.clone().json().catch(() => ({}));
    if (body.code === "AUTH_REQUIRED") {
      setSessionToken(null);
      window.dispatchEvent(new Event(EXPIRED_EVENT));
    }
  }
  return res;
}

export function onSessionExpired(handler: () => void): () => void {
  window.addEventListener(EXPIRED_EVENT, handler);
  return () => window.removeEventListener(EXPIRED_EVENT, handler);
}
