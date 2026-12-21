// turn-engine.js — orientation state, lock -> HOLD ONE -> turn sequence,
// scene rendering. Every lock you open turns the house 90°: furniture slides
// to the new floor, loose items tumble to authored rooms, one held thing stays.
'use strict';

var GRAVITY_SHIFT = [[0, 0], [7, 2], [0, -9], [-7, 2]];
var FLOOR_LABEL = ['FLOOR ▼', 'FLOOR ▶', 'FLOOR ▲ — UPSIDE DOWN', 'FLOOR ◀'];

TL.say = function (text) {
  TL.state.sayText = text;
  var el = document.getElementById('say');
  if (el) el.textContent = text;
};

TL.renderTop = function () {
  var s = TL.state;
  var t = document.getElementById('timer');
  t.textContent = TL.fmtTime(s.timeLeft);
  t.className = s.timeLeft < 120 && !s.over ? 'low' : '';
  document.getElementById('locks').textContent =
    s.pendingLock ? (s.locks + '/3 → ' + (s.locks + 1) + '/3') : (s.locks + '/3');
  document.getElementById('dial').innerHTML =
    s.pendingLock ? ((s.turn * 90) + '&deg; → ' + ((s.turn + 1) * 90) + '&deg;') : ((s.turn * 90) + '&deg;');
  document.getElementById('cluecount').textContent = TL.clueCount(s) + '/9';
  document.getElementById('objective-text').textContent = TL.objectiveOf(s);
};

TL.renderTabs = function () {
  var s = TL.state, nav = document.getElementById('roomtabs');
  nav.innerHTML = ['hall', 'pantry', 'study', 'boiler'].map(function (r) {
    var locked = (r === 'study' && !s.studyOpen) || (r === 'boiler' && !s.boilerOpen);
    var slid = Object.keys(TL.ITEMS).filter(function (id) {
      return s.loc[id] === r && s.seenSlid[id];
    }).map(function (id) { return TL.ITEMS[id].name; });
    return '<button type="button" data-room="' + r + '" class="' +
      (s.room === r ? 'here' : '') + (locked ? ' locked' : '') + '">' + TL.ROOM_NAMES[r] +
      '<small>' + (locked ? 'LOCKED' : (slid.length ? 'SLID HERE: ' + slid.join(', ') : '&nbsp;')) +
      '</small></button>';
  }).join('');
};

function spotPos(spot, turn) {
  var p = Array.isArray(spot.pos[0]) ? spot.pos[turn] : spot.pos;
  var g = Array.isArray(spot.pos[0]) ? [0, 0] : GRAVITY_SHIFT[turn];
  return [Math.min(93, Math.max(7, p[0] + g[0])), Math.min(90, Math.max(12, p[1] + g[1]))];
}

TL.renderScene = function () {
  var s = TL.state, scene = document.getElementById('scene');
  scene.className = 'room-' + s.room + (s.frozenTilt ? ' frozen-tilt' : '');
  var html = '<div class="roomname">' + TL.ROOM_NAMES[s.room] + '</div>' +
    '<div class="floorband floor-' + s.turn + '"></div>' +
    '<div class="gravity">' + FLOOR_LABEL[s.turn] + ' · HOUSE AT ' + (s.turn * 90) + '&deg;</div>';
  if (s.frozenTilt) {
    html += '<div class="streak" style="left:6%;top:30%;width:46%"></div>' +
      '<div class="streak" style="left:20%;top:52%;width:58%"></div>' +
      '<div class="streak" style="left:44%;top:72%;width:44%"></div>';
  }
  TL.ROOMS[s.room].spots.forEach(function (spot) {
    if (spot.show && !spot.show(s)) return;
    var p = spotPos(spot, s.turn);
    var tag = spot.tag ? spot.tag(s) : '';
    html += '<button type="button" class="spot ' + (spot.cls || '') + (spot.big ? ' big' : '') +
      '" data-spot="' + spot.id + '" style="left:' + p[0] + '%;top:' + p[1] + '%">' +
      TL.icon(spot.icon) + '<span class="name">' + spot.name + '</span>' +
      (tag ? '<span class="tag">' + tag + '</span>' : '') + '</button>';
  });
  Object.keys(TL.ITEMS).forEach(function (id) {
    if (s.loc[id] !== s.room) return;
    if (id === 'oil' && s.room === 'hall' && !s.rugLifted) return; // still under the floorboard
    var item = TL.ITEMS[id], base = item.pos[s.room] || [50, 78];
    var g = GRAVITY_SHIFT[s.turn];
    var x = Math.min(93, Math.max(7, base[0] + g[0])), y = Math.min(90, Math.max(14, base[1] + g[1]));
    html += '<button type="button" class="spot' + (item.kind === 'treasure' ? ' treasure' : '') +
      '" data-item="' + id + '" style="left:' + x + '%;top:' + y + '%">' + TL.icon(id) +
      '<span class="name">' + item.name + '</span>' +
      '<span class="tag' + (item.kind === 'treasure' ? '' : ' green') + '">' +
      (item.kind === 'treasure' ? 'TREASURE +500 — LOOSE' : 'TAKE — LOOSE') + '</span></button>';
  });
  scene.innerHTML = html;
  document.getElementById('say').textContent = s.sayText || '';
};

