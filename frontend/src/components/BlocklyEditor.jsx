import { useEffect, useRef } from 'react';
import { Blockly, registerBlocks, buildToolbox, theme } from '../blocks/setup.js';

registerBlocks();

/**
 * Editor de bloques. Carga los bloques del objeto seleccionado y avisa cada cambio.
 * apiRef expone: flush() (guarda ya), undo(), redo(), cleanUp().
 */
export default function BlocklyEditor({ sprite, loadKey, variables, onChange, onVariables, apiRef }) {
  const divRef = useRef(null);
  const wsRef = useRef(null);
  const loadedIdRef = useRef(null);
  const timerRef = useRef(null);
  const cbRef = useRef({ onChange, onVariables });
  cbRef.current = { onChange, onVariables };

  const save = () => {
    clearTimeout(timerRef.current);
    timerRef.current = null;
    const ws = wsRef.current;
    if (!ws || !loadedIdRef.current) return;
    cbRef.current.onChange(loadedIdRef.current, Blockly.serialization.workspaces.save(ws));
  };

  useEffect(() => {
    const small = window.innerWidth < 700;
    const ws = Blockly.inject(divRef.current, {
      toolbox: buildToolbox(),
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
    ws.addChangeListener(Blockly.Events.disableOrphans);
    ws.addChangeListener((e) => {
      if (e.isUiEvent) return;
      if (e.type === Blockly.Events.VAR_CREATE) cbRef.current.onVariables({ create: e.varName });
      if (e.type === Blockly.Events.VAR_DELETE) cbRef.current.onVariables({ delete: e.varName });
      if (e.type === Blockly.Events.VAR_RENAME) cbRef.current.onVariables({ rename: [e.oldName, e.newName] });
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(save, 400);
    });
    const ro = new ResizeObserver(() => Blockly.svgResize(ws));
    ro.observe(divRef.current);
    return () => {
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
    ws.scrollCenter();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sprite?.id, loadKey]);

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
    };
  }

  return <div className="blockly-host" ref={divRef} />;
}
