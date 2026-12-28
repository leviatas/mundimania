// Definición de todos los bloques de Mundimanía en un mini-DSL.
// Cada bloque declara su forma, sus argumentos y el código JS que genera.
// REGLA DE SEGURIDAD: los valores de campos (texto, desplegables) SIEMPRE se
// insertan con JSON.stringify, nunca crudos: los proyectos de la galería son públicos.
import { Order } from 'blockly/javascript';
import { spriteOptions, doorDestOptions, KEY_OPTIONS, BACKGROUNDS, SOUNDS, NOTES, COLORS } from './registry.js';

export const CATEGORIES = [
  { id: 'events', icon: '⚡', name: 'Eventos', short: 'Eventos', colour: '#FFBF00' },
  { id: 'motion', icon: '🏃', name: 'Movimiento', short: 'Mover', colour: '#4C97FF' },
  { id: 'looks', icon: '🎨', name: 'Apariencia', short: 'Aspecto', colour: '#9966FF' },
  { id: 'sound', icon: '🎵', name: 'Sonido', short: 'Sonido', colour: '#CF63CF' },
  { id: 'control', icon: '🔁', name: 'Control', short: 'Control', colour: '#FFAB19' },
  { id: 'sensing', icon: '👀', name: 'Sensores', short: 'Sentir', colour: '#5CB1D6' },
  { id: 'operators', icon: '➗', name: 'Operadores', short: 'Operar', colour: '#59C059' },
  { id: 'physics', icon: '🪐', name: 'Física', short: 'Física', colour: '#FF6680' },
  { id: 'effects', icon: '✨', name: 'Efectos', short: 'Efectos', colour: '#0FBDA8' },
  { id: 'game', icon: '🎮', name: 'Juego', short: 'Juego', colour: '#E0533D' },
];

// --- argumentos -------------------------------------------------------------
const N = (name, def = 0) => ({ type: 'input_value', name, _shadow: { type: 'math_number', fields: { NUM: def } } });
const T = (name, def = '') => ({ type: 'input_value', name, _shadow: { type: 'text', fields: { TEXT: def } } });
const BOOL = (name) => ({ type: 'input_value', name, check: 'Boolean' });
const D = (name, options) => ({ type: 'field_dropdown', name, options });
const STMT = (name = 'DO') => ({ type: 'input_statement', name });

// --- helpers de generación ----------------------------------------------------
const val = (b, g, name, dflt = '0') => g.valueToCode(b, name, Order.NONE) || dflt;
const num = (b, g, name) => `E.n(${val(b, g, name)})`;
const str = (b, g, name) => `E.s(${val(b, g, name, '""')})`;
const bool = (b, g, name) => `!!(${val(b, g, name, 'false')})`;
const fld = (b, name) => JSON.stringify(String(b.getFieldValue(name) ?? ''));
const body = (b, g, name = 'DO') => g.statementToCode(b, name);
const call = (code) => [code, Order.FUNCTION_CALL];

function hat(b, g, eventCode) {
  const next = b.getNextBlock();
  const code = next ? g.blockToCode(next) : '';
  return `E.on(${eventCode}, async (s) => {\n${g.prefixLines(code || '', g.INDENT)}});\n`;
}
const loopTail = '  await s.frame();\n';