TL.renderInventory = function () {
  var s = TL.state;
  var loose = TL.looseInHands(s);
  document.getElementById('inv-items').innerHTML = loose.length ? loose.map(function (id) {
    var item = TL.ITEMS[id];
    return '<div class="invitem' + (item.kind === 'treasure' ? ' treasure' : '') + '">' +
      TL.icon(id) + '<span>' + item.name + '<small>LOOSE — WILL SLIDE</small></span></div>';
  }).join('') : '<span class="invempty">Empty hands. Loose things slide; held things stay.</span>';
  var keys = Object.keys(TL.KEYS).filter(function (k) { return s.keys[k]; });
  document.getElementById('satchel-items').innerHTML = keys.length ? keys.map(function (k) {
    return '<div class="invitem">' + TL.icon(k) + '<span>' + TL.KEYS[k].name + '</span></div>';
  }).join('') : '<span class="invempty">No keys yet. Keys never slide.</span>';
};

TL.renderAll = function () { TL.renderTop(); TL.renderTabs(); TL.renderScene(); TL.renderInventory(); };

TL.goRoom = function (room) {
  var s = TL.state;
  if (s.over) return;
  if (room === 'study' && !s.studyOpen) { TL.sound('locked'); TL.say('The Study is locked. LOCK 1 wants its brass key.'); return; }
  if (room === 'boiler' && !s.boilerOpen) { TL.sound('locked'); TL.say('The Boiler is locked. LOCK 2 wants its iron key.'); return; }
  s.room = room; TL.sound('click');
  TL.renderAll();
};

TL.takeItem = function (id) {
  var s = TL.state, item = TL.ITEMS[id];
  s.loc[id] = 'inv'; delete s.seenSlid[id];
  TL.sound('take');
  TL.say('You take the ' + item.name + '. It is loose in your hands — at the next lock, ' +
    'you may hold ONE thing. The rest slide away.' +
    (item.kind === 'treasure' ? ' Worth +500 if it is still in your hands at the exit.' : ''));
  TL.renderAll();
};

/* ---- the HOLD ONE decision ---- */
var HOLD_OUTCOME = {
  rope:   { 1: 'keep the rope close', 2: 'keep the rope close', 3: 'climb out now' },
  idol:   { 3: '+500 at the exit — rope slides to the Pantry' },
  teapot: {}, compass: {}, oil: {}, wrench: {}
};
function holdOutcome(id, lockNo) {
  var table = HOLD_OUTCOME[id] || {};
  if (table[lockNo]) return table[lockNo];
  if (TL.ITEMS[id].kind === 'treasure') return '+500 if still held at the exit';
  if (id === 'wrench') return 'ready for the Boiler pipes';
  if (id === 'oil') return 'keep the oil with you';
  return 'stays in your hands';
}

