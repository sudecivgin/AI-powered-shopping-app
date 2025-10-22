import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import type { BackendProduct } from '../types/product';

function formatPrice(n?: number, currency?: string) {
  if (typeof n !== 'number') return '';
  return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: currency || 'TRY' }).format(n);
}

export default function ProductCard({ item }: { item: BackendProduct }) {
  return (
    <View style={s.card}>
      {!!item.imageUrl && <Image source={{ uri: item.imageUrl }} style={s.img} />}
      <View style={{ flex: 1 }}>
        <Text numberOfLines={2} style={s.title}>{item.productName}</Text>
        {!!item.description && <Text numberOfLines={1} style={s.sub}>{item.description}</Text>}

        <View style={s.footer}>
          <Text style={s.price}>{formatPrice(item.price, item.currency)}</Text>
          {!!item.platformName && <Text style={s.platform}>{item.platformName}</Text>}
        </View>

        <TouchableOpacity onPress={() => Linking.openURL(item.productUrl)} style={s.linkBtn}>
          <Text style={s.linkText}>Ürüne Git</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: 14,
    padding: 14,
    borderRadius: 18,
    backgroundColor: '#151a23',
    borderWidth: 1,
    borderColor: '#232a35',
    marginBottom: 14
  },
  img: { width: 84, height: 84, borderRadius: 12, backgroundColor: '#1e2430' },
  title: { fontSize: 16, fontWeight: '800', color: '#e8eaed' },
  sub: { fontSize: 12, color: '#9aa0a6', marginTop: 4 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  price: { fontSize: 16, fontWeight: '800', color: '#e8eaed' },
  platform: { fontSize: 12, color: '#8aa4ff' },
  linkBtn: {
    marginTop: 10, alignSelf: 'flex-start',
    paddingVertical: 6, paddingHorizontal: 10,
    backgroundColor: '#0b5cff', borderRadius: 10
  },
  linkText: { color: '#fff', fontWeight: '700' }
});
