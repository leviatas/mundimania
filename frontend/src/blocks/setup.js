// Registra los bloques en Blockly, arma la caja de herramientas y genera código.
import * as BlocklyNS from 'blockly/core';
import 'blockly/blocks';
import { javascriptGenerator } from 'blockly/javascript';
import * as EsNS from 'blockly/msg/es';

// (en Node, para pruebas, los módulos llegan envueltos en .default)
const Blockly = BlocklyNS.setLocale ? BlocklyNS : Reflect.get(BlocklyNS, 'default');
const Es = EsNS.ADD_COMMENT ? EsNS : Reflect.get(EsNS, 'default');
import { BLOCKS as PRO_BLOCKS, CATEGORIES, EASY_BLOCKS, EASY_CATEGORIES, VARIABLE_GENERATORS } from './defs.js';
import { DOCS, helpBus } from './docs.js';
import { GENRES } from '../kits/genres.js';
import { registry } from './registry.js';
import { isCard, unpackState } from './expand.js';

/** El editor se anota acá para abrir y achicar tarjetas (desde sus botones y desde el menú del bloque). */
export const cardBus = { open: null, close: null, canClose: null };

// ---------- los botones de las tarjetas ----------
/** Un botoncito dibujado (para FieldImage): un óvalo con un emoji y una palabra. */
function pill(emoji, word, bg, fg = '#fff') {
  const w = word ? 30 + word.length * 8.2 : 30;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="26" viewBox="0 0 ${w} 26">`
    + `<rect x="1" y="1" width="${w - 2}" height="24" rx="12" fill="${bg}" stroke="#fff" stroke-width="2"/>`
    + `<text x="${word ? 16 : w / 2}" y="18" font-size="14" text-anchor="middle" font-family="Apple Color Emoji,Segoe UI Emoji,Noto Color Emoji,sans-serif">${emoji}</text>`
    + (word ? `<text x="${27 + (w - 30) / 2}" y="17.5" font-size="13" font-weight="800" text-anchor="middle" fill="${fg}" font-family="Nunito,Trebuchet MS,sans-serif">${word}</text>` : '')
    + '</svg>';
  return { src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg), w, h: 26 };
}
export const OPEN_BTN = pill('🔍', 'abrir', '#4040d6');
export const OPEN_EDITED_BTN = pill('🔍', 'abrir ✏️', '#4040d6');
export const CLOSE_BTN = pill('📦', 'achicar', '#ff8a3d');
/** Un botón de un bloque (no hace nada en la caja de bloques). */
export function cardButton(look, alt, onClick) {
  const f = new Blockly.FieldImage(look.src, look.w, look.h, alt, (field) => {
    const b = field.getSourceBlock();
    if (b && !b.isInFlyout && !b.workspace?.isDragging?.()) onClick(b);
  });
  return f;
}

Blockly.setLocale(Es);
// Textos de variables más amigables
Blockly.Msg.NEW_VARIABLE = '➕ Crear una variable';
Blockly.Msg.NEW_VARIABLE_TITLE = 'Nombre de la nueva variable:';
Blockly.Msg.VARIABLES_SET = 'fijar %1 a %2';
Blockly.Msg.MATH_CHANGE_TITLE = 'sumar a %1 %2';

const BLOCKS = [...PRO_BLOCKS, ...EASY_BLOCKS];
const catColour = Object.fromEntries([...CATEGORIES, ...EASY_CATEGORIES].map((c) => [c.id, c.colour]));
const HAT_KINDS = new Set(['hat']);

let registered = false;
/**
 * 🔒 Candado: con el área de bloques trabada (ws.mundiLocked) los programas no se mueven ni se borran,
 * así se puede recorrer el código con el dedo sin desarmarlo. No cambia lo que se guarda: lo que se
 * guarda es isOwnMovable/isOwnDeletable, y acá se cambia solo la respuesta de isMovable/isDeletable.
 */
const lockedWs = (b) => !!b.workspace?.mundiLocked;
const origMovable = Blockly.BlockSvg.prototype.isMovable;
Blockly.BlockSvg.prototype.isMovable = function () { return !lockedWs(this) && origMovable.call(this); };
const origDeletable = Blockly.BlockSvg.prototype.isDeletable;
Blockly.BlockSvg.prototype.isDeletable = function () { return !lockedWs(this) && origDeletable.call(this); };

export function registerBlocks() {
  if (registered) return;
  registered = true;

  const json = BLOCKS.map((d) => {
    const def = {
      type: d.type,
      message0: d.msg,
      args0: (d.args || []).map(({ _shadow, ...a }) => a),
      colour: catColour[d.cat],
      tooltip: DOCS[d.type]?.d || '',
      inputsInline: d.inline ?? true,
    };
    switch (d.kind) {
      case 'hat': def.nextStatement = null; break;
      case 'stmt': def.previousStatement = null; def.nextStatement = null; break;
      case 'cap': def.previousStatement = null; break;
      case 'num': def.output = 'Number'; break;
      case 'str': def.output = 'String'; break;
      case 'bool': def.output = 'Boolean'; break;
      case 'card': break; // súper bloque: una tarjeta suelta, sin encastres
      default: def.output = null;
    }
    // Los números y textos se pueden mezclar libremente (como en Scratch).
    if (def.output === 'Number' || def.output === 'String') def.output = null;
    return def;
  });
  Blockly.common.defineBlocksWithJsonArray(json);

  // Forma de "sombrero" para los eventos
  for (const d of BLOCKS) {
    if (!HAT_KINDS.has(d.kind)) continue;
    const orig = Blockly.Blocks[d.type].init;
    Blockly.Blocks[d.type].init = function () {
      orig.call(this);
      this.hat = 'cap';
    };
  }

  // Las tarjetas tienen al final el botón 🔍 abrir: se convierten en sus bloques de verdad
  for (const d of BLOCKS) {
    if (d.kind !== 'card') continue;
    const orig = Blockly.Blocks[d.type].init;
    Blockly.Blocks[d.type].init = function () {
      orig.call(this);
      this.appendDummyInput('CARD_OPEN').appendField(cardButton(OPEN_BTN, 'abrir la tarjeta', (b) => cardBus.open?.(b)), 'CARD_OPEN_BTN');
    };
  }

  // En celular, los campos numéricos abren el teclado de números.
  const origCreate = Blockly.FieldNumber.prototype.widgetCreate_;
  Blockly.FieldNumber.prototype.widgetCreate_ = function (...a) {
    const input = origCreate.apply(this, a);
    input.setAttribute('inputmode', 'decimal');
    input.setAttribute('enterkeyhint', 'done');
    return input;
  };

  // Menú del bloque (mantener apretado o clic derecho): "¿Qué hace este bloque?" abre el manual
  const reg = Blockly.ContextMenuRegistry.registry;
  if (!reg.getItem('mundi_help')) {
    reg.register({
      id: 'mundi_help',
      scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK,
      displayText: '📖 ¿Qué hace este bloque?',
      preconditionFn: (scope) => (DOCS[scope.block?.type] && helpBus.open ? 'enabled' : 'hidden'),
      callback: (scope) => helpBus.open?.(scope.block.type),
      weight: -10,
    });
  }

  // Menú de las tarjetas: abrirlas y achicarlas (además de sus botones)
  if (!reg.getItem('mundi_open_card')) {
    reg.register({
      id: 'mundi_open_card',
      scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK,
      displayText: '🔍 Abrir la tarjeta (ver sus bloques)',
      preconditionFn: (scope) => (isCard(scope.block?.type) && !scope.block.isInFlyout && cardBus.open ? 'enabled' : 'hidden'),
      callback: (scope) => cardBus.open?.(scope.block),
      weight: -9,
    });
    // lo contrario: los programas que salieron de una tarjeta vuelven a achicarse (con sus cambios adentro)
    reg.register({
      id: 'mundi_close_card',
      scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK,
      displayText: '📦 Achicar: volver a ser tarjeta',
      preconditionFn: (scope) => (!scope.block?.isInFlyout && cardBus.canClose?.(scope.block) ? 'enabled' : 'hidden'),
      callback: (scope) => cardBus.close?.(scope.block),
      weight: -9,
    });
    reg.register({
      id: 'mundi_close_all_cards',
      scopeType: Blockly.ContextMenuRegistry.ScopeType.WORKSPACE,
      displayText: '📦 Achicar todas las tarjetas abiertas',
      preconditionFn: (scope) => (cardBus.canClose && scope.workspace?.getTopBlocks(false).some((b) => cardBus.canClose(b)) ? 'enabled' : 'hidden'),
      callback: (scope) => {
        for (const b of scope.workspace.getTopBlocks(true)) if (!b.isDeadOrDying?.() && !b.disposed && cardBus.canClose?.(b)) cardBus.close?.(b);
      },
      weight: -8,
    });
    reg.register({
      id: 'mundi_open_all_cards',
      scopeType: Blockly.ContextMenuRegistry.ScopeType.WORKSPACE,
      displayText: '🔍 Abrir todas las tarjetas',
      preconditionFn: (scope) => (cardBus.open && scope.workspace?.getTopBlocks(false).some((b) => isCard(b.type)) ? 'enabled' : 'hidden'),
      callback: (scope) => scope.workspace.getTopBlocks(true).filter((b) => isCard(b.type)).forEach((b) => cardBus.open?.(b)),
      weight: -9,
    });
  }

  for (const d of BLOCKS) javascriptGenerator.forBlock[d.type] = d.gen;
  Object.assign(javascriptGenerator.forBlock, VARIABLE_GENERATORS);
}

// Bloques sueltos que no cuelgan de un evento se marcan como desactivados visualmente.
export const HAT_TYPES = new Set(BLOCKS.filter((d) => d.kind === 'hat' || d.kind === 'card').map((d) => d.type));

const toolboxBlock = (d) => {
  const inputs = {};
  for (const a of d.args || []) if (a._shadow) inputs[a.name] = { shadow: a._shadow };
  return { kind: 'block', type: d.type, inputs };
};

/** Los bloques de Pro que el modo Fácil trae en "🔁 Programar: si, repetir", en grupos. */
export const FACIL_CODE = [
  ['1️⃣ Cuándo empieza 👇', ['ev_flag', 'ev_start', 'ev_key', 'ev_tap', 'ev_hit']],
  ['2️⃣ Decidir y repetir 👇', ['ct_if', 'ct_if_else', 'ct_repeat', 'ct_for', 'ct_while', 'ct_repeat_until', 'ct_forever', 'ct_wait', 'ct_wait_until']],
  ['3️⃣ Preguntas para el “si” y el “mientras” 👇', ['se_key', 'se_touching', 'ph_on_ground', 'se_blocked', 'op_compare', 'op_and', 'op_or', 'op_not']],
  ['4️⃣ Qué hacer 👇', ['mo_walk_xy', 'mo_move', 'mo_change_x', 'mo_change_y', 'mo_turn_right', 'lo_say_secs', 'ph_walk', 'ph_jump', 'so_play',
    'lo_costume_next', 'gm_score_change', 'gm_lives_change', 'fx_explode', 'lo_vanish', 'ct_tell', 'gm_level_next', 'gm_win', 'gm_lose']],
  ['5️⃣ Números: puntos, vidas y más 👇', ['gm_score', 'gm_lives', 'gm_hp', 'mo_x', 'mo_y', 'op_random', 'op_math']],
];

const VAR_LABELS = { variables_set: 'fijar … a …', variables_get: '(el bloque redondo de la variable)', math_change: 'sumar a … …' };
const CAT_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

/** El texto de un bloque, con "…" en sus huecos (para nombrarlo en las ayudas). */
export function blockLabel(type) {
  if (VAR_LABELS[type]) return VAR_LABELS[type];
  const d = BLOCKS.find((x) => x.type === type);
  if (!d) return type;
  // las bocas (input_statement) y los cortes de línea (input_dummy) no se nombran
  const hole = (n) => (['input_statement', 'input_dummy'].includes(d.args?.[n - 1]?.type) ? '' : '…');
  return d.msg.replace(/%(\d+)/g, (_, n) => hole(Number(n))).replace(/(…\s*)+/g, '… ').replace(/\s+/g, ' ').trim();
}

/**
 * Dónde está un bloque en la paleta de ese modo: { icon, name, group?, pro }.
 * icon sirve para encontrar la categoría; pro = true si en Fácil no está y hay que pasar a Pro.
 */
export function blockPlace(type, mode) {
  if (VAR_LABELS[type]) return { icon: '📦', name: 'Variables', pro: false };
  const ez = EASY_BLOCKS.find((x) => x.type === type);
  if (ez) { // los súper bloques (tarjetas)
    const ec = EASY_CATEGORIES.find((x) => x.id === ez.cat);
    if (mode === 'facil') return ec ? { icon: ec.icon, name: `Todas las tarjetas → ${ec.name}`, pro: false } : null;
    return { icon: '⭐', name: 'Súper bloques', pro: false };
  }
  const d = PRO_BLOCKS.find((x) => x.type === type);
  const c = d && CAT_BY_ID[d.cat];
  if (!c) return null;
  if (mode === 'facil') {
    const g = FACIL_CODE.find(([, types]) => types.includes(type));
    if (g) return { icon: '🔁', name: 'Programar: si, repetir', group: g[0].replace(/\s*👇$/, ''), pro: false };
    return { icon: c.icon, name: c.name, pro: true };
  }
  return { icon: c.icon, name: c.name, pro: false };
}

/**
 * compact = celular: ícono arriba y palabra corta abajo, en una columna angosta.
 * mode 'facil' = solo los súper bloques; 'pro' = todos los bloques (y los súper bloques al final).
 */
export function buildToolbox(compact = false, mode = 'pro') {
  const label = (icon, name, short) => (compact ? `${icon}\n${short}` : `${icon} ${name}`);
  const cat = (c, blocks) => ({ kind: 'category', name: label(c.icon, c.name, c.short), colour: c.colour, contents: blocks.map(toolboxBlock) });
  if (mode === 'facil') {
    const byType = Object.fromEntries(EASY_BLOCKS.map((d) => [d.type, d]));
    const genres = GENRES.map((g) => ({
      kind: 'category', name: label(g.icon, g.name, g.name), colour: g.colour,
      contents: [
        { kind: 'button', text: `🎮 Empezar un juego de ${g.name.toLowerCase()} ya armado`, callbackKey: `kit:${g.id}:start` },
        { kind: 'button', text: `🧰 Agregar piezas de ${g.name.toLowerCase()}`, callbackKey: `kit:${g.id}:pieces` },
        { kind: 'label', text: 'Tarjetas: tocá 🔍 abrir para ver sus bloques de verdad 👇' },
        ...g.cards.filter((c) => byType[c.type]).map((c) => ({ ...toolboxBlock(byType[c.type]), ...(Object.keys(c.fields || {}).length ? { fields: c.fields } : {}) })),
      ],
    }));
    // Programar: un grupo chico de bloques de Pro para armar con "si", "repetir" y "mientras"
    const proBy = Object.fromEntries(PRO_BLOCKS.map((d) => [d.type, d]));
    const group = (title, types) => [{ kind: 'label', text: title }, ...types.filter((t) => proBy[t]).map((t) => toolboxBlock(proBy[t]))];
    const code = {
      kind: 'category', name: label('🔁', 'Programar: si, repetir', 'Programar'), colour: '#FFAB19',
      contents: [
        { kind: 'button', text: '🎯 Desafíos: cosas que las tarjetas no hacen', callbackKey: 'challenges' },
        ...FACIL_CODE.flatMap(([title, types]) => group(title, types)),
      ],
    };
    const vars = { kind: 'category', name: label('📦', 'Variables', 'Variables'), colour: '#FF8C1A', custom: 'VARIABLE' };
    const all = {
      kind: 'category', name: label('🗂️', 'Todas las tarjetas', 'Todas'), colour: '#8a8fa8',
      contents: EASY_CATEGORIES.map((c) => cat(c, EASY_BLOCKS.filter((d) => d.cat === c.id))),
    };
    return { kind: 'categoryToolbox', contents: [...genres, all, code, vars] };
  }
  const contents = CATEGORIES.map((c) => cat(c, PRO_BLOCKS.filter((d) => d.cat === c.id)));
  contents.splice(7, 0, { kind: 'category', name: label('📦', 'Variables', 'Variables'), colour: '#FF8C1A', custom: 'VARIABLE' });
  const ezCat = cat({ icon: '⭐', name: 'Súper bloques', short: 'Súper', colour: '#FF7A45' }, EASY_BLOCKS);
  ezCat.contents.unshift({ kind: 'label', text: 'Atajos: tocá 🔍 abrir para ver sus bloques de verdad' });
  contents.push(ezCat);
  return { kind: 'categoryToolbox', contents };
}

export const theme = Blockly.Theme.defineTheme('mundimania', {
  name: 'mundimania',
  base: Blockly.Themes.Zelos,
  fontStyle: { family: '"Nunito", "Trebuchet MS", system-ui, sans-serif', weight: '800', size: 12 },
  componentStyles: {
    workspaceBackgroundColour: '#f5f7ff',
    toolboxBackgroundColour: '#ffffff',
    toolboxForegroundColour: '#33334d',
    flyoutBackgroundColour: '#eef1fb',
    flyoutOpacity: 0.97,
    scrollbarColour: '#c5cbe0',
    insertionMarkerColour: '#000',
    insertionMarkerOpacity: 0.25,
  },
  categoryStyles: { variable_category: { colour: '#FF8C1A' } },
  blockStyles: { variable_blocks: { colourPrimary: '#FF8C1A', colourSecondary: '#DB6E00', colourTertiary: '#DB6E00' } },
});

/**
 * Genera el código JS de un objeto a partir del estado serializado de Blockly.
 * Solo se generan los programas que empiezan con un bloque de evento.
 * sprites: los objetos de SU nivel. Los desplegables ("cuando choco con…") solo aceptan
 * objetos de la lista y, si no está, Blockly lo cambia por otro: con la lista de otro nivel
 * la moneda del nivel 2 terminaba esperando al héroe equivocado.
 */
export function generateCode(blocksState, sprites = null) {
  const ws = new Blockly.Workspace();
  const prev = registry.sprites;
  if (sprites) registry.sprites = sprites.map((s) => ({ id: s.id, name: s.name }));
  try {
    // las tarjetas achicadas con cambios guardan sus programas adentro: el juego usa esos
    if (blocksState) Blockly.serialization.workspaces.load(unpackState(blocksState), ws, { recordUndo: false });
    return generateFromWorkspace(ws);
  } finally {
    ws.dispose();
    registry.sprites = prev;
  }
}

export function generateFromWorkspace(ws) {
  const g = javascriptGenerator;
  g.init(ws);
  let code = '';
  for (const block of ws.getTopBlocks(true)) {
    if (!HAT_TYPES.has(block.type) || !block.isEnabled()) continue;
    code += g.blockToCode(block, true);
  }
  g.finish(''); // limpia el estado interno del generador
  return code;
}

export { Blockly };
