import { useEffect, useRef } from 'react';
import { Blockly, registerBlocks, theme } from '../blocks/setup.js';

/**
 * La solución de un desafío dibujada con bloques de verdad, pero solo para mirar:
 * no se puede arrastrar ni copiar al proyecto. Hay que armarla a mano (si no, el desafío se regalaría).
 */
export default function SolutionView({ solution }) {
  const ref = useRef(null);
  useEffect(() => {
    registerBlocks();
    const ws = Blockly.inject(ref.current, {
      readOnly: true, renderer: 'zelos', theme, media: '/blockly-media/', sounds: false,
      zoom: { controls: false, wheel: false, pinch: true, startScale: 0.7 },
      move: { scrollbars: true, drag: true, wheel: true },
    });
    try {
      for (const v of solution.variables || []) ws.getVariableMap().createVariable(v.name, v.type || '');
      let y = 10;
      for (const b of solution.blocks || []) {
        const blk = Blockly.serialization.blocks.append({ ...b, x: 10, y }, ws);
        y += blk.getHeightWidth().height + 30;
      }
      // que entre a lo ancho sin achicar de más
      const box = ws.getBlocksBoundingBox(), w = ref.current.clientWidth - 20;
      const scale = Math.min(0.75, Math.max(0.45, w / Math.max(1, box.right - box.left) * 0.7));
      ws.setScale(scale);
      ref.current.style.height = `${Math.min(340, Math.max(120, (box.bottom - box.top) * scale + 30))}px`;
      Blockly.svgResize(ws);
      ws.scroll(0, 0);
      ws.scrollCenter?.();
      const m = ws.getMetricsManager().getContentMetrics();
      ws.scroll(-m.left + 10, -m.top + 10);
    } catch (e) { console.warn('No pude dibujar la solución', e); }
    return () => ws.dispose();
  }, [solution]);
  // el menú de clic derecho (duplicar, copiar) no está en un área de solo lectura
  return <div className="ch-sol-view" ref={ref} onContextMenu={(e) => e.preventDefault()} />;
}
