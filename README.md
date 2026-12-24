<p align="center">
  <img src="src/assets/icons/logo.png" alt="priceAI logosu" width="140" />
</p>

<h1 align="center">priceAI</h1>

<p align="center">
  Yapay zekâ destekli fiyat ve ürün karşılaştırma uygulaması<br/>
  React Native · TypeScript · Android / iOS
</p>

priceAI, farklı alışveriş sitelerindeki ürünleri tek ekranda karşılaştırır. Bir ürün linki yapıştırabilir ya da ne aradığını kendi cümlelerinle yazabilirsin. Beğendiğin ürünleri favorilere ekleyip yapay zekâya karşılaştırtabilir, sonuç hakkında yazılı veya sesli soru sorabilirsin.

## Özellikler

- **Linkle arama:** Ürün linkinden fiyat ve ürün bilgilerini getirir, sonuçları en ucuzdan pahalıya sıralar.
- **Yapay zekâ ile arama:** "MacBook Air M2 seçenekleri" gibi serbest metinle ürün bulur.
- **Favoriler:** Ürünleri kaydeder ve kategoriye göre filtreler.
- **Yapay zekâ karşılaştırması:** Seçilen favorileri karşılaştırır ve özet çıkarır.
- **Sohbet:** Karşılaştırma hakkında yazılı veya sesli soru sorulabilir, sesli sorulara sesli cevap verilir.
- **Fiyat takibi:** Fiyatların ne sıklıkla kontrol edileceği ayarlardan seçilir.
- **Bildirimler:** Firebase Cloud Messaging ile anlık bildirim alır.
- **LLM seçimi:** Bulut ve yerel LLM arasında geçiş yapılabilir. İki modda da istekler backend üzerinden gider.
- **Hesap:** E-posta/şifre veya Google ile giriş, şifre değiştirme ve hesap silme.
- **Görünüm ve dil:** Açık, koyu ve otomatik tema; Türkçe ve İngilizce.

## Kullanılan teknolojiler

| Alan | Teknoloji |
| --- | --- |
| Uygulama | React Native 0.81, React 19, TypeScript |
| Navigasyon | React Navigation |
| Durum yönetimi | Zustand, React Context |
| API | Axios |
| Kimlik doğrulama | Firebase Auth, Google Sign-In |
| Bildirim | Firebase Cloud Messaging, Notifee |
| Çoklu dil | i18next |
| Test | Jest |

## Nasıl çalışır?

Ürün çekme, arama ve karşılaştırma uzun sürebildiği için backend'de iş (job) olarak yürütülür:

```mermaid
sequenceDiagram
    participant U as Uygulama
    participant B as Backend
    U->>B: İşi başlat (link, arama metni veya ürünler)
    B-->>U: jobId
    loop İş bitene kadar
        U->>B: jobId ile durumu sor
        B-->>U: pending / completed / failed
    end
    U->>U: Sonucu göster
```

## Kurulum

### Gerekenler

- Node.js 20 veya üzeri
- [React Native geliştirme ortamı](https://reactnative.dev/docs/set-up-your-environment)
- Android için Android SDK 36 (en düşük desteklenen sürüm: Android 7.0 / API 24)
- iOS için macOS, Xcode ve CocoaPods
- Bir Firebase projesi
- Çalışan backend: [GraduationProjectV2](https://github.com/aleynayilm/GraduationProjectV2) (ASP.NET Core, .NET 8)

### 1. Projeyi indir

```sh
git clone https://github.com/sudecivgin/AI-powered-shopping-app.git
cd AI-powered-shopping-app
npm install
```

### 2. Firebase'i ayarla

1. Firebase Console'da bir proje oluştur, **Authentication** bölümünde e-posta/şifre ve Google girişini aç.
2. `com.priceai` paket adıyla bir Android uygulaması ekle ve `google-services.json` dosyasını `android/app/` içine koy.
3. iOS için `GoogleService-Info.plist` dosyasını Xcode üzerinden projeye ekle.
4. [`App.tsx`](App.tsx) içindeki `webClientId` alanına kendi Google web istemci kimliğini yaz.

Bu yapılandırma dosyaları repoya eklenmez.

### 3. Backend adresini kontrol et

Adresler [`src/lib/api.ts`](src/lib/api.ts) içindedir:

| Ortam | Adres |
| --- | --- |
| Android emülatörü | `http://10.0.2.2:5039` |
| iOS simülatörü | `http://localhost:5039` |
| Release derlemesi | `PROD_BASE` değeri (kendi sunucu adresinle değiştir) |

### 4. Çalıştır

```sh
npm start
```

Ayrı bir terminalde:

```sh
npm run android
```

iOS için ilk kurulumda önce bağımlılıkları yükle:

```sh
bundle install
cd ios && bundle exec pod install && cd ..
npm run ios
```

## Test ve kontrol

```sh
npm test            # birim testleri
npx tsc --noEmit    # tip kontrolü
npm run lint        # ESLint
```

## Klasör yapısı

```text
src/
├── assets/       Görseller, fontlar, animasyonlar
├── components/   Ortak bileşenler (ürün kartı, sekme çubuğu)
├── constants/    Renkler, fontlar, karşılaştırma ve sözleşme pencereleri
├── context/      Dil yönetimi
├── hooks/        İş durumu takibi (polling)
├── i18n/         Türkçe ve İngilizce metinler
├── lib/          API istemcisi
├── navigation/   Ekran geçişleri
├── screens/      Uygulama ekranları
├── services/     Giriş, favori, ürün çekme ve LLM istekleri
├── storage/      Arama geçmişi
├── stores/       Zustand store'ları
├── theme/        Açık ve koyu tema
├── types/        TypeScript tipleri
└── utils/        Yardımcı fonksiyonlar
```
