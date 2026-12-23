import { createContext, use, useEffect, useState, type PropsWithChildren } from 'react';

import { ApiError, getCurrentUser, login, onSessionExpired, type User } from '@/lib/api';
import { clearTokens, loadTokens, saveTokens } from '@/lib/token-storage';

type SessionState =
  | { status: 'loading' }
  | { status: 'signedOut' }
  /** A token is saved, but the server could not be reached to check it. */
  | { status: 'offline'; message: string }
  | { status: 'signedIn'; user: User };

type Session = SessionState & {
  /** Rejects with an Error whose message can be shown to the user. */
  signIn: (email: string, password: string) => Promise<void>;
  /** Rejects with an Error whose message can be shown to the user. */
  signOut: () => Promise<void>;
  /** Check the saved token again after an `offline` result. */
  retry: () => void;
};

/** Works out the launch state from the saved token. Never rejects. */
async function checkSavedSession(): Promise<SessionState> {
  let hasToken: boolean;
  try {
    hasToken = (await loadTokens()) !== null;
  } catch {
    hasToken = false;
  }
  if (!hasToken) {
    return { status: 'signedOut' };
  }

  try {
    return { status: 'signedIn', user: await getCurrentUser() };
  } catch (error) {
    if (error instanceof ApiError && error.status === null) {
      return { status: 'offline', message: error.message };
    }
    await clearTokens().catch(() => {});
    return { status: 'signedOut' };
  }
}

const SessionContext = createContext<Session | null>(null);

export function useSession() {
  const session = use(SessionContext);
  if (!session) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return session;
}

export function SessionProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<SessionState>({ status: 'loading' });

  useEffect(() => {
    void checkSavedSession().then(setState);
    return onSessionExpired(() => setState({ status: 'signedOut' }));
  }, []);

  function retry() {
    setState({ status: 'loading' });
    void checkSavedSession().then(setState);
  }

  async function signIn(email: string, password: string) {
    const { access_token, refresh_token, user } = await login(email.trim(), password);
    try {
      await saveTokens({ access: access_token, refresh: refresh_token });
    } catch {
      throw new Error("Couldn't save your login on this device. Please try again.");
    }
    setState({ status: 'signedIn', user });
  }

  async function signOut() {
    try {
      await clearTokens();
    } catch {
      throw new Error("Couldn't log out. Please try again.");
    }
    setState({ status: 'signedOut' });
  }

  return (
    <SessionContext value={{ ...state, signIn, signOut, retry }}>
      {children}
    </SessionContext>
  );
}
