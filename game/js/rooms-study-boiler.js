// rooms-study-boiler.js — Study (lock 1's prize) and Boiler (lock 2's prize).
// Rotation creates the clues here: the bookcase only uncovers 7-3-9 at 90°,
// and the valve order is spent cross-room, exactly as the safe note chained it.
'use strict';

TL.ROOMS.study = {
  spots: [
    { id: 'bookcase', name: 'BOOKCASE', icon: 'bookcase', big: true,
      pos: [[22, 46], [76, 52], [76, 40], [30, 40]],
      tag: function (s) { return s.turn === 0 ? 'AGAINST THE WALL' : 'SLID ACROSS!'; },
      act: function (s) {
        TL.say(s.turn === 0
          ? 'A bookcase, heavy as a secret. It hides the whole west wall.'
          : 'The turn slid the bookcase across the room. Look what it was hiding.');
      } },
    { id: 'scrawl', name: '7 – 3 – 9', icon: 'stencil', cls: 'clueface', big: true, pos: [17, 30],
      show: function (s) { return s.turn >= 1; },
      tag: function (s) { return s.clues[2] ? 'CLUE 2/9' : 'CHALKED HUGE'; },
      act: function () {
        TL.findClue(2, 'CLUE 2/9 — ' + TL.CLUES[2].text + ' A safe code, surely.');
        TL.renderAll();
      } },
    { id: 'safe', name: 'DESK SAFE', icon: 'safe', big: true, pos: [28, 66],
      tag: function (s) { return s.safeOpen ? 'OPEN' : 'KEYPAD — 3 DIGITS'; },
      act: function (s) {
        if (s.safeOpen) { TL.say('The safe stands open: iron key taken, note read, nothing left but felt lining.'); return; }
        TL.openKeypad();
      } },
    { id: 'desk', name: 'DESK', icon: 'desk', pos: [50, 84],
      tag: function (s) { return s.loc.wrench === 'study' && s.turn >= 2 ? 'WRENCH LANDED HERE' : 'PAPERS'; },
      act: function (s) {
        TL.say(s.loc.wrench === 'study' && s.turn >= 2
          ? 'The WRENCH slid onto the desk when the house turned. Fetch it — the Boiler is waiting.'
          : 'Papers, an inkwell, a ruler snapped in two. The desk keeps no secrets.');
      } },
    { id: 'globe', name: 'GLOBE', icon: 'globe', pos: [60, 34],
      tag: function (s) { return s.loc.compass === 'study' ? 'SOMETHING GOLD' : 'SPINNING SLOWLY'; },
      act: function (s) {
        TL.say(s.loc.compass === 'study'
          ? 'Inside the globe\'s stand: a GOLD COMPASS, loose. Greed has a handle.'
          : 'The globe spins slowly, showing oceans that moved when the house did.');
      } },
    { id: 'spines', name: 'BOOK SPINES', icon: 'book', pos: [88, 62],
      show: function (s) { return s.turn >= 2; },
      tag: function (s) { return s.clues[8] ? 'CLUE 8/9' : 'READ TOP TO BOTTOM'; },
      act: function () { TL.findClue(8, 'CLUE 8/9 — ' + TL.CLUES[8].text); TL.renderAll(); } }
  ]
};

var VALVE_ORDER = ['red', 'blue', 'green'];
function valveSpot(color, x) {
  return {
    id: 'valve-' + color, name: color.toUpperCase() + ' VALVE', icon: 'valve', pos: [x, 62],
    tag: function (s) {
      if (s.silverOut) return 'VENTED';
      if (!s.pipeOpen) return 'NO PRESSURE';
      return 'STEP ' + (s.valveStep + 1) + ' OF 3';
    },
    act: function (s) {
      if (!s.pipeOpen) { TL.say('The ' + color + ' valve spins freely — no pressure behind it. Open the pipe union first.'); return; }
      if (s.silverOut) { TL.say('Vented and quiet. The tray below already gave up its silver.'); return; }
      if (VALVE_ORDER[s.valveStep] === color) {
        s.valveStep++; TL.sound('valve');
        if (s.valveStep === 3) {
          s.silverOut = true; TL.sound('key');
          TL.say('RED… BLUE… GREEN. The condensate tray pops open: the SILVER KEY, steaming gently.');
        } else {
          TL.say(color.toUpperCase() + ' vents with a sigh. ' + (3 - s.valveStep) + ' to go — remember the note.');
        }
        TL.renderAll();
      } else {
        s.valveStep = 0; TL.sound('steam');
        TL.penalize(s, 15, 'Wrong valve! Steam bursts out and the sequence resets.');
        TL.renderAll();
      }
    }
  };
}

