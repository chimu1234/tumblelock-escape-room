// inventory-score.js — loose vs satchel vs held, treasures, timer, score.
// Loose items slide when the house turns; satchel keys never do. The one
// item you HOLD through a turn stays in your hands. Nothing is destroyed.
'use strict';
var TL = window.TL = {};

/* Item definitions. loc: a room name, or 'inv' (in your hands). */
TL.ITEMS = {
  oil:     { name: 'OIL CAN',     kind: 'tool',     home: 'hall',   pos: { hall: [30, 74], pantry: [62, 66], study: [70, 74], boiler: [24, 70] } },
  rope:    { name: 'ROPE',        kind: 'tool',     home: 'hall',   pos: { hall: [82, 34], pantry: [30, 30], study: [18, 40], boiler: [78, 66] } },
  wrench:  { name: 'WRENCH',      kind: 'tool',     home: 'study',  pos: { hall: [55, 76], pantry: [76, 70], study: [84, 36], boiler: [50, 76] } },
  teapot:  { name: 'GOLD TEAPOT', kind: 'treasure', home: 'pantry', pos: { hall: [44, 78], pantry: [84, 30], study: [30, 76], boiler: [66, 76] } },
  compass: { name: 'GOLD COMPASS',kind: 'treasure', home: 'study',  pos: { hall: [62, 78], pantry: [18, 72], study: [60, 68], boiler: [36, 78] } },
  idol:    { name: 'GOLD IDOL',   kind: 'treasure', home: 'boiler', pos: { hall: [70, 78], pantry: [48, 76], study: [44, 78], boiler: [84, 62] } }
};
TL.KEYS = {
  brass:  { name: 'BRASS KEY',  opens: 'Study door' },
  iron:   { name: 'IRON KEY',   opens: 'Boiler door' },
  silver: { name: 'SILVER KEY', opens: 'Exit door' }
};

/* Where un-held loose items slide at each lock. Authored, never random. */
TL.SLIDE_TABLE = {
  1: { oil: 'boiler', rope: 'pantry', wrench: 'study', teapot: 'hall', compass: 'hall', idol: 'hall' },
  2: { oil: 'pantry', rope: 'hall',   wrench: 'study', teapot: 'hall', compass: 'hall', idol: 'hall' },
  3: { oil: 'pantry', rope: 'pantry', wrench: 'boiler', teapot: 'hall', compass: 'hall', idol: 'hall' }
};
TL.ROOM_NAMES = { hall: 'HALL', pantry: 'PANTRY', study: 'STUDY', boiler: 'BOILER' };

function freshState() {
  var loc = {};
  Object.keys(TL.ITEMS).forEach(function (id) { loc[id] = TL.ITEMS[id].home; });
  return {
    turn: 0, locks: 0, room: 'hall', timeLeft: 720, hintsUsed: 0,
    clues: {}, keys: {}, loc: loc, seenSlid: {},
    rugLifted: false, drained: false, studyOpen: false, safeOpen: false,
    boilerOpen: false, pipeOpen: false, valveStep: 0, silverOut: false,
    exitOpen: false, over: false, won: false, frozen: false,
    sayText: 'The door clicks shut behind you. The house is listening.'
  };
}
TL.state = freshState();
TL.resetState = function () { TL.state = freshState(); };

TL.looseInHands = function (s) {
  return Object.keys(TL.ITEMS).filter(function (id) { return s.loc[id] === 'inv'; });
};
TL.hasItem = function (s, id) { return s.loc[id] === 'inv'; };
TL.treasuresHeld = function (s) {
  return TL.looseInHands(s).filter(function (id) { return TL.ITEMS[id].kind === 'treasure'; }).length;
};
TL.clueCount = function (s) { return Object.keys(s.clues).length; };

TL.fmtTime = function (sec) {
  sec = Math.max(0, Math.ceil(sec));
  var m = Math.floor(sec / 60), r = sec % 60;
  return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
};

