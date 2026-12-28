import { useMemo, useState } from 'react';
import Modal from './Modal.jsx';
import SolutionView from './SolutionView.jsx';
import { blockLabel, blockPlace } from '../blocks/setup.js';
import { Avatar } from './Profile.jsx';
import { CHALLENGES, GUIDE_RULES, byId, contextOf, guideOf } from '../challenges.js';
import { DAILY_BONUS, liveStreak, rewardOf, titleOf } from '../stars.js';

const LVL = { 1: '⭐', 2: '⭐⭐', 3: '⭐⭐⭐' };
const LVL_NAME = { 1: 'Fáciles', 2: 'Medianos', 3: 'Difíciles' };

/** Cuánto falta para mañana (los desafíos del día cambian a la medianoche). */
function untilTomorrow() {
  const now = new Date(), t = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const m = Math.round((t - now) / 60000), h = Math.floor(m / 60);
  return h ? `${h} h ${m % 60} min` : `${m} min`;
}

/**
 * 🎯 Desafíos: los 3 del día (estrellas dobles) y la lista completa.
 * onPeek(challenge) avisa que se miró la solución (después ese desafío da 1 ⭐): se muestra para copiarla a mano,
 * no se agrega sola al proyecto. player: el id del jugador, para los bloques "al chocar con…" de las soluciones.
 */
