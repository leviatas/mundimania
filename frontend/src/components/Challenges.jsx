import { useMemo, useState } from 'react';
import Modal from './Modal.jsx';
import { CHALLENGES, allBlocks, doneChallenges } from '../challenges.js';

/**
 * 🎯 Desafíos: cosas que las tarjetas no hacen solas. Se marcan con ✅ cuando el proyecto ya las tiene.
 * onSolve(challenge) agrega la solución al objeto que se está programando.
 */
export default function Challenges({ project, who, onSolve, onClose }) {
  const [open, setOpen] = useState(null);
  const done = useMemo(() => {
    const saved = doneChallenges(), bl = allBlocks(project);
    return Object.fromEntries(CHALLENGES.map((c) => [c.id, !!saved[c.id] || c.check(bl)]));
  }, [project]);
  const count = CHALLENGES.filter((c) => done[c.id]).length;
  return (
    <Modal title="🎯 Desafíos de programación" onClose={onClose}>
      <p className="ch-intro">
        Estas cosas <b>no</b> se hacen con una tarjeta: hay que meterse en los bloques de adentro y usar
        “si”, variables, “repetir”… Cuando tu juego lo logra, se marca solo con ✅. <b>{count} de {CHALLENGES.length}</b>
      </p>
      <div className="ch-list">
        {CHALLENGES.map((c) => (
          <div key={c.id} className={`ch-item ${done[c.id] ? 'is-done' : ''}`}>
            <button className="ch-head" onClick={() => setOpen(open === c.id ? null : c.id)} aria-expanded={open === c.id}>
              <span className="ch-icon">{done[c.id] ? '✅' : c.icon}</span>
              <span className="ch-text"><b>{c.title}</b><small>{c.text}</small></span>
              <span className="ch-tag">{c.concept}</span>
            </button>
            {open === c.id && (
              <div className="ch-body">
                <p>💡 {c.hint}</p>
                {c.solution && (
                  <div className="ch-sol">
                    <button className="btn-ghost" onClick={() => onSolve(c)}>🧩 Mostrame cómo (lo agrego a {who})</button>
                    {c.solutionNote && <small>{c.solutionNote}</small>}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </Modal>
  );
}
