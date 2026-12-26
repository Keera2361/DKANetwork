import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';

const ThemeContext = createContext(null);

const DEFAULT_THEME = {
  mode: 'light',
  accent: 'navy-emerald',
  chatWallpaper: 'solid',
  density: 'comfortable',
  fontSize: 16,
  monoCode: true,
};

export function ThemeProvider({ children }) {
  const { user } = useAuth();
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem('dkac_theme');
      return saved ? { ...DEFAULT_THEME, ...JSON.parse(saved) } : DEFAULT_THEME;
    } catch {
      return DEFAULT_THEME;
    }
  });

  useEffect(() => {
    if (user?.themePreferences) {
      setTheme((prev) => ({ ...prev, ...user.themePreferences }));
    }
  }, [user?.themePreferences]);

  useEffect(() => {
    const root = document.documentElement;
    const resolvedMode =
      theme.mode === 'system'
        ? window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light'
        : theme.mode;

    root.setAttribute('data-theme', resolvedMode);
    root.setAttribute('data-accent', theme.accent);
    root.setAttribute('data-density', theme.density);
    root.style.setProperty('--dkac-font-size', `${theme.fontSize}px`);
    localStorage.setItem('dkac_theme', JSON.stringify(theme));
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, DEFAULT_THEME }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
