import { createContext, use, useState, type PropsWithChildren } from 'react';

import { login, type User } from '@/lib/api';
import { deleteToken, saveToken } from '@/lib/token-storage';

type SessionState = { status: 'signedOut' } | { status: 'signedIn'; user: User };

type Session = SessionState & {
  /** Rejects with an Error whose message can be shown to the user. */
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<Session | null>(null);

export function useSession() {
  const session = use(SessionContext);
  if (!session) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return session;
}

export function SessionProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<SessionState>({ status: 'signedOut' });

  async function signIn(email: string, password: string) {
    const { access_token, user } = await login(email.trim(), password);
    try {
      await saveToken(access_token);
    } catch {
      throw new Error("Couldn't save your login on this device. Please try again.");
    }
    setState({ status: 'signedIn', user });
  }

  async function signOut() {
    await deleteToken();
    setState({ status: 'signedOut' });
  }

  return <SessionContext value={{ ...state, signIn, signOut }}>{children}</SessionContext>;
}
