import axios from 'axios';
import { Platform } from 'react-native';
import auth from '@react-native-firebase/auth';

const PORT = 5039;


const DEV_BASE =
  Platform.OS === 'android'
    ? `http://10.0.2.2:${PORT}`
    : `http://localhost:${PORT}`;

const PROD_BASE = `http://172.16.1.39:${PORT}`;

console.log('🔗 BASE URL:', __DEV__ ? DEV_BASE : PROD_BASE);


export const api = axios.create({
  baseURL: __DEV__ ? DEV_BASE : PROD_BASE,
  timeout: 120000,
  headers: {
    'Content-Type': 'application/json',
  },
});


api.interceptors.request.use(async (config) => {
  const user = auth().currentUser;

  if (user) {
    const idToken = await user.getIdToken(true);
    console.log('🪪 Firebase Token:', idToken.substring(0, 20), '...');
    config.headers.Authorization = `Bearer ${idToken}`;
  } else {
    console.log('🚫 No user logged in — no token sent');
  }

  return config;
});


export const sendTextChat = async (
  message: string,
  sessionId: string | null,
  mode: 'cloud' | 'local',
  language: 'en' | 'tr' = 'en'
) => {
  const endpoint =
    mode === 'cloud'
      ? '/api/ProductCompare/chat-cloud'
      : '/api/ProductCompare/chat-local';

  const res = await api.post(endpoint, {
    sessionId,
    message,
    language,
  });
console.log('🌐 İstek atıldı:', { endpoint, language }); 
  return res.data;
};


export const getTextChatResult = async (jobId: string) => {
  const res = await api.get(`/api/ProductCompare/result/${jobId}`);
  return res.data;
};


export const transcribeAudio = async (
  audioFile: any,
  language: 'tr' | 'en'
) => {
  const formData = new FormData();

  const ext = audioFile.uri.split('.').pop();

  const mime =
    ext === 'wav' ? 'audio/wav' :
    ext === 'm4a' ? 'audio/m4a' :
    ext === 'mp3' ? 'audio/mpeg' :
    'audio/m4a';

  formData.append('audio', {
    uri: audioFile.uri,
    type: mime,
    name: `recording.${ext}`,
  } as any);

  formData.append('language', language);

  const res = await api.post('/api/VoiceChat/transcribe', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

  return res.data.text;
};


export const sendVoiceChat = async (
  text: string,
  sessionId?: string,
  mode: 'cloud' | 'local' = 'cloud',
  language: 'en' | 'tr' = 'en'  

) => {
  const res = await api.post('/api/VoiceChat/chat', {
    text,
    sessionId,
    mode,
        language, 
  });

  return res.data; 
};


export const getVoiceChatResult = async (jobId: string) => {
  const res = await api.get(`/api/VoiceChat/chat/${jobId}`);
  return res.data;
};

export const synthesizeSpeech = async (text: string) => {
  const res = await api.post('/api/VoiceChat/synthesize', {
    text,
  });

  return res.data.audioBase64;
};