// Modo Fácil por tipo de juego: cada género trae
//  - cards:   tarjetas ya configuradas para la caja de bloques
//  - pieces:  objetos prehechos (dibujo + tarjetas) que se agregan con un toque
//  - starter: un juego "medio armado" hecho con esas piezas, para completarlo
// En las tarjetas de las piezas, "@player" se reemplaza por el jugador del proyecto.
import { uid } from '../project.js';

const card = (type, fields = {}) => ({ type, fields });
const P = '@player';

export const GENRES = [
  // ------------------------------------------------------------------
  {
    id: 'plataformas', icon: '🦘', name: 'Plataformas', colour: '#FF7A45',
    desc: 'Saltá de piso en piso, juntá monedas, esquivá la lava y llegá a la bandera.',
    cards: [
      card('ez_platformer', { V: 5, J: 17, G: 5 }), card('ez_camera'),
      card('ez_platform'), card('ez_move', { MODE: 'patrol', V: 1 }), card('ez_move', { MODE: 'updown', V: 1 }),
      card('ez_touch', { ACTION: 'coin' }), card('ez_touch', { ACTION: 'hurt_other' }), card('ez_touch', { ACTION: 'reset_other' }),
      card('ez_touch', { ACTION: 'bounce_other' }), card('ez_touch', { ACTION: 'win' }), card('ez_touch', { ACTION: 'next' }),
      card('ez_lives', { N: 3 }), card('ez_goal', { N: 5 }),
    ],
    pieces: [
      { id: 'heroe', costume: '🦊', name: 'Héroe', desc: 'Camina y salta con las flechas', role: 'player', x: -190, y: -110,
        cards: [card('ez_platformer', { V: 5, J: 17, G: 5 }), card('ez_lives', { N: 3 })] },
      { id: 'suelo', costume: '#suelo', name: 'Suelo', desc: 'Un piso largo de pasto', x: 0, y: -152, size: 100, rotation: 'none',
        cards: [card('ez_platform')] },
      { id: 'piso', costume: '#piso', name: 'Piso', desc: 'Una plataforma para saltar', rotation: 'none', cards: [card('ez_platform')] },
      { id: 'piedra', costume: '#piedra', name: 'Piso de piedra', desc: 'Plataforma de piedra', rotation: 'none', cards: [card('ez_platform')] },
      { id: 'hielo', costume: '#hielo', name: 'Piso de hielo', desc: 'Resbala: seguís de largo un poquito', rotation: 'none', cards: [card('ez_platform', { MOVE: 'ice' })] },
      { id: 'puente', costume: '#madera', name: 'Puente que se mueve', desc: 'Va y viene: ¡subite!', rotation: 'none',
        cards: [card('ez_platform'), card('ez_move', { MODE: 'patrol', V: 1 })] },
      { id: 'nube', costume: '#nube', name: 'Nube ascensor', desc: 'Sube y baja', rotation: 'none',
        cards: [card('ez_platform'), card('ez_move', { MODE: 'updown', V: 1 })] },
      { id: 'caja', costume: '#caja', name: 'Caja', desc: 'Se empuja caminando o se arrastra con el dedo', rotation: 'none', size: 90, cards: [card('ez_platform', { MOVE: 'push' })] },
      { id: 'moneda', costume: '#moneda', name: 'Moneda', desc: '+1 punto al agarrarla', cards: [card('ez_touch', { TARGET: P, ACTION: 'coin' })] },
      { id: 'gema', costume: '#gema', name: 'Gema', desc: '+1 punto y brilla', cards: [card('ez_touch', { TARGET: P, ACTION: 'coin' }), card('ez_anim', { KIND: 'float' })] },
      { id: 'corazon', costume: '#corazon', name: 'Corazón', desc: 'Da una vida más', cards: [card('ez_touch', { TARGET: P, ACTION: 'life' })] },
      { id: 'erizo', costume: '🦔', name: 'Erizo', desc: 'Camina y te saca una vida', y: -110,
        cards: [card('ez_move', { MODE: 'patrol', V: 1 }), card('ez_touch', { TARGET: P, ACTION: 'hurt_other' })] },
      { id: 'abeja', costume: '🐝', name: 'Abeja', desc: 'Vuela de arriba a abajo y pica', size: 70,
        cards: [card('ez_move', { MODE: 'updown', V: 2 }), card('ez_touch', { TARGET: P, ACTION: 'hurt_other' })] },
      { id: 'lava', costume: '#lava', name: 'Lava', desc: 'Si la tocás volvés al inicio', rotation: 'none', y: -160,
        cards: [card('ez_touch', { TARGET: P, ACTION: 'reset_other' })] },
      { id: 'pinchos', costume: '#pinchos', name: 'Pinchos', desc: 'Pinchan: te sacan una vida', rotation: 'none',
        cards: [card('ez_touch', { TARGET: P, ACTION: 'hurt_other' })] },
      { id: 'trampolin', costume: '#trampolin', name: 'Trampolín', desc: 'Te hace saltar bien alto', rotation: 'none',
        cards: [card('ez_touch', { TARGET: P, ACTION: 'bounce_other' })] },
      { id: 'meta', costume: '#bandera', name: 'Meta', desc: 'Al llegar, ¡ganás!', rotation: 'none',
        cards: [card('ez_touch', { TARGET: P, ACTION: 'win' })] },
      { id: 'puerta', costume: '🚪', name: 'Puerta', desc: 'Al entrar, pasás al siguiente nivel (o al que elijas, o ganás)', rotation: 'none',
        cards: [card('ez_door', { TARGET: P, DEST: 'next' })] },
    ],
    starter: {
      title: 'Mi juego de plataformas', background: 'cielo',
      sprites: [
        ['heroe', { cards: [card('ez_say', { TEXT: '¡Llegá a la bandera! 🏁' }), card('ez_platformer', { V: 5, J: 17, G: 5 }), card('ez_lives', { N: 3 })] }],
        ['suelo', { x: 0, y: -152 }],
        ['piso', { x: -30, y: -50 }],
        ['piso', { x: 150, y: 30 }],
        ['moneda', { x: -30, y: 0 }],
        ['moneda', { x: 60, y: -110 }],
        ['meta', { x: 170, y: 91 }],
      ],
    },
  },
  // ------------------------------------------------------------------
  {
    id: 'pelea', icon: '🥊', name: 'Pelea', colour: '#C2185B',
    desc: 'Dos luchadores, barras de energía y golpes. Jugá contra la compu o contra un amigo.',
    cards: [
      card('ez_fighter', { CTRL: 'p1', HP: 10 }), card('ez_fighter', { CTRL: 'p2', HP: 10 }), card('ez_fighter', { CTRL: 'cpu', HP: 10 }),
      card('ez_intro', { TEXT: '¡Dejá al otro sin energía para ganar! 🥊' }), card('ez_health', { N: 5 }), card('ez_platform'), card('ez_touch', { ACTION: 'heal_other' }), card('ez_timer', { SECS: 60, RESULT: 'lose' }),
    ],
    pieces: [
      { id: 'ninja', costume: '🥷', name: 'Ninja', desc: 'Jugador 1: flechas y ESPACIO para pegar', role: 'player', x: -150, y: -140,
        cards: [card('ez_fighter', { CTRL: 'p1', HP: 10 })] },
      { id: 'heroina', costume: '🦸', name: 'Superhéroe', desc: 'Jugador 2: A D W y F para pegar', x: 150, y: -140,
        cards: [card('ez_fighter', { CTRL: 'p2', HP: 10 })] },
      { id: 'robot', costume: '🤖', name: 'Robot', desc: 'Lo maneja la compu', x: 150, y: -140,
        cards: [card('ez_fighter', { CTRL: 'cpu', HP: 10 })] },
      { id: 'monstruo', costume: '👹', name: 'Monstruo', desc: 'Rival de la compu, más fuerte', x: 150, y: -140, size: 120,
        cards: [card('ez_fighter', { CTRL: 'cpu', HP: 16 })] },
      { id: 'tarima', costume: '#piedra', name: 'Tarima', desc: 'Plataforma para saltar arriba', rotation: 'none', y: -80, cards: [card('ez_platform')] },
      { id: 'diana', costume: '#diana', name: 'Blanco', desc: 'Aguanta 5 golpes y da un punto', cards: [card('ez_health', { N: 5 }), card('ez_anim', { KIND: 'float' })] },
      { id: 'cajon', costume: '#caja', name: 'Caja rompible', desc: 'Se rompe con 3 golpes', rotation: 'none', y: -150, size: 90,
        cards: [card('ez_health', { N: 3 }), card('ez_platform')] },
      { id: 'pocion', costume: '#corazon', name: 'Energía', desc: 'Le devuelve energía al que la toca', cards: [card('ez_touch', { TARGET: P, ACTION: 'heal_other' }), card('ez_anim', { KIND: 'float' })] },
    ],
    starter: {
      title: 'Mi juego de pelea', background: 'atardecer',
      sprites: [
        ['ninja', { cards: [card('ez_intro', { TEXT: '¡Dejá al robot sin energía para ganar! 🥊' }), card('ez_fighter', { CTRL: 'p1', HP: 10 })] }],
        ['robot', {}],
        ['tarima', { x: 0, y: -80 }],
      ],
    },
  },
  // ------------------------------------------------------------------
  {
    id: 'naves', icon: '🚀', name: 'Naves', colour: '#5B5BF7',
    desc: 'Una nave que dispara y enemigos que bajan del espacio.',
    cards: [
      card('ez_player', { MODE: 'free', V: 7 }), card('ez_shooter', { EMOJI: '⚡', DIR: 'up' }),
      card('ez_spawn', { SECS: 1.2, WHERE: 'top' }), card('ez_move', { MODE: 'fall', V: 2 }),
      card('ez_touch', { TARGET: '_shot_', ACTION: 'zap' }), card('ez_touch', { ACTION: 'hurt_other_boom' }),
      card('ez_health', { N: 5 }), card('ez_lives', { N: 3 }), card('ez_goal', { N: 20 }),
    ],
    pieces: [
      { id: 'nave', costume: '🚀', name: 'Nave', desc: 'Se mueve con flechas y dispara con ESPACIO', role: 'player', x: 0, y: -130, rotation: 'none',
        cards: [card('ez_player', { MODE: 'free', V: 7 }), card('ez_shooter', { EMOJI: '⚡', DIR: 'up' }), card('ez_lives', { N: 3 })] },
      { id: 'marciano', costume: '👾', name: 'Marcianos', desc: 'Bajan sin parar', y: 150,
        cards: [card('ez_spawn', { SECS: 1.2, WHERE: 'top' }), card('ez_move', { MODE: 'fall', V: 2 }),
          card('ez_touch', { TARGET: '_shot_', ACTION: 'zap' }), card('ez_touch', { TARGET: P, ACTION: 'hurt_other_boom' })] },
      { id: 'meteorito', costume: '☄️', name: 'Meteoritos', desc: 'Rápidos y aguantan 3 disparos', y: 150,
        cards: [card('ez_spawn', { SECS: 2.5, WHERE: 'top' }), card('ez_move', { MODE: 'fall', V: 4 }), card('ez_health', { N: 3 }),
          card('ez_touch', { TARGET: '_shot_', ACTION: 'zap' }), card('ez_touch', { TARGET: P, ACTION: 'hurt_other_boom' })] },
      { id: 'ovni', costume: '🛸', name: 'Ovni', desc: 'Va y viene y aguanta 8 disparos', y: 120,
        cards: [card('ez_move', { MODE: 'patrol', V: 3 }), card('ez_health', { N: 8 }), card('ez_touch', { TARGET: '_shot_', ACTION: 'zap' })] },
      { id: 'pulpo', costume: '🐙', name: 'Jefe pulpo', desc: 'Jefe final: rebota y aguanta 20 disparos', size: 150, y: 100,
        cards: [card('ez_move', { MODE: 'bounce', V: 2 }), card('ez_health', { N: 20 }), card('ez_touch', { TARGET: '_shot_', ACTION: 'win' }),
          card('ez_touch', { TARGET: P, ACTION: 'hurt_other' })] },
      { id: 'estrella', costume: '#moneda', name: 'Monedas', desc: 'Caen y dan puntos', y: 150,
        cards: [card('ez_spawn', { SECS: 3, WHERE: 'top' }), card('ez_move', { MODE: 'fall', V: 3 }), card('ez_touch', { TARGET: P, ACTION: 'coin' })] },
      { id: 'vida', costume: '#corazon', name: 'Vidas', desc: 'De vez en cuando cae una vida', y: 150,
        cards: [card('ez_spawn', { SECS: 12, WHERE: 'top' }), card('ez_move', { MODE: 'fall', V: 3 }), card('ez_touch', { TARGET: P, ACTION: 'life' })] },
    ],
    starter: {
      title: 'Mi juego de naves', background: 'espacio',
      sprites: [
        ['nave', { cards: [card('ez_player', { MODE: 'free', V: 7 }), card('ez_shooter', { EMOJI: '⚡', DIR: 'up' }), card('ez_lives', { N: 3 }), card('ez_goal', { N: 20 })] }],
        ['marciano', { x: -100 }],
      ],
    },
  },
  // ------------------------------------------------------------------
  {
    id: 'atrapar', icon: '🧺', name: 'Atrapar', colour: '#2FAF5A',
    desc: 'Cosas que caen del cielo: atrapá las buenas y esquivá las malas.',
    cards: [
      card('ez_player', { MODE: 'lr', V: 8 }), card('ez_spawn', { SECS: 1, WHERE: 'top' }), card('ez_move', { MODE: 'fall', V: 4 }),
      card('ez_touch', { ACTION: 'coin' }), card('ez_touch', { ACTION: 'hurt_other_boom' }), card('ez_touch', { ACTION: 'life' }),
      card('ez_goal', { N: 15 }), card('ez_lives', { N: 3 }), card('ez_timer', { SECS: 30, RESULT: 'lose' }),
    ],
    pieces: [
      { id: 'canasta', costume: '🧺', name: 'Canasta', desc: 'Se mueve a los costados', role: 'player', x: 0, y: -145,
        cards: [card('ez_player', { MODE: 'lr', V: 8 })] },
      { id: 'manzana', costume: '🍎', name: 'Manzanas', desc: 'Caen y dan puntos', y: 150,
        cards: [card('ez_spawn', { SECS: 1, WHERE: 'top' }), card('ez_move', { MODE: 'fall', V: 4 }), card('ez_touch', { TARGET: P, ACTION: 'coin' })] },
      { id: 'banana', costume: '🍌', name: 'Bananas', desc: 'Caen más rápido', y: 150,
        cards: [card('ez_spawn', { SECS: 1.8, WHERE: 'top' }), card('ez_move', { MODE: 'fall', V: 6 }), card('ez_touch', { TARGET: P, ACTION: 'coin' })] },
      { id: 'gemas', costume: '#gema', name: 'Gemas', desc: 'Raras y brillantes', y: 150,
        cards: [card('ez_spawn', { SECS: 4, WHERE: 'top' }), card('ez_move', { MODE: 'fall', V: 5 }), card('ez_touch', { TARGET: P, ACTION: 'coin' })] },
      { id: 'bomba', costume: '#bomba', name: 'Bombas', desc: '¡Esquivalas! Te sacan una vida', y: 150,
        cards: [card('ez_spawn', { SECS: 2, WHERE: 'top' }), card('ez_move', { MODE: 'fall', V: 5 }), card('ez_touch', { TARGET: P, ACTION: 'hurt_other_boom' })] },
      { id: 'vida', costume: '#corazon', name: 'Vidas', desc: 'Una vida extra cada tanto', y: 150,
        cards: [card('ez_spawn', { SECS: 10, WHERE: 'top' }), card('ez_move', { MODE: 'fall', V: 3 }), card('ez_touch', { TARGET: P, ACTION: 'life' })] },
      { id: 'arbol', costume: '#arbol', name: 'Árbol', desc: 'Decoración', y: -110, rotation: 'none', cards: [] },
    ],
    starter: {
      title: 'Mi juego de atrapar', background: 'pasto',
      sprites: [
        ['canasta', { cards: [card('ez_say', { TEXT: '¡Atrapá las manzanas, esquivá las bombas!' }), card('ez_player', { MODE: 'lr', V: 8 }), card('ez_goal', { N: 15 }), card('ez_lives', { N: 3 })] }],
        ['manzana', { x: -120 }],
        ['bomba', { x: 120 }],
      ],
    },
  },
  // ------------------------------------------------------------------
  {
    id: 'carreras', icon: '🏃', name: 'Esquivar', colour: '#2F9BFF',
    desc: 'Las cosas vienen desde la derecha: esquivalas el mayor tiempo posible.',
    cards: [
      card('ez_player', { MODE: 'ud', V: 6 }), card('ez_spawn', { SECS: 1.2, WHERE: 'right' }), card('ez_move', { MODE: 'left', V: 5 }),
      card('ez_touch', { ACTION: 'hurt_other_boom' }), card('ez_touch', { ACTION: 'coin' }), card('ez_timer', { SECS: 30, RESULT: 'win' }),
      card('ez_lives', { N: 3 }),
    ],
    pieces: [
      { id: 'pajaro', costume: '🐤', name: 'Pajarito', desc: 'Sube y baja con las flechas', role: 'player', x: -170, y: 0,
        cards: [card('ez_player', { MODE: 'ud', V: 6 }), card('ez_anim', { KIND: 'pulse' })] },
      { id: 'roca', costume: '🪨', name: 'Rocas', desc: 'Vienen volando: ¡esquivalas!', x: 230,
        cards: [card('ez_spawn', { SECS: 1.2, WHERE: 'right' }), card('ez_move', { MODE: 'left', V: 5 }), card('ez_touch', { TARGET: P, ACTION: 'hurt_other_boom' })] },
      { id: 'cuervo', costume: '🦅', name: 'Águilas', desc: 'Muy rápidas', x: 230,
        cards: [card('ez_spawn', { SECS: 2.6, WHERE: 'right' }), card('ez_move', { MODE: 'left', V: 8 }), card('ez_touch', { TARGET: P, ACTION: 'hurt_other' })] },
      { id: 'moneda', costume: '#moneda', name: 'Monedas', desc: 'Vienen desde la derecha', x: 230,
        cards: [card('ez_spawn', { SECS: 1.6, WHERE: 'right' }), card('ez_move', { MODE: 'left', V: 4 }), card('ez_touch', { TARGET: P, ACTION: 'coin' })] },
      { id: 'vida', costume: '#corazon', name: 'Vidas', desc: 'Una vida extra cada tanto', x: 230,
        cards: [card('ez_spawn', { SECS: 9, WHERE: 'right' }), card('ez_move', { MODE: 'left', V: 4 }), card('ez_touch', { TARGET: P, ACTION: 'life' })] },
      { id: 'nubes', costume: '#nube', name: 'Nubes', desc: 'Decoración que pasa', x: 230, size: 70, rotation: 'none',
        cards: [card('ez_spawn', { SECS: 3, WHERE: 'right' }), card('ez_move', { MODE: 'left', V: 2 })] },
    ],
    starter: {
      title: 'Mi juego de esquivar', background: 'cielo',
      sprites: [
        ['pajaro', { cards: [card('ez_say', { TEXT: '¡Aguantá 30 segundos!' }), card('ez_player', { MODE: 'ud', V: 6 }), card('ez_lives', { N: 3 }), card('ez_timer', { SECS: 30, RESULT: 'win' })] }],
        ['nubes', {}],
        ['roca', {}],
        ['moneda', {}],
      ],
    },
  },
  // ------------------------------------------------------------------
  {
    id: 'laberinto', icon: '🧩', name: 'Laberinto', colour: '#7C5CFF',
    desc: 'Paredes que no se atraviesan, fantasmas que persiguen y un premio al final.',
    cards: [
      card('ez_player', { MODE: 'free', V: 4 }), card('ez_wall'), card('ez_chase', { V: 1 }), card('ez_move', { MODE: 'patrol', V: 2 }),
      card('ez_touch', { ACTION: 'win' }), card('ez_touch', { ACTION: 'next' }), card('ez_touch', { ACTION: 'reset_other' }), card('ez_touch', { ACTION: 'teleport_other' }),
      card('ez_touch', { ACTION: 'coin' }),
    ],
    pieces: [
      { id: 'raton', costume: '🐭', name: 'Ratón', desc: 'Se mueve con las flechas', role: 'player', x: -205, y: -145, size: 70,
        cards: [card('ez_player', { MODE: 'free', V: 4 })] },
      { id: 'pared', costume: '#pared', name: 'Pared', desc: 'Nadie la atraviesa', rotation: 'none', cards: [card('ez_wall')] },
      { id: 'ladrillos', costume: '#ladrillo', name: 'Ladrillos', desc: 'Otra pared', rotation: 'none', cards: [card('ez_wall')] },
      { id: 'queso', costume: '🧀', name: 'Queso', desc: 'Al llegar, ¡ganás!', x: 205, y: 145, size: 70,
        cards: [card('ez_touch', { TARGET: P, ACTION: 'win' }), card('ez_anim', { KIND: 'pulse' })] },
      { id: 'puerta', costume: '🚪', name: 'Puerta', desc: 'Al entrar, pasás al siguiente nivel (o al que elijas, o ganás)', size: 70, rotation: 'none',
        cards: [card('ez_door', { TARGET: P, DEST: 'next' }), card('ez_anim', { KIND: 'pulse' })] },
      { id: 'fantasma', costume: '👻', name: 'Fantasma', desc: 'Te persigue (atraviesa paredes)', x: 200, y: -140, size: 70,
        cards: [card('ez_chase', { TARGET: P, V: 1 }), card('ez_touch', { TARGET: P, ACTION: 'reset_other' }), card('ez_anim', { KIND: 'float' })] },
      { id: 'gato', costume: '🐱', name: 'Gato guardián', desc: 'Patrulla y te manda al inicio', size: 70, body: 'off',
        cards: [card('ez_move', { MODE: 'updown', V: 2 }), card('ez_touch', { TARGET: P, ACTION: 'reset_other' })] },
      { id: 'portal', costume: '#portal', name: 'Portal', desc: 'Te teletransporta', size: 70, rotation: 'none',
        cards: [card('ez_touch', { TARGET: P, ACTION: 'teleport_other' })] },
      { id: 'gema', costume: '#gema', name: 'Gema', desc: '+1 punto', size: 80, cards: [card('ez_touch', { TARGET: P, ACTION: 'coin' })] },
    ],
    starter: {
      title: 'Mi laberinto', background: 'noche',
      sprites: [
        ['raton', { cards: [card('ez_say', { TEXT: '¡Llegá al queso! 🧀' }), card('ez_player', { MODE: 'free', V: 4 })] }],
        ['queso', {}],
        ...[[-120, -152], [-120, -96], [-120, -40], [-120, 16], [0, 152], [0, 96], [0, 40], [0, -16], [120, -152], [120, -96], [120, -40], [120, 16]]
          .map(([x, y]) => ['pared', { x, y }]),
        ['fantasma', {}],
      ],
    },
  },
  // ------------------------------------------------------------------
  {
    id: 'didacticos', icon: '🧠', name: 'Didácticos', colour: '#0E9F9A',
    desc: 'Cofres y personajes que hacen preguntas: sumas, tablas, palabras o lo que vos quieras.',
    cards: [
      card('ez_quiz', { WHO: '_tap_', TOPIC: 'sum' }), card('ez_quiz', { TOPIC: 'mul' }), card('ez_quiz_custom', { WHO: '_tap_' }),
      card('ez_player', { MODE: 'free', V: 5 }), card('ez_say'), card('ez_goal', { N: 5 }), card('ez_lives', { N: 3 }), card('ez_timer', { SECS: 60, RESULT: 'lose' }),
    ],
    pieces: [
      { id: 'explorador', costume: '🐱', name: 'Explorador', desc: 'Camina con las flechas hasta los cofres', role: 'player', x: -190, y: -120,
        cards: [card('ez_player', { MODE: 'free', V: 5 })] },
      { id: 'cofre_sumas', costume: '#cofre', name: 'Cofre de sumas', desc: 'Al tocarlo pregunta una suma', rotation: 'none',
        cards: [card('ez_quiz', { WHO: P, TOPIC: 'sum', RIGHT: 'coin', WRONG: 'none' })] },
      { id: 'cofre_restas', costume: '#cofre', name: 'Cofre de restas', desc: 'Pregunta una resta', rotation: 'none',
        cards: [card('ez_quiz', { WHO: P, TOPIC: 'sub', RIGHT: 'coin', WRONG: 'none' })] },
      { id: 'cofre_tablas', costume: '#cofre', name: 'Cofre de tablas', desc: 'Pregunta una multiplicación', rotation: 'none',
        cards: [card('ez_quiz', { WHO: P, TOPIC: 'mul', RIGHT: 'coin', WRONG: 'none' })] },
      { id: 'cofre_palabras', costume: '#cofre', name: 'Cofre de palabras', desc: '¿Cómo se escribe…?', rotation: 'none',
        cards: [card('ez_quiz', { WHO: P, TOPIC: 'spell', RIGHT: 'coin', WRONG: 'none' })] },
      { id: 'buho', costume: '🦉', name: 'Búho maestro', desc: 'Tocalo: pregunta lo que vos escribas', body: 'off',
        cards: [card('ez_quiz_custom', { WHO: '_tap_', RIGHT: 'point' }), card('ez_anim', { KIND: 'float' })] },
      { id: 'contador', costume: '🎈', name: 'Globo contador', desc: 'Tocalo: ¿cuántos hay?', cards: [card('ez_quiz', { WHO: '_tap_', TOPIC: 'count', RIGHT: 'coin_move' }), card('ez_anim', { KIND: 'float' })] },
      { id: 'siguiente', costume: '🔢', name: 'Número que sigue', desc: 'Tocalo: series de números', cards: [card('ez_quiz', { WHO: '_tap_', TOPIC: 'next', RIGHT: 'coin_move' })] },
    ],
    starter: {
      title: 'Mi juego de preguntas', background: 'pasto',
      sprites: [
        ['explorador', { cards: [card('ez_say', { TEXT: '¡Abrí los 3 cofres respondiendo bien!' }), card('ez_player', { MODE: 'free', V: 5 }), card('ez_goal', { N: 3 })] }],
        ['cofre_sumas', { x: -40, y: 110 }],
        ['cofre_restas', { x: 170, y: 120 }],
        ['cofre_tablas', { x: 170, y: -110 }],
      ],
    },
  },
];

