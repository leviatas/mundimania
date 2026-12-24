import Modal from './Modal.jsx';
import { Avatar } from './Profile.jsx';
import { byId } from '../challenges.js';
import { DAILY_BONUS, liveStreak, rewardOf, today } from '../stars.js';

const LS_SEEN = 'mundimania:dailySeen';
const LVL = { 1: '⭐', 2: '⭐⭐', 3: '⭐⭐⭐' };

/** ¿Ya se mostraron hoy los desafíos del día? */
export const dailySeenToday = () => { try { return localStorage.getItem(LS_SEEN) === today(); } catch { return true; } };
export const markDailySeen = () => { try { localStorage.setItem(LS_SEEN, today()); } catch { /* sin espacio */ } };
/** Cuántos de los 3 del día faltan. */
export const dailyPending = (st) => (st.daily?.ids || []).filter((id) => !st.daily.done[id]).length;

/**
 * 📅 La primera vez que se entra en el día: los 3 desafíos de hoy, para que el chico los vea de entrada.
 * onGo abre la lista de desafíos (donde están las pistas y el "mostrame cómo").
 */
export default function DailyPopup({ st, onGo, onClose }) {
  const daily = st.daily.ids.map((id) => byId[id]).filter(Boolean);
  const streak = liveStreak(st);
  const done = daily.filter((c) => st.daily.done[c.id]).length;
  return (
    <Modal title="📅 ¡Desafíos de hoy!" onClose={onClose}>
      <div className="dp">
      <div className="dp-hello">
        <Avatar st={st} size={54} />
        <p>
          <b>¡Hola! Hoy hay 3 desafíos nuevos.</b>
          <small>Dan <b>estrellas dobles</b> y, si hacés los 3, ganás <b>+{DAILY_BONUS} ⭐</b> extra
            {streak > 0 ? <> y tu racha 🔥 de {streak} {streak === 1 ? 'día' : 'días'} sigue</> : <> y empezás una racha 🔥</>}.</small>
        </p>
      </div>
      <div className="ch-list">
        {daily.map((c) => {
          const ok = !!st.daily.done[c.id];
          return (
            <div key={c.id} className={`ch-item is-daily ${ok ? 'is-done' : ''}`}>
              <div className="ch-head">
                <span className="ch-icon">{ok ? '✅' : c.icon}</span>
                <span className="ch-text"><b>{c.title}</b><small>{c.text}</small></span>
                <span className="ch-side">
                  <span className="ch-lvl">{LVL[c.lvl]}</span>
                  {ok ? <span className="ch-got">¡Hecho!</span> : <span className="ch-reward">+{rewardOf(st, c)} ⭐</span>}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      {done > 0 && <p className="dp-done">🏅 Ya hiciste {done} de 3</p>}
      <div className="dp-actions">
        <button className="btn-primary" onClick={onGo}>🎯 ¡Quiero hacerlos!</button>
        <button className="btn-ghost" onClick={onClose}>Ahora no</button>
      </div>
      <p className="dp-note">Los desafíos están siempre en el botón 🎯.</p>
      </div>
    </Modal>
  );
}