// --- bloques -----------------------------------------------------------------
// kind: hat | stmt | cap (sin bloque debajo) | num | str | bool | any
export const BLOCKS = [
  // ===== Eventos =====
  { type: 'ev_flag', cat: 'events', kind: 'hat', msg: 'al hacer clic en ▶️',
    gen: (b, g) => hat(b, g, '"flag"') },
  { type: 'ev_key', cat: 'events', kind: 'hat', msg: 'al presionar tecla %1', args: [D('KEY', KEY_OPTIONS)],
    gen: (b, g) => hat(b, g, JSON.stringify('key:' + b.getFieldValue('KEY'))) },
  { type: 'ev_tap', cat: 'events', kind: 'hat', msg: 'al tocar este objeto 👆',
    gen: (b, g) => hat(b, g, '"tap"') },
  { type: 'ev_stage_tap', cat: 'events', kind: 'hat', msg: 'al tocar el escenario',
    gen: (b, g) => hat(b, g, '"stagetap"') },
  { type: 'ev_start', cat: 'events', kind: 'hat', msg: 'al empezar ▶️ (yo y cada copia mía 👯)',
    gen: (b, g) => {
      const next = b.getNextBlock();
      const code = next ? g.blockToCode(next) : '';
      return `{\nconst __f = async (s) => {\n${g.prefixLines(code || '', g.INDENT)}};\nE.on("flag", __f);\nE.on("clone", __f);\n}\n`;
    } },
  { type: 'ev_hit', cat: 'events', kind: 'hat', msg: 'al chocar con %1 💥', args: [D('TARGET', spriteOptions([['el borde', '_edge_'], ['💨 un disparo', '_shot_']]))],
    gen: (b, g) => hat(b, g, JSON.stringify('hit:' + b.getFieldValue('TARGET'))) },
  { type: 'ev_receive', cat: 'events', kind: 'hat', msg: 'al recibir mensaje %1',
    args: [{ type: 'field_input', name: 'MSG', text: 'mensaje1' }],
    gen: (b, g) => hat(b, g, JSON.stringify('msg:' + b.getFieldValue('MSG'))) },
  { type: 'ev_clone_start', cat: 'events', kind: 'hat', msg: 'al comenzar como clon 👯',
    gen: (b, g) => hat(b, g, '"clone"') },
  { type: 'ev_broadcast', cat: 'events', kind: 'stmt', msg: 'enviar mensaje %1',
    args: [{ type: 'field_input', name: 'MSG', text: 'mensaje1' }],
    gen: (b) => `E.broadcast(${fld(b, 'MSG')});\n` },

  // ===== Movimiento =====
  { type: 'mo_move', cat: 'motion', kind: 'stmt', msg: 'mover %1 pasos', args: [N('STEPS', 10)],
    gen: (b, g) => `s.move(${num(b, g, 'STEPS')});\n` },
  { type: 'mo_turn_right', cat: 'motion', kind: 'stmt', msg: 'girar ↻ %1 grados', args: [N('DEG', 15)],
    gen: (b, g) => `s.turn(${num(b, g, 'DEG')});\n` },
  { type: 'mo_turn_left', cat: 'motion', kind: 'stmt', msg: 'girar ↺ %1 grados', args: [N('DEG', 15)],
    gen: (b, g) => `s.turn(-${num(b, g, 'DEG')});\n` },
  { type: 'mo_goto', cat: 'motion', kind: 'stmt', msg: 'ir a x: %1 y: %2', args: [N('X', 0), N('Y', 0)],
    gen: (b, g) => `s.goto(${num(b, g, 'X')}, ${num(b, g, 'Y')});\n` },
  { type: 'mo_goto_target', cat: 'motion', kind: 'stmt', msg: 'ir a %1',
    args: [D('TARGET', spriteOptions([['🎲 lugar al azar', '_random_'], ['👆 dedo / mouse', '_pointer_']]))],
    gen: (b) => `s.gotoTarget(${fld(b, 'TARGET')});\n` },
  { type: 'mo_glide', cat: 'motion', kind: 'stmt', msg: 'deslizar en %1 seg a x: %2 y: %3', args: [N('SECS', 1), N('X', 0), N('Y', 0)],
    gen: (b, g) => `await s.glide(${num(b, g, 'SECS')}, ${num(b, g, 'X')}, ${num(b, g, 'Y')});\n` },
  { type: 'mo_point_dir', cat: 'motion', kind: 'stmt', msg: 'apuntar en dirección %1', args: [N('DIR', 90)],
    gen: (b, g) => `s.dir = E.wrapDir(${num(b, g, 'DIR')});\n` },
  { type: 'mo_point_towards', cat: 'motion', kind: 'stmt', msg: 'apuntar hacia %1',
    args: [D('TARGET', spriteOptions([['👆 dedo / mouse', '_pointer_']]))],
    gen: (b) => `s.pointTowards(${fld(b, 'TARGET')});\n` },
  { type: 'mo_change_x', cat: 'motion', kind: 'stmt', msg: 'sumar %1 a x', args: [N('V', 10)],
    gen: (b, g) => `s.x += ${num(b, g, 'V')};\n` },
  { type: 'mo_set_x', cat: 'motion', kind: 'stmt', msg: 'fijar x a %1', args: [N('V', 0)],
    gen: (b, g) => `s.x = ${num(b, g, 'V')};\n` },
  { type: 'mo_change_y', cat: 'motion', kind: 'stmt', msg: 'sumar %1 a y', args: [N('V', 10)],
    gen: (b, g) => `s.y += ${num(b, g, 'V')};\n` },
  { type: 'mo_set_y', cat: 'motion', kind: 'stmt', msg: 'fijar y a %1', args: [N('V', 0)],
    gen: (b, g) => `s.y = ${num(b, g, 'V')};\n` },
  { type: 'mo_bounce', cat: 'motion', kind: 'stmt', msg: 'rebotar si toca un borde',
    gen: () => `s.bounceOnEdge();\n` },
  { type: 'mo_keep_inside', cat: 'motion', kind: 'stmt', msg: 'no salir del escenario',
    gen: () => `s.keepInside();\n` },
  { type: 'mo_walk_xy', cat: 'motion', kind: 'stmt', msg: 'caminar x: %1 y: %2 sin atravesar paredes 🧱', args: [N('X', 6), N('Y', 0)],
    gen: (b, g) => `E.ez.walk(s, ${num(b, g, 'X')}, ${num(b, g, 'Y')});\n` },
  { type: 'mo_walk', cat: 'motion', kind: 'stmt', msg: 'caminar %1 pasos hacia donde miro 🧱', args: [N('STEPS', 3)],
    gen: (b, g) => `E.ez.walkFwd(s, ${num(b, g, 'STEPS')});\n` },
  { type: 'mo_turn_around', cat: 'motion', kind: 'stmt', msg: 'dar media vuelta ↩️',
    gen: () => `s.dir = E.wrapDir(s.dir + 180);\n` },
  { type: 'mo_approach', cat: 'motion', kind: 'stmt', msg: 'acercarme a %1 de a %2 pasos %3',
    args: [D('TARGET', spriteOptions([['👆 dedo / mouse', '_pointer_']])), N('V', 2),
      D('WALLS', [['👻 atravesando paredes', 'pass'], ['🧱 sin atravesar paredes', 'block']])],
    gen: (b, g) => `E.ez.approach(s, ${fld(b, 'TARGET')}, ${num(b, g, 'V')}, ${fld(b, 'WALLS')});\n` },
  { type: 'mo_wander', cat: 'motion', kind: 'stmt', msg: 'pasear un paso de %1 🦋', args: [N('V', 3)],
    gen: (b, g) => `E.ez.wanderStep(s, ${num(b, g, 'V')});\n` },
  { type: 'mo_teleport_to', cat: 'motion', kind: 'stmt', msg: 'teletransportarme a %1 🌀',
    args: [D('DEST', spriteOptions([['✨ un lugar al azar', '_random_']]))],
    gen: (b) => `E.ez.teleportTo(s, ${fld(b, 'DEST')});\n` },
  { type: 'mo_teleport_xy', cat: 'motion', kind: 'stmt', msg: 'teletransportarme a x: %1 y: %2 🌀', args: [N('X', 0), N('Y', 0)],
    gen: (b, g) => `E.ez.teleportTo(s, "_xy_", ${num(b, g, 'X')}, ${num(b, g, 'Y')});\n` },
  { type: 'mo_place', cat: 'motion', kind: 'stmt', msg: 'aparecer en un lugar al azar %1',
    args: [D('WHERE', [['en cualquier lugar', 'random'], ['arriba', 'top'], ['a la derecha', 'right']])],
    gen: (b) => `E.ez.place(s, ${fld(b, 'WHERE')});\n` },
  { type: 'mo_reenter', cat: 'motion', kind: 'stmt', msg: 'volver a entrar por %1',
    args: [D('SIDE', [['⬆️ arriba', 'top'], ['➡️ la derecha', 'right']])],
    gen: (b) => `E.ez.reenter(s, ${fld(b, 'SIDE')});\n` },
  { type: 'mo_go_home', cat: 'motion', kind: 'stmt', msg: 'volver a donde empecé 🏠',
    gen: () => `E.ez.goHome(s);\n` },
  { type: 'mo_teleport', cat: 'motion', kind: 'stmt', msg: 'teletransportarme a un lugar libre ✨',
    gen: () => `E.ez.teleport(s);\n` },
  { type: 'mo_rotation', cat: 'motion', kind: 'stmt', msg: 'estilo de giro %1',
    args: [D('STYLE', [['izquierda-derecha', 'lr'], ['girar todo', 'all'], ['no girar', 'none']])],
    gen: (b) => `s.setRotation(${fld(b, 'STYLE')});\n` },
  { type: 'mo_x', cat: 'motion', kind: 'num', msg: 'posición x', gen: () => ['s.x', Order.MEMBER] },
  { type: 'mo_y', cat: 'motion', kind: 'num', msg: 'posición y', gen: () => ['s.y', Order.MEMBER] },
  { type: 'mo_dir', cat: 'motion', kind: 'num', msg: 'dirección', gen: () => ['s.dir', Order.MEMBER] },

  // ===== Apariencia =====
  { type: 'lo_say', cat: 'looks', kind: 'stmt', msg: 'decir %1', args: [T('TEXT', '¡Hola!')],
    gen: (b, g) => `s.say(${str(b, g, 'TEXT')});\n` },
  { type: 'lo_say_secs', cat: 'looks', kind: 'stmt', msg: 'decir %1 durante %2 seg', args: [T('TEXT', '¡Hola!'), N('SECS', 2)],
    gen: (b, g) => `await s.sayFor(${str(b, g, 'TEXT')}, ${num(b, g, 'SECS')});\n` },
  { type: 'lo_think', cat: 'looks', kind: 'stmt', msg: 'pensar %1', args: [T('TEXT', 'Mmm...')],
    gen: (b, g) => `s.say(${str(b, g, 'TEXT')}, true);\n` },
  { type: 'lo_costume_set', cat: 'looks', kind: 'stmt', msg: 'cambiar disfraz a %1', args: [T('EMOJI', '😺')],
    gen: (b, g) => `s.setCostume(${str(b, g, 'EMOJI')});\n` },
  { type: 'lo_costume_next', cat: 'looks', kind: 'stmt', msg: 'siguiente disfraz',
    gen: () => `s.nextCostume();\n` },
  { type: 'lo_size_change', cat: 'looks', kind: 'stmt', msg: 'cambiar tamaño en %1', args: [N('V', 10)],
    gen: (b, g) => `s.size = Math.max(5, s.size + ${num(b, g, 'V')});\n` },
  { type: 'lo_size_set', cat: 'looks', kind: 'stmt', msg: 'fijar tamaño a %1 %', args: [N('V', 100)],
    gen: (b, g) => `s.size = Math.max(5, ${num(b, g, 'V')});\n` },
  { type: 'lo_body', cat: 'looks', kind: 'stmt', msg: 'cuerpo %1',
    args: [D('MODE', [['🧍 automático', 'auto'], ['✅ mostrar', 'on'], ['🚫 ocultar', 'off']])],
    gen: (b) => `s.setBody(${fld(b, 'MODE')});\n` },
  { type: 'lo_show', cat: 'looks', kind: 'stmt', msg: 'mostrar', gen: () => `s.visible = true;\n` },
  { type: 'lo_vanish', cat: 'looks', kind: 'stmt', msg: 'desaparecer 💨', gen: () => `await E.ez.vanish(s);\n` },
  { type: 'lo_hide', cat: 'looks', kind: 'stmt', msg: 'esconder', gen: () => `s.visible = false;\n` },
  { type: 'lo_effect', cat: 'looks', kind: 'stmt', msg: 'fijar efecto %1 a %2',
    args: [D('FX', [['🌈 color', 'color'], ['👻 fantasma', 'ghost'], ['☀️ brillo', 'brightness']]), N('V', 50)],
    gen: (b, g) => `s.setEffect(${fld(b, 'FX')}, ${num(b, g, 'V')});\n` },
  { type: 'lo_effect_change', cat: 'looks', kind: 'stmt', msg: 'sumar al efecto %1 %2',
    args: [D('FX', [['🌈 color', 'color'], ['👻 fantasma', 'ghost'], ['☀️ brillo', 'brightness']]), N('V', 10)],
    gen: (b, g) => `s.changeEffect(${fld(b, 'FX')}, ${num(b, g, 'V')});\n` },
  { type: 'lo_clear_effects', cat: 'looks', kind: 'stmt', msg: 'quitar efectos',
    gen: () => `s.clearEffects();\n` },
  { type: 'lo_front', cat: 'looks', kind: 'stmt', msg: 'ir al frente', gen: () => `E.toFront(s);\n` },
  { type: 'lo_back', cat: 'looks', kind: 'stmt', msg: 'ir al fondo', gen: () => `E.toBack(s);\n` },
  { type: 'lo_bg', cat: 'looks', kind: 'stmt', msg: 'cambiar fondo a %1', args: [D('BG', BACKGROUNDS)],
    gen: (b) => `E.setBackground(${fld(b, 'BG')});\n` },
  { type: 'lo_size', cat: 'looks', kind: 'num', msg: 'tamaño', gen: () => ['s.size', Order.MEMBER] },

  // ===== Sonido =====
  { type: 'so_play', cat: 'sound', kind: 'stmt', msg: 'tocar sonido %1', args: [D('SND', SOUNDS)],
    gen: (b) => `E.sound(${fld(b, 'SND')});\n` },
  { type: 'so_note', cat: 'sound', kind: 'stmt', msg: 'tocar nota %1 durante %2 seg', args: [D('NOTE', NOTES), N('SECS', 0.3)],
    gen: (b, g) => `await s.note(E.n(${fld(b, 'NOTE')}), ${num(b, g, 'SECS')});\n` },
  { type: 'so_instrument', cat: 'sound', kind: 'stmt', msg: 'instrumento %1',
    args: [D('INST', [['🎹 piano', 'triangle'], ['🎮 videojuego', 'square'], ['🎻 suave', 'sine'], ['🎸 eléctrico', 'sawtooth']])],
    gen: (b) => `s.instrument = ${fld(b, 'INST')};\n` },
  { type: 'so_speak', cat: 'sound', kind: 'stmt', msg: 'hablar en voz alta %1 🗣️', args: [T('TEXT', '¡Hola!')],
    gen: (b, g) => `E.speak(${str(b, g, 'TEXT')});\n` },
  { type: 'so_volume', cat: 'sound', kind: 'stmt', msg: 'fijar volumen a %1 %', args: [N('V', 100)],
    gen: (b, g) => `E.setVolume(${num(b, g, 'V')});\n` },

  // ===== Control =====
  { type: 'ct_wait', cat: 'control', kind: 'stmt', msg: 'esperar %1 seg', args: [N('SECS', 1)],
    gen: (b, g) => `await s.wait(${num(b, g, 'SECS')});\n` },
  { type: 'ct_forever', cat: 'control', kind: 'cap', msg: 'por siempre %1 %2', args: [{ type: 'input_dummy' }, STMT()],
    gen: (b, g) => `while (true) {\n${body(b, g)}${loopTail}}\n` },
  { type: 'ct_repeat', cat: 'control', kind: 'stmt', msg: 'repetir %1 veces %2 %3', args: [N('TIMES', 10), { type: 'input_dummy' }, STMT()],
    gen: (b, g) => `for (let __i = ${num(b, g, 'TIMES')}; __i > 0; __i--) {\n${body(b, g)}${loopTail}}\n` },
  { type: 'ct_for', cat: 'control', kind: 'stmt', msg: 'contar con %1 desde %2 hasta %3 %4 %5',
    args: [{ type: 'field_variable', name: 'VAR', variable: 'número' }, N('FROM', 1), N('TO', 10), { type: 'input_dummy' }, STMT()],
    gen: (b, g) => {
      const k = JSON.stringify(b.getField('VAR').getText());
      // cuenta para arriba o para abajo, de a 1 (como "para" / for)
      return `{\nconst __a = Math.round(${num(b, g, 'FROM')}), __b = Math.round(${num(b, g, 'TO')}), __d = __a <= __b ? 1 : -1;\n`
        + `for (let __n = __a; __d > 0 ? __n <= __b : __n >= __b; __n += __d) {\nV[${k}] = __n;\n${body(b, g)}${loopTail}}\n}\n`;
    } },
  { type: 'ct_while', cat: 'control', kind: 'stmt', msg: 'repetir mientras %1 %2 %3', args: [BOOL('COND'), { type: 'input_dummy' }, STMT()],
    gen: (b, g) => `while (${bool(b, g, 'COND')}) {\n${body(b, g)}${loopTail}}\n` },
  { type: 'ct_repeat_until', cat: 'control', kind: 'stmt', msg: 'repetir hasta que %1 %2 %3', args: [BOOL('COND'), { type: 'input_dummy' }, STMT()],
    gen: (b, g) => `while (!(${bool(b, g, 'COND')})) {\n${body(b, g)}${loopTail}}\n` },
  { type: 'ct_if', cat: 'control', kind: 'stmt', msg: 'si %1 entonces %2 %3', args: [BOOL('COND'), { type: 'input_dummy' }, STMT()],
    gen: (b, g) => `if (${bool(b, g, 'COND')}) {\n${body(b, g)}}\n` },
  { type: 'ct_if_else', cat: 'control', kind: 'stmt', msg: 'si %1 entonces %2 %3 si no %4',
    args: [BOOL('COND'), { type: 'input_dummy' }, STMT(), STMT('ELSE')],
    gen: (b, g) => `if (${bool(b, g, 'COND')}) {\n${body(b, g)}} else {\n${body(b, g, 'ELSE')}}\n` },
  { type: 'ct_wait_until', cat: 'control', kind: 'stmt', msg: 'esperar hasta que %1', args: [BOOL('COND')],
    gen: (b, g) => `while (!(${bool(b, g, 'COND')})) await s.frame();\n` },
  { type: 'ct_stop_all', cat: 'control', kind: 'cap', msg: 'detener todo 🛑', gen: () => `E.stopAll();\nawait s.frame();\n` },
  { type: 'ct_stop_script', cat: 'control', kind: 'cap', msg: 'detener este programa', gen: () => `return;\n` },
  { type: 'ct_clone', cat: 'control', kind: 'stmt', msg: 'crear clon de %1',
    args: [D('TARGET', spriteOptions([['🪞 mí mismo', '_self_']]))],
    gen: (b) => `s.clone(${fld(b, 'TARGET')});\n` },
  { type: 'ct_delete_clone', cat: 'control', kind: 'cap', msg: 'borrar este clon',
    gen: () => `await s.deleteClone();\n` },
  { type: 'ct_is_clone', cat: 'control', kind: 'bool', msg: '¿soy una copia? 👯', gen: () => ['s.isClone', Order.MEMBER] },
  { type: 'ct_tell', cat: 'control', kind: 'stmt', msg: '👉 que %1 (el que estoy tocando) haga: %2 %3',
    args: [D('TARGET', spriteOptions()), { type: 'input_dummy' }, STMT()],
    gen: (b, g) => `await E.ez.as(s, ${fld(b, 'TARGET')}, async (s) => {\n${body(b, g)}});\n` },

  // ===== Sensores =====
  { type: 'se_touching', cat: 'sensing', kind: 'bool', msg: '¿tocando %1?',
    args: [D('TARGET', spriteOptions([['el borde', '_edge_'], ['👆 dedo / mouse', '_pointer_']]))],
    gen: (b) => call(`s.touching(${fld(b, 'TARGET')})`) },
  { type: 'se_key', cat: 'sensing', kind: 'bool', msg: '¿tecla %1 presionada?', args: [D('KEY', KEY_OPTIONS)],
    gen: (b) => call(`E.keyDown(${fld(b, 'KEY')}, s)`) },
  { type: 'se_blocked', cat: 'sensing', kind: 'bool', msg: '¿me choqué con una pared o el borde? 🧱', gen: () => call('E.ez.blocked(s)') },
  { type: 'se_out', cat: 'sensing', kind: 'bool', msg: '¿me fui de la pantalla por %1?',
    args: [D('SIDE', [['⬇️ abajo', 'bottom'], ['⬅️ la izquierda', 'left']])],
    gen: (b) => call(`E.ez.outOf(s, ${fld(b, 'SIDE')})`) },
  { type: 'se_safe', cat: 'sensing', kind: 'bool', msg: '¿estoy parpadeando? ✨', gen: () => call('E.ez.safe(s)') },
  { type: 'se_pointer_down', cat: 'sensing', kind: 'bool', msg: '¿dedo / mouse presionado?',
    gen: () => ['E.pointer.down', Order.MEMBER] },
  { type: 'se_pointer_x', cat: 'sensing', kind: 'num', msg: 'x del dedo / mouse', gen: () => ['E.pointer.x', Order.MEMBER] },
  { type: 'se_pointer_y', cat: 'sensing', kind: 'num', msg: 'y del dedo / mouse', gen: () => ['E.pointer.y', Order.MEMBER] },
  { type: 'se_distance', cat: 'sensing', kind: 'num', msg: 'distancia a %1',
    args: [D('TARGET', spriteOptions([['👆 dedo / mouse', '_pointer_']]))],
    gen: (b) => call(`s.distanceTo(${fld(b, 'TARGET')})`) },
  { type: 'se_timer', cat: 'sensing', kind: 'num', msg: '⏱️ cronómetro', gen: () => call('E.timer()') },
  { type: 'se_reset_timer', cat: 'sensing', kind: 'stmt', msg: 'reiniciar cronómetro', gen: () => `E.resetTimer();\n` },
  { type: 'se_ask', cat: 'sensing', kind: 'stmt', msg: 'preguntar %1 y esperar', args: [T('Q', '¿Cómo te llamás?')],
    gen: (b, g) => `await s.ask(${str(b, g, 'Q')});\n` },
  { type: 'se_answer', cat: 'sensing', kind: 'str', msg: 'respuesta', gen: () => ['E.answer', Order.MEMBER] },
  { type: 'se_ask_topic', cat: 'sensing', kind: 'stmt', msg: 'preguntar una cuenta de %1 y esperar',
    args: [D('TOPIC', [['➕ sumas', 'sum'], ['➖ restas', 'sub'], ['✖️ tablas', 'mul'], ['➗ divisiones', 'div'], ['🔢 qué número sigue', 'next'],
      ['✌️ el doble', 'double'], ['🔤 cómo se escribe', 'spell'], ['🍎 contar', 'count']])],
    gen: (b) => `await E.ez.askTopic(s, ${fld(b, 'TOPIC')});\n` },
  { type: 'se_ask_custom', cat: 'sensing', kind: 'stmt', msg: 'preguntar %1 (la respuesta es %2) y esperar',
    args: [T('Q', '¿Cuál es la capital de Argentina?'), T('A', 'Buenos Aires')],
    gen: (b, g) => `await E.ez.askCustom(s, ${str(b, g, 'Q')}, ${str(b, g, 'A')});\n` },
  { type: 'se_right', cat: 'sensing', kind: 'bool', msg: '¿respondió bien? ✅', gen: () => call('E.ez.right()') },
  { type: 'se_expected', cat: 'sensing', kind: 'str', msg: 'respuesta correcta', gen: () => call('E.ez.expected()') },
  { type: 'se_count', cat: 'sensing', kind: 'num', msg: 'cantidad de clones de %1',
    args: [D('TARGET', spriteOptions([['🪞 mí mismo', '_self_']]))],
    gen: (b) => call(`E.countOf(${fld(b, 'TARGET')}, s)`) },
  { type: 'se_tilt', cat: 'sensing', kind: 'num', msg: 'inclinación del dispositivo %1 📱',
    args: [D('AXIS', [['izquierda-derecha', 'x'], ['adelante-atrás', 'y']])],
    gen: (b) => call(`E.tilt(${fld(b, 'AXIS')})`) },

  // ===== Operadores =====
  { type: 'op_math', cat: 'operators', kind: 'num', msg: '%1 %2 %3', inline: true,
    args: [N('A', 0), D('OP', [['+', 'add'], ['-', 'sub'], ['×', 'mul'], ['÷', 'div'], ['resto', 'mod']]), N('B', 0)],
    gen: (b, g) => call(`E.math(${fld(b, 'OP')}, ${num(b, g, 'A')}, ${num(b, g, 'B')})`) },
  { type: 'op_random', cat: 'operators', kind: 'num', msg: 'número al azar entre %1 y %2', inline: true, args: [N('A', 1), N('B', 10)],
    gen: (b, g) => call(`E.random(${num(b, g, 'A')}, ${num(b, g, 'B')})`) },
  { type: 'op_compare', cat: 'operators', kind: 'bool', msg: '%1 %2 %3', inline: true,
    args: [N('A', 0), D('OP', [['<', 'lt'], ['=', 'eq'], ['>', 'gt'], ['≠', 'ne'], ['≥', 'ge'], ['≤', 'le']]), N('B', 50)],
    gen: (b, g) => call(`E.cmp(${fld(b, 'OP')}, ${val(b, g, 'A', '0')}, ${val(b, g, 'B', '0')})`) },
  { type: 'op_and', cat: 'operators', kind: 'bool', msg: '%1 y %2', inline: true, args: [BOOL('A'), BOOL('B')],
    gen: (b, g) => [`(${bool(b, g, 'A')} && ${bool(b, g, 'B')})`, Order.ATOMIC] },
  { type: 'op_or', cat: 'operators', kind: 'bool', msg: '%1 o %2', inline: true, args: [BOOL('A'), BOOL('B')],
    gen: (b, g) => [`(${bool(b, g, 'A')} || ${bool(b, g, 'B')})`, Order.ATOMIC] },
  { type: 'op_not', cat: 'operators', kind: 'bool', msg: 'no %1', inline: true, args: [BOOL('A')],
    gen: (b, g) => [`(!${bool(b, g, 'A')})`, Order.ATOMIC] },
  { type: 'op_join', cat: 'operators', kind: 'str', msg: 'unir %1 %2', inline: true, args: [T('A', 'hola '), T('B', 'mundo')],
    gen: (b, g) => [`(${str(b, g, 'A')} + ${str(b, g, 'B')})`, Order.ATOMIC] },
  { type: 'op_round', cat: 'operators', kind: 'num', msg: 'redondear %1', inline: true, args: [N('A', 0)],
    gen: (b, g) => call(`Math.round(${num(b, g, 'A')})`) },
  { type: 'op_fn', cat: 'operators', kind: 'num', msg: '%1 de %2', inline: true,
    args: [D('FN', [['valor absoluto', 'abs'], ['raíz cuadrada', 'sqrt'], ['seno', 'sin'], ['coseno', 'cos'], ['piso', 'floor'], ['techo', 'ceil']]), N('A', 9)],
    gen: (b, g) => call(`E.fn(${fld(b, 'FN')}, ${num(b, g, 'A')})`) },
  { type: 'op_bool', cat: 'operators', kind: 'bool', msg: '%1', inline: true, args: [D('V', [['verdadero', 'true'], ['falso', 'false']])],
    gen: (b) => [b.getFieldValue('V') === 'true' ? 'true' : 'false', Order.ATOMIC] },

  // ===== Física =====
  { type: 'ph_enable', cat: 'physics', kind: 'stmt', msg: 'activar física con gravedad %1', args: [N('G', 1)],
    gen: (b, g) => `s.enablePhysics(${num(b, g, 'G')});\n` },
  { type: 'ph_disable', cat: 'physics', kind: 'stmt', msg: 'desactivar física', gen: () => `s.physics = false;\n` },
  { type: 'ph_jump', cat: 'physics', kind: 'stmt', msg: 'saltar con fuerza %1 🦘', args: [N('F', 15)],
    gen: (b, g) => `s.jump(${num(b, g, 'F')});\n` },
  { type: 'ph_set_vel', cat: 'physics', kind: 'stmt', msg: 'fijar velocidad x: %1 y: %2', args: [N('X', 5), N('Y', 0)],
    gen: (b, g) => `s.vx = ${num(b, g, 'X')}; s.vy = ${num(b, g, 'Y')};\n` },
  { type: 'ph_set_vx', cat: 'physics', kind: 'stmt', msg: 'fijar velocidad x a %1', args: [N('X', 5)],
    gen: (b, g) => `s.vx = ${num(b, g, 'X')};\n` },
  { type: 'ph_change_vel', cat: 'physics', kind: 'stmt', msg: 'empujar x: %1 y: %2', args: [N('X', 1), N('Y', 0)],
    gen: (b, g) => `s.vx += ${num(b, g, 'X')}; s.vy += ${num(b, g, 'Y')};\n` },
  { type: 'ph_bounce', cat: 'physics', kind: 'stmt', msg: 'rebote %1 %', args: [N('V', 50)],
    gen: (b, g) => `s.bounciness = Math.max(0, Math.min(1, ${num(b, g, 'V')} / 100));\n` },
  { type: 'ph_friction', cat: 'physics', kind: 'stmt', msg: 'fricción %1 %', args: [N('V', 20)],
    gen: (b, g) => `s.friction = Math.max(0, Math.min(1, ${num(b, g, 'V')} / 100));\n` },
  { type: 'ph_solid', cat: 'physics', kind: 'stmt', msg: 'ser plataforma sólida %1',
    args: [D('ON', [['sí', 'true'], ['no', 'false']])],
    gen: (b) => `s.solid = ${b.getFieldValue('ON') === 'true'};\n` },
  { type: 'ph_pushable', cat: 'physics', kind: 'stmt', msg: 'se me puede empujar %1',
    args: [D('V', [['sí', 'yes'], ['no', 'no']])],
    gen: (b) => `s.pushable = ${fld(b, 'V')} === 'yes'; if (s.pushable) s.solid = true;\n` },
  { type: 'ph_walk', cat: 'physics', kind: 'stmt', msg: 'caminar con velocidad %1 (con física)', args: [N('V', 5)],
    gen: (b, g) => `E.ez.walkPhys(s, ${num(b, g, 'V')});\n` },
  { type: 'ph_hop', cat: 'physics', kind: 'stmt', msg: 'dar un saltito 🦘', gen: () => `await E.ez.hop(s, 14);\n` },
  { type: 'ph_launch', cat: 'physics', kind: 'stmt', msg: 'salir disparado para arriba con fuerza %1 🚀', args: [N('F', 24)],
    gen: (b, g) => `E.ez.launch(s, ${num(b, g, 'F')});\n` },
  { type: 'ph_knockback', cat: 'physics', kind: 'stmt', msg: 'salir rebotado para atrás 💥', gen: () => `E.ez.knockback(s);\n` },
  { type: 'ph_wall', cat: 'physics', kind: 'stmt', msg: 'ser pared: nadie me atraviesa 🧱',
    gen: () => `s.wall = true; s.solid = true;\n` },
  { type: 'ph_slippery', cat: 'physics', kind: 'stmt', msg: 'ser resbaloso como hielo 🧊 %1',
    args: [D('ON', [['sí', 'true'], ['no', 'false']])],
    gen: (b) => `s.slippery = ${b.getFieldValue('ON') === 'true'};\n` },
  { type: 'ph_on_ground', cat: 'physics', kind: 'bool', msg: '¿en el suelo?', gen: () => ['s.onGround', Order.MEMBER] },
  { type: 'ph_vx', cat: 'physics', kind: 'num', msg: 'velocidad x', gen: () => ['s.vx', Order.MEMBER] },
  { type: 'ph_vy', cat: 'physics', kind: 'num', msg: 'velocidad y', gen: () => ['s.vy', Order.MEMBER] },

  // ===== Efectos =====
  { type: 'fx_explode', cat: 'effects', kind: 'stmt', msg: 'explosión de partículas %1', args: [T('EMOJI', '✨')],
    gen: (b, g) => `E.explode(s, ${str(b, g, 'EMOJI')});\n` },
  { type: 'fx_confetti', cat: 'effects', kind: 'stmt', msg: 'lanzar confeti 🎉', gen: () => `E.confetti();\n` },
  { type: 'fx_shake', cat: 'effects', kind: 'stmt', msg: 'sacudir pantalla %1', args: [N('V', 10)],
    gen: (b, g) => `E.shake(${num(b, g, 'V')});\n` },
  { type: 'fx_trail', cat: 'effects', kind: 'stmt', msg: 'dejar rastro %1 color %2',
    args: [D('ON', [['sí', 'true'], ['no', 'false']]), D('COLOR', COLORS)],
    gen: (b) => `s.setTrail(${b.getFieldValue('ON') === 'true'}, ${fld(b, 'COLOR')});\n` },
  { type: 'fx_trail_width', cat: 'effects', kind: 'stmt', msg: 'grosor del rastro %1', args: [N('V', 4)],
    gen: (b, g) => `s.trailWidth = Math.max(1, ${num(b, g, 'V')});\n` },
  { type: 'fx_stamp', cat: 'effects', kind: 'stmt', msg: 'sellar 🖨️', gen: () => `E.stamp(s);\n` },
  { type: 'fx_clear', cat: 'effects', kind: 'stmt', msg: 'borrar dibujos', gen: () => `E.clearPen();\n` },
  { type: 'fx_flash', cat: 'effects', kind: 'stmt', msg: 'destello de color %1', args: [D('COLOR', COLORS)],
    gen: (b) => `E.flash(${fld(b, 'COLOR')});\n` },
  { type: 'fx_blink', cat: 'effects', kind: 'stmt', msg: 'parpadear %1 seg (mientras, no me lastiman) ✨', args: [N('SECS', 1.2)],
    gen: (b, g) => `E.ez.blink(s, ${num(b, g, 'SECS')});\n` },
  { type: 'fx_camera', cat: 'effects', kind: 'stmt', msg: 'cámara sigue a este objeto %1',
    args: [D('ON', [['sí', 'true'], ['no', 'false']])],
    gen: (b) => `E.follow(${b.getFieldValue('ON') === 'true'} ? s : null);\n` },

  // ===== Juego =====
  { type: 'gm_score_change', cat: 'game', kind: 'stmt', msg: 'sumar %1 puntos ⭐', args: [N('V', 1)],
    gen: (b, g) => `E.addScore(${num(b, g, 'V')});\n` },
  { type: 'gm_score_set', cat: 'game', kind: 'stmt', msg: 'fijar puntos a %1', args: [N('V', 0)],
    gen: (b, g) => `E.setScore(${num(b, g, 'V')});\n` },
  { type: 'gm_lives_change', cat: 'game', kind: 'stmt', msg: 'sumar %1 vidas ❤️', args: [N('V', -1)],
    gen: (b, g) => `E.addLives(${num(b, g, 'V')});\n` },
  { type: 'gm_lives_set', cat: 'game', kind: 'stmt', msg: 'fijar vidas a %1', args: [N('V', 3)],
    gen: (b, g) => `E.setLives(${num(b, g, 'V')});\n` },
  { type: 'gm_lives_start', cat: 'game', kind: 'stmt', msg: 'empezar con %1 vidas ❤️', args: [N('V', 3)],
    gen: (b, g) => `E.ez.startLives(${num(b, g, 'V')});\n` },
  { type: 'gm_score', cat: 'game', kind: 'num', msg: 'puntos', gen: () => call('E.getScore()') },
  { type: 'gm_lives', cat: 'game', kind: 'num', msg: 'vidas', gen: () => call('E.getLives()') },
  { type: 'gm_level_set', cat: 'game', kind: 'stmt', msg: 'ir al nivel %1', args: [N('V', 1)],
    gen: (b, g) => `E.setLevel(${num(b, g, 'V')});\n` },
  { type: 'gm_level_next', cat: 'game', kind: 'stmt', msg: 'pasar al siguiente nivel ➡️',
    gen: () => `E.nextLevel();\nawait s.frame();\n` },
  { type: 'gm_level', cat: 'game', kind: 'num', msg: 'nivel', gen: () => call('E.getLevel()') },
  { type: 'gm_win', cat: 'game', kind: 'cap', msg: '¡ganaste! 🏆', gen: () => `E.win();\nawait s.frame();\n` },
  { type: 'gm_lose', cat: 'game', kind: 'cap', msg: 'fin del juego 💀', gen: () => `E.lose();\nawait s.frame();\n` },
  { type: 'gm_controls', cat: 'game', kind: 'stmt', msg: 'controles táctiles %1',
    args: [D('MODE', [['🕹️ flechas + botones', 'pad'], ['⬅️➡️ solo izquierda/derecha', 'lr'], ['🚫 ninguno', 'none']])],
    gen: (b) => `E.setControls(${fld(b, 'MODE')});\n` },
  { type: 'gm_message', cat: 'game', kind: 'stmt', msg: 'mostrar cartel %1 durante %2 seg', args: [T('TEXT', '¡Nivel 2!'), N('SECS', 2)],
    gen: (b, g) => `E.banner(${str(b, g, 'TEXT')}, ${num(b, g, 'SECS')});\n` },
  { type: 'gm_intro', cat: 'game', kind: 'stmt', msg: 'explicar cómo se juega %1 y esperar "¡A jugar!"', args: [T('TEXT', '¡Ganá la pelea! 🥊')],
    gen: (b, g) => `E.intro(${str(b, g, 'TEXT')});\nawait s.frame();\n` },
  { type: 'gm_door', cat: 'game', kind: 'stmt', msg: 'puerta 🚪: %1 entra y va %2',
    args: [D('TARGET', spriteOptions()), D('DEST', doorDestOptions)],
    gen: (b) => `E.ez.door(s, ${fld(b, 'TARGET')}, ${fld(b, 'DEST')});\nawait s.frame();\n` },
  { type: 'gm_shoot', cat: 'game', kind: 'stmt', msg: 'disparar %1 %2',
    args: [T('EMOJI', '💨'), D('DIR', [['hacia donde miro', 'face'], ['hacia arriba ⬆️', 'up']])],
    gen: (b, g) => `E.ez.shoot(s, ${str(b, g, 'EMOJI')}, ${fld(b, 'DIR')});\n` },
  { type: 'gm_remove_shot', cat: 'game', kind: 'stmt', msg: 'borrar el disparo que me tocó 💨', gen: () => `E.ez.removeShot(s);\n` },
  { type: 'gm_health', cat: 'game', kind: 'stmt', msg: 'aguantar %1 golpes 💪', args: [N('V', 3)],
    gen: (b, g) => `E.ez.health(s, ${num(b, g, 'V')});\n` },
  { type: 'gm_fighter', cat: 'game', kind: 'stmt', msg: 'ser luchador con %1 de energía 🥊', args: [N('V', 10)],
    gen: (b, g) => `E.ez.beFighter(s, ${num(b, g, 'V')});\n` },
  { type: 'gm_hp', cat: 'game', kind: 'num', msg: 'energía 💪', gen: () => call('E.ez.hp(s)') },
  { type: 'gm_punch', cat: 'game', kind: 'stmt', msg: 'pegar una piña 🥊', gen: () => `E.ez.punch(s);\n` },
  { type: 'gm_cpu', cat: 'game', kind: 'stmt', msg: 'pelear como la compu 🤖', gen: () => `E.ez.cpu(s);\n` },
  { type: 'gm_ko', cat: 'game', kind: 'stmt', msg: 'quedar K.O. 💫', gen: () => `E.ez.ko(s);\n` },
  { type: 'gm_hit_me', cat: 'game', kind: 'stmt', msg: 'recibir un golpe 💥', gen: () => `E.ez.hitMe(s);\n` },
  { type: 'gm_heal', cat: 'game', kind: 'stmt', msg: 'recuperar %1 de energía (o una vida) 💚', args: [N('V', 3)],
    gen: (b, g) => `E.ez.heal(s, ${num(b, g, 'V')});\n` },
];

