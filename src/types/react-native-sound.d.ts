declare module 'react-native-sound' {
  class Sound {
    constructor(
      filename: string,
      basePath?: string,
      onError?: (error: any) => void
    );

    play(onEnd?: (success: boolean) => void): void;
    pause(): void;
    stop(): void;
    release(): void;
    setVolume(value: number): void;
  }

  export default Sound;
}