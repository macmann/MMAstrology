import { createContext, useCallback, useContext, useRef, useState, type PropsWithChildren } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { ApiError, json, type Language, type User } from './api';

export const messageOf = (error: unknown) => error instanceof Error ? error.message : String(error);

type Session = {
  token: string;
  user: User;
  refreshUser: () => Promise<void>;
  signOut: () => Promise<void>;
};

type Settings = { language: Language; toggleLanguage: () => void };
export const SettingsContext = createContext<Settings>({ language: 'en', toggleLanguage: () => {} });
const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ value, children }: PropsWithChildren<{ value: Session }>) {
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error('Authenticated screen is missing a session.');
  return session;
}

export function useLanguage() {
  const settings = useContext(SettingsContext);
  return { ...settings, t: (en: string, my: string) => settings.language === 'my' ? my : en };
}

export function useApi() {
  const { token, signOut } = useSession();
  return useCallback(async <T,>(path: string, method?: string, body?: object, signal?: AbortSignal) => {
    try {
      return await json<T>(path, token, method, body, signal);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) await signOut();
      throw error;
    }
  }, [token, signOut]);
}

export function useResource<T>(path: string) {
  const api = useApi();
  const [data, setData] = useState<T>();
  const [error, setError] = useState<unknown>();
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const reload = () => setRevision(value => value + 1);

  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(undefined);
    api<T>(path, undefined, undefined, controller.signal).then(result => {
      if (!controller.signal.aborted) setData(result);
    }).catch(error => {
      if (!controller.signal.aborted) setError(error);
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [api, path, revision]));

  return { data, error, loading, reload };
}

export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const running = useRef(false);
  async function run(action: () => Promise<void>) {
    if (running.current) return;
    running.current = true;
    setError('');
    setBusy(true);
    try {
      await action();
    } catch (error) {
      setError(messageOf(error));
    } finally {
      running.current = false;
      setBusy(false);
    }
  }
  return { busy, error, run, clearError: () => setError('') };
}