// Generadores para los bloques estándar de variables: todas son globales (V["nombre"]).
export const VARIABLE_GENERATORS = {
  variables_get: (b) => [`V[${JSON.stringify(b.getField('VAR').getText())}]`, Order.MEMBER],
  variables_set: (b, g) =>
    `V[${JSON.stringify(b.getField('VAR').getText())}] = ${val(b, g, 'VALUE', '0')};\n`,
  math_change: (b, g) => {
    const k = JSON.stringify(b.getField('VAR').getText());
    return `V[${k}] = E.n(V[${k}]) + ${num(b, g, 'DELTA')};\n`;
  },
};

// =============================================================================
// Modo Fácil: "súper bloques". Cada uno es una tarjeta suelta que ya trae un
// comportamiento completo (no hace falta "al hacer clic en ▶" ni "por siempre").
// Generan solo llamadas a E.ez.* con valores escapados.
// =============================================================================
export const EASY_CATEGORIES = [
  { id: 'ez_player', icon: '🦸', name: 'Jugador', short: 'Jugador', colour: '#FF7A45' },
  { id: 'ez_moves', icon: '👾', name: 'Se mueve solo', short: 'Solo', colour: '#7C5CFF' },
  { id: 'ez_touch', icon: '💥', name: 'Choques', short: 'Choques', colour: '#E8455B' },
  { id: 'ez_rules', icon: '🏆', name: 'Reglas', short: 'Reglas', colour: '#1FAF7A' },
  { id: 'ez_fight', icon: '🥊', name: 'Pelea', short: 'Pelea', colour: '#C2185B' },
  { id: 'ez_brain', icon: '🧠', name: 'Preguntas', short: 'Preguntas', colour: '#0E9F9A' },
];

