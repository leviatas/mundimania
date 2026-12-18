// Voz para la guía y el tutorial: lee los textos en voz alta si el usuario lo eligió.
const LS_VOICE = 'mundimania:voz';
export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

export const voiceOn = () => { try { return canSpeak && localStorage.getItem(LS_VOICE) === '1'; } catch { return false; } };
export const setVoiceOn = (on) => {
  try { localStorage.setItem(LS_VOICE, on ? '1' : '0'); } catch { /* sin espacio */ }
  if (!on) hush();
};

// Preferimos una voz latinoamericana; si no hay, cualquiera en español.
function pickVoice() {
  const vs = window.speechSynthesis.getVoices().filter((v) => /^es\b|^es[-_]/i.test(v.lang));
  const pref = ['es-AR', 'es-419', 'es-MX', 'es-US', 'es-CO', 'es-CL', 'es-ES'];
  for (const p of pref) {
    const v = vs.find((x) => x.lang.replace('_', '-').toLowerCase() === p.toLowerCase());
    if (v) return v;
  }
  return vs[0] || null;
}
if (canSpeak) window.speechSynthesis.getVoices(); // algunos navegadores cargan las voces tarde

// Sacamos emojis y símbolos que la voz leería raro ("cara de gato", "flecha derecha"…).
const clean = (t) => String(t)
  .replace(/[▶►]/g, ' el botón de empezar ')
  .replace(/■/g, ' el botón de parar ')
  .replace(/❓/g, ' el signo de pregunta ')
  .replace(/→/g, ' derecha ').replace(/←/g, ' izquierda ').replace(/↑/g, ' arriba ').replace(/↓/g, ' abajo ')
  .replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, '')
  .replace(/[“”"]/g, '')
  .replace(/\s+/g, ' ')
  .trim();

/** Lee el texto (cortando lo que se estaba diciendo). */
export function say(text) {
  if (!canSpeak) return;
  const s = window.speechSynthesis;
  s.cancel();
  const u = new SpeechSynthesisUtterance(clean(text));
  const v = pickVoice();
  if (v) u.voice = v;
  u.lang = v?.lang || 'es-AR';
  u.rate = 0.98;
  u.pitch = 1.05;
  s.speak(u);
}

export function hush() { if (canSpeak) window.speechSynthesis.cancel(); }
