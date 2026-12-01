import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { authenticate, endSession, refreshSession, subscribeSession } from '../api/client.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    subscribeSession(setUser);
    refreshSession()
      .catch(() => {}) // pages show their own error if the API is down
      .finally(() => setReady(true));
  }, []);

  const value = useMemo(
    () => ({
      user,
      ready,
      isModerator: user?.role === 'moderator' || user?.role === 'admin',
      login: (details) => authenticate('/auth/login', details),
      register: (details) => authenticate('/auth/register', details),
      logout: endSession,
    }),
    [user, ready],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
