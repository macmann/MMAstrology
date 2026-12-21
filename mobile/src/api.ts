import Constants from 'expo-constants';
import { fetch } from 'expo/fetch';

const configuredOrigin = Constants.expoConfig?.extra?.apiOrigin;
if (typeof configuredOrigin !== 'string') {
  throw new Error('NatKhatai build is missing its API origin.');
}
const origin = new URL(configuredOrigin);

export const apiOrigin = origin.origin;

const cookie = 'natkhat_ai_session';
export const sessionKey = 'session-' + origin.host.replace(/[^a-z0-9._-]/gi, '-');

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function endpoint(path: string, provider?: string) {
  return provider === undefined ? path : path + '?providerName=' + encodeURIComponent(provider);
}

export async function request(path: string, token?: string, method = 'GET', body?: object, signal?: AbortSignal) {
  const url = new URL('/api/' + path, origin);
  return fetch(url.href, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: 'error',
    credentials: 'omit',
    signal,
    headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Cookie: cookie + '=' + token } : {}),
    },
  });
}

async function ensureOk(response: Awaited<ReturnType<typeof request>>) {
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new ApiError(response.status, data?.error ?? 'Request failed (' + response.status + ').');
  }
}

export async function json<T>(path: string, token?: string, method?: string, body?: object, signal?: AbortSignal): Promise<T> {
  const response = await request(path, token, method, body, signal);
  await ensureOk(response);
  return response.json();
}

export async function authenticate(mode: 'login' | 'register', email: string, password: string) {
  const response = await request('auth/' + mode, undefined, 'POST', { email, password });
  await ensureOk(response);
  const token = response.headers.get('set-cookie')?.match(/(?:^|,\s*)natkhat_ai_session=([\w.-]+)/)?.[1];
  await response.text();
  if (!token) throw new Error('The server did not return a session. Please try again.');
  return token;
}

export async function sendMessage(token: string, providerName: string, message: string, signal: AbortSignal, onDelta: (content: string) => void) {
  const response = await request('chat', token, 'POST', { providerName, message }, signal);
  await ensureOk(response);
  if (!response.body) throw new Error('The server did not return a reply.');

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let pending = '';
  let complete = false;
  try {
    while (!complete) {
      const { value, done } = await reader.read();
      if (done) break;
      pending += decoder.decode(value, { stream: true });
      let boundary = pending.indexOf('\n\n');
      while (boundary >= 0) {
        const event = pending.slice(0, boundary);
        pending = pending.slice(boundary + 2);
        const kind = event.split('\n').find(line => line.startsWith('event: '))?.slice(7);
        const data = event.split('\n').find(line => line.startsWith('data: '))?.slice(6);
        if (data) {
          const payload = JSON.parse(data);
          if (kind === 'delta' && typeof payload.content === 'string') onDelta(payload.content);
          if (kind === 'error') throw new Error(payload.error ?? 'The astrologer could not reply.');
          if (kind === 'done') complete = true;
        }
        boundary = pending.indexOf('\n\n');
      }
    }
    if (!complete) throw new Error('The reply was interrupted. Refresh the chat before sending again.');
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

export type Birth = { dob: string; birthTime: string; birthLocation: string };
export type User = {
  id: string;
  role: 'USER' | 'ADMIN';
  name: string | null;
  email: string;
  dailyFreeCredits: number;
  purchasedCredits: number;
  dailyFreeCreditAllowance: number;
  astrologicalProfile: Birth | null;
  creditTransactions: { id: string; amount: number; reason: string; createdAt: string }[];
};
export type Catalog = {
  astrologers: { providerName: string; name: string; tagline: string; symbol: string; isProProvider: boolean; isLocked: boolean }[];
  adsEnabled: boolean;
};
export type Language = 'en' | 'my';
export type Blueprint = {
  sunSign: string;
  glyph: string;
  element: string;
  dailyReadingDate: string | null;
  dailyReading: Record<Language, string | null>;
  overallReading: Record<Language, string | null>;
};
export type Conversation = { providerName: string; providerDisplayName: string; snippet: string; createdAt: string };
export type Message = { id: string; role: 'user' | 'assistant'; content: string; createdAt: string };
