import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useAppTheme } from '../theme/ThemeContext';

export default function CustomTabBar({
  state,
  descriptors: _descriptors,
  navigation,
}: BottomTabBarProps) {
  const { colors } = useAppTheme();

  return (
    <View style={styles.wrapper}>
      <View style={[styles.container, { backgroundColor: colors.card }]}>

        {state.routes.map((route, index) => {

          const isFocused = state.index === index;

          const onPress = () => {
            navigation.navigate(route.name);
          };

          // ORTADAKİ FAVORITES BUTONU
          if (route.name === 'Favorites') {
            return (
              <TouchableOpacity
                key={route.key}
                onPress={onPress}
                activeOpacity={0.9}
                style={[
                  styles.centerButton,
                  { backgroundColor: isFocused ? colors.primary : colors.card }
                ]}
              >
                <MaterialCommunityIcons
                  name={isFocused ? "heart" : "heart-outline"}
                  size={28}
                  color={isFocused ? "#fff" : colors.primary}
                />
              </TouchableOpacity>
            );
          }

          let icon = 'home-outline';

          if (route.name === 'Home') {
            icon = isFocused ? 'home' : 'home-outline';
          }

          if (route.name === 'Settings') {
            icon = isFocused ? 'cog' : 'cog-outline';
          }

          return (
            <TouchableOpacity
              key={route.key}
              onPress={onPress}
              style={styles.tab}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons
                name={icon}
                size={24}
                color={isFocused ? colors.primary : colors.text + '66'}
              />
            </TouchableOpacity>
          );
        })}

      </View>
    </View>
  );
}

const styles = StyleSheet.create({

  wrapper: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
  },

  container: {
    flexDirection: 'row',
    height: 70,
    borderRadius: 40,
    justifyContent: 'space-around',
    alignItems: 'center',

    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 8 },

    elevation: 15,
  },

  tab: {
    flex: 1,
    alignItems: 'center',
  },

  centerButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: -35,

    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },

    elevation: 10,
  },

});