export const genreById = (id) => GENRES.find((g) => g.id === id) || GENRES[0];

// ---------- armar objetos a partir de las piezas ----------
/** Los programas de una pieza: sus tarjetas (se abren con su botón 🔍 para ver los bloques de verdad). */
const cardsWorkspace = (cards) => (cards.length ? {
  blocks: { languageVersion: 0, blocks: cards.map((c, i) => ({ type: c.type, x: 20, y: 20 + i * 90, ...(Object.keys(c.fields || {}).length ? { fields: { ...c.fields } } : {}) })) },
} : null);

/** Bloques que solo usa el que maneja alguien: teclas, seguir al dedo (o una tarjeta de jugador sin abrir). */
function isPlayerBlock(b) {
  if (b.type === 'ez_player' || b.type === 'ez_platformer') return true;
  if (b.type === 'ez_fighter') return b.fields?.CTRL !== 'cpu';
  if (b.type === 'se_key') return true;
  if (b.type === 'mo_approach' && b.fields?.TARGET === '_pointer_') return true;
  return false;
}
function hasPlayerBlock(b) {
  if (!b || typeof b !== 'object') return false;
  if (b.type && isPlayerBlock(b)) return true;
  return Object.values(b).some((v) => (Array.isArray(v) ? v.some(hasPlayerBlock) : hasPlayerBlock(v)));
}