/* Score: time is money, treasure is greed priced, thoroughness pays once. */
TL.scoreOf = function (s) {
  var bonus = TL.clueCount(s) === 9 ? 250 : 0;
  return Math.max(0, Math.ceil(s.timeLeft) * 10 + TL.treasuresHeld(s) * 500 + bonus - s.hintsUsed * 100);
};
TL.gradeOf = function (score) {
  return score >= 6000 ? 'S' : score >= 4500 ? 'A' : score >= 3000 ? 'B' : 'C';
};

/* Timer: 12:00 of pressure. Penalties bite the same clock. */
TL.penalize = function (s, seconds, why) {
  s.timeLeft = Math.max(0, s.timeLeft - seconds);
  TL.say(why + '  (-0:' + seconds + ')');
  TL.renderTop();
  if (s.timeLeft <= 0 && !s.over) TL.loseGame();
};

/* ---- hand-drawn SVG icons (no emoji, no external art) ---- */
TL.icon = function (id) {
  var gold = '#ffd968', amber = '#ffb340', paper = '#f4e8cf', teal = '#57c7b8', red = '#ff5147';
  var paths = {
    oil: '<path d="M26 58 L34 26 L52 26 L60 58 Z" fill="' + amber + '"/><rect x="38" y="16" width="12" height="12" fill="' + paper + '"/><path d="M52 26 L70 10 L76 16 L60 34 Z" fill="' + paper + '"/><rect x="30" y="40" width="28" height="8" fill="#8a4d12"/>',
    rope: '<ellipse cx="42" cy="34" rx="27" ry="15" fill="none" stroke="#d9a45b" stroke-width="9"/><ellipse cx="42" cy="50" rx="27" ry="15" fill="none" stroke="#b97f35" stroke-width="9"/><ellipse cx="42" cy="66" rx="27" ry="14" fill="none" stroke="#d9a45b" stroke-width="9"/><path d="M66 70 Q84 78 78 88" fill="none" stroke="#d9a45b" stroke-width="8" stroke-linecap="round"/>',
    wrench: '<path d="M58 12 a17 17 0 1 0 14 24 L34 74 a8 8 0 0 1-11-11 L61 25 a17 17 0 0 0-3-13z" fill="#c8d4d8"/><circle cx="60" cy="30" r="7" fill="#123a3f"/>',
    teapot: '<ellipse cx="44" cy="54" rx="27" ry="20" fill="' + gold + '"/><path d="M70 46 L88 34 L84 52 L68 58Z" fill="' + gold + '"/><path d="M18 48 Q4 54 16 66" fill="none" stroke="' + gold + '" stroke-width="7"/><rect x="38" y="28" width="12" height="8" fill="#b97f35"/><circle cx="44" cy="24" r="6" fill="' + gold + '"/>',
    compass: '<circle cx="44" cy="46" r="30" fill="' + gold + '"/><circle cx="44" cy="46" r="23" fill="' + paper + '"/><path d="M44 28 L51 46 L44 64 L37 46Z" fill="' + red + '"/><path d="M26 46 L44 39 L62 46 L44 53Z" fill="#123a3f"/><rect x="39" y="6" width="10" height="12" fill="#b97f35"/>',
    idol: '<rect x="30" y="66" width="28" height="14" fill="#b97f35"/><path d="M28 66 L34 30 Q44 18 54 30 L60 66Z" fill="' + gold + '"/><circle cx="38" cy="42" r="4" fill="#123a3f"/><circle cx="50" cy="42" r="4" fill="#123a3f"/><path d="M36 56 Q44 61 52 56" fill="none" stroke="#8a4d12" stroke-width="4"/>',
    brass: '<circle cx="30" cy="30" r="17" fill="none" stroke="' + amber + '" stroke-width="9"/><path d="M42 42 L76 76 M62 62 L74 50 M72 72 L84 60" stroke="' + amber + '" stroke-width="10" stroke-linecap="round"/>',
    iron: '<circle cx="30" cy="30" r="17" fill="none" stroke="#c8d4d8" stroke-width="9"/><path d="M42 42 L76 76 M62 62 L74 50 M72 72 L84 60" stroke="#c8d4d8" stroke-width="10" stroke-linecap="round"/>',
    silver: '<circle cx="30" cy="30" r="17" fill="none" stroke="#eef4f6" stroke-width="9"/><path d="M42 42 L76 76 M62 62 L74 50 M72 72 L84 60" stroke="#eef4f6" stroke-width="10" stroke-linecap="round"/>',
    door: '<rect x="24" y="8" width="42" height="76" rx="4" fill="#6b4423"/><rect x="31" y="16" width="28" height="26" fill="none" stroke="' + amber + '" stroke-width="4"/><rect x="31" y="50" width="28" height="26" fill="none" stroke="' + amber + '" stroke-width="4"/><circle cx="60" cy="47" r="5" fill="' + gold + '"/>',
    hatch: '<rect x="10" y="34" width="70" height="34" rx="5" fill="#6b4423"/><path d="M10 51 H80 M28 34 V68 M46 34 V68 M64 34 V68" stroke="' + amber + '" stroke-width="4"/><path d="M38 78 L45 88 L52 78" fill="none" stroke="' + teal + '" stroke-width="6" stroke-linecap="round"/>',
    portrait: '<rect x="18" y="8" width="54" height="70" fill="#3a2a14" stroke="' + gold + '" stroke-width="5"/><circle cx="45" cy="36" r="13" fill="' + paper + '"/><path d="M28 78 Q45 52 62 78Z" fill="' + teal + '"/>',
    rug: '<path d="M8 62 L82 62 L72 82 L18 82Z" fill="#8e2f35"/><path d="M16 68 H74 M22 76 H68" stroke="' + amber + '" stroke-width="4"/><path d="M14 62 L30 40 L44 52" fill="none" stroke="' + paper + '" stroke-width="5" stroke-linecap="round"/>',
    hooks: '<rect x="10" y="26" width="70" height="10" fill="#6b4423"/><path d="M24 36 v12 a7 7 0 0 0 14 0 M52 36 v12 a7 7 0 0 0 14 0" fill="none" stroke="' + gold + '" stroke-width="6" stroke-linecap="round"/><path d="M66 36 l8 26 h-16z" fill="' + teal + '"/>',
    sink: '<path d="M12 44 H78 L70 72 H20Z" fill="#c8d4d8"/><path d="M45 44 V24 a10 10 0 0 1 20 0" fill="none" stroke="#c8d4d8" stroke-width="8"/><circle cx="45" cy="72" r="5" fill="#123a3f"/>',
    valve: '<circle cx="45" cy="45" r="24" fill="none" stroke="' + red + '" stroke-width="9"/><path d="M45 21 V69 M21 45 H69 M28 28 L62 62 M62 28 L28 62" stroke="' + red + '" stroke-width="7"/><circle cx="45" cy="45" r="8" fill="' + paper + '"/>',
    shelf: '<rect x="8" y="30" width="74" height="8" fill="#6b4423"/><rect x="8" y="62" width="74" height="8" fill="#6b4423"/><rect x="16" y="12" width="12" height="18" fill="' + teal + '"/><rect x="32" y="16" width="10" height="14" fill="' + amber + '"/><rect x="56" y="44" width="14" height="18" fill="#8e2f35"/><rect x="20" y="46" width="11" height="16" fill="' + paper + '"/>',
    bookcase: '<rect x="14" y="6" width="62" height="80" fill="#4a2f18"/><path d="M14 32 H76 M14 58 H76" stroke="' + amber + '" stroke-width="4"/><rect x="20" y="12" width="9" height="20" fill="#8e2f35"/><rect x="32" y="12" width="9" height="20" fill="' + teal + '"/><rect x="44" y="12" width="9" height="20" fill="' + amber + '"/><rect x="24" y="38" width="9" height="20" fill="' + paper + '"/><rect x="40" y="38" width="9" height="20" fill="#5b7fb9"/><rect x="54" y="64" width="14" height="18" fill="' + teal + '"/>',
    safe: '<rect x="12" y="14" width="66" height="62" rx="7" fill="#2c3e44" stroke="#c8d4d8" stroke-width="4"/><circle cx="45" cy="45" r="17" fill="none" stroke="' + gold + '" stroke-width="6"/><path d="M45 32 V45 L55 51" stroke="' + gold + '" stroke-width="5" stroke-linecap="round"/><rect x="66" y="38" width="7" height="14" fill="' + gold + '"/>',
    desk: '<rect x="8" y="42" width="74" height="10" fill="#6b4423"/><path d="M16 52 V80 M74 52 V80" stroke="#6b4423" stroke-width="8"/><rect x="30" y="28" width="30" height="14" fill="' + paper + '"/><path d="M35 35 h20" stroke="#8a4d12" stroke-width="3"/>',
    globe: '<circle cx="45" cy="40" r="27" fill="#5b7fb9"/><path d="M26 30 Q40 22 48 34 Q60 44 70 36 M30 56 Q46 66 62 54" fill="none" stroke="' + greenish() + '" stroke-width="7"/><path d="M45 67 V78 M30 82 H60" stroke="' + gold + '" stroke-width="6" stroke-linecap="round"/>',
    pipes: '<path d="M10 30 H80 M10 58 H80" stroke="#9fb4ba" stroke-width="13"/><path d="M30 30 V58 M62 30 V58" stroke="#7d949c" stroke-width="11"/><circle cx="46" cy="44" r="11" fill="' + amber + '"/><circle cx="46" cy="44" r="5" fill="#123a3f"/>',
    gauge: '<circle cx="45" cy="46" r="31" fill="' + paper + '" stroke="' + amber + '" stroke-width="6"/><path d="M45 46 L63 30" stroke="' + red + '" stroke-width="6" stroke-linecap="round"/><path d="M24 60 A26 26 0 0 1 66 60" fill="none" stroke="#123a3f" stroke-width="4"/><circle cx="45" cy="46" r="6" fill="#123a3f"/>',
    scuttle: '<path d="M20 34 H70 L62 80 H28Z" fill="#2c3e44"/><ellipse cx="45" cy="32" rx="25" ry="9" fill="#14181a"/><circle cx="34" cy="28" r="8" fill="#26262a"/><circle cx="52" cy="26" r="9" fill="#1c1c20"/><path d="M70 40 L84 22" stroke="#c8d4d8" stroke-width="6" stroke-linecap="round"/>',
    card: '<rect x="16" y="14" width="58" height="64" rx="5" fill="' + paper + '"/><path d="M26 32 h38 M26 46 h38 M26 60 h26" stroke="#8a4d12" stroke-width="5" stroke-linecap="round"/>',
    chart: '<rect x="12" y="12" width="66" height="66" fill="' + paper + '"/><path d="M22 66 L38 44 L50 54 L68 26" fill="none" stroke="' + red + '" stroke-width="6" stroke-linejoin="round"/><path d="M22 74 H72" stroke="#123a3f" stroke-width="4"/>',
    stencil: '<rect x="10" y="18" width="70" height="54" fill="rgba(0,0,0,.25)" stroke="' + amber + '" stroke-width="4" stroke-dasharray="8 6"/><path d="M24 38 h42 M24 54 h30" stroke="' + paper + '" stroke-width="7" stroke-linecap="round"/>',
    book: '<path d="M24 14 h34 a8 8 0 0 1 8 8 v52 h-34 a8 8 0 0 1-8-8z" fill="#8e2f35"/><path d="M24 66 a8 8 0 0 1 8-8 h34" fill="none" stroke="' + paper + '" stroke-width="5"/><path d="M36 28 v26" stroke="' + gold + '" stroke-width="6"/>'
  };
  function greenish() { return '#57d977'; }
  return '<svg viewBox="0 0 90 90" aria-hidden="true">' + (paths[id] || paths.card) + '</svg>';
};
