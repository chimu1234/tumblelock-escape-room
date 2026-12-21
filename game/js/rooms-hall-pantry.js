// rooms-hall-pantry.js — Hall (start + exit) and Pantry hotspots per orientation.
// Stage A lives here: plaque teaches the loop, oil frees the valve, brass key
// opens lock 1 and the house turns for the first time.
'use strict';

TL.ROOMS = TL.ROOMS || {};
TL.ROOMS.hall = {
  spots: [
    { id: 'portrait', name: 'PORTRAIT + PLAQUE', icon: 'portrait', pos: [15, 38],
      tag: function (s) { return s.turn === 2 && !s.clues[6] ? 'NEW STENCIL!' : (s.clues[1] ? 'CLUE 1/9' : 'READ'); },
      act: function (s) {
        if (s.turn === 2 && !s.clues[6]) {
          TL.findClue(6, 'CLUE 6/9 — ' + TL.CLUES[6].text);
        } else {
          TL.findClue(1, 'CLUE 1/9 — ' + TL.CLUES[1].text);
        }
      } },
    { id: 'rug', name: 'RUG + FLOORBOARD', icon: 'rug', pos: [16, 76],
      tag: function (s) { return s.rugLifted ? 'LIFTED' : 'LIFT?'; },
      act: function (s) {
        if (!s.rugLifted) {
          s.rugLifted = true; TL.sound('slide');
          TL.say('Under the floorboard: an OIL CAN, loose and ready to slide. Take it.');
        } else TL.say('Dust, a bent nail, and the smell of old rain. Nothing else hides here.');
        TL.renderAll();
      } },
    { id: 'hooks', name: 'COAT HOOKS', icon: 'hooks', pos: [84, 30],
      tag: function (s) { return s.loc.rope === 'hall' ? 'ROPE HERE' : 'EMPTY HOOKS'; },
      act: function (s) {
        TL.say(s.loc.rope === 'hall'
          ? 'A good ROPE hangs here. Loose, though — it will slide when the house turns.'
          : 'Empty hooks, swinging gently. The rope is in the ' + TL.ROOM_NAMES[s.loc.rope] + '.');
      } },
    { id: 'study-door', name: 'STUDY DOOR', icon: 'door', big: true, cls: 'door', pos: [38, 46],
      tag: function (s) { return s.studyOpen ? 'OPEN — LOCK 1/3' : (s.keys.brass ? 'USE BRASS KEY' : 'LOCK 1 — LOCKED'); },
      act: function (s) {
        if (s.studyOpen) { TL.goRoom('study'); return; }
        if (s.keys.brass) { TL.beginLock(1); return; }
        TL.sound('locked');
        TL.say('LOCK 1. A brass keyhole, polished bright. The key is somewhere that is not here.');
      } },
    { id: 'exit-door', name: 'EXIT DOOR', icon: 'door', big: true, cls: 'door',
      pos: [[63, 46], [66, 44], [63, 20], [63, 72]],
      tag: function (s) {
        if (s.exitOpen) return TL.hasItem(s, 'rope') ? 'HATCH OPEN — CLIMB!' : 'HATCH OPEN — NEED ROPE';
        if (s.turn === 2) return 'IN THE CEILING!';
        return s.keys.silver ? 'USE SILVER KEY' : 'LOCK 3 — LOCKED';
      },
      act: function (s) {
        if (s.exitOpen) {
          if (TL.hasItem(s, 'rope')) { TL.winGame(); return; }
          TL.sound('locked');
          TL.say('The hatch gapes over a long drop. You need the ROPE — it slid to the ' +
            TL.ROOM_NAMES[s.loc.rope] + '. Fetch it before the house settles.');
          return;
        }
        if (s.turn === 2 && !s.keys.silver) {
          TL.say('The exit door is in the ceiling now, taunting you. One more lock, one more turn.');
          return;
        }
        if (s.keys.silver) { TL.beginLock(3); return; }
        TL.sound('locked');
        TL.say('LOCK 3. Silver keyhole, three tumblers deep. This is the last door in the house.');
      } }
  ]
};

TL.ROOMS.pantry = {
  spots: [
    { id: 'sink', name: 'SINK + RUSTED VALVE', icon: 'sink', big: true, pos: [34, 48],
      tag: function (s) {
        if (s.drained && !s.keys.brass) return 'BRASS KEY IN SINK!';
        if (s.drained) return 'DRAINED';
        return TL.hasItem(s, 'oil') ? 'OIL THE VALVE' : 'RUSTED SHUT';
      },
      act: function (s) {
        if (s.drained && !s.keys.brass) {
          s.keys.brass = true; TL.sound('key');
          TL.say('You fish out the BRASS KEY. Keys ride in your satchel — they never slide.');
          TL.renderAll(); return;
        }
        if (s.drained) { TL.say('The sink gurgles, empty. The valve turns freely now.'); return; }
        if (TL.hasItem(s, 'oil')) {
          s.drained = true; TL.sound('valve');
          TL.say('Oil, a grunt, a squeal — the valve turns and the sink drains. Something brass glints below.');
          TL.renderAll(); return;
        }
        TL.sound('locked');
        TL.say('The valve is rusted solid. It wants oil before it wants strength.');
      } },
    { id: 'shelf', name: 'PANTRY SHELF', icon: 'shelf', pos: [78, 34],
      tag: function (s) { return s.loc.teapot === 'pantry' ? 'SOMETHING GOLD' : 'JARS + DUST'; },
      act: function (s) {
        TL.say(s.loc.teapot === 'pantry'
          ? 'Between the pickle jars: a GOLD TEAPOT, loose. Take it and it fights for your one held slot.'
          : 'Pickle jars, labelled in a hand that stopped mid-word. Nothing gold remains.');
      } },
    { id: 'recipe', name: 'RECIPE CARD', icon: 'card', pos: [56, 24],
      show: function (s) { return s.turn >= 1; },
      tag: function (s) { return s.clues[7] ? 'CLUE 7/9' : 'SLID INTO VIEW'; },
      act: function () { TL.findClue(7, 'CLUE 7/9 — ' + TL.CLUES[7].text); TL.renderAll(); } },
    { id: 'boiler-door', name: 'BOILER DOOR', icon: 'door', big: true, cls: 'door', pos: [62, 58],
      tag: function (s) { return s.boilerOpen ? 'OPEN — LOCK 2/3' : (s.keys.iron ? 'USE IRON KEY' : 'LOCK 2 — LOCKED'); },
      act: function (s) {
        if (s.boilerOpen) { TL.goRoom('boiler'); return; }
        if (s.keys.iron) { TL.beginLock(2); return; }
        TL.sound('locked');
        TL.say('LOCK 2. Iron keyhole, warm to the touch. Heat breathes through the gap.');
      } }
  ]
};
