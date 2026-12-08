import { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext();

let inMemoryTheme = null;

function getStoredTheme() {
  try {
    const saved = localStorage.getItem('simba-theme');
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
  } catch (e) {}
  return inMemoryTheme;
}

function setStoredTheme(themeName) {
  inMemoryTheme = themeName;
  try {
    localStorage.setItem('simba-theme', themeName);
  } catch (e) {}
}

function applyThemeToDOM(themeName) {
  const isDark = themeName === 'dark';
  const root = document.documentElement;
  const body = document.body;

  if (isDark) {
    root.classList.add('dark');
    root.classList.remove('light');
    if (body) {
      body.classList.add('dark');
      body.classList.remove('light');
    }
    root.setAttribute('data-theme', 'dark');
    if (body) body.setAttribute('data-theme', 'dark');
    root.style.colorScheme = 'dark';
  } else {
    root.classList.remove('dark');
    root.classList.add('light');
    if (body) {
      body.classList.remove('dark');
      body.classList.add('light');
    }
    root.setAttribute('data-theme', 'light');
    if (body) body.setAttribute('data-theme', 'light');
    root.style.colorScheme = 'light';
  }

  const metaColorScheme = document.querySelector('meta[name="color-scheme"]');
  if (metaColorScheme) {
    metaColorScheme.setAttribute('content', isDark ? 'dark' : 'light');
  }

  setStoredTheme(themeName);
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    const stored = getStoredTheme();
    if (stored === 'dark' || stored === 'light') {
      return stored;
    }
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  });

  const isDark = theme === 'dark';

  // Apply theme to DOM on mount and whenever theme changes
  useEffect(() => {
    applyThemeToDOM(theme);
  }, [theme]);

  // Listen to OS system theme changes ONLY if user has no stored preference
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e) => {
      const stored = getStoredTheme();
      if (!stored) {
        const next = e.matches ? 'dark' : 'light';
        applyThemeToDOM(next);
        setThemeState(next);
      }
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const toggleTheme = () => {
    setThemeState((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      applyThemeToDOM(next);
      return next;
    });
  };

  const setTheme = (newTheme) => {
    if (newTheme === 'dark' || newTheme === 'light') {
      applyThemeToDOM(newTheme);
      setThemeState(newTheme);
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, isDark, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
