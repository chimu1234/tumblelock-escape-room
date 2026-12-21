// shot-staging.js — deterministic ?shot=1..4 state injection for screenshots,
// plus ?test=win|greedy|lose autopilot playthroughs that click the real UI.
'use strict';

function stageBase() {
  document.body.classList.add('shot');
  TL.resetState();
  var s = TL.state;
  s.frozen = true;
  return s;
}
function giveClues(s, upTo) { for (var i = 1; i <= upTo; i++) s.clues[i] = true; }

TL.stageShot = function (n) {
  var s = stageBase();
  if (n === 1) {           // peak decision: final HOLD ONE, house mid-turn
    s.turn = 2; s.locks = 2; s.room = 'hall'; s.timeLeft = 167;
    s.studyOpen = s.boilerOpen = s.pipeOpen = s.silverOut = true;
    s.keys = { brass: true, iron: true, silver: true };
    s.loc.rope = 'inv'; s.loc.idol = 'inv'; s.loc.wrench = 'boiler';
    s.loc.teapot = 'hall'; s.loc.compass = 'hall'; s.loc.oil = 'pantry';
    s.frozenTilt = true;
    s.objectiveOverride = 'One more lock. One more turn.';
    s.sayText = 'The silver key turns. The whole house leans — hold ONE thing.';
    giveClues(s, 6);
    TL.renderAll();
    TL.beginLock(3);
  } else if (n === 2) {    // map + clue log proof screen
    s.turn = 2; s.locks = 2; s.room = 'hall'; s.timeLeft = 287;
    s.studyOpen = s.boilerOpen = s.pipeOpen = true;
    s.keys = { brass: true, iron: true };
    s.loc.wrench = 'study'; s.seenSlid.wrench = true;
    s.loc.rope = 'hall'; s.seenSlid.rope = true;
    s.loc.oil = 'pantry'; s.loc.teapot = 'hall'; s.loc.compass = 'hall';
    giveClues(s, 6);
    TL.renderAll();
    TL.showMapLog();
  } else if (n === 3) {    // study at 90°: scrawl + keypad + will-slide tray
    s.turn = 1; s.locks = 1; s.room = 'study'; s.timeLeft = 432;
    s.studyOpen = true; s.rugLifted = s.drained = true;
    s.keys = { brass: true };
    s.loc.wrench = 'inv'; s.loc.compass = 'inv';
    s.loc.rope = 'pantry'; s.seenSlid.rope = true;
    s.loc.oil = 'boiler'; s.seenSlid.oil = true; s.loc.teapot = 'hall';
    s.sayText = 'The bookcase slid. The wall behind it was never blank.';
    giveClues(s, 2);
    TL.renderAll();
    TL.openKeypad('73');
  } else if (n === 4) {    // results: populated, honest computed score
    s.turn = 3; s.locks = 3; s.room = 'hall'; s.timeLeft = 432;
    s.studyOpen = s.boilerOpen = s.exitOpen = true;
    s.keys = { brass: true, iron: true, silver: true };
    s.loc.rope = 'inv'; s.loc.teapot = 'inv'; s.loc.compass = 'inv'; s.loc.idol = 'inv';
    giveClues(s, 9);
    TL.renderAll();
    TL.winGame();
  }
};

/* ---- autopilot: clicks the same buttons a player clicks ---- */
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function click(sel) {
  var el = document.querySelector(sel);
  if (!el) throw new Error('missing element ' + sel);
  el.click();
}
var spot = function (id) { click('[data-spot="' + id + '"]'); };
var item = function (id) { click('[data-item="' + id + '"]'); };
var room = function (r) { click('[data-room="' + r + '"]'); };
var hold = function (id) { click('[data-hold="' + id + '"]'); };
function assert(cond, label) { if (!cond) throw new Error('assert failed: ' + label); }

