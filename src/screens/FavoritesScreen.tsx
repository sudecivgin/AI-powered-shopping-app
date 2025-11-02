// src/screens/FavoritesScreen.tsx
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  FlatList,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Image,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ProductCard from '../components/ProductCard';
import Fonts from '../constants/Fonts';
import type { BackendProduct } from '../types/product';
import { getFavorites, type FavItem } from '../storage/favorites';

export default function FavoritesScreen() {
  const [favorites, setFavorites] = useState<FavItem[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [showCompare, setShowCompare] = useState(false);

  const load = useCallback(async () => {
    const list = await getFavorites();
    setFavorites(list);
  }, []);

  useEffect(() => { load(); }, [load]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const toggleSelect = (item: BackendProduct) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(item.productUrl)) next.delete(item.productUrl);
      else next.add(item.productUrl);
      return next;
    });
  };

  const selectionMode = selected.size > 0;
  const canCompare = selected.size >= 2;
  const empty = favorites.length === 0;

  const chosen = useMemo(
    () => favorites.filter(p => selected.has(p.productUrl)),
    [favorites, selected]
  );

  const onCompare = () => {
    if (canCompare) setShowCompare(true);
  };

  return (
    <SafeAreaView style={s.safe} edges={['top','bottom']}>
      <FlatList
        data={favorites}
        keyExtractor={(item) => item.productUrl}
        renderItem={({ item }) => (
          <ProductCard
            item={item}
            selectable={selectionMode}
            selected={selected.has(item.productUrl)}
            onToggleSelect={() => toggleSelect(item)}
          />
        )}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.list}
        ListHeaderComponent={
          <View style={s.header}>
            <View style={s.titleRow}>
              <Text style={s.title}>
                {selectionMode ? `Seçili: ${selected.size}` : 'Favorites'}
              </Text>
              {selectionMode && (
                <TouchableOpacity onPress={() => setSelected(new Set())} style={s.cancelBtn}>
                  <Text style={s.cancelText}>Cancel</Text>
                </TouchableOpacity>
              )}
            </View>
            {empty && <Text style={s.muted}>Favorite product not found.</Text>}
          </View>
        }
        keyboardShouldPersistTaps="handled"
      />

      {selectionMode && (
        <TouchableOpacity
          activeOpacity={canCompare ? 0.7 : 1}
          onPress={onCompare}
          style={[s.fab, !canCompare && s.fabDisabled]}
        >
          <Text style={s.fabText}>Compare</Text>
          <Text style={s.fabCount}>{selected.size}</Text>
        </TouchableOpacity>
      )}

      {/* Karşılaştırma Modalı */}
      <CompareModal
        visible={showCompare}
        items={chosen}
        onClose={() => setShowCompare(false)}
      />
    </SafeAreaView>
  );
}


type CompareModalProps = {
  visible: boolean;
  items: FavItem[];
  onClose: () => void;
};

function formatPrice(n?: number, currency?: string) {
  if (typeof n !== 'number') return '—';
  return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: currency || 'TRY' }).format(n);
}

function CompareModal({ visible, items, onClose }: CompareModalProps) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={cs.backdrop}>
        <View style={cs.sheet}>
          <View style={cs.sheetHeader}>
            <Text style={cs.sheetTitle}>To compare ({items.length})</Text>
            <TouchableOpacity onPress={onClose}><Text style={cs.close}>Close</Text></TouchableOpacity>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={cs.cards}>
            {items.map(item => (
              <View key={item.productUrl} style={cs.card}>
                {!!item.imageUrl && <Image source={{ uri: item.imageUrl }} style={cs.img} />}
                <Text numberOfLines={2} style={cs.name}>{item.productName}</Text>
                <Text style={cs.price}>{formatPrice(item.price, item.currency)}</Text>
                {!!item.platformName && <Text style={cs.platform}>{item.platformName}</Text>}
              </View>
            ))}
          </ScrollView>

          <View style={cs.table}>
            <Row label="Fiyat">
              {items.map(p => <Value key={p.productUrl}>{formatPrice(p.price, p.currency)}</Value>)}
            </Row>

            <Row label="Platform">
              {items.map(p => <Value key={p.productUrl}>{p.platformName || '—'}</Value>)}
            </Row>

            <Row label="URL">
              {items.map(p => (
                <Text key={p.productUrl} numberOfLines={1} style={cs.cellUrl}>
                  {p.productUrl}
                </Text>
              ))}
            </Row>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={cs.row}>
      <Text style={cs.cellLabel}>{label}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={cs.rowCells}>{children}</View>
      </ScrollView>
    </View>
  );
}

function Value({ children }: { children: React.ReactNode }) {
  return <Text style={cs.cellValue}>{children}</Text>;
}

const s = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#0d0f14',
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    marginBottom: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    position: 'relative',
  },
  title: {
    color: '#fff',
    fontSize: 22,
    fontFamily: Fonts.semiBold,
    textAlign: 'center',
  },
  cancelBtn: {
    position: 'absolute',
    right: 0,
    paddingVertical: 4,
    paddingHorizontal: 12,
    backgroundColor: '#1f2937',
    borderRadius: 8,
  },
  cancelText: {
    color: '#14a5a3',
    fontSize: 14,
    fontFamily: Fonts.semiBold,
  },
  list: {
    paddingBottom: 96,
    paddingHorizontal: 16,
  },
  muted: {
    color: '#9aa0a6',
    textAlign: 'center',
    fontFamily: Fonts.semiBold,
    marginBottom: 8,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 20,
    backgroundColor: '#14a5a3',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    elevation: 6,
  },
  fabDisabled: {
    opacity: 0.4,
  },
  fabText: {
    color: '#fff',
    fontWeight: '800',
  },
  fabCount: {
    color: '#0d0f14',
    fontWeight: '900',
    backgroundColor: '#fff',
    paddingHorizontal: 8,
    borderRadius: 10,
    overflow: 'hidden',
  },
});

const cs = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: '#0009',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#0f141d',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 16,
    maxHeight: '85%',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sheetTitle: {
    color: '#fff',
    fontFamily: Fonts.semiBold,
    fontSize: 18,
  },
  close: {
    color: '#14a5a3',
    fontFamily: Fonts.semiBold,
    fontSize: 14,
  },
  cards: {
    gap: 12,
    paddingVertical: 6,
  },
  card: {
    width: 160,
    backgroundColor: '#151a23',
    borderWidth: 1,
    borderColor: '#232a35',
    borderRadius: 12,
    padding: 10,
  },
  img: {
    width: '100%',
    height: 90,
    borderRadius: 8,
    backgroundColor: '#1e2430',
    marginBottom: 8,
  },
  name: {
    color: '#e8eaed',
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    marginBottom: 6,
  },
  price: {
    color: '#fff',
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    marginBottom: 2,
  },
  platform: {
    color: '#8aa4ff',
    fontFamily: Fonts.semiBold,
    fontSize: 12,
  },
  table: {
    marginTop: 14,
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  cellLabel: {
    width: 90,
    color: '#9aa0a6',
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    marginTop: 2,
  },
  rowCells: {
    flexDirection: 'row',
    gap: 16,
    paddingRight: 8,
  },
  cellValue: {
    minWidth: 140,
    color: '#e8eaed',
    fontFamily: Fonts.semiBold,
    fontSize: 13,
  },
  cellUrl: {
    minWidth: 140,
    color: '#9aa0a6',
    fontFamily: Fonts.semiBold,
    fontSize: 12,
  },
});
