import React, { useEffect, useState } from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import type { BackendProduct } from '../types/product';
import { isFavorite, toggleFavorite } from '../storage/favorites';
import { useAppTheme } from '../theme/ThemeContext';

type Props = {
  item: BackendProduct;
  selectable?: boolean;
  selected?: boolean;
  onToggleSelect?: () => void;
};

function formatPrice(n?: number | string, currency?: string) {
  if (n === undefined || n === null) return '—';

  const toNumber = (val: number | string) => {
    if (typeof val === 'number') return val;
    const cleaned = String(val)
      .replace(/[^\d,.-]/g, '') // para dışı sembolleri sil
      .replace(/\.(?=\d{3}(\D|$))/g, '') // binlik ayırıcı noktaları sil
      .replace(',', '.'); // virgülü ondalık yap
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

export default function ProductCard({ item, selectable, selected, onToggleSelect }: Props) {
  const { colors } = useAppTheme();
  const [isFav, setIsFav] = useState(false);

  const platformLogos: Record<string, any> = {
  trendyol: require('../assets/trendyol.png'),
  amazon: require('../assets/amazon.png'),
  n11: require('../assets/n11.png'),
};
const platformKey = item.platformName?.toLowerCase();
const platformLogo = platformKey ? platformLogos[platformKey] : undefined;

  useEffect(() => {
    (async () => setIsFav(await isFavorite(item.productUrl)))();
  }, [item.productUrl]);

  const onHeart = async () => {
    const nowFav = await toggleFavorite(item);
    setIsFav(nowFav);
  };

  const handlePress = () => {
    if (selectable) {
      onToggleSelect?.();
      return;
    }
    if (item.productUrl) Linking.openURL(item.productUrl).catch(() => {});
  };

  const handleLongPress = () => {
    onToggleSelect?.();
  };

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      style={[
        s.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.card,
        },
        selected && [
          s.cardSelected,
          {
            borderColor: colors.primary,
            backgroundColor: colors.primary + '16', // hafif highlight
          },
        ],
      ]}
      onPress={handlePress}
      onLongPress={handleLongPress}
      delayLongPress={500}
      accessibilityRole="button"
    >
      {(selectable || selected) && (
        <View
          style={[
            s.checkbox,
            {
              backgroundColor: colors.card + 'dd',
            },
          ]}
        >
          <Icon
            name={selected ? 'checkbox' : 'square-outline'}
            size={24}
            color={selected ? colors.primary : colors.text + '77'}
          />
        </View>
      )}

      {!!item.imageUrl && (
        <Image
          source={{ uri: item.imageUrl }}
          style={[s.img, { backgroundColor: colors.background }]}
        />
      )}

      <View style={{ flex: 1 }}>
        <View style={s.header}>
    <Text numberOfLines={2} style={[s.title, { color: colors.text }]}>
  {String((item as any).productName ?? (item as any).name ?? 'Ürün')}
</Text>



          {!selectable && (
            <TouchableOpacity
              onPress={onHeart}
              style={s.heartBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Icon
                name={isFav ? 'heart' : 'heart-outline'}
                size={22}
                color={isFav ? '#ff4d6d' : colors.text + '55'}
              />
            </TouchableOpacity>
          )}
        </View>

        {!!item.description && (
          <Text
            numberOfLines={1}
            style={[s.sub, { color: colors.text + '99' }]}
          >
            {item.description}
          </Text>
        )}

       <View style={s.footer}>
  <Text style={[s.price, { color: colors.text }]}>
    {formatPrice(item.price, item.currency)}
  </Text>

  {!!item.platformName && (
    <View style={s.platformContainer}>
      {platformLogo && (
        <Image
          source={platformLogo}
          style={s.platformLogo}
          resizeMode="contain"
        />
      )}

      <Text style={[s.platform, { color: colors.primary }]}>
        {item.platformName}
      </Text>
    </View>
  )}
</View>
        {!selectable && (
          <View
            style={[
              s.linkBtn,
              { backgroundColor: colors.primary },
            ]}
          >
            <Text style={s.linkText}>Go to Product</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  card: {
    position: 'relative',
    flexDirection: 'row',
    gap: 14,
    padding: 14,
    borderRadius: 18,
    backgroundColor: '#151a23', // tema ile override ediliyor
    borderWidth: 1,
    borderColor: '#232a35', // tema override
    marginBottom: 14,
  },
  cardSelected: {
    borderColor: '#1a803fff',
    backgroundColor: '#102118',
    borderWidth: 2,
  },
  checkbox: {
    position: 'absolute',
    top: 10,
    right: 10,
    zIndex: 2,
    backgroundColor: '#151a23dd',
    borderRadius: 4,
    padding: 2,
  },
  img: {
    width: 84,
    height: 84,
    borderRadius: 12,
    backgroundColor: '#1e2430',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  title: {
    flex: 1,
    fontSize: 16,
    fontWeight: '800',
    color: '#e8eaed',
    marginRight: 10,
    lineHeight: 20,
  },
  heartBtn: {
    padding: 4,
    marginLeft: 8,
  },
  sub: {
    fontSize: 12,
    color: '#9aa0a6',
    marginTop: 2,
    lineHeight: 16,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  price: {
    fontSize: 16,
    fontWeight: '800',
    color: '#e8eaed',
  },
  platform: {
    fontSize: 12,
    color: '#8aa4ff',
    fontWeight: '600',
  },
  linkBtn: {
    marginTop: 10,
    alignSelf: 'flex-start',
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: '#14a5a3',
    borderRadius: 8,
  },
  linkText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 12,
  },
  platformContainer: {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 6,
},

platformLogo: {
  width: 18,
  height: 18,
},
});
