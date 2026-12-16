// Proyectos de ejemplo, escritos con un mini-DSL que produce el JSON de Blockly.
import { BLOCKS } from '../blocks/defs.js';

const byType = Object.fromEntries(BLOCKS.map((d) => [d.type, d]));

function b(type, args = {}) {
  const d = byType[type];
  if (!d) throw new Error('bloque desconocido ' + type);
  const block = { type };
  const fields = {}, inputs = {};
  for (const a of d.args || []) {
    const v = args[a.name];
    if (a.type.startsWith('field_')) {
      if (v !== undefined) fields[a.name] = v;
    } else if (a.type === 'input_value') {
      if (v && typeof v === 'object') inputs[a.name] = a._shadow ? { shadow: a._shadow, block: v } : { block: v };
      else if (a._shadow) {
        const sh = structuredClone(a._shadow);
        if (v !== undefined) sh.fields[Object.keys(sh.fields)[0]] = v;
        inputs[a.name] = { shadow: sh };
      }
    } else if (a.type === 'input_statement') {
      if (Array.isArray(v) && v.length) inputs[a.name] = { block: chain(v) };
    }
  }
  if (Object.keys(fields).length) block.fields = fields;
  if (Object.keys(inputs).length) block.inputs = inputs;
  return block;
}

function chain(list) {
  const [first, ...rest] = list.map((x) => structuredClone(x));
  let cur = first;
  for (const nx of rest) { cur.next = { block: nx }; cur = nx; }
  return first;
}

const script = (x, y, list) => ({ ...chain(list), x, y });
const ws = (scripts, variables = []) => ({
  blocks: { languageVersion: 0, blocks: scripts },
  ...(variables.length ? { variables: variables.map((name) => ({ name, id: 'var_' + name })) } : {}),
});
const vget = (name) => ({ type: 'variables_get', fields: { VAR: { id: 'var_' + name } } });
const vchange = (name, by) => ({ type: 'math_change', fields: { VAR: { id: 'var_' + name } },
  inputs: { DELTA: { shadow: { type: 'math_number', fields: { NUM: by } } } } });

const sprite = (id, name, emoji, x, y, extra = {}, blocks = null) => ({
  id, name, costumes: Array.isArray(emoji) ? emoji : [emoji], costume: 0, x, y, dir: 90, size: 100,
  visible: true, rotation: 'lr', blocks, ...extra,
});

// ------------------------------------------------------------------------
const hola = {
  version: 1, title: '¡Hola Mundi! 👋', author: 'Mundimanía', background: 'cielo', variables: ['saltos'], controls: 'auto',
  sprites: [
    sprite('gato', 'Gato', ['🐱', '😺'], 0, -60, {}, ws([
      script(20, 20, [
        b('ev_flag'),
        b('lo_say_secs', { TEXT: '¡Hola! Soy Mundi 🐱', SECS: 2 }),
        b('lo_say_secs', { TEXT: 'Tocame o apretá ESPACIO', SECS: 2 }),
        b('ct_forever', { DO: [b('mo_move', { STEPS: 4 }), b('mo_bounce'), b('lo_costume_next'), b('ct_wait', { SECS: 0.05 })] }),
      ]),
      script(20, 300, [
        b('ev_tap'), b('so_play', { SND: 'pop' }), b('fx_explode', { EMOJI: '💖' }), b('lo_say_secs', { TEXT: '¡Me tocaste!', SECS: 1 }),
      ]),
      script(20, 430, [
        b('ev_key', { KEY: 'space' }), vchange('saltos', 1), b('so_play', { SND: 'salto' }),
        b('ct_repeat', { TIMES: 10, DO: [b('mo_change_y', { V: 8 })] }),
        b('ct_repeat', { TIMES: 10, DO: [b('mo_change_y', { V: -8 })] }),
      ]),
    ], ['saltos'])),
  ],
};

