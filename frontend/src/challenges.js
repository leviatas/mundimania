// Desafíos: cosas que las tarjetas del modo Fácil NO hacen solas. Para lograrlas hay que
// meterse en los bloques de adentro y usar "si", variables, "repetir", comparaciones…
// Cada desafío tiene un nivel (⭐, ⭐⭐ o ⭐⭐⭐) y se marca solo cuando el proyecto lo cumple:
// check({ bl, sprites, levels, play }) mira los bloques del proyecto y, algunos, cómo se jugó.
import { build, cardUntouched, cardOriginals, unpackState } from './blocks/expand.js';
import { toLevels } from './project.js';

const { blk, n, cmp, ifElse, ifThen, forever, repeat, wait, sound, addScore, vanish, sayFor, onFlag, onClone, onStart, hat } = build;
const VAR = (name) => ({ name, type: '' });

// ---------- mirar los bloques ----------
/** Nombre de la variable de cada bloque de variables (Blockly guarda algunas por id). */
const VARNAMES = new WeakMap();
export const varName = (b) => VARNAMES.get(b) ?? b?.fields?.VAR?.name;

const walk = (x, out = []) => {
  if (!x || typeof x !== 'object') return out;
  if (Array.isArray(x)) { x.forEach((y) => walk(y, out)); return out; }
  if (typeof x.type === 'string') out.push(x);
  Object.values(x).forEach((y) => walk(y, out));
  return out;
};

/**
 * Los bloques de un objeto, aplanados. Los programas que salieron de una tarjeta y siguen
 * tal cual vinieron no cuentan (ni las tarjetas sin abrir): los desafíos se ganan cambiando o armando programas.
 */
function spriteBlocks(s) {
  const names = Object.fromEntries((s.blocks?.variables || []).map((v) => [v.id, v.name]));
  const nameOf = (b) => b.fields?.VAR?.name ?? names[b.fields?.VAR?.id];
  const out = [];
  // (las tarjetas achicadas con cambios cuentan con los programas que guardan adentro)
  for (const top of unpackState(s.blocks)?.blocks?.blocks || []) {
    if (cardUntouched(top, nameOf)) continue;
    // de un programa de tarjeta que se cambió, cuenta solo lo cambiado o agregado
    const orig = cardOriginals(top, nameOf);
    out.push(...walk(top).filter((b) => !orig.has(b)));
  }
  for (const b of out) {
    const v = b.fields?.VAR;
    if (v && !v.name && names[v.id]) VARNAMES.set(b, names[v.id]);
  }
  return out;
}

/** Todos los bloques del proyecto (de todos los objetos y niveles), aplanados. */
export function allBlocks(project) {
  return toLevels(project).flatMap((l) => l.sprites.flatMap(spriteBlocks));
}

/** Lo que miran los desafíos: los bloques, los objetos con sus bloques, los niveles y cómo se jugó. */
export function contextOf(project, play = {}) {
  const levels = toLevels(project);
  const sprites = levels.flatMap((l) => l.sprites.map((s) => ({ s, bl: spriteBlocks(s) })));
  return { bl: sprites.flatMap((x) => x.bl), sprites, levels: levels.length, play };
}

/** Los bloques que cuelgan de un hueco (condición o boca de un "si"). */
const inside = (b, name) => walk(b.inputs?.[name]?.block);
/** Los bloques que siguen debajo (para los bloques de arriba de todo: "al hacer clic en ▶"…). */
const below = (b) => walk(b.next?.block);
const numIn = (b, name) => Number(b.inputs?.[name]?.block ? NaN : b.inputs?.[name]?.shadow?.fields?.NUM);
const is = (...types) => (x) => types.includes(x.type);
const has = (list, ...types) => list.some(is(...types));
const LOOPS = ['ct_forever', 'ct_repeat', 'ct_while', 'ct_repeat_until', 'ct_for'];
const IFS = ['ct_if', 'ct_if_else'];
const CONDS = ['ct_if', 'ct_if_else', 'ct_wait_until', 'ct_repeat_until', 'ct_while'];
/** ¿Hay un bloque de repetir con algo que cumpla pred adentro? */
const inLoop = (bl, pred, loops = LOOPS) => bl.some((l) => loops.includes(l.type) && inside(l, 'DO').some(pred));
/** ¿Hay un "si" cuya condición cumpla cond y (si se pide) con algo adentro que cumpla body? */
const ifWith = (bl, cond, body) => bl.some((b) => IFS.includes(b.type) && inside(b, 'COND').some(cond)
  && (!body || [...inside(b, 'DO'), ...inside(b, 'ELSE')].some(body)));
/** ¿Hay un bloque de arriba de tipo hatType con algo debajo que cumpla pred? */
const hatWith = (bl, hatTypes, pred) => bl.some((h) => hatTypes.includes(h.type) && below(h).some(pred));
const MOTION = (x) => /^(mo_(walk|walk_xy|approach|move|change_[xy]|wander|glide|goto|set_[xy])|ph_(walk|set_vx|change_vel|set_vel))$/.test(x.type);
const isLetterKey = (k) => typeof k === 'string' && /^[a-z0-9]$/.test(k);

