import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  FlatList,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ProductCard from '../components/ProductCard';
import Fonts from '../constants/Fonts';
import { api } from '../lib/api';
import type { BackendProduct } from '../types/product';

const FAV_KEY = 'favorites:v1';

export default function FavoritesScreen() {
  const [favorites, setFavorites] = useState<string[]>([]);
  const [products, setProducts] = useState<BackendProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const nav = useNavigation<any>();

  const loadFavorites = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(FAV_KEY);
      const urls: string[] = raw ? JSON.parse(raw) : [];
      setFavorites(urls);
    } catch {
      setFavorites([]);
    }
  }, []);

  const loadProducts = useCallback(async () => {
    setErr('');
    setLoading(true);
    try {
      const res = await api.get<BackendProduct[]>('/scrape');
      setProducts(res.data ?? []);
    } catch {
      setErr('The products could not be received. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFavorites();
    loadProducts();
  }, [loadFavorites, loadProducts]);

  useFocusEffect(
    useCallback(() => {
      loadFavorites();
    }, [loadFavorites]),
  );

  const favoriteProducts = useMemo(() => {
    if (!favorites.length) return [];
    const set = new Set(favorites);
    return products.filter(p => p.productUrl && set.has(p.productUrl));
  }, [favorites, products]);

  const toggleSelect = (item: BackendProduct) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(item.productUrl)) next.delete(item.productUrl);
      else next.add(item.productUrl);
      return next;
    });
  };

  // Seçim modundan çık
  const cancelSelection = () => {
    setSelected(new Set());
  };

  const selectionMode = selected.size > 0;
  const canCompare = selected.size >= 2;

  const onCompare = () => {
    const chosen = favoriteProducts.filter(p => selected.has(p.productUrl));
    nav.navigate('CompareScreen', { items: chosen });
  };

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      <FlatList
        data={favoriteProducts}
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
                <TouchableOpacity onPress={cancelSelection} style={s.cancelBtn}>
                  <Text style={s.cancelText}>İptal</Text>
                </TouchableOpacity>
              )}
            </View>

            {loading && (
              <View style={s.center}>
                <ActivityIndicator />
                <Text style={s.muted}>Loading…</Text>
              </View>
            )}

            {!!err && <Text style={s.error}>{err}</Text>}

            {!loading && !err && favoriteProducts.length === 0 && (
              <Text style={s.muted}>Favorite product not found.</Text>
            )}
          </View>
        }
        keyboardShouldPersistTaps="handled"
      />

      {selectionMode && (
        <TouchableOpacity
          activeOpacity={canCompare ? 0.7 : 1}
          onPress={canCompare ? onCompare : undefined}
          style={[s.fab, !canCompare && s.fabDisabled]}
        >
          <Text style={s.fabText}>Karşılaştır</Text>
          <Text style={s.fabCount}>{selected.size}</Text>
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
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
  center: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    justifyContent: 'center',
    marginBottom: 8,
  },
  muted: {
    color: '#9aa0a6',
    textAlign: 'center',
    fontFamily: Fonts.semiBold,
    marginBottom: 8,
  },
  error: {
    color: '#ff6b6b',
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
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 6,
  },
  fabDisabled: { opacity: 0.4 },
  fabText: { color: '#fff', fontWeight: '800' },
  fabCount: {
    color: '#0d0f14',
    fontWeight: '900',
    backgroundColor: '#ffffff',
    paddingHorizontal: 8,
    borderRadius: 10,
    overflow: 'hidden',
  },
});