async function playToFinalLock(greedy) {
  var s = TL.state;
  spot('portrait'); assert(s.clues[1], 'clue1');
  spot('rug'); item('oil'); item('rope');
  room('pantry'); item('teapot'); spot('sink'); assert(s.drained, 'drained');
  spot('sink'); assert(s.keys.brass, 'brass key');
  room('hall'); spot('study-door'); hold('rope');
  assert(s.turn === 1 && s.studyOpen, 'turn1');
  assert(s.loc.oil === 'boiler' && s.loc.teapot === 'hall', 'lock1 slides refetchable');
  room('pantry'); spot('recipe'); assert(s.clues[7], 'clue7');
  room('study'); spot('scrawl'); assert(s.clues[2], 'clue2');
  spot('safe');
  click('[data-key="1"]'); click('[data-key="1"]'); click('[data-key="1"]'); // wrong code
  assert(s.timeLeft === 720 - 15, 'wrong code -15, got ' + s.timeLeft);
  click('[data-key="7"]'); click('[data-key="3"]'); click('[data-key="9"]');
  assert(s.keys.iron && s.clues[3], 'iron key + clue3');
  item('wrench'); item('compass');
  room('pantry'); spot('boiler-door'); hold('wrench');
  assert(s.turn === 2 && s.boilerOpen, 'turn2');
  assert(s.loc.rope === 'hall' && s.loc.compass === 'hall', 'lock2 slides');
  room('study'); spot('spines'); assert(s.clues[8], 'clue8');
  room('boiler'); spot('pipes'); assert(s.pipeOpen && s.clues[4], 'pipe + clue4');
  spot('valve-blue'); assert(s.valveStep === 0 && s.timeLeft === 720 - 30, 'wrong valve -15');
  spot('valve-red'); spot('valve-blue'); spot('valve-green');
  assert(s.silverOut, 'silver out');
  spot('tray'); assert(s.keys.silver, 'silver key');
  item('idol'); spot('stencil'); assert(s.clues[5], 'clue5');
  room('hall'); spot('portrait'); assert(s.clues[6], 'clue6');
  item('rope'); spot('exit-door');
  hold(greedy ? 'idol' : 'rope');
  assert(s.turn === 3 && s.exitOpen, 'turn3 exit open');
  return s;
}

TL.runTest = async function (name) {
  var out = document.getElementById('test-result');
  try {
    TL.state.frozen = true; // deterministic: no timer, no animation waits
    if (name === 'win') {
      var s = await playToFinalLock(false);
      room('boiler'); spot('chart'); assert(s.clues[9], 'clue9 full index');
      room('hall'); item('idol'); spot('exit-door');
      assert(s.over && s.won, 'escaped');
      assert(TL.clueCount(s) === 9 && TL.treasuresHeld(s) === 1, 'counts');
      assert(TL.scoreOf(s) === 690 * 10 + 500 + 250, 'score ' + TL.scoreOf(s));
      out.textContent = 'TEST PASS win clues=9/9 treasures=1/3 score=' + TL.scoreOf(s);
    } else if (name === 'greedy') {
      var g = await playToFinalLock(true);
      assert(g.loc.rope === 'pantry', 'rope slid to pantry');
      spot('exit-door'); assert(!g.over, 'drop too far without rope');
      room('pantry'); item('rope');
      room('hall'); spot('exit-door');
      assert(g.over && g.won && TL.treasuresHeld(g) === 1, 'greedy escape with idol');
      out.textContent = 'TEST PASS greedy treasures=1/3 score=' + TL.scoreOf(g);
    } else if (name === 'lose') {
      var l = TL.state;
      l.frozen = false;
      document.getElementById('btn-hint').click();
      l.frozen = true;
      assert(l.hintsUsed === 1 && l.timeLeft === 690, 'hint -30');
      l.frozen = false; l.timeLeft = 1;
      await sleep(1600);
      assert(l.over && !l.won, 'timer lose');
      click('[data-again="1"]');
      assert(!TL.state.over && TL.state.timeLeft === 720 && TL.state.turn === 0, 'restart resets');
      out.textContent = 'TEST PASS lose+restart';
    }
  } catch (err) {
    out.textContent = 'TEST FAIL ' + name + ': ' + err.message;
  }
  out.hidden = false;
  document.title = out.textContent;
};

/* ---- boot ---- */
(function boot() {
  var params = new URLSearchParams(window.location.search);
  TL.init();
  if (params.has('shot')) TL.stageShot(Number(params.get('shot')));
  else if (params.has('test')) TL.runTest(params.get('test'));
})();
