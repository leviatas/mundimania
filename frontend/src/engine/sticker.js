// Los emojis que no tienen dibujo propio llevan un contorno oscuro, como una calcomanía,
// para que combinen con los personajes dibujados.
import { EMOJI_FONT } from './backgrounds.js';

const LIVING = new Set(('🐧 🐦 🦆 🦉 🦅 🦋 🐌 🐞 🐍 🦖 🦕 🦑 🐠 🐟 🐡 🐬 🐳 🐋 🦈 🐊 🐘 🦒 🦓 🐒 🦍 🐲 🐉 🦇 🕷 🦂 🐜 🦩 🦜 🦚 🐑 🐐 🐓 🐈 🐕 🐎 🐖 🐄 🐅 🐆 🐇 🐁 🐀 🐿 🦝 🦘 🦥 🦦 '
  + '🥷 🧙 🧚 🧛 🧜 🧞 🧟 🧝 🦸 🦹 👸 🤴 👷 💂 🕵 👮 👩‍🚀 👨‍🚀 🧑‍🚀 🧑‍🚒 🧑‍🍳 🏃 🚶 💃 🕺 🤸 🙋 👶 👦 👧 👨 👩 🎅 ⛄ ☃ 👹 👺 🛸').split(' '));
/** ¿Es un personaje (animal, persona, monstruo)? Los objetos y las formas quedan como siempre. */
export const isLiving = (emoji) => LIVING.has(String(emoji ?? '').replace(/\uFE0F/g, '').trim());

/** Dibuja el emoji con contorno, centrado en (x, y), en píxeles reales (el contexto sin escalar). */
export function drawSticker(c, emoji, x, y, px) {
  const side = Math.ceil(px * 1.5), cv = document.createElement('canvas');
  cv.width = side; cv.height = side;
  const o = cv.getContext('2d');
  const write = () => { o.font = `${px}px ${EMOJI_FONT}`; o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillStyle = '#222'; o.fillText(emoji, side / 2, side / 2 + px * 0.06); };
  c.save();
  c.shadowColor = 'transparent'; // si no, la sombra se suma en cada pasada
  write();
  o.globalCompositeOperation = 'source-in'; // la silueta, toda del color del contorno
  o.fillStyle = '#3b2018'; o.fillRect(0, 0, side, side);
  const w = Math.max(0.8, px * 0.026);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; c.drawImage(cv, x - side / 2 + Math.cos(a) * w, y - side / 2 + Math.sin(a) * w); }
  o.globalCompositeOperation = 'source-over';
  o.clearRect(0, 0, side, side);
  write();
  c.restore();
  c.drawImage(cv, x - side / 2, y - side / 2);
}
