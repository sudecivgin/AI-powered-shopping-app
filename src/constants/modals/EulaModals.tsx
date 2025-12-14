import React, { useRef, useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  NativeSyntheticEvent,
  NativeScrollEvent,
  Platform,
} from 'react-native';
import Fonts from '../Fonts';
import { useAppTheme } from '../../theme/ThemeContext';
import { useTranslation } from 'react-i18next';

type EulaModalProps = {
  visible: boolean;
  onAccepted: () => void;
};

const EulaModal: React.FC<EulaModalProps> = ({ visible, onAccepted }) => {
  const { colors } = useAppTheme();
  const { t } = useTranslation();
  const scrollRef = useRef<ScrollView>(null);

  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isAtBottom, setIsAtBottom] = useState(false);

  useEffect(() => {
    if (visible) {
      setChecked(false);
      setSaving(false);
      setIsAtBottom(false);

      // Açılınca en üste al: ilk render’da “aşağıdan başlamasın”
      requestAnimationFrame(() => {
        scrollRef.current?.scrollTo({ y: 0, animated: false });
      });
    }
  }, [visible]);

  const handleAccept = async () => {
    // ✅ artık hem checkbox hem “sona inme” şartı var
    if (!checked || !isAtBottom || saving) return;
    try {
      setSaving(true);
      onAccepted();
    } finally {
      setSaving(false);
    }
  };

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;

    const paddingToBottom = 16;
    const reachedBottom =
      layoutMeasurement.height + contentOffset.y >= contentSize.height - paddingToBottom;

    if (reachedBottom && !isAtBottom) setIsAtBottom(true);
  };

  const bottomEnabled = isAtBottom; // sadece görünür/aktif olsun

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      presentationStyle="overFullScreen"
    >
      <View style={styles.backdrop}>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          {/* HEADER */}
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>{t('eula.title')}</Text>
            <Text style={[styles.subtitle, { color: colors.text + 'AA' }]}>
              {t('eula.subtitle')}
            </Text>
          </View>

          {/* METİN */}
          <ScrollView
            ref={scrollRef}
            style={styles.textContainer}
            contentContainerStyle={styles.textContent}
            showsVerticalScrollIndicator
            onScroll={handleScroll}
            scrollEventThrottle={16}
          >
            <Text style={[styles.text, { color: colors.text }]}>{t('eula.body')}</Text>
          </ScrollView>

          {/* ✅ ALT KISIM: HER ZAMAN VAR, SADECE GÖRÜNÜR/AKTİF DEĞİL */}
          <View
            style={[
              styles.bottomArea,
              { opacity: bottomEnabled ? 1 : 0, height: bottomEnabled ? undefined : 0 },
            ]}
            pointerEvents={bottomEnabled ? 'auto' : 'none'}
          >
            <Pressable style={styles.checkboxRow} onPress={() => setChecked((p) => !p)}>
              <View
                style={[
                  styles.checkbox,
                  {
                    borderColor: colors.primary,
                    backgroundColor: checked ? colors.primary : 'transparent',
                  },
                ]}
              >
                {checked && <View style={styles.checkboxInner} />}
              </View>

              <Text style={[styles.checkboxText, { color: colors.text }]}>
                {t('eula.checkboxText')}
              </Text>
            </Pressable>

            <Pressable
              onPress={handleAccept}
              disabled={!checked || saving || !isAtBottom}
              style={[
                styles.acceptBtn,
                { backgroundColor: colors.primary },
                (!checked || saving || !isAtBottom) && { opacity: 0.5 },
              ]}
            >
              <Text style={styles.acceptText}>{saving ? t('eula.saving') : t('eula.accept')}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default EulaModal;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'android' ? 10 : 0,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    height: '72%', // ✅ maxHeight yerine sabit yükseklik: zıplama azalır
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 14,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  header: { marginBottom: 10 },
  title: { fontFamily: Fonts.bold, fontSize: 18, textAlign: 'center' },
  subtitle: { marginTop: 6, fontFamily: Fonts.bold, fontSize: 12, textAlign: 'center' },

  textContainer: {
    flex: 1, // ✅ metin alanı sabit büyüsün
    borderRadius: 16,
  },
  textContent: { paddingHorizontal: 4, paddingBottom: 10 },
  text: { fontFamily: Fonts.regular, fontSize: 13, lineHeight: 20, textAlign: 'left' },

  bottomArea: {
    marginTop: 10,
  },
  checkboxRow: {
    flexDirection: 'row',
    marginBottom: 10,
    alignItems: 'center',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  checkboxInner: { width: 11, height: 11, backgroundColor: '#fff', borderRadius: 3 },
  checkboxText: { flex: 1, fontFamily: Fonts.bold, fontSize: 12 },
  acceptBtn: {
    borderRadius: 999,
    paddingVertical: 11,
    alignItems: 'center',
  },
  acceptText: { fontFamily: Fonts.bold, color: '#000', fontSize: 14 },
});