// ------------------------------------------------------------------------
const estrellas = {
  version: 1, title: 'Atrapa estrellas ⭐', author: 'Mundimanía', background: 'noche', variables: [], controls: 'lr',
  sprites: [
    sprite('canasta', 'Canasta', '🧺', 0, -150, {}, ws([
      script(20, 20, [
        b('ev_flag'), b('gm_score_set', { V: 0 }), b('gm_lives_set', { V: 3 }), b('gm_controls', { MODE: 'lr' }),
        b('ct_forever', { DO: [
          b('ct_if', { COND: b('se_key', { KEY: 'left' }), DO: [b('mo_change_x', { V: -9 })] }),
          b('ct_if', { COND: b('se_key', { KEY: 'right' }), DO: [b('mo_change_x', { V: 9 })] }),
          b('ct_if', { COND: b('se_pointer_down'), DO: [b('mo_set_x', { V: b('se_pointer_x') })] }),
          b('mo_keep_inside'),
          b('ct_if', { COND: b('op_compare', { A: b('gm_lives'), OP: 'lt', B: 1 }), DO: [b('gm_lose')] }),
          b('ct_if', { COND: b('op_compare', { A: b('gm_score'), OP: 'gt', B: 14 }), DO: [b('gm_win')] }),
        ] }),
      ]),
    ])),
    sprite('estrella', 'Estrella', '⭐', 0, 170, {}, ws([
      script(20, 20, [
        b('ev_flag'),
        b('mo_goto', { X: b('op_random', { A: -220, B: 220 }), Y: 190 }),
        b('ct_forever', { DO: [
          b('mo_change_y', { V: -4 }), b('mo_turn_right', { DEG: 5 }),
          b('ct_if', { COND: b('op_compare', { A: b('mo_y'), OP: 'lt', B: -175 }), DO: [
            b('mo_goto', { X: b('op_random', { A: -220, B: 220 }), Y: 190 }),
          ] }),
        ] }),
      ]),
      script(20, 330, [
        b('ev_hit', { TARGET: 'canasta' }), b('gm_score_change', { V: 1 }), b('so_play', { SND: 'moneda' }),
        b('fx_explode', { EMOJI: '✨' }), b('mo_goto', { X: b('op_random', { A: -220, B: 220 }), Y: 190 }),
      ]),
    ])),
    sprite('bomba', 'Bomba', '💣', 100, 170, {}, ws([
      script(20, 20, [
        b('ev_flag'), b('lo_hide'), b('ct_wait', { SECS: 2 }), b('lo_show'),
        b('mo_goto', { X: b('op_random', { A: -220, B: 220 }), Y: 190 }),
        b('ct_forever', { DO: [
          b('mo_change_y', { V: -6 }),
          b('ct_if', { COND: b('op_compare', { A: b('mo_y'), OP: 'lt', B: -175 }), DO: [
            b('mo_goto', { X: b('op_random', { A: -220, B: 220 }), Y: 190 }),
          ] }),
        ] }),
      ]),
      script(20, 330, [
        b('ev_hit', { TARGET: 'canasta' }), b('gm_lives_change', { V: -1 }), b('so_play', { SND: 'explosion' }),
        b('fx_explode', { EMOJI: '🔥' }), b('fx_shake', { V: 14 }),
        b('mo_goto', { X: b('op_random', { A: -220, B: 220 }), Y: 190 }),
      ]),
    ])),
  ],
};

// ------------------------------------------------------------------------
const plat = (id, x, y, extra = []) => sprite(id, id[0].toUpperCase() + id.slice(1), '🟫', x, y, { size: 150, rotation: 'none' },
  ws([script(20, 20, [b('ev_flag'), b('ph_solid', { ON: 'true' }), ...extra])]));