const NF = (name, value, min = 0, max = 100) => ({ type: 'field_number', name, value, min, max });
/** Número de un campo como literal JS seguro. */
const nf = (b, name) => { const v = Number(b.getFieldValue(name)); return String(Number.isFinite(v) ? v : 0); };
const ACTIONS = [
  ['⭐ +1 punto y desaparezco', 'coin'],
  ['⭐ +1 punto y aparezco en otro lado', 'coin_move'],
  ['💥 +1 punto y exploto', 'zap'],
  ['💔 pierdo una vida', 'hurt'],
  ['💣 exploto y desaparezco', 'explode'],
  ['🔄 vuelvo a donde empecé', 'reset'],
  ['🦘 salto', 'jump'],
  ['❤️ +1 vida y desaparezco', 'life'],
  ['🏆 ¡se gana el juego!', 'win'],
  ['➡️ se pasa al siguiente nivel', 'next'],
  ['💀 se termina el juego', 'lose'],
  ['👉 le saco una vida', 'hurt_other'],
  ['👉 le saco una vida y exploto', 'hurt_other_boom'],
  ['👉 lo mando a donde empezó', 'reset_other'],
  ['👉 lo hago saltar bien alto', 'bounce_other'],
  ['👉 lo teletransporto', 'teleport_other'],
  ['👉 le doy energía', 'heal_other'],
];
const TOPICS = [
  ['➕ sumas', 'sum'], ['➖ restas', 'sub'], ['✖️ tablas', 'mul'], ['➗ divisiones', 'div'], ['🔢 qué número sigue', 'next'],
  ['✌️ el doble', 'double'], ['🔤 cómo se escribe', 'spell'], ['🍎 contar', 'count'],
];
const RIGHT = [['⭐ +1 punto', 'point'], ['⭐ +1 punto y desaparezco', 'coin'], ['⭐ +1 punto y voy a otro lado', 'coin_move']];
const WHO = () => spriteOptions([['👆 el dedo', '_tap_']]);
/** "cuando me toca X": con el dedo es "al tocar", con otro objeto es "al chocar". */
const whoEvent = (b) => { const w = b.getFieldValue('WHO'); return JSON.stringify(w === '_tap_' ? 'tap' : 'hit:' + w); };
const TAP_ACTIONS = [
  ['⭐ +1 punto y salto a otro lado', 'coin_move'],
  ['⭐ +1 punto y desaparezco', 'coin'],
  ['💣 exploto y desaparezco', 'explode'],
  ['💬 digo ¡Hola!', 'hello'],
  ['🦘 salto', 'jump'],
  ['🏆 ¡se gana el juego!', 'win'],
  ['➡️ se pasa al siguiente nivel', 'next'],
];
/** Corre al empezar en el objeto y también en cada copia (clon) que nazca. */
const both = (callCode) => `E.on("flag", (s) => ${callCode});\nE.on("clone", (s) => ${callCode});\n`;
const once = (callCode) => `E.on("flag", (s) => ${callCode});\n`;

