// "Abrir" una tarjeta del modo Fácil: cada súper bloque se convierte en los bloques de verdad
// que hacen lo mismo (eventos, "por siempre", "si", teclas, puntos…), para que el chico los vea
// y los cambie. Trabaja sobre el JSON de Blockly, así sirve en el editor, en las piezas y en los ejemplos.
import { EASY_BLOCKS } from './defs.js';

// ---------- mini constructor de JSON de bloques ----------
const blk = (type, fields, inputs) => ({ type, ...(fields ? { fields } : {}), ...(inputs ? { inputs } : {}) });
const n = (v) => ({ shadow: { type: 'math_number', fields: { NUM: v } } });
const t = (v) => ({ shadow: { type: 'text', fields: { TEXT: v } } });
/** Un bloque redondo en un hueco de número (con su número de repuesto abajo). */
const rn = (block, v = 0) => ({ block, shadow: { type: 'math_number', fields: { NUM: v } } });
const rt = (block, v = '') => ({ block, shadow: { type: 'text', fields: { TEXT: v } } });
const rb = (block) => ({ block });
/** Encadena bloques uno debajo del otro. */
function seq(list) {
  const items = list.flat().filter(Boolean);
  for (let i = items.length - 2; i >= 0; i--) items[i] = { ...items[i], next: { block: items[i + 1] } };
  return items[0];
}
const stmt = (...list) => { const first = seq(list); return first ? { block: first } : undefined; };

// eventos
const hat = (type, fields, note, body) => {
  const h = { ...blk(type, fields), ...(note ? { icons: { comment: { text: note, pinned: false, height: 90, width: 260 } } } : {}) };
  const first = seq(body);
  return first ? { ...h, next: { block: first } } : h;
};
const onStart = (note, ...body) => hat('ev_start', null, note, body);
const onFlag = (note, ...body) => hat('ev_flag', null, note, body);
const onClone = (note, ...body) => hat('ev_clone_start', null, note, body);
const onHit = (target, note, ...body) => hat('ev_hit', { TARGET: target }, note, body);
const onTap = (note, ...body) => hat('ev_tap', null, note, body);

// control
const forever = (...body) => blk('ct_forever', null, { DO: stmt(...body) });
const repeat = (times, ...body) => blk('ct_repeat', null, { TIMES: n(times), DO: stmt(...body) });
const ifThen = (cond, ...body) => blk('ct_if', null, { COND: rb(cond), DO: stmt(...body) });
const ifElse = (cond, yes, no) => blk('ct_if_else', null, { COND: rb(cond), DO: stmt(...yes), ELSE: stmt(...no) });
const wait = (secs) => blk('ct_wait', null, { SECS: n(secs) });
const waitUntil = (cond) => blk('ct_wait_until', null, { COND: rb(cond) });
const stopScript = () => blk('ct_stop_script');
const tell = (target, ...body) => blk('ct_tell', { TARGET: target }, { DO: stmt(...body) });

// condiciones y números
const key = (k) => blk('se_key', { KEY: k });
const and = (a, b) => blk('op_and', null, { A: rb(a), B: rb(b) });
const or = (a, b) => blk('op_or', null, { A: rb(a), B: rb(b) });
const not = (a) => blk('op_not', null, { A: rb(a) });
const cmp = (a, op, b) => blk('op_compare', { OP: op }, {
  A: typeof a === 'object' ? rn(a) : n(a),
  B: typeof b === 'object' ? rn(b) : n(b),
});
const score = () => blk('gm_score');
const lives = () => blk('gm_lives');
const random = (a, b) => blk('op_random', null, { A: n(a), B: n(b) });
const varGet = (name) => blk('variables_get', { VAR: { name, type: '' } });
const varSet = (name, v) => blk('variables_set', { VAR: { name, type: '' } }, { VALUE: n(v) });
const varChange = (name, v) => blk('math_change', { VAR: { name, type: '' } }, { DELTA: n(v) });

