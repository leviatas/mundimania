import CostumeIcon from './CostumeIcon.jsx';
import { useState } from 'react';
import EmojiPicker from './EmojiPicker.jsx';
import { BACKGROUNDS } from '../blocks/registry.js';
import { stageSize, STAGE_MAX } from '../engine/engine.js';
import { hasBody } from '../engine/bodies.js';
import { isImageBg } from '../engine/backgrounds.js';
import { stretchOf, STRETCH_LIMITS } from '../engine/art.js';
import { bodyProfile } from '../engine/bodies.js';

/** Igual que en el motor: los emojis con cuerpo dibujado (🐱, 😀…) no se estiran. */
const stretchOfSprite = (sel) => {
  const c = sel.costumes[sel.costume], st = stretchOf(c);
  return st && c[0] !== '#' && bodyProfile(c, sel.body || 'auto') ? '' : st;
};

/**
 * Achica una imagen del dispositivo al tamaño del escenario (recortada al medio, 4:3)
 * y la devuelve como JPEG liviano, para que el proyecto se pueda guardar y compartir.
 */
async function imageToBackground(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const cv = document.createElement('canvas');
    cv.width = 960; cv.height = 720;
    const c = cv.getContext('2d');
    const k = Math.max(cv.width / img.width, cv.height / img.height);
    const w = img.width * k, h = img.height * k;
    c.drawImage(img, (cv.width - w) / 2, (cv.height - h) / 2, w, h);
    let q = 0.78, out = cv.toDataURL('image/jpeg', q);
    while (out.length > 220_000 && q > 0.4) { q -= 0.1; out = cv.toDataURL('image/jpeg', q); }
    return out;
  } finally { URL.revokeObjectURL(url); }
}

function NumField({ label, value, onChange, step = 1 }) {
  return (
    <label className="num-field">
      <span>{label}</span>
      <input type="number" inputMode="decimal" step={step} value={Math.round(value * 100) / 100}
        onChange={(e) => onChange(Number(e.target.value) || 0)} />
    </label>
  );
}

function Stepper({ icon, label, value, max, onChange }) {
  return (
    <div className="stepper" aria-label={label}>
      <span className="stepper-label">{icon} {label}</span>
      <button className="btn-small" disabled={value <= 1} onClick={() => onChange(value - 1)} aria-label={`Achicar ${label}`}>−</button>
      <b className="stepper-val">{value}</b>
      <button className="btn-small" disabled={value >= max} onClick={() => onChange(value + 1)} aria-label={`Agrandar ${label}`}>+</button>
    </div>
  );
}

// Cuántas pantallas mide el escenario: crece hacia la derecha (ancho) y hacia arriba (alto).
function StageSizeRow({ size, onChange }) {
  return (
    <div className="bg-row">
      <span className="label">Tamaño del escenario (en pantallas)</span>
      <div className="stage-size">
        <Stepper icon="➡️" label="ancho" value={size.w} max={STAGE_MAX.w} onChange={(w) => onChange({ ...size, w })} />
        <Stepper icon="⬆️" label="alto" value={size.h} max={STAGE_MAX.h} onChange={(h) => onChange({ ...size, h })} />
      </div>
      {(size.w > 1 || size.h > 1) && (
        <span className="label stage-size-tip">Arrastrá el fondo para recorrerlo. Para que la cámara se mueva al jugar, usá el bloque “cámara sigue a este objeto”.</span>
      )}
    </div>
  );
}

/** Prende o apaga el cuerpo con patas de los emojis que son solo una cabeza. */
function BodyButton({ sel, onUpdate }) {
  const head = hasBody(sel.costumes[sel.costume] ?? sel.costumes[0]);
  const mode = sel.body || 'auto';
  const on = mode === 'on' || (mode === 'auto' && head);
  const next = on ? 'off' : head ? 'auto' : 'on';
  return (
    <button className={`btn-small body-btn ${on ? 'is-on' : ''}`} onClick={() => onUpdate(sel.id, { body: next })}
      title={on ? 'Quitar el cuerpo' : 'Ponerle cuerpo'} aria-label={on ? 'Quitar el cuerpo' : 'Ponerle cuerpo'} aria-pressed={on}>
      🧍
    </button>
  );
}

/** Niveles del juego: cada uno es otro escenario con sus objetos. */
function LevelsRow({ level, levels, onLevel, onAdd, onDelete }) {
  return (
    <div className="levels-row">
      <span className="label">🏁 Niveles</span>
      <div className="level-chips">
        {Array.from({ length: levels }, (_, i) => (
          <button key={i} className={`bg-chip ${i === level ? 'is-sel' : ''}`} aria-pressed={i === level}
            onClick={() => onLevel(i)} title={`Armar el nivel ${i + 1}`}>{i + 1}</button>
        ))}
        <button className="bg-chip level-add" onClick={onAdd} title="Agregar un nivel (copia del que estás viendo)">➕ Nuevo nivel</button>
        {levels > 1 && <button className="btn-small danger" onClick={onDelete} title={`Borrar el nivel ${level + 1}`} aria-label={`Borrar el nivel ${level + 1}`}>🗑️</button>}
      </div>
      {levels > 1 && <span className="label level-tip">▶ empieza en el nivel que estás viendo. Se pasa al siguiente con “pasar al siguiente nivel” o la 🚪 Puerta.</span>}
    </div>
  );
}