TL.beginLock = function (lockNo) {
  var s = TL.state;
  if (s.over || s.pendingLock) return;
  s.pendingLock = lockNo;
  var loose = TL.looseInHands(s);
  TL.sound('key');
  TL.renderTop();
  if (loose.length <= 1) {
    TL.say(loose.length === 1
      ? 'The key turns. You hold the ' + TL.ITEMS[loose[0]].name + ' tight as the house turns…'
      : 'The key turns. Empty hands — nothing to hold as the house turns…');
    setTimeout(function () { TL.completeTurn(loose[0] || null); }, s.frozen ? 0 : 650);
    return;
  }
  var overlay = document.getElementById('overlay'); overlay.className = '';
  var cards = loose.map(function (id) {
    var others = loose.filter(function (o) { return o !== id; }).map(function (o) {
      return TL.ITEMS[o].name + ' → ' + TL.ROOM_NAMES[TL.SLIDE_TABLE[lockNo][o]];
    }).join(' · ');
    return '<button type="button" class="holdcard" data-hold="' + id + '">' + TL.icon(id) +
      '<div class="holdname">HOLD THE ' + TL.ITEMS[id].name + '</div>' +
      '<div class="outcome">— ' + holdOutcome(id, lockNo) + '</div>' +
      '<div class="slides">The rest slide: ' + others + '</div></button>';
  }).join('');
  overlay.innerHTML = '<div class="panel"><div class="holdhead">' +
    '<span class="forecast">LOCK ' + lockNo + ' TURNS → HOUSE ' + (s.turn * 90) + '&deg; → ' + ((s.turn + 1) * 90) + '&deg;</span>' +
    '<h2>HOLD <span class="amber">ONE</span> THING</h2>' +
    '<p class="sub">Every lock you open turns the house 90&deg;. Hold one thing — the rest slide away.</p></div>' +
    '<div class="holdcards">' + cards + '</div></div>';
  overlay.hidden = false;
};

TL.completeTurn = function (heldId) {
  var s = TL.state, lockNo = s.pendingLock;
  document.getElementById('overlay').hidden = true;
  var slidNotes = [];
  TL.looseInHands(s).forEach(function (id) {
    if (id === heldId) return;
    s.loc[id] = TL.SLIDE_TABLE[lockNo][id];
    s.seenSlid[id] = true;
    slidNotes.push(TL.ITEMS[id].name + ' → ' + TL.ROOM_NAMES[s.loc[id]]);
  });
  var finish = function () {
    s.locks = lockNo; s.turn = lockNo; s.pendingLock = null;
    if (lockNo === 1) s.studyOpen = true;
    if (lockNo === 2) s.boilerOpen = true;
    if (lockNo === 3) { s.exitOpen = true; s.room = 'hall'; }
    var held = heldId ? 'You held the ' + TL.ITEMS[heldId].name + '. ' : '';
    var slid = slidNotes.length ? 'Slid away: ' + slidNotes.join(' · ') + '. ' : '';
    var next = lockNo === 1 ? 'The house is at 90° — the east wall is the floor. The Study bookcase has slid somewhere new.'
      : lockNo === 2 ? 'The house is upside down at 180°. The exit door is in the ceiling. The Boiler breathes below you.'
      : 'The house rests at 270°. The exit door is a hatch in the floor. Mind the drop.';
    TL.say(held + slid + next);
    TL.renderAll();
  };
  if (s.frozen) { finish(); return; }
  TL.animateTurn(finish);
};