const saltarin = {
  version: 1, title: 'Saltarín 🐸 (plataformas)', author: 'Mundimanía', background: 'pasto', variables: [], controls: 'pad',
  sprites: [
    plat('plataforma1', -60, -90),
    plat('plataforma2', 60, -10, [b('ct_forever', { DO: [
      b('mo_glide', { SECS: 2, X: 160, Y: -10 }), b('mo_glide', { SECS: 2, X: 40, Y: -10 }),
    ] })]),
    plat('plataforma3', -120, 70),
    sprite('meta', 'Meta', '🏆', -120, 135, {}, ws([
      script(20, 20, [b('ev_flag'), b('ct_forever', { DO: [b('lo_effect_change', { FX: 'color', V: 3 })] })]),
    ])),
    sprite('rana', 'Rana', '🐸', -200, -150, {}, ws([
      script(20, 20, [
        b('ev_flag'), b('gm_controls', { MODE: 'pad' }), b('mo_goto', { X: -200, Y: -150 }), b('ph_enable', { G: 1 }),
        b('gm_message', { TEXT: '¡Llegá al trofeo! 🏆', SECS: 2 }),
        b('ct_forever', { DO: [
          b('ct_if', { COND: b('se_key', { KEY: 'right' }), DO: [b('ph_set_vx', { X: 5 }), b('mo_point_dir', { DIR: 90 })] }),
          b('ct_if', { COND: b('se_key', { KEY: 'left' }), DO: [b('ph_set_vx', { X: -5 }), b('mo_point_dir', { DIR: -90 })] }),
          b('ct_if', { COND: b('op_or', { A: b('se_key', { KEY: 'up' }), B: b('se_key', { KEY: 'space' }) }), DO: [
            b('ct_if', { COND: b('ph_on_ground'), DO: [b('so_play', { SND: 'salto' }), b('ph_jump', { F: 17 })] }),
          ] }),
        ] }),
      ]),
      script(20, 420, [b('ev_hit', { TARGET: 'meta' }), b('fx_explode', { EMOJI: '🌟' }), b('gm_win')]),
    ])),
  ],
};

// ------------------------------------------------------------------------
const globos = {
  version: 1, title: 'Fiesta de globos 🎈 (clones)', author: 'Mundimanía', background: 'atardecer', variables: [], controls: 'none',
  sprites: [
    sprite('globo', 'Globo', '🎈', 0, 0, { rotation: 'none' }, ws([
      script(20, 20, [
        b('ev_flag'), b('lo_hide'), b('gm_score_set', { V: 0 }), b('se_reset_timer'),
        b('gm_message', { TEXT: '¡Reventá 15 globos en 30 seg!', SECS: 2 }),
        b('ct_forever', { DO: [b('ct_clone', { TARGET: '_self_' }), b('ct_wait', { SECS: 0.5 })] }),
      ]),
      script(20, 250, [
        b('ev_clone_start'),
        b('mo_goto', { X: b('op_random', { A: -220, B: 220 }), Y: -200 }),
        b('lo_effect', { FX: 'color', V: b('op_random', { A: 0, B: 100 }) }),
        b('lo_size_set', { V: b('op_random', { A: 70, B: 130 }) }),
        b('lo_show'),
        b('ct_repeat_until', { COND: b('op_compare', { A: b('mo_y'), OP: 'gt', B: 200 }), DO: [
          b('mo_change_y', { V: b('op_random', { A: 2, B: 5 }) }),
        ] }),
        b('ct_delete_clone'),
      ]),
      script(20, 560, [
        b('ev_tap'), b('so_play', { SND: 'pop' }), b('fx_explode', { EMOJI: '💥' }), b('gm_score_change', { V: 1 }), b('ct_delete_clone'),
      ]),
      script(400, 20, [
        b('ev_flag'), b('ct_wait', { SECS: 30 }),
        b('ct_if_else', { COND: b('op_compare', { A: b('gm_score'), OP: 'gt', B: 14 }), DO: [b('gm_win')], ELSE: [b('gm_lose')] }),
      ]),
    ])),
  ],
};

// ------------------------------------------------------------------------
const arte = {
  version: 1, title: 'Arte arcoíris 🌈 (rastro)', author: 'Mundimanía', background: 'blanco', variables: [], controls: 'none',
  sprites: [
    sprite('tortuga', 'Tortuga', '🐢', 0, 0, { rotation: 'all', size: 60 }, ws([
      script(20, 20, [
        b('ev_flag'), b('fx_clear'), b('fx_trail', { ON: 'false' }), b('mo_goto', { X: 0, Y: 0 }), b('mo_point_dir', { DIR: 90 }),
        b('fx_trail', { ON: 'true', COLOR: 'rainbow' }), b('fx_trail_width', { V: 3 }),
        b('ct_repeat', { TIMES: 36, DO: [
          b('ct_repeat', { TIMES: 4, DO: [b('mo_move', { STEPS: 90 }), b('mo_turn_right', { DEG: 90 })] }),
          b('mo_turn_right', { DEG: 10 }),
        ] }),
        b('fx_trail', { ON: 'false' }), b('fx_confetti'), b('lo_say', { TEXT: '¡Obra maestra! 🎨' }),
      ]),
    ])),
  ],
};

export const EXAMPLES = [hola, estrellas, saltarin, globos, arte];
