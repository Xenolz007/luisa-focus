import { createElement, useEffect, useRef } from 'react';
import { useGarten, type GartenProps } from './gartenstand';

export function Garten({ mini }: GartenProps) {
  const ref = useRef<HTMLIFrameElement>(null), da = useRef(false);
  const { stand, nachricht } = useGarten(false), neu = useRef(stand); neu.current = stand;
  const senden = () => ref.current?.contentWindow?.postMessage(neu.current, location.origin);
  useEffect(() => { const h = (e: MessageEvent) => { if (e.origin !== location.origin || e.source !== ref.current?.contentWindow) return; if (nachricht(e.data)) { da.current = true; senden(); } }; addEventListener('message', h); return () => removeEventListener('message', h); }, [nachricht]);
  useEffect(() => { if (da.current) senden(); }, [stand]);
  const basis = (process.env.EXPO_BASE_URL ?? '') + '/lerngarten/index.html';
  return createElement('iframe', { ref, src: basis + (mini ? '#mini' : ''), title: mini ? 'Vorschau deines Gartens' : 'Dein Garten', tabIndex: mini ? -1 : 0, 'aria-hidden': mini || undefined, style: { border: 0, width: '100%', height: '100%', display: 'block', pointerEvents: mini ? 'none' : 'auto' } });
}
