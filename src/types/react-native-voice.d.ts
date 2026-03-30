declare module 'react-native-voice' {
  export interface SpeechStartEvent {
    error?: boolean;
  }

  export interface SpeechEndEvent {
    error?: boolean;
  }

  export interface SpeechResultsEvent {
    value: string[];
  }

  export interface SpeechErrorEvent {
    error: {
      code: string;
      message: string;
    };
  }

  export interface SpeechPartialResultsEvent {
    value: string[];
  }

  interface VoiceModule {
    // 🔊 Recording kontrol
    start(locale: string): Promise<void>;
    stop(): Promise<void>;
    cancel(): Promise<void>;
    destroy(): Promise<void>;

    // 🎧 Event handlers
    onSpeechStart?: (e: SpeechStartEvent) => void;
    onSpeechEnd?: (e: SpeechEndEvent) => void;
    onSpeechResults?: (e: SpeechResultsEvent) => void;
    onSpeechPartialResults?: (e: SpeechPartialResultsEvent) => void;
    onSpeechError?: (e: SpeechErrorEvent) => void;

    // 🧹 Cleanup
    removeAllListeners(): void;
  }

  const Voice: VoiceModule;
  export default Voice;
}