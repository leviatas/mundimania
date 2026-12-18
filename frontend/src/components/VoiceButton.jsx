import { useEffect, useState } from 'react';
import { canSpeak, voiceOn, setVoiceOn, say, hush } from '../speech.js';

/** Botón 🔊/🔇: con la voz prendida, lee `text` cada vez que cambia. */
export default function VoiceButton({ text, className = '' }) {
  const [on, setOn] = useState(voiceOn);
  useEffect(() => { if (on && text) say(text); }, [on, text]);
  useEffect(() => () => hush(), []);
  if (!canSpeak) return null;
  const toggle = () => { const n = !on; setVoiceOn(n); setOn(n); };
  return (
    <button type="button" className={`voice-btn ${on ? 'is-on' : ''} ${className}`} onClick={toggle} aria-pressed={on}
      title={on ? 'Dejar de leer en voz alta' : 'Leer en voz alta'} aria-label={on ? 'Apagar la voz' : 'Escuchar en voz alta'}>
      {on ? '🔊' : '🔇'}<span>{on ? ' Voz' : ' Escuchar'}</span>
    </button>
  );
}
