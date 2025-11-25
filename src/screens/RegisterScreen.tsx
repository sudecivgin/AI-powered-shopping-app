import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from 'react';
import { Appearance } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LightTheme, DarkTheme } from "../theme/Theme";


type ThemeType = 'light' | 'dark';

const STORAGE_KEY = '@app_theme';

type ThemeContextType = {
  theme: ThemeType;
  toggleTheme: () => void;
  colors: typeof LightTheme;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeType>('light');

  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored === 'light' || stored === 'dark') {
          setTheme(stored);
        } else {
          const system =
            Appearance.getColorScheme() === 'dark' ? 'dark' : 'light';
          setTheme(system);
        }
      } catch {
        const system =
          Appearance.getColorScheme() === 'dark' ? 'dark' : 'light';
        setTheme(system);
      }
    })();
  }, []);

  const toggleTheme = async () => {
    const next: ThemeType = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, next);
    } catch {}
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
  if (!ctx) {
    throw new Error('useAppTheme must be used inside ThemeProvider');
  }
  return ctx;
};
