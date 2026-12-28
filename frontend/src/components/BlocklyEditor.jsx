import { useEffect, useRef } from 'react';
import { Blockly, registerBlocks, buildToolbox, theme, cardBus, cardButton, OPEN_BTN, OPEN_EDITED_BTN, CLOSE_BTN } from '../blocks/setup.js';
import { BLOCKS as PRO_BLOCKS, EASY_BLOCKS } from '../blocks/defs.js';
import { GENRES } from '../kits/genres.js';
import { expandCard, isCard, cardData, cardUntouched, savedScripts, SAVED_TAG } from '../blocks/expand.js';

const BLOCKS = [...PRO_BLOCKS, ...EASY_BLOCKS];

registerBlocks();

/** Encuadra los programas arriba a la izquierda (al lado de la paleta), así se ven aunque la pantalla sea angosta. */
function showProgramsTopLeft(ws) {
  if (!ws.getTopBlocks(false).length) { ws.scrollCenter(); return; }
  const box = ws.getBlocksBoundingBox();
  const k = ws.scale;
  ws.scroll(20 - box.left * k, 20 - box.top * k);
}

/** Pega programas copiados de otro objeto (o de otro proyecto) debajo de los que ya hay. */
function pasteInto(ws, clip) {
  if (!ws || !clip?.blocks?.length) return 0;
  // las variables se buscan por nombre: si ya existe una igual se usa esa
  let json = JSON.stringify(clip.blocks);
  const vm = ws.getVariableMap();
  for (const v of clip.variables || []) {
    let mine = vm.getVariable(v.name, v.type || '');
    if (!mine) mine = vm.createVariable(v.name, v.type || '', v.id && !vm.getVariableById(v.id) ? v.id : undefined);
    if (v.id && mine.getId() !== v.id) json = json.split(JSON.stringify(v.id)).join(JSON.stringify(mine.getId()));
  }
  const blocks = JSON.parse(json);
  const tops = ws.getTopBlocks(false);
  const box = tops.length ? ws.getBlocksBoundingBox() : null;
  const minX = Math.min(...blocks.map((b) => b.x || 0));
  const minY = Math.min(...blocks.map((b) => b.y || 0));
  const baseX = box ? box.left : 20, baseY = box ? box.bottom + 60 : 20;
  Blockly.Events.setGroup(true);
  try {
    for (const b of blocks) {
      Blockly.serialization.blocks.append({ ...b, x: baseX + (b.x || 0) - minX, y: baseY + (b.y || 0) - minY }, ws);
    }
  } finally {
    Blockly.Events.setGroup(false);
  }
  showProgramsTopLeft(ws);
  return blocks.length;
}

/** ¿Se superponen dos rectángulos de Blockly? */
const hits = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** El programa de arriba de todo de este bloque, si salió de una tarjeta: { top, info } o null. */
function cardOf(block) {
  const top = block?.getRootBlock?.();
  const info = top && cardData({ data: top.data });
  return info?.card && info.gid ? { top, info } : null;
}
/** ¿Se puede achicar como tarjeta? (los programas que salieron de una tarjeta, cambiados o no) */
const closableCard = (block) => !!cardOf(block);

/** Guarda un programa como JSON sin ids, con las variables por nombre (para poder llevarlo a otro lado). */
function saveScript(ws, b) {
  const json = Blockly.serialization.blocks.save(b, { addCoordinates: false, saveIds: false });
  const fix = (o) => {
    if (!o || typeof o !== 'object') return;
    if (Array.isArray(o)) { o.forEach(fix); return; }
    const v = o.fields?.VAR;
    if (v && v.id && !v.name) {
      const vv = ws.getVariableById(v.id);
      if (vv) o.fields.VAR = { name: vv.getName(), type: vv.getType() || '' };
    }
    Object.values(o).forEach(fix);
  };
  fix(json);
  return json;
}

/**
 * Achica los programas que salieron de una tarjeta y vuelve a ser la tarjeta. Si se cambiaron, los
 * programas quedan guardados adentro (la tarjeta muestra ✏️ y el juego usa esos programas).
 */
