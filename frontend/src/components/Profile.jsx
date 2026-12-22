import Modal from './Modal.jsx';
import { AVATARS, FRAMES, TITLES, liveStreak, nextTitle, titleOf } from '../stars.js';

const frameCss = (id) => (FRAMES.find((f) => f.id === id) || FRAMES[0]).css;

/** El avatar con su marco. */
export function Avatar({ st, size = 40, emoji, frame }) {
  return (
    <span className="avatar" style={{ '--av-size': `${size}px`, '--av-frame': frameCss(frame ?? st.frame) }}>
      <span className="avatar-in">{emoji ?? st.avatar}</span>
    </span>
  );
}

/** Mis estrellas: el título, la racha, y los avatares y marcos que se destraban juntando estrellas. */
export default function Profile({ st, author, onLook, onUseAvatar, onChallenges, onClose }) {
  const t = titleOf(st.stars), next = nextTitle(st.stars);
  const prev = t.at;
  const pct = next ? Math.round(((st.stars - prev) / (next.at - prev)) * 100) : 100;
  const streak = liveStreak(st);
  return (
    <Modal title="⭐ Mis estrellas" onClose={onClose}>
      <div className="pf-head">
        <Avatar st={st} size={92} />
        <div className="pf-info">
          {author && <div className="pf-name">{author}</div>}
          <div className="pf-title">{t.icon} {t.name}</div>
          <div className="pf-stars">{st.stars} ⭐{streak > 0 && <span className="pf-streak">🔥 {streak} {streak === 1 ? 'día' : 'días'}</span>}</div>
          {next ? (
            <>
              <div className="pf-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${pct}%` }} /></div>
              <small>Te faltan <b>{next.at - st.stars} ⭐</b> para ser {next.icon} <b>{next.name}</b></small>
            </>
          ) : <small>¡Llegaste al título más alto! 👑</small>}
        </div>
      </div>

      <div className="pf-actions">
        <button className="btn-primary" onClick={onChallenges}>🎯 Ir a los desafíos</button>
        <button className="btn-ghost pf-use" onClick={onUseAvatar} title="Agrega tu avatar como un objeto más del juego">➕ Poner mi avatar en el juego</button>
      </div>

      <h3 className="pf-h">Mi avatar</h3>
      <div className="pf-grid">
        {AVATARS.map((a) => {
          const locked = a.at > st.stars;
          return (
            <button key={a.emoji} className={`pf-cell ${st.avatar === a.emoji ? 'is-sel' : ''} ${locked ? 'is-locked' : ''}`}
              disabled={locked} aria-pressed={st.avatar === a.emoji}
              title={locked ? `Se destraba con ${a.at} ⭐` : 'Usar este avatar'} onClick={() => onLook({ avatar: a.emoji })}>
              <span className="pf-emoji">{a.emoji}</span>
              {locked && <span className="pf-lock">🔒 {a.at}⭐</span>}
            </button>
          );
        })}
      </div>

      <h3 className="pf-h">Mi marco</h3>
      <div className="pf-grid pf-frames">
        {FRAMES.map((f) => {
          const locked = f.at > st.stars;
          return (
            <button key={f.id} className={`pf-cell ${st.frame === f.id ? 'is-sel' : ''} ${locked ? 'is-locked' : ''}`}
              disabled={locked} aria-pressed={st.frame === f.id}
              title={locked ? `Se destraba con ${f.at} ⭐` : f.name} onClick={() => onLook({ frame: f.id })}>
              <Avatar st={st} size={44} frame={f.id} />
              <span className="pf-fname">{locked ? `🔒 ${f.at}⭐` : f.name}</span>
            </button>
          );
        })}
      </div>

      <h3 className="pf-h">Títulos</h3>
      <ol className="pf-titles">
        {TITLES.map((x) => (
          <li key={x.name} className={x.at <= st.stars ? (x === t ? 'is-now' : 'is-got') : ''}>
            <span>{x.icon} {x.name}</span><small>{x.at} ⭐</small>
          </li>
        ))}
      </ol>
      <p className="pf-note">Las estrellas se ganan con los 🎯 desafíos y nunca se gastan. Quedan guardadas en este navegador.</p>
    </Modal>
  );
}
