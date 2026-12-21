// map-results.js — MAP + CLUE LOG proof screen, win/lose results, restart.
// The map remembers where slid things landed; the log proves the chain.
'use strict';

TL.showMapLog = function () {
  var s = TL.state;
  var overlay = document.getElementById('overlay'); overlay.className = '';
  var rooms = ['hall', 'pantry', 'study', 'boiler'].map(function (r) {
    var locked = (r === 'study' && !s.studyOpen) || (r === 'boiler' && !s.boilerOpen);
    var here = Object.keys(TL.ITEMS).filter(function (id) { return s.loc[id] === r; })
      .map(function (id) {
        return '<span class="marker">' + TL.ITEMS[id].name + (s.seenSlid[id] ? ' (slid here)' : '') + '</span>';
      }).join('<br>');
    return '<div class="maproom' + (s.room === r ? ' here' : '') + '"><h3>' + TL.ROOM_NAMES[r] +
      (s.room === r ? ' — YOU' : '') + '</h3><p>' +
      (locked ? 'Locked. ' + (r === 'study' ? 'LOCK 1' : 'LOCK 2') + ' unopened.' : (here || 'Nothing loose here.')) +
      '</p></div>';
  }).join('');
  var clues = [1,2,3,4,5,6,7,8,9].map(function (n) {
    var c = TL.CLUES[n];
    return s.clues[n]
      ? '<div class="cluerow"><b>' + n + '. ' + c.title + '</b><span>' + c.text +
        '</span><span class="where">' + c.where + '</span></div>'
      : '<div class="cluerow locked"><b>' + n + '. ???</b><span>Not found yet — try another orientation.</span>' +
        '<span class="where">' + c.where + '</span></div>';
  }).join('');
  overlay.innerHTML = '<div class="panel"><div class="maplog">' +
    '<div class="col"><h2>HOUSE MAP <span class="amber">' + (s.turn * 90) + '&deg;</span></h2>' +
    '<p class="sub">Locks ' + s.locks + '/3 · the floor is ' +
    ['below you', 'the east wall', 'above you', 'the west wall'][s.turn] + '.</p>' +
    '<div class="mapgrid">' + rooms + '</div>' +
    '<p class="chainnote">Chain: plaque → oil → brass → TURN → 7-3-9 → iron → TURN → ' +
    'red/blue/green → silver → TURN → rope → OUT.</p></div>' +
    '<div class="col"><h2>CLUE LOG <span class="amber">' + TL.clueCount(s) + '/9</span></h2>' +
    '<p class="sub">Every clue is found in one orientation and spent in another.</p>' +
    '<div class="cluelog">' + clues + '</div></div></div>' +
    '<div style="text-align:center"><button type="button" class="closebtn" data-close="1">BACK TO THE HOUSE</button></div></div>';
  overlay.hidden = false;
  TL.sound('click');
};

TL.winGame = function () {
  var s = TL.state;
  s.over = true; s.won = true;
  TL.sound('win');
  var score = TL.scoreOf(s), grade = TL.gradeOf(score);
  var treasures = ['teapot', 'compass', 'idol'].map(function (id) {
    return '<span class="' + (TL.hasItem(s, id) ? '' : 'dim') + '">' + TL.icon(id) + '</span>';
  }).join('');
  var ov = document.getElementById('overlay'); ov.className = '';
  ov.innerHTML =
    '<div class="panel results"><div class="huge">OUT.</div>' +
    '<div class="bigtime">' + TL.fmtTime(s.timeLeft) + ' LEFT</div>' +
    '<p class="sub">Down the rope, out of the floor, into the cold clean air. The house turns once more without you.</p>' +
    '<div class="treasures-row">' + treasures + '</div>' +
    '<div class="resultgrid">' +
    '<div class="resultcell"><label>TREASURES HELD</label><strong>' + TL.treasuresHeld(s) + '/3</strong></div>' +
    '<div class="resultcell"><label>CLUES</label><strong>' + TL.clueCount(s) + '/9' +
      (TL.clueCount(s) === 9 ? ' FULL INDEX +250' : '') + '</strong></div>' +
    '<div class="resultcell"><label>HINTS</label><strong>' + s.hintsUsed + '/3</strong></div>' +
    '<div class="resultcell"><label>SCORE</label><strong>' + score.toLocaleString('en-US') + '</strong></div>' +
    '<div class="resultcell"><label>GRADE</label><span class="grade">' + grade + '</span></div>' +
    '</div><button type="button" class="closebtn" data-again="1">PLAY AGAIN</button></div>';
  document.getElementById('overlay').hidden = false;
  TL.renderAll();
};

TL.loseGame = function () {
  var s = TL.state;
  if (s.over) return;
  s.over = true; s.won = false;
  TL.sound('lose');
  var ov2 = document.getElementById('overlay'); ov2.className = '';
  ov2.innerHTML =
    '<div class="panel results"><div class="huge">THE HOUSE<br>SETTLES.</div>' +
    '<p class="sub">The clock ran out and the house chose its final angle — with you inside it.</p>' +
    '<div class="resultgrid">' +
    '<div class="resultcell"><label>LOCKS OPENED</label><strong>' + s.locks + '/3</strong></div>' +
    '<div class="resultcell"><label>CLUES</label><strong>' + TL.clueCount(s) + '/9</strong></div>' +
    '<div class="resultcell"><label>TREASURES HELD</label><strong>' + TL.treasuresHeld(s) + '/3</strong></div>' +
    '</div><button type="button" class="closebtn" data-again="1">TRY AGAIN</button></div>';
  document.getElementById('overlay').hidden = false;
  TL.renderAll();
};
