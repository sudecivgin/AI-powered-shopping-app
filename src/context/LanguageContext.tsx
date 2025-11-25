import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n from '../i18n';

type Language = 'en' | 'tr';

type LanguageContextType = {
  language: Language;
  setLanguage: (lng: Language) => void;
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const STORAGE_KEY = '@app_language';

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>('en');

  useEffect(() => {
    const loadLanguage = async () => {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      if (saved === 'en' || saved === 'tr') {
        setLanguageState(saved);
        i18n.changeLanguage(saved);
      } else {
        const current = i18n.language.startsWith('tr') ? 'tr' : 'en';
        setLanguageState(current);
      }
    };

    loadLanguage();
  }, []);

  const setLanguage = (lng: Language) => {
    setLanguageState(lng);
    i18n.changeLanguage(lng);
    AsyncStorage.setItem(STORAGE_KEY, lng).catch(() => {});
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
};
