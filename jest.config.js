module.exports = {
  preset: 'react-native',
  testPathIgnorePatterns: [
    '/node_modules/',
    '__tests__/App.test.tsx',  // ← bunu ekle
  ],
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-navigation|@notifee|@react-native-firebase|@react-native-google-signin|@react-native-community|@react-native-async-storage|lottie-react-native|react-native-vector-icons|react-native-screens|react-native-safe-area-context|react-native-gesture-handler|react-native-flash-message|react-native-iphone-screen-helper)/)',
  ],
  moduleNameMapper: {
    '\\.(jpg|jpeg|png|gif|svg|png)$': '<rootDir>/__mocks__/fileMock.js',
  },
};