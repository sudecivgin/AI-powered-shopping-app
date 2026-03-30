import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View, Image } from 'react-native';
import { useAppTheme } from "../../theme/ThemeContext";
import { scaleFontSize, scaleHeight, scaleWidth } from '../../utils/responsive';
import { useTranslation } from "react-i18next";
import Fonts from '../../constants/Fonts'
type Props = {
  visible: boolean;
};

export default function NoConnectionModal({ visible }: Props) {

  const [closed, setClosed] = useState(false);

  const { theme, colors } = useAppTheme();
  const { t } = useTranslation();

  const isDark = theme === "dark";

  if (!visible || closed) return null;

  return (
    <Modal transparent animationType="fade" statusBarTranslucent>

      <View
        style={[
          styles.overlay,
          {
            backgroundColor: isDark
              ? "rgba(0,0,0,0.6)"
              : "rgba(0,0,0,0.3)",
          },
        ]}
      >

        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.card
            }
          ]}
        >

          <Image
            source={require("../../assets/icons/connection.png")}
            style={{
              width: scaleWidth(58),
              height: scaleHeight(58),
              resizeMode: "contain"
            }}
          />

          <Text
            style={[
              styles.title,
              { color: colors.text }
            ]}
          >
            {t("network.noConnectionTitle")}
          </Text>

          <Text
            style={[
              styles.description,
              { color: colors.text }
            ]}
          >
            {t("network.noConnectionDescription")}
          </Text>

          <Pressable
            style={[
              styles.button,
              { backgroundColor: colors.primary }
            ]}
            onPress={() => setClosed(true)}
          >
            <Text
              style={[
                styles.buttonText,
                { color: colors.text }
              ]}
            >
              {t("common.ok")}
            </Text>
          </Pressable>

        </View>
      </View>

    </Modal>
  );
}

const styles = StyleSheet.create({

  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: scaleWidth(24),
  },

  card: {
    width: '90%',
    borderRadius: 20,
    paddingVertical: scaleHeight(24),
    paddingHorizontal: scaleWidth(20),
    alignItems: 'center',
  },

  title: {
    marginTop: scaleHeight(10),
    fontSize: scaleFontSize(18),
    fontWeight: '700',
        fontFamily: Fonts.semiBold,

  },

  description: {
    marginTop: scaleHeight(8),
    textAlign: 'center',
    fontSize: scaleFontSize(14),
    fontWeight: '600',
    lineHeight: scaleFontSize(20),
        fontFamily: Fonts.bold,

  },

  button: {
    marginTop: scaleHeight(20),
    width: '100%',
    height: scaleHeight(48),
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  buttonText: {
    fontSize: scaleFontSize(16),
    fontWeight: '600',
  },

});