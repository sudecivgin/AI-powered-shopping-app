import React, { useEffect, useState } from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import type { BackendProduct } from '../types/product';
import { addFavorite, removeFavorite } from '../services/favoriteService';
import { useAppTheme } from '../theme/ThemeContext';
import Fonts from "../constants/Fonts";
import { useTranslation } from "react-i18next";

type Props = {
  item: BackendProduct;
  selectable?: boolean;
  selected?: boolean;
  onToggleSelect?: () => void;
  onFavoriteChange?: () => void;
   hidePrice?: boolean;
};

// =========================
// TIME FORMAT
// =========================
function formatLastCheck(date?: string, t?: any) {
  if (!date) return t?.("favorites.lastCheckNotAvailable") || "Not checked yet";

  try {
    const now = new Date();
    const last = new Date(date);

    const diffMs = now.getTime() - last.getTime();
    const diffMinutes = Math.floor(diffMs / (1000 * 60));

    if (diffMinutes < 1) return t?.("time.justNow") || "Just now";

    if (diffMinutes < 60) {
      return `${diffMinutes} ${t?.("time.minutesAgo") || "minutes ago"}`;
    }

    const diffHours = Math.floor(diffMinutes / 60);

    if (diffHours < 24) {
      return `${diffHours} ${t?.("time.hoursAgo") || "hours ago"}`;
    }

    const diffDays = Math.floor(diffHours / 24);

    return `${diffDays} ${t?.("time.daysAgo") || "days ago"}`;
  } catch {
    return '';
  }
}
// =========================
// PRICE FORMAT
// =========================
function formatPrice(n?: number | string, currency?: string) {
  if (n === undefined || n === null) return '—';

  const toNumber = (val: number | string) => {
    if (typeof val === 'number') return val;

    const cleaned = String(val)
      .replace(/[^\d,.-]/g, '')
      .replace(/\.(?=\d{3}(\D|$))/g, '')
      .replace(',', '.');

    const num = Number(cleaned);
    return isFinite(num) ? num : NaN;
  };

  const num = toNumber(n);

  if (isNaN(num)) {
    return String(n);
  }

  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: currency || 'TRY',
  }).format(num);
}