TL.ROOMS.boiler = {
  spots: [
    { id: 'pipes', name: 'PIPE UNION', icon: 'pipes', big: true, pos: [34, 34],
      tag: function (s) {
        if (s.pipeOpen) return 'OPEN — STEAMING';
        return TL.hasItem(s, 'wrench') ? 'USE WRENCH' : 'NEEDS A WRENCH';
      },
      act: function (s) {
        if (s.pipeOpen) { TL.say('The union gapes, breathing steam. The gauge glass is clearing.'); return; }
        if (!TL.hasItem(s, 'wrench')) {
          TL.sound('locked');
          TL.say('The union is seized. It wants a WRENCH — yours is in the ' +
            TL.ROOM_NAMES[s.loc.wrench] + (s.loc.wrench === 'inv' ? '' : '') + '.');
          return;
        }
        s.pipeOpen = true; TL.sound('valve');
        TL.findClue(4, 'CLUE 4/9 — ' + TL.CLUES[4].text + ' The three vent valves hiss awake.');
        TL.renderAll();
      } },
    { id: 'gauge', name: 'PRESSURE GAUGE', icon: 'gauge', pos: [58, 28],
      tag: function (s) { return s.clues[4] ? 'CLUE 4/9' : 'FOGGED GLASS'; },
      act: function (s) {
        if (s.pipeOpen) TL.findClue(4, 'CLUE 4/9 — ' + TL.CLUES[4].text);
        else TL.say('The gauge glass is fogged white. Steam would clear it — or hide it forever.');
        TL.renderAll();
      } },
    valveSpot('red', 22), valveSpot('blue', 42), valveSpot('green', 62),
    { id: 'tray', name: 'CONDENSATE TRAY', icon: 'sink', pos: [42, 84],
      show: function (s) { return s.silverOut; },
      tag: function (s) { return s.keys.silver ? 'EMPTY' : 'SILVER KEY!'; },
      act: function (s) {
        if (s.keys.silver) { TL.say('Warm water and a smell of pennies. The tray has given its gift.'); return; }
        s.keys.silver = true; TL.sound('key');
        TL.say('You take the SILVER KEY. Satchel-safe: it will not slide. The exit is one turn away.');
        TL.renderAll();
      } },
    { id: 'scuttle', name: 'COAL SCUTTLE', icon: 'scuttle', pos: [84, 44],
      tag: function (s) { return s.loc.idol === 'boiler' ? 'SOMETHING GOLD' : 'COAL ONLY'; },
      act: function (s) {
        TL.say(s.loc.idol === 'boiler'
          ? 'Under the coal: a GOLD IDOL, loose and heavy with choices.'
          : 'Coal, all the way down. The gold has moved on.');
      } },
    { id: 'stencil', name: 'WALL STENCIL', icon: 'stencil', pos: [82, 22],
      tag: function (s) { return s.clues[5] ? 'CLUE 5/9' : 'READ'; },
      act: function () { TL.findClue(5, 'CLUE 5/9 — ' + TL.CLUES[5].text); TL.renderAll(); } },
    { id: 'chart', name: 'PRESSURE CHART', icon: 'chart', pos: [16, 84],
      show: function (s) { return s.turn >= 3; },
      tag: function (s) { return s.clues[9] ? 'CLUE 9/9' : 'NEW ANGLE'; },
      act: function () { TL.findClue(9, 'CLUE 9/9 — ' + TL.CLUES[9].text); TL.renderAll(); } }
  ]
};