// ---------- los desafíos ----------
// lvl: 1 = ⭐ (un bloque o un número), 2 = ⭐⭐ (combinar bloques), 3 = ⭐⭐⭐ (programas más grandes o jugar)
export const CHALLENGES = [
  // ============ ⭐ ============
  {
    id: 'doble',
    card: { types: ['ez_touch'], where: (f) => ['coin', 'coin_move', 'zap'].includes(f?.ACTION), add: { type: 'ez_touch', fields: { TARGET: '@player', ACTION: 'coin' } }, look: 'gm_score_change', say: 'Buscá el bloque "sumar 1 puntos ⭐" y tocá el 1 para escribir un 2.' }, lvl: 1, icon: '⭐', concept: 'Cambiar un número',
    title: 'Monedas que valen doble',
    text: 'Hacé que una moneda (o fruta, o gema) sume 2 puntos en vez de 1.',
    hint: 'Elegí la moneda, buscá el bloque "sumar 1 puntos ⭐" y tocá el 1 para escribir un 2. ¡Así de fácil se cambia lo que hace una tarjeta!',
    check: ({ bl }) => bl.some((b) => b.type === 'gm_score_change' && numIn(b, 'V') >= 2),
  },
  {
    id: 'hablar', lvl: 1, icon: '🗣️', concept: 'Sonido',
    title: '¡Habla de verdad!',
    text: 'Que un objeto diga algo en voz alta con el bloque "hablar en voz alta 🗣️".',
    hint: 'Está en 🎵 Sonido. Ponelo debajo de "al hacer clic en ▶" y escribí lo que querés que diga.',
    check: ({ bl }) => has(bl, 'so_speak'),
  },
  {
    id: 'boton', lvl: 1, icon: '👆', concept: 'Eventos',
    title: 'Botón que suena',
    text: 'Que un objeto haga un sonido cuando lo tocás con el dedo o el mouse.',
    hint: 'Usá "al tocar este objeto 👆" (en ⚡ Eventos) y debajo "tocar sonido".',
    check: ({ bl }) => hatWith(bl, ['ev_tap'], is('so_play', 'so_note', 'so_speak')),
  },
  {
    id: 'fondo', lvl: 1, icon: '🌅', concept: 'Apariencia',
    title: 'Se hizo de noche',
    text: 'Que el fondo cambie mientras jugás (por ejemplo, cuando agarrás algo).',
    hint: 'El bloque "cambiar fondo a…" está en 🎨 Apariencia. Ponelo debajo de "al chocar con…" o de "al presionar tecla…".',
    check: ({ bl }) => has(bl, 'lo_bg'),
  },
  {
    id: 'gigante', lvl: 1, icon: '🐘', concept: 'Tamaño',
    title: 'Gigante',
    text: 'Que un objeto se haga el doble de grande (tamaño 200% o más) mientras se juega.',
    hint: 'En 🎨 Apariencia está "fijar tamaño a 100 %": cambiá el 100 por 200.',
    check: ({ bl }) => bl.some((b) => (b.type === 'lo_size_set' && numIn(b, 'V') >= 200) || (b.type === 'lo_size_change' && numIn(b, 'V') >= 50)),
  },
  {
    id: 'fantasma', lvl: 1, icon: '👻', concept: 'Efectos',
    title: 'Fantasma',
    text: 'Que un objeto se vuelva medio transparente, como un fantasma.',
    hint: 'Usá "fijar efecto fantasma a 50" (en 🎨 Apariencia, elegí "fantasma" en la lista).',
    check: ({ bl }) => bl.some((b) => (b.type === 'lo_effect' || b.type === 'lo_effect_change') && b.fields?.FX === 'ghost'),
  },
  {
    id: 'arcoiris', lvl: 1, icon: '🌈', concept: 'por siempre',
    title: 'Arcoíris',
    text: 'Que un objeto cambie de color todo el tiempo.',
    hint: 'Poné "sumar al efecto color 10" adentro de un "por siempre".',
    check: ({ bl }) => inLoop(bl, (x) => x.type === 'lo_effect_change' && x.fields?.FX === 'color'),
    solution: () => ({ blocks: [onFlag(null, forever(blk('lo_effect_change', { FX: 'color' }, { V: n(10) }), wait(0.1)))] }),
  },
  {
    id: 'confeti', lvl: 1, icon: '🎉', concept: 'Efectos',
    title: '¡Fiesta!',
    text: 'Que salga confeti cuando pasa algo bueno.',
    hint: 'El bloque "lanzar confeti 🎉" está en ✨ Efectos. Ponelo donde se suman puntos o donde se gana.',
    check: ({ bl }) => has(bl, 'fx_confetti'),
  },
  {
    id: 'temblor', lvl: 1, icon: '🫨', concept: 'Efectos',
    title: 'Terremoto',
    text: 'Que la pantalla tiemble cuando te chocás con algo peligroso.',
    hint: 'Usá "sacudir pantalla" (en ✨ Efectos) debajo de "al chocar con…".',
    check: ({ bl }) => has(bl, 'fx_shake'),
  },
  {
    id: 'rastro', lvl: 1, icon: '✏️', concept: 'Dibujar',
    title: 'Dibujar caminando',
    text: 'Que tu personaje deje un rastro de color por donde pasa.',
    hint: 'En ✨ Efectos: "dejar rastro sí color…". Ponelo al empezar.',
    check: ({ bl }) => bl.some((b) => b.type === 'fx_trail' && String(b.fields?.ON) === 'true'),
  },
  {
    id: 'vidas5',
    card: { types: ['ez_lives'], look: 'gm_lives_start', say: 'Buscá "empezar con 3 vidas" y cambiá el 3 por un 5.' }, lvl: 1, icon: '❤️', concept: 'Cambiar un número',
    title: 'Cinco vidas',
    text: 'Que el juego empiece con 5 vidas o más.',
    hint: 'Buscá el bloque "empezar con 3 vidas ❤️" y cambiá el número.',
    check: ({ bl }) => bl.some((b) => (b.type === 'gm_lives_start' || b.type === 'gm_lives_set') && numIn(b, 'V') >= 5),
  },
  {
    id: 'nota', lvl: 1, icon: '🎵', concept: 'Música',
    title: 'Una notita',
    text: 'Que un objeto toque una nota musical.',
    hint: 'En 🎵 Sonido está "tocar nota … durante … seg". Probá distintas notas.',
    check: ({ bl }) => has(bl, 'so_note'),
  },
  {
    id: 'cartel', lvl: 1, icon: '🪧', concept: 'Juego',
    title: 'Cartel grande',
    text: 'Que aparezca un cartel en el medio de la pantalla (por ejemplo "¡Cuidado!").',
    hint: 'En 🎮 Juego: "mostrar cartel … durante … seg".',
    check: ({ bl }) => has(bl, 'gm_message'),
  },
  {
    id: 'molino', lvl: 1, icon: '🌀', concept: 'por siempre',
    title: 'Molino',
    text: 'Que un objeto gire sin parar.',
    hint: 'Poné "girar ↻ 15 grados" adentro de un "por siempre". Si no gira, fijate en "estilo de giro" (🏃 Movimiento).',
    check: ({ bl }) => inLoop(bl, is('mo_turn_right', 'mo_turn_left')),
    solution: () => ({ blocks: [onFlag(null, blk('mo_rotation', { STYLE: 'all' }), forever(blk('mo_turn_right', null, { DEG: n(10) })))] }),
  },
  {
    id: 'supersalto',
    card: { types: ['ez_platformer'], look: 'ph_jump', say: 'Buscá "saltar con fuerza 17" y cambiá el 17 por 22 (o más).' }, lvl: 1, icon: '🦘', concept: 'Cambiar un número',
    title: 'Súper salto',
    text: 'Que tu personaje salte mucho más alto (fuerza 22 o más).',
    hint: 'En el programa del jugador buscá "saltar con fuerza 17" y cambiá el número.',
    check: ({ bl }) => bl.some((b) => (b.type === 'ph_jump' || b.type === 'ph_launch') && numIn(b, 'F') >= 22),
  },
  {
    id: 'tecla', lvl: 1, icon: '⌨️', concept: 'Teclas',
    title: 'Una tecla nueva',
    text: 'Que pase algo cuando apretás una letra o un número del teclado.',
    hint: 'Usá "al presionar tecla…" y elegí una letra de la lista (por ejemplo, la "h" para que diga ¡Hola!).',
    check: ({ bl }) => bl.some((b) => (b.type === 'ev_key' || b.type === 'se_key') && isLetterKey(b.fields?.KEY)),
  },
  {
    id: 'disfraz', lvl: 1, icon: '👕', concept: 'Apariencia',
    title: 'Cambio de ropa',
    text: 'Que un objeto cambie de disfraz mientras se juega.',
    hint: 'En 🎨 Apariencia: "cambiar disfraz a…" o "siguiente disfraz".',
    check: ({ bl }) => has(bl, 'lo_costume_set', 'lo_costume_next'),
  },
  {
    id: 'explicar', lvl: 1, icon: '📜', concept: 'Juego',
    title: 'Instrucciones',
    text: 'Que tu juego explique cómo se juega antes de empezar.',
    hint: 'En 🎮 Juego: "explicar cómo se juega … y esperar ¡A jugar!". Ponelo arriba de todo en "al hacer clic en ▶".',
    check: ({ bl }) => has(bl, 'gm_intro'),
  },
  {
    id: 'hielo', lvl: 1, icon: '🧊', concept: 'Física',
    title: 'Piso de hielo',
    text: 'Que un piso sea resbaloso como el hielo.',
    hint: 'En 🪐 Física: "ser resbaloso como hielo 🧊 sí". Ponelo en un piso.',
    check: ({ bl }) => bl.some((b) => b.type === 'ph_slippery' && String(b.fields?.ON) !== 'false'),
  },
  {
    id: 'jefe',
    card: { types: ['ez_health'], look: 'gm_health', say: 'Buscá "aguantar 3 golpes" y cambiá el 3 por un 10.' }, lvl: 1, icon: '💪', concept: 'Cambiar un número',
    title: 'Enemigo duro',
    text: 'Que un enemigo aguante 10 golpes o más.',
    hint: 'En 🎮 Juego: "aguantar 3 golpes 💪". Cambiá el 3 por 10.',
    check: ({ bl }) => bl.some((b) => (b.type === 'gm_health' && numIn(b, 'V') >= 10) || (b.type === 'gm_fighter' && numIn(b, 'V') >= 20)),
  },
  {
    id: 'deslizar', lvl: 1, icon: '🛝', concept: 'Movimiento',
    title: 'Viaje suave',
    text: 'Que un objeto se deslice despacito hasta otro lugar.',
    hint: 'En 🏃 Movimiento: "deslizar en 1 seg a x: … y: …".',
    check: ({ bl }) => has(bl, 'mo_glide'),
  },
  {
    id: 'escondite', lvl: 1, icon: '🙈', concept: 'Apariencia',
    title: 'Escondite',
    text: 'Que un objeto se esconda y después vuelva a aparecer.',
    hint: 'Usá "esconder", "esperar 1 seg" y "mostrar" (en 🎨 Apariencia y 🔁 Control).',
    check: ({ bl }) => has(bl, 'lo_hide') && has(bl, 'lo_show'),
  },
  {
    id: 'azarlugar', lvl: 1, icon: '🎲', concept: 'Al azar',
    title: 'Aparecer en cualquier lado',
    text: 'Que un objeto salte a un lugar al azar.',
    hint: 'En 🏃 Movimiento: "aparecer en un lugar al azar" o "teletransportarme a un lugar libre ✨".',
    check: ({ bl }) => has(bl, 'mo_place', 'mo_teleport'),
  },

  // ============ ⭐⭐ ============
  {
    id: 'premio', lvl: 2, icon: '❓', concept: 'si … si no',
    title: 'Premio para los que se cuidan',
    text: 'Que la moneda dé 3 puntos si tenés 3 vidas o más, y 1 punto si no.',
    hint: 'Usá "si … entonces … si no" (en 🔁 Programar). En el hueco puntiagudo poné una comparación "vidas ≥ 3": el bloque verde de comparar con el bloque "vidas" adentro.',
    check: ({ bl }) => bl.some((b) => b.type === 'ct_if_else' && has(inside(b, 'COND'), 'gm_lives')),
    solution: ({ player }) => ({ blocks: [hat('ev_hit', { TARGET: player }, null, [
      ifElse(cmp(blk('gm_lives'), 'ge', 3), [addScore(3)], [addScore(1)]),
      sound('moneda'), vanish(),
    ])] }),
    solutionNote: 'Ponelo en la moneda (borrá su otro programa de choque para que no sume dos veces).',
  },
  {
    id: 'contador',
    card: { types: ['ez_platformer'], look: 'ph_jump', say: 'Creá la variable "saltos" en 📦 Variables y encastrá "sumar a saltos 1" justo debajo de "saltar con fuerza…".' }, lvl: 2, icon: '📦', concept: 'Variables',
    title: 'Contador de saltos',
    text: 'Creá una variable "saltos" y sumale 1 cada vez que el jugador salta.',
    hint: 'En 📦 Variables tocá "➕ Crear una variable" y llamala saltos. Después, en el programa del jugador, justo debajo de "saltar con fuerza…", agregá "sumar a saltos 1". Mientras jugás, la variable se ve arriba a la izquierda.',
    check: ({ bl }) => bl.some((b) => b.type === 'math_change' && varName(b) && varName(b) !== '⏱️ tiempo'),
    solution: () => ({
      blocks: [hat('ev_key', { KEY: 'up' }, null, [blk('math_change', { VAR: VAR('saltos') }, { DELTA: n(1) })])],
      variables: [{ name: 'saltos', type: '' }],
    }),
    solutionNote: 'Esta versión cuenta cada vez que apretás ⬆️. ¿Se te ocurre cómo contar solo los saltos de verdad?',
  },
  {
    id: 'turbo',
    card: { types: ['ez_platformer', 'ez_player'], look: 'se_key', say: 'Mirá los "si ¿tecla … presionada?". Armá otro "si" igual (con clic derecho → Duplicar), elegí la tecla t y poné un número más grande en el caminar.' }, lvl: 2, icon: '🏃', concept: 'Teclas y "si"',
    title: 'Turbo',
    text: 'Mientras apretás la tecla T, el jugador corre más rápido.',
    hint: 'En el "por siempre" del jugador hay un "si ¿tecla → presionada?". Armá otro "si" que pregunte "¿tecla t presionada?" y poné adentro el mismo bloque de caminar, con un número más grande.',
    check: ({ bl }) => bl.some((b) => b.type === 'se_key' && b.fields?.KEY === 't'),
  },
  {
    id: 'lluvia', lvl: 2, icon: '🔁', concept: 'repetir',
    title: 'Lluvia de estrellas',
    text: 'Al empezar, que aparezcan 10 copias de un objeto en lugares al azar.',
    hint: 'Usá "repetir 10 veces" con "crear clon de mí mismo" adentro. Para que cada copia vaya a otro lado: "al comenzar como clon" → "aparecer en un lugar al azar".',
    check: ({ bl }) => bl.some((b) => b.type === 'ct_repeat' && has(inside(b, 'DO'), 'ct_clone')),
    solution: () => ({ blocks: [
      onFlag(null, repeat(10, blk('ct_clone', { TARGET: '_self_' }), wait(0.2))),
      onClone(null, blk('mo_place', { WHERE: 'random' })),
    ] }),
  },
  {
    id: 'enojado',
    card: { types: ['ez_chase'], look: 'mo_approach', say: 'Poné el "acercarme a…" adentro de un "si … si no" (de 🔁 Programar) con la pregunta "puntos ≥ 5": en el "si", más rápido; en el "si no", como estaba.' }, lvl: 2, icon: '😈', concept: 'si con números',
    title: 'El enemigo se enoja',
    text: 'Que un enemigo vaya más rápido cuando tenés 5 puntos o más.',
    hint: 'En el "por siempre" del enemigo usá "si … si no": si "puntos ≥ 5", que camine más pasos; si no, los de siempre.',
    check: ({ bl }) => ifWith(bl, is('gm_score'), MOTION),
  },
  {
    id: 'tiempo',
    card: { types: ['ez_touch'], where: (f) => ['coin', 'coin_move', 'zap'].includes(f?.ACTION), add: { type: 'ez_touch', fields: { TARGET: '@player', ACTION: 'coin' } }, look: 'gm_score_change', say: 'Debajo de "sumar 1 puntos ⭐" encastrá "sumar a ⏱️ tiempo 3" (está en 📦 Variables; hace falta la tarjeta ⏱️ de cuenta regresiva).' }, lvl: 2, icon: '⏱️', concept: 'Variables',
    title: 'Más tiempo',
    text: 'En un juego con cuenta regresiva, que cada moneda te dé 3 segundos más.',
    hint: 'La cuenta regresiva guarda los segundos en la variable "⏱️ tiempo". En la moneda, cuando la agarrás, agregá "sumar a ⏱️ tiempo 3".',
    check: ({ bl }) => bl.some((b) => b.type === 'math_change' && varName(b) === '⏱️ tiempo' && numIn(b, 'DELTA') > 0),
    solution: ({ player }) => ({
      blocks: [hat('ev_hit', { TARGET: player }, null, [blk('math_change', { VAR: VAR('⏱️ tiempo') }, { DELTA: n(3) })])],
      variables: [{ name: '⏱️ tiempo', type: '' }],
    }),
    solutionNote: 'Ponelo en la moneda. Necesitás también la tarjeta ⏱️ de cuenta regresiva.',
  },
  {
    id: 'ay',
    card: { types: ['ez_health', 'ez_fighter'], look: 'gm_health', say: 'Debajo de "aguantar … golpes" armá un "por siempre" con "si energía < 3 entonces decir ¡Ay!".' }, lvl: 2, icon: '💬', concept: 'si con energía',
    title: '¡Ay, me duele!',
    text: 'Que un objeto que aguanta golpes diga "¡Ay!" cuando le queda poca energía (menos de 3).',
    hint: 'En un "por siempre", usá "si energía < 3 entonces decir ¡Ay!". El bloque "energía 💪" está en 🎮 Juego (o en 🔁 Programar → Números).',
    check: ({ bl }) => ifWith(bl, is('gm_hp'), is('lo_say', 'lo_say_secs', 'lo_think', 'so_speak')),
    solution: () => ({ blocks: [onStart(null, forever(
      ifThen(blk('op_and', null, { A: { block: cmp(blk('gm_hp'), 'lt', 3) }, B: { block: cmp(blk('gm_hp'), 'gt', 0) } }), sayFor('¡Ay! 😣', 1)),
    ))] }),
    solutionNote: 'Funciona en objetos con "aguantar … golpes" o luchadores.',
  },
  {
    id: 'baile', lvl: 2, icon: '💃', concept: 'repetir',
    title: 'Baile',
    text: 'Que un objeto baile: que repita varias veces un movimiento con esperas en el medio.',
    hint: 'Usá "repetir 4 veces" y adentro: "sumar 20 a y", "esperar 0.2 seg", "sumar -20 a y", "esperar 0.2 seg".',
    check: ({ bl }) => bl.some((b) => (b.type === 'ct_repeat' || b.type === 'ct_for') && inside(b, 'DO').some((x) => MOTION(x) || /^mo_turn/.test(x.type)) && has(inside(b, 'DO'), 'ct_wait')),
    solution: () => ({ blocks: [onFlag(null, repeat(4,
      blk('mo_change_y', null, { V: n(20) }), wait(0.2), blk('mo_change_y', null, { V: n(-20) }), wait(0.2)))] }),
  },
  {
    id: 'mensajes', lvl: 2, icon: '📨', concept: 'Mensajes',
    title: 'Mensaje secreto',
    text: 'Que un objeto envíe un mensaje y otro haga algo cuando lo recibe.',
    hint: 'En ⚡ Eventos: "enviar mensaje hola" en uno, y "al recibir mensaje hola" en otro. Tienen que tener el mismo nombre.',
    check: ({ bl }) => {
      const sent = new Set(bl.filter(is('ev_broadcast')).map((b) => b.fields?.MSG));
      return bl.some((b) => b.type === 'ev_receive' && sent.has(b.fields?.MSG) && b.next);
    },
  },
  {
    id: 'pregunta', lvl: 2, icon: '🙋', concept: 'Preguntas',
    title: 'Mi propia pregunta',
    text: 'Hacé una pregunta inventada por vos y que el objeto diga algo distinto si respondieron bien o mal.',
    hint: 'En 👀 Sensores: "preguntar … (la respuesta es …) y esperar". Después un "si ¿respondió bien? ✅ entonces … si no …".',
    check: ({ bl }) => has(bl, 'se_ask_custom', 'se_ask') && ifWith(bl, is('se_right', 'se_answer')),
    solution: () => ({ blocks: [onFlag(null,
      blk('se_ask_custom', null, { Q: build.t('¿Cuántas patas tiene una araña?'), A: build.t('8') }),
      ifElse(blk('se_right'), [sayFor('¡Bien! 🕷️', 2)], [sayFor('¡No! Son 8', 2)]))] }),
  },
  {
    id: 'azar', lvl: 2, icon: '🎰', concept: 'Al azar',
    title: 'Puntos de la suerte',
    text: 'Que una moneda dé una cantidad de puntos al azar, entre 1 y 5.',
    hint: 'Arrastrá "número al azar entre 1 y 5" (en 🔁 Programar → Números) adentro del hueco de "sumar … puntos".',
    check: ({ bl }) => bl.some((b) => b.type === 'gm_score_change' && has(inside(b, 'V'), 'op_random')),
  },
  {
    id: 'sensor', lvl: 2, icon: '👀', concept: 'si con sensores',
    title: '¿Lo estoy tocando?',
    text: 'Usá un "si ¿tocando …?" para que pase algo mientras un objeto toca a otro.',
    hint: 'Adentro de un "por siempre", poné "si ¿tocando …? entonces …" (el sensor está en 👀 Sensores).',
    check: ({ bl }) => ifWith(bl, is('se_touching')),
  },
  {
    id: 'cronometro', lvl: 2, icon: '⏲️', concept: 'Comparar',
    title: 'Contra reloj',
    text: 'Usá el cronómetro ⏱️ en una comparación (por ejemplo: si pasaron más de 10 segundos…).',
    hint: 'En 👀 Sensores está "⏱️ cronómetro". Ponelo adentro de un bloque verde de comparar "⏱️ > 10".',
    check: ({ bl }) => bl.some((b) => b.type === 'op_compare' && (has(inside(b, 'A'), 'se_timer') || has(inside(b, 'B'), 'se_timer'))),
  },
  {
    id: 'nivel2', lvl: 2, icon: '🚪', concept: 'Niveles',
    title: 'Segundo nivel',
    text: 'Que tu juego tenga 2 niveles y una forma de pasar al siguiente.',
    hint: 'Abajo del escenario tocá "➕ Nuevo nivel". En el primero, usá "pasar al siguiente nivel ➡️" o la puerta 🚪.',
    check: ({ bl, levels }) => levels >= 2 && has(bl, 'gm_level_next', 'gm_door', 'gm_level_set'),
  },
  {
    id: 'dash', lvl: 2, icon: '💨', concept: 'Teclas y "si"',
    title: 'Impulso',
    text: 'Que con una tecla el jugador salga empujado rápido para adelante.',
    hint: 'Usá "si ¿tecla x presionada?" y adentro "empujar x: 15 y: 0" (en 🪐 Física).',
    check: ({ bl }) => ifWith(bl, is('se_key'), is('ph_change_vel', 'ph_set_vx', 'ph_set_vel', 'ph_launch'))
      || hatWith(bl, ['ev_key'], is('ph_change_vel', 'ph_set_vx', 'ph_set_vel')),
  },
  {
    id: 'borrarclon', lvl: 2, icon: '🧹', concept: 'Clones',
    title: 'Clones que se van',
    text: 'Que cada copia (clon) se borre sola después de un rato.',
    hint: 'En "al comenzar como clon 👯" poné "esperar 3 seg" y "borrar este clon".',
    check: ({ bl }) => hatWith(bl, ['ev_clone_start'], is('ct_delete_clone')),
    solution: () => ({ blocks: [
      onFlag(null, repeat(5, blk('ct_clone', { TARGET: '_self_' }), wait(0.5))),
      onClone(null, blk('mo_place', { WHERE: 'random' }), wait(3), blk('ct_delete_clone')),
    ] }),
  },
  {
    id: 'curar', lvl: 2, icon: '💚', concept: 'Eventos',
    title: 'Botiquín',
    text: 'Que al chocar con un objeto recuperes una vida.',
    hint: 'En el botiquín: "al chocar con (jugador)" → "sumar 1 vidas ❤️" → "desaparecer".',
    check: ({ bl }) => hatWith(bl, ['ev_hit'], (x) => x.type === 'gm_heal' || (x.type === 'gm_lives_change' && numIn(x, 'V') > 0)),
    solution: ({ player }) => ({ blocks: [hat('ev_hit', { TARGET: player }, null, [blk('gm_lives_change', null, { V: n(1) }), sound('campana'), vanish()])] }),
  },
  {
    id: 'cuentaatras', lvl: 2, icon: '🔢', concept: 'Variables y repetir',
    title: '3, 2, 1…',
    text: 'Que una variable baje de a 1 adentro de un "repetir" (como una cuenta regresiva).',
    hint: 'Creá una variable "cuenta", fijala en 3, y después "repetir 3 veces": decir cuenta, esperar 1 seg, "sumar a cuenta -1".',
    check: ({ bl }) => inLoop(bl, (x) => x.type === 'math_change' && numIn(x, 'DELTA') < 0),
    solution: () => ({
      blocks: [onFlag(null,
        blk('variables_set', { VAR: VAR('cuenta') }, { VALUE: n(3) }),
        repeat(3, blk('lo_say_secs', null, { TEXT: { block: blk('variables_get', { VAR: VAR('cuenta') }) }, SECS: n(1) }),
          blk('math_change', { VAR: VAR('cuenta') }, { DELTA: n(-1) })),
        sayFor('¡YA! 🚀', 1))],
      variables: [{ name: 'cuenta', type: '' }],
    }),
  },
  {
    id: 'mirar', lvl: 2, icon: '🧲', concept: 'por siempre',
    title: 'Te estoy mirando',
    text: 'Que un objeto apunte siempre hacia el jugador.',
    hint: 'Adentro de un "por siempre": "apuntar hacia (jugador)" (en 🏃 Movimiento).',
    check: ({ bl }) => inLoop(bl, is('mo_point_towards')),
  },
  {
    id: 'y', lvl: 2, icon: '🤝', concept: 'y',
    title: 'Dos cosas a la vez',
    text: 'Usá el bloque "… y …" en una condición (por ejemplo: tecla espacio Y en el suelo).',
    hint: 'El bloque "… y …" está en 🔁 Programar → Lógica. Ponelo en el hueco de un "si" y llená los dos lados.',
    check: ({ bl }) => bl.some((b) => CONDS.includes(b.type) && has(inside(b, 'COND'), 'op_and')),
  },
  {
    id: 'o', lvl: 2, icon: '🔀', concept: 'o',
    title: 'Una u otra',
    text: 'Usá el bloque "… o …" en una condición (por ejemplo: tecla A o tecla flecha izquierda).',
    hint: 'El bloque "… o …" está en 🔁 Programar → Lógica. Ponelo en el hueco de un "si".',
    check: ({ bl }) => bl.some((b) => CONDS.includes(b.type) && has(inside(b, 'COND'), 'op_or')),
  },
  {
    id: 'no', lvl: 2, icon: '🚫', concept: 'no',
    title: 'Al revés',
    text: 'Usá el bloque "no …" en una condición (por ejemplo: si NO está en el suelo…).',
    hint: 'El bloque "no" está en 🔁 Programar → Lógica. Ponelo en el hueco de un "si" y adentro otra pregunta.',
    check: ({ bl }) => bl.some((b) => CONDS.includes(b.type) && has(inside(b, 'COND'), 'op_not')),
  },
  {
    id: 'esperarhasta', lvl: 2, icon: '⏳', concept: 'esperar hasta',
    title: 'Esperar el momento',
    text: 'Usá "esperar hasta que…" para que algo pase solo cuando se cumple una condición.',
    hint: 'Por ejemplo: "esperar hasta que puntos > 4", después "mostrar" (un premio que aparece).',
    check: ({ bl }) => bl.some((b) => b.type === 'ct_wait_until' && inside(b, 'COND').length > 0),
  },
  {
    id: 'hastaque', lvl: 2, icon: '🔁', concept: 'repetir hasta',
    title: 'Hasta que llegue',
    text: 'Usá "repetir hasta que…" para que algo se repita hasta que pase otra cosa.',
    hint: 'Por ejemplo: "repetir hasta que ¿tocando borde?" y adentro "mover 5 pasos".',
    check: ({ bl }) => bl.some((b) => b.type === 'ct_repeat_until' && inside(b, 'COND').length > 0 && inside(b, 'DO').length > 0),
  },
  {
    id: 'sellos', lvl: 2, icon: '🖨️', concept: 'repetir',
    title: 'Fila de sellos',
    text: 'Que un objeto se selle 🖨️ varias veces moviéndose un poco cada vez (como un dibujo).',
    hint: 'Usá "repetir 8 veces" con "sellar 🖨️" y "mover 40 pasos" adentro.',
    check: ({ bl }) => inLoop(bl, is('fx_stamp'), ['ct_repeat', 'ct_for', 'ct_repeat_until', 'ct_while']),
    solution: () => ({ blocks: [onFlag(null, blk('mo_goto', null, { X: n(-200), Y: n(0) }), repeat(8, blk('fx_stamp'), blk('mo_move', null, { STEPS: n(50) })))] }),
  },
  {
    id: 'unir', lvl: 2, icon: '🔗', concept: 'Textos',
    title: 'Decir los puntos',
    text: 'Que un objeto diga cuántos puntos tenés, por ejemplo "Tenés 5 puntos".',
    hint: 'Usá "unir … …" (en 🔁 Programar → Textos): de un lado escribí "Tenés " y del otro poné el bloque "puntos". Metelo en "decir".',
    check: ({ bl }) => bl.some((b) => b.type === 'op_join' && [...inside(b, 'A'), ...inside(b, 'B')].some(is('gm_score', 'gm_lives', 'variables_get', 'gm_level', 'gm_hp'))),
  },
  {
    id: 'contarcon', lvl: 2, icon: '🧮', concept: 'contar con',
    title: 'Contar de a uno',
    text: 'Usá "contar con … desde … hasta …" para hacer algo con cada número.',
    hint: 'Por ejemplo: contar con i desde 1 hasta 5 → decir i durante 0.5 seg.',
    check: ({ bl }) => bl.some((b) => b.type === 'ct_for' && inside(b, 'DO').length > 0),
  },
  {
    id: 'piano', lvl: 2, icon: '🎹', concept: 'Eventos',
    title: 'Piano',
    text: 'Que 4 teclas distintas toquen 4 notas distintas.',
    hint: 'Hacé 4 programas "al presionar tecla…" (por ejemplo a, s, d, f) y en cada uno "tocar nota…" con otra nota.',
    check: ({ bl }) => {
      const keys = new Set(bl.filter((h) => h.type === 'ev_key' && below(h).some(is('so_note'))).map((h) => h.fields?.KEY));
      return keys.size >= 4;
    },
  },
  {
    id: 'tablas', lvl: 2, icon: '✖️', concept: 'Preguntas',
    title: 'Tablas de multiplicar',
    text: 'Que un objeto pregunte cuentas de multiplicar.',
    hint: 'En 👀 Sensores: "preguntar una cuenta de … y esperar" y elegí "por (×)". O usá la tarjeta 🧠 de preguntas.',
    check: ({ bl }) => bl.some((b) => b.type === 'se_ask_topic' && b.fields?.TOPIC === 'mul'),
  },

  // ============ ⭐⭐⭐ ============
  {
    id: 'ganar', lvl: 3, icon: '🏆', concept: 'Jugar',
    title: '¡Lo gané!',
    text: 'Armá un juego que se pueda ganar… ¡y ganalo!',
    hint: 'Tiene que haber un "¡ganaste! 🏆" (o una meta). Después tocá ▶ y jugá hasta ganar.',
    check: ({ play }) => !!play.won,
  },
  {
    id: 'veinte', lvl: 3, icon: '🌟', concept: 'Jugar',
    title: '20 puntos',
    text: 'Jugá tu juego y llegá a 20 puntos.',
    hint: 'Si tu juego tiene pocas monedas, ¡hacé que aparezcan más con clones o al azar!',
    check: ({ play }) => (play.maxScore || 0) >= 20,
  },
  {
    id: 'tresniveles', lvl: 3, icon: '🗺️', concept: 'Niveles',
    title: 'Aventura de 3 niveles',
    text: 'Hacé un juego de 3 niveles y llegá jugando hasta el tercero.',
    hint: 'Agregá niveles con "➕ Nuevo nivel". En cada uno tiene que haber una forma de pasar al siguiente (puerta 🚪 o "pasar al siguiente nivel").',
    check: ({ levels, play }) => levels >= 3 && (play.maxLevel || 0) >= 3,
  },
  {
    id: 'multitud', lvl: 3, icon: '👯', concept: 'Clones',
    title: 'Multitud',
    text: 'Que mientras jugás haya 20 copias (clones) o más al mismo tiempo.',
    hint: 'Usá "repetir 20 veces → crear clon de mí mismo". Cuidado: si tu juego tiene muchísimos, se puede poner lento.',
    check: ({ play }) => (play.maxClones || 0) >= 20,
  },
  {
    id: 'record', lvl: 3, icon: '🥇', concept: 'Variables y si',
    title: 'Récord',
    text: 'Creá una variable "récord" que guarde los puntos solo cuando superás el récord anterior.',
    hint: 'En un "por siempre": "si puntos > récord entonces fijar récord a puntos". Necesitás comparar puntos con la variable, y poner "puntos" adentro de "fijar récord a".',
    check: ({ bl }) => bl.some((b) => IFS.includes(b.type)
      && inside(b, 'COND').some((c) => c.type === 'op_compare') && has(inside(b, 'COND'), 'gm_score') && has(inside(b, 'COND'), 'variables_get')
      && inside(b, 'DO').some((x) => x.type === 'variables_set' && has(inside(x, 'VALUE'), 'gm_score'))),
    solution: () => ({
      blocks: [onFlag(null, forever(ifThen(cmp(blk('gm_score'), 'gt', 0),
        blk('variables_set', { VAR: VAR('récord') }, { VALUE: { block: blk('gm_score') } }))))],
      variables: [{ name: 'récord', type: '' }],
    }),
    solutionNote: 'Te dejo una parte: falta cambiar el 0 de la comparación por la variable "récord". ¡Eso lo hacés vos!',
  },
  {
    id: 'furioso', lvl: 3, icon: '😡', concept: 'si con energía',
    title: 'Jefe furioso',
    text: 'Que un enemigo cambie cuando le queda poca energía: que se ponga rojo, más grande o más rápido.',
    hint: 'En el "por siempre" del enemigo: "si energía < 3 entonces…" y adentro "fijar efecto color", "fijar tamaño" o un caminar más rápido.',
    check: ({ bl }) => ifWith(bl, is('gm_hp'), (x) => MOTION(x) || /^lo_(effect|effect_change|size_set|size_change|costume_set|costume_next)$/.test(x.type)),
  },
  {
    id: 'sobrevivir', lvl: 3, icon: '⏳', concept: 'Jugar',
    title: 'Un minuto vivo',
    text: 'Jugá una partida de tu juego que dure un minuto entero sin perder.',
    hint: 'Si tu juego es muy difícil, ¡cambiá los números para que sea más justo!',
    check: ({ play }) => (play.longest || 0) >= 60,
  },
  {
    id: 'quiz5', lvl: 3, icon: '🧠', concept: 'Jugar',
    title: 'Sabelotodo',
    text: 'Armá un juego de preguntas y llegá a 5 puntos respondiendo.',
    hint: 'Usá la tarjeta 🧠 de preguntas o "preguntar una cuenta de…" con "si ¿respondió bien? → sumar 1 punto".',
    check: ({ bl, play }) => has(bl, 'se_ask_topic', 'se_ask_custom', 'se_ask') && (play.maxScore || 0) >= 5,
  },
  {
    id: 'dosjugadores', lvl: 3, icon: '👫', concept: 'Teclas',
    title: 'Dos jugadores',
    text: 'Que un objeto se maneje con las flechas y otro con las teclas W, A, S, D.',
    hint: 'En el segundo jugador usá "si ¿tecla w presionada?" (y a, s, d) en vez de las flechas.',
    check: ({ sprites }) => {
      const keysOf = (bl) => new Set(bl.filter(is('se_key', 'ev_key')).map((b) => b.fields?.KEY));
      const arrows = sprites.filter((x) => ['left', 'right', 'up', 'down'].some((k) => keysOf(x.bl).has(k)));
      const wasd = sprites.filter((x) => ['w', 'a', 's', 'd'].filter((k) => keysOf(x.bl).has(k)).length >= 2);
      return arrows.some((a) => wasd.some((w) => w.s !== a.s));
    },
  },
  {
    id: 'velvar', lvl: 3, icon: '🏎️', concept: 'Variables',
    title: 'Velocidad en una variable',
    text: 'Creá una variable "velocidad" y usala adentro de un bloque de movimiento, así se puede cambiar mientras jugás.',
    hint: 'Arrastrá el bloque redondo de la variable adentro del número de "caminar …" o "mover … pasos". Después hacé que suba con una tecla.',
    check: ({ bl }) => bl.some((b) => MOTION(b) && Object.keys(b.inputs || {}).some((k) => has(inside(b, k), 'variables_get'))),
  },
  {
    id: 'relojpropio', lvl: 3, icon: '⏰', concept: 'Variables y repetir',
    title: 'Mi propia cuenta regresiva',
    text: 'Sin usar la tarjeta ⏱️: que una variable baje de a 1 por segundo y que el juego termine cuando llega a 0.',
    hint: 'Creá una variable, fijala en 30. En un "por siempre" (o "repetir hasta que…"): esperar 1 seg y sumarle -1. Y en otro lado: "si variable < 1 entonces fin del juego".',
    check: ({ bl }) => bl.some((b) => LOOPS.includes(b.type) && inside(b, 'DO').some((x) => x.type === 'math_change' && numIn(x, 'DELTA') < 0 && varName(x) !== '⏱️ tiempo')
      && has(inside(b, 'DO'), 'ct_wait'))
      && bl.some((b) => CONDS.includes(b.type) && has(inside(b, 'COND'), 'variables_get')
        && (b.type === 'ct_repeat_until' ? true : [...inside(b, 'DO'), ...below(b)].some(is('gm_lose', 'gm_win', 'ct_stop_all', 'gm_level_next')))),
  },
  {
    id: 'vidaextra', lvl: 3, icon: '🎁', concept: 'si con puntos',
    title: 'Vida extra',
    text: 'Que cada vez que llegás a 10 puntos te den una vida extra.',
    hint: 'Usá "esperar hasta que puntos ≥ 10" y después "sumar 1 vidas". Para más vidas: ¡metelo en un repetir y que espere 20, 30…!',
    check: ({ bl }) => bl.some((b) => (b.type === 'ct_wait_until' || IFS.includes(b.type)) && has(inside(b, 'COND'), 'gm_score')
      && [...inside(b, 'DO'), ...below(b)].some((x) => x.type === 'gm_lives_change' && numIn(x, 'V') > 0)),
  },
  {
    id: 'pasos', lvl: 3, icon: '👣', concept: 'Variables',
    title: 'Cuenta pasos',
    text: 'Que una variable cuente cuántas veces apretás las flechas para moverte.',
    hint: 'Adentro de los "si ¿tecla → presionada?" del jugador agregá "sumar a pasos 1". ¿Cuántos pasos necesitás para terminar el nivel?',
    check: ({ bl }) => ifWith(bl, (c) => c.type === 'se_key' && ['left', 'right', 'up', 'down'].includes(c.fields?.KEY), (x) => x.type === 'math_change' && varName(x) && varName(x) !== '⏱️ tiempo')
      || hatWith(bl, ['ev_key'], (x) => x.type === 'math_change' && varName(x) && varName(x) !== '⏱️ tiempo' && varName(x) !== 'saltos'),
  },
  {
    id: 'escudo', lvl: 3, icon: '🛡️', concept: 'si … si no',
    title: 'Escudo',
    text: 'Que mientras apretás una tecla tengas un escudo: si te toca un enemigo con el escudo puesto, no perdés vida.',
    hint: 'En el enemigo, al chocar: "si ¿tecla s presionada? entonces decir ¡Bloqueado! si no sumar -1 vidas".',
    check: ({ bl }) => bl.some((b) => b.type === 'ct_if_else' && has(inside(b, 'COND'), 'se_key')
      && [...inside(b, 'DO'), ...inside(b, 'ELSE')].some((x) => (x.type === 'gm_lives_change' && numIn(x, 'V') < 0) || x.type === 'gm_hit_me')),
    solution: ({ player }) => ({ blocks: [hat('ev_hit', { TARGET: player }, null, [
      ifElse(blk('se_key', { KEY: 's' }), [sayFor('¡Bloqueado! 🛡️', 1)], [blk('gm_lives_change', null, { V: n(-1) })]),
    ])] }),
    solutionNote: 'Ponelo en el enemigo (y sacale su otro programa de choque, si resta vidas).',
  },
  {
    id: 'invasion', lvl: 3, icon: '👾', concept: 'repetir y clones',
    title: 'Oleadas',
    text: 'Que cada vez salgan más enemigos: una oleada de 3, después de 5…',
    hint: 'Usá una variable "oleada". En un "por siempre": "repetir oleada veces → crear clon", esperar, y "sumar a oleada 2".',
    check: ({ bl }) => bl.some((b) => b.type === 'ct_repeat' && has(inside(b, 'TIMES'), 'variables_get') && has(inside(b, 'DO'), 'ct_clone')),
  },
];

export const byId = Object.fromEntries(CHALLENGES.map((c) => [c.id, c]));
