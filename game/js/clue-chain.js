// clue-chain.js — the 9 chained clues, objective stages, contextual hints.
// Every clue is found in one orientation and spent in another room or turn.
'use strict';

TL.CLUES = {
  1: { title: 'Portrait plaque', where: 'HALL 0°',
       text: '“The house turns when a lock turns. Hold one thing. The rest slide.”' },
  2: { title: 'Wall scrawl', where: 'STUDY 90°',
       text: 'Behind the slid bookcase, chalked huge: 7 – 3 – 9.' },
  3: { title: 'Safe note', where: 'STUDY 90°',
       text: '“Boiler drinks in order: RED, then BLUE, then GREEN. Steam forgives nothing.”' },
  4: { title: 'Pressure gauge', where: 'BOILER 180°',
       text: 'Steam clears the glass: PRESSURE 3 — vent before silver.' },
  5: { title: 'Boiler stencil', where: 'BOILER 180°',
       text: '“The last turn puts the door in the floor. Mind the drop.”' },
  6: { title: 'Hall stencil', where: 'HALL 180°',
       text: 'Upside down by the portrait: “One more lock. One more turn. Hold the rope.”' },
  7: { title: 'Recipe card', where: 'PANTRY 90°',
       text: '“Gold teapot: never wash, only polish. It slides beautifully, worse luck.”' },
  8: { title: 'Book-spine acrostic', where: 'STUDY 180°',
       text: 'Spines read top to bottom: Red Binding, Blue Binding, Green Binding.' },
  9: { title: 'Pressure chart', where: 'BOILER 270°',
       text: 'The chart ends in a pencilled arrow pointing down, labelled: OUT.' }
};

TL.objectiveOf = function (s) {
  if (s.objectiveOverride) return s.objectiveOverride;
  if (s.over && s.won) return 'Out. The house settles behind you.';
  if (s.over) return 'The house has settled.';
  if (s.exitOpen) return TL.hasItem(s, 'rope')
    ? 'The hatch is open. Climb down the rope.'
    : 'The hatch is open — fetch the ROPE from the ' + TL.ROOM_NAMES[s.loc.rope] + '.';
  if (s.locks === 0) return s.keys.brass
    ? 'Use the BRASS KEY on the Study door — then choose what to HOLD.'
    : 'Find a way into the Study.';
  if (s.locks === 1) return s.keys.iron
    ? 'Use the IRON KEY on the Boiler door — then choose what to HOLD.'
    : 'The bookcase moved. Search the Study for the Boiler key.';
  if (s.locks === 2) return s.keys.silver
    ? 'Use the SILVER KEY on the exit. One more lock. One more turn.'
    : 'Vent the Boiler in the order the Study note gave you.';
  return 'Escape.';
};

TL.HINTS = [
  'Something in the Hall lifts. Something in the Pantry is rusted shut.',
  'The bookcase slid. Read the wall it was hiding, then open what the numbers guard.',
  'Red, blue, green — the Study note knew. And when the last lock turns, hold the rope.'
];

TL.findClue = function (n, sayText) {
  var s = TL.state;
  if (!s.clues[n]) {
    s.clues[n] = true;
    TL.sound('clue');
    if (TL.clueCount(s) === 9) sayText += '  That is all 9 clues — FULL INDEX +250.';
  }
  TL.say(sayText);
  TL.renderTop();
};

TL.useHint = function () {
  var s = TL.state;
  if (s.over || s.frozen) return;
  if (s.hintsUsed >= 3) { TL.say('No hints left. The house is done helping.'); return; }
  var stage = Math.min(2, s.locks);
  s.hintsUsed++;
  TL.sound('hint');
  TL.penalize(s, 30, 'HINT ' + s.hintsUsed + '/3: ' + TL.HINTS[stage]);
  TL.renderAll();
};
