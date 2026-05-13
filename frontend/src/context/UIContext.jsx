import {
  createContext,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useState
} from 'react';
import { THEME_KEY } from '../utils/constants.js';

export const UIContext = createContext(null);

export function UIProvider({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(window.innerWidth >= 1024);
  const [themeMode, setThemeMode] = useState(localStorage.getItem(THEME_KEY) || 'neon');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setSidebarOpen(true);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('theme-midnight', themeMode === 'midnight');
    localStorage.setItem(THEME_KEY, themeMode);
  }, [themeMode]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearchQuery(deferredSearchQuery.trim());
    }, 220);

    return () => window.clearTimeout(timeoutId);
  }, [deferredSearchQuery]);

  const toggleTheme = useCallback(() => {
    setThemeMode((current) => (current === 'neon' ? 'midnight' : 'neon'));
  }, []);

  const updateSearchQuery = useCallback((value) => {
    setSearchQuery(value);
  }, []);

  const contextValue = useMemo(
    () => ({
      sidebarOpen,
      setSidebarOpen,
      themeMode,
      toggleTheme,
      setSearchQuery: updateSearchQuery,
      debouncedSearchQuery
    }),
    [sidebarOpen, themeMode, toggleTheme, updateSearchQuery, debouncedSearchQuery]
  );

  return <UIContext.Provider value={contextValue}>{children}</UIContext.Provider>;
}