// =========================
// COMPONENT
// =========================
export default function ProductCard({
  item,
  selectable,
  selected,
  onToggleSelect,
  onFavoriteChange,
   hidePrice,
}: Props) {
  const { colors } = useAppTheme();
  const { t } = useTranslation();
  const [isFav, setIsFav] = useState(false);

  const platformLogos: Record<string, any> = {
    trendyol: require('../assets/icons/trendyol.png'),
    amazon: require('../assets/icons/amazon.png'),
    n11: require('../assets/icons/n11.png'),
  };

  const platformKey = item.platformName?.toLowerCase();
  const platformLogo = platformKey ? platformLogos[platformKey] : undefined;

  useEffect(() => {
    setIsFav(!!item.favoriteId);
  }, [item.favoriteId]);
  console.log("ITEM:", item);
console.log("PRODUCT PLATFORM ID:", item.productPlatformId);
console.log("ITEM:", item);
console.log("ID:", item.productPlatformId);

const onHeart = async () => {
  try {
    console.log("🔥 ITEM:", item);
    console.log("🔥 productPlatformId:", item.productPlatformId);

    if (!item.productPlatformId) {
      console.log("❌ productPlatformId YOK → FAVORITE GÖNDERİLMEDİ");
      return;
    }

    if (isFav) {
      if (item.favoriteId) {
        await removeFavorite(item.favoriteId);
      }
      setIsFav(false);
    } else {
      const res = await addFavorite(item.productPlatformId);

      if (res?.favoriteId) {
        item.favoriteId = res.favoriteId;
      }

      setIsFav(true);
    }

    onFavoriteChange?.();

  } catch (e: any) {
    console.log("Favorite error detail:", JSON.stringify(e?.response?.data));
    console.log("Favorite error url:", item.productUrl);
  }
};

  const handlePress = () => {
    if (selectable) {
      onToggleSelect?.();
      return;
    }

    if (item.productUrl) {
      Linking.openURL(item.productUrl).catch(() => {});
    }
  };

  const handleLongPress = () => {
    onToggleSelect?.();
  };

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      style={[
        s.card,
        { backgroundColor: colors.card, borderColor: colors.card },
        selected && [
          s.cardSelected,
          {
            borderColor: colors.primary,
            backgroundColor: colors.primary + '16',
          },
        ],
      ]}
      onPress={handlePress}
      onLongPress={handleLongPress}
      delayLongPress={500}
    >

      {(selectable || selected) && (
        <View style={[s.checkbox, { backgroundColor: colors.card + 'dd' }]}>
          <Icon
            name={selected ? 'checkbox' : 'square-outline'}
            size={24}
            color={selected ? colors.primary : colors.text + '77'}
          />
        </View>
      )}

      {!!item.imageUrl && (
   <View style={s.imageContainer}>
  <Image
    source={{ uri: item.imageUrl }}
    style={s.img}
    resizeMode="cover"
  />
</View>
      )}

      <View style={{ flex: 1 }}>

        <View style={s.header}>
          <Text numberOfLines={2} style={[s.title, { color: colors.text }]}>
            {String(item.productName ?? item.name ?? t("favorites.product"))}
          </Text>

          {!selectable && (
            <TouchableOpacity onPress={onHeart} style={s.heartBtn}>
              <Icon
                name={isFav ? 'heart' : 'heart-outline'}
                size={22}
                color={isFav ? '#ff4d6d' : colors.text + '55'}
              />
            </TouchableOpacity>
          )}
        </View>

        {!!item.description && (
          <Text numberOfLines={1} style={[s.sub, { color: colors.text + '99' }]}>
            {item.description}
          </Text>
        )}

    <View style={s.footer}>
  {!hidePrice && (
    <Text style={[s.price, { color: colors.text }]}>
      {formatPrice(item.price, item.currency)}
    </Text>
  )}

  {!!item.platformName && (
    <View style={s.platformContainer}>
      {platformLogo && (
        <Image source={platformLogo} style={s.platformLogo} />
      )}
    </View>
  )}
</View>
        <Text style={[s.updateText, { color: colors.text + '99' }]}>
          {t("favorites.lastCheck")}: {formatLastCheck(item.lastPriceCheckedAt)}
        </Text>

        {!selectable && (
          <View style={[s.linkBtn, { backgroundColor: colors.primary }]}>
            <Text style={s.linkText}>{t("favorites.goToProduct")}</Text>
          </View>
        )}

      </View>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: 14,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 14,
  },
  cardSelected: {
    borderWidth: 2,
  },
  checkbox: {
    position: 'absolute',
    top: 10,
    right: 10,
    zIndex: 2,
    borderRadius: 4,
    padding: 2,
  },
  imageContainer: {
  width: 94,
  height: 94,
  borderRadius: 12,
  overflow: 'hidden', // 🔥 EN ÖNEMLİSİ
  backgroundColor: '#111', // opsiyonel (dark mode uyumlu)
},
  img: {
    width: 94,
    height: 94,
    borderRadius: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  title: {
    flex: 1,
    fontSize: 17,
    marginRight: 10,
    fontFamily: Fonts.semiBold,
  },
  heartBtn: {
    padding: 4,
  },
  sub: {
    fontSize: 12,
    marginTop: 2,
    fontFamily: Fonts.semiBold,
  },

  // 🔥 FIX BURASI
  footer: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between', // 👈 EKLE
  marginTop: 8,
  },

  price: {
    fontSize: 16,
    fontFamily: Fonts.semiBold,
    flex: 1,
  },

  updateText: {
    fontSize: 11,
    marginTop: 4,
    opacity: 0.7,
    fontFamily: Fonts.semiBold,
  },
  linkBtn: {
    marginTop: 10,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  linkText: {
    color: '#fff',
    fontFamily: Fonts.semiBold,
    fontSize: 12,
  },

  // 🔥 FIX BURASI
  platformContainer: {
    width: 26,
    alignItems: 'flex-end',
    justifyContent: 'center',
      marginLeft: 'auto',
  
  },

  // 🔥 FIX BURASI
  platformLogo: {
    width: 40,
    height: 40,
    resizeMode: 'contain',
  },
});