import { useState } from 'react';
import { EMOJI_GROUPS } from '../project.js';
import Modal from './Modal.jsx';
import CostumeIcon from './CostumeIcon.jsx';

export default function EmojiPicker({ title, onPick, onClose }) {
  const groups = Object.keys(EMOJI_GROUPS);
  const [tab, setTab] = useState(groups[0]);
  const [custom, setCustom] = useState('');
  return (
    <Modal title={title} onClose={onClose}>
      <div className="tabs">
        {groups.map((g) => (
          <button key={g} className={`tab ${tab === g ? 'is-sel' : ''}`} onClick={() => setTab(g)}>{g}</button>
        ))}
      </div>
      <div className="emoji-grid">
        {EMOJI_GROUPS[tab].map((e) => (
          <button key={e} className="emoji-btn" onClick={() => onPick(e, tab)}><CostumeIcon c={e} size={38} /></button>
        ))}
      </div>
      <form className="emoji-custom" onSubmit={(ev) => { ev.preventDefault(); if (custom.trim()) onPick(custom.trim().slice(0, 8), 'Otro'); }}>
        <input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="…o pegá cualquier emoji o letra" maxLength={8} />
        <button type="submit" className="btn-primary">Usar</button>
      </form>
    </Modal>
  );
}
