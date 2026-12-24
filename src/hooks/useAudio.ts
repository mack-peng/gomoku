import { useCallback, useEffect, useRef, useState } from 'react';

type SfxName = 'move' | 'win' | 'lose' | 'error';
type AudioKey = SfxName | 'bgm';

const SOURCES: Record<AudioKey, string> = {
  move: './assets/audio/move.mp3',
  win: './assets/audio/win.mp3',
  lose: './assets/audio/lose.mp3',
  error: './assets/audio/error.mp3',
  bgm: './assets/audio/bgm.mp3',
};

const safePlay = (audio: HTMLAudioElement) => {
  try {
    const result = audio.play();
    if (result && typeof result.catch === 'function') result.catch(() => undefined);
  } catch {
    // autoplay may be blocked until a user gesture
  }
};

export const useAudio = (volume: number, muted: boolean, bgmEnabled: boolean) => {
  const bgmRef = useRef<HTMLAudioElement | null>(null);
  const sfxRef = useRef<Partial<Record<SfxName, HTMLAudioElement>>>({});
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => {
    const unlock = () => setUnlocked(true);
    const events: (keyof DocumentEventMap)[] = ['pointerdown', 'touchstart', 'keydown'];
    events.forEach((name) => document.addEventListener(name, unlock, { once: true, passive: true }));
    return () => events.forEach((name) => document.removeEventListener(name, unlock));
  }, []);

  useEffect(() => {
    const bgm = bgmRef.current;
    const shouldPlay = bgmEnabled && !muted && volume > 0 && unlocked;
    if (!shouldPlay) {
      if (bgm) bgm.pause();
      return;
    }
    if (!bgmRef.current) {
      const audio = new Audio(SOURCES.bgm);
      audio.loop = true;
      audio.preload = 'auto';
      bgmRef.current = audio;
    }
    const active = bgmRef.current;
    active.volume = Math.min(1, Math.max(0, volume * 0.8));
    if (active.paused) safePlay(active);
  }, [bgmEnabled, muted, volume, unlocked]);

  useEffect(() => {
    const onVisibility = () => {
      const bgm = bgmRef.current;
      if (!bgm) return;
      if (document.hidden) {
        bgm.pause();
      } else if (bgmEnabled && !muted && volume > 0 && unlocked) {
        safePlay(bgm);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [bgmEnabled, muted, volume, unlocked]);

  useEffect(
    () => () => {
      const bgm = bgmRef.current;
      if (bgm) {
        bgm.pause();
        bgm.removeAttribute('src');
        bgmRef.current = null;
      }
      Object.values(sfxRef.current).forEach((audio) => {
        if (!audio) return;
        audio.pause();
        audio.removeAttribute('src');
      });
      sfxRef.current = {};
    },
    []
  );

  const playSfx = useCallback(
    (type: SfxName) => {
      if (muted || volume <= 0) return;
      try {
        let audio = sfxRef.current[type];
        if (!audio) {
          audio = new Audio(SOURCES[type]);
          audio.preload = 'auto';
          sfxRef.current[type] = audio;
        }
        audio.currentTime = 0;
        audio.volume = Math.min(1, Math.max(0, volume + 0.2));
        safePlay(audio);
      } catch {
        // sound effects are optional
      }
    },
    [muted, volume]
  );

  return { playSfx };
};