// acciones
const sound = (snd) => blk('so_play', { SND: snd });
const boom = (emoji) => blk('fx_explode', null, { EMOJI: t(emoji) });
const shake = (v) => blk('fx_shake', null, { V: n(v) });
const addScore = (v) => blk('gm_score_change', null, { V: n(v) });
const addLives = (v) => blk('gm_lives_change', null, { V: n(v) });
const vanish = () => blk('lo_vanish');
const blinkFor = (secs) => blk('fx_blink', null, { SECS: n(secs) });
const sayFor = (text, secs) => blk('lo_say_secs', null, { TEXT: t(text), SECS: n(secs) });
const controls = (m) => blk('gm_controls', { MODE: m });
const lose = () => blk('gm_lose');
const win = () => blk('gm_win');

/** Perder una vida (con parpadeo para que no se pierdan todas de golpe). */
const hurtSelf = () => ifThen(not(blk('se_safe')),
  addLives(-1), sound('perder'), shake(8),
  ifThen(cmp(lives(), 'lt', 1), lose()),
  blinkFor(1.2));

// ---------- valores de las tarjetas ----------
const DEFS = Object.fromEntries(EASY_BLOCKS.map((d) => [d.type, d]));
/** Los valores de la tarjeta, con los de fábrica para los que falten. */
function cardFields(card) {
  const d = DEFS[card.type];
  const out = {};
  for (const a of d?.args || []) {
    if (a.type === 'field_number') out[a.name] = a.value;
    else if (a.type === 'field_input') out[a.name] = a.text;
    else if (a.type === 'field_dropdown') {
      const opts = typeof a.options === 'function' ? a.options() : a.options;
      out[a.name] = opts?.[0]?.[1];
    }
  }
  return { ...out, ...(card.fields || {}) };
}
const numOf = (v, def) => { const x = Number(v); return Number.isFinite(x) ? x : def; };

// ---------- lo que pasa al chocar / al tocar ----------
/** Bloques de una acción de las tarjetas de choque. target = con quién choca (para "👉 al otro"). */
function actionBlocks(action, target) {
  // "👉 al otro" solo tiene sentido si el otro es un objeto (no el borde, un disparo o el dedo)
  const isObj = target && !['_shot_', '_edge_', '_tap_', '_none_'].includes(target);
  if (action.endsWith('_other') && !isObj) return [];
  if (action === 'hurt_other_boom' && !isObj) return [sound('explosion'), boom('💥'), vanish()];
  switch (action) {
    case 'coin': return [addScore(1), sound('moneda'), boom('✨'), vanish()];
    case 'coin_move': return [addScore(1), sound('moneda'), boom('✨'), blk('mo_place', { WHERE: 'random' })];
    case 'zap': return [addScore(1), sound('explosion'), boom('💥'), shake(6), vanish()];
    case 'explode': return [sound('explosion'), boom('💥'), shake(6), vanish()];
    case 'hurt': return [hurtSelf()];
    case 'reset': return [sound('pop'), blk('mo_go_home'), blinkFor(0.6)];
    case 'jump': return [sound('salto'), blk('ph_hop')];
    case 'life': return [addLives(1), sound('moneda'), boom('💖'), vanish()];
    case 'win': return [boom('🌟'), win()];
    case 'next': return isObj ? [blk('gm_door', { TARGET: target })] : [blk('gm_level_next')];
    case 'lose': return [lose()];
    case 'hello': return [sound('pop'), sayFor('¡Hola!', 1.5)];
    case 'superjump': return [sound('salto'), blk('ph_launch', null, { F: n(24) })];
    case 'hurt_other':
      return [tell(target, ifThen(not(blk('se_safe')),
        addLives(-1), sound('perder'), shake(8),
        ifThen(cmp(lives(), 'lt', 1), lose()),
        blk('ph_knockback'), blinkFor(1.2)))];
    case 'hurt_other_boom':
      return [...actionBlocks('hurt_other', target), sound('explosion'), boom('💥'), vanish()];
    case 'reset_other': return [tell(target, sound('pop'), boom('💨'), blk('mo_go_home'), blinkFor(0.6))];
    case 'bounce_other': return [tell(target, sound('salto'), blk('ph_launch', null, { F: n(24) }))];
    case 'teleport_other': return [tell(target, sound('campana'), boom('✨'), blk('mo_teleport'))];
    case 'heal_other': return [tell(target, sound('moneda'), blk('gm_heal', null, { V: n(3) })), boom('💚'), vanish()];
    default: return [];
  }
}

