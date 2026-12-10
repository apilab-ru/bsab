import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Plays one song preview at a time. Stops it when the component unmounts.
 */
export function useAudioPreview(onError: () => void) {
   const audioRef = useRef<HTMLAudioElement | null>(null);
   const [playingId, setPlayingId] = useState<string | null>(null);

   const stop = useCallback(() => {
      audioRef.current?.pause();
      audioRef.current = null;
      setPlayingId(null);
   }, []);

   const toggle = (id: string, url: string) => {
      const isSameMap = playingId === id;

      stop();

      if (isSameMap) return;

      const audio = new Audio(url);

      audioRef.current = audio;
      setPlayingId(id);
      audio.addEventListener('ended', () => {
         if (audioRef.current === audio) stop();
      });
      audio.play().catch(() => {
         // A stopped preview also rejects. Only the current preview is an error.
         if (audioRef.current !== audio) return;

         stop();
         onError();
      });
   };

   useEffect(() => stop, [stop]);

   return { playingId, toggle, stop };
}
