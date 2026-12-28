import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import BlocklyEditor from './components/BlocklyEditor.jsx';
import Stage from './components/Stage.jsx';
import SpritePanel from './components/SpritePanel.jsx';
import Gallery from './components/Gallery.jsx';
import ShareDialog from './components/ShareDialog.jsx';
import QrDialog from './components/QrDialog.jsx';
import Tour, { tourDone, markDone as markHelpSeen } from './components/Tour.jsx';
import Tutorial from './components/Tutorial.jsx';
import Manual from './components/Manual.jsx';
import HelpMenu from './components/HelpMenu.jsx';
import KitPicker from './components/KitPicker.jsx';
import CostumeIcon from './components/CostumeIcon.jsx';
import Challenges from './components/Challenges.jsx';
import BlockSearch, { BlockSearchModal } from './components/BlockSearch.jsx';
import AdminDialog from './components/AdminDialog.jsx';
import DailyPopup, { dailySeenToday, markDailySeen, dailyPending } from './components/DailyPopup.jsx';
import CardCoach from './components/CardCoach.jsx';
import { cardData } from './blocks/expand.js';
import { makePieceSprite, makeStarter, findPlayerId, variablesIn } from './kits/genres.js';
import { checkProgress, loadStars, markHelped, setLook, unlocksBetween, titleOf } from './stars.js';
import Profile, { Avatar } from './components/Profile.jsx';
import { APP_VERSION_LABEL, APP_VERSION_TITLE } from './version.js';
import { artOf } from './engine/art.js';
import { helpBus } from './blocks/docs.js';
import { generateCode } from './blocks/setup.js';
import { registry } from './blocks/registry.js';
import {
  newProject, newSprite, uid, loadLocal, saveLocal, saveRemote, autosaveRemote, loadRemote, isOwned, claimKey, countPlay, getAuthor, setAuthor,
  projectMode, getModePref, setModePref,
  levelView, levelWrite, toLevels, fromLevels, copyLevel, levelCount, MAX_LEVELS, sceneSig, keepCurrentBlocks,
} from './project.js';

// Mismo criterio que el CSS: celular, tablet vertical o teléfono acostado.
const AUTOSAVE_MS = 10 * 60 * 1000; // guardado automático en la nube
const COMPACT_MQ = '(max-width: 899px), (max-height: 520px)';

