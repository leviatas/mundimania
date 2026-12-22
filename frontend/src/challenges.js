// Desafíos: cosas que las tarjetas del modo Fácil NO hacen solas. Para lograrlas hay que
// meterse en los bloques de adentro y usar "si", variables, "repetir", comparaciones…
// Cada desafío se marca solo con ✅ cuando el proyecto tiene los bloques que lo resuelven.
import { build } from './blocks/expand.js';
import { toLevels } from './project.js';

const { blk, n, cmp, ifElse, ifThen, forever, repeat, wait, sound, addScore, vanish, sayFor, onFlag, onClone, onStart, hat } = build;
const VAR = (name) => ({ name, type: '' });

/**
 * Todos los bloques del proyecto (de todos los objetos y niveles), aplanados.
 * Blockly guarda las variables por id: a cada bloque con variable se le anota el nombre en varName.
 */
export function allBlocks(project) {
  const out = [];
  for (const l of toLevels(project)) {
    for (const s of l.sprites) {
      const names = Object.fromEntries((s.blocks?.variables || []).map((v) => [v.id, v.name]));
      const walk = (b) => {
        if (!b || typeof b !== 'object') return;
        if (Array.isArray(b)) { b.forEach(walk); return; }
        if (typeof b.type === 'string') {
          const v = b.fields?.VAR;
          out.push(v ? { ...b, varName: v.name ?? names[v.id] } : b);
        }
        Object.values(b).forEach(walk);
      };
      walk(s.blocks?.blocks?.blocks);
    }
  }
  return out;
}
/** Los bloques que cuelgan de un hueco (condición o boca de un "si"). */
const inside = (b, name) => {
  const out = [];
  const walk = (x) => {
    if (!x || typeof x !== 'object') return;
    if (Array.isArray(x)) { x.forEach(walk); return; }
    if (typeof x.type === 'string') out.push(x);
    Object.values(x).forEach(walk);
  };
  walk(b.inputs?.[name]?.block);
  return out;
};
const numIn = (b, name) => Number(b.inputs?.[name]?.block ? NaN : b.inputs?.[name]?.shadow?.fields?.NUM);
const has = (list, type) => list.some((x) => x.type === type);

