import Modal from './Modal.jsx';
import { CHALLENGES } from '../challenges.js';
import VoiceButton from './VoiceButton.jsx';
import { APP_VERSION_TITLE } from '../version.js';

/**
 * Centro de ayuda (botón ❓). La primera vez que alguien entra se muestra como bienvenida.
 * pick: 'tutorial' | 'tour' | 'manual'
 */
export default function HelpMenu({ welcome, onPick, onClose }) {
  const intro = welcome
    ? '¡Hola! ¿Es tu primera vez en Mundimanía? Acá creás juegos y animaciones encastrando bloques. Elegí cómo querés aprender.'
    : '¿Qué querés hacer? Podés seguir el tutorial, recorrer la pantalla o buscar qué hace cada bloque en el manual.';
  return (
    <Modal title={welcome ? '👋 ¡Bienvenido!' : '❓ Ayuda'} onClose={onClose}>
      <div className="help-menu">
        <div className="help-intro">
          <p>{intro}</p>
          <VoiceButton text={intro} />
        </div>
        <button className="help-opt" onClick={() => onPick('tutorial')}>
          <span className="ho-emoji">🎓</span>
          <span><b>Tutorial: tu primer juego</b><small>Paso a paso, haciendo: bloques, teclas, física, escenario grande y puntos. Unos 10 minutos.</small></span>
        </button>
        <button className="help-opt" onClick={() => onPick('tour')}>
          <span className="ho-emoji">🧭</span>
          <span><b>Recorrido por la pantalla</b><small>Te muestro para qué sirve cada parte, en 1 minuto.</small></span>
        </button>
        <button className="help-opt" onClick={() => onPick('manual')}>
          <span className="ho-emoji">📖</span>
          <span><b>Manual de bloques</b><small>Qué hace cada bloque, con ejemplos y un buscador.</small></span>
        </button>
        <button className="help-opt" onClick={() => onPick('challenges')}>
          <span className="ho-emoji">🎯</span>
          <span><b>Desafíos del día ⭐</b><small>3 desafíos nuevos cada día (y {CHALLENGES.length} en total). Ganás estrellas, títulos y avatares.</small></span>
        </button>
        {welcome && <button className="btn-ghost help-later" onClick={onClose}>Ahora no, quiero explorar solo</button>}
        <p className="help-version">{APP_VERSION_TITLE}</p>
      </div>
    </Modal>
  );
}
