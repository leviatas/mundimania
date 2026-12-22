import { useEffect, useRef } from 'react';
import { Blockly, registerBlocks, buildToolbox, theme, cardBus } from '../blocks/setup.js';
import { BLOCKS as PRO_BLOCKS, EASY_BLOCKS } from '../blocks/defs.js';
import { GENRES } from '../kits/genres.js';
import { expandCard, isCard } from '../blocks/expand.js';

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

/**
 * Abre una tarjeta del modo Fácil que está en el área de trabajo: la reemplaza por los bloques
 * de verdad que hacen lo mismo, en el mismo lugar, y corre lo que haga falta para que no se encimen.
 * Devuelve cuántos programas quedaron.
 */
function openCard(ws, block) {
  if (!block || block.isDeadOrDying?.() || !isCard(block.type) || block.getParent()) return 0;
  const { type } = block;
  const fields = Blockly.serialization.blocks.save(block, { addCoordinates: false, saveIds: false })?.fields || {};
  const { scripts } = expandCard({ type, fields });
  if (!scripts.length) return 0;
  const xy = block.getRelativeToSurfaceXY();
  const created = [];
  const group = Blockly.Events.getGroup();
  if (!group) Blockly.Events.setGroup(true);
  try {
    block.dispose(false);
    let y = xy.y;
    for (const sc of scripts) {
      const b = Blockly.serialization.blocks.append({ ...sc, x: xy.x, y }, ws, { recordUndo: true });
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
export default function BlocklyEditor({ sprite, loadKey, variables, onChange, onVariables, apiRef, mode = 'pro', onKit, onCardOpened, onChallenges }) {
  const divRef = useRef(null);
  const wsRef = useRef(null);
  const loadedIdRef = useRef(null);
  const timerRef = useRef(null);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const cbRef = useRef({ onChange, onVariables, onKit, onCardOpened, onChallenges });
  cbRef.current = { onChange, onVariables, onKit, onCardOpened, onChallenges };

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
    if (import.meta.env.DEV) { window.__ws = ws; window.__blocklySer = Blockly.serialization; } // para pruebas automáticas
    ws.addChangeListener(Blockly.Events.disableOrphans);
    // Las tarjetas del modo Fácil se abren apenas se sueltan en el área: se ven sus bloques de verdad.
    const openLater = (id) => setTimeout(() => {
      if (ws.isDragging()) return; // se abre al soltarla
      const b = ws.getBlockById(id);
      if (b && isCard(b.type) && openCard(ws, b)) cbRef.current.onCardOpened?.(b.type);
    }, 0);
    ws.addChangeListener((e) => {
      if (e.type === Blockly.Events.BLOCK_DRAG && !e.isStart && e.blockId) openLater(e.blockId);
      // (al deshacer, la tarjeta vuelve como estaba y su evento no se graba: esa no se abre de nuevo)
      else if (e.type === Blockly.Events.BLOCK_CREATE && e.recordUndo && e.blockId && isCard(e.json?.type)) openLater(e.blockId);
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
      cardBus.open = null;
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
