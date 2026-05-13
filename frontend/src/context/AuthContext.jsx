import { createContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../services/api.js';
import { loginUser, registerUser } from '../services/authService.js';
import { invalidateRequestCache } from '../services/requestCache.js';
import { disconnectSocket } from '../services/socket.js';
import { TOKEN_KEY } from '../utils/constants.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem(TOKEN_KEY));
  const [authReady, setAuthReady] = useState(false);

  const refreshUser = async () => {
    const response = await apiClient.get('/auth/me');
    setUser(response.data.user);
    return response.data.user;
  };

  const updateSessionUser = (nextUser) => {
    setUser(nextUser);
  };

  useEffect(() => {
    if (!token) {
      setAuthReady(true);
      return;
    }

    refreshUser()
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        invalidateRequestCache();
        disconnectSocket();
        setToken(null);
        setUser(null);
      })
      .finally(() => setAuthReady(true));
  }, [token]);

  useEffect(() => {
    const handleUnauthorized = () => {
      localStorage.removeItem(TOKEN_KEY);
      invalidateRequestCache();
      disconnectSocket();
      setToken(null);
      setUser(null);
      navigate('/login', { replace: true });
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, [navigate]);

  const saveSession = (payload) => {
    invalidateRequestCache();
    localStorage.setItem(TOKEN_KEY, payload.token);
    setToken(payload.token);
    setUser(payload.user);
  };

  const login = async (values) => {
    const { data } = await loginUser(values);
    saveSession(data);
    navigate('/', { replace: true });
    return data;
  };

  const register = async (values) => {
    const { data } = await registerUser(values);
    saveSession(data);
    navigate('/', { replace: true });
    return data;
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    invalidateRequestCache();
    disconnectSocket();
    setToken(null);
    setUser(null);
    navigate('/login', { replace: true });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        authReady,
        isAuthenticated: Boolean(token && user),
        login,
        register,
        refreshUser,
        updateSessionUser,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
