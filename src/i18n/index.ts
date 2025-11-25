import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import * as RNLocalize from 'react-native-localize';

import en from './en.json';
import tr from './tr.json';

const resources = {
  en: { translation: en },
  tr: { translation: tr },
};

function getDeviceLanguage(): 'en' | 'tr' {
  const locales = RNLocalize.getLocales();
  if (!locales || locales.length === 0) return 'en';

  const code = locales[0].languageCode;
  if (code === 'tr') return 'tr';
  return 'en';
}

i18n.use(initReactI18next).init({
  resources,
  lng: getDeviceLanguage(), 
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