/* ---- safe keypad ---- */
TL.openKeypad = function (staged) {
  var s = TL.state;
  s.keypadEntry = staged || '';
  var overlay = document.getElementById('overlay'); overlay.className = 'keypad-mode';
  var disp = (s.keypadEntry + '___').slice(0, 3).split('').join(' ');
  overlay.innerHTML = '<div class="panel" id="keypad-panel" style="max-width:660px"><div class="holdhead">' +
    '<h2>DESK SAFE <span class="amber">KEYPAD</span></h2>' +
    '<p class="sub">Three digits. The house hid them in plain sight — in another orientation.</p></div>' +
    '<div class="keypadwrap"><div class="codedisplay" id="code-display">' + disp + '</div>' +
    '<div class="keypad">' +
    [1,2,3,4,5,6,7,8,9,'C',0,'⌫'].map(function (k) {
      return '<button type="button" data-key="' + k + '">' + k + '</button>';
    }).join('') + '</div></div>' +
    '<div style="text-align:center"><button type="button" class="closebtn" data-close="1">STEP BACK</button></div></div>';
  overlay.hidden = false;
};
TL.pressKey = function (k) {
  var s = TL.state;
  if (k === 'C') s.keypadEntry = '';
  else if (k === '⌫') s.keypadEntry = s.keypadEntry.slice(0, -1);
  else if (s.keypadEntry.length < 3) s.keypadEntry += k;
  TL.sound('click');
  var disp = document.getElementById('code-display');
  if (disp) disp.textContent = (s.keypadEntry + '___').slice(0, 3).split('').join(' ');
  if (s.keypadEntry.length === 3) {
    if (s.keypadEntry === '739') {
      s.safeOpen = true; s.keys.iron = true;
      document.getElementById('overlay').hidden = true;
      TL.sound('key');
      TL.findClue(3, 'CLUE 3/9 — ' + TL.CLUES[3].text + ' Inside: the IRON KEY, satchel-safe.');
      TL.renderAll();
    } else {
      TL.sound('wrong');
      var panel = document.getElementById('keypad-panel');
      if (panel) { panel.classList.remove('shake'); void panel.offsetWidth; panel.classList.add('shake'); }
      s.keypadEntry = '';
      if (disp) disp.textContent = '_ _ _';
      TL.penalize(s, 15, 'Wrong code. The safe buzzes its disapproval.');
    }
  }
};

/* ---- wiring ---- */
TL.init = function () {
  document.addEventListener('click', function (ev) {
    var s = TL.state;
    var hold = ev.target.closest('[data-hold]');
    if (hold) { TL.sound('take'); TL.completeTurn(hold.getAttribute('data-hold')); return; }
    var key = ev.target.closest('[data-key]');
    if (key) { TL.pressKey(key.getAttribute('data-key')); return; }
    if (ev.target.closest('[data-close]')) { document.getElementById('overlay').hidden = true; TL.sound('click'); return; }
    if (ev.target.closest('[data-again]')) { TL.restart(); return; }
    var tab = ev.target.closest('[data-room]');
    if (tab) { TL.goRoom(tab.getAttribute('data-room')); return; }
    if (s.over || s.pendingLock) return;
    var itemEl = ev.target.closest('[data-item]');
    if (itemEl) { TL.takeItem(itemEl.getAttribute('data-item')); return; }
    var spotEl = ev.target.closest('[data-spot]');
    if (spotEl) {
      var spot = TL.ROOMS[s.room].spots.filter(function (x) { return x.id === spotEl.getAttribute('data-spot'); })[0];
      if (spot) spot.act(s);
    }
  });
  document.getElementById('btn-hint').addEventListener('click', TL.useHint);
  document.getElementById('btn-map').addEventListener('click', TL.showMapLog);
  document.getElementById('btn-restart').addEventListener('click', TL.restart);
  document.getElementById('btn-mute').addEventListener('click', function () {
    TL.muted = !TL.muted;
    this.textContent = TL.muted ? 'SOUND OFF' : 'SOUND ON';
  });
  document.addEventListener('keydown', function (ev) {
    var rooms = ['hall', 'pantry', 'study', 'boiler'];
    if (ev.key >= '1' && ev.key <= '4') TL.goRoom(rooms[Number(ev.key) - 1]);
    else if (ev.key === 'h' || ev.key === 'H') TL.useHint();
    else if (ev.key === 'm' || ev.key === 'M') TL.showMapLog();
    else if (ev.key === 'Escape') document.getElementById('overlay').hidden = true;
    else if (/^[0-9]$/.test(ev.key) && !document.getElementById('overlay').hidden &&
             document.getElementById('code-display')) TL.pressKey(ev.key);
  });
  setInterval(function () {
    var s = TL.state;
    if (s.over || s.frozen) return;
    s.timeLeft -= 1;
    if (s.timeLeft <= 0) { s.timeLeft = 0; TL.renderTop(); TL.loseGame(); return; }
    TL.renderTop();
  }, 1000);
  TL.renderAll();
};

TL.restart = function () {
  document.getElementById('overlay').hidden = true;
  TL.resetState();
  TL.sound('click');
  TL.renderAll();
};
