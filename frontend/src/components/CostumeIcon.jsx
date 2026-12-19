import { useEffect, useRef } from 'react';
import { isArt, drawArtIcon } from '../engine/art.js';

/** Muestra un disfraz: el emoji tal cual, o la pieza dibujada con Canvas ("#piso", "#moneda"…). */
export default function CostumeIcon({ c, size = 40, className = '' }) {
  const ref = useRef(null);
  const art = isArt(c);
  useEffect(() => {
    if (!art) return;
    const cv = ref.current, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = size * dpr; cv.height = size * dpr;
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    drawArtIcon(ctx, c, size, 0);
  }, [art, c, size]);
  if (!art) return <span className={className}>{c}</span>;
  return <canvas ref={ref} className={`costume-icon ${className}`} style={{ width: size, height: size }} aria-hidden="true" />;
}
