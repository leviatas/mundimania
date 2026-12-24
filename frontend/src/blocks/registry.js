// Estado compartido que necesitan los desplegables dinámicos de los bloques
// (lista de objetos del proyecto). React lo mantiene actualizado.
export const registry = {
  sprites: [], // [{id, name}]
  levels: 1, // cuántos niveles tiene el proyecto (para "la puerta lleva al nivel…")
};

/**
 * A dónde lleva una puerta: al siguiente nivel, a un nivel elegido o a ganar el juego.
 * Valores: 'next', 'win' o el número del nivel ('1', '2', …).
 */
export function doorDestOptions() {
  const n = Math.max(1, registry.levels | 0);
  return [
    ['➡️ al siguiente nivel', 'next'],
    ...Array.from({ length: n }, (_, i) => [`🏁 al nivel ${i + 1}`, String(i + 1)]),
    ['🏆 a ¡ganaste! (termina el juego)', 'win'],
  ];
}

export function spriteOptions(extra = [], { empty = ['(ninguno)', '_none_'], extraLast = false } = {}) {
  return function () {
    const mine = registry.sprites.map((s) => [s.name, s.id]);
    const opts = extraLast ? [...mine, ...extra] : [...extra, ...mine];
    return opts.length ? opts : [empty];
  };
}

export const KEY_OPTIONS = [
  ['espacio', 'space'],
  ['← izquierda', 'left'],
  ['→ derecha', 'right'],
  ['↑ arriba', 'up'],
  ['↓ abajo', 'down'],
  ['cualquiera', 'any'],
  ...'abcdefghijklmnopqrstuvwxyz0123456789'.split('').map((c) => [c, c]),
];

export const BACKGROUNDS = [
  ['☁️ cielo', 'cielo'],
  ['🌿 pasto', 'pasto'],
  ['🚀 espacio', 'espacio'],
  ['🌊 mar', 'mar'],
  ['🌙 noche', 'noche'],
  ['🌅 atardecer', 'atardecer'],
  ['🏜️ desierto', 'desierto'],
  ['🌋 lava', 'lava'],
  ['📐 cuadrícula', 'cuadricula'],
  ['⬜ blanco', 'blanco'],
];

export const SOUNDS = [
  ['💥 pop', 'pop'],
  ['🪙 moneda', 'moneda'],
  ['🦘 salto', 'salto'],
  ['🔫 láser', 'laser'],
  ['💣 explosión', 'explosion'],
  ['🏆 ganar', 'ganar'],
  ['😵 perder', 'perder'],
  ['🔔 campana', 'campana'],
  ['🥁 tambor', 'tambor'],
];

export const NOTES = [
  ['do', '60'], ['re', '62'], ['mi', '64'], ['fa', '65'], ['sol', '67'], ['la', '69'], ['si', '71'],
  ['do agudo', '72'], ['re agudo', '74'], ['mi agudo', '76'],
];

export const COLORS = [
  ['🔴 rojo', '#ff4d4d'], ['🟠 naranja', '#ff9f1a'], ['🟡 amarillo', '#ffd93d'], ['🟢 verde', '#2ecc71'],
  ['🔵 azul', '#3d8bff'], ['🟣 violeta', '#9b59ff'], ['🩷 rosa', '#ff6fb5'], ['⚫ negro', '#222222'],
  ['⚪ blanco', '#ffffff'], ['🌈 arcoíris', 'rainbow'],
];
