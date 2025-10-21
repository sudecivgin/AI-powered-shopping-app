

/*
import messaging from '@react-native-firebase/messaging';
import notifee, { AndroidImportance } from '@notifee/react-native';

// 🔹 Bildirim izinlerini iste ve FCM token al
export async function requestNotificationPermission() {
  const authStatus = await messaging().requestPermission();
  const enabled =
    authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
    authStatus === messaging.AuthorizationStatus.PROVISIONAL;

  if (enabled) {
    console.log('🔔 Bildirim izni verildi');
    const token = await messaging().getToken();
    console.log('📱 FCM Token:', token);
    return token;
  } else {
    console.log('🚫 Bildirim izni reddedildi');
    return null;
  }
}

// 🔹 Local bildirim göster
export async function showLocalNotification(title: string, body: string) {
  await notifee.requestPermission();

  const channelId = await notifee.createChannel({
    id: 'default',
    name: 'Genel Bildirimler',
    importance: AndroidImportance.HIGH,
  });

  await notifee.displayNotification({
    title,
    body,
    android: {
      channelId,
      smallIcon: 'ic_launcher', // android/app/src/main/res içinde olmalı
    },
  });
}

// 🔹 Arka planda gelen mesajları dinle
messaging().setBackgroundMessageHandler(async remoteMessage => {
  console.log('📨 Arka planda mesaj alındı:', remoteMessage);
});
*/