export default function Challenges({ project, play, player, mode, who, st, onPeek, onShowBlock, onCoach, onProfile, onClose }) {
  const [tab, setTab] = useState('hoy');
  const [open, setOpen] = useState(null);
  const [guide, setGuide] = useState(null);
  const [peek, setPeek] = useState(null);
  const ctx = useMemo(() => contextOf(project, play), [project, play]);
  const now = (c) => { try { return !!c.check(ctx); } catch { return false; } };
  const daily = st.daily.ids.map((id) => byId[id]);
  const earnedCount = CHALLENGES.filter((c) => st.earned[c.id]).length;
  const t = titleOf(st.stars);
  const streak = liveStreak(st);

  const item = (c, { isDaily = false } = {}) => {
    const done = isDaily ? !!st.daily.done[c.id] : !!st.earned[c.id];
    const reward = rewardOf(st, c);
    const key = (isDaily ? 'd:' : '') + c.id;
    return (
      <div key={key} className={`ch-item ${done ? 'is-done' : ''} ${isDaily ? 'is-daily' : ''}`}>
        <button className="ch-head" onClick={() => setOpen(open === key ? null : key)} aria-expanded={open === key}>
          <span className="ch-icon">{done ? '✅' : c.icon}</span>
          <span className="ch-text">
            <b>{c.title}</b>
            <small>{c.text}</small>
          </span>
          <span className="ch-side">
            <span className="ch-lvl" title={`Nivel ${c.lvl}`}>{LVL[c.lvl]}</span>
            {done ? <span className="ch-got">¡Hecho!</span>
              : reward > 0 ? <span className="ch-reward">+{reward} ⭐</span>
                : <span className="ch-got">ya lo hiciste</span>}
          </span>
        </button>
        {open === key && (
          <div className="ch-body">
            <p><span className="ch-tag">{c.concept}</span></p>
            <p>💡 {c.hint}</p>
            {c.guide?.length > 0 && (
              <div className="ch-guide">
                <button className="btn-ghost" onClick={() => setGuide(guide === key ? null : key)} aria-expanded={guide === key}>
                  📋 {guide === key ? 'Ocultar la guía' : 'Guía exacta: ¿qué tiene que tener?'}
                </button>
                {guide === key && (() => {
                  const steps = guideOf(c, ctx);
                  const marks = steps.filter((g) => g.ok !== null);
                  return (
                    <div className="ch-guide-box">
                      <b>Para que se cumpla, tu proyecto tiene que tener: <span className="ch-guide-count">{marks.filter((g) => g.ok).length} de {marks.length} ✅</span></b>
                      <ul>
                        {steps.map((g, i) => (
                          <li key={i} className={g.ok === null ? 'is-note' : g.ok ? 'is-ok' : ''}>
                            <span className="ch-guide-mark" aria-label={g.ok === null ? 'aclaración' : g.ok ? 'listo' : 'falta'}>{g.ok === null ? 'ℹ️' : g.ok ? '✅' : '⬜'}</span>
                            <span>
                              {g.text}
                              {g.ok === false && g.types.length > 0 && (
                                <span className="ch-where">
                                  {g.types.map((t) => {
                                    const pl = blockPlace(t, mode);
                                    if (!pl) return null;
                                    return (
                                      <button key={t} className="ch-where-btn" onClick={() => onShowBlock(t, pl)}
                                        title={pl.pro ? 'Este bloque está en modo Pro: te paso a Pro y te lo muestro' : 'Mostrame dónde está en la paleta'}>
                                        📍 “{blockLabel(t)}” → {pl.pro ? '🧩 Pro: ' : ''}{pl.icon} {pl.name}{pl.group ? ` (${pl.group})` : ''}
                                      </button>
                                    );
                                  })}
                                </span>
                              )}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <small>Los ✅ se marcan solos a medida que tu proyecto lo va cumpliendo. {GUIDE_RULES.join(' ')}</small>
                    </div>
                  );
                })()}
              </div>
            )}
            {c.card && !done && (
              <button className="btn-primary ch-coach" onClick={() => onCoach(c)}>👆 Enseñame paso a paso: abrir la tarjeta, cambiarla y achicarla</button>
            )}
            {!done && now(c) && <p className="ch-warn">👀 Tu proyecto ya lo tiene desde antes. Para ganar las estrellas, armalo de nuevo (o en otro juego).</p>}
            {c.solution && !done && (
              <div className="ch-sol">
                <button className="btn-ghost" aria-expanded={peek === key}
                  onClick={() => { if (peek !== key) onPeek(c); setPeek(peek === key ? null : key); }}>
                  🧩 {peek === key ? 'Ocultar la solución' : 'Mostrame la solución'}
                </button>
                {peek === key ? (
                  <>
                    <SolutionView solution={c.solution({ player })} />
                    <small>👀 Es solo para mirar: armala vos con los bloques. {c.solutionNote || (who ? `Podés armarla en ${who}.` : '')} Como miraste la solución, este desafío da 1 ⭐.</small>
                  </>
                ) : <small>Si mirás la solución, este desafío da 1 ⭐ (igual la tenés que armar vos).</small>}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <Modal title="🎯 Desafíos" onClose={onClose}>
      <button className="ch-me" onClick={onProfile} title="Mis estrellas, mi avatar y mi título">
        <Avatar st={st} size={46} />
        <span className="ch-me-text">
          <b>{t.icon} {t.name}</b>
          <small>{earnedCount} de {CHALLENGES.length} desafíos · tocá para elegir tu avatar</small>
        </span>
        <span className="ch-me-stars">{st.stars} ⭐</span>
        {streak > 0 && <span className="ch-me-streak" title="Días seguidos completando los 3 desafíos del día">🔥 {streak}</span>}
      </button>

      <div className="tabs ch-tabs" role="tablist">
        <button role="tab" className={`tab ${tab === 'hoy' ? 'is-sel' : ''}`} aria-selected={tab === 'hoy'} onClick={() => setTab('hoy')}>📅 Hoy</button>
        <button role="tab" className={`tab ${tab === 'todos' ? 'is-sel' : ''}`} aria-selected={tab === 'todos'} onClick={() => setTab('todos')}>📚 Todos ({CHALLENGES.length})</button>
      </div>

      {tab === 'hoy' ? (
        <>
          <p className="ch-intro">
            Los <b>desafíos del día</b> dan <b>estrellas dobles</b>. Si hacés los 3, ganás <b>+{DAILY_BONUS} ⭐</b> extra y
            tu racha 🔥 sigue. Se marcan solos cuando tu juego lo logra.
          </p>
          <div className="ch-list">{daily.map((c) => item(c, { isDaily: true }))}</div>
          <p className={`ch-bonus ${st.daily.bonus ? 'is-done' : ''}`}>
            {st.daily.bonus ? `🏅 ¡Hiciste los 3 de hoy! +${DAILY_BONUS} ⭐` : `🏅 Los 3 de hoy: ${daily.filter((c) => st.daily.done[c.id]).length} de 3`}
            <small>Desafíos nuevos en {untilTomorrow()}</small>
          </p>
        </>
      ) : (
        <>
          <p className="ch-intro">
            Estas cosas <b>no</b> se hacen con una tarjeta: hay que meterse en los bloques de adentro y usar “si”, variables,
            “repetir”… Cada uno da sus estrellas la primera vez que lo lográs.
          </p>
          {[1, 2, 3].map((lvl) => (
            <div key={lvl} className="ch-group">
              <h3>{LVL[lvl]} {LVL_NAME[lvl]} <small>{CHALLENGES.filter((c) => c.lvl === lvl && st.earned[c.id]).length} de {CHALLENGES.filter((c) => c.lvl === lvl).length}</small></h3>
              <div className="ch-list">{CHALLENGES.filter((c) => c.lvl === lvl).map((c) => item(c))}</div>
            </div>
          ))}
        </>
      )}
    </Modal>
  );
}