export const EASY_BLOCKS = [
  // ===== Jugador =====
  { type: 'ez_player', cat: 'ez_player', kind: 'card', msg: '🕹️ me muevo con %1 velocidad %2',
    args: [D('MODE', [['⬅️⬆️➡️⬇️ las flechas', 'free'], ['⬅️➡️ flechas, solo a los costados', 'lr'], ['⬆️⬇️ flechas, solo arriba y abajo', 'ud'], ['👆 el dedo / mouse', 'pointer']]), NF('V', 6, 1, 30)],
    gen: (b) => both(`E.ez.player(s, ${fld(b, 'MODE')}, ${nf(b, 'V')})`) },
  { type: 'ez_platformer', cat: 'ez_player', kind: 'card', msg: '🦘 soy de plataformas: camino %1, salto %2 y gravedad %3',
    args: [NF('V', 6, 1, 20), NF('J', 16, 5, 30), NF('G', 5, 1, 10)],
    gen: (b) => both(`E.ez.platformer(s, ${nf(b, 'V')}, ${nf(b, 'J')}, ${nf(b, 'G')})`) },
  { type: 'ez_shooter', cat: 'ez_player', kind: 'card', msg: '🔫 disparo %1 %2 con espacio / botón A',
    args: [D('EMOJI', [['💨', '💨'], ['🔥', '🔥'], ['⭐', '⭐'], ['💧', '💧'], ['⚡', '⚡'], ['🟡', '🟡'], ['❤️', '❤️']]),
      D('DIR', [['hacia donde miro', 'face'], ['hacia arriba ⬆️', 'up']])],
    gen: (b) => both(`E.ez.shooter(s, ${fld(b, 'EMOJI')}, ${fld(b, 'DIR')})`) },
  { type: 'ez_camera', cat: 'ez_player', kind: 'card', msg: '🎥 la cámara me sigue',
    gen: () => once('E.ez.camera(s)') },

  // ===== Se mueve solo =====
  { type: 'ez_move', cat: 'ez_moves', kind: 'card', msg: '%1 velocidad %2',
    args: [D('MODE', [
      ['↔️ voy y vengo de lado a lado', 'patrol'],
      ['↕️ subo y bajo', 'updown'],
      ['🏓 reboto por todos lados', 'bounce'],
      ['🌧️ caigo del cielo', 'fall'],
      ['⬅️ cruzo la pantalla hacia la izquierda', 'left'],
      ['🦋 paseo por cualquier lado', 'wander'],
    ]), NF('V', 3, 1, 30)],
    gen: (b) => both(`E.ez.move(s, ${fld(b, 'MODE')}, ${nf(b, 'V')})`) },
  { type: 'ez_chase', cat: 'ez_moves', kind: 'card', msg: '😈 persigo a %1 velocidad %2',
    args: [D('TARGET', spriteOptions([['👆 dedo / mouse', '_pointer_']])), NF('V', 2, 1, 20)],
    gen: (b) => both(`E.ez.chase(s, ${fld(b, 'TARGET')}, ${nf(b, 'V')})`) },
  { type: 'ez_spawn', cat: 'ez_moves', kind: 'card', msg: '🥚 aparecen copias mías cada %1 seg %2',
    args: [NF('SECS', 1, 0.2, 60), D('WHERE', [['arriba', 'top'], ['a la derecha', 'right'], ['en cualquier lugar', 'random']])],
    gen: (b) => once(`E.ez.spawn(s, ${nf(b, 'SECS')}, ${fld(b, 'WHERE')})`) },
  { type: 'ez_anim', cat: 'ez_moves', kind: 'card', msg: '✨ animación: %1',
    args: [D('KIND', [['💓 latir', 'pulse'], ['🎈 flotar', 'float'], ['🌀 girar', 'spin'], ['🎞️ cambiar de disfraz', 'costume'], ['🌈 colores', 'rainbow']])],
    gen: (b) => both(`E.ez.anim(s, ${fld(b, 'KIND')})`) },
  { type: 'ez_platform', cat: 'ez_moves', kind: 'card', msg: '🧱 soy un piso: se me puede pisar %1',
    args: [D('MOVE', [['y no me muevo', 'fixed'], ['y me pueden empujar o arrastrar 📦', 'push'], ['y resbalo como hielo 🧊', 'ice']])],
    gen: (b) => both(`E.ez.platform(s, ${fld(b, 'MOVE')})`) },
  { type: 'ez_wall', cat: 'ez_moves', kind: 'card', msg: '🧱 soy una pared: nadie me atraviesa',
    gen: () => both('E.ez.wall(s)') },

  // ===== Pelea =====
  { type: 'ez_fighter', cat: 'ez_fight', kind: 'card', msg: '🥊 soy luchador: %1 energía %2',
    args: [D('CTRL', [['🎮 jugador 1 (flechas + espacio)', 'p1'], ['🎮 jugador 2 (A D W + F)', 'p2'], ['🤖 la compu', 'cpu']]), NF('HP', 10, 1, 99)],
    gen: (b) => both(`E.ez.fighter(s, ${fld(b, 'CTRL')}, ${nf(b, 'HP')})`) },
  { type: 'ez_health', cat: 'ez_fight', kind: 'card', msg: '💪 aguanto %1 golpes',
    args: [NF('N', 3, 1, 99)],
    gen: (b) => both(`E.ez.health(s, ${nf(b, 'N')})`) },

  // ===== Preguntas =====
  { type: 'ez_quiz', cat: 'ez_brain', kind: 'card', msg: '🧠 cuando me toca %1 pregunto %2 · si acierta %3 · si se equivoca %4',
    args: [D('WHO', WHO()), D('TOPIC', TOPICS), D('RIGHT', RIGHT), D('WRONG', [['🙂 no pasa nada', 'none'], ['💔 pierde una vida', 'hurt']])],
    gen: (b) => `E.on(${whoEvent(b)}, (s) => E.ez.quiz(s, ${fld(b, 'TOPIC')}, ${fld(b, 'RIGHT')}, ${fld(b, 'WRONG')}));\n` },
  { type: 'ez_quiz_custom', cat: 'ez_brain', kind: 'card', msg: '✏️ cuando me toca %1 pregunto %2 y la respuesta es %3 · si acierta %4',
    args: [D('WHO', WHO()), { type: 'field_input', name: 'Q', text: '¿Cuál es la capital de Argentina?' },
      { type: 'field_input', name: 'A', text: 'Buenos Aires' }, D('RIGHT', RIGHT)],
    gen: (b) => `E.on(${whoEvent(b)}, (s) => E.ez.quiz(s, "", ${fld(b, 'RIGHT')}, "none", { q: ${fld(b, 'Q')}, a: ${fld(b, 'A')} }));\n` },

  // ===== Choques =====
  { type: 'ez_touch', cat: 'ez_touch', kind: 'card', msg: '💥 cuando choco con %1 → %2',
    args: [D('TARGET', spriteOptions([['💨 un disparo', '_shot_'], ['el borde', '_edge_']], { extraLast: true })), D('ACTION', ACTIONS)],
    gen: (b) => `E.on(${JSON.stringify('hit:' + b.getFieldValue('TARGET'))}, (s) => E.ez.touch(s, ${fld(b, 'TARGET')}, ${fld(b, 'ACTION')}));\n` },
  { type: 'ez_portal', cat: 'ez_touch', kind: 'card', msg: '🌀 soy un portal: cuando entra %1 → lo mando a %2',
    args: [D('TARGET', spriteOptions()), D('DEST', spriteOptions([['✨ un lugar al azar', '_random_']]))],
    gen: (b) => `E.on(${JSON.stringify('hit:' + b.getFieldValue('TARGET'))}, (s) => E.ez.portal(s, ${fld(b, 'TARGET')}, ${fld(b, 'DEST')}));\n` },
  { type: 'ez_portal_xy', cat: 'ez_touch', kind: 'card', msg: '🌀 soy un portal: cuando entra %1 → lo mando a x: %2 y: %3',
    args: [D('TARGET', spriteOptions()), NF('X', 0, -3000, 3000), NF('Y', 0, -3000, 3000)],
    gen: (b) => `E.on(${JSON.stringify('hit:' + b.getFieldValue('TARGET'))}, (s) => E.ez.portal(s, ${fld(b, 'TARGET')}, "_xy_", ${nf(b, 'X')}, ${nf(b, 'Y')}));\n` },
  { type: 'ez_door', cat: 'ez_touch', kind: 'card', msg: '🚪 soy una puerta: cuando entra %1 → va %2',
    args: [D('TARGET', spriteOptions()), D('DEST', doorDestOptions)],
    gen: (b) => `E.on(${JSON.stringify('hit:' + b.getFieldValue('TARGET'))}, (s) => E.ez.door(s, ${fld(b, 'TARGET')}, ${fld(b, 'DEST')}));\n` },
  { type: 'ez_tap', cat: 'ez_touch', kind: 'card', msg: '👆 cuando me tocan → %1',
    args: [D('ACTION', TAP_ACTIONS)],
    gen: (b) => `E.on("tap", (s) => E.ez.tap(s, ${fld(b, 'ACTION')}));\n` },

  // ===== Reglas =====
  { type: 'ez_goal', cat: 'ez_rules', kind: 'card', msg: '🏆 se gana juntando %1 puntos',
    args: [NF('N', 10, 1, 9999)],
    gen: (b) => once(`E.ez.goal(s, ${nf(b, 'N')})`) },
  { type: 'ez_when_score', cat: 'ez_rules', kind: 'card', msg: '🔢 cuando los puntos llegan a %1 → %2',
    args: [NF('N', 5, 1, 9999), D('ACTION', [['🏆 se gana', 'win'], ['➡️ se pasa al siguiente nivel', 'next'], ['🎉 fiesta: confeti y cartel', 'party'], ['💀 se pierde', 'lose']])],
    gen: (b) => `E.on("flag", async (s) => {\nwhile (E.getScore() < ${nf(b, 'N')}) await s.frame();\nawait E.ez.whenScore(s, ${fld(b, 'ACTION')});\n});\n` },
  { type: 'ez_lives', cat: 'ez_rules', kind: 'card', msg: '❤️ hay %1 vidas (sin vidas se pierde)',
    args: [NF('N', 3, 1, 9)],
    gen: (b) => once(`E.ez.lives(s, ${nf(b, 'N')})`) },
  { type: 'ez_timer', cat: 'ez_rules', kind: 'card', msg: '⏱️ cuenta regresiva de %1 seg: al terminar %2',
    args: [NF('SECS', 30, 1, 600), D('RESULT', [['🏆 se gana', 'win'], ['➡️ se pasa al siguiente nivel', 'next'], ['💀 se pierde', 'lose']])],
    gen: (b) => once(`E.ez.timer(s, ${nf(b, 'SECS')}, ${fld(b, 'RESULT')})`) },
  { type: 'ez_background', cat: 'ez_rules', kind: 'card', msg: '🖼️ el fondo es %1',
    args: [D('BG', BACKGROUNDS)],
    gen: (b) => once(`E.ez.background(s, ${fld(b, 'BG')})`) },
  { type: 'ez_intro', cat: 'ez_rules', kind: 'card', msg: '📋 antes de empezar explico %1 y espero "¡A jugar!"',
    args: [{ type: 'field_input', name: 'TEXT', text: '¡Ganá la pelea! 🥊' }],
    gen: (b) => once(`E.ez.intro(s, ${fld(b, 'TEXT')})`) },
  { type: 'ez_say', cat: 'ez_rules', kind: 'card', msg: '💬 al empezar digo %1',
    args: [{ type: 'field_input', name: 'TEXT', text: '¡A jugar!' }],
    gen: (b) => once(`E.ez.say(s, ${fld(b, 'TEXT')})`) },
];
