import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from 'react';
import { Appearance } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { LightTheme, DarkTheme, type AppTheme } from './Theme';

type ThemeType = 'light' | 'dark';

const STORAGE_KEY = '@app_theme';

type ThemeContextType = {
  theme: ThemeType;
  toggleTheme: () => void;
  colors: AppTheme;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeType>('light');

  useEffect(() => {
    (async () => {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);

      if (saved === 'light' || saved === 'dark') {
        setTheme(saved);
      } else {
        const sys = Appearance.getColorScheme() === 'dark' ? 'dark' : 'light';
        setTheme(sys);
      }
    })();
  }, []);

  const toggleTheme = async () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    await AsyncStorage.setItem(STORAGE_KEY, next);
  };

  const colors = theme === 'dark' ? DarkTheme : LightTheme;

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, colors }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useAppTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useAppTheme must be used inside ThemeProvider');
  return ctx;
};
