import { useState } from 'react';
import Modal from './Modal.jsx';
import CostumeIcon from './CostumeIcon.jsx';
import { GENRES, genreById } from '../kits/genres.js';

/**
 * Modo Fácil: elegir un tipo de juego, empezar uno ya armado o agregar piezas prehechas.
 * onStart(genreId) reemplaza el proyecto; onAdd(piece) agrega un objeto y deja el panel abierto.
 */
export default function KitPicker({ genre, tab: tab0 = 'pieces', onStart, onAdd, onClose }) {
  const [gid, setGid] = useState(genreById(genre).id);
  const [tab, setTab] = useState(tab0);
  const g = genreById(gid);
  const preview = g.starter.sprites.map(([pid]) => g.pieces.find((p) => p.id === pid)?.costume).filter((c, i, a) => c && a.indexOf(c) === i).slice(0, 5);
  return (
    <Modal title="🧰 ¿Qué juego querés hacer?" onClose={onClose}>
      <div className="kit-genres">
        {GENRES.map((x) => (
          <button key={x.id} className={`kit-genre ${x.id === gid ? 'is-sel' : ''}`} style={{ '--c': x.colour }} onClick={() => setGid(x.id)}>
            <span className="kit-genre-icon">{x.icon}</span>
            <span>{x.name}</span>
          </button>
        ))}
      </div>
      <p className="kit-desc">{g.desc}</p>
      <div className="tabs">
        <button className={`tab ${tab === 'start' ? 'is-sel' : ''}`} onClick={() => setTab('start')}>🎮 Juego medio armado</button>
        <button className={`tab ${tab === 'pieces' ? 'is-sel' : ''}`} onClick={() => setTab('pieces')}>🧩 Piezas para agregar</button>
      </div>
      {tab === 'start' ? (
        <div className="kit-start" style={{ '--c': g.colour }}>
          <div className="kit-start-preview">{preview.map((c, i) => <CostumeIcon key={i} c={c} size={56} />)}</div>
          <div className="kit-start-text">
            <b>{g.starter.title}</b>
            <span>Ya trae lo principal funcionando. Después le agregás obstáculos, enemigos y premios desde “Piezas”.</span>
          </div>
          <button className="btn-primary kit-start-btn" onClick={() => onStart(g.id)}>▶ Empezar este juego</button>
        </div>
      ) : (
        <div className="kit-pieces">
          {g.pieces.map((p) => (
            <button key={p.id} className="kit-piece" style={{ '--c': g.colour }} onClick={() => onAdd(p, g)}>
              <CostumeIcon c={p.costume} size={52} className="kit-piece-icon" />
              <span className="kit-piece-name">{p.name}</span>
              <span className="kit-piece-desc">{p.desc}</span>
              <span className="kit-piece-add">＋</span>
            </button>
          ))}
        </div>
      )}
    </Modal>
  );
}
