// motion-sound.js — the house turn's choreography + WebAudio synth.
// Motion gate: anticipation (-3° creak, 120ms hold) -> rotate/slide on the
// signature cubic-bezier(.7,0,.2,1) with 40ms stagger -> landing squash.
// Staging: the room is the hero; the UI never moves. No libraries, offline.
'use strict';

TL.muted = false;
var audioCtx = null;
function ctx() {
  if (!audioCtx) {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}
function tone(freq, dur, type, gain, slideTo) {
  if (TL.muted) return;
  var ac = ctx(); if (!ac) return;
  var o = ac.createOscillator(), g = ac.createGain();
  o.type = type || 'sine'; o.frequency.value = freq;
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  g.gain.setValueAtTime(gain || 0.12, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  o.connect(g); g.connect(ac.destination);
  o.start(); o.stop(ac.currentTime + dur + 0.02);
}
function noise(dur, gain, filterFreq) {
  if (TL.muted) return;
  var ac = ctx(); if (!ac) return;
  var len = Math.floor(ac.sampleRate * dur);
  var buf = ac.createBuffer(1, len, ac.sampleRate);
  var data = buf.getChannelData(0);
  for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  var src = ac.createBufferSource(); src.buffer = buf;
  var f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filterFreq || 800;
  var g = ac.createGain(); g.gain.value = gain || 0.15;
  src.connect(f); f.connect(g); g.connect(ac.destination);
  src.start();
}

TL.sound = function (name) {
  if (TL.state && TL.state.frozen) return;
  switch (name) {
    case 'click': tone(660, 0.07, 'triangle', 0.08); break;
    case 'take': tone(520, 0.12, 'triangle', 0.12, 780); break;
    case 'key': tone(880, 0.14, 'triangle', 0.12); setTimeout(function () { tone(1320, 0.18, 'triangle', 0.1); }, 90); break;
    case 'locked': tone(140, 0.16, 'square', 0.07, 90); break;
    case 'clue': tone(740, 0.16, 'sine', 0.12); setTimeout(function () { tone(1108, 0.22, 'sine', 0.1); }, 110); break;
    case 'hint': tone(440, 0.2, 'sine', 0.1, 554); break;
    case 'valve': noise(0.35, 0.1, 2400); tone(220, 0.3, 'sawtooth', 0.04, 330); break;
    case 'steam': noise(0.6, 0.22, 3600); break;
    case 'slide': noise(0.4, 0.12, 500); break;
    case 'creak': tone(90, 0.5, 'sawtooth', 0.06, 60); noise(0.45, 0.06, 300); break;
    case 'thud': tone(58, 0.35, 'sine', 0.3, 34); noise(0.22, 0.16, 240); break;
    case 'wrong': tone(196, 0.22, 'square', 0.09, 147); break;
    case 'win': [523, 659, 784, 1046].forEach(function (f, i) {
      setTimeout(function () { tone(f, 0.34, 'triangle', 0.14); }, i * 140);
    }); break;
    case 'lose': tone(220, 0.9, 'sawtooth', 0.08, 73); break;
  }
};

/* The signature turn: anticipate, rotate, land. done() fires at the thud. */
TL.animateTurn = function (done) {
  var scene = document.getElementById('scene');
  TL.sound('creak');
  scene.classList.add('tilting');                    // anticipation: -3° + hold
  setTimeout(function () {
    scene.classList.remove('tilting');
    scene.classList.add('turning');                  // rotate on signature ease
    TL.sound('slide');
    setTimeout(function () {
      scene.classList.remove('turning');
      TL.sound('thud');
      done();                                        // new orientation renders
      var spots = scene.querySelectorAll('.spot');
      spots.forEach(function (el, i) {               // staggered landing squash
        el.style.animationDelay = (i * 40) + 'ms';
        el.classList.add('landed');
      });
    }, 880);
  }, 240);
};