function closeCard(ws, block) {
  const c = cardOf(block);
  if (!c) return null;
  const { info } = c;
  const group = ws.getTopBlocks(true).filter((b) => cardData({ data: b.data })?.gid === info.gid);
  const nameOf = (b) => b.fields?.VAR?.name ?? ws.getVariableById(b.fields?.VAR?.id)?.name;
  const jsons = group.map((b) => saveScript(ws, b));
  const same = group.length === info.n && jsons.every((j) => cardUntouched(j, nameOf));
  const pos = group.map((b) => b.getRelativeToSurfaceXY());
  const x0 = Math.min(...pos.map((p) => p.x)), y0 = Math.min(...pos.map((p) => p.y));
  const scripts = jsons.map((j, i) => ({ ...j, dx: pos[i].x - x0, dy: pos[i].y - y0 }));
  const eventGroup = Blockly.Events.getGroup();
  if (!eventGroup) Blockly.Events.setGroup(true);
  try {
    group.forEach((b) => b.dispose(false));
    const card = Blockly.serialization.blocks.append({
      type: info.card.type, fields: info.card.fields, x: x0, y: y0,
      ...(same ? {} : { data: SAVED_TAG + JSON.stringify({ scripts }) }),
    }, ws, { recordUndo: true });
    decorate(card);
    card.select?.();
    return { card, edited: !same };
  } finally {
    if (!eventGroup) Blockly.Events.setGroup(false);
  }
}

/**
 * Los botones que dependen de cada bloque: 📦 achicar en el de arriba de los programas que salieron de
 * una tarjeta, y "🔍 abrir ✏️" (con los números trabados) en las tarjetas que guardan cambios.
 */
function decorate(b) {
  if (!b || b.isDeadOrDying?.() || b.isInFlyout) return;
  if (isCard(b.type)) {
    const edited = !!savedScripts({ data: b.data });
    const look = edited ? OPEN_EDITED_BTN : OPEN_BTN;
    if (b.getField('CARD_OPEN_BTN')?.getValue() !== look.src) { // (cambia el ancho: se pone un botón nuevo)
      b.removeInput('CARD_OPEN', true);
      b.appendDummyInput('CARD_OPEN').appendField(cardButton(look, 'abrir la tarjeta', (x) => cardBus.open?.(x)), 'CARD_OPEN_BTN');
    }
    for (const inp of b.inputList) {
      for (const f of inp.fieldRow) if (f.name && f.name !== 'CARD_OPEN_BTN' && f.EDITABLE) f.setEnabled?.(!edited);
    }
    b.setTooltip(edited ? 'Esta tarjeta tiene cambios tuyos adentro ✏️. Tocá 🔍 abrir para verlos o cambiarlos.' : b.tooltip);
    return;
  }
  if (!b.getParent() && cardOf(b) && !b.getInput('CARD_CLOSE')) {
    b.appendDummyInput('CARD_CLOSE').appendField(cardButton(CLOSE_BTN, 'achicar la tarjeta', (x) => cardBus.close?.(x)), 'CARD_CLOSE_BTN');
  }
}

/**
 * Abre una tarjeta del modo Fácil que está en el área de trabajo: la reemplaza por los bloques
 * de verdad que hacen lo mismo (o por los que guardó con cambios), en el mismo lugar, y corre lo
 * que haga falta para que no se encimen. Devuelve cuántos programas quedaron.
 */
function openCard(ws, block) {
  if (!block || block.isDeadOrDying?.() || !isCard(block.type) || block.getParent()) return 0;
  const { type } = block;
  const saved = Blockly.serialization.blocks.save(block, { addCoordinates: false, saveIds: false }) || {};
  const kept = savedScripts(saved);
  const scripts = kept || expandCard({ type, fields: saved.fields || {} }).scripts;
  if (!scripts.length) return 0;
  const xy = block.getRelativeToSurfaceXY();
  const created = [];
  const group = Blockly.Events.getGroup();
  if (!group) Blockly.Events.setGroup(true);
  try {
    block.dispose(false);
    let y = xy.y;
    for (const { dx, dy, ...sc } of scripts) {
      const b = Blockly.serialization.blocks.append({ ...sc, x: xy.x + (kept ? dx || 0 : 0), y: kept ? xy.y + (dy || 0) : y }, ws, { recordUndo: true });
      decorate(b);
      created.push(b);
      y += b.getHeightWidth().height + 30;
    }
    // que no queden encima de otros programas: se corren para abajo
    const others = ws.getTopBlocks(false).filter((b) => !created.includes(b));
    const placed = [];
    for (const b of created) {
      for (let tries = 0; tries < 60; tries++) {
        const r = b.getBoundingRectangle();
        const over = [...others, ...placed].find((o) => hits(r, o.getBoundingRectangle()));
        if (!over) break;
        b.moveBy(0, over.getBoundingRectangle().bottom - r.top + 30);
      }
      placed.push(b);
    }
  } finally {
    if (!group) Blockly.Events.setGroup(false);
  }
  return created.length;
}

const isCompact = () => window.innerWidth < 600 || window.innerHeight < 520;

/**
 * Editor de bloques. Carga los bloques del objeto seleccionado y avisa cada cambio.
 * apiRef expone: flush() (guarda ya), undo(), redo(), cleanUp().
 */