/** ¿Cuál es el jugador? El que se maneja con teclas o con el dedo (o el primero). */
export function findPlayerId(sprites) {
  const has = (s) => hasPlayerBlock(s.blocks?.blocks?.blocks || []);
  return (sprites.find(has) || sprites[0])?.id || null;
}

/** Las variables que usan los bloques de estos objetos (p. ej. "⏱️ tiempo" de la cuenta regresiva). */
export function variablesIn(sprites) {
  const out = new Set();
  const walk = (o) => {
    if (!o || typeof o !== 'object') return;
    if (o.fields?.VAR?.name) out.add(o.fields.VAR.name);
    Object.values(o).forEach(walk);
  };
  sprites.forEach((s) => walk(s.blocks?.blocks));
  return [...out];
}

function resolve(cards, playerId) {
  return cards.map((c) => {
    const fields = { ...c.fields };
    for (const k of Object.keys(fields)) if (fields[k] === P) fields[k] = playerId || '_none_';
    return { ...c, fields };
  });
}

function uniqueName(base, taken) {
  let n = base, i = 2;
  while (taken.has(n)) n = `${base} ${i++}`;
  taken.add(n);
  return n;
}

/** Crea el objeto de una pieza para agregarlo al proyecto. */
export function makePieceSprite(piece, sprites, over = {}) {
  const taken = new Set(sprites.map((s) => s.name));
  const playerId = piece.role === 'player' ? null : findPlayerId(sprites);
  const cards = resolve(over.cards || piece.cards, playerId);
  return {
    id: over.id || uid(), name: uniqueName(over.name || piece.name, taken), costumes: [piece.costume], costume: 0,
    x: over.x ?? piece.x ?? Math.round(Math.random() * 300 - 150),
    y: over.y ?? piece.y ?? Math.round(Math.random() * 180 - 60),
    dir: 90, size: piece.size || 100, visible: true, rotation: piece.rotation || 'lr',
    ...(piece.body ? { body: piece.body } : {}),
    blocks: cardsWorkspace(cards),
  };
}

/** El juego medio armado de un género. */
export function makeStarter(genre) {
  const g = typeof genre === 'string' ? genreById(genre) : genre;
  const sprites = [];
  // primero el jugador, así las demás piezas lo encuentran
  for (const [pid, over] of g.starter.sprites) {
    const piece = g.pieces.find((p) => p.id === pid);
    sprites.push(makePieceSprite(piece, sprites, over));
  }
  return {
    version: 1, mode: 'facil', genre: g.id, title: g.starter.title, author: '', background: g.starter.background,
    variables: variablesIn(sprites), controls: 'auto', sprites,
  };
}
