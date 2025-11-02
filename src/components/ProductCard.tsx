import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import type { BackendProduct } from '../types/product';

const FAV_KEY = 'favorites:v1';

type Props = {
  item: BackendProduct;
  selectable?: boolean;
  selected?: boolean;
  onToggleSelect?: () => void;
};

function formatPrice(n?: number, currency?: string) {
  if (typeof n !== 'number') return '';
  return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: currency || 'TRY' }).format(n);
}

export default function ProductCard({ item, selectable, selected, onToggleSelect }: Props) {
  const [isFav, setIsFav] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(FAV_KEY);
        const favs: string[] = raw ? JSON.parse(raw) : [];
        setIsFav(favs.includes(item.productUrl));
      } catch (e) {
        console.log('Fav load error', e);
      }
    })();
  }, [item.productUrl]);

  const toggleFavorite = async () => {
    try {
      const raw = await AsyncStorage.getItem(FAV_KEY);
      const favs: string[] = raw ? JSON.parse(raw) : [];
      let updated: string[];

      if (favs.includes(item.productUrl)) {
        updated = favs.filter((f) => f !== item.productUrl);
        setIsFav(false);
      } else {
        updated = [...favs, item.productUrl];
        setIsFav(true);
      }
      await AsyncStorage.setItem(FAV_KEY, JSON.stringify(updated));
    } catch (e) {
      console.log('Fav save error', e);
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
      style={[s.card, selected && s.cardSelected]}
      onPress={handlePress}
      onLongPress={handleLongPress}
      delayLongPress={500}
      accessibilityRole="button"
    >
      {(selectable || selected) && (
        <View style={s.checkbox}>
          <Icon
            name={selected ? 'checkbox' : 'square-outline'}
            size={24}
            color={selected ? '#22c55e' : '#9aa0a6'}
          />
        </View>
      )}

      {!!item.imageUrl && <Image source={{ uri: item.imageUrl }} style={s.img} />}
      
      <View style={{ flex: 1 }}>
        <View style={s.header}>
          <Text numberOfLines={2} style={s.title}>{item.productName}</Text>

          {!selectable && (
            <TouchableOpacity 
              onPress={toggleFavorite} 
              style={s.heartBtn} 
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Icon
                name={isFav ? 'heart' : 'heart-outline'}
                size={22}
                color={isFav ? '#ff4d6d' : '#ccc'}
              />
            </TouchableOpacity>
          )}
        </View>

        {!!item.description && <Text numberOfLines={1} style={s.sub}>{item.description}</Text>}

        <View style={s.footer}>
          <Text style={s.price}>{formatPrice(item.price, item.currency)}</Text>
          {!!item.platformName && <Text style={s.platform}>{item.platformName}</Text>}
        </View>

        {!selectable && (
          <View style={s.linkBtn}>
            <Text style={s.linkText}>Ürüne Git</Text>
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
    backgroundColor: '#151a23',
    borderWidth: 1,
    borderColor: '#232a35',
    marginBottom: 14,
  },
  cardSelected: {
    borderColor: '#22c55e',
    backgroundColor: '#102118',
    borderWidth: 2,
  },
  checkbox: {
    position: 'absolute',
    top: 10,
    right: 10,
    zIndex: 2,
    backgroundColor: '#151a23dd',
    borderRadius: 6,
    padding: 2,
  },
  img: { 
    width: 84, 
    height: 84, 
    borderRadius: 12, 
    backgroundColor: '#1e2430' 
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
    marginLeft: 8 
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
    color: '#e8eaed' 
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
});