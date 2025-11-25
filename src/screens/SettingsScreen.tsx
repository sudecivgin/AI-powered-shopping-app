import React from 'react';
import { View, Text, Switch } from 'react-native';
import { useAppTheme } from '../theme/ThemeContext';

export default function SettingsScreen() {
  const { theme, colors, toggleTheme } = useAppTheme();
  const isDark = theme === 'dark';

  return (
    <View
      style={{
        flex: 1,
        padding: 20,
        justifyContent: 'center',
        backgroundColor: colors.background,
      }}
    >
      <Text
        style={{
          color: colors.text,
          fontSize: 18,
          marginBottom: 12,
        }}
      >
        Karanlık Tema
      </Text>
      <Switch value={isDark} onValueChange={toggleTheme} />
    </View>
  );
}
