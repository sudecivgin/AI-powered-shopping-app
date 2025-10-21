import React, { useState } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  Text,
  Pressable,
  Keyboard,
  FlatList,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Alert,
} from 'react-native';
import { RFValue } from 'react-native-responsive-fontsize';
import Colors from '../constants/Colors';
import Fonts from '../constants/Fonts';
import api from '../lib/api';

type BackendProduct = {
  platformName: string;
  productName: string;
  description: string;
  productUrl: string;
  price: number;
  currency: string;
  imageUrl: string;
  scrapedDate: string;
};

export default function HomeScreen() {
  const [url, setUrl] = useState('');
  const [products, setProducts] = useState<BackendProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleAnalyze = async () => {
    const value = url.trim();
    if (!value) {
      setError('Please enter a URL.');
      return;
    }
    if (!/^https?:\/\//i.test(value)) {
      setError('Enter a valid URL (must start with http/https).');
      return;
    }

    setError('');
    Keyboard.dismiss();
    setLoading(true);
    setProducts([]);

    try {
      const res = await api.get<BackendProduct[] | { products: BackendProduct[] }>(
        '/api/ProductScraping/scrape',
        { params: { productUrl: value } }
      );

      const list = Array.isArray(res.data)
        ? res.data
        : (res.data as any)?.products ?? [];

      setProducts(list);

      if (!list.length) setError('No products found for this URL.');
    } catch (e: any) {
      console.error('API HATA:', e?.message, e?.response?.status, e?.config?.url);
      setError(e?.response?.data?.error ?? 'The products could not be received. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const openUrl = async (productUrl?: string) => {
    if (!productUrl) return;
    try {
      const supported = await Linking.canOpenURL(productUrl);
      if (supported) await Linking.openURL(productUrl);
      else Alert.alert('Cannot open', 'This link cannot be opened:' + productUrl);
    } catch (err) {
      console.warn('openUrl error', err);
    }
  };

  const formatPrice = (price?: number, currency?: string) => {
    if (price == null) return '-';
    try {
      const actual = price;
      return `${Number(actual).toLocaleString('tr-TR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })} ${currency ?? ''}`.trim();
    } catch {
      return `${price} ${currency ?? ''}`;
    }
  };

  const platformColor = (name?: string) => {
    const n = (name || '').toLowerCase();
    if (n.includes('trendyol')) return '#f59e0b';
    if (n.includes('amazon')) return '#60a5fa';   
    return '#94a3b8'; 
  };

  const renderItem = ({ item }: { item: BackendProduct }) => {
    const date = new Date(item.scrapedDate);
    const prettyDate = isNaN(date.getTime())
      ? item.scrapedDate
      : date.toLocaleString('tr-TR');

    const pColor = platformColor(item.platformName);

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => openUrl(item.productUrl)}
        activeOpacity={0.85}
      >
        <View style={styles.thumbWrap}>
          {!!item.imageUrl ? (
            <Image source={{ uri: item.imageUrl }} style={styles.image} resizeMode="contain" />
          ) : (
            <View style={styles.imageFallback}>
              <Text style={styles.imageFallbackText}>No Image</Text>
            </View>
          )}
        </View>

        <View style={styles.meta}>
          <Text numberOfLines={2} style={styles.productName}>
            {item.productName}
          </Text>

          {!!item.description && (
            <Text numberOfLines={1} style={styles.desc}>
              {item.description}
            </Text>
          )}

          <View style={styles.row}>
            <Text style={styles.price}>{formatPrice(item.price, item.currency)}</Text>

            <View style={[styles.badge, { borderColor: pColor }]}>
              <View style={[styles.dot, { backgroundColor: pColor }]} />
              <Text style={[styles.badgeText, { color: pColor }]} numberOfLines={1}>
                {item.platformName}
              </Text>
            </View>
          </View>

          <Text style={styles.date} numberOfLines={1}>
            Veri: {prettyDate}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>

      <View style={styles.rowTop}>
        <TextInput
          value={url}
          onChangeText={(t) => {
            setUrl(t);
            if (error) setError('');
          }}
          placeholder="Brings the product URL here."
          placeholderTextColor="#94a3b8"
          style={styles.input}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          returnKeyType="done"
          onSubmitEditing={handleAnalyze}
        />

        <Pressable
          style={({ pressed }) => [styles.button, pressed && { opacity: 0.9 }]}
          onPress={handleAnalyze}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Analyze</Text>
          )}
        </Pressable>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <FlatList
        data={products}
        keyExtractor={(item, idx) => `${item.platformName}_${idx}`}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          !loading && !error ? (
            <Text style={styles.hint}>
When you enter the URL and press Analysis, the products are listed here according to platforms.            </Text>
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0b1220',
    paddingHorizontal: RFValue(16),
    paddingTop: RFValue(55),
  },

  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: RFValue(8),
    marginBottom: RFValue(25),
  },

  input: {
    flex: 1,
    backgroundColor: '#0f172a',
    borderRadius: RFValue(14),
    paddingHorizontal: RFValue(14),
    paddingVertical: RFValue(12),
    color: '#e5e7eb',
    fontSize: RFValue(14),
    fontFamily: Fonts.bold,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.25)',
  },

  button: {
    backgroundColor: Colors.primary ?? '#14a5a3',
    borderRadius: RFValue(14),
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: RFValue(14),
    height: RFValue(44),
  },
  buttonText: { color: '#fff', fontFamily: Fonts.bold, fontSize: RFValue(14) },

  error: {
    color: '#fca5a5',
    fontFamily: Fonts.bold,
    marginBottom: RFValue(8),
    textAlign: 'center',
  },

  hint: {
    color: '#94a3b8',
    fontFamily: Fonts.bold,
    marginTop: RFValue(20),
    textAlign: 'center',
  },

  list: {
    paddingVertical: RFValue(8),
    paddingBottom: RFValue(24),
  },

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    borderRadius: RFValue(16),
    padding: RFValue(12),
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.20)',
    marginBottom: RFValue(14),
  },

  thumbWrap: {
    width: RFValue(88),
    height: RFValue(88),
    borderRadius: RFValue(12),
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: RFValue(12),
  },
  image: { width: '90%', height: '90%' },
  imageFallback: {
    width: '90%',
    height: '90%',
    borderRadius: RFValue(10),
    backgroundColor: '#e5e7eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageFallbackText: { color: '#64748b', fontFamily: Fonts.bold, fontSize: RFValue(10) },

  meta: { flex: 1 },
  productName: { fontSize: RFValue(15), fontFamily: Fonts.bold, color: '#e5e7eb' },
  desc: { marginTop: RFValue(4), color: '#94a3b8', fontFamily: Fonts.bold, fontSize: RFValue(12) },

  row: {
    marginTop: RFValue(8),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  price: { fontSize: RFValue(15), fontFamily: Fonts.bold, color: '#ffffff' },

  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: RFValue(6),
    borderWidth: 1,
    borderRadius: RFValue(999),
    paddingVertical: RFValue(4),
    paddingHorizontal: RFValue(10),
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
  },
  dot: { width: RFValue(6), height: RFValue(6), borderRadius: RFValue(999) },
  badgeText: { fontFamily: Fonts.bold, fontSize: RFValue(12) },

  date: {
    marginTop: RFValue(6),
    color: '#64748b',
    fontFamily: Fonts.bold,
    fontSize: RFValue(11),
  },
});
