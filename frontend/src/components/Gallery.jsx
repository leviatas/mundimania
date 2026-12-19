import CostumeIcon from './CostumeIcon.jsx';
import { useEffect, useState } from 'react';
import Modal from './Modal.jsx';
import { EXAMPLES } from '../examples/index.js';
import { fetchGallery, likeRemote } from '../project.js';

export default function Gallery({ onClose, onOpenExample, onOpenRemote, onNew, mode, onKit }) {
  const [tab, setTab] = useState('examples');
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const [liked, setLiked] = useState({});

  useEffect(() => {
    if (tab === 'examples') return;
    setItems(null); setError(null);
    fetchGallery(tab === 'top' ? 'top' : 'new')
      .then((r) => setItems(r.items))
      .catch(() => setError('No se pudo cargar la galería. ¿Está andando el servidor?'));
  }, [tab]);

  return (
    <Modal title="📂 Proyectos" onClose={onClose} wide>
      <div className="tabs">
        <button className={`tab ${tab === 'examples' ? 'is-sel' : ''}`} onClick={() => setTab('examples')}>🧪 Ejemplos</button>
        <button className={`tab ${tab === 'new' ? 'is-sel' : ''}`} onClick={() => setTab('new')}>🆕 Comunidad</button>
        <button className={`tab ${tab === 'top' ? 'is-sel' : ''}`} onClick={() => setTab('top')}>❤️ Más queridos</button>
      </div>

      {tab === 'examples' && (
        <div className="cards">
          {mode === 'facil' && onKit && (
            <button className="card card-new card-kit" onClick={onKit}>
              <div className="card-thumb">🧰</div>
              <div className="card-title">Juego medio armado</div>
            </button>
          )}
          <button className="card card-new" onClick={onNew}>
            <div className="card-thumb">✨</div>
            <div className="card-title">Proyecto nuevo</div>
          </button>
          {(mode === 'facil' ? [...EXAMPLES.filter((x) => x.mode === 'facil'), ...EXAMPLES.filter((x) => x.mode !== 'facil')] : EXAMPLES).map((ex, i) => (
            <button key={i} className="card" onClick={() => onOpenExample(ex)}>
              <div className="card-thumb">{[...new Set(ex.sprites.map((s) => s.costumes[0]))].slice(0, 4).map((c, j) => <CostumeIcon key={j} c={c} size={34} />)}</div>
              <div className="card-title">{ex.title}</div>
            </button>
          ))}
        </div>
      )}

      {tab !== 'examples' && (
        <>
          {error && <p className="muted">{error}</p>}
          {!error && !items && <p className="muted">Cargando…</p>}
          {items && !items.length && <p className="muted">Todavía no hay proyectos publicados. ¡Sé el primero! 🚀</p>}
          <div className="cards">
            {items?.map((it) => (
              <div key={it.id} className="card">
                <button className="card-open" onClick={() => onOpenRemote(it.id)}>
                  <div className="card-thumb">{it.thumbnail ? <img src={it.thumbnail} alt="" loading="lazy" /> : '🎮'}</div>
                  <div className="card-title">{it.title}</div>
                  {it.author && <div className="card-author">por {it.author}</div>}
                </button>
                <button className="card-like" disabled={liked[it.id]} onClick={() => {
                  likeRemote(it.id).catch(() => {});
                  setLiked((l) => ({ ...l, [it.id]: true }));
                }}>
                  ❤️ {it.likes + (liked[it.id] ? 1 : 0)} · ▶ {it.plays}
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </Modal>
  );
}