export default function SpritePanel({ project, level = 0, levels = 1, onLevel, onAddLevel, onDeleteLevel, selectedId, onSelect, onAdd, onUpdate, onDelete, onDuplicate, onBackground, onStageSize, onKit }) {
  const [picker, setPicker] = useState(null); // 'add' | 'costume'
  const [busyBg, setBusyBg] = useState(false);
  const sel = project.sprites.find((s) => s.id === selectedId);

  return (
    <div className="sprite-panel">
      {onLevel && <LevelsRow level={level} levels={levels} onLevel={onLevel} onAdd={onAddLevel} onDelete={onDeleteLevel} />}
      <div className="sprite-list">
        {project.sprites.map((s) => (
          <button key={s.id} className={`sprite-card ${s.id === selectedId ? 'is-sel' : ''}`} onClick={() => onSelect(s.id)}>
            <CostumeIcon className="sprite-emoji" c={s.costumes[s.costume] || s.costumes[0]} body={s.body} size={44} />
            <span className="sprite-name">{s.name}</span>
          </button>
        ))}
        {onKit && (
          <button className="sprite-card sprite-add sprite-kit" onClick={onKit} aria-label="Agregar piezas prehechas">
            <span className="sprite-emoji">🧰</span>
            <span className="sprite-name">Piezas</span>
          </button>
        )}
        <button className="sprite-card sprite-add" onClick={() => setPicker('add')} aria-label="Agregar objeto">
          <span className="sprite-emoji">➕</span>
          <span className="sprite-name">Nuevo</span>
        </button>
      </div>

      {sel && (
        <div className="sprite-props">
          <div className="props-row">
            <label className="name-field">
              <span>Nombre</span>
              <input value={sel.name} maxLength={24} onChange={(e) => onUpdate(sel.id, { name: e.target.value || 'Objeto' })} />
            </label>
            <button className="btn-small" onClick={() => onUpdate(sel.id, { visible: !sel.visible })} title="Mostrar/esconder">
              {sel.visible ? '👁️' : '🙈'}
            </button>
            <BodyButton sel={sel} onUpdate={onUpdate} />
            <button className="btn-small" onClick={() => onDuplicate(sel.id)} title="Duplicar">📑</button>
            <button className="btn-small danger" onClick={() => onDelete(sel.id)} title="Borrar" disabled={project.sprites.length <= 1}>🗑️</button>
          </div>
          <div className="props-row">
            <NumField label="x" value={sel.x} onChange={(x) => onUpdate(sel.id, { x })} />
            <NumField label="y" value={sel.y} onChange={(y) => onUpdate(sel.id, { y })} />
            <NumField label="tamaño" value={sel.size} onChange={(size) => onUpdate(sel.id, { size: Math.max(5, size) })} step={10} />
            <NumField label="dirección" value={sel.dir} onChange={(dir) => onUpdate(sel.id, { dir })} step={15} />
          </div>
          {stretchOfSprite(sel) && (() => {
            // todo menos monedas y diamantes: cuánto está estirado (también con las manijas en el escenario)
            const st = stretchOfSprite(sel);
            const pct = (v, [a, b]) => Math.min(b, Math.max(a, (v || 0) / 100));
            return (
              <div className="props-row">
                <NumField label="↔️ largo %" value={(sel.sw || 1) * 100} step={10}
                  onChange={(v) => onUpdate(sel.id, { sw: pct(v, STRETCH_LIMITS.w) })} />
                {st.includes('h') && (
                  <NumField label="↕️ alto %" value={(sel.sh || 1) * 100} step={10}
                    onChange={(v) => onUpdate(sel.id, { sh: pct(v, STRETCH_LIMITS.h) })} />
                )}
                <span className="label stretch-tip">o estiralo con las manijas en el escenario</span>
              </div>
            );
          })()}
          <div className="props-row costumes">
            <span className="label">Disfraces</span>
            {sel.costumes.map((c, i) => (
              <span key={i} className={`costume ${i === sel.costume ? 'is-sel' : ''}`}>
                <button onClick={() => onUpdate(sel.id, { costume: i })}><CostumeIcon c={c} body={sel.body} size={30} /></button>
                {sel.costumes.length > 1 && (
                  <button className="costume-x" aria-label="Quitar disfraz" onClick={() => {
                    const costumes = sel.costumes.filter((_, j) => j !== i);
                    onUpdate(sel.id, { costumes, costume: Math.min(sel.costume, costumes.length - 1) });
                  }}>×</button>
                )}
              </span>
            ))}
            <button className="btn-small" onClick={() => setPicker('costume')} aria-label="Agregar disfraz">➕</button>
          </div>
        </div>
      )}

      <div className="bg-row">
        <span className="label">Fondo</span>
        <div className="bg-chips">
          {BACKGROUNDS.map(([label, id]) => (
            <button key={id} className={`bg-chip ${project.background === id ? 'is-sel' : ''}`} onClick={() => onBackground(id)}>{label}</button>
          ))}
          <label className={`bg-chip bg-upload ${isImageBg(project.background) ? 'is-sel' : ''}`} title="Usar una foto o dibujo de tu dispositivo como fondo">
            {busyBg ? '⏳ Cargando…' : isImageBg(project.background) ? '🖼️ Mi imagen (cambiar)' : '📷 Mi imagen…'}
            <input type="file" accept="image/*" hidden onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              setBusyBg(true);
              try { onBackground(await imageToBackground(f)); }
              catch { window.alert('No se pudo usar esa imagen. Probá con otra (JPG o PNG).'); }
              finally { setBusyBg(false); }
            }} />
          </label>
        </div>
      </div>

      <StageSizeRow size={stageSize(project)} onChange={onStageSize} />

      {picker && (
        <EmojiPicker
          title={picker === 'add' ? 'Elegí un objeto nuevo' : 'Agregá un disfraz'}
          onClose={() => setPicker(null)}
          onPick={(e, group) => {
            if (picker === 'add') onAdd(e, group);
            else onUpdate(sel.id, { costumes: [...sel.costumes, e], costume: sel.costumes.length });
            setPicker(null);
          }}
        />
      )}
    </div>
  );
}