export const CHALLENGES = [
  {
    id: 'doble', icon: '⭐', concept: 'Cambiar un número',
    title: 'Monedas que valen doble',
    text: 'Hacé que una moneda (o fruta, o gema) sume 2 puntos en vez de 1.',
    hint: 'Elegí la moneda, buscá el bloque "sumar 1 puntos ⭐" y tocá el 1 para escribir un 2. ¡Así de fácil se cambia lo que hace una tarjeta!',
    check: (bl) => bl.some((b) => b.type === 'gm_score_change' && numIn(b, 'V') >= 2),
  },
  {
    id: 'premio', icon: '❓', concept: 'si … si no',
    title: 'Premio para los que se cuidan',
    text: 'Que la moneda dé 3 puntos si tenés 3 vidas o más, y 1 punto si no.',
    hint: 'Usá "si … entonces … si no" (en 🔁 Programar). En el hueco puntiagudo poné una comparación "vidas ≥ 3": el bloque verde de comparar con el bloque "vidas" adentro.',
    check: (bl) => bl.some((b) => b.type === 'ct_if_else' && has(inside(b, 'COND'), 'gm_lives')),
    solution: ({ player }) => ({ blocks: [hat('ev_hit', { TARGET: player }, null, [
      ifElse(cmp(blk('gm_lives'), 'ge', 3), [addScore(3)], [addScore(1)]),
      sound('moneda'), vanish(),
    ])] }),
    solutionNote: 'Ponelo en la moneda (borrá su otro programa de choque para que no sume dos veces).',
  },
  {
    id: 'contador', icon: '📦', concept: 'Variables',
    title: 'Contador de saltos',
    text: 'Creá una variable "saltos" y sumale 1 cada vez que el jugador salta.',
    hint: 'En 📦 Variables tocá "➕ Crear una variable" y llamala saltos. Después, en el programa del jugador, justo debajo de "saltar con fuerza…", agregá "sumar a saltos 1". Mientras jugás, la variable se ve arriba a la izquierda.',
    check: (bl) => bl.some((b) => b.type === 'math_change' && b.varName && b.varName !== '⏱️ tiempo'),
    solution: () => ({
      blocks: [hat('ev_key', { KEY: 'up' }, null, [blk('math_change', { VAR: VAR('saltos') }, { DELTA: n(1) })])],
      variables: [{ name: 'saltos', type: '' }],
    }),
    solutionNote: 'Esta versión cuenta cada vez que apretás ⬆️. ¿Se te ocurre cómo contar solo los saltos de verdad?',
  },
  {
    id: 'turbo', icon: '🏃', concept: 'Teclas y "si"',
    title: 'Turbo',
    text: 'Mientras apretás la tecla T, el jugador corre más rápido.',
    hint: 'En el "por siempre" del jugador hay un "si ¿tecla → presionada?". Armá otro "si" que pregunte "¿tecla t presionada?" y poné adentro el mismo bloque de caminar, con un número más grande.',
    check: (bl) => bl.some((b) => b.type === 'se_key' && b.fields?.KEY === 't'),
  },
  {
    id: 'lluvia', icon: '🔁', concept: 'repetir',
    title: 'Lluvia de estrellas',
    text: 'Al empezar, que aparezcan 10 copias de un objeto en lugares al azar.',
    hint: 'Usá "repetir 10 veces" con "crear clon de mí mismo" adentro. Para que cada copia vaya a otro lado: "al comenzar como clon" → "aparecer en un lugar al azar".',
    check: (bl) => bl.some((b) => b.type === 'ct_repeat' && has(inside(b, 'DO'), 'ct_clone')),
    solution: () => ({ blocks: [
      onFlag(null, repeat(10, blk('ct_clone', { TARGET: '_self_' }), wait(0.2))),
      onClone(null, blk('mo_place', { WHERE: 'random' })),
    ] }),
  },
  {
    id: 'enojado', icon: '😈', concept: 'si con números',
    title: 'El enemigo se enoja',
    text: 'Que un enemigo vaya más rápido cuando tenés 5 puntos o más.',
    hint: 'En el "por siempre" del enemigo usá "si … si no": si "puntos ≥ 5", que camine más pasos; si no, los de siempre.',
    check: (bl) => bl.some((b) => (b.type === 'ct_if' || b.type === 'ct_if_else') && has(inside(b, 'COND'), 'gm_score')
      && inside(b, 'DO').some((x) => /^mo_(walk|approach|move|change_[xy]|wander)/.test(x.type))),
  },
  {
    id: 'tiempo', icon: '⏱️', concept: 'Variables',
    title: 'Más tiempo',
    text: 'En un juego con cuenta regresiva, que cada moneda te dé 3 segundos más.',
    hint: 'La cuenta regresiva guarda los segundos en la variable "⏱️ tiempo". En la moneda, cuando la agarrás, agregá "sumar a ⏱️ tiempo 3".',
    check: (bl) => bl.some((b) => b.type === 'math_change' && b.varName === '⏱️ tiempo' && numIn(b, 'DELTA') > 0),
    solution: ({ player }) => ({
      blocks: [hat('ev_hit', { TARGET: player }, null, [blk('math_change', { VAR: VAR('⏱️ tiempo') }, { DELTA: n(3) })])],
      variables: [{ name: '⏱️ tiempo', type: '' }],
    }),
    solutionNote: 'Ponelo en la moneda. Necesitás también la tarjeta ⏱️ de cuenta regresiva.',
  },
  {
    id: 'ay', icon: '💬', concept: 'si con energía',
    title: '¡Ay, me duele!',
    text: 'Que un objeto que aguanta golpes diga "¡Ay!" cuando le queda poca energía (menos de 3).',
    hint: 'En un "por siempre", usá "si energía < 3 entonces decir ¡Ay!". El bloque "energía 💪" está en 🎮 Juego (o en 🔁 Programar → Números).',
    check: (bl) => bl.some((b) => (b.type === 'ct_if' || b.type === 'ct_if_else') && has(inside(b, 'COND'), 'gm_hp')
      && !inside(b, 'DO').some((x) => x.type === 'gm_ko')),
    solution: () => ({ blocks: [onStart(null, forever(
      ifThen(blk('op_and', null, { A: { block: cmp(blk('gm_hp'), 'lt', 3) }, B: { block: cmp(blk('gm_hp'), 'gt', 0) } }), sayFor('¡Ay! 😣', 1)),
    ))] }),
    solutionNote: 'Funciona en objetos con "aguantar … golpes" o luchadores.',
  },
];

const LS = 'mundimania:challenges';
export const doneChallenges = () => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch { return {}; } };
/** Marca los desafíos que el proyecto ya cumple. Devuelve los que se lograron recién. */
export function updateChallenges(project) {
  const done = doneChallenges(), bl = allBlocks(project), fresh = [];
  for (const c of CHALLENGES) if (!done[c.id] && c.check(bl)) { done[c.id] = true; fresh.push(c); }
  if (fresh.length) try { localStorage.setItem(LS, JSON.stringify(done)); } catch { /* sin espacio */ }
  return fresh;
}
