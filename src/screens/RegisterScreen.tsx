import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Linking,
  Alert,
} from 'react-native';
import { RFValue } from 'react-native-responsive-fontsize';
import { api } from '../lib/api';
import Colors from '../constants/Colors';
import Fonts from '../constants/Fonts';
import { Pressable, TextInput } from 'react-native';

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

export default function RegisterScreen() {
  const [products, setProducts] = useState<BackendProduct[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [refreshing, setRefreshing] = useState(false);
  const [urlInput, setUrlInput] = useState(''); 
  

const fetchProducts = useCallback(async () => {
  console.log('[FE] fetchProducts çağrıldı:', new Date().toISOString());

  setError('');
  setLoading(true);

  try {
    const res = await api.get<BackendProduct[]>('/scrape');
    setProducts(res.data || []);
  } catch (e) {
    console.error('Scrape fetch error', e);
    setError('Ürünler alınamadı. Lütfen tekrar deneyin.');
  } finally {
    setLoading(false);
  }
}, []);


  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchProducts();
    setRefreshing(false);
  }, [fetchProducts]);

  const openUrl = async (url?: string) => {
    if (!url) return;
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert('Açılamıyor', 'Bu bağlantı açılamıyor: ' + url);
      }
    } catch (err) {
      console.warn('openUrl error', err);
    }
  };

  const renderItem = ({ item }: { item: BackendProduct }) => {
    const date = new Date(item.scrapedDate);
    const prettyDate = isNaN(date.getTime()) ? item.scrapedDate : date.toLocaleString('tr-TR');

    return (
      <TouchableOpacity style={styles.card} onPress={() => openUrl(item.productUrl)}>
        <Image source={{ uri: item.imageUrl }} style={styles.image} resizeMode="cover" />
        <View style={styles.meta}>
          <Text style={styles.platform}>{item.platformName}</Text>
          <Text numberOfLines={2} style={styles.productName}>
            {item.productName}
          </Text>
          <Text style={styles.price}>{formatPrice(item.price, item.currency)}</Text>
          <Text style={styles.date}>{prettyDate}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  const formatPrice = (price?: number, currency?: string) => {
    if (price == null) return '-';
    try {
      return `${Number(price).toLocaleString('tr-TR')} ${currency ?? ''}`.trim();
    } catch {
      return `${price} ${currency ?? ''}`;
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Register / Scraped Products</Text>

      <TextInput
        value={urlInput}
        onChangeText={setUrlInput}
        placeholder="(opsiyonel) URL girip backend'e gönderme eklenebilir"
        placeholderTextColor={Colors.grayText ?? '#a0a7b3'}
        style={styles.input}
        autoCapitalize="none"
      />

      <Pressable style={styles.button} onPress={fetchProducts}>
        <Text style={styles.buttonText}>Yenile</Text>
      </Pressable>

      {loading && (
        <View style={styles.center}>
          <ActivityIndicator size="small" />
          <Text style={styles.loadingText}>Yükleniyor...</Text>
        </View>
      )}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <FlatList
        data={products}
        keyExtractor={(item, idx) => `${item.platformName}_${idx}`}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          !loading ? <Text style={styles.hint}>Ürün bulunamadı. Yenilemeyi deneyin.</Text> : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.grayLight,
    padding: RFValue(16),
  },
  title: {
    fontSize: RFValue(20),
    color: Colors.grayText,
    fontFamily: Fonts.bold,
    marginBottom: RFValue(10),
    textAlign: 'center',
  },
  input: {
    backgroundColor: Colors.blue,
    borderRadius: RFValue(12),
    paddingHorizontal: RFValue(12),
    paddingVertical: RFValue(10),
    color: '#e6eef7',
    fontSize: RFValue(13),
    fontFamily: Fonts.bold,
    borderWidth: 1,
    borderColor: 'rgba(248, 202, 202, 0.54)',
    marginBottom: RFValue(8),
  },
  button: {
    backgroundColor: Colors.primary ?? '#14a5a3',
    borderRadius: RFValue(12),
    alignItems: 'center',
    paddingVertical: RFValue(10),
    marginBottom: RFValue(10),
  },
  buttonText: {
    color: '#ffffff',
    fontFamily: Fonts.bold,
    fontSize: RFValue(14),
  },
  center: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: RFValue(10),
  },
  loadingText: {
    marginLeft: RFValue(8),
    color: Colors.grayText,
    fontFamily: Fonts.bold,
  },
  error: {
    color: '#c62828',
    fontFamily: Fonts.bold,
    marginBottom: RFValue(8),
    textAlign: 'center',
  },
  list: {
    paddingBottom: RFValue(20),
  },
  card: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: RFValue(10),
    padding: RFValue(10),
    marginBottom: RFValue(10),
  },
  image: {
    width: RFValue(80),
    height: RFValue(80),
    borderRadius: RFValue(8),
    marginRight: RFValue(10),
    backgroundColor: '#eee',
  },
  meta: {
    flex: 1,
    justifyContent: 'space-between',
  },
  platform: {
    fontSize: RFValue(12),
    fontFamily: Fonts.bold,
    color: Colors.primary ?? '#14a5a3',
  },
  productName: {
    fontSize: RFValue(14),
    fontFamily: Fonts.bold,
    color: Colors.grayText,
  },
  price: {
    fontSize: RFValue(14),
    fontFamily: Fonts.bold,
    color: '#0b6b63',
  },
  date: {
    fontSize: RFValue(11),
    color: Colors.grayText,
    fontFamily: Fonts.bold,
  },
  hint: {
    textAlign: 'center',
    color: Colors.grayText,
    marginTop: RFValue(24),
    fontFamily: Fonts.bold,
  },
});