const KEYMAP = { ' ': 'space', ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
const keyName = (e) => KEYMAP[e.key] || (/^[a-z0-9]$/i.test(e.key) ? e.key.toLowerCase() : null);

const LS_CLIP = 'mundimania:clipboard';
const readClip = () => { try { return JSON.parse(localStorage.getItem(LS_CLIP)); } catch { return null; } };

function parseHash() {
  const m = location.hash.match(/^#\/(p|play)\/([A-Za-z0-9_-]{4,20})(?:\?(.*))?$/);
  if (!m) return null;
  const q = new URLSearchParams(m[3] || '');
  const key = q.get('llave');
  const nivel = Number(q.get('nivel'));
  return { mode: m[1], id: m[2], key: key && /^[A-Za-z0-9_-]{16,64}$/.test(key) ? key : null,
    level: Number.isInteger(nivel) && nivel >= 1 ? nivel - 1 : 0 }; // ?nivel=3: el enlace para jugar empieza en el nivel 3
}

export default function App({ guest = null }) {
  // guest: entró con el QR "solo para jugar" (sin código de invitación): solo puede jugar ese proyecto
  const route = useMemo(() => (guest ? { mode: 'play', id: guest.id, key: null, level: 0 } : parseHash()), [guest]);
  const playMode = route?.mode === 'play';
  const saved = useMemo(() => (route ? null : loadLocal()), [route]);

  const [project, setProject] = useState(() => saved?.project || { ...newProject(getModePref()), author: getAuthor() });
  const [serverId, setServerId] = useState(saved?.serverId || null);
  const [selectedId, setSelectedId] = useState(() => (saved?.project || project).sprites[0]?.id);
  const [loadKey, setLoadKey] = useState(0);
  const [level, setLevel] = useState(0); // nivel que se está armando (0 = nivel 1)
  const [running, setRunning] = useState(false);
  const [view, setView] = useState(playMode ? 'stage' : 'code');
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState(null);
  const [full, setFull] = useState(playMode);
  // qué tan ancho se ve el escenario al lado de los objetos (lo elige cada uno arrastrando la barrita)
  const [stageScale, setStageScale] = useState(() => {
    const v = Number(localStorage.getItem('mundimania:stageScale'));
    return v >= 0.35 && v <= 1 ? v : 1;
  });
  const sideRef = useRef(null);
  // computadora y tablet: los bloques y el panel de objetos pueden intercambiar de lugar.
  // Hasta que se toca ⇄, cada modo trae lo suyo: en Fácil, objetos y niveles a la izquierda, escenario a la
  // derecha y los bloques abajo; en Pro, los bloques a la izquierda. Al tocar ⇄ la elección queda para los dos modos.
  const [swapPref, setSwapPref] = useState(() => {
    const v = localStorage.getItem('mundimania:swapPanes:all');
    if (v === '1' || v === '0') return v === '1';
    // lo que se había elegido antes, cuando se guardaba para cada modo
    if (localStorage.getItem('mundimania:swapPanes') === '1') return true;
    if (localStorage.getItem('mundimania:swapPanes:facil') === '0') return false;
    return null; // null: todavía no se eligió
  });
  useEffect(() => {
    localStorage.removeItem('mundimania:swapPanes');
    localStorage.removeItem('mundimania:swapPanes:facil');
    if (swapPref !== null) localStorage.setItem('mundimania:swapPanes:all', swapPref ? '1' : '0');
  }, [swapPref]);
  // ancho del costado (escenario + objetos): se agranda corriendo la barrita hacia la izquierda
  const [sideW, setSideW] = useState(() => {
    const v = Number(localStorage.getItem('mundimania:sideW'));
    return v >= 300 ? v : null; // null: el ancho de siempre
  });
  useEffect(() => {
    if (sideW) localStorage.setItem('mundimania:sideW', String(Math.round(sideW)));
    else localStorage.removeItem('mundimania:sideW');
  }, [sideW]);
  const dragSide = (e) => {
    const side = sideRef.current, main = side?.parentElement;
    if (!side) return;
    e.preventDefault();
    // el ancho de la columna del escenario (con los paneles intercambiados el costado no tiene caja propia)
    const x0 = e.clientX, w0 = side.querySelector('.pane-stage').getBoundingClientRect().width;
    const max = () => main.clientWidth - 260; // que siempre quede lugar para los bloques
    const move = (ev) => setSideW(Math.min(max(), Math.max(300, w0 - (ev.clientX - x0))));
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };
  useEffect(() => { localStorage.setItem('mundimania:stageScale', String(stageScale)); }, [stageScale]);
  // 🔒 candado de los bloques: trabados no se mueven ni se borran (para recorrer el código sin desarmarlo)
  const [locked, setLocked] = useState(() => localStorage.getItem('mundimania:lockBlocks') === '1');
  useEffect(() => {
    if (locked) localStorage.setItem('mundimania:lockBlocks', '1'); else localStorage.removeItem('mundimania:lockBlocks');
  }, [locked]);
  // con los paneles intercambiados (modo Fácil): alto del escenario; se puede bajar hasta que de los bloques quede solo la barra
  const [swapStageH, setSwapStageH] = useState(() => {
    const v = Number(localStorage.getItem('mundimania:swapStageH'));
    return v >= 120 ? v : null;
  });
  useEffect(() => {
    if (swapStageH) localStorage.setItem('mundimania:swapStageH', String(Math.round(swapStageH)));
    else localStorage.removeItem('mundimania:swapStageH');
  }, [swapStageH]);
  /** El alto más grande que puede tener el escenario: los bloques quedan solo con su barra y a la izquierda queda lugar para los objetos. */
  const swapStageMax = () => {
    const side = sideRef.current, main = side?.parentElement, box = side?.querySelector('.stage-box');
    const code = main?.querySelector('.pane-code');
    if (!box || !code) return 0;
    const bar = code.querySelector('.pane-tools');
    const keep = (bar ? bar.offsetHeight : 48) + 4;
    const byH = box.getBoundingClientRect().height + code.getBoundingClientRect().height - keep;
    const byW = ((main.clientWidth - 20 - 260 - 16 - 16) * 3) / 4;
    return Math.max(120, Math.min(byH, byW));
  };
  const dragSplit = (e) => {
    const side = sideRef.current, box = side?.querySelector('.stage-box');
    if (!box) return;
    e.preventDefault();
    if (swapped) {
      const y0 = e.clientY, h0 = box.getBoundingClientRect().height, hMax = swapStageMax();
      const move = (ev) => setSwapStageH(Math.round(Math.min(hMax, Math.max(120, h0 + ev.clientY - y0))));
      const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
      return;
    }
    const y0 = e.clientY, h0 = box.getBoundingClientRect().height, wMax = side.querySelector('.pane-stage').clientWidth - 16;
    const move = (ev) => {
      const h = Math.max(60, h0 + ev.clientY - y0);
      setStageScale(Math.min(1, Math.max(0.35, (h * 4) / 3 / wMax)));
    };
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };
  const [loading, setLoading] = useState(!!route);
  const [guestFail, setGuestFail] = useState(null);
  const [whoOpen, setWhoOpen] = useState(false);
  const [clip, setClip] = useState(readClip);
  const [tour, setTour] = useState(false);
  // ayuda: la primera vez aparece la bienvenida con el tutorial, el recorrido y el manual
  const [help, setHelp] = useState(() => (!playMode && !tourDone() ? 'welcome' : null));
  const [helpPulse, setHelpPulse] = useState(false);
  const [tutorial, setTutorial] = useState(false);
  const [manual, setManual] = useState(null); // { focus?: tipo de bloque }
  const [kit, setKit] = useState(null); // modo Fácil: { genre, tab: 'start' | 'pieces' }
  const [challenges, setChallenges] = useState(false);
  const [admin, setAdmin] = useState(false); // 🛠️ modo admin (se abre tocando la versión)
  const [searching, setSearching] = useState(false); // 🔎 ventana para buscar bloques (Ctrl + F)
  const [stars, setStars] = useState(loadStars);
  const [profile, setProfile] = useState(false);
  // 📅 la primera vez que se entra en el día se muestran los desafíos de hoy (después de la bienvenida, si la hay)
  const [daily, setDaily] = useState(() => !playMode && tourDone() && !dailySeenToday() && dailyPending(loadStars()) > 0);
  useEffect(() => { if (daily) markDailySeen(); }, [daily]);
  const [coach, setCoach] = useState(null); // tutorial de abrir y achicar una tarjeta (para un desafío)

  // cerrar el selector de objeto al tocar afuera
  useEffect(() => {
    if (!whoOpen) return;
    const close = (e) => { if (!e.target.closest('.who-pop, .who-btn')) setWhoOpen(false); };
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [whoOpen]);

  const engineRef = useRef(null);
  const editorRef = useRef(null);
  const projectRef = useRef(project);
  // última versión guardada en la nube (o abierta), como texto: json null = se toma apenas termina de cargar
  const cloudRef = useRef({ json: null, at: Date.now() });
  projectRef.current = project;

  const levelRef = useRef(level);

  // ---------- deshacer / rehacer del escenario (los bloques tienen su propio deshacer) ----------
  const hist = useRef({ past: [], future: [], last: 0, skip: false });
  const [, setHistV] = useState(0);

  /** Cambia el proyecto de forma síncrona (projectRef queda al día enseguida). */
  const commit = useCallback((fn) => {
    const prev = projectRef.current;
    const next = fn(prev);
    const h = hist.current;
    if (!h.skip && next !== prev && sceneSig(prev) !== sceneSig(next)) {
      // cambios seguidos (por ejemplo, escribir un nombre letra por letra) se deshacen juntos
      const now = Date.now();
      if (now - h.last > 700 || !h.past.length) {
        h.past.push(prev);
        if (h.past.length > 60) h.past.shift();
      }
      h.last = now;
      h.future = [];
      setHistV((v) => v + 1);
    }
    projectRef.current = next;
    setProject(next);
  }, []);
  /** Como commit, pero fn recibe y devuelve el nivel que se está armando (sus objetos, fondo y tamaño). */
  const commitLevel = useCallback((fn) => {
    const i = levelRef.current;
    commit((p) => levelWrite(p, i, fn(levelView(p, i))));
  }, [commit]);

  // el nivel que se está armando, visto como un proyecto de un solo nivel
  const scene = levelView(project, level);

  const notify = useCallback((msg, kind = 'info', ms = 3500) => {
    setToast({ msg, kind, ms, id: uid() });
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.ms || 3500);
    return () => clearTimeout(t);
  }, [toast]);

  // registro de nombres para los desplegables de bloques
  registry.sprites = scene.sprites.map((s) => ({ id: s.id, name: s.name }));
  registry.levels = levelCount(project);

  const replaceProject = useCallback((p, sid = null) => {
    editorRef.current?.flush();
    engineRef.current?.stop();
    const copy = structuredClone(p);
    copy.variables ||= [];
    hist.current = { past: [], future: [], last: 0, skip: false };
    setHistV((v) => v + 1);
    projectRef.current = copy;
    cloudRef.current = { json: null, at: Date.now() }; // recién abierto: no hay nada nuevo que guardar
    setProject(copy);
    setServerId(sid);
    levelRef.current = 0;
    setLevel(0);
    setSelectedId(copy.sprites[0]?.id);
    setLoadKey((k) => k + 1);
  }, []);

  // abrir proyecto desde el enlace
  useEffect(() => {
    if (!route) return;
    // un enlace con llave (lo da el creador) le da permiso de editar a este dispositivo
    const claim = route.key && !playMode && !isOwned(route.id)
      ? claimKey(route.id, route.key).catch(() => false) : Promise.resolve(null);
    Promise.all([loadRemote(route.id), claim])
      .then(([r, claimed]) => {
        const mine = isOwned(r.id);
        if (playMode) {
          replaceProject({ ...r.data, title: r.title, author: r.author }, mine ? r.id : null);
          const lv = Math.min(route.level, levelCount(r.data) - 1);
          levelRef.current = lv; setLevel(lv);
          return;
        }
        replaceProject({ ...r.data, title: mine ? r.title : `${r.title} (remix)`, author: mine ? r.author : getAuthor() }, mine ? r.id : null);
        history.replaceState(null, '', mine ? `#/p/${r.id}` : '#/');
        if (claimed === true) notify('🔑 Listo: desde este dispositivo ya podés cambiar este proyecto y guardarlo.', 'info', 6000);
        else if (claimed === false) notify('🔒 Esa llave no sirve. Podés hacer tu propia versión: al guardar se hace una copia tuya.', 'error', 8000);
        else if (!mine) notify(`🔒 Este proyecto es de ${r.author || 'otra persona'}. Podés probarlo y cambiarlo, pero al guardar se hace una copia tuya: el original no cambia.`, 'info', 8000);
      })
      .catch((e) => {
        // el invitado del QR no tiene otra cosa que ver: un cartel en vez del juego de ejemplo
        if (guest) setGuestFail(e.message === 'pass' ? '🚫 Este QR ya no sirve: pedile uno nuevo a quien te lo dio.'
          : '😢 No encontramos ese juego. Puede que lo hayan borrado.');
        else notify('No encontramos ese proyecto 😢', 'error');
      })
      .finally(() => setLoading(false));
  }, [route, playMode, replaceProject, notify, guest]);

  // guardado automático en este dispositivo
  useEffect(() => {
    if (playMode) return;
    const t = setTimeout(() => saveLocal({ project, serverId }), 700);
    return () => clearTimeout(t);
  }, [project, serverId, playMode]);

  // guardado automático en la nube cada 10 minutos (si hubo cambios). Si el proyecto todavía no estaba en la nube,
  // se guarda privado; si ya estaba, se actualiza sin cambiar si está publicado en la comunidad.
  const autoRef = useRef({});
  autoRef.current = { running, serverId, modal };
  useEffect(() => {
    if (playMode) return undefined;
    let busy = false;
    const tick = async () => {
      const { running: r, serverId: sid, modal: m } = autoRef.current;
      const c = cloudRef.current;
      const every = (import.meta.env.DEV && window.__autosaveMs) || AUTOSAVE_MS; // en desarrollo se puede acortar para probar
      if (busy || r || m === 'share' || Date.now() - c.at < every) return;
      editorRef.current?.flush();
      const p = projectRef.current, json = JSON.stringify(p);
      if (c.json == null) { cloudRef.current = { ...c, json }; return; }
      if (json === c.json) return; // sin cambios desde la última vez
      busy = true;
      try {
        const thumbnail = engineRef.current?.snapshot(240);
        const id = await autosaveRemote(p, { serverId: sid, thumbnail });
        cloudRef.current = { json, at: Date.now() };
        if (id !== sid) {
          setServerId(id);
          history.replaceState(null, '', `#/p/${id}`);
          notify('☁️ Guardé tu proyecto en la nube (sin publicarlo). Se va a guardar solo cada 10 minutos.', 'info', 5000);
        } else notify('☁️ Guardado automático', 'info', 2000);
      } catch (e) {
        cloudRef.current = { ...c, at: Date.now() }; // se vuelve a probar en 10 minutos
        if (e.message === 'blocked_name') notify('☁️ No se pudo guardar solo: el proyecto está publicado en la comunidad y tiene un nombre que no se puede usar. Cambialo y guardá con 💾.', 'error', 8000);
      } finally { busy = false; }
    };
    const t = setInterval(tick, (import.meta.env.DEV && window.__autosaveMs) ? 500 : 30_000);
    return () => clearInterval(t);
  }, [playMode, notify]);
  // apenas se termina de abrir un proyecto, esa versión es la de partida (lo que cambie después es lo que se guarda)
  useEffect(() => {
    const t = setTimeout(() => {
      if (cloudRef.current.json != null) return;
      editorRef.current?.flush();
      cloudRef.current = { ...cloudRef.current, json: JSON.stringify(projectRef.current) };
    }, 1500);
    return () => clearTimeout(t);
  }, [loadKey]);

  // teclado
  useEffect(() => {
    const isTyping = (e) => {
      const t = e.target;
      return t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName);
    };
    const down = (e) => {
      // Ctrl + F (o ⌘ + F): buscar bloques en vez de buscar en la página
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'f' && !playMode) {
        e.preventDefault();
        setSearching(true);
        return;
      }
      if (isTyping(e)) return;
      const k = keyName(e);
      if (!k || !engineRef.current) return;
      if (engineRef.current.running && (k === 'space' || KEYMAP[e.key])) e.preventDefault();
      engineRef.current.setKey(k, true);
    };
    const up = (e) => {
      const k = keyName(e);
      if (!k) return;
      // si quedó enfocado un botón (por ejemplo ▶), que ESPACIO no lo vuelva a apretar mientras se juega
      if (engineRef.current?.running && !isTyping(e) && (k === 'space' || KEYMAP[e.key])) e.preventDefault();
      engineRef.current?.setKey(k, false);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  /** Proyecto con los bloques del editor recién guardados. */
  const latestProject = useCallback(() => {
    editorRef.current?.flush();
    return projectRef.current;
  }, []);

  /** Vuelve el escenario a como estaba (from: 'past' deshace, 'future' rehace). */
  const travel = (from) => {
    const h = hist.current, src = h[from], dst = from === 'past' ? h.future : h.past;
    if (!src.length || running) return;
    const cur = latestProject();
    const snap = src.pop();
    dst.push(cur);
    h.last = 0;
    h.skip = true;
    commit(() => keepCurrentBlocks(snap, cur));
    h.skip = false;
    setHistV((v) => v + 1);
    const p = projectRef.current, n = levelCount(p);
    const lv = Math.min(levelRef.current, n - 1);
    if (lv !== levelRef.current) { levelRef.current = lv; setLevel(lv); }
    const sprites = levelView(p, lv).sprites;
    setSelectedId((id) => (sprites.some((x) => x.id === id) ? id : sprites[0]?.id));
  };
  const undoScene = () => travel('past');
  const redoScene = () => travel('future');

  const updateSprite = useCallback((id, patch) => {
    commitLevel((p) => ({ ...p, sprites: p.sprites.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));
  }, [commitLevel]);

  const onBlocksChange = useCallback((id, blocks) => updateSprite(id, { blocks }), [updateSprite]);

  const onVariables = useCallback((ev) => {
    commit((p) => {
      let v = [...(p.variables || [])];
      if (ev.create && !v.includes(ev.create)) v.push(ev.create);
      if (ev.delete) v = v.filter((x) => x !== ev.delete);
      if (ev.rename) v = v.map((x) => (x === ev.rename[0] ? ev.rename[1] : x));
      return { ...p, variables: v };
    });
  }, [commit]);

  const run = useCallback(() => {
    const p = latestProject();
    const eng = engineRef.current;
    if (!eng) return;
    const codes = {};
    for (const l of toLevels(p)) {
      for (const s of l.sprites) {
        try { codes[s.id] = generateCode(s.blocks, l.sprites); }
        catch (e) { notify(`Problema con los bloques de ${s.name}`, 'error'); console.error(e); }
      }
    }
    // ▶ empieza en el nivel que se está armando (así se prueba cada nivel); el enlace para jugar, en el que se elija abajo
    eng.setProject(p, levelRef.current);
    eng.start(codes, levelRef.current);
    // el foco no se queda en ▶: así ESPACIO dispara/salta en vez de reiniciar el juego
    if (document.activeElement instanceof HTMLElement && document.activeElement.tagName === 'BUTTON') document.activeElement.blur();
    if (playMode && route) countPlay(route.id);
    if (window.matchMedia(COMPACT_MQ).matches) setView('stage');
  }, [latestProject, notify, playMode, route]);

  const stop = useCallback(() => engineRef.current?.stop(), []);

  const stageCallbacks = useMemo(() => ({
    onRunChange: setRunning,
    onError: (m) => notify('⚠️ ' + m, 'error'),
    onSpriteMoved: (id, x, y, dir) => updateSprite(id, dir === undefined ? { x, y } : { x, y, dir }),
    onSpriteResized: (id, patch) => updateSprite(id, patch),
    onSelect: (id) => setSelectedId(id),
  }), [notify, updateSprite]);

  /** Corre el objeto nuevo a la parte del escenario que se está mirando (sus x e y vienen pensadas para la pantalla inicial). */
  const atView = (s) => {
    const c = engineRef.current?.viewCenter();
    return c ? { ...s, x: Math.round((s.x || 0) + c.x), y: Math.round((s.y || 0) + c.y) } : s;
  };

  const addSprite = (emoji, name) => {
    const art = artOf(emoji);
    const s = atView(newSprite(emoji, name || art?.name || 'Objeto', scene.sprites));
    s.blocks = null;
    if (art) s.rotation = 'none';
    commitLevel((p) => ({ ...p, sprites: [...p.sprites, s] }));
    setSelectedId(s.id);
  };

  const duplicateSprite = (id) => {
    const p = levelView(latestProject(), levelRef.current);
    const src = p.sprites.find((s) => s.id === id);
    const copy = { ...structuredClone(src), id: uid(), name: newSprite('', src.name, p.sprites).name, x: src.x + 30 };
    commitLevel((q) => ({ ...q, sprites: [...q.sprites, copy] }));
    setSelectedId(copy.id);
  };

  const deleteSprite = (id) => {
    const s = scene.sprites.find((x) => x.id === id);
    if (!window.confirm(`¿Borrar a ${s?.name} con sus bloques?\n(Si te arrepentís, lo recuperás con ↶ arriba del escenario.)`)) return;
    const sprites = levelView(latestProject(), levelRef.current).sprites.filter((x) => x.id !== id);
    commitLevel((p) => ({ ...p, sprites }));
    setSelectedId(sprites[0]?.id);
  };

  const confirmReplace = () =>
    window.confirm('Se va a reemplazar tu proyecto actual.\nSi lo querés conservar, guardalo antes con 💾.\n\n¿Seguimos?');

  const onSave = async ({ shared }) => {
    const p = latestProject();
    stop();
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const thumbnail = engineRef.current?.snapshot(240);
    setAuthor(p.author || '');
    const id = await saveRemote(p, { serverId, thumbnail, shared });
    cloudRef.current = { json: JSON.stringify(p), at: Date.now() };
    setServerId(id);
    history.replaceState(null, '', `#/p/${id}`);
    return id;
  };

  // para el QR "solo para jugar": se guarda como está ahora, sin cambiar si está publicado en la comunidad
  const onSaveQr = async () => {
    const p = latestProject();
    stop();
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const thumbnail = engineRef.current?.snapshot(240);
    setAuthor(p.author || '');
    const id = await autosaveRemote(p, { serverId, thumbnail });
    cloudRef.current = { json: JSON.stringify(p), at: Date.now() };
    setServerId(id);
    history.replaceState(null, '', `#/p/${id}`);
    return id;
  };

  const selected = scene.sprites.find((s) => s.id === selectedId) || scene.sprites[0];

  // ---------- niveles: cada uno con sus objetos, su fondo y su tamaño ----------
  const switchLevel = (i) => {
    editorRef.current?.flush();
    levelRef.current = i;
    setLevel(i);
    setSelectedId(levelView(projectRef.current, i).sprites[0]?.id);
  };
  const addLevel = () => {
    const p = latestProject(), cur = levelRef.current;
    if (levelCount(p) >= MAX_LEVELS) { notify(`Se pueden armar hasta ${MAX_LEVELS} niveles`); return; }
    const list = toLevels(p);
    list.splice(cur + 1, 0, copyLevel(list[cur]));
    commit(() => fromLevels(p, list));
    switchLevel(cur + 1);
    notify(mode === 'facil'
      ? `🏁 Nivel ${cur + 2} listo: es una copia del nivel ${cur + 1}. Cambiá las cosas de lugar y, en el nivel anterior, poné una 🚪 Puerta (🧰 Piezas) o una tarjeta "➡️ se pasa al siguiente nivel".`
      : `🏁 Nivel ${cur + 2} listo: es una copia del nivel ${cur + 1}. Para llegar acá, usá el bloque "pasar al siguiente nivel" (en Juego).`);
  };
  const deleteLevel = () => {
    const p = latestProject(), cur = levelRef.current;
    if (levelCount(p) <= 1) return;
    if (!window.confirm(`¿Borrar el nivel ${cur + 1} con todos sus objetos y bloques?`)) return;
    const list = toLevels(p);
    list.splice(cur, 1);
    commit(() => fromLevels(p, list));
    switchLevel(Math.max(0, cur - 1));
  };

  // ---------- modo Fácil (súper bloques) / Pro (todos los bloques) ----------
  const mode = projectMode(project);
  const swapped = swapPref ?? mode === 'facil';
  const setSwapped = (f) => setSwapPref(typeof f === 'function' ? f(swapped) : f);
  const setMode = (m) => {
    if (m === mode) return;
    commit((p) => ({ ...p, mode: m }));
    setModePref(m);
    setView('code');
    if (m === 'facil') { setKit({ genre: project.genre, tab: 'start' }); return; }
    notify(m === 'facil'
      ? '⭐ Modo Fácil: cada súper bloque ya es un comportamiento entero. ¡Arrastrá tarjetas y tocá ▶!'
      : '🧩 Modo Pro: todos los bloques para armar a tu manera (los súper bloques están al final de la lista)');
  };

  // ---------- modo Fácil: juegos medio armados y piezas prehechas ----------
  const startGenre = (gid) => {
    if (!confirmReplace()) return;
    replaceProject({ ...makeStarter(gid), author: getAuthor() });
    history.replaceState(null, '', '#/');
    setKit(null);
    setModal(null);
    notify('🎮 ¡Juego armado! Tocá ▶ para probarlo y después agregale piezas con 🧰');
  };
  const addPiece = (piece) => {
    const p = levelView(latestProject(), levelRef.current);
    const s = atView(makePieceSprite(piece, p.sprites));
    const vars = variablesIn([s]);
    commitLevel((q) => ({ ...q, sprites: [...q.sprites, s], variables: [...new Set([...(q.variables || []), ...vars])] }));
    setSelectedId(s.id);
    notify(`➕ Agregué ${s.name}. Arrastralo en el escenario a donde quieras.`);
  };

  // ---------- tarjetas que se abren y desafíos ----------
  /** Al soltar una tarjeta se abre en bloques: las primeras veces se explica qué pasó. */
  const onCardOpened = useCallback(() => {
    let n = 0;
    try { n = Number(localStorage.getItem('mundimania:opened')) || 0; localStorage.setItem('mundimania:opened', String(n + 1)); } catch { /* sin espacio */ }
    const tips = [
      '🔍 ¡La tarjeta se abrió! Estos son sus bloques de verdad. Tocá un número para cambiarlo y probá con ▶. Cuando termines, tocá 📦 achicar.',
      '🔍 Mirá el globito 💬 del bloque de arriba: explica qué hace cada tarjeta.',
      '🎯 ¿Te animás a un desafío? Tocá 🎯 arriba de los bloques: son cosas que las tarjetas no hacen solas.',
    ];
    if (n < tips.length) notify(tips[n], 'info', 6000);
  }, [notify]);
  /** Lleva a la paleta y señala un bloque (desde las ayudas de los desafíos o el buscador). En Fácil, si no está, pasa a Pro. */
  const showBlock = (type, place) => {
    setChallenges(false);
    setView('code');
    if (place.pro) setMode('pro');
    setTimeout(() => {
      if (!editorRef.current?.showBlock(type, place.icon)) notify('No encontré ese bloque en la paleta 🤔');
    }, place.pro ? 450 : 150);
  };
  /** Se miró la solución de un desafío: desde ahora ese desafío da 1 ⭐ (la solución no se agrega sola). */
  const peekChallenge = (c) => { markHelped(c.id); setStars(loadStars()); };
  const challengePlayer = useMemo(() => {
    if (!challenges) return null;
    const p = levelView(latestProject(), levelRef.current);
    return findPlayerId(p.sprites.filter((x) => x.id !== selected?.id)) || findPlayerId(p.sprites);
  }, [challenges]); // eslint-disable-line react-hooks/exhaustive-deps
  // ---------- ⭐ desafíos y estrellas ----------
  // cómo se jugó el proyecto abierto (para los desafíos de jugar: ganar, 20 puntos, 3 niveles…)
  const playRef = useRef({});
  useEffect(() => { playRef.current = {}; }, [loadKey]);
  const loadKeyRef = useRef(loadKey);
  loadKeyRef.current = loadKey;
  /** Revisa los desafíos y festeja lo que se ganó. */
  const checkStars = useCallback(() => {
    const { st, events, before } = checkProgress(projectRef.current, playRef.current, loadKeyRef.current);
    // sin novedades no se cambia el estado: mientras se juega esto se revisa seguido y redibujar toda la
    // pantalla (con la lista de objetos) cada vez hacía que el juego se trabara un instante
    if (!events.length) { setStars((prev) => (JSON.stringify(prev) === JSON.stringify(st) ? prev : st)); return; }
    setStars(st);
    const parts = [];
    for (const e of events) {
      if (e.bonus) parts.push(`🏅 ¡Los 3 del día! +${e.bonus} ⭐ · racha 🔥 ${e.streak}`);
      else parts.push(`${e.daily ? '📅' : '🎯'}✅ ${e.c.title} → +${e.stars} ⭐${e.daily && !e.helped ? ' (doble: es del día)' : ''}`);
    }
    const got = unlocksBetween(before, st.stars);
    if (got.length) parts.push(`🎉 ¡Nuevo: ${got.join(' · ')}!`);
    notify(parts.join('  ·  '), 'info', got.length ? 9000 : 7000);
    if (titleOf(before) !== titleOf(st.stars)) engineRef.current?.confetti?.();
  }, [notify]);
  // cuando el proyecto cambia (con una pausa, para no revisar en cada tecla)
  useEffect(() => {
    const t = setTimeout(checkStars, 1500);
    return () => clearTimeout(t);
  }, [project, loadKey, checkStars]);
  // mientras se juega: los mejores puntos, el nivel más alto, los clones, si se ganó…
  useEffect(() => {
    const eng = engineRef.current;
    if (!running || !eng) return;
    const t0 = performance.now();
    const p = playRef.current;
    const look = () => {
      let better = false;
      const up = (k, v) => { if (v > (p[k] || 0)) { p[k] = v; better = true; } };
      up('maxScore', eng.score || 0);
      up('maxLevel', (eng.levelIdx || 0) + 1);
      up('maxClones', eng.sprites.filter((x) => x.isClone && !x.deleted).length);
      const text = eng.banner?.text || '';
      const lost = /FIN DEL JUEGO|💀/.test(text);
      if (!lost) up('longest', Math.floor((performance.now() - t0) / 1000));
      if (!p.won && /GANASTE|¡Ganó/.test(text)) { p.won = true; better = true; }
      if (better) checkStars();
    };
    const iv = setInterval(look, 500);
    return () => { clearInterval(iv); look(); };
  }, [running, checkStars]);
  /** Para el tutorial de una tarjeta: elige el objeto que la tiene o se la agrega al que se está programando. */
  const prepareCoach = (c) => {
    const spec = c.card;
    const p = levelView(latestProject(), levelRef.current);
    const isMine = (type, fields) => spec.types.includes(type) && (!spec.where || spec.where(fields || {}));
    const hasIt = (sp) => (sp.blocks?.blocks?.blocks || []).some((b) => {
      const d = cardData(b);
      return isMine(b.type, b.fields) || (d?.card && isMine(d.card.type, d.card.fields));
    });
    setView('code');
    const found = p.sprites.find(hasIt);
    if (found) { setSelectedId(found.id); return true; }
    const add = spec.add || { type: spec.types[0] };
    const player = findPlayerId(p.sprites.filter((x) => x.id !== selected?.id)) || findPlayerId(p.sprites);
    const fields = Object.fromEntries(Object.entries(add.fields || {}).map(([k, v]) => [k, v === '@player' ? player : v]));
    setTimeout(() => editorRef.current?.pasteAll({ blocks: [{ type: add.type, fields, x: 0, y: 0 }] }), 200);
    notify(`🧩 Le agregué la tarjeta a ${selected?.name} para practicar.`, 'info', 4000);
    return false;
  };
  const useAvatar = () => {
    const who = (project.author || getAuthor() || '').trim();
    addSprite(stars.avatar, who ? who.slice(0, 20) : 'Mi avatar');
    setProfile(false);
    notify(`${stars.avatar} ¡Tu avatar ya está en el juego! Programalo como quieras.`);
  };

  // ---------- ayuda: bienvenida, tutorial, recorrido y manual ----------
  useEffect(() => {
    helpBus.open = (type) => setManual({ focus: type });
    return () => { helpBus.open = null; };
  }, []);
  const pickHelp = (what) => {
    const first = help === 'welcome';
    markHelpSeen();
    setHelp(null);
    setHelpPulse(false);
    if (what === 'tutorial') setTutorial(first && !route ? 'first' : true);
    if (what === 'tour') setTour(true);
    if (what === 'manual') setManual({});
    if (what === 'challenges') setChallenges(true);
    if (what === 'stars') setProfile(true);
  };
  const closeWelcome = () => {
    markHelpSeen();
    setHelp(null);
    setHelpPulse(true);
    if (!dailySeenToday() && dailyPending(stars) > 0) { setDaily(true); return; }
    notify('Cuando quieras, tocá ❓ arriba: ahí están el tutorial, el recorrido y el manual');
  };
  /** Empieza el proyecto del tutorial. Devuelve el id del gato (o null si el usuario no quiso). */
  const startTutorial = () => {
    if (tutorial !== 'first' && !confirmReplace()) return null;
    const p = newProject();
    const cat = p.sprites[0];
    Object.assign(cat, { x: -150, y: -100, blocks: null });
    replaceProject({ ...p, title: 'Mi primer juego', background: 'pasto', author: getAuthor() });
    history.replaceState(null, '', '#/');
    return cat.id;
  };
  const addBlockFromManual = (type) => {
    setManual(null);
    setView('code');
    // en celular el editor tiene que estar visible antes de agregar el bloque
    setTimeout(() => {
      if (editorRef.current?.addBlock(type)) notify(`➕ Agregué el bloque a ${selected?.name}. Encastralo donde lo necesites.`);
    }, 120);
  };

  // ---------- copiar y pegar todos los programas de un objeto ----------
  const copyPrograms = () => {
    const c = editorRef.current?.copyAll();
    if (!c?.blocks.length) { notify(`${selected?.name} todavía no tiene programas para copiar`); return; }
    const data = { ...c, from: selected.name, emoji: selected.costumes[selected.costume] || '' };
    setClip(data);
    try { localStorage.setItem(LS_CLIP, JSON.stringify(data)); } catch { /* sin espacio */ }
    notify(`📋 Copiaste ${c.blocks.length === 1 ? 'el programa' : `los ${c.blocks.length} programas`} de ${data.emoji} ${data.from}. Elegí otro objeto y tocá 📥 para pegar.`);
  };
  const pastePrograms = () => {
    if (!clip) { notify('Primero copiá los programas de un objeto con 📋'); return; }
    try {
      const n = editorRef.current?.pasteAll(clip) || 0;
      notify(`📥 ${selected?.name} ahora tiene ${n === 1 ? 'el programa' : `los ${n} programas`} de ${clip.emoji} ${clip.from}`);
    } catch (e) {
      console.error(e);
      notify('No se pudieron pegar esos programas 😢', 'error');
    }
  };

  // ---------- modo "solo jugar" ----------
  if (guest && (loading || guestFail)) {
    return (
      <div className="gate">
        <div className="gate-card">
          <h1>🧩 Mundi<span>manía</span></h1>
          {guestFail ? <p className="gate-msg" role="alert">{guestFail}</p> : <p className="gate-wait">🎮 Cargando el juego…</p>}
        </div>
      </div>
    );
  }
  if (playMode) {
    return (
      <div className={`app play-mode ${running ? 'is-running' : ''}`}>
        <Stage engineRef={engineRef} project={project} level={level} selectedId={null} running={running} onRun={run} onStop={stop}
          callbacks={stageCallbacks} full setFull={() => {}} editable={false} />
        {!running && <div className="play-footer">
          {loading ? <span>Cargando…</span> : (
            <>
              <span className="play-title">{project.title}{project.author ? ` · por ${project.author}` : ''}</span>
              {levelCount(project) > 1 && (
                <span className="play-levels" role="group" aria-label="Empezar en el nivel">
                  <span>Empezar en</span>
                  {Array.from({ length: levelCount(project) }, (_, i) => (
                    <button key={i} className={i === level ? 'is-sel' : ''} aria-pressed={i === level}
                      title={`Empezar a jugar en el nivel ${i + 1}`}
                      onClick={() => { levelRef.current = i; setLevel(i); }}>{i + 1}</button>
                  ))}
                </span>
              )}
              {!guest && <>
                <a className="btn-primary" href={`#/p/${route.id}`} onClick={() => setTimeout(() => location.reload(), 0)}>🧩 Ver los bloques</a>
                <a className="btn-ghost" href="#/" onClick={() => setTimeout(() => location.reload(), 0)}>🏠 Crear el mío</a>
              </>}
            </>
          )}
        </div>}
        {toast && <div className={`toast toast-${toast.kind}`} key={toast.id}>{toast.msg}</div>}
      </div>
    );
  }

  return (
    <div className={`app view-${view} mode-${mode}`}>
      <header className="topbar">
        <div className="brand" title="Mundimanía">
          <span className="brand-logo">🧩</span>
          <span className="brand-name">Mundi<b>manía</b></span>
          <button type="button" className="brand-version" title={APP_VERSION_TITLE} onClick={() => setAdmin(true)}>{APP_VERSION_LABEL}</button>
        </div>
        <div className="mode-switch" role="group" aria-label="Modo del editor">
          <button className={mode === 'facil' ? 'is-sel' : ''} aria-pressed={mode === 'facil'} onClick={() => setMode('facil')}
            title="Modo Fácil: tarjetas que se abren en bloques de verdad">⭐<span> Fácil</span></button>
          <button className={mode === 'pro' ? 'is-sel' : ''} aria-pressed={mode === 'pro'} onClick={() => setMode('pro')}
            title="Modo Pro: todos los bloques">🧩<span> Pro</span></button>
        </div>
        <input className="title-input" value={project.title} maxLength={60} aria-label="Nombre del proyecto"
          onChange={(e) => commit((p) => ({ ...p, title: e.target.value }))} />
        <div className="top-actions">
          <button className="btn-run sm-only" onClick={run} aria-label="Empezar">▶</button>
          <button className="btn-stop sm-only" onClick={stop} aria-label="Detener">■</button>
          <button className="btn-top btn-stars" onClick={() => setProfile(true)} aria-label={`Mis estrellas: ${stars.stars}`}
            title={`${titleOf(stars.stars).icon} ${titleOf(stars.stars).name} · tocá para ver tu avatar y tus premios`}>
            <Avatar st={stars} size={30} /><b>{stars.stars}</b>⭐
          </button>
          <button className="btn-top btn-daily" onClick={() => setChallenges(true)}
            aria-label={dailyPending(stars) ? `Desafíos: faltan ${dailyPending(stars)} de hoy` : 'Desafíos'}
            title="Desafíos del día: estrellas dobles">🎯<span> Desafíos</span>
            {dailyPending(stars) > 0 && <i className="top-badge">{dailyPending(stars)}</i>}
          </button>
          <button className={`btn-top btn-help ${helpPulse ? 'is-pulse' : ''}`} aria-label="Ayuda" title="Tutorial, recorrido y manual" onClick={() => { setHelpPulse(false); setHelp('menu'); }}>❓</button>
          <button className="btn-top" aria-label="Proyectos" onClick={() => setModal('gallery')}>📂<span> Proyectos</span></button>
          <button className="btn-top" aria-label="QR para jugar" title="QR para que otros jueguen tu juego (sin el código de invitación y sin poder cambiarlo)"
            onClick={() => setModal('qr')}>📱<span> QR</span></button>
          <button className="btn-top accent" aria-label="Guardar" onClick={() => setModal('share')}>💾<span> Guardar</span></button>
        </div>
      </header>

      <main className={`workspace ${swapped ? 'is-swapped' : ''}`}
        style={{ '--stage-scale': stageScale, ...(sideW ? { '--side-w': `${sideW}px` } : {}),
          ...(swapped && swapStageH ? { '--swap-stage-w': `${Math.round((swapStageH * 4) / 3)}px` } : {}) }}>
        <section className="pane pane-code">
          <div className="pane-head">
            <span className="who-label">Programando a</span>
            <button className="who-btn" onClick={() => setWhoOpen((o) => !o)} aria-label="Elegir objeto para programar">
              <CostumeIcon className="who-emoji" c={selected?.costumes[selected.costume] || ''} size={28} />
              <span className="who-name">{selected?.name}</span>
              <span className="who-caret">▼</span>
            </button>
            <BlockSearch mode={mode} onShow={showBlock} />
            <button className="block-search-btn" onClick={() => setSearching(true)} aria-label="Buscar bloques" title="Buscar bloques">🔎</button>
            <span style={{ flex: 1 }} />
            <div className="pane-tools swap-tools">
              <button onClick={() => setSwapped((v) => !v)} aria-pressed={swapped} aria-label="Intercambiar bloques y objetos"
                title={swapped ? 'Volver los bloques a la izquierda' : 'Poner los bloques debajo del escenario y los objetos a la izquierda'}>⇄</button>
            </div>
            <div className="pane-tools">
              <button onClick={() => editorRef.current?.undo()} title="Deshacer" aria-label="Deshacer">↶</button>
              <button onClick={() => editorRef.current?.redo()} title="Rehacer" aria-label="Rehacer">↷</button>
              <button onClick={() => editorRef.current?.cleanUp()} title="Ordenar bloques" aria-label="Ordenar bloques">🧹</button>
              <button className={`btn-lock ${locked ? 'is-on' : ''}`} aria-pressed={locked}
                aria-label={locked ? 'Destrabar los bloques' : 'Trabar los bloques'}
                title={locked ? 'Bloques trabados: no se mueven. Tocá para destrabarlos' : 'Trabar los bloques para mirar el código sin moverlos'}
                onClick={() => {
                  const on = !locked;
                  setLocked(on);
                  notify(on ? '🔒 Bloques trabados: podés recorrer el código sin moverlos. Para cambiarlos, tocá 🔒 otra vez.' : '🔓 Bloques destrabados: ya los podés mover.', 'info', 3500);
                }}>{locked ? '🔒' : '🔓'}</button>
              <button className="btn-daily-pane" onClick={() => setChallenges(true)} title="Desafíos de programación"
                aria-label={dailyPending(stars) ? `Desafíos: faltan ${dailyPending(stars)} de hoy` : 'Desafíos'}>🎯
                {dailyPending(stars) > 0 && <i className="top-badge">{dailyPending(stars)}</i>}
              </button>
            </div>
            <div className="pane-tools copy-tools">
              <button onClick={copyPrograms} title={`Copiar todos los programas de ${selected?.name}`} aria-label="Copiar programas">📋</button>
              <button onClick={pastePrograms} disabled={!clip}
                title={clip ? `Pegar los programas de ${clip.from}` : 'Pegar programas (primero copiá con 📋)'} aria-label="Pegar programas">📥</button>
            </div>
          </div>
          {whoOpen && (
            <div className="who-pop" role="menu">
              {scene.sprites.map((s) => (
                <button key={s.id} className={`sprite-card ${s.id === selected?.id ? 'is-sel' : ''}`}
                  onClick={() => { setSelectedId(s.id); setWhoOpen(false); }}>
                  <CostumeIcon className="sprite-emoji" c={s.costumes[s.costume] || s.costumes[0]} size={40} />
                  <span className="sprite-name">{s.name}</span>
                </button>
              ))}
            </div>
          )}
          <BlocklyEditor sprite={selected} loadKey={loadKey} variables={project.variables} onChange={onBlocksChange}
            onVariables={onVariables} apiRef={editorRef} mode={mode} locked={locked}
            onCardOpened={(type, manual) => { if (!coach) onCardOpened(type, manual); }} onCardClosed={(type, edited) => { if (!coach) notify(edited ? '📦 Se achicó con tus cambios adentro (tiene ✏️). Tocá 🔍 abrir para verlos otra vez.' : '📦 Se achicó. Tocá 🔍 abrir para ver sus bloques otra vez.', 'info', 4500); }} onChallenges={() => setChallenges(true)}
            onKit={(genre, what) => setKit({ genre, tab: what === 'start' ? 'start' : 'pieces' })} />
        </section>

        <div className="code-split" role="separator" aria-orientation="vertical" onPointerDown={dragSide}
          onDoubleClick={() => setSideW(null)}
          title="Arrastrá para darle más lugar a los bloques o al escenario (doble toque: como estaba)">
          <span />
        </div>
        <section className="pane pane-side" ref={sideRef}>
          <div className="pane-stage">
            <Stage engineRef={engineRef} project={project} level={level} selectedId={selected?.id} running={running} onRun={run} onStop={stop}
              onUndo={undoScene} onRedo={redoScene} canUndo={hist.current.past.length > 0} canRedo={hist.current.future.length > 0}
              callbacks={stageCallbacks} full={full} setFull={setFull}
              onCopySprite={duplicateSprite} onDeleteSprite={deleteSprite} canDeleteSprite={scene.sprites.length > 1} />
          </div>
          <div className="side-split" role="separator" aria-orientation="horizontal" onPointerDown={dragSplit}
            onDoubleClick={() => (swapped ? setSwapStageH((v) => (v ? null : swapStageMax())) : setStageScale((v) => (v < 0.99 ? 1 : 0.55)))}
            title={swapped ? 'Arrastrá hacia abajo para agrandar el escenario (hasta abajo de todo) o hacia arriba para ver más bloques. Doble toque: cambia de golpe'
              : 'Arrastrá para achicar o agrandar el escenario (doble toque: cambia de golpe)'}>
            <span />
          </div>
          <div className="pane-sprites">
            <SpritePanel
              project={scene}
              level={level}
              levels={levelCount(project)}
              onLevel={switchLevel}
              onAddLevel={addLevel}
              onDeleteLevel={deleteLevel}
              selectedId={selected?.id}
              onSelect={(id) => { setSelectedId(id); }}
              onAdd={(emoji) => addSprite(emoji)}
              onUpdate={updateSprite}
              onDelete={deleteSprite}
              onDuplicate={duplicateSprite}
              onBackground={(background) => commitLevel((p) => ({ ...p, background }))}
              onStageSize={(stage) => commitLevel((p) => ({ ...p, stage }))}
              onKit={mode === 'facil' ? () => setKit({ genre: project.genre, tab: 'pieces' }) : null}
            />
          </div>
        </section>
      </main>

      <nav className="tabbar">
        <button className={view === 'code' ? 'is-sel' : ''} onClick={() => setView('code')}>🧩<span>Bloques</span></button>
        <button className={view === 'stage' ? 'is-sel' : ''} onClick={() => setView('stage')}>🎮<span>Escenario</span></button>
        <button className={view === 'sprites' ? 'is-sel' : ''} onClick={() => setView('sprites')}>🐱<span>Objetos</span></button>
      </nav>

      {modal === 'gallery' && (
        <Gallery mode={mode} onKit={() => { setModal(null); setKit({ genre: project.genre, tab: 'start' }); }}
          onClose={() => setModal(null)}
          onNew={() => { if (confirmReplace()) { replaceProject({ ...newProject(mode), author: getAuthor() }); history.replaceState(null, '', '#/'); setModal(null); } }}
          onOpenExample={(ex) => { if (confirmReplace()) { replaceProject({ ...ex, author: getAuthor() }); history.replaceState(null, '', '#/'); setModal(null); notify('Ejemplo cargado: tocá ▶ para probarlo'); } }}
          onOpenRemote={async (id) => {
            if (!confirmReplace()) return;
            try {
              const r = await loadRemote(id);
              const mine = isOwned(id);
              replaceProject({ ...r.data, title: mine ? r.title : `${r.title} (remix)`, author: mine ? r.author : getAuthor() }, mine ? id : null);
              history.replaceState(null, '', mine ? `#/p/${id}` : '#/');
              setModal(null);
            } catch { notify('No se pudo abrir ese proyecto', 'error'); }
          }}
        />
      )}
      {modal === 'qr' && <QrDialog project={project} onSave={onSaveQr} onClose={() => setModal(null)} />}
      {modal === 'share' && (
        <ShareDialog project={project} serverId={serverId} onClose={() => setModal(null)} onSave={onSave}
          onChangeMeta={(m) => commit((p) => ({ ...p, ...m }))} />
      )}
      {tour && <Tour setView={setView} onClose={() => { setTour(false); setView('code'); }} />}
      {help && <HelpMenu welcome={help === 'welcome'} onPick={pickHelp} onClose={help === 'welcome' ? closeWelcome : () => setHelp(null)} />}
      {coach && <CardCoach key={coach.id} c={coach} editorRef={editorRef} getProject={latestProject}
        prepare={() => prepareCoach(coach)} onClose={() => setCoach(null)} />}
      {daily && <DailyPopup st={stars} onGo={() => { setDaily(false); setChallenges(true); }} onClose={() => setDaily(false)} />}
      {challenges && <Challenges project={project} play={{ ...playRef.current }} player={challengePlayer} mode={mode} who={selected?.name} st={stars} onPeek={peekChallenge} onShowBlock={showBlock}
        onCoach={(c) => { setChallenges(false); setCoach(c); }}
        onProfile={() => { setChallenges(false); setProfile(true); }} onClose={() => setChallenges(false)} />}
      {admin && <AdminDialog onClose={() => setAdmin(false)} />}
      {searching && <BlockSearchModal mode={mode} onShow={showBlock} onClose={() => setSearching(false)} />}
      {profile && <Profile st={stars} author={project.author || getAuthor()} onLook={(patch) => setStars(setLook(patch))}
        onUseAvatar={useAvatar} onChallenges={() => { setProfile(false); setChallenges(true); }} onClose={() => setProfile(false)} />}
      {kit && <KitPicker genre={kit.genre} tab={kit.tab} onStart={startGenre} onAdd={addPiece} onClose={() => setKit(null)} />}
      {manual && <Manual mode={mode} focus={manual.focus} onClose={() => setManual(null)} onUse={addBlockFromManual} />}
      {tutorial && <Tutorial project={scene} engineRef={engineRef} editorRef={editorRef} setView={setView}
        onStart={startTutorial} onManual={() => setManual({})} onClose={() => { setTutorial(false); setView('code'); }} />}
      {toast && <div className={`toast toast-${toast.kind}`} key={toast.id}>{toast.msg}</div>}
    </div>
  );
}