// ---------- cada tarjeta ----------
const EXPAND = {
  ez_player: (f) => {
    const v = numOf(f.V, 6);
    const note = 'Tarjeta 🕹️ "me muevo con…". Por siempre se fija qué tecla está apretada y camina. Probá cambiar los números: más grande = más rápido.';
    if (f.MODE === 'pointer') {
      return [onStart(note, forever(blk('mo_approach', { TARGET: '_pointer_', WALLS: 'block' }, { V: n(Math.round(v * 1.6)) })))];
    }
    const walk = (x, y) => blk('mo_walk_xy', null, { X: n(x), Y: n(y) });
    const lr = [ifThen(key('right'), walk(v, 0)), ifThen(key('left'), walk(-v, 0))];
    const ud = [ifThen(key('up'), walk(0, v)), ifThen(key('down'), walk(0, -v))];
    const parts = f.MODE === 'lr' ? lr : f.MODE === 'ud' ? ud : [...lr, ...ud];
    return [onStart(note, controls(f.MODE === 'lr' ? 'lr' : 'pad'), forever(...parts, blk('mo_keep_inside')))];
  },
  ez_platformer: (f) => {
    const v = numOf(f.V, 6), j = numOf(f.J, 16), g = +(numOf(f.G, 5) / 5).toFixed(2);
    const walk = (x) => blk('ph_walk', null, { V: n(x) });
    return [onStart('Tarjeta 🦘 "soy de plataformas". La gravedad lo hace caer; por siempre: con ➡️ o ⬅️ camina y con ⬆️ o espacio salta (solo si está en el suelo).',
      controls('pad'),
      blk('ph_enable', null, { G: n(g) }),
      blk('ph_friction', null, { V: n(30) }),
      forever(
        ifElse(key('right'), [walk(v)], [ifElse(key('left'), [walk(-v)], [walk(0)])]),
        ifThen(and(or(key('up'), key('space')), blk('ph_on_ground')), sound('salto'), blk('ph_jump', null, { F: n(j) })),
      ))];
  },
  ez_shooter: (f) => [onStart('Tarjeta 🔫 "disparo". Por siempre: si apretás espacio (o Z), sale un disparo y espera un poquito antes del próximo.',
    forever(ifThen(or(key('space'), key('z')),
      blk('gm_shoot', { DIR: f.DIR === 'up' ? 'up' : 'face' }, { EMOJI: t(String(f.EMOJI || '💨')) }),
      sound('laser'), wait(0.28))))],
  ez_camera: () => [onFlag('Tarjeta 🎥 "la cámara me sigue".', blk('fx_camera', { ON: 'true' }))],

  ez_move: (f) => {
    const v = numOf(f.V, 3);
    switch (f.MODE) {
      case 'patrol': return [onStart('Tarjeta ↔️ "voy y vengo". Camina hacia donde mira y, si se choca con una pared o el borde, da media vuelta.',
        forever(blk('mo_walk', null, { STEPS: n(v) }), ifThen(blk('se_blocked'), blk('mo_turn_around'))))];
      case 'updown': return [onStart('Tarjeta ↕️ "subo y bajo". Mira para arriba (dirección 0), camina y, si se choca, da media vuelta.',
        blk('mo_point_dir', null, { DIR: n(0) }),
        forever(blk('mo_walk', null, { STEPS: n(v) }), ifThen(blk('se_blocked'), blk('mo_turn_around'))))];
      case 'bounce': return [onStart('Tarjeta 🏓 "reboto". Apunta para un lado al azar y por siempre avanza y rebota en los bordes.',
        blk('mo_point_dir', null, { DIR: rn(random(20, 160), 90) }),
        forever(blk('mo_move', null, { STEPS: n(v) }), blk('mo_bounce')))];
      case 'fall': return [onStart('Tarjeta 🌧️ "caigo del cielo". Baja un poquito cada vez; si se fue por abajo, la copia se borra y el original vuelve a entrar por arriba.',
        forever(blk('mo_change_y', null, { V: n(-v) }),
          ifThen(blk('se_out', { SIDE: 'bottom' }), ifElse(blk('ct_is_clone'), [blk('ct_delete_clone')], [blk('mo_reenter', { SIDE: 'top' })]))))];
      case 'left': return [onStart('Tarjeta ⬅️ "cruzo la pantalla". Mira a la izquierda y avanza; si se fue por la izquierda, vuelve a entrar por la derecha.',
        blk('mo_point_dir', null, { DIR: n(-90) }),
        forever(blk('mo_change_x', null, { V: n(-v) }),
          ifThen(blk('se_out', { SIDE: 'left' }), ifElse(blk('ct_is_clone'), [blk('ct_delete_clone')], [blk('mo_reenter', { SIDE: 'right' })]))))];
      case 'wander': return [onStart('Tarjeta 🦋 "paseo". Por siempre da un paso hacia un lugar al azar.',
        forever(blk('mo_wander', null, { V: n(v) })))];
      default: return [];
    }
  },
  ez_chase: (f) => [onStart('Tarjeta 😈 "persigo". Por siempre se acerca un poquito al otro (atraviesa paredes, como un fantasma).',
    forever(blk('mo_approach', { TARGET: String(f.TARGET), WALLS: 'pass' }, { V: n(numOf(f.V, 2)) })))],
  ez_spawn: (f) => [
    onFlag('Tarjeta 🥚 "aparecen copias mías". El original se esconde y cada tanto crea una copia (hasta 25 a la vez).',
      blk('lo_hide'),
      forever(wait(numOf(f.SECS, 1)),
        ifThen(cmp(blk('se_count', { TARGET: '_self_' }), 'lt', 25), blk('ct_clone', { TARGET: '_self_' })))),
    onClone('Cada copia nueva aparece en un lugar al azar y se muestra.',
      blk('mo_place', { WHERE: ['top', 'right', 'random'].includes(f.WHERE) ? f.WHERE : 'top' }), blk('lo_show')),
  ],
  ez_anim: (f) => {
    switch (f.KIND) {
      case 'pulse': return [onStart('Tarjeta 💓 "latir": se agranda y se achica.',
        forever(repeat(12, blk('lo_size_change', null, { V: n(1) })), repeat(12, blk('lo_size_change', null, { V: n(-1) }))))];
      case 'float': return [onStart('Tarjeta 🎈 "flotar": sube y baja despacito.',
        forever(repeat(30, blk('mo_change_y', null, { V: n(0.5) })), repeat(30, blk('mo_change_y', null, { V: n(-0.5) }))))];
      case 'spin': return [onStart('Tarjeta 🌀 "girar".',
        blk('mo_rotation', { STYLE: 'all' }), forever(blk('mo_turn_right', null, { DEG: n(4) })))];
      case 'costume': return [onStart('Tarjeta 🎞️ "cambiar de disfraz": pasa al siguiente cada un ratito.',
        forever(blk('lo_costume_next'), wait(0.25)))];
      case 'rainbow': return [onStart('Tarjeta 🌈 "colores".',
        forever(blk('lo_effect_change', { FX: 'color' }, { V: n(4) })))];
      default: return [];
    }
  },
  ez_platform: (f) => {
    if (f.MOVE === 'push') return [onStart('Tarjeta 📦 "caja": se puede empujar (y arrastrar con el dedo).',
      blk('ph_pushable', { V: 'yes' }), blk('mo_rotation', { STYLE: 'none' }))];
    if (f.MOVE === 'ice') return [onStart('Tarjeta 🧊 "piso de hielo".',
      blk('ph_solid', { ON: 'true' }), blk('ph_slippery', { ON: 'true' }))];
    return [onStart('Tarjeta 🧱 "soy un piso": los personajes se pueden parar encima.', blk('ph_solid', { ON: 'true' }))];
  },
  ez_wall: () => [onStart('Tarjeta 🧱 "soy una pared".', blk('ph_wall'))],

  ez_fighter: (f) => {
    const hp = numOf(f.HP, 10);
    const setup = [blk('gm_fighter', null, { V: n(hp) }), blk('ph_enable', null, { G: n(1) }), blk('ph_friction', null, { V: n(35) })];
    const ko = ifThen(cmp(blk('gm_hp'), 'lt', 1), blk('gm_ko'), stopScript());
    if (f.CTRL === 'cpu') {
      return [onStart('Tarjeta 🥊 luchador que maneja la compu. Si se queda sin energía, queda K.O.', ...setup, forever(ko, blk('gm_cpu')))];
    }
    const k = f.CTRL === 'p2' ? { l: 'a', r: 'd', j: 'w', hit: 'f' } : { l: 'left', r: 'right', j: 'up', hit: 'space' };
    const walk = (x) => blk('ph_walk', null, { V: n(x) });
    return [
      onStart(`Tarjeta 🥊 luchador (${f.CTRL === 'p2' ? 'jugador 2' : 'jugador 1'}). Por siempre: si no tiene energía queda K.O.; si no, camina y salta con sus teclas.`,
        ...(f.CTRL === 'p2' ? [] : [controls('pad')]), ...setup,
        forever(ko,
          ifElse(key(k.r), [walk(5)], [ifElse(key(k.l), [walk(-5)], [walk(0)])]),
          ifThen(and(key(k.j), blk('ph_on_ground')), sound('salto'), blk('ph_jump', null, { F: n(17) })))),
      hat('ev_key', { KEY: k.hit }, 'Cada vez que se aprieta la tecla de pegar, pega una piña.', [blk('gm_punch')]),
    ];
  },
  ez_health: (f) => [onStart('Tarjeta 💪 "aguanto golpes": tiene una barra de energía.', blk('gm_health', null, { V: n(numOf(f.N, 3)) }))],

  ez_quiz: (f) => {
    const ask = blk('se_ask_topic', { TOPIC: String(f.TOPIC || 'sum') });
    return [quizHat(f.WHO, 'Tarjeta 🧠 "pregunto". Hace la pregunta y se fija si la respuesta está bien.', ask, f.RIGHT, f.WRONG)];
  },
  ez_quiz_custom: (f) => {
    const ask = blk('se_ask_custom', null, { Q: t(String(f.Q ?? '')), A: t(String(f.A ?? '')) });
    return [quizHat(f.WHO, 'Tarjeta ✏️ "pregunto lo que yo escriba". Compara con la respuesta (no importan mayúsculas ni tildes).', ask, f.RIGHT, 'none')];
  },

  ez_touch: (f) => {
    const target = String(f.TARGET);
    const note = `Tarjeta 💥 "cuando choco con…". Esto pasa cada vez que lo toca.`;
    if (target === '_shot_') {
      return [onHit(target, `${note} Primero borra el disparo; si todavía le queda energía, solo recibe el golpe.`,
        blk('gm_remove_shot'),
        ifThen(cmp(blk('gm_hp'), 'gt', 1), blk('gm_hit_me'), stopScript()),
        ...actionBlocks(f.ACTION, target))];
    }
    return [onHit(target, note, ...actionBlocks(f.ACTION, target))];
  },
  ez_portal: (f) => [onHit(String(f.TARGET), 'Tarjeta 🌀 "soy un portal". El que entra aparece en el objeto que elegiste (por ejemplo, el otro portal) o en un lugar al azar.',
    tell(String(f.TARGET), blk('mo_teleport_to', { DEST: String(f.DEST ?? '_random_') })))],
  ez_portal_xy: (f) => [onHit(String(f.TARGET), 'Tarjeta 🌀 "soy un portal". El que entra aparece en el lugar x, y que elegiste.',
    tell(String(f.TARGET), blk('mo_teleport_xy', null, { X: n(numOf(f.X, 0)), Y: n(numOf(f.Y, 0)) })))],
  ez_door: (f) => [onHit(String(f.TARGET), 'Tarjeta 🚪 "soy una puerta". La puerta se abre, entra el que la tocó y va al nivel que elegiste (o se gana).',
    blk('gm_door', { TARGET: String(f.TARGET), DEST: String(f.DEST ?? 'next') }))],
  ez_tap: (f) => [onTap('Tarjeta 👆 "cuando me tocan".', ...actionBlocks(f.ACTION, null))],

  ez_goal: (f) => {
    const nn = numOf(f.N, 10);
    return [onFlag('Tarjeta 🏆 "se gana juntando puntos". Espera hasta que los puntos lleguen a la meta y gana.',
      blk('gm_score_set', null, { V: n(0) }),
      blk('gm_message', null, { TEXT: t(`¡Juntá ${nn} ⭐ para ganar!`), SECS: n(2) }),
      waitUntil(cmp(score(), 'ge', nn)),
      win())];
  },
  ez_lives: (f) => [onFlag('Tarjeta ❤️ "hay vidas". Cuando no quedan vidas, se termina el juego.',
    blk('gm_lives_start', null, { V: n(numOf(f.N, 3)) }),
    waitUntil(cmp(lives(), 'lt', 1)),
    lose())],
  ez_timer: (f) => {
    const V = '⏱️ tiempo';
    const end = f.RESULT === 'lose' ? lose() : f.RESULT === 'next' ? blk('gm_level_next') : win();
    return [onFlag('Tarjeta ⏱️ "cuenta regresiva". "⏱️ tiempo" es una VARIABLE: una cajita con un número que se ve en la pantalla. Cada segundo le resta 1.',
      varSet(V, numOf(f.SECS, 30)),
      blk('ct_repeat_until', null, {
        COND: rb(cmp(varGet(V), 'lt', 1)),
        DO: stmt(wait(1), varChange(V, -1),
          ifThen(and(cmp(varGet(V), 'lt', 4), cmp(varGet(V), 'gt', 0)), sound('tambor'))),
      }),
      end)];
  },
  ez_when_score: (f) => {
    const nn = numOf(f.N, 5);
    const then = {
      win: [win()],
      next: [blk('gm_level_next')],
      party: [blk('fx_confetti'), sound('ganar'), blk('gm_message', null, { TEXT: t('¡Muy bien! 🎉'), SECS: n(2) })],
      lose: [lose()],
    }[f.ACTION] || [win()];
    return [onFlag('Tarjeta 🔢 "cuando los puntos llegan a…". Espera hasta que los puntos sean esa cantidad o más.',
      waitUntil(cmp(score(), 'ge', nn)), ...then)];
  },
  ez_background: (f) => [onFlag('Tarjeta 🖼️ "el fondo es…".', blk('lo_bg', { BG: String(f.BG || 'cielo') }))],
  ez_intro: (f) => [onFlag('Tarjeta 📋 "antes de empezar explico…".', blk('gm_intro', null, { TEXT: t(String(f.TEXT ?? '')) }))],
  ez_say: (f) => [onFlag(null, sayFor(String(f.TEXT ?? ''), 3))],
};