export default function BlocklyEditor({ sprite, loadKey, variables, onChange, onVariables, apiRef, mode = 'pro', onKit, onCardOpened, onCardClosed, onChallenges, locked = false }) {
  const divRef = useRef(null);
  const wsRef = useRef(null);
  const loadedIdRef = useRef(null);
  const timerRef = useRef(null);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const cbRef = useRef({ onChange, onVariables, onKit, onCardOpened, onCardClosed, onChallenges });
  cbRef.current = { onChange, onVariables, onKit, onCardOpened, onCardClosed, onChallenges };

  const save = () => {
    clearTimeout(timerRef.current);
    timerRef.current = null;
    const ws = wsRef.current;
    if (!ws || !loadedIdRef.current) return;
    cbRef.current.onChange(loadedIdRef.current, Blockly.serialization.workspaces.save(ws));
  };

  useEffect(() => {
    const small = window.innerWidth < 700;
    let compact = isCompact();
    divRef.current.classList.toggle('toolbox-compact', compact);
    const ws = Blockly.inject(divRef.current, {
      toolbox: buildToolbox(compact, modeRef.current),
      // en celular, editar números y textos directamente en el bloque (no con un cuadro de diálogo)
      modalInputs: false,
      renderer: 'zelos',
      theme,
      media: '/blockly-media/',
      trashcan: true,
      sounds: true,
      zoom: { controls: true, wheel: true, pinch: true, startScale: small ? 0.6 : 0.75, maxScale: 2, minScale: 0.3, scaleSpeed: 1.15 },
      move: { scrollbars: true, drag: true, wheel: true },
      grid: { spacing: 40, length: 3, colour: '#dfe4f6', snap: false },
    });
    wsRef.current = ws;
    // botones del modo Fácil: "empezar un juego ya armado" y "agregar piezas"
    for (const g of GENRES) {
      for (const what of ['start', 'pieces']) {
        ws.registerButtonCallback(`kit:${g.id}:${what}`, () => cbRef.current.onKit?.(g.id, what));
      }
    }
    ws.registerButtonCallback('challenges', () => cbRef.current.onChallenges?.());
    if (import.meta.env.DEV) { window.__ws = ws; window.__blocklySer = Blockly.serialization; window.__cardBus = cardBus; } // para pruebas automáticas
    ws.addChangeListener(Blockly.Events.disableOrphans);
    // Las tarjetas se abren con su botón 🔍 y se achican con 📦: los botones se ponen al crear cada bloque
    ws.addChangeListener((e) => {
      if (e.type === Blockly.Events.BLOCK_CREATE) for (const id of e.ids || [e.blockId]) decorate(ws.getBlockById(id));
      else if (e.type === Blockly.Events.BLOCK_MOVE && e.blockId) decorate(ws.getBlockById(e.blockId)); // al despegarlo queda arriba de todo
    });
    ws.addChangeListener((e) => {
      if (e.isUiEvent) return;
      if (e.type === Blockly.Events.VAR_CREATE) cbRef.current.onVariables({ create: e.varName });
      if (e.type === Blockly.Events.VAR_DELETE) cbRef.current.onVariables({ delete: e.varName });
      if (e.type === Blockly.Events.VAR_RENAME) cbRef.current.onVariables({ rename: [e.oldName, e.newName] });
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(save, 400);
    });
    cardBus.open = (b) => { if (openCard(ws, b)) cbRef.current.onCardOpened?.(b.type, true); };
    cardBus.canClose = (b) => closableCard(b);
    cardBus.close = (b) => { const r = closeCard(ws, b); if (r) cbRef.current.onCardClosed?.(r.card.type, r.edited); };
    const ro = new ResizeObserver(() => {
      const c = isCompact();
      if (c !== compact) {
        compact = c;
        divRef.current?.classList.toggle('toolbox-compact', c);
        ws.updateToolbox(buildToolbox(c, modeRef.current));
      }
      Blockly.svgResize(ws);
    });
    ro.observe(divRef.current);
    return () => {
      cardBus.open = null; cardBus.canClose = null; cardBus.close = null;
      ro.disconnect();
      if (timerRef.current) save();
      ws.dispose();
      wsRef.current = null;
      loadedIdRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cargar el objeto seleccionado
  useEffect(() => {
    const ws = wsRef.current;
    if (!ws) return;
    if (timerRef.current) save();
    Blockly.Events.disable();
    try {
      ws.clear();
      if (sprite?.blocks) {
        try { Blockly.serialization.workspaces.load(sprite.blocks, ws, { recordUndo: false }); }
        catch (err) { console.error('No se pudieron cargar los bloques', err); }
      }
      const vm = ws.getVariableMap();
      for (const v of variables || []) if (!vm.getVariable(v)) vm.createVariable(v);
    } finally {
      Blockly.Events.enable();
    }
    ws.getTopBlocks(false).forEach(decorate); // botones 🔍 abrir ✏️ y 📦 achicar
    ws.clearUndo();
    loadedIdRef.current = sprite?.id || null;
    // si hay programas encimados (p. ej. proyectos viejos), los ordenamos
    const rects = ws.getTopBlocks(false).map((b) => b.getBoundingRectangle());
    const overlap = rects.some((a, i) => rects.some((b, j) => j > i &&
      a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom));
    if (overlap) {
      Blockly.Events.disable();
      try { ws.cleanUp(); } finally { Blockly.Events.enable(); }
    }
    showProgramsTopLeft(ws);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sprite?.id, loadKey]);

  // Fácil / Avanzado: cambia la caja de bloques (los bloques que ya están no se tocan)
  const firstMode = useRef(true);
  useEffect(() => {
    if (firstMode.current) { firstMode.current = false; return; }
    const ws = wsRef.current;
    if (!ws) return;
    ws.getToolbox()?.clearSelection?.();
    ws.updateToolbox(buildToolbox(isCompact(), mode));
  }, [mode]);

  // Las variables creadas en otro objeto también aparecen acá
  useEffect(() => {
    const ws = wsRef.current;
    if (!ws) return;
    const vm = ws.getVariableMap();
    const missing = (variables || []).filter((v) => !vm.getVariable(v));
    if (!missing.length) return;
    Blockly.Events.disable();
    try { missing.forEach((v) => vm.createVariable(v)); } finally { Blockly.Events.enable(); }
    ws.refreshToolboxSelection();
  }, [variables]);

  // 🔒 candado: con los bloques trabados no se mueven ni se borran (arrastrar mueve el área, no el código)
  useEffect(() => {
    const ws = wsRef.current;
    if (!ws) return;
    ws.mundiLocked = !!locked;
    divRef.current?.classList.toggle('is-locked', !!locked);
  }, [locked, mode]);

  if (apiRef) {
    apiRef.current = {
      flush: save,
      undo: () => wsRef.current?.undo(false),
      redo: () => wsRef.current?.undo(true),
      cleanUp: () => wsRef.current?.cleanUp(),
      resize: () => wsRef.current && Blockly.svgResize(wsRef.current),
      /** Copia de los programas del objeto que se está editando (para pegarlos en otro). */
      copyAll: () => {
        const ws = wsRef.current;
        if (!ws) return null;
        const state = Blockly.serialization.workspaces.save(ws);
        return { blocks: state.blocks?.blocks || [], variables: state.variables || [] };
      },
      /** Agrega programas copiados debajo de los que ya hay. Devuelve cuántos programas pegó. */
      pasteAll: (clip) => pasteInto(wsRef.current, clip),
      /**
       * Abre en la paleta la categoría que empieza con ese ícono y resalta el bloque de ese tipo
       * (para que lo encuentren y lo arrastren). Devuelve false si no está.
       */
      showBlock: (type, icon) => {
        const ws = wsRef.current, tb = ws?.getToolbox();
        if (!tb) return false;
        const item = tb.getToolboxItems().find((i) => i.isSelectable?.() && String(i.getName?.() ?? '').startsWith(icon));
        if (!item) return false;
        tb.setSelectedItem(item);
        const fl = tb.getFlyout?.(), fw = fl?.getWorkspace();
        const b = fw?.getTopBlocks(false).find((x) => x.type === type)
          || fw?.getAllBlocks(false).find((x) => x.type === type);
        if (!b) return true;
        const root = b.getRootBlock();
        // bajar la lista hasta el bloque y hacerlo titilar un rato
        const y = root.getRelativeToSurfaceXY().y * fw.scale;
        const m = fw.getMetricsManager();
        const view = m.getViewMetrics(), content = m.getContentMetrics();
        fw.scroll(0, -Math.max(0, Math.min(y - 20, content.height - view.height)));
        root.addSelect?.();
        root.getSvgRoot()?.classList.add('block-flash');
        setTimeout(() => { root.removeSelect?.(); root.getSvgRoot()?.classList.remove('block-flash'); }, 3000);
        return true;
      },
      /** El área de bloques de Blockly (para el tutorial). */
      workspace: () => wsRef.current,
      /** Agrega un bloque suelto (desde el manual) en la parte visible del área de trabajo. */
      addBlock: (type) => {
        const ws = wsRef.current, d = BLOCKS.find((x) => x.type === type);
        if (!ws || !d) return false;
        const inputs = {};
        for (const a of d.args || []) if (a._shadow) inputs[a.name] = { shadow: a._shadow };
        const m = ws.getMetricsManager().getViewMetrics(true);
        const b = Blockly.serialization.blocks.append({ type, inputs, x: m.left + 40, y: m.top + 40 }, ws, { recordUndo: true });
        b.select?.();
        return true;
      },
    };
  }

  return <div className="blockly-host" ref={divRef} />;
}
