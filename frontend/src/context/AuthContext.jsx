import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest, clearSession, getStoredUser, getToken, storeSession } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser());
  const [notice, setNotice] = useState('');

  const signup = useCallback(async ({ name, email, password }) => {
    const data = await apiRequest('/api/auth/register', {
      method: 'POST',
      auth: false,
      body: { name, email, password },
    });
    storeSession(data.token, data.user);
    setUser(data.user);
    setNotice('');
    return data;
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      auth: false,
      body: { email, password },
    });
    storeSession(data.token, data.user);
    setUser(data.user);
    setNotice('');
    return data;
  }, []);

  // Ends the session on the server (token is revoked) and in the browser
  const logout = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      try {
        await apiRequest('/api/auth/logout', { method: 'POST' });
      } catch (error) {
        // token already expired or revoked - nothing else to do
      }
    }
    clearSession();
    setUser(null);
    if (!silent) setNotice('You have been logged out. Your token no longer works.');
  }, []);

  // Session expired: clear the browser session and tell the user why
  const expireSession = useCallback(() => {
    clearSession();
    setUser(null);
    setNotice('Your session expired. Please log in again.');
  }, []);

  // If a token exists, confirm it is still valid on first load
  useEffect(() => {
    if (!getToken()) return;
    apiRequest('/api/auth/me')
      .then((data) => {
        setUser(data.user);
        localStorage.setItem('auth_user', JSON.stringify(data.user));
      })
      .catch((error) => {
        if (error.status === 401) expireSession();
      });
  }, [expireSession]);

  const value = useMemo(
    () => ({ user, notice, setNotice, signup, login, logout, expireSession }),
    [user, notice, signup, login, logout, expireSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