function quizHat(who, note, ask, right, wrong) {
  const rightBlocks = right === 'coin' || right === 'coin_move' ? actionBlocks(right) : [addScore(1)];
  const yes = [sound('ganar'), boom('✅'), sayFor('¡Muy bien! 🎉', 0.8), ...rightBlocks];
  const no = [sound('perder'),
    ...(wrong === 'hurt' ? [addLives(-1), ifThen(cmp(lives(), 'lt', 1), lose())] : []),
    blk('lo_say_secs', null, { TEXT: rt(blk('op_join', null, { A: t('Casi… era '), B: rt(blk('se_expected')) })), SECS: n(1.6) })];
  const body = [ask, ifElse(blk('se_right'), yes, no)];
  return who === '_tap_' || who == null ? onTap(note, ...body) : onHit(String(who), note, ...body);
}

export const isCard = (type) => type in EXPAND;

/** Los programas en los que se abre una tarjeta ({ type, fields }) y las variables que usan. */
/**
 * Firma de un programa (su forma, sin ids ni posiciones). Los programas que salen de una tarjeta la
 * guardan en data: así los desafíos saben si el chico los cambió o siguen como vinieron.
 * nameOf(bloque) da el nombre de la variable de un bloque (Blockly guarda algunas por id).
 */
export function scriptSig(top, nameOf = (b) => b.fields?.VAR?.name) {
  const canon = (b) => {
    if (!b) return '';
    const f = Object.keys(b.fields || {}).sort().map((k) => `${k}=${k === 'VAR' ? nameOf(b) : String(b.fields[k])}`).join(',');
    const ins = Object.keys(b.inputs || {}).sort().map((k) => `${k}:${canon(b.inputs[k].block || b.inputs[k].shadow)}`).join(';');
    return `${b.type}(${f}|${ins})${b.next ? '>' + canon(b.next.block) : ''}`;
  };
  const str = canon(top);
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
export const CARD_TAG = 'card:';

/**
 * Lo que guarda cada programa que salió de una tarjeta (en su data):
 * card:<firma>|<grupo>|<n programas>|<la tarjeta en JSON>. Con eso se puede volver a cerrar.
 * Devuelve { sig, gid, n, card } (los guardados antes solo tienen la firma).
 */
export function cardData(top) {
  const d = top?.data;
  if (typeof d !== 'string' || !d.startsWith(CARD_TAG)) return null;
  const [sig, gid, n, ...rest] = d.slice(CARD_TAG.length).split('|');
  let card = null;
  try { card = rest.length ? JSON.parse(rest.join('|')) : null; } catch { card = null; }
  return { sig, gid: gid || null, n: Number(n) || 1, card };
}
/** ¿El programa sigue igual que cuando salió de la tarjeta? */
export const cardUntouched = (top, nameOf) => {
  const d = cardData(top);
  return !!d && d.sig === scriptSig(top, nameOf);
};
/**
 * Los bloques de un programa que salió de una tarjeta y que siguen como vinieron (mismo tipo, mismos
 * campos y mismos números adentro), aunque se hayan cambiado otros. Sirve para que los desafíos
 * cuenten solo lo que el chico cambió o agregó, no lo que ya traía la tarjeta.
 */
export function cardOriginals(top, nameOf = (b) => b.fields?.VAR?.name) {
  const d = cardData(top);
  const out = new Set();
  if (!d?.card) return out;
  const own = (b) => {
    const f = Object.keys(b.fields || {}).sort().map((k) => `${k}=${k === 'VAR' ? (nameOf(b) ?? b.fields.VAR?.name) : String(b.fields[k])}`).join(',');
    const ins = Object.keys(b.inputs || {}).sort().map((k) => {
      const c = b.inputs[k].block || b.inputs[k].shadow;
      if (!c) return `${k}:`;
      const lit = !b.inputs[k].block || /^(math_number|text)$/.test(c.type); // los numeritos y textos son parte del bloque
      return `${k}:${lit ? c.type + JSON.stringify(c.fields || {}) : '#'}`;
    }).join(';');
    return `${b.type}(${f}|${ins})`;
  };
  const each = (b, fn) => {
    if (!b) return;
    fn(b);
    for (const inp of Object.values(b.inputs || {})) { each(inp.shadow, fn); each(inp.block, fn); }
    each(b.next?.block, fn);
  };
  const pool = new Map();
  let scripts = [];
  try { scripts = expandCard(d.card).scripts; } catch { return out; }
  for (const sc of scripts) each(sc, (b) => { const k = own(b); pool.set(k, (pool.get(k) || 0) + 1); });
  each(top, (b) => {
    const k = own(b), n = pool.get(k) || 0;
    if (n > 0) { pool.set(k, n - 1); out.add(b); }
  });
  return out;
}
const CLOSE_TIP = '\n📦 Tocá 📦 (acá arriba, en la punta) para volver a achicarla. Lo que cambies queda guardado adentro.';

/**
 * Una tarjeta achicada después de cambiarle cosas guarda sus programas en data:
 * saved:{"scripts":[…]}. Así se pueden volver a abrir tal cual, y el juego usa esos programas.
 */
export const SAVED_TAG = 'saved:';
export function savedScripts(card) {
  const d = card?.data;
  if (typeof d !== 'string' || !d.startsWith(SAVED_TAG)) return null;
  try { return JSON.parse(d.slice(SAVED_TAG.length)).scripts || null; } catch { return null; }
}
/**
 * Saca de adentro de las tarjetas achicadas sus programas guardados (para generar el código y para
 * los desafíos). Las tarjetas sin cambios quedan como están.
 */
export function unpackState(state) {
  const tops = state?.blocks?.blocks || [];
  if (!tops.some((b) => isCard(b.type) && savedScripts(b))) return state;
  const out = [];
  for (const b of tops) {
    const list = isCard(b.type) ? savedScripts(b) : null;
    if (!list) { out.push(b); continue; }
    for (const sc of list) out.push({ ...sc, x: (b.x || 0) + (sc.dx || 0), y: (b.y || 0) + (sc.dy || 0) });
  }
  return { ...state, blocks: { ...state.blocks, blocks: out } };
}

export function expandCard(card) {
  const fn = EXPAND[card?.type];
  if (!fn) return { scripts: [], variables: [] };
  const f = cardFields(card);
  const list = fn(f).filter(Boolean);
  const gid = Math.random().toString(36).slice(2, 9);
  const keep = JSON.stringify({ type: card.type, fields: f });
  const scripts = list.map((s, i) => {
    const out = { ...s, data: `${CARD_TAG}${scriptSig(s)}|${gid}|${list.length}|${keep}` };
    const c = s.icons?.comment;
    if (i === 0 && c) out.icons = { ...s.icons, comment: { ...c, text: c.text + CLOSE_TIP, height: (c.height || 90) + 50 } };
    return out;
  });
  const variables = new Set();
  const walk = (o) => {
    if (!o || typeof o !== 'object') return;
    if (o.fields?.VAR?.name) variables.add(o.fields.VAR.name);
    Object.values(o).forEach(walk);
  };
  scripts.forEach(walk);
  return { scripts, variables: [...variables] };
}

/** Altura aproximada de un programa (para acomodarlos sin que se encimen antes de dibujarlos). */
function roughHeight(b) {
  if (!b) return 0;
  let h = 48;
  for (const [k, inp] of Object.entries(b.inputs || {})) if ((k === 'DO' || k === 'ELSE') && inp.block) h += roughHeight(inp.block) + 24;
  return h + (b.next ? roughHeight(b.next.block) : 0);
}

/**
 * Abre todas las tarjetas de un estado de Blockly (el de un objeto). Devuelve el estado nuevo
 * y las variables que hay que agregar al proyecto. Los programas que no son tarjetas quedan igual.
 */
export function expandState(state) {
  const tops = state?.blocks?.blocks || [];
  if (!tops.some((b) => isCard(b.type))) return { state, variables: [] };
  const out = [], vars = new Set();
  let y = 20;
  for (const b of tops) {
    const list = isCard(b.type) ? expandCard(b) : { scripts: [b], variables: [] };
    list.variables.forEach((v) => vars.add(v));
    for (const s of list.scripts) {
      out.push({ ...s, x: 20, y });
      y += roughHeight(s) + 40;
    }
  }
  return { state: { ...state, blocks: { ...state.blocks, blocks: out } }, variables: [...vars] };
}

/** Abre las tarjetas de una lista de objetos. Devuelve { sprites, variables }. */
export function expandSprites(sprites) {
  const vars = new Set();
  const out = sprites.map((s) => {
    if (!s.blocks) return s;
    const r = expandState(s.blocks);
    r.variables.forEach((v) => vars.add(v));
    return r.state === s.blocks ? s : { ...s, blocks: r.state };
  });
  return { sprites: out, variables: [...vars] };
}

/** Un proyecto entero (todos los niveles) con las tarjetas abiertas. */
export function expandProject(p) {
  const vars = new Set(p.variables || []);
  const a = expandSprites(p.sprites);
  a.variables.forEach((v) => vars.add(v));
  const levels = p.levels?.map((l) => {
    const r = expandSprites(l.sprites);
    r.variables.forEach((v) => vars.add(v));
    return { ...l, sprites: r.sprites };
  });
  return { ...p, sprites: a.sprites, ...(levels ? { levels } : {}), variables: [...vars] };
}


/** Constructores de JSON de bloques (los usan también los desafíos). */
export const build = { blk, n, t, rn, rb, stmt, seq, cmp, ifThen, ifElse, forever, repeat, wait, sound, addScore, vanish, sayFor, onFlag, onClone, onHit, onStart, hat };
