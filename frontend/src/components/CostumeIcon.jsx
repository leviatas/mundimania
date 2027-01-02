import { useEffect, useRef } from 'react';
import { isArt, drawArtIcon } from '../engine/art.js';
import { bodyProfile } from '../engine/bodies.js';
import { drawFoxIcon } from '../engine/fox.js';

/** Muestra un disfraz: el emoji tal cual, o lo que se dibuja con Canvas ("#piso", "#moneda"…, el zorro). */
export default function CostumeIcon({ c, size = 40, className = '', body = 'auto' }) {
  const ref = useRef(null);
  const fox = bodyProfile(c, body)?.kind === 'fox';
  const art = fox || isArt(c);
  useEffect(() => {
    if (!art) return;
    const cv = ref.current, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = size * dpr; cv.height = size * dpr;
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    if (fox) drawFoxIcon(ctx, size); else drawArtIcon(ctx, c, size, 0);
  }, [art, fox, c, size]);
  if (!art) return <span className={className}>{c}</span>;
  return <canvas ref={ref} className={`costume-icon ${className}`} style={{ width: size, height: size }} aria-hidden="true" />;
}
