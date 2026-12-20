/* Guerra de Reinos — cliente: menús, red, controles e interfaz */
(function () {
'use strict';
var D = window.D, U = D.U, N = D.N, SIM = window.SIM, R3 = window.R3;
function $(id) { return document.getElementById(id); }
function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function clean(s) { return String(s || '').replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁠-⁯﻿]/g, '').trim().slice(0, 16); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
if (!window.THREE) { document.body.innerHTML = '<p style="padding:20px">No se pudo cargar el motor 3D. Revisa tu conexión y recarga la página.</p>'; return; }

var isTouch = (window.matchMedia && matchMedia('(pointer:coarse)').matches) || 'ontouchstart' in window;
var mobile = isTouch && Math.min(screen.width, screen.height) < 900;
var cv = $('cv'), ov = $('ov'), octx = ov.getContext('2d');
R3.init(cv, mobile);
var W = 0, H = 0, DPR = 1;
function resize() { W = window.innerWidth; H = window.innerHeight; DPR = Math.min(window.devicePixelRatio || 1, 2); R3.resize(W, H); ov.width = W * DPR; ov.height = H * DPR; }
window.addEventListener('resize', resize); resize();

var SHORT = { hpr: 'Sacerdote', hmg: 'Mago bat.', hrg: 'Montaraz', opr: 'Curandero', obk: 'Berserker', obr: 'Brujo', frost: 'Flecha helada', evade: 'Evasión', volley: 'Salva', curse: 'Maldición', drain: 'Drenar vida', quake: 'Terremoto', nbd: 'Bandido', nsp: 'Araña', nog: 'Ogro', ngo: 'Gólem', nsh: 'Tienda', hca: 'Catapulta', oca: 'Lanzarrocas', hwk: 'Taller', owk: 'Taller', hpe: 'Campesino', hft: 'Soldado', hcb: 'Ballestero', hkn: 'Caballero', hea: 'J. águila', hpa: 'Paladín', hso: 'Hechicera', swe: 'Elemental', ope: 'Peón', ogr: 'Guerrero', osp: 'Lancero', owr: 'J. lobo', ovr: 'J. buitre', obm: 'M. hachas', osh: 'Chamán', swo: 'Lobo',
  hth: 'Ayunt.', hfa: 'Granja', hba: 'Cuartel', hbs: 'Herrería', hal: 'Altar', hav: 'Aguilera', hto: 'Torre', hmk: 'Mercado', oth: 'Fortaleza', ofa: 'Madrig.', oba: 'Campam.', obs: 'Forja', oal: 'Altar', oav: 'Nido', oto: 'Torre', omk: 'Bazar', mine: 'Mina',
  melee: 'Armas c.c.', ranged: 'Armas dist.', armor: 'Armadura', pot: 'Poción vida', mpot: 'Poción maná', claws: 'Garras +6', ring: 'Anillo +3', boots: 'Botas', amulet: 'Amuleto',
  holy: 'Luz sagrada', prot: 'Aura prot.', shield: 'Escudo', fire: 'Lluvia fuego', clarity: 'Claridad', elem: 'Elemental', whirl: 'Torbellino', warcry: 'Grito', crit: 'Crítico', chain: 'Rayo', wolves: 'Lobos', aheal: 'Curación' };

/* ====================== SONIDO ====================== */
// Tres buses de volumen (efectos, voces, música). Si existe el archivo de audio en assets/audio se usa; si no, se sintetiza.
var AC = null, soundOn = store('gdr-snd') !== '0', lastSnd = {};
var VOL = { sfx: 0.8, vox: 0.9, mus: 0.45 };
try { var svv = JSON.parse(store('gdr-vol') || 'null'); if (svv) for (var vk in VOL) if (typeof svv[vk] === 'number') VOL[vk] = Math.max(0, Math.min(1, svv[vk])); } catch (e) { }
var BUS = null, FILES = {}, NOISEB = null, sfxCount = 0, sfxWin = 0, lastVox = 0, lastVoxK = {};
function ac() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } }
  if (AC && !BUS) initBus();
  if (AC && AC.state === 'suspended') { try { AC.resume(); } catch (e) { } }
  if (AC && !MUS.timer) MUS.timer = setInterval(musTick, 300);
  return AC;
}
function initBus() {
  BUS = {}; ['sfx', 'vox', 'mus'].forEach(function (k) { var g = AC.createGain(); g.connect(AC.destination); BUS[k] = g; });
  var n = AC.sampleRate * 1.5, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; NOISEB = b;
  setVol();
}
function setVol() { if (!BUS) return; var t = AC.currentTime; BUS.sfx.gain.setTargetAtTime(soundOn ? VOL.sfx : 0, t, 0.05); BUS.vox.gain.setTargetAtTime(soundOn ? VOL.vox : 0, t, 0.05); BUS.mus.gain.setTargetAtTime(soundOn ? VOL.mus : 0, t, 0.05); }
function saveVol() { store('gdr-vol', JSON.stringify(VOL)); setVol(); }
var SV = 1;
function tone(t, f, d, v, type, f2, bus) {
  v *= bus ? 1 : SV; var a = AC, o = a.createOscillator(), g = a.createGain(); o.type = type || 'triangle'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + Math.min(0.01, d / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(BUS[bus || 'sfx']); o.start(t); o.stop(t + d + 0.05);
}
function noise(t, d, v, f0, f1, q, type, bus) {
  v *= bus ? 1 : SV; var a = AC, s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(); s.buffer = NOISEB; fl.type = type || 'bandpass'; fl.Q.value = q || 1;
  fl.frequency.setValueAtTime(f0, t); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + Math.min(0.012, d / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(fl); fl.connect(g); g.connect(BUS[bus || 'sfx']); s.start(t, Math.random()); s.stop(t + d + 0.05);
}
/* archivos opcionales: devuelven el buffer si ya cargó; si no, piden la carga una sola vez */
var MANI = null;   // lista opcional assets/audio/manifest.json con las rutas que existen (evita pedir archivos que no están)
function loadMani() { MANI = false; if (!/^https?:/.test(location.protocol)) { MANI = []; return; } fetch('assets/audio/manifest.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (a) { MANI = Array.isArray(a) ? a : []; }).catch(function () { MANI = []; }); }
function getFile(url) {
  if (MANI === null) loadMani(); if (!MANI || MANI.indexOf(url) < 0) return null;
  var f = FILES[url]; if (f) return f.buf || null;
  FILES[url] = { buf: null, st: 0 }; f = FILES[url];
  if (!/^https?:/.test(location.protocol) || !AC) { f.st = -1; return null; }
  fetch(url).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (ab) { return new Promise(function (ok, no) { AC.decodeAudioData(ab, ok, no); }); }).then(function (b) { f.buf = b; f.st = 1; }).catch(function () { f.st = -1; });
  return null;
}
function playBuf(b, bus, v, rate) { var s = AC.createBufferSource(), g = AC.createGain(); s.buffer = b; s.playbackRate.value = rate || 1; g.gain.value = v; s.connect(g); g.connect(BUS[bus]); s.start(); }
var SFXFILE = { sword: 'espada', bow: 'ballesta', axe: 'hacha', fire: 'fuego', zap: 'rayo', heal: 'curacion', build: 'construccion', mine: 'mina', chop: 'tala', horn: 'cuerno' };
var SFXSYN = {
  sword: function (t) { noise(t, 0.13, 0.16, 3200, 1400, 2, 'bandpass'); tone(t, 1100, 0.09, 0.05, 'sawtooth', 600); },
  axe: function (t) { noise(t, 0.2, 0.2, 1100, 400, 1, 'lowpass'); tone(t, 150, 0.14, 0.12, 'square', 70); },
  thud: function (t) { noise(t, 0.28, 0.26, 420, 120, 1, 'lowpass'); tone(t, 85, 0.25, 0.22, 'sine', 40); },
  bow: function (t) { noise(t, 0.1, 0.1, 3500, 900, 1, 'highpass'); tone(t, 560, 0.13, 0.07, 'triangle', 240); },
  magic: function (t) { tone(t, 700, 0.28, 0.06, 'sine', 1500); tone(t + 0.03, 1050, 0.25, 0.04, 'sine', 700); },
  fire: function (t) { noise(t, 0.85, 0.24, 480, 160, 0.9, 'lowpass'); noise(t + 0.08, 0.55, 0.11, 2400, 820, 1.1, 'bandpass'); tone(t, 95, 0.35, 0.12, 'sawtooth', 42); },
  zap: function (t) { noise(t, 0.28, 0.16, 2600, 5400, 1.1, 'highpass'); tone(t, 120, 0.26, 0.12, 'sawtooth', 260); tone(t + 0.02, 880, 0.1, 0.04, 'square', 320); },
  heal: function (t) { [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { tone(t + i * 0.065, f, 0.42, 0.045, 'sine'); }); },
  build: function (t) { noise(t, 0.06, 0.2, 1800, 900, 2, 'bandpass'); tone(t, 230, 0.08, 0.12, 'square', 120); noise(t + 0.22, 0.06, 0.16, 1500, 800, 2, 'bandpass'); },
  mine: function (t) { tone(t, 1900, 0.1, 0.07, 'sine', 1500); noise(t, 0.07, 0.14, 3000, 1500, 2, 'bandpass'); },
  chop: function (t) { noise(t, 0.08, 0.2, 800, 400, 1, 'bandpass'); tone(t, 170, 0.1, 0.12, 'triangle', 90); },
  horn: function (t) { [110, 165, 220, 330].forEach(function (f, i) { tone(t + 0.025 * i, f, 1.65, i === 0 ? 0.07 : 0.045, 'sawtooth', f * 1.015); }); noise(t, 0.35, 0.05, 600, 260, 0.8, 'lowpass'); },
  quake: function (t) { noise(t, 1.25, 0.38, 160, 50, 1.1, 'lowpass'); tone(t, 58, 1.0, 0.32, 'sine', 26); noise(t + 0.15, 0.65, 0.14, 620, 190, 0.9, 'bandpass'); },
  whirl: function (t) { noise(t, 0.48, 0.18, 520, 2900, 2.2, 'bandpass'); tone(t, 180, 0.36, 0.05, 'triangle', 420); },
  crit: function (t) { SFXSYN.sword(t); tone(t, 1680, 0.22, 0.06, 'sine', 820); tone(t, 280, 0.12, 0.08, 'triangle', 110); },
  shield: function (t) { tone(t, 1300, 0.45, 0.05, 'sine', 620); tone(t, 1950, 0.4, 0.03, 'sine', 900); },
  curse: function (t) { tone(t, 220, 0.5, 0.06, 'sawtooth', 110); noise(t, 0.4, 0.07, 800, 200, 1, 'bandpass'); },
  ice: function (t) { tone(t, 2400, 0.25, 0.04, 'sine', 1200); noise(t, 0.2, 0.1, 5000, 2500, 1, 'highpass'); },
  ping: function (t) { tone(t, 880, 0.12, 0.08, 'sine'); tone(t + 0.14, 1320, 0.22, 0.08, 'sine'); },
  dodge: function (t) { noise(t, 0.12, 0.08, 4000, 2000, 1, 'highpass'); }
};
/* efecto con posición: se atenúa con la distancia a la cámara y se limita la cantidad por instante */
function sfx(k, x, z) {
  if (!soundOn) return; var a = ac(); if (!a || !BUS) return; var now = performance.now();
  var vol = 1; if (x != null && G) { var d = Math.hypot(x - R3.cam.tx, z - R3.cam.tz); if (d > 48) return; vol = clamp(1.15 - d / 48, 0.2, 1); }
  if (lastSnd['s' + k] && now - lastSnd['s' + k] < 70) return; lastSnd['s' + k] = now;
  if (now - sfxWin > 100) { sfxWin = now; sfxCount = 0; } if (++sfxCount > 6) return;
  try {
    var fn = SFXFILE[k], b = fn ? getFile('assets/audio/sfx/' + fn + '.mp3') : null;
    if (b) playBuf(b, 'sfx', vol, 0.94 + Math.random() * 0.12);
    else if (SFXSYN[k]) { SV = vol; SFXSYN[k](a.currentTime + 0.01); SV = 1; }
  } catch (e) { }
}
/* voces de unidades: solo suenan si existe el archivo (h_/o_ + nombre); no se repiten seguido */
var VOXK = ['ataque', 'combate', 'seleccion', 'orden', 'listo', 'construido', 'comida', 'oro', 'madera', 'nivel', 'heroe_muerto', 'victoria', 'derrota'];
function voxPre() { var p = G && pst(); return p && p.race ? p.race + '_' : null; }
function preloadVox() { var pre = voxPre(); if (!pre || !ac()) return; VOXK.forEach(function (k) { getFile('assets/audio/' + pre + k + '.mp3'); }); }
function vox(k, force) {
  if (!soundOn || !G) return; var a = ac(); if (!a || !BUS) return; var pre = voxPre(); if (!pre) return; var now = performance.now();
  if (!force && (now - lastVox < 2200 || now - (lastVoxK[k] || 0) < 3500)) return;
  var b = getFile('assets/audio/' + pre + k + '.mp3'); if (!b) return; lastVox = lastVoxK[k] = now; playBuf(b, 'vox', 1, 0.97 + Math.random() * 0.06);
}
function snd(k) {
  if (!soundOn) return; var a = ac(); if (!a || !BUS) return; var now = performance.now(); if (lastSnd[k] && now - lastSnd[k] < 120) return; lastSnd[k] = now;
  try { var t = a.currentTime + 0.01;
    if (k === 'sel') tone(t, 660, 0.07, 0.05);
    else if (k === 'ack') { tone(t, 440, 0.06, 0.05); tone(t + 0.05, 560, 0.07, 0.05); }
    else if (k === 'err') tone(t, 180, 0.18, 0.07, 'square');
    else if (k === 'done') { tone(t, 523.25, 0.18, 0.07, 'triangle'); tone(t + 0.11, 659.25, 0.22, 0.06, 'triangle'); tone(t + 0.2, 783.99, 0.34, 0.07, 'sine'); }
    else if (k === 'alert') { tone(t, 330, 0.25, 0.09, 'sawtooth'); tone(t + 0.25, 330, 0.25, 0.09, 'sawtooth'); }
    else if (k === 'lvl') [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { tone(t + i * 0.075, f, 0.42, 0.065, i === 3 ? 'triangle' : 'sine'); });
    else if (k === 'win') [392, 523, 659, 784].forEach(function (f, i) { tone(t + i * 0.18, f, 0.6, 0.08); });
    else if (k === 'lose') [392, 330, 262, 196].forEach(function (f, i) { tone(t + i * 0.22, f, 0.6, 0.08); });
  } catch (e) { }
}
/* música procedural original: un coro tararea la melodía de cada raza sobre acordes suaves y notas de arpa;
   los orcos añaden tambores; con combate reciente sube la intensidad */
var MUS = { timer: 0, next: 0, bar: 0, heat: 0 };
var MPROG = { h: { root: 48, chords: [[0, 4, 7], [9, 0, 4], [5, 9, 0], [7, 11, 2]], scale: [0, 2, 4, 7, 9], beat: 0.85, oct: 12,
                mel: [[[7, 2], [4, 1], [7, 1]], [[12, 3], [11, 1]], [[9, 2], [4, 2]], [[9, 2], [7, 2]], [[9, 2], [5, 1], [9, 1]], [[12, 2], [14, 2]], [[11, 3], [9, 1]], [[7, 4]]] },
              o: { root: 45, chords: [[0, 3, 7], [8, 0, 3], [5, 8, 0], [7, 11, 2]], scale: [0, 3, 5, 7, 10], beat: 0.7, oct: 0,
                mel: [[[0, 2], [7, 1.5], [5, 0.5]], [[3, 2], [0, 2]], [[8, 3], [7, 1]], [[3, 4]], [[5, 2], [8, 1], [12, 1]], [[10, 2], [8, 2]], [[7, 3], [11, 1]], [[7, 4]]] } };
function mhz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
/* voz tarareando («mmm»): dos cantores algo desafinados, con vibrato y los filtros de una boca cerrada */
function hum(t, m, d) {
  var g = AC.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.085, t + Math.min(0.18, d * 0.3));
  g.gain.setValueAtTime(0.085, t + d * 0.75); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.12);
  var lo = AC.createBiquadFilter(), hi = AC.createBiquadFilter(), hg = AC.createGain();
  lo.type = 'lowpass'; lo.frequency.value = 520; lo.Q.value = 2; hi.type = 'bandpass'; hi.frequency.value = 1100; hi.Q.value = 6; hg.gain.value = 0.35;
  lo.connect(g); hi.connect(hg); hg.connect(g); g.connect(BUS.mus);
  [-7, 7].forEach(function (cents) {
    var o = AC.createOscillator(), v = AC.createOscillator(), vg = AC.createGain(); o.type = 'sawtooth'; o.detune.value = cents;
    o.frequency.setValueAtTime(mhz(m) * 0.97, t); o.frequency.exponentialRampToValueAtTime(mhz(m), t + 0.09);
    v.frequency.value = 4.6 + cents / 20; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(mhz(m) * 0.011, t + Math.min(0.5, d));
    v.connect(vg); vg.connect(o.frequency); o.connect(lo); o.connect(hi); o.start(t); v.start(t); o.stop(t + d + 0.15); v.stop(t + d + 0.15);
  });
}
var BIOME_MUS = {
  forest:   { shift: 0,  beat: 1.0,  lp: 1100, harp: 0.02,  drum: 0.0,  wave: 'triangle' },
  ice:      { shift: 5,  beat: 1.08, lp: 1700, harp: 0.026, drum: -0.04, wave: 'sine' },
  desert:   { shift: -2, beat: 0.94, lp: 960,  harp: 0.024, drum: 0.04, wave: 'sawtooth' },
  twilight: { shift: -5, beat: 1.12, lp: 780,  harp: 0.022, drum: -0.02, wave: 'triangle' },
  volcano:  { shift: -7, beat: 0.86, lp: 680,  harp: 0.015, drum: 0.08, wave: 'sawtooth' }
};
function musTick() {
  if (!AC || !BUS || !soundOn || VOL.mus <= 0.01 || AC.state !== 'running') { if (AC) MUS.next = Math.max(MUS.next, AC.currentTime); return; }
  var race = (G && pst() && pst().race) || 'h', P = MPROG[race] || MPROG.h, now = performance.now(), war = now - MUS.heat < 9000;
  var curM = G ? G.M : menuMap, bm = BIOME_MUS[(curM && curM.theme) || 'forest'] || BIOME_MUS.forest;
  var root = P.root + bm.shift;
  if (MUS.next < AC.currentTime) MUS.next = AC.currentTime + 0.1;
  while (MUS.next < AC.currentTime + 1.5) {
    var t = MUS.next, bt = P.beat * bm.beat * (war ? 0.85 : 1), bl = bt * 4, ch = P.chords[Math.floor(MUS.bar / 2) % P.chords.length], i;
    if (MUS.bar % 2 === 0) ch.forEach(function (n, j) {
      var o = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter(); o.type = race === 'o' ? 'sawtooth' : bm.wave; o.frequency.value = mhz(root + 12 + n + (j === 0 ? -12 : 0));
      f.type = 'lowpass'; f.frequency.value = race === 'o' ? Math.min(bm.lp, 820) : bm.lp; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 0.9); g.gain.linearRampToValueAtTime(0.0001, t + bl * 2 + 0.6);
      o.connect(f); f.connect(g); g.connect(BUS.mus); o.start(t); o.stop(t + bl * 2 + 0.7);
    });
    if (Math.floor(MUS.bar / 8) % 3 !== 2) { var at = t; P.mel[MUS.bar % 8].forEach(function (n) { hum(at, root + P.oct + n[0], n[1] * bt); at += n[1] * bt; }); }
    for (i = 0; i < 8; i++) if (Math.random() < (war ? 0.42 : 0.22)) {
      var sc = P.scale[Math.floor(Math.random() * P.scale.length)] + (Math.random() < 0.3 ? 12 : 0) + (ch[0]), tt = t + i * bt / 2;
      tone(tt, mhz(root + 24 + sc), bm === BIOME_MUS.ice ? 0.72 : 0.48, bm.harp, bm === BIOME_MUS.desert ? 'triangle' : 'sine', null, 'mus');
    }
    var heavyDrum = race === 'o' || war || bm.drum > 0.05;
    if (heavyDrum) for (i = 0; i < 4; i++) if (i % 2 === 0 || war || bm.drum > 0.06) {
      var td = t + i * bt; tone(td, race === 'o' || bm.drum > 0.05 ? 78 : 108, 0.3, Math.max(0.06, (war ? 0.22 : 0.14) + bm.drum), 'sine', 38, 'mus');
      if (war || bm.drum > 0.06) noise(td, 0.12, 0.05, 300, 120, 1, 'lowpass', 'mus');
    }
    MUS.next += bl; MUS.bar++;
  }
}

/* ====================== FONDO DEL MENÚ ====================== */
var GFX_LBL = { high: 'Alta', med: 'Media', low: 'Baja', auto: 'Auto' };
var gfxMode = store('gdr-gfx') || 'high';
if (!GFX_LBL[gfxMode]) gfxMode = 'high';
var resScale = parseFloat(store('gdr-res') || '1');
if (!(resScale >= 0.5 && resScale <= 1)) resScale = 1;
var fpsCap = parseInt(store('gdr-fpscap') || '0', 10);
if ([0, 30, 45, 60].indexOf(fpsCap) < 0) fpsCap = 0;
function applyResScale(s) {
  resScale = s; store('gdr-res', String(s));
  if (R3.setResScale) R3.setResScale(s);
}
function syncGfxBtn() {
  var b = $('bGfx'); if (!b) return;
  b.textContent = 'Gráficos: ' + GFX_LBL[gfxMode] + (gfxMode === 'auto' ? ' (' + GFX_LBL[R3.quality] + ')' : '');
}
function applyGfx(mode) {
  gfxMode = GFX_LBL[mode] ? mode : 'high';
  store('gdr-gfx', gfxMode);
  if (R3.setQuality) R3.setQuality(gfxMode === 'auto' ? (R3.isSoftwareGl ? 'low' : 'high') : gfxMode);
  autoLowStreak = 0; autoFpsN = 0; autoFpsT = 0;
  syncGfxBtn();
}
var autoFpsN = 0, autoFpsT = 0, autoLowStreak = 0;
applyResScale(resScale);
applyGfx(gfxMode);
var savedMap = parseInt(store('gdr-map'), 10);
if (isNaN(savedMap) || savedMap < 0 || savedMap >= D.MAPS.length) savedMap = 0;
var menuMap = SIM.genMap(savedMap), menuT = 0;
R3.buildMap(menuMap);
var mapPreviews = [];
function previewCanvas(id) {
  var M = mapPreviews[id] || (mapPreviews[id] = SIM.genMap(id)), c = document.createElement('canvas'); c.width = N; c.height = N;
  var x = c.getContext('2d');
  drawMapBase(x, M, null);
  M.mines.forEach(function (mn) { x.fillStyle = '#f2c14e'; x.fillRect(mn.gx, mn.gz, 4, 4); });
  M.starts.forEach(function (s, i) { x.fillStyle = i < 4 ? '#ff5040' : '#4090ff'; x.fillRect(s.x - 3, s.z - 3, 6, 6); x.strokeStyle = '#fff'; x.lineWidth = 0.8; x.strokeRect(s.x - 3, s.z - 3, 6, 6); });
  return c;
}
var THC = {
  forest:   ['#4e7d32', '#265826', '#26789c', '#747876', '#a88c62', '#8a6842'],
  snow:     ['#dce6ee', '#285844', '#6baad0', '#748496', '#9498a0', '#6a5b50'],
  desert:   ['#d6a05e', '#588632', '#20829e', '#a45e38', '#c2935e', '#86623e'],
  highland: ['#768538', '#c27828', '#2c6d7f', '#6d6963', '#ab8f68', '#6b472d'],
  volcanic: ['#463e3e', '#2d2628', '#c44c18', '#332e32', '#6e5e54', '#503d36']
};
function drawMapBase(x, M, treeAliveFn) {
  var img = x.createImageData(N, N), d = img.data, th = THC[M.theme] || THC.forest;
  function rgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  var cs = th.map(rgb);
  for (var z = 0; z < N; z++) for (var xx = 0; xx < N; xx++) {
    var c = z * N + xx, v = M.g0 ? M.g0[c] : M.g[c], col = cs[0];
    if (v === 1) col = cs[2];
    else if (v === 2) col = (M.noRock && M.noRock[c]) ? [184, 178, 166] : cs[3];
    else if (v === 3) { var ti = M.treeAt[c]; col = (!treeAliveFn || treeAliveFn(ti)) ? cs[1] : cs[0]; }
    else if (M.roads && M.roads[c] > 0.28) col = cs[4];
    var o = c * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  if (M.bridges && M.bridges.length) {
    x.fillStyle = th[5];
    M.bridges.forEach(function (br) { x.fillRect(br.x - br.w / 2, br.z - br.len / 2, br.w, br.len); });
  }
}

/* ====================== PANTALLAS ====================== */
var screens = ['sMenu', 'sSetup', 'sOnline', 'sLobby', 'sGallery'];
function show(id) {
  screens.forEach(function (s) { var el = $(s); if (el) el.hidden = s !== id; });
  var gd = $('galDrag'); if (gd) gd.hidden = id !== 'sGallery';
  if (typeof GAL !== 'undefined') GAL.open = id === 'sGallery';
}
var nickIn = $('nick'); nickIn.value = store('gdr-nick') || '';
function myNick() { var n = clean(nickIn.value); return n || 'Comandante'; }
nickIn.addEventListener('change', function () { store('gdr-nick', clean(nickIn.value)); });

function modal(html, binds) {
  $('modalCard').innerHTML = html; $('sModal').hidden = false;
  Object.keys(binds || {}).forEach(function (id) { var b = $(id); if (b) b.onclick = function () { ac(); binds[id](); }; });
}
function closeModal() { $('sModal').hidden = true; }
var HELP = '<h2>Cómo jugar</h2>' +
  '<p class="note"><b>Objetivo:</b> destruye todos los edificios del equipo rival. Tus obreros recolectan oro en la mina y madera en los árboles; con eso construyes edificios, entrenas tropas, invocas héroes en el altar e investigas mejoras en la herrería o forja.</p>' +
  '<p class="note"><b>Computadora:</b> clic izquierdo selecciona, arrastra para seleccionar varios, clic derecho da la orden (mover, atacar, recolectar). Flechas o bordes de pantalla mueven la cámara, la rueda acerca. Teclas: M mover, A atacar, S detener, H mantener, P patrullar, T cambiar postura (agresivo, defensivo, pasivo), R reparar (obreros), B construir, Q W E habilidades, mantén Mayús al dar órdenes para encadenarlas en una cola, Niebla de guerra: solo ves lo que tu equipo alcanza a ver, Ctrl+número crea grupos, Esc cancela.</p>' +
  '<p class="note"><b>Celular:</b> toca una unidad para seleccionarla y luego toca el suelo, un enemigo, la mina o un árbol para darle la orden. Arrastra para mover la cámara y pellizca para acercar. Activa «Grupo» para seleccionar arrastrando. Toca dos veces una unidad para elegir todas las de su tipo.</p>' +
  '<p class="note"><b>Héroes:</b> suben de nivel al derrotar enemigos cercanos y aprenden habilidades en los niveles 1, 3 y 5. Compran objetos si están cerca del mercado o bazar. Si mueren, puedes revivirlos en el altar.</p>' +
  '<p class="note"><b>Señales y alertas:</b> Alt+clic en el mapa o el minimapa envía una señal a tu equipo (en el celular, mantén pulsado el minimapa). Retroceso, Espacio sin selección o el botón Alerta llevan la cámara a la última alerta. En el menú, Sonido ajusta efectos, voces y música.</p>' +
  '<p class="note"><b>Unidades voladoras:</b> las tropas cuerpo a cuerpo no pueden atacarlas; usa tiradores, torres, héroes a distancia o tus propias voladoras.</p>' +
  '<button class="btn main" id="mClose">Entendido</button>';
if ($('bSound')) $('bSound').onclick = function () { ac(); soundModal(); };
$('bHelp').onclick = function () { modal(HELP, { mClose: closeModal }); };

/* ---------- configuración de partida ---------- */
var setup = { mode: 'local', map: savedMap, slots: [] };
function setPreviewMap(id) {
  menuMap = mapPreviews[id] || (mapPreviews[id] = SIM.genMap(id));
  if (!G) R3.buildMap(menuMap);
  renderMenuBiomes();
}
function renderMenuBiomes() {
  var bar = $('menuBiomes'); if (!bar) return;
  bar.innerHTML = '';
  D.MAPS.forEach(function (m) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'biomeBtn';
    b.setAttribute('aria-pressed', String(menuMap && menuMap.id === m.id));
    b.textContent = m.name;
    b.onclick = function () { ac(); setup.map = m.id; store('gdr-map', m.id); setPreviewMap(m.id); };
    bar.appendChild(b);
  });
}
renderMenuBiomes();
function defaultSlots() {
  var s = []; for (var i = 0; i < 8; i++) s.push({ k: 'closed', race: 'r', diff: 'n' });
  s[0] = { k: 'me', race: store('gdr-race') || 'h', diff: 'n' }; s[4] = { k: 'ai', race: 'o', diff: 'n' };
  return s;
}
var TYPE_OPTS = [['me', 'Tú'], ['ai-e', 'Computadora fácil'], ['ai-n', 'Computadora normal'], ['ai-d', 'Computadora difícil'], ['open', 'Abierto (online)'], ['closed', 'Cerrado']];
function slotVal(s) { return s.k === 'ai' ? 'ai-' + s.diff : s.k; }
function renderSetup() {
  var maps = $('maps'); maps.innerHTML = '';
  D.MAPS.forEach(function (m) {
    var b = document.createElement('button'); b.className = 'map'; b.setAttribute('aria-pressed', String(setup.map === m.id));
    b.appendChild(previewCanvas(m.id)); var t = document.createElement('div'); t.innerHTML = '<b>' + esc(m.name) + '</b><span>' + esc(m.desc) + '</span>'; b.appendChild(t);
    b.onclick = function () { setup.map = m.id; store('gdr-map', m.id); setPreviewMap(m.id); renderSetup(); if (setup.mode === 'host') hostPresence(); };
    maps.appendChild(b);
  });
  [0, 1].forEach(function (team) {
    var box = $('team' + team); box.innerHTML = '';
    for (var i = team * 4; i < team * 4 + 4; i++) (function (i) {
      var s = setup.slots[i], row = document.createElement('div'); row.className = 'slot';
      var sw = document.createElement('i'); sw.style.background = D.CSS[i]; sw.title = D.COLNAMES[i]; row.appendChild(sw);
      if (s.k === 'human') {
        var nm = document.createElement('div'); nm.className = 'nm'; nm.textContent = s.nick || 'Jugador'; nm.title = 'Jugador conectado'; row.appendChild(nm);
        var kick = document.createElement('select'); kick.innerHTML = '<option value="keep">' + esc(D.RACES[s.race] ? D.RACES[s.race].name : 'Raza al azar') + '</option><option value="open">Expulsar</option>';
        kick.onchange = function () { if (kick.value === 'open') { setup.slots[i] = { k: 'open', race: 'r', diff: 'n' }; renderSetup(); hostPresence(); } };
        row.appendChild(kick);
      } else {
        var sel = document.createElement('select');
        TYPE_OPTS.forEach(function (o) { if (o[0] === 'open' && setup.mode !== 'host') return; var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; sel.appendChild(op); });
        sel.value = slotVal(s); sel.setAttribute('aria-label', 'Lugar ' + (i + 1));
        sel.onchange = function () {
          var v = sel.value;
          if (v === 'me') { setup.slots.forEach(function (o, j) { if (o.k === 'me') setup.slots[j] = { k: 'closed', race: 'r', diff: 'n' }; }); setup.slots[i] = { k: 'me', race: s.race === 'r' ? 'h' : s.race, diff: 'n' }; }
          else if (v.indexOf('ai-') === 0) { if (s.k === 'me') { sel.value = 'me'; return note('Elige primero otro lugar para ti.'); } setup.slots[i] = { k: 'ai', race: s.race, diff: v.slice(3) }; }
          else { if (s.k === 'me') { sel.value = 'me'; return note('Elige primero otro lugar para ti.'); } setup.slots[i] = { k: v, race: 'r', diff: 'n' }; }
          renderSetup(); if (setup.mode === 'host') hostPresence();
        };
        row.appendChild(sel);
        var rs = document.createElement('select'); rs.setAttribute('aria-label', 'Raza del lugar ' + (i + 1));
        [['h', 'Humanos'], ['o', 'Orcos'], ['r', 'Al azar']].forEach(function (o) { var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; rs.appendChild(op); });
        rs.value = s.race; rs.disabled = s.k === 'closed' || s.k === 'open';
        rs.onchange = function () { s.race = rs.value; if (s.k === 'me') store('gdr-race', rs.value); if (setup.mode === 'host') hostPresence(); };
        row.appendChild(rs);
      }
      box.appendChild(row);
    })(i);
  });
  $('setupTitle').textContent = setup.mode === 'host' ? 'Crear partida online' : 'Partida contra la computadora';
  $('bStart').textContent = setup.mode === 'host' ? 'Empezar partida online' : 'Empezar partida';
  note(setup.mode === 'host' ? (LOB ? 'Código de la sala: ' + LOB.id + '. Los lugares «Abierto» esperan a jugadores online; los que sigan abiertos al empezar quedarán vacíos.' : '') : 'Puedes llenar los lugares con computadoras de distinta dificultad. Equipo 1 contra equipo 2.');
}
function note(t) { $('setupNote').textContent = t; }
function teamsOk(slots) { var a = [0, 0]; slots.forEach(function (s, i) { if (s.k === 'me' || s.k === 'ai' || s.k === 'human') a[i < 4 ? 0 : 1]++; }); return a[0] > 0 && a[1] > 0; }
function cfgFromSlots(slots) {
  return slots.map(function (s, i) {
    if (s.k === 'me') return { race: s.race, name: myNick() };
    if (s.k === 'human') return { race: s.race, name: s.nick || 'Jugador' };
    if (s.k === 'ai') return { race: s.race, ai: s.diff, name: 'Computadora (' + D.AI[s.diff].name + ')' };
    return null;
  });
}
$('bSolo').onclick = function () { ac(); setup.mode = 'local'; if (!setup.slots.length || setup.slots.some(function (s) { return s.k === 'human' || s.k === 'open'; })) setup.slots = defaultSlots(); renderSetup(); show('sSetup'); };
$('bSetupBack').onclick = function () { if (setup.mode === 'host') closeLobby(); show(setup.mode === 'host' ? 'sOnline' : 'sMenu'); if (setup.mode === 'host') renderLobbies(); };
$('bStart').onclick = function () {
  ac();
  if (!teamsOk(setup.slots)) return note('Cada equipo necesita al menos un jugador o una computadora.');
  var seed = (Math.random() * 1e9) | 0, me = setup.slots.findIndex(function (s) { return s.k === 'me'; });
  if (me < 0) return note('Elige un lugar para ti con la opción «Tú».');
  if (setup.mode === 'host') { startHostGame(seed, me); return; }
  startGame({ mode: 'local', map: setup.map, players: cfgFromSlots(setup.slots), seed: seed, slot: me });
};

/* ====================== RED (sala en vivo) ====================== */
var NET = { room: null, me: null, groom: null };
var LOB = null, JOIN = null;
function netNote(t) { $('netNote').textContent = t; }
(function connect() {
  var p = (window.claude && window.claude.use) ? window.claude.use('room') : (window.GDR_ROOM ? window.GDR_ROOM() : Promise.reject());
  p.then(function (room) {
    if (!room) { netNote('El modo online no está disponible en esta vista. Puedes jugar contra la computadora.'); return; }
    NET.room = room; netNote('Conectado: puedes crear una partida o unirte con un código.');
    room.onPeers(function (ch) {
      ch.peers.forEach(function (p) { if (p.isMe && p.sameTab) NET.me = p.peer; });
      if (ch.left.length) onPeersLeft(ch.left);
      if (!$('sOnline').hidden) renderLobbies();
      if (JOIN) clientLobbyUpdate();
    }, function () { });
    room.on('lob', onLobMsg, function () { });
    if (room.onState) room.onState(function (up) { NET.down = !up; });
  }).catch(function () { netNote('No se pudo conectar con el servidor online. Puedes jugar contra la computadora.'); });
})();
$('bOnline').onclick = function () {
  ac();
  if (!NET.room) return modal('<h2>Modo online</h2><p class="note">' + esc($('netNote').textContent) + '</p><p class="note">Abre el juego desde la dirección del servidor (por ejemplo http://localhost:8080 o la URL donde esté alojado).</p><button class="btn main" id="mClose">Entendido</button>', { mClose: closeModal });
  show('sOnline'); renderLobbies();
};
$('bOnlineBack').onclick = function () { show('sMenu'); };
function lobbiesList() {
  if (!NET.room) return [];
  return NET.room.peers().filter(function (p) { var l = p.presence && p.presence.lob; return l && !p.isMe && l.st === 'open' && typeof l.id === 'string' && Array.isArray(l.sl); });
}
function renderLobbies() {
  var box = $('lobbies'), ls = lobbiesList(); box.innerHTML = '';
  if (!ls.length) { box.innerHTML = '<p class="note">No hay partidas abiertas ahora. Crea una y avisa a tus amigos.</p>'; return; }
  ls.forEach(function (p) {
    var l = p.presence.lob, row = document.createElement('div'); row.className = 'lob';
    var used = l.sl.filter(function (s) { return s && s[0] !== 'closed' && s[0] !== 'open'; }).length, open = l.sl.filter(function (s) { return s && s[0] === 'open'; }).length;
    var info = document.createElement('div'); var b = document.createElement('b'); b.textContent = 'Partida de ' + clean(l.nm); info.appendChild(b);
    var sp = document.createElement('span'); sp.className = 'note'; sp.textContent = (D.MAPS[l.map] ? D.MAPS[l.map].name : 'Mapa') + ' · ' + used + ' jugadores · ' + open + ' lugares libres'; info.appendChild(sp);
    var jb = document.createElement('button'); jb.className = 'btn small main'; jb.textContent = 'Unirse'; jb.disabled = !open;
    jb.onclick = function () { joinLobby(p.peer, l.id); };
    row.appendChild(info); row.appendChild(jb); box.appendChild(row);
  });
}
// ---------- anfitrión ----------
$('bHost').onclick = function () {
  ac(); var id = ''; for (var i = 0; i < 6; i++) id += 'abcdefghjkmnpqrstuvwxyz23456789'[(Math.random() * 31) | 0];
  LOB = { id: id, st: 'open', seed: 0 };
  setup.mode = 'host'; setup.slots = defaultSlots(); setup.slots[4] = { k: 'open', race: 'r', diff: 'n' };
  NET.room.join('g-' + id).then(function (gr) { NET.groom = gr; gr.on('cmd', onCmdMsg, function () { }); gr.on('chat', onChat, function () { }); gr.on('chat', onLogMsg, function () { }); if (gr.onPeers) gr.onPeers(function () { if (G && G.mode !== 'local') netWatch(performance.now()); }, function () { }); netPresence(); }).catch(function () { });
  hostPresence(); renderSetup(); show('sSetup');
  $('roomCode').hidden = false; $('roomCodeVal').textContent = id.toUpperCase(); $('roomCodeUrl').textContent = location.origin + '/' + id.toUpperCase();
};
$('bJoinCode').onclick = function () {
  ac(); var c = ($('joinCode').value || '').trim().toLowerCase();
  if (!c) return note('Escribe el código de la sala.');
  var p = NET.room && NET.room.peers().filter(function (q) { var l = q.presence && q.presence.lob; return l && !q.isMe && l.id === c && Array.isArray(l.sl); })[0];
  if (!p) return note('No encontré una sala con ese código. Revisa que esté bien escrito y que el anfitrión siga en la pantalla de sala.');
  if (p.presence.lob.st !== 'open') return note('Esa partida ya empezó.');
  joinLobby(p.peer, c);
};
$('joinCode').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('bJoinCode').click(); });
(function () { var m = location.pathname.match(/^\/([A-Za-z0-9]{4,8})$/); if (m) { var t = setInterval(function () { if (NET.room) { clearInterval(t); $('joinCode').value = m[1]; $('bOnline').click(); setTimeout(function () { $('bJoinCode').click(); }, 700); } }, 300); setTimeout(function () { clearInterval(t); }, 8000); } })();
function hostPresence() {
  if (!NET.room || !LOB) return;
  var sl = setup.slots.map(function (s) { var k = s.k === 'me' ? 'human' : s.k; return [k, s.race, s.diff, s.k === 'me' ? NET.me || '' : s.peer || '', s.k === 'me' ? myNick() : (s.nick || '')]; });
  NET.room.presence({ lob: { id: LOB.id, nm: myNick(), map: setup.map, st: LOB.st, seed: LOB.seed, sl: sl } }).catch(function () { });
}
function closeLobby() { $('roomCode').hidden = true; if (NET.room) NET.room.presence({ lob: null }).catch(function () { }); if (NET.groom) { NET.groom.leave().catch(function () { }); NET.groom = null; } LOB = null; }
function onLobMsg(msg) {
  var d = msg.data; if (!d || typeof d !== 'object') return;
  if (LOB && d.id === LOB.id && LOB.st === 'open') {
    var idx = setup.slots.findIndex(function (s) { return s.k === 'human' && s.peer === msg.peer; });
    if (d.t === 'join') {
      if (idx < 0) { var o = setup.slots.findIndex(function (s) { return s.k === 'open'; }); if (o < 0) return; setup.slots[o] = { k: 'human', peer: msg.peer, nick: clean(d.nick) || 'Jugador', race: 'r', diff: 'n' }; snd('sel'); }
    } else if (d.t === 'race' && idx >= 0 && ['h', 'o', 'r'].indexOf(d.r) >= 0) setup.slots[idx].race = d.r;
    else if (d.t === 'slot' && idx >= 0) { var to = d.i | 0; if (to >= 0 && to < 8 && setup.slots[to].k === 'open') { setup.slots[to] = setup.slots[idx]; setup.slots[idx] = { k: 'open', race: 'r', diff: 'n' }; } }
    else if (d.t === 'leave' && idx >= 0) setup.slots[idx] = { k: 'open', race: 'r', diff: 'n' };
    renderSetup(); hostPresence();
  }
}
function onPeersLeft(left) {
  left.forEach(function (p) {
    if (LOB && LOB.st === 'open') { var i = setup.slots.findIndex(function (s) { return s.k === 'human' && s.peer === p.peer; }); if (i >= 0) { setup.slots[i] = { k: 'open', race: 'r', diff: 'n' }; renderSetup(); hostPresence(); } }
    if (JOIN && p.peer === JOIN.host && (!G || G.mode !== 'client')) { JOIN = null; show('sOnline'); renderLobbies(); modal('<h2>Sala cerrada</h2><p class="note">El anfitrión cerró la sala.</p><button class="btn main" id="mClose">Entendido</button>', { mClose: closeModal }); }
  });
}
function startHostGame(seed, me) {
  LOB.st = 'game'; LOB.seed = seed;
  var peers = {}, names = {};
  setup.slots.forEach(function (s, i) { if (s.k === 'human') peers[i] = s.peer; });
  hostPresence();
  var cfg = cfgFromSlots(setup.slots); cfg.forEach(function (c, i) { if (c) names[i] = c.name; });
  startGame({ mode: 'host', map: setup.map, players: cfg, seed: seed, slot: me, peers: peers, names: names });
  setTimeout(function () { if (NET.room) NET.room.presence({ lob: null }).catch(function () { }); }, 30000);
}
// ---------- cliente ----------
function joinLobby(hostPeer, id) {
  JOIN = { host: hostPeer, id: id, tries: 0, inSlot: -1 };
  NET.room.join('g-' + id).then(function (gr) { NET.groom = gr; gr.on('snap', onSnap, function () { }); gr.on('ps', onPs, function () { }); gr.on('tr', onTr, function () { }); gr.on('chat', onChat, function () { }); gr.on('chat', onLogMsg, function () { }); if (gr.onPeers) gr.onPeers(function () { if (G && G.mode !== 'local') netWatch(performance.now()); }, function () { }); netPresence(); }).catch(function () { });
  sendJoin(); show('sLobby'); clientLobbyUpdate();
}
function sendJoin() {
  if (!JOIN || JOIN.inSlot >= 0) return;
  JOIN.tries++;
  if (JOIN.tries > 8) { var j = JOIN; JOIN = null; show('sOnline'); renderLobbies(); return modal('<h2>No fue posible unirse</h2><p class="note">La sala está llena o el anfitrión no responde.</p><button class="btn main" id="mClose">Entendido</button>', { mClose: closeModal }); }
  NET.room.emit('lob', { t: 'join', id: JOIN.id, nick: myNick() }).catch(function (e) { if (e && e.code === 'not_permitted') { JOIN = null; show('sOnline'); modal('<h2>Sin permiso</h2><p class="note">Necesitas permiso de edición o de colaborador en esta página para jugar online. Pídeselo a quien la compartió.</p><button class="btn main" id="mClose">Entendido</button>', { mClose: closeModal }); } });
  setTimeout(sendJoin, 2500);
}
function hostLob() { if (!JOIN || !NET.room) return null; var hp = NET.room.peers().filter(function (p) { return p.peer === JOIN.host; })[0]; return hp && hp.presence && hp.presence.lob && hp.presence.lob.id === JOIN.id ? hp.presence.lob : null; }
function clientLobbyUpdate() {
  var l = hostLob(); if (!l || !JOIN) return;
  JOIN.inSlot = -1; l.sl.forEach(function (s, i) { if (s && s[3] === NET.me && s[0] === 'human') JOIN.inSlot = i; });
  if (l.st === 'game') {
    if (JOIN.inSlot >= 0 && (!G || G.mode !== 'client')) {
      var players = l.sl.map(function (s) { if (!s) return null; if (s[0] === 'human') return { race: s[1], name: clean(s[4]) || 'Jugador' }; if (s[0] === 'ai') return { race: s[1], ai: s[2], name: 'Computadora' }; return null; });
      startGame({ mode: 'client', map: l.map | 0, players: players, seed: l.seed, slot: JOIN.inSlot, host: JOIN.host });
    }
    return;
  }
  if ($('sLobby').hidden) return;
  $('lobbyTitle').textContent = 'Sala de ' + clean(l.nm);
  $('lobbyMap').textContent = 'Mapa: ' + (D.MAPS[l.map] ? D.MAPS[l.map].name : '?') + (JOIN.inSlot >= 0 ? '' : ' · Uniéndote…');
  [0, 1].forEach(function (team) {
    var box = $('lteam' + team); box.innerHTML = '';
    for (var i = team * 4; i < team * 4 + 4; i++) (function (i) {
      var s = l.sl[i] || ['closed'], row = document.createElement('div'); row.className = 'slot';
      var sw = document.createElement('i'); sw.style.background = D.CSS[i]; row.appendChild(sw);
      var nm = document.createElement('div'); nm.className = 'nm';
      nm.textContent = s[0] === 'human' ? (clean(s[4]) || 'Jugador') + (i === JOIN.inSlot ? ' (tú)' : '') : s[0] === 'ai' ? 'Computadora ' + (D.AI[s[2]] ? D.AI[s[2]].name.toLowerCase() : '') : s[0] === 'open' ? 'Abierto' : 'Cerrado';
      row.appendChild(nm);
      if (i === JOIN.inSlot) {
        var rs = document.createElement('select'); [['h', 'Humanos'], ['o', 'Orcos'], ['r', 'Al azar']].forEach(function (o) { var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; rs.appendChild(op); });
        rs.value = s[1] || 'r'; rs.setAttribute('aria-label', 'Tu raza');
        rs.onchange = function () { NET.room.emit('lob', { t: 'race', id: JOIN.id, r: rs.value }).catch(function () { }); };
        row.appendChild(rs);
      } else if (s[0] === 'open' && JOIN.inSlot >= 0) {
        var mv = document.createElement('button'); mv.className = 'btn small'; mv.textContent = 'Ir aquí';
        mv.onclick = function () { NET.room.emit('lob', { t: 'slot', id: JOIN.id, i: i }).catch(function () { }); };
        row.appendChild(mv);
      } else { var sp = document.createElement('span'); sp.className = 'note'; sp.textContent = s[0] === 'human' || s[0] === 'ai' ? (s[1] === 'h' ? 'Humanos' : s[1] === 'o' ? 'Orcos' : 'Al azar') : ''; row.appendChild(sp); }
      box.appendChild(row);
    })(i);
  });
}
$('bLobbyLeave').onclick = function () { if (JOIN && NET.room) NET.room.emit('lob', { t: 'leave', id: JOIN.id }).catch(function () { }); JOIN = null; if (NET.groom) { NET.groom.leave().catch(function () { }); NET.groom = null; } show('sOnline'); renderLobbies(); };

function b64(bytes) { var s = ''; for (var i = 0; i < bytes.length; i += 8192) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192)); return btoa(s); }
function unb64(str) { var s = atob(str), b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }

/* ====================== PARTIDA ====================== */
var G = null;
function newView() { return { atkQ: [], ents: new Map(), list: [], dirty: true, pst: null, bits: null, sqSeen: {}, lastSq: -1, lastSnap: performance.now() }; }

function startGame(o) {
  if (G) G.stop();
  closeModal();
  var M = SIM.genMap(o.map); M.g0 = M.g.slice();
  G = { mode: o.mode, map: o.map, slot: o.slot, M: M, V: newView(), sel: [], selSet: {}, tm: null, place: null, cardMode: '', groups: {}, lastMsg: 0, ended: false, paused: false, speed: 1, spec: false,
    camp: o.campId != null ? o.campId : null,
    peers: o.peers || null, names: o.names || {}, host: o.host || null, cmdQ: [], cmdN: 0, ack: [0, 0, 0, 0, 0, 0, 0, 0], tick: 0, psTurn: 0, snapSq: 0, netFx: [], treesSentT: 0, idleIdx: 0, heroIdx: 0, teams: o.players.map(function (p, i) { return p ? (i < 4 ? 0 : 1) : -1; }),
    cfg: { map: o.map, players: o.players, seed: o.seed }, log: [], logSent: 0, logT: 0, ep: 1, hostGone: 0, tk: {}, absent: {}, skipH: {}, lastAk: [0, 0, 0, 0, 0, 0, 0, 0], pausedNet: false, migrating: false };
  if (o.mode !== 'client') {
    G.sim = new SIM.Sim({ map: o.map, players: o.players, seed: o.seed, camp: o.camp || null });
    G.sim.onError = function (e) { if (window.console) console.error(e); };
  }
  R3.buildMap(M); R3.clearFx();
  var st = M.starts[o.slot]; R3.cam.tx = st.x; R3.cam.tz = st.z + 2; R3.cam.d = mobile ? 34 : 28;
  G.fog = { vis: new Uint8Array(N * N), exp: new Uint8Array(N * N), t: -1e9, sig: '', on: true };
  G.fogCv = document.createElement('canvas'); G.fogCv.width = N; G.fogCv.height = N; R3.setFog(null, null);
  G.miniBase = document.createElement('canvas'); G.miniBase.width = N; G.miniBase.height = N; drawMapBase(G.miniBase.getContext('2d'), M, null);
  screens.forEach(function (s) { $(s).hidden = true; }); if ($('galDrag')) $('galDrag').hidden = true; if (typeof GAL !== 'undefined') GAL.open = false; $('hud').hidden = false;
  netUi(); netPresence(); $('netBan').hidden = true; if ($('graceBan')) $('graceBan').hidden = true; if ($('bTribute')) $('bTribute').hidden = true; $('tNet').textContent = o.mode === 'host' ? 'Online · anfitrión' : o.mode === 'client' ? 'Online' : '';
  $('qBox').hidden = !isTouch; $('bSpeed').hidden = o.mode !== 'local'; $('bSpeed').textContent = 'Velocidad ×1';
  G.acc = 0; G.lastT = performance.now();
  if (G.sim) { G.sim.step(); pullLocal(performance.now()); }
  startTicker();
  G.stop = function () { stopTicker(); G.ended = true; };
  ac(); preloadVox(); sfx('horn'); MUS.heat = 0;
  groupsSig = ''; renderGroupsBar();
  buildCard(true);
}
function leaveGame() {
  if (!G) return;
  G.stop(); var mode = G.mode; G = null; selClear();
  groupsSig = ''; renderGroupsBar();
  $('hud').hidden = true; if ($('campHud')) $('campHud').hidden = true; if ($('graceBan')) $('graceBan').hidden = true; if ($('bTribute')) $('bTribute').hidden = true; closeModal();
  if (mode === 'host') closeLobby();
  if (mode === 'client') { JOIN = null; if (NET.groom) { NET.groom.leave().catch(function () { }); NET.groom = null; } }
  R3.buildMap(menuMap); R3.clearFx(); show('sMenu');
}

/* ---------- reloj del juego (sigue aunque la pestaña esté en segundo plano) ---------- */
var tickWorker = null, tickIv = null;
function startTicker() {
  stopTicker();
  try { tickWorker = new Worker(URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},50)'], { type: 'text/javascript' }))); tickWorker.onmessage = onTick; }
  catch (e) { tickIv = setInterval(onTick, 50); }
}
function stopTicker() { if (tickWorker) { tickWorker.terminate(); tickWorker = null; } if (tickIv) { clearInterval(tickIv); tickIv = null; } }
function onTick() {
  if (!G || G.ended) return;
  var now = performance.now(), dt = now - G.lastT; G.lastT = now;
  if (G.mode === 'client') { if (now - (G.watchT || 0) > 1000) { G.watchT = now; netWatch(now); } netClientTick(now); return; }
  if (G.migrating) return;
  if (G.mode === 'host' && now - (G.watchT || 0) > 1000) { G.watchT = now; netWatch(now); }
  if (G.paused) { if (G.mode === 'host' && NET.groom && now - (G.keepT || 0) > 1000) { G.keepT = now; NET.groom.emit('chat', { l: 3, ep: G.ep, pz: 1 }).catch(function () { }); } return; }
  G.acc += Math.min(dt, 600) * (G.speed || 1);
  var steps = 0, maxSt = Math.max(6, Math.ceil(6 * (G.speed || 1)));
  while (G.acc >= 100 && steps < maxSt) { G.sim.step(); G.acc -= 100; steps++; G.tick++; if (G.mode === 'host') netHostTick(); }
  if (steps) pullLocal(now);
}
function pullLocal(now) {
  var sim = G.sim;
  applySnap(G.V, sim.snapshot(), now, 100, true);
  var fx = sim.takeFx(); handleFx(fx); if (G.mode === 'host') Array.prototype.push.apply(G.netFx, fx);
  G.V.pst = sim.pstate(G.slot);
  if (sim.treesDirty()) { G.V.bits = sim.treeBits(); R3.setTrees(G.V.bits); G.miniDirty = true; G.treesChanged = true; }
  afterPst();
}

/* ---------- vista: decodificación e interpolación ---------- */
function applySnap(V, bytes, now, iv, complete, seen) {
  var dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), n = (bytes.length / 16) | 0, ids = seen || {};
  for (var i = 0; i < n; i++) {
    var o = i * 16, id = dv.getUint16(o), k = D.TYPES[dv.getUint8(o + 2)]; if (!k) continue;
    var b3 = dv.getUint8(o + 3), x = dv.getUint16(o + 4) / 32, z = dv.getUint16(o + 6) / 32, f = dv.getUint8(o + 12) / 256 * Math.PI * 2, fl = dv.getUint8(o + 15), ex = dv.getUint8(o + 13);
    ids[id] = 1;
    var e = V.ents.get(id);
    if (!e || e.k !== k) { e = { id: id, k: k, rx: x, rz: z, rf: f, px: x, pz: z, pf: f, tx: x, tz: z, tf: f, lt: now, iv: iv, idle: now }; V.ents.set(id, e); V.dirty = true; }
    else {
      var jump = Math.abs(e.tx - x) + Math.abs(e.tz - z) > 6 || e.hidden;
      e.px = jump ? x : e.rx; e.pz = jump ? z : e.rz; e.pf = e.rf; e.tx = x; e.tz = z; e.tf = f; e.lt = now; e.iv = iv;
    }
    var na = b3 & 15; if (na === 2 && e.anim !== 2) { e.atk = now; if (V.atkQ && V.atkQ.length < 40) V.atkQ.push(e); } e.o = b3 >> 4; e.anim = na; var ohp = e.hp; e.hp = dv.getUint16(o + 8); if (ohp != null && e.hp < ohp && !e.cons && U[k].k !== 'mine') e.hitD = (e.hitD || 0) + (ohp - e.hp); e.mhp = dv.getUint16(o + 10); e.lv = dv.getUint8(o + 14);
    e.cons = !!(fl & 1); e.prog = e.cons ? ex / 255 : 1; if (e.hidden !== !!(fl & 2)) V.dirty = true; e.hidden = !!(fl & 2); e.shield = !!(fl & 4); e.sum = !!(fl & 8); e.cg = !!(fl & 16); e.cw = !!(fl & 32); e.hero = !!(fl & 64);
    e.ex = ex; e.air = !!U[k].air;
    if (e.anim !== 0 || e.hidden || e.cg || e.cw) e.idle = now;
  }
  if (complete) {
    V.ents.forEach(function (e, id) { if (!ids[id]) { V.ents.delete(id); V.dirty = true; if (!e.hidden && !e.fg) R3.die(e); } });
  }
  if (V.dirty) { V.list = Array.from(V.ents.values()); V.dirty = false; }
}
function lerpAng(a, b, t) { var d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * t; }
function interp(V, now) {
  for (var i = 0; i < V.list.length; i++) {
    var e = V.list[i], a = Math.min(1, (now - e.lt) / e.iv);
    e.rx = e.px + (e.tx - e.px) * a; e.rz = e.pz + (e.tz - e.pz) * a; e.rf = lerpAng(e.pf, e.tf, Math.min(1, a * 1.6)); e.ry = e.air ? 3.4 : 0;
  }
}
function vEnt(id) { return G && G.V.ents.get(id); }
function handleFx(list) {
  if (!list) return;
  list.forEach(function (f) {
    if (!Array.isArray(f)) return;
    var a = vEnt(f[1]), b = vEnt(f[2]), k = f[0];
    if (k === 1 && a && b) { var pk = U[a.k].proj || 'bolt'; sfx(pk === 'magic' || pk === 'water' ? 'magic' : pk === 'rock' ? 'thud' : pk === 'axe' || pk === 'hammer' ? 'axe' : 'bow', a.tx, a.tz); MUS.heat = performance.now(); var ha = R3.entHeight(a.k) * 0.6, hb = R3.entHeight(b.k) * 0.5, d = Math.hypot(b.tx - a.tx, b.tz - a.tz); R3.proj(a.tx, ha, a.tz, b.tx, hb, b.tz, pk, d / (U[a.k].pspd || 14) + 0.05); }
    else if (k === 2 && f[1] === 1) {
      var qx = f[3] / 10, qz = f[4] / 10; sfx('quake', qx, qz);
      R3.ring(qx, qz, 0xc29e68, 5.4, 0.72); R3.ring(qx, qz, 0x8a643c, 3.6, 0.52);
      R3.smoke(qx, 0.35, qz, 0x6e5c46, 10, 1.3, 4.2);
      R3.shake(0.55, 0.55, qx, qz);
      for (var qi = 0; qi < 14; qi++) R3.burst(qx + (Math.random() - .5) * 9, 0.3, qz + (Math.random() - .5) * 9, 0x8a6a40, 1, 0.9, 3.0, 0.8);
    }
    else if (k === 2) {
      var x = f[3] / 10, z = f[4] / 10; sfx('fire', x, z);
      R3.ring(x, z, 0xff5a18, 3.8, 0.65); R3.ring(x, z, 0xffc844, 2.2, 0.42);
      R3.pillar(x, z, 0xff6e20, 1.2, 5.2, 0.42);
      R3.smoke(x, 0.7, z, 0x3b2c24, 5, 1.3, 2.2);
      R3.shake(0.28, 0.32, x, z);
      for (var i = 0; i < 12; i++) R3.burst(x + (Math.random() - .5) * 4.2, 4.2 + Math.random() * 2.5, z + (Math.random() - .5) * 4.2, i % 2 ? 0xff7020 : 0xffcc44, 1, 0.72, -4.5, 0.6, { sprite: true, s: 0.42 });
    }
    else if (k === 3 && a && b) { sfx('zap', a.tx, a.tz); R3.zap(a.tx, R3.entHeight(a.k) * 0.7, a.tz, b.tx, R3.entHeight(b.k) * 0.5, b.tz, 0x80c8ff); }
    else if (k === 4 && a) { sfx('heal', a.tx, a.tz); if (b && b.id !== a.id) R3.zap(b.tx, R3.entHeight(b.k) * 0.65, b.tz, a.tx, R3.entHeight(a.k) * 0.5, a.tz, 0x58ff92); R3.pillar(a.tx, a.tz, 0x50ff80, 0.8, 3.6, 0.62); R3.burst(a.tx, 0.4 + (a.air ? 3.4 : 0), a.tz, 0x62ff90, 10, 0.9, 2.2, 1.0, { sprite: true, grav: -0.5, s: 0.3 }); }
    else if (k === 5 && a) { sfx('whirl', a.tx, a.tz); R3.ring(a.tx, a.tz, 0xe8f2ff, 3.8, 0.42); R3.ring(a.tx, a.tz, 0xa8b8c8, 2.6, 0.3); R3.burst(a.tx, 0.6, a.tz, 0xf0f6ff, 12, 0.45, 0.7, 6.5, { sprite: true, s: 0.28 }); }
    else if (k === 6 && a) { R3.pillar(a.tx, a.tz, 0xffd84a, 1.15, 6.5, 1.05); R3.ring(a.tx, a.tz, 0xffe060, 2.8, 0.95); R3.ring(a.tx, a.tz, 0xffb830, 1.8, 0.65); R3.burst(a.tx, 0.5, a.tz, 0xffe478, 16, 1.15, 2.8, 1.2, { sprite: true, grav: -0.6, s: 0.36 }); if (a.o === G.slot) snd('lvl'); }
    else if (k === 7 && a) { R3.pillar(a.tx, a.tz, 0x50a8ff, 1.1, 5.0, 0.78); R3.ring(a.tx, a.tz, 0x70c8ff, 2.6, 0.7); R3.burst(a.tx, 0.6, a.tz, 0x80d0ff, 16, 0.85, 2.2, 2.0, { sprite: true, s: 0.34 }); }
    else if (k === 8 && a) { R3.smoke(a.tx, 0.5, a.tz, 0xc8b890, 8, 1.15, 2.8); R3.ring(a.tx, a.tz, 0xf0d282, 2.8, 0.65); if (a.o === G.slot) snd('done'); }
    else if (k === 9 && a) { sfx('shield', a.tx, a.tz); R3.pillar(a.tx, a.tz, 0xffe078, 1.05, 4.2, 0.65); R3.ring(a.tx, a.tz, 0xffe890, 2.2, 0.65); R3.burst(a.tx, 1, a.tz, 0xffe488, 14, 0.8, 1.6, 2.0, { sprite: true, s: 0.32 }); }
    else if (k === 10 && a) { R3.pillar(a.tx, a.tz, 0x50ff80, 1.5, 4.8, 0.75); R3.ring(a.tx, a.tz, 0x50ff80, 6.2, 0.85); R3.ring(a.tx, a.tz, 0x90ffb0, 3.6, 0.6); }
    else if (k === 11 && a) { sfx('crit', a.tx, a.tz); R3.ring(a.tx, a.tz, 0xff3828, 1.7, 0.36); R3.burst(a.tx, 1.2, a.tz, 0xff5030, 10, 0.45, 2.0, 2.4, { sprite: true, s: 0.34 }); R3.shake(0.14, 0.16, a.tx, a.tz); }
    else if (k === 12 && a) { R3.pillar(a.tx, a.tz, 0x5090ff, 0.75, 3.2, 0.55); R3.burst(a.tx, 0.6, a.tz, 0x60a0ff, 10, 0.85, 2.0, 1.0, { sprite: true, grav: -0.4, s: 0.28 }); }
    else if (k === 14 && a) {
      var fy = R3.entHeight(a.k) * 0.5 + (a.air ? 3.4 : 0); sfx(f[2] === 1 ? 'ice' : f[2] === 3 ? 'curse' : f[2] === 4 ? 'dodge' : 'thud', a.tx, a.tz);
      if (f[2] === 1) { R3.ring(a.tx, a.tz, 0x80e0ff, 1.6, 0.65); R3.burst(a.tx, fy, a.tz, 0xa8f0ff, 12, 0.8, 1.1, 1.3, { sprite: true, s: 0.3 }); }
      else if (f[2] === 2) { R3.burst(a.tx, fy + 0.8, a.tz, 0xffe060, 8, 0.7, 0.6, 1.2, { sprite: true, s: 0.3 }); }
      else if (f[2] === 3) { R3.pillar(a.tx, a.tz, 0xa040ff, 0.85, 3.4, 0.6); R3.ring(a.tx, a.tz, 0xc060ff, 1.8, 0.9); R3.burst(a.tx, fy, a.tz, 0xb858ff, 12, 1.0, 1.4, 1.0, { sprite: true, s: 0.3 }); }
      else if (f[2] === 4) { R3.burst(a.tx, fy, a.tz, 0xffffff, 6, 0.4, 0.6, 1.8, { sprite: true, s: 0.26 }); }
    }
  });
}

/* ---------- red: registro de órdenes, pausa y traspaso del anfitrión ----------
   El anfitrión anota cada orden con el paso en que se ejecutó y la reparte a todos. Si el anfitrión se va, el jugador elegido
   repite la partida desde cero con ese registro (la simulación es determinista) y sigue como nuevo anfitrión. */
function hostCmd(s, c) {
  c = JSON.parse(JSON.stringify(c));
  if (G.log) G.log.push([G.sim.tickN(), s, c]);
  G.sim.command(s, c);
}
function hostSetAI(s, d) { if (G.log) G.log.push([G.sim.tickN(), s, { ai: d }]); G.sim.setAI(s, d); }
function humanSlots() { var out = []; if (G && G.cfg) G.cfg.players.forEach(function (p, s) { if (p && !p.ai) out.push(s); }); return out; }
function peerBySlot() {
  var by = {}; if (NET.groom) NET.groom.peers().forEach(function (p) { var s = p.presence && p.presence.sl; if (typeof s === 'number' && s >= 0 && s < 8) by[s] = p; });
  return by;
}
function netPresence() { if (NET.groom && G && G.mode !== 'local') NET.groom.presence(G.mode === 'host' ? { sl: G.slot, h: G.ep } : { sl: G.slot, h: null }).catch(function () { }); }
function hdrMsg() { return { l: 0, ep: G.ep, ln: G.log.length, cfg: G.cfg.players, seed: G.cfg.seed, map: G.cfg.map }; }
function emitLog(from, max) {
  var gr = NET.groom, i = from, n = 0;
  while (i < G.log.length && n++ < max) {
    var e = [], sz = 0; while (i + e.length < G.log.length && sz < 2600) { var it = G.log[i + e.length]; sz += JSON.stringify(it).length + 1; if (e.length && sz > 2800) break; e.push(it); }
    gr.emit('chat', { l: 1, ep: G.ep, a: i, t: G.sim.tickN(), e: e }).catch(function () { }); i += e.length;
  }
  return i;
}
function hostNetExtra() {
  if (G.tick % 2 === 0) {
    if (G.logSent < G.log.length) G.logSent = emitLog(G.logSent, 4);
    else if (G.tick % 10 === 0) NET.groom.emit('chat', { l: 1, ep: G.ep, a: G.log.length, t: G.sim.tickN(), e: [] }).catch(function () { });
  }
  if (G.tick % 50 === 0) NET.groom.emit('chat', hdrMsg()).catch(function () { });
}
function onLogMsg(msg) {
  var d = msg.data; if (!G || !d) return;
  if (d.l === 2) {                                           // un cliente pide órdenes que le faltan
    if (G.mode === 'host' && G.log && isFinite(d.f) && d.f >= 0) emitLog(Math.min(d.f | 0, G.log.length), 3);
    return;
  }
  if (G.mode === 'host') return;
  var ep = d.ep | 0;
  if (ep > G.ep && (d.l === 0 || d.l === 5)) { var pr = NET.groom && NET.groom.peers().filter(function (p) { return p.peer === msg.peer; })[0]; if (pr && pr.presence && typeof pr.presence.sl === 'number') switchHost(msg.peer, ep); }
  if (msg.peer !== G.host || ep !== G.ep) return;
  if (d.l === 0 || d.l === 5) {
    if (Array.isArray(d.cfg)) G.cfg = { map: d.map | 0, players: d.cfg, seed: d.seed };
    if (typeof d.ln === 'number' && G.log.length > d.ln) G.log.length = d.ln;
  } else if (d.l === 1 && Array.isArray(d.e)) {
    if (isFinite(d.t)) G.logT = Math.max(G.logT, d.t | 0);
    var a = d.a | 0;
    if (a > G.log.length) { var now = performance.now(); if (now - (G.lgqT || 0) > 1000 && NET.groom) { G.lgqT = now; NET.groom.emit('chat', { l: 2, f: G.log.length }).catch(function () { }); } }
    else { for (var i = G.log.length - a; i < d.e.length; i++) if (Array.isArray(d.e[i])) G.log.push(d.e[i]); }
  } else if (d.l === 3) { G.pausedNet = !!d.pz; G.V.lastSnap = performance.now(); }
}
function switchHost(peer, ep) {
  if (!G || G.mode === 'local') return;
  if (G.mode === 'host') { demoteToClient(peer, ep); return; }
  G.host = peer; G.ep = ep; G.hostGone = 0; G.skipH = {}; G.pausedNet = false; G.V.lastSq = -1; G.V.sqSeen = {};
  toast('Un nuevo anfitrión continúa la partida.');
}
function demoteToClient(peer, ep) {
  G.mode = 'client'; G.sim = null; G.peers = null; G.host = peer; G.ep = ep; G.cmdQ = []; G.hostGone = 0; G.paused = false; G.V.lastSq = -1; G.V.sqSeen = {};
  $('tNet').textContent = 'Online'; netUi(); toast('Otro jugador tomó el mando de la partida.');
}
function netUi() { $('bPause').hidden = !G || G.mode === 'client'; }
/* vigilancia (cada segundo): quién está conectado, relevo de jugadores caídos, elección del nuevo anfitrión */
function netWatch(now) {
  if (!G || G.mode === 'local' || !NET.groom || NET.down || G.migrating) return;
  var peers = NET.groom.peers(), by = peerBySlot(), me = G.slot;
  var better = peers.filter(function (p) { return !p.isMe && p.presence && typeof p.presence.h === 'number' && p.presence.h > G.ep; })[0];
  if (better) { switchHost(better.peer, better.presence.h); if (G.mode === 'host') return; }
  if (G.mode === 'host') {
    G.cfg.players.forEach(function (pl, s) {
      if (!pl || pl.ai || s === me) return; var cur = by[s];
      if (cur && !cur.isMe) {
        if (G.tk[s]) { G.tk[s] = false; hostSetAI(s, null); G.sim.notice((G.cfg.players[s].name || 'Jugador') + ' volvió a la partida.'); }
        G.peers[s] = cur.peer; delete G.absent[s];
      } else if (!G.tk[s]) {
        G.absent[s] = G.absent[s] || now;
        if (now - G.absent[s] > 12000) { G.tk[s] = true; hostSetAI(s, 'n'); G.sim.notice((G.cfg.players[s].name || 'Jugador') + ' se desconectó; la computadora toma su lugar.'); }
      }
    });
    return;
  }
  var hostHere = peers.some(function (p) { return p.peer === G.host; });
  if (hostHere) { G.hostGone = 0; return; }
  if (!G.hostGone) { G.hostGone = now; return; }
  if (now - G.hostGone < 3000) return;
  var cand = humanSlots().filter(function (s) { return by[s] && !G.skipH[s] && by[s].peer !== G.host; });
  if (!cand.length) { if (now - G.hostGone > 20000 && !G.overShown) { G.overShown = true; endModal('Partida terminada', 'Ya no queda ningún jugador conectado que pueda continuar la partida.'); G.stop(); } return; }
  var el = Math.min.apply(null, cand);
  if (el === me) { becomeHost(); return; }
  if (now - G.hostGone > 50000) { G.skipH[el] = 1; G.hostGone = now - 3000; }       // el elegido no respondió: se prueba con el siguiente
}
function becomeHost() {
  var g = G; if (g.migrating) return;
  if (!g.cfg || !g.cfg.players) { if (!g.overShown) { g.overShown = true; endModal('El anfitrión salió', 'La partida terminó porque el anfitrión cerró la página.'); g.stop(); } return; }
  g.migrating = true; g.migTxt = 'Recuperando la partida… 0%';
  var cfg = g.cfg, B = new SIM.Sim({ map: cfg.map, players: cfg.players, seed: cfg.seed }), li = 0, target = g.logT | 0, log = g.log.slice();
  B.onError = function (e) { if (window.console) console.error(e); };
  B.step();
  function apply(until) {
    while (li < log.length && log[li][0] <= until) {
      var it = log[li++], s = it[1] | 0, c = it[2]; if (!c || typeof c !== 'object') continue;
      if ('ai' in c) B.setAI(s, c.ai); else B.command(s, c);
    }
  }
  function slice() {
    if (G !== g || g.ended) return; var t0 = performance.now();
    while (B.tickN() < target && performance.now() - t0 < 30) { apply(B.tickN()); B.step(); }
    g.migTxt = 'Recuperando la partida… ' + Math.min(99, Math.floor(B.tickN() / Math.max(1, target) * 100)) + '%';
    if (B.tickN() < target) setTimeout(slice, 0); else finish();
  }
  function finish() {
    apply(1e9); B.takeFx();
    g.sim = B; g.mode = 'host'; g.ep = (g.ep | 0) + 1; g.peers = {}; g.tk = {}; g.absent = {}; g.migrating = false; g.hostGone = 0; g.paused = false; g.pausedNet = false;
    g.names = {}; cfg.players.forEach(function (p, i) { if (p) g.names[i] = p.name; });
    g.logSent = g.log.length; g.tick = 0; g.snapSq = 0; g.acc = 0; g.lastT = performance.now(); g.ack = (g.lastAk || [0, 0, 0, 0, 0, 0, 0, 0]).slice();
    JOIN = null; var by = peerBySlot();
    NET.groom.on('cmd', onCmdMsg, function () { });
    netPresence(); NET.groom.emit('chat', Object.assign(hdrMsg(), { l: 5 })).catch(function () { });
    cfg.players.forEach(function (pl, s) {
      if (!pl || pl.ai || s === g.slot) return;
      if (by[s]) g.peers[s] = by[s].peer; else { g.tk[s] = true; hostSetAI(s, 'n'); B.notice((pl.name || 'Jugador') + ' no está conectado; la computadora toma su lugar.'); }
    });
    var ak = g.ack[g.slot] | 0; g.cmdQ.forEach(function (c) { if (c[0] > ak) hostCmd(g.slot, c[1]); }); g.cmdQ = [];
    g.V.lastSq = -1; g.V.sqSeen = {}; $('tNet').textContent = 'Online · anfitrión'; netUi(); toast('Ahora eres el anfitrión de la partida.');
    pullLocal(performance.now());
  }
  slice();
}
function updateBan(now) {
  var t = '';
  if (NET.down) t = 'Sin conexión con el servidor: reconectando…';
  else if (G.migrating) t = G.migTxt;
  else if (G.mode === 'client' && G.hostGone) t = 'El anfitrión se desconectó: eligiendo nuevo anfitrión…';
  else if (G.paused || G.pausedNet) t = 'Partida en pausa';
  else if (G.mode === 'client' && now - G.V.lastSnap > 4000) t = 'Esperando al anfitrión…';
  var b = $('netBan'); if (b) { b.hidden = !t; if (t) b.textContent = t; }
}

/* ---------- red: anfitrión ---------- */
function netHostTick() {
  var gr = NET.groom; if (!gr || !G.sim) return;
  if (G.tick % 2 === 0) {
    var bytes = G.sim.snapshot(), per = 140, n = Math.max(1, Math.ceil(bytes.length / 16 / per)), sq = ++G.snapSq, fx = G.netFx.splice(0, G.netFx.length).slice(-28);
    for (var i = 0; i < n; i++) {
      var part = bytes.subarray(i * per * 16, Math.min(bytes.length, (i + 1) * per * 16)), msg = { sq: sq, i: i, n: n, d: b64(part) };
      if (i === 0) { msg.ak = G.ack; msg.ep = G.ep; if (G.paused) msg.pz = 1; msg.fx = fx; if (JSON.stringify(msg).length > 3900) msg.fx = []; }
      gr.emit('snap', msg).catch(function () { });
    }
  }
  hostNetExtra();
  var humans = Object.keys(G.peers || {});
  if (humans.length) {
    var s = +humans[G.psTurn++ % humans.length], ps = G.sim.pstate(s);
    if (ps) { var js = JSON.stringify(ps); if (js.length > 3800) { ps.m = ps.m.slice(-2); Object.keys(ps.b).forEach(function (k) { if (!ps.b[k].q.length) delete ps.b[k]; }); js = JSON.stringify(ps); } if (js.length < 4000) gr.emit('ps', ps).catch(function () { }); }
  }
  if (G.tick - G.treesSentT >= 20 && (G.treesChanged || G.tick - G.treesSentT >= 50)) { G.treesSentT = G.tick; G.treesChanged = false; gr.emit('tr', { b: b64(G.sim.treeBits()) }).catch(function () { }); }
}
function onCmdMsg(msg) {
  if (!G || G.mode !== 'host') return;
  var d = msg.data; if (!d || typeof d !== 'object') return;
  var s = d.s | 0; if (!G.peers || G.peers[s] !== msg.peer || !Array.isArray(d.cs)) return;
  d.cs.forEach(function (it) { if (!Array.isArray(it)) return; var n = it[0] | 0; if (n <= G.ack[s] || n > G.ack[s] + 50) return; G.ack[s] = n; hostCmd(s, it[1]); });
}
/* ---------- red: cliente ---------- */
function onSnap(msg) {
  if (!G || G.mode !== 'client' || msg.peer !== G.host) return;
  var d = msg.data; if (!d || typeof d.d !== 'string') return;
  if (d.ep && d.ep !== G.ep) return;
  var V = G.V, now = performance.now(); if (d.sq < V.lastSq) return;
  G.pausedNet = !!d.pz;
  var rec = V.sqSeen[d.sq] || (V.sqSeen[d.sq] = { got: 0, ids: {}, n: d.n });
  var bytes; try { bytes = unb64(d.d); } catch (e) { return; }
  applySnap(V, bytes, now, 230, false, rec.ids); rec.got++;
  if (d.i === 0) { handleFx(d.fx); if (Array.isArray(d.ak)) { G.lastAk = d.ak.slice(0, 8); var ak = d.ak[G.slot] | 0; if (ak > G.cmdN) G.cmdN = ak; G.cmdQ = G.cmdQ.filter(function (c) { return c[0] > ak; }); } }
  if (rec.got >= rec.n) { V.lastSq = d.sq; applySnap(V, new Uint8Array(0), now, 230, true, rec.ids); Object.keys(V.sqSeen).forEach(function (k) { if (+k <= d.sq) delete V.sqSeen[k]; }); }
  V.lastSnap = now;
}
function onPs(msg) { if (!G || G.mode !== 'client' || msg.peer !== G.host) return; var d = msg.data; if (d && d.s === G.slot) { G.V.pst = d; afterPst(); } }
function onTr(msg) { if (!G || G.mode !== 'client' || msg.peer !== G.host) return; var d = msg.data; if (d && typeof d.b === 'string') { try { G.V.bits = unb64(d.b); R3.setTrees(G.V.bits); G.miniDirty = true; } catch (e) { } } }
function netClientTick(now) {
  if (G.cmdQ.length && NET.groom && now - (G.lastCmdSend || 0) > 160) { G.lastCmdSend = now; NET.groom.emit('cmd', { s: G.slot, cs: G.cmdQ.slice(0, 8) }).catch(function () { }); }
}

/* ---------- enviar órdenes ---------- */
function send(c) {
  if (!G || G.ended) return;
  if (G.spec) { toast('Estás observando: no puedes dar órdenes.'); return; }
  if (c.ids) { if (c.c === 'attack' || c.c === 'amove') vox('ataque'); else if (/^(move|gold|wood|build|patrol|repair|hold|cast|follow)$/.test(c.c)) vox('orden'); }
  if (G.mode === 'client') { G.cmdQ.push([++G.cmdN, c]); if (G.cmdQ.length > 40) G.cmdQ.shift(); G.lastCmdSend = 0; netClientTick(performance.now()); }
  else if (G.mode === 'host') hostCmd(G.slot, c);
  else G.sim.command(G.slot, c);
}

/* ====================== SELECCIÓN ====================== */
function selClear() { if (G) { G.sel = []; G.selSet = {}; G.cardMode = ''; } }
function setSel(ids) { var f0 = ids.length && vEnt(ids[0]); if (f0 && mine(f0) && !isB(f0)) vox('seleccion'); G.sel = ids.slice(0, D.MAXSEL); G.selSet = {}; G.sel.forEach(function (id) { G.selSet[id] = 1; }); G.cardMode = ''; cancelModes(); buildCard(true); renderInfo(true); }
function mine(e) { return e && e.o === G.slot; }
function isB(e) { var k = U[e.k].k; return k === 'bld' || k === 'mine'; }
function selEnts() { return G.sel.map(vEnt).filter(function (e) { return e && !e.hidden; }); }
function ally(o) { return o < 8 && G.teams[o] === G.teams[G.slot]; }
function prune() {
  var ch = false; G.sel = G.sel.filter(function (id) { var e = vEnt(id); if (!e || (e.hidden && !mine(e)) || (e.fg && !mine(e))) { delete G.selSet[id]; ch = true; return false; } return true; });
  if (ch) { buildCard(true); renderInfo(true); }
}
/* ---------- niebla de guerra (solo en la vista: cada jugador calcula lo que ve su equipo) ---------- */
function visR(k) { var d = U[k]; return d.sight > 0 ? d.sight + 1.5 + (d.air ? 1.5 : 0) : (d.k === "bld" ? d.sz + 6 : d.k === "mine" ? 0 : 6.5); }
function updateFog(now) {
  var F = G.fog; if (!F.on || now - F.t < 250) return; F.t = now;
  var vis = F.vis, exp = F.exp, ch = false, prev = vis.slice();
  vis.fill(0);
  G.V.list.forEach(function (e) {
    if (!ally(e.o) || U[e.k].k === "mine") return;
    var r = visR(e.k), r2 = r * r, x0 = Math.max(0, Math.floor(e.rx - r)), x1 = Math.min(N - 1, Math.ceil(e.rx + r)), z0 = Math.max(0, Math.floor(e.rz - r)), z1 = Math.min(N - 1, Math.ceil(e.rz + r));
    for (var z = z0; z <= z1; z++) { var dz = z + 0.5 - e.rz; for (var x = x0; x <= x1; x++) { var dx = x + 0.5 - e.rx; if (dx * dx + dz * dz <= r2) vis[z * N + x] = 1; } }
  });
  for (var i = 0; i < vis.length; i++) { if (vis[i]) exp[i] = 1; if (vis[i] !== prev[i]) ch = true; }
  if (ch || !F.init) { F.init = 1; R3.setFog(vis, exp); drawFogMini(); }
}
function drawFogMini() {
  var F = G.fog, c = G.fogCv.getContext("2d"), im = c.createImageData(N, N), d = im.data;
  for (var i = 0; i < N * N; i++) { var a = F.vis[i] ? 0 : F.exp[i] ? 110 : 235; d[i * 4 + 3] = a; }
  c.putImageData(im, 0, 0);
}
function fogCell(x, z) { var cx = Math.floor(x), cz = Math.floor(z); if (cx < 0 || cz < 0 || cx >= N || cz >= N) return 0; return G.fog.vis[cz * N + cx]; }
function applyFog() {
  var F = G.fog; var off = !F.on || G.V.pst && G.V.pst.df;
  G.V.list.forEach(function (e) {
    if (off || ally(e.o)) { e.fg = false; e.dim = false; return; }
    var v = fogCell(e.rx, e.rz), b = isB(e);
    if (v) { e.seen = true; e.fg = false; e.dim = false; return; }
    if (b && e.seen) { e.fg = false; e.dim = true; return; }
    e.fg = true; e.dim = false;
  });
}
function pickAt(sx, sy) {
  var best = null, bs = 1e9;
  G.V.list.forEach(function (e) {
    if (e.hidden || e.fg) return; var d = U[e.k], bld = isB(e), h = R3.entHeight(e.k);
    var p = R3.project(e.rx, (e.air ? 3.4 : 0) + h * (e.air ? 0.15 : 0.45), e.rz, W, H); if (!p.ok) return;
    var q = R3.project(e.rx + (bld ? d.sz * 0.55 : Math.max(0.45, d.r) * 1.3), (e.air ? 3.4 : 0) + h * 0.45, e.rz, W, H), rp = Math.max(14, Math.abs(q.x - p.x) * (bld ? 1 : 1.25));
    var dd = Math.hypot(p.x - sx, p.y - sy); if (dd > rp + (bld ? 0 : 6)) return;
    var sc = dd / rp + (bld ? 0.6 : 0); if (sc < bs) { bs = sc; best = e; }
  });
  return best;
}
function pickTree(gp) {
  if (!gp) return -1; var cx = Math.floor(gp.x), cz = Math.floor(gp.z), best = -1, bd = 2.2;
  for (var dz = -1; dz <= 1; dz++) for (var dx = -1; dx <= 1; dx++) {
    var x = cx + dx, z = cz + dz; if (x < 0 || z < 0 || x >= N || z >= N) continue;
    var ti = G.M.treeAt[z * N + x]; if (ti < 0 || !R3.treeAlive(ti)) continue;
    var dd = Math.hypot(x + 0.5 - gp.x, z + 0.5 - gp.z); if (dd < bd) { bd = dd; best = ti; }
  }
  return best;
}
function boxSelect(x0, y0, x1, y1, add) {
  var a = Math.min(x0, x1), b = Math.max(x0, x1), c = Math.min(y0, y1), d = Math.max(y0, y1), ids = add ? G.sel.slice() : [];
  G.V.list.forEach(function (e) { if (!mine(e) || e.hidden || isB(e)) return; var p = R3.project(e.rx, e.air ? 3.6 : 0.5, e.rz, W, H); if (p.ok && p.x >= a && p.x <= b && p.y >= c && p.y <= d && ids.indexOf(e.id) < 0) ids.push(e.id); });
  ids.sort(function (i, j) { var A = vEnt(i), B = vEnt(j); return (B.hero ? 1 : 0) - (A.hero ? 1 : 0); });
  if (ids.length) { setSel(ids); snd('sel'); }
}
function selectType(e) {
  var ids = [];
  G.V.list.forEach(function (o) { if (o.k === e.k && mine(o) && !o.hidden) { var p = R3.project(o.rx, 0.5, o.rz, W, H); if (p.ok && p.x >= 0 && p.x <= W && p.y >= 0 && p.y <= H) ids.push(o.id); } });
  if (ids.indexOf(e.id) < 0) ids.unshift(e.id);
  setSel(ids); snd('sel');
}

/* ====================== MODOS DE ORDEN ====================== */
function cancelModes() { G.tm = null; G.place = null; $('banner').hidden = true; }
function banner(t, okBtn) { $('bannerT').textContent = t; $('bannerOk').hidden = !okBtn; $('banner').hidden = false; }
$('bannerX').onclick = function () { if (G) { cancelModes(); buildCard(true); } };
$('bannerOk').onclick = function () { if (G && G.place && G.place.has) confirmPlace(); };
function startTarget(tm) { G.tm = tm; G.place = null; banner(tm.label); }
function feedback(x, z, col) { R3.ring(x, z, col, 1.5, 0.5, true); R3.ring(x, z, col, 0.5, 0.5); }
function issueAt(sx, sy, kind) {
  var gp = R3.screenToGround(sx, sy, W, H), t = pickAt(sx, sy), ids = myUnitSel();
  if (!gp) return;
  var tm = G.tm;
  if (tm && tm.k === 'cast') {
    var ab = D.AB[tm.a], h = vEnt(tm.h);
    if (!h) return cancelModes();
    if (ab.tgt === 'point') send({ c: 'cast', ids: [h.id], a: tm.a, x: gp.x, z: gp.z });
    else { if (!t || isB(t) || (ab.tgt === 'ally' ? !ally(t.o) : (t.o === 8 || ally(t.o)))) { toast(ab.tgt === 'ally' ? 'Elige una unidad aliada.' : 'Elige una unidad enemiga.'); snd('err'); return; } send({ c: 'cast', ids: [h.id], a: tm.a, t: t.id }); }
    feedback(gp.x, gp.z, 0x80c0ff); snd('ack'); cancelModes(); buildCard(true); return;
  }
  if (tm && tm.k === 'rally') { var b = G.sel[0]; send({ c: 'rally', id: b, x: gp.x, z: gp.z, t: t ? t.id : 0, tree: pickTree(gp) >= 0 && !t ? pickTree(gp) : undefined }); feedback(gp.x, gp.z, 0xffffff); snd('ack'); cancelModes(); buildCard(true); return; }
  if (!ids.length) { cancelModes(); return; }
  var q = keys.Shift ? 1 : undefined;
  if (tm && tm.k === 'move') { send({ c: 'move', ids: ids, x: gp.x, z: gp.z, q: q }); feedback(gp.x, gp.z, q ? 0xffe060 : 0x40ff60); }
  else if (tm && tm.k === 'patrol') { send({ c: 'patrol', ids: ids, x: gp.x, z: gp.z, q: q }); feedback(gp.x, gp.z, 0x60c0ff); }
  else if (tm && tm.k === 'repair') { if (t && isB(t) && ally(t.o) && !t.cons && t.hp < t.mhp) { send({ c: 'repair', ids: ids, t: t.id, q: q }); feedback(t.rx, t.rz, 0x40ff60); } else { toast('Elige un edificio aliado dañado.'); snd('err'); return; } }
  else if (tm && tm.k === 'amove') { if (t && t.o !== 8 && !ally(t.o)) send({ c: 'attack', ids: ids, t: t.id, q: q }); else send({ c: 'amove', ids: ids, x: gp.x, z: gp.z, q: q }); feedback(gp.x, gp.z, q ? 0xffe060 : 0xff4040); }
  else {
    var tree = t ? -1 : pickTree(gp);
    send({ c: 'smart', ids: ids, x: gp.x, z: gp.z, t: t ? t.id : 0, tree: tree >= 0 ? tree : undefined, q: q });
    feedback(gp.x, gp.z, q ? 0xffe060 : t && t.o !== 8 && !ally(t.o) ? 0xff4040 : 0x40ff60);
  }
  snd('ack'); cancelModes(); buildCard(true);
}
function myUnitSel() { return G.sel.filter(function (id) { var e = vEnt(id); return e && mine(e) && !isB(e); }); }
function myBldSel() { var e = vEnt(G.sel[0]); return G.sel.length === 1 && e && mine(e) && isB(e) ? e : null; }
function smartAt(sx, sy) {
  if (myBldSel()) { var b = myBldSel(); if (!b.cons && (U[b.k].trains)) { G.tm = { k: 'rally' }; issueAt(sx, sy); } return; }
  if (myUnitSel().length) issueAt(sx, sy);
}
// colocación de edificios
var occ = null, occT = 0;
function buildOcc() {
  occ = new Uint8Array(N * N);
  G.V.list.forEach(function (e) { var d = U[e.k]; if (d.k !== 'bld' && d.k !== 'mine') return; var gx = Math.round(e.tx - d.sz / 2), gz = Math.round(e.tz - d.sz / 2); for (var z = gz; z < gz + d.sz; z++) for (var x = gx; x < gx + d.sz; x++) if (x >= 0 && z >= 0 && x < N && z < N) occ[z * N + x] = 1; });
  occT = performance.now();
}
function placeOk(k, gx, gz) {
  var sz = U[k].sz; if (!occ || performance.now() - occT > 300) buildOcc();
  for (var z = gz; z < gz + sz; z++) for (var x = gx; x < gx + sz; x++) {
    if (x < 0 || z < 0 || x >= N || z >= N) return false; var c = z * N + x, v = G.M.g0[c];
    if (v === 1 || v === 2) return false; if (v === 3 && R3.treeAlive(G.M.treeAt[c])) return false; if (occ[c]) return false;
  }
  return true;
}
function startPlace(k) { G.tm = null; G.place = { b: k, sz: U[k].sz, has: false }; banner(isTouch ? 'Toca dónde construir ' + U[k].name + ' y confirma.' : 'Haz clic donde construir ' + U[k].name + '.', isTouch); }
function placeAtScreen(sx, sy) {
  var gp = R3.screenToGround(sx, sy, W, H); if (!gp || !G.place) return;
  var p = G.place; p.gx = Math.round(gp.x - p.sz / 2); p.gz = Math.round(gp.z - p.sz / 2); p.ok = placeOk(p.b, p.gx, p.gz); p.has = true;
}
function confirmPlace() {
  var p = G.place; if (!p || !p.has) return;
  p.ok = placeOk(p.b, p.gx, p.gz);
  if (!p.ok) { toast('No se puede construir ahí.'); snd('err'); return; }
  var w = G.sel.map(vEnt).filter(function (e) { return e && mine(e) && U[e.k].cls === 'worker'; });
  if (!w.length) return cancelModes();
  w.sort(function (a, b) { return Math.hypot(a.rx - p.gx, a.rz - p.gz) - Math.hypot(b.rx - p.gx, b.rz - p.gz); });
  send({ c: 'build', ids: [w[0].id], b: p.b, gx: p.gx, gz: p.gz }); snd('ack'); feedback(p.gx + p.sz / 2, p.gz + p.sz / 2, 0x40ff60);
  cancelModes(); G.cardMode = ''; buildCard(true);
}

/* ====================== ENTRADA: puntero ====================== */
var ptrs = new Map(), drag = null, pinch = 0, lastTap = { t: 0, id: 0 }, boxMode = false, mouse = { x: -1, y: -1, in: false };
cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
cv.addEventListener('pointerdown', function (e) {
  if (!G) return; ac(); hideTip();
  if (e.altKey && e.pointerType === 'mouse' && e.button === 0) { var pg = R3.screenToGround(e.clientX, e.clientY, W, H); if (pg) sendPing(pg.x, pg.z); e.preventDefault(); return; }
  try { cv.setPointerCapture(e.pointerId); } catch (x) { }
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, b: e.button, type: e.pointerType });
  if (ptrs.size === 2) { var a = Array.from(ptrs.values()); pinch = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); drag = null; return; }
  drag = { x0: e.clientX, y0: e.clientY, moved: false, b: e.button, touch: e.pointerType !== 'mouse', box: false, pan: e.button === 1 };
});
cv.addEventListener('pointermove', function (e) {
  mouse.x = e.clientX; mouse.y = e.clientY; mouse.in = true;
  if (!G) return;
  if (G.place && e.pointerType === 'mouse') placeAtScreen(e.clientX, e.clientY);
  var p = ptrs.get(e.pointerId); if (!p) return;
  var dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (ptrs.size === 2) { var a = Array.from(ptrs.values()), d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); if (pinch > 0 && d > 0) R3.cam.d *= pinch / d; pinch = d; return; }
  if (!drag) return;
  if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > (drag.touch ? 12 : 6)) { drag.moved = true; drag.box = drag.touch ? boxMode : drag.b === 0 && !G.tm && !G.place; drag.pan = drag.pan || (drag.touch && !boxMode); }
  if (drag.moved && drag.pan) { var s = R3.cam.d / (H * 0.9); R3.cam.tx -= dx * s * 1.3; R3.cam.tz -= dy * s * 1.6; }
});
function endPtr(e) {
  var p = ptrs.get(e.pointerId); if (!p) return; ptrs.delete(e.pointerId);
  if (ptrs.size < 2) pinch = 0;
  if (!G || !drag || e.type === 'pointercancel') { if (ptrs.size === 0) drag = null; return; }
  var d = drag; if (ptrs.size === 0) drag = null; else return;
  if (d.box && d.moved) { boxSelect(d.x0, d.y0, e.clientX, e.clientY, e.shiftKey); return; }
  if (d.moved) return;
  if (d.touch) tap(e.clientX, e.clientY);
  else if (d.b === 0) leftClick(e.clientX, e.clientY, e.shiftKey);
  else if (d.b === 2) { if (G.tm || G.place) { cancelModes(); buildCard(true); } else smartAt(e.clientX, e.clientY); }
}
cv.addEventListener('pointerup', endPtr); cv.addEventListener('pointercancel', endPtr);
cv.addEventListener('pointerleave', function () { mouse.in = false; });
cv.addEventListener('wheel', function (e) { e.preventDefault(); if (G) R3.cam.d *= 1 + clamp(e.deltaY, -100, 100) * 0.0012; }, { passive: false });
function leftClick(x, y, shift) {
  if (G.place) { placeAtScreen(x, y); confirmPlace(); return; }
  if (G.tm) { issueAt(x, y); return; }
  var e = pickAt(x, y), now = performance.now();
  if (!e) { if (!shift) { selClear(); buildCard(true); renderInfo(true); } return; }
  if (now - lastTap.t < 350 && lastTap.id === e.id && mine(e) && !isB(e)) { selectType(e); lastTap.t = 0; return; }
  lastTap = { t: now, id: e.id };
  if (shift && mine(e) && !isB(e) && myUnitSel().length) { var s = G.sel.slice(); var i = s.indexOf(e.id); if (i >= 0) s.splice(i, 1); else s.push(e.id); setSel(s); }
  else setSel([e.id]);
  snd('sel');
}
function tap(x, y) {
  if (G.place) { var prev = G.place.has ? [G.place.gx, G.place.gz] : null; placeAtScreen(x, y); if (prev && Math.abs(prev[0] - G.place.gx) <= 1 && Math.abs(prev[1] - G.place.gz) <= 1) confirmPlace(); return; }
  if (G.tm) { issueAt(x, y); return; }
  var e = pickAt(x, y), now = performance.now();
  if (e && mine(e)) {
    if (now - lastTap.t < 380 && lastTap.id === e.id && !isB(e)) { selectType(e); lastTap.t = 0; return; }
    lastTap = { t: now, id: e.id };
    var us = myUnitSel();
    if (us.length && isB(e) && (e.cons || (U[e.k].drop))) { var hasW = us.some(function (id) { var u = vEnt(id); return u && U[u.k].cls === 'worker'; }); if (hasW && us.indexOf(e.id) < 0) { issueAt(x, y); return; } }
    setSel([e.id]); snd('sel'); return;
  }
  if (myUnitSel().length) { issueAt(x, y); return; }
  if (myBldSel() && !myBldSel().cons && U[myBldSel().k].trains) { G.tm = { k: 'rally' }; issueAt(x, y); return; }
  if (e) { setSel([e.id]); snd('sel'); } else { selClear(); buildCard(true); renderInfo(true); }
}

/* ====================== ENTRADA: teclado ====================== */
var keys = {};
window.addEventListener('keydown', function (e) {
  if (!G || $('hud').hidden || e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  keys[e.key] = 1;
  if (e.key === 'F3') { e.preventDefault(); toggleFps(); return; }
  if (e.key === 'Escape') { if (G.tm || G.place || G.cardMode) { cancelModes(); G.cardMode = ''; buildCard(true); } return; }
  if (/^[1-9]$/.test(e.key)) {
    if (e.ctrlKey || e.metaKey) { e.preventDefault(); G.groups[e.key] = G.sel.slice(); groupsSig = ''; renderGroupsBar(); toast('Grupo ' + e.key + ' guardado.'); return; }
    var g = (G.groups[e.key] || []).filter(function (id) { return vEnt(id); }); if (!g.length) return;
    var now = performance.now(); if (G.lastGroup === e.key && now - G.lastGroupT < 400) centerOn(g); G.lastGroup = e.key; G.lastGroupT = now;
    setSel(g); return;
  }
  if (e.key === ' ') { e.preventDefault(); if (G.sel.length) centerOn(G.sel); else goAlert(); return; }
  if (e.key === 'Backspace') { e.preventDefault(); goAlert(); return; }
  if (e.key.length === 1) { var k = e.key.toUpperCase(), btn = cardBtns.filter(function (b) { return b && b.hk === k && !b.dis; })[0]; if (btn) { e.preventDefault(); btn.act(); } }
});
window.addEventListener('keyup', function (e) { delete keys[e.key]; });
window.addEventListener('blur', function () { keys = {}; });
function centerOn(ids) { var es = ids.map(vEnt).filter(Boolean); if (!es.length) return; var x = 0, z = 0; es.forEach(function (e) { x += e.rx; z += e.rz; }); R3.cam.tx = x / es.length; R3.cam.tz = z / es.length + 2; }

/* ====================== ICONOS SVG PROCEDURALES ====================== */
var SVG_PATHS = {
  move: '<path d="M12 3l3 4h-2v4h4V9l4 3-4 3v-2h-4v4h2l-3 4-3-4h2v-4H7v2l-4-3 4-3v2h4V7H9l3-4z" fill="currentColor"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>',
  hold: '<path d="M12 2l7 3v6c0 5-3.5 9-7 11-3.5-2-7-6-7-11V5l7-3zm-1 6v5h2V8h-2zm0 6v2h2v-2h-2z" fill="currentColor"/>',
  amove: '<path d="M19.5 4.5l-9.2 9.2-2.8-2.8 1.4-1.4 1.4 1.4 7.8-7.8 1.4 1.4zM6 14l4 4-3.5 3.5-2-2L3 18l3-4zm12-9l2 2-1.5 1.5-2-2L18 5z" fill="currentColor"/><path d="M4.5 4.5L13 13l-1.5 1.5L3 6l1.5-1.5z" fill="currentColor"/>',
  patrol: '<path d="M4 9l4-4v3h9v2H8v3L4 9zm16 6l-4 4v-3H7v-2h9v-3l4 4z" fill="currentColor"/>',
  stance: '<path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3zm0 3.2L8 7.9V11c0 2.9 1.7 5.5 4 6.9 2.3-1.4 4-4 4-6.9V7.9l-4-1.7z" fill="currentColor"/>',
  build: '<path d="M13 6l5 5-2 2-1.5-1.5L7 19l-2-2 7.5-7.5L11 8l2-2zm4.5-3l3.5 3.5-2 2L15.5 5l2-2z" fill="currentColor"/>',
  repair: '<path d="M19.5 6.5a4.5 4.5 0 01-6.2 4.2l-6.6 6.6a2 2 0 01-2.8-2.8l6.6-6.6a4.5 4.5 0 015.9-5.9l-2.6 2.6 2.1 2.1 2.6-2.6c.6.8 1 1.7 1 2.4z" fill="currentColor"/>',
  rally: '<path d="M6 3h2v18H6V3zm3 1l10 4-10 4V4z" fill="currentColor"/>',
  tier: '<path d="M12 2l5 6h-3v5h-4V8H7l5-6zm-6 13h12v2H6v-2zm2 4h8v2H8v-2z" fill="currentColor"/>',
  back: '<path d="M11 6l-6 6 6 6v-4h8v-4h-8V6z" fill="currentColor"/>',
  cancel: '<path d="M6.4 5L12 10.6 17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4L12 13.4 6.4 19 5 17.6 10.6 12 5 6.4 6.4 5z" fill="currentColor"/>',
  worker: '<path d="M12 4a3 3 0 110 6 3 3 0 010-6zm-5 15c0-3.2 2.2-5.5 5-5.5s5 2.3 5 5.5v1H7v-1zm9-14l4 4-1.5 1.5-4-4L16 5z" fill="currentColor"/>',
  melee: '<path d="M18.5 3.5l2 2-9 9-2-2 9-9zM7 13l4 4-2.5 2.5-1.5-1.5-2 2L3.5 18.5l2-2L4 15l3-2z" fill="currentColor"/>',
  ranged: '<path d="M16 3l5 1-1 5-1.8-1.8-6.4 6.4c.5 1.4.4 3.2-.6 4.7l-1.5-1.5c.8-1 .9-2.2.4-3.2l-3.4-3.4c-1-.5-2.2-.4-3.2.4L2 9.1c1.5-1 3.3-1.1 4.7-.6l6.4-6.4L16 3zm-9 8l6 6c-1.5 1-3.3 1.4-5 1.4-.6 0-1.2-.1-1.8-.2L4.8 19.6 3.4 18.2l1.4-1.4C4.6 15.6 5.2 13 7 11z" fill="currentColor"/>',
  cav: '<path d="M17 5l2 2-1.5 2.5 1.5 3.5-2 2v5h-2.5v-4h-5v4H7v-5.5L5 12l2.5-4L12 7l2-3 3 1z" fill="currentColor"/>',
  air: '<path d="M12 10l3-4 6 1-5 5 2 7-6-3-6 3 2-7-5-5 6-1 3 4z" fill="currentColor"/>',
  siege: '<path d="M4 15h14v2H4v-2zm2-7l9 6-1.5 2-9-6L6 8zm10-3a2.5 2.5 0 110 5 2.5 2.5 0 010-5zM7 18a2 2 0 110 4 2 2 0 010-4zm10 0a2 2 0 110 4 2 2 0 010-4z" fill="currentColor"/>',
  hero: '<path d="M12 2l2.4 5.2L20 8l-4 3.8 1 5.7-5-2.8-5 2.8 1-5.7L4 8l5.6-.8L12 2z" fill="currentColor"/>',
  support: '<path d="M12 3c2.5 3.5 5 6.3 5 9a5 5 0 01-10 0c0-2.7 2.5-5.5 5-9zm-1 6v2H9v2h2v2h2v-2h2v-2h-2V9h-2z" fill="currentColor"/>',
  bld: '<path d="M4 20V8l4-3 4 3 4-3 4 3v12h-5v-5h-6v5H4zm2-9v2h2v-2H6zm10 0v2h2v-2h-2z" fill="currentColor"/>',
  tower: '<path d="M7 21l1.5-11H7V6h2V4h2v2h2V4h2v2h2v4h-1.5L17 21H7zm4-9v3h2v-3h-2z" fill="currentColor"/>',
  mine: '<path d="M12 3l8 12-3 5H7l-3-5 8-12zm0 4.5L7.8 14l1.5 2.5h5.4L16.2 14 12 7.5z" fill="currentColor"/>',
  up: '<path d="M12 3l6 6h-4v7h-4V9H6l6-6zm-7 15h14v2H5v-2z" fill="currentColor"/>',
  item: '<path d="M9 3h6v2h-1v3.2l4.4 7.3A3 3 0 0115.8 20H8.2a3 3 0 01-2.6-4.5L10 8.2V5H9V3z" fill="currentColor"/>',
  spell: '<path d="M12 2l2.1 6.2L20 10l-5.9 2.2L12 19l-2.1-6.8L4 10l5.9-1.8L12 2z" fill="currentColor"/>',
  fire: '<path d="M12 2c2.8 3.2 6 6.2 6 10a6 6 0 11-12 0c0-2.8 1.5-5 3-6.6 0 2 1 3.2 2 3.2-.2-2.6.2-4.8 1-6.6z" fill="currentColor"/>',
  ice: '<path d="M11 2h2v4.6l3.2-1.9 1 1.7-3.2 1.9L17.2 10l-1 1.7-3.2-1.9V14h-2V9.8L7.8 11.7l-1-1.7L10 8.1 6.8 6.4l1-1.7L11 6.6V2zm0 14h2v6h-2v-6z" fill="currentColor"/>',
  zap: '<path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z" fill="currentColor"/>',
  revive: '<path d="M12 4a8 8 0 107.4 11h-2.2A6 6 0 1112 6c1.9 0 3.6.9 4.7 2.3L14 11h7V4l-2.8 2.8A7.9 7.9 0 0012 4z" fill="currentColor"/>'
};
var ICON_COL = {
  move: '#8cd4ff', stop: '#e08070', hold: '#ffd068', amove: '#ff7060', patrol: '#a8e070',
  stance: '#e8c470', build: '#e6b86a', repair: '#f0cc78', rally: '#78d8ff', tier: '#ffe066',
  back: '#c8b896', cancel: '#ff7a6a', worker: '#e6c88a', melee: '#e8d0b0', ranged: '#b0e088',
  cav: '#f0c068', air: '#88d8ff', siege: '#d8a878', hero: '#ffe066', support: '#68ff98',
  bld: '#d8b47c', tower: '#c8b89e', mine: '#f2c858', up: '#78d8ff', item: '#d898ff',
  spell: '#a8d0ff', fire: '#ff8838', ice: '#80e8ff', zap: '#90d8ff', revive: '#70ff98'
};
function iconKeyFor(k) {
  if (!k) return 'item';
  if (SVG_PATHS[k]) return k;
  var d = U[k];
  if (d) {
    if (d.k === 'mine') return 'mine';
    if (d.k === 'hero') return 'hero';
    if (d.k === 'bld') return d.atk ? 'tower' : 'bld';
    if (d.cls === 'worker') return 'worker';
    if (d.siege) return 'siege';
    if (d.air) return 'air';
    if (d.support) return 'support';
    if (k === 'hkn' || k === 'owr') return 'cav';
    if (d.cls === 'ranged') return 'ranged';
    return 'melee';
  }
  if (k === 'fire' || k === 'quake') return 'fire';
  if (k === 'frost') return 'ice';
  if (k === 'chain' || k === 'whirl' || k === 'volley') return 'zap';
  if (k === 'holy' || k === 'aheal' || k === 'drain') return 'support';
  if (D.AB && D.AB[k]) return 'spell';
  if (D.IT && D.IT[k]) return 'item';
  if (D.UP && D.UP[k]) return 'up';
  return 'spell';
}
function iconSvg(k, col) {
  var ik = iconKeyFor(k), p = SVG_PATHS[ik] || SVG_PATHS.spell, c = col || ICON_COL[ik] || '#e6ba5c';
  return '<svg viewBox="0 0 24 24" aria-hidden="true" style="color:' + c + '">' + p + '</svg>';
}

/* ====================== HUD ====================== */
var cardBtns = [], cardSig = '', groupsSig = '';
function renderGroupsBar() {
  var bar = $('groupsBar'); if (!bar || !G) { if (bar) bar.hidden = true; return; }
  var items = [];
  for (var n = 1; n <= 9; n++) {
    var ids = (G.groups[n] || []).filter(function (id) { return vEnt(id); });
    if (ids.length) items.push([n, ids.length]);
  }
  var sig = JSON.stringify(items);
  if (sig === groupsSig) return; groupsSig = sig;
  if (!items.length) { bar.hidden = true; bar.innerHTML = ''; return; }
  bar.hidden = false; bar.innerHTML = '';
  items.forEach(function (it) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'grpBtn';
    b.title = 'Grupo ' + it[0] + ' (' + it[1] + ' unidades)';
    b.innerHTML = it[0] + '<span>×' + it[1] + '</span>';
    b.onclick = function () {
      ac();
      var g = (G.groups[it[0]] || []).filter(function (id) { return vEnt(id); });
      if (!g.length) return;
      var now = performance.now();
      if (G.lastGroup === String(it[0]) && now - G.lastGroupT < 400) centerOn(g);
      G.lastGroup = String(it[0]); G.lastGroupT = now;
      setSel(g);
    };
    bar.appendChild(b);
  });
}
function pst() { return G && G.V.pst; }
function hasDoneB(k) { return G.V.list.some(function (e) { return e.k === k && mine(e) && !e.cons; }); }
function reqTxt(d) { var a = (d.req || []).map(function (r) { return U[r].name; }); if (d.tier) a.push(D.TIERN[pst().race][d.tier - 1]); return a.join(', '); }
function reqOk(k) { var d = U[k], p = pst(); return (!d.req || d.req.every(hasDoneB)) && (!d.tier || !p || p.tr >= d.tier); }
function canPay(g, w) { var p = pst(); return p && p.g >= (g || 0) && p.w >= (w || 0); }
function heroInfo(id) { var p = pst(); return p && p.h.filter(function (h) { return h.id === id; })[0]; }
function cardSpec() {
  var spec = new Array(12).fill(null), p = pst(); if (!p || !G.sel.length) return spec;
  var ne = G.sel.length === 1 ? vEnt(G.sel[0]) : null;
  if (ne && ne.k === 'nsh') {
    var stk = (p.sh && p.sh[ne.id]) || {};
    D.ITKEYS.forEach(function (k, j) { var it = D.IT[k], n = stk[k] || 0; spec[j] = { ic: k, lbl: SHORT[k] + ' ×' + n, hk: it.hk, g: it.g, dis: n <= 0, tip: [it.name, it.desc + ' Quedan ' + n + '. Se entrega al héroe tuyo más cercano (máx. ' + D.SHOPRANGE + ' casillas).'], act: function () { if (!canPay(it.g)) { toast('No hay suficiente oro.'); snd('err'); return; } send({ c: 'buy', id: ne.id, it: k }); snd('ack'); } }; });
    return spec;
  }
  var bs = myBldSel();
  if (bs) {
    var d = U[bs.k], bq = p.b[bs.id] || { q: [] };
    if (bs.cons) { spec[11] = { ic: 'cancel', lbl: 'Cancelar', hk: 'X', tip: ['Cancelar construcción', 'Recuperas el 75% del costo.'], act: function () { send({ c: 'cancelbuild', id: bs.id }); snd('ack'); } }; return spec; }
    var i = 0;
    (d.trains || []).forEach(function (k) {
      var u = U[k], isHero = u.k === 'hero', have = isHero && (p.h.some(function (h) { return h.k === k; }) || Object.keys(p.b).some(function (bid) { return p.b[bid].q.some(function (q) { return q[0] === 'u' && q[1] === k; }); }));
      var ok = reqOk(k);
      spec[i++] = { ic: k, lbl: SHORT[k] || u.name, hk: u.hk, g: u.g, w: u.w, food: u.food, dis: !ok || have, tip: [u.name, (u.desc || '') + (!ok ? ' Requiere: ' + reqTxt(u) + '.' : '') + (have ? ' Ya tienes este héroe.' : '') + ' Comida: ' + u.food + '.'],
        act: function () { if (!canPay(u.g, u.w)) { toast(p.g < u.g ? 'No hay suficiente oro.' : 'No hay suficiente madera.'); snd('err'); return; } send({ c: 'train', id: bs.id, u: k }); snd('ack'); } };
    });
    if (d.altar) p.h.filter(function (h) { return !h.al; }).forEach(function (h) {
      var cost = 100 + 40 * h.lv, queued = Object.keys(p.b).some(function (bid) { return p.b[bid].q.some(function (q) { return q[0] === 'v' && q[1] === h.id; }); });
      if (i < 8) spec[i++] = { ic: 'revive', lbl: 'Revivir ' + (SHORT[h.k] || ''), hk: i === 3 ? 'V' : 'B', g: cost, dis: queued, tip: ['Revivir a ' + U[h.k].name, 'Nivel ' + h.lv + '. Vuelve con toda su vida y objetos.'], act: function () { if (!canPay(cost)) { toast('No hay suficiente oro.'); snd('err'); return; } send({ c: 'revive', id: bs.id, h: h.id }); snd('ack'); } };
    });
    (d.res || []).forEach(function (r, j) {
      var lv = p.up[j], busy = p.rq.indexOf(r) >= 0, c = D.UPCOST[Math.min(2, lv)];
      spec[4 + j] = { ic: r, lbl: SHORT[r] + ' ' + Math.min(3, lv + 1), hk: D.UP[r].hk, g: lv < 3 ? c[0] : 0, w: lv < 3 ? c[1] : 0, dis: lv >= 3 || busy, tip: [D.UP[r].name + (lv >= 3 ? ' (máximo)' : ' nivel ' + (lv + 1)), D.UP[r].desc + (busy ? ' Investigando…' : '')],
        act: function () { if (!canPay(c[0], c[1])) { toast('No hay suficientes recursos.'); snd('err'); return; } send({ c: 'research', id: bs.id, r: r }); snd('ack'); } };
    });
    if (d.shop) D.ITKEYS.forEach(function (k, j) { var it = D.IT[k]; spec[j] = { ic: k, lbl: SHORT[k], hk: it.hk, g: it.g, tip: [it.name, it.desc + ' Se entrega al héroe más cercano (máx. ' + D.SHOPRANGE + ' casillas).'], act: function () { if (!canPay(it.g)) { toast('No hay suficiente oro.'); snd('err'); return; } send({ c: 'buy', id: bs.id, it: k }); snd('ack'); } }; });
    if (d.main && bs.lv < 3) { var tc = D.TIERUP[bs.lv - 1], tnm = D.TIERN[d.race][bs.lv]; spec[4] = { ic: 'tier', lbl: 'Mejorar', hk: 'U', g: tc[0], w: tc[1], dis: bq.q.length > 0, tip: ['Mejorar a ' + tnm, D.TIERDESC[bs.lv] + ' Tarda ' + tc[2] + ' s y no puede entrenar mientras tanto. Debe estar libre la cola.'], act: function () { if (!canPay(tc[0], tc[1])) { toast('No hay suficientes recursos.'); snd('err'); return; } send({ c: 'tier', id: bs.id }); snd('ack'); } }; }
    if (d.trains) spec[11] = { ic: 'rally', lbl: 'Reunión', hk: hkOf('rally'), on: G.tm && G.tm.k === 'rally', tip: ['Punto de reunión', 'Las unidades nuevas irán a ese lugar. En una mina o un árbol, los obreros empiezan a recolectar.'], act: function () { startTarget({ k: 'rally', label: 'Elige el punto de reunión.' }); buildCard(true); } };
    return spec;
  }
  var us = myUnitSel().map(vEnt).filter(Boolean); if (!us.length) return spec;
  var lead = us.filter(function (e) { return e.hero; })[0] || us[0], ld = U[lead.k], worker = ld.cls === 'worker';
  if (G.cardMode === 'build' && worker) {
    D.RACES[p.race].builds.forEach(function (k, j) {
      var b = U[k], ok = reqOk(k);
      spec[j] = { ic: k, lbl: SHORT[k], hk: b.hk, g: b.g, w: b.w, dis: !ok, tip: [b.name, b.desc + (b.food ? ' +' + b.food + ' comida.' : '') + (!ok ? ' Requiere: ' + reqTxt(b) + '.' : '')], act: function () { if (!canPay(b.g, b.w)) { toast(p.g < b.g ? 'No hay suficiente oro.' : 'No hay suficiente madera.'); snd('err'); return; } startPlace(k); } };
    });
    spec[11] = { ic: 'back', lbl: 'Atrás', hk: 'Z', tip: ['Atrás', 'Volver a las órdenes.'], act: function () { G.cardMode = ''; cancelModes(); buildCard(true); } };
    return spec;
  }
  spec[0] = { ic: 'move', lbl: 'Mover', hk: hkOf('move'), on: G.tm && G.tm.k === 'move', tip: ['Mover', 'Mueve las unidades sin detenerse a pelear.'], act: function () { startTarget({ k: 'move', label: 'Elige el destino.' }); buildCard(true); } };
  spec[1] = { ic: 'stop', lbl: 'Detener', hk: hkOf('stop'), tip: ['Detener', 'Cancela la orden actual.'], act: function () { send({ c: 'stop', ids: myUnitSel() }); snd('ack'); } };
  spec[2] = { ic: 'hold', lbl: 'Mantener', hk: hkOf('hold'), tip: ['Mantener posición', 'Las unidades no se mueven, pero atacan lo que esté a su alcance.'], act: function () { send({ c: 'hold', ids: myUnitSel() }); snd('ack'); } };
  spec[3] = { ic: 'amove', lbl: 'Atacar', hk: hkOf('amove'), on: G.tm && G.tm.k === 'amove', tip: ['Atacar', 'Elige un enemigo, o un lugar para avanzar atacando todo lo que encuentren.'], act: function () { startTarget({ k: 'amove', label: 'Elige un enemigo o un lugar para atacar.' }); buildCard(true); } };
  if (worker) spec[5] = { ic: 'repair', lbl: 'Reparar', hk: hkOf('repair'), on: G.tm && G.tm.k === 'repair', tip: ['Reparar', 'Elige un edificio aliado dañado. Cuesta un 35% de su precio si lo reparas completo.'], act: function () { startTarget({ k: 'repair', label: 'Elige un edificio dañado para repararlo.' }); buildCard(true); } };
  else {
    spec[4] = { ic: 'patrol', lbl: 'Patrullar', hk: hkOf('patrol'), on: G.tm && G.tm.k === 'patrol', tip: ['Patrullar', 'Va y vuelve entre su posición y el punto elegido, atacando lo que encuentre. Mantén Mayús para encadenar órdenes.'], act: function () { startTarget({ k: 'patrol', label: 'Elige hasta dónde patrullar.' }); buildCard(true); } };
    var stn = (p.sn && p.sn[lead.id]) || 0, SN = ['Agresivo', 'Defensivo', 'Pasivo'];
    spec[5] = { ic: 'stance', lbl: SN[stn], hk: hkOf('stance'), tip: ['Postura: ' + SN[stn], 'Agresivo: persigue enemigos que vea. Defensivo: ataca lo cercano y vuelve a su sitio. Pasivo: no ataca por su cuenta. Pulsa para cambiar.'], act: function () { var n = (stn + 1) % 3; send({ c: 'stance', ids: myUnitSel(), s: n }); toast('Postura: ' + SN[n] + '.'); snd('ack'); } };
  }
  if (worker) spec[4] = { ic: 'build', lbl: 'Construir', hk: hkOf('build'), tip: ['Construir', 'Elige un edificio para construir.'], act: function () { G.cardMode = 'build'; buildCard(true); } };
  if (us.some(function (e) { return U[e.k].support; })) {
    var sup = us.filter(function (e) { return U[e.k].support; });
    var ahOn = !(p.nh && sup.every(function (e) { return p.nh[e.id]; }));
    spec[6] = { ic: 'support', lbl: ahOn ? 'Auto-cura: Sí' : 'Auto-cura: No', hk: hkOf('autoheal'), on: ahOn, tip: ['Auto-curación', 'Cuando está activa, sacerdotes y curanderos sanan automáticamente a los aliados heridos cercanos.'], act: function () { send({ c: 'autoheal', ids: sup.map(function (e) { return e.id; }), v: ahOn ? 0 : 1 }); toast(ahOn ? 'Auto-curación desactivada.' : 'Auto-curación activada.'); snd('ack'); } };
  }
  if (lead.hero) {
    var hi = heroInfo(lead.id);
    ld.ab.forEach(function (a, j) {
      var ab = D.AB[a], lvl = hi ? hi.lv : lead.lv, locked = lvl < ab.lv, cd = hi && hi.cd[a] ? hi.cd[a] : 0, noMp = hi && !ab.passive && hi.mp < ab.mana;
      spec[8 + j] = { ic: a, lbl: SHORT[a], hk: hkOf('ab' + (j + 1)) || ab.hk, mana: ab.passive ? 0 : ab.mana, dis: locked || ab.passive, cd: cd, dim: noMp, passive: ab.passive && !locked,
        tip: [ab.name + (ab.passive ? ' (pasiva)' : ''), ab.desc + (locked ? ' Se aprende en el nivel ' + ab.lv + '.' : ab.passive ? '' : ' Maná: ' + ab.mana + '. Recarga: ' + ab.cd + ' s.')],
        act: function () {
          if (cd > 0) { toast('La habilidad aún no está lista.'); snd('err'); return; } if (noMp) { toast('No hay suficiente maná.'); snd('err'); return; }
          if (ab.tgt === 'none') { send({ c: 'cast', ids: [lead.id], a: a }); snd('ack'); return; }
          startTarget({ k: 'cast', a: a, h: lead.id, label: ab.tgt === 'point' ? 'Elige dónde lanzar ' + ab.name + '.' : ab.tgt === 'ally' ? 'Elige una unidad aliada.' : 'Elige un enemigo.' }); buildCard(true);
        } };
    });
  }
  return spec;
}
function buildCard(force) {
  var card = $('card'); if (!G) { card.innerHTML = ''; return; }
  var spec = cardSpec(), p = pst();
  var sig = JSON.stringify(spec.map(function (s) { return s ? [s.ic, s.lbl, s.dis, s.cd, s.dim, s.on, s.g && p ? p.g >= s.g : 1, s.w && p ? p.w >= s.w : 1] : 0; }));
  if (!force && sig === cardSig) return; cardSig = sig; cardBtns = spec;
  card.innerHTML = '';
  spec.forEach(function (s, i) {
    if (!s) { var sp = document.createElement('div'); card.appendChild(sp); return; }
    var b = document.createElement('button'); b.className = 'cmd' + (s.on ? ' on' : ''); b.disabled = !!s.dis; if (s.dim) b.style.opacity = '.6';
    if (s.ic) b.insertAdjacentHTML('beforeend', iconSvg(s.ic));
    var lab = document.createElement('span'); lab.textContent = s.lbl; b.appendChild(lab);
    if (s.hk && !isTouch) { var kb = document.createElement('kbd'); kb.textContent = s.hk; b.appendChild(kb); }
    if (s.g || s.w || s.mana) { var sm = document.createElement('small'); sm.innerHTML = (s.g ? '<span style="color:' + (p && p.g < s.g ? '#ff7060' : '#e2b24a') + '">' + s.g + '</span>' : '') + (s.w ? ' <em style="color:' + (p && p.w < s.w ? '#ff7060' : '#7fc26a') + '">' + s.w + '</em>' : '') + (s.mana ? '<span style="color:#7fb0ff">' + s.mana + '</span>' : ''); b.appendChild(sm); }
    if (s.passive) { var ps = document.createElement('small'); ps.textContent = 'Pasiva'; b.appendChild(ps); }
    if (s.cd) { var c = document.createElement('div'); c.className = 'cdv'; c.textContent = s.cd; b.appendChild(c); }
    b.setAttribute('aria-label', s.tip ? s.tip[0] : s.lbl);
    b.onclick = function () { ac(); s.act(); };
    b.onpointerenter = function (e) { if (e.pointerType === 'mouse') showTip(s.tip); };
    b.onpointerleave = hideTip;
    b.onpointerdown = function (e) { if (e.pointerType !== 'mouse') { clearTimeout(tipT); tipT = setTimeout(function () { showTip(s.tip); }, 350); } };
    card.appendChild(b);
  });
}
var tipT = 0;
function showTip(t) { if (!t) return; var el = $('tip'); el.innerHTML = '<b>' + esc(t[0]) + '</b>' + esc(t[1] || ''); el.hidden = false; clearTimeout(tipT); if (isTouch) tipT = setTimeout(hideTip, 2600); }
function hideTip() { $('tip').hidden = true; }

var infoSig = '';
function renderInfo(force) {
  var box = $('info'); if (!G) return;
  var es = selEnts(), p = pst();
  var stnId = (es.length === 1 && p && p.sn) ? (p.sn[es[0].id] || 0) : -1;
  var sig = force ? Math.random() : JSON.stringify(es.map(function (e) { return [e.id, e.hp, e.mhp, e.prog, e.ex, e.lv, e.o, e.cg, e.cw]; })) + stnId + JSON.stringify(p && es.length === 1 ? [p.b[es[0].id], heroInfo(es[0].id)] : 0);
  if (!force && sig === infoSig) return; infoSig = sig;
  if (!es.length) { box.innerHTML = '<div class="stat">' + (isTouch ? 'Toca una unidad o edificio para seleccionarlo.' : 'Selecciona unidades con clic o arrastrando. Usa Ctrl+1–9 para guardar grupos.') + '</div>'; return; }
  if (es.length > 1) {
    box.innerHTML = '<div class="nm">' + es.length + ' unidades seleccionadas</div>'; var ch = document.createElement('div'); ch.className = 'chips';
    es.forEach(function (e) {
      var b = document.createElement('button'); b.className = 'chip';
      b.innerHTML = iconSvg(e.k, e.o < 8 ? D.CSS[e.o] : '#e6ba5c') + '<span>' + esc(SHORT[e.k] || U[e.k].name) + '</span>';
      var u = document.createElement('u'); u.style.width = Math.round(100 * e.hp / Math.max(1, e.mhp)) + '%'; u.style.background = e.hp / e.mhp < 0.35 ? '#e04030' : '#3fbf4a';
      b.appendChild(u);
      b.onclick = function (ev) { if (ev.shiftKey) { setSel(G.sel.filter(function (i) { return i !== e.id; })); } else setSel([e.id]); };
      ch.appendChild(b);
    });
    box.appendChild(ch); return;
  }
  var e = es[0], d = U[e.k], owner = e.o < 8 ? (p && p.pl && p.pl[e.o] ? p.pl[e.o][0] : D.COLNAMES[e.o]) : e.o === 9 ? 'Monstruo neutral' : 'Neutral';
  var dname = d.main ? D.TIERN[d.race][(e.lv || 1) - 1] + ' (nivel ' + (e.lv || 1) + ')' : d.name;
  var pCol = e.o < 8 ? D.CSS[e.o] : e.o === 9 ? '#c88040' : '#e6ba5c';
  var h = '<div class="infoHead"><div class="portrait">' + iconSvg(e.k, pCol) + '</div><div class="infoMeta"><div class="nm"><i style="background:' + pCol + '"></i>' + esc(dname) + (e.hero ? ' · Nv ' + e.lv : '') + '</div><div class="stat">' + esc(owner) + '</div>';
  if (mine(e) && d.k === 'unit' && d.cls !== 'worker') {
    var sn = (p && p.sn && p.sn[e.id]) || 0, SNL = ['Agresivo', 'Defensivo', 'Pasivo'];
    h += '<span class="stanceTag s' + sn + '">' + SNL[sn] + '</span>';
  }
  if (d.cls === 'worker' && (e.cg || e.cw)) {
    h += '<span class="stanceTag ' + (e.cg ? 'carry' : 'wood') + '">' + (e.cg ? 'Lleva oro' : 'Lleva madera') + '</span>';
  }
  h += '</div></div>';
  if (d.k === 'mine') h += '<div class="stat">Oro restante: <b>' + e.hp + '</b></div>';
  else h += '<div class="bar"><b style="width:' + Math.round(100 * e.hp / Math.max(1, e.mhp)) + '%"></b><span>' + e.hp + ' / ' + e.mhp + '</span></div>';
  var hi = e.hero && mine(e) ? heroInfo(e.id) : null;
  if (e.hero) h += '<div class="bar mp"><b style="width:' + Math.round(e.ex / 2.55) + '%"></b><span>' + (hi ? hi.mp + ' / ' + hi.mmp : 'Maná') + '</span></div>';
  if (hi && hi.nx) h += '<div class="bar xp"><b style="width:' + Math.round(100 * hi.xp / hi.nx) + '%"></b><span>Experiencia ' + hi.xp + ' / ' + hi.nx + '</span></div>';
  if (e.cons) h += '<div class="bar pr"><b style="width:' + Math.round(e.prog * 100) + '%"></b><span>Construyendo ' + Math.round(e.prog * 100) + '%</span></div>';
  if (d.dmg && d.k !== 'mine') {
    var dmin = d.dmg[0], dmax = d.dmg[1], arm = d.arm || 0;
    if (hi) { dmin = hi.st.dmin; dmax = hi.st.dmax; arm = hi.st.arm; }
    else if (mine(e) && p && (d.k === 'unit')) { var b = d.cls === 'melee' ? p.up[0] * 2 : d.cls === 'ranged' ? p.up[1] * 2 : 0; dmin += b; dmax += b; arm += p.up[2] * 2; }
    h += '<div class="stat">Ataque ' + dmin + '–' + dmax + (d.rng > 1 ? ' · alcance ' + d.rng : '') + ' · Armadura ' + arm + (d.air ? ' · Voladora' : '') + (d.atk ? ' · ' + D.ATKN[d.atk] + ' vs ' + D.ARMN[d.at].toLowerCase() : '') + (d.hitAir ? ' · Ataca a voladores' : d.k !== 'bld' && d.cls !== 'worker' ? ' · Solo tierra' : '') + '</div>';
  } else if (d.k === 'bld') h += '<div class="stat">Armadura ' + d.arm + ' · ' + D.ARMN[d.at] + (d.food ? ' · +' + d.food + ' comida' : '') + '</div>';
  if (d.k === 'bld' && d.neutral && p && p.sh && p.sh[e.id]) h += '<div class="stat">Elige un héroe tuyo cerca (hasta ' + D.SHOPRANGE + ' casillas) y compra con los botones.</div>';
  if (d.main && mine(e) && e.lv < 3) h += '<div class="stat">Siguiente nivel: ' + D.TIERN[d.race][e.lv] + '</div>';
  box.innerHTML = h;
  if (mine(e) && p && p.b[e.id] && p.b[e.id].q.length) {
    var ch = document.createElement('div'); ch.className = 'chips';
    p.b[e.id].q.forEach(function (q, i) {
      var b = document.createElement('button'); b.className = 'chip'; b.title = 'Cancelar';
      var qIcon = q[0] === 'u' ? q[1] : q[0] === 'r' ? q[1] : q[0] === 't' ? 'tier' : 'revive';
      var qTxt = q[0] === 'u' ? SHORT[q[1]] || U[q[1]].name : q[0] === 'r' ? SHORT[q[1]] : q[0] === 't' ? 'Mejora' : 'Revivir';
      b.innerHTML = iconSvg(qIcon) + '<span>' + esc(qTxt) + '</span>';
      var s = document.createElement('small'); s.textContent = i === 0 ? (q[3] ? 'Falta comida' : q[2] + '%') : 'en cola'; b.appendChild(s);
      var u = document.createElement('u'); u.style.width = (i === 0 ? q[2] : 0) + '%'; u.style.background = '#d8a040'; b.appendChild(u);
      b.onclick = function () { send({ c: 'cancel', id: e.id, i: i }); snd('ack'); };
      ch.appendChild(b);
    });
    box.appendChild(ch);
  }
  if (hi) {
    var inv = document.createElement('div'); inv.className = 'chips';
    hi.it.forEach(function (k, i) {
      var b = document.createElement('button'); b.className = 'chip'; b.disabled = !k;
      b.innerHTML = k ? (iconSvg(k) + '<span>' + esc(SHORT[k]) + '</span>') : '<span>—</span>';
      if (k) { var it = D.IT[k]; b.title = it.name + ': ' + it.desc + (it.use ? ' Toca para usar.' : ' Clic derecho o mantén pulsado para vender.'); b.onclick = function () { if (it.use) { send({ c: 'use', ids: [e.id], i: i }); snd('ack'); } else showTip([it.name, it.desc + (isTouch ? ' Mantén pulsado para vender por la mitad.' : ' Clic derecho para vender por la mitad.')]); };
        var sell = function (ev) { ev.preventDefault(); send({ c: 'use', ids: [e.id], i: i, drop: 1 }); snd('ack'); };
        b.oncontextmenu = sell; var lt = 0; b.onpointerdown = function (ev) { if (ev.pointerType !== 'mouse') lt = setTimeout(function () { sell(ev); }, 700); }; b.onpointerup = b.onpointerleave = function () { clearTimeout(lt); }; }
      inv.appendChild(b);
    });
    box.appendChild(inv);
  }
}
/* chat de la partida online: Enter abre la caja, Enter envía, Esc cierra */
function cleanTxt(s) { return String(s || '').replace(/[\u0000-\u001f\u007f-\u009f]/g, '').trim().slice(0, 120); }
function chatLine(nick, slot, txt) {
  var m = $('chatLog'), d = document.createElement('div'), b = document.createElement('b');
  b.textContent = nick + ': '; b.style.color = D.CSS[slot] || '#fff'; d.appendChild(b); d.appendChild(document.createTextNode(txt)); m.appendChild(d);
  while (m.children.length > 6) m.removeChild(m.firstChild);
  setTimeout(function () { if (d.parentNode) d.style.opacity = '0'; setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 700); }, 12000);
}
function onChat(msg) { var d = msg.data; if (G && d && d.p === 1) { onPing(d); return; } if (!G || !d || typeof d.t !== 'string') return; chatLine(clean(d.n) || 'Jugador', d.s | 0, cleanTxt(d.t)); snd('sel'); }
function openChat() { if (!G || G.mode === 'local') return; $('chatIn').hidden = false; $('chatIn').value = ''; $('chatIn').focus(); }
$('chatIn').addEventListener('keydown', function (e) {
  e.stopPropagation();
  if (e.key === 'Escape') { $('chatIn').hidden = true; $('chatIn').blur(); }
  else if (e.key === 'Enter') {
    var t = cleanTxt($('chatIn').value); $('chatIn').hidden = true; $('chatIn').blur();
    if (t && NET.groom) { NET.groom.emit('chat', { n: myNick(), s: G.slot, t: t }).catch(function () { }); chatLine(myNick(), G.slot, t); }
  }
});
window.addEventListener('keydown', function (e) { if (e.key === 'Enter' && G && !$('hud').hidden && e.target.tagName !== 'INPUT') { e.preventDefault(); openChat(); } });
function toast(t) {
  var m = $('msgs'), d = document.createElement('div'); d.textContent = t; m.appendChild(d);
  while (m.children.length > 4) m.removeChild(m.firstChild);
  setTimeout(function () { d.style.opacity = '0'; setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 600); }, 3800);
}
var pings = [];
function addAlert(x, z, c) { pings.push({ x: x, z: z, t: performance.now(), c: c }); G.lastAlert = { x: x, z: z, t: performance.now() }; }
function goAlert() { if (!G) return; if (!G.lastAlert) { toast('No hay alertas recientes.'); return; } R3.cam.tx = G.lastAlert.x; R3.cam.tz = G.lastAlert.z + 2; }
/* señales para el equipo: Alt+clic en el mapa o el minimapa, o mantener pulsado el minimapa en el celular */
function pingName(s) { var p = pst(); return (p && p.pl && p.pl[s] && p.pl[s][0]) || (G.names && G.names[s]) || 'Aliado'; }
function showPing(s, x, z) {
  G.pingT = G.pingT || {}; var now = performance.now(); if (now - (G.pingT[s] || 0) < 1200) return false; G.pingT[s] = now;
  pings.push({ x: x, z: z, t: now, c: D.CSS[s] }); R3.ring(x, z, D.COLORS[s], 3.2, 1.6); R3.burst(x, 0.5, z, D.COLORS[s], 10, 1, 2, 1);
  if (s !== G.slot) { G.lastAlert = { x: x, z: z, t: now }; toast(pingName(s) + ' señala un lugar.'); }
  sfx('ping'); return true;
}
function sendPing(x, z) {
  if (!G) return; x = clamp(x, 0, N); z = clamp(z, 0, N);
  if (showPing(G.slot, x, z) && G.mode !== 'local' && NET.groom) NET.groom.emit('chat', { p: 1, s: G.slot, x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10 }).catch(function () { });
}
function onPing(d) { if (!G || !isFinite(d.x) || !isFinite(d.z)) return; var s = d.s | 0; if (s < 0 || s > 7 || s === G.slot || !ally(s)) return; showPing(s, clamp(+d.x, 0, N), clamp(+d.z, 0, N)); }
function afterPst() {
  var p = pst(); if (!p) return;
  p.m.forEach(function (m) {
    if (m.i <= G.lastMsg) return; G.lastMsg = m.i; toast(m.s);
    if (m.x != null && /atacando/.test(m.s)) { addAlert(m.x, m.z, '#ff3030'); snd('alert'); vox('combate'); MUS.heat = performance.now(); }
    else if (/ha muerto/.test(m.s)) { snd('alert'); vox('heroe_muerto', true); }
    else if (/Construcción terminada/.test(m.s)) vox('construido');
    else if (/Mejora completada|completado\./.test(m.s)) vox('listo');
    else if (/subió a nivel/.test(m.s)) vox('nivel');
    else if (/Campamento despejado|encontró/.test(m.s)) snd('lvl');
    else if (/más comida|límite de comida/.test(m.s)) { snd('err'); vox('comida'); }
    else if (/suficiente oro/.test(m.s)) { snd('err'); vox('oro'); }
    else if (/suficiente madera/.test(m.s)) { snd('err'); vox('madera'); }
    else if (/No hay|No se puede|Necesitas|Falta|lleno|aún no|Acerca/.test(m.s)) snd('err');
  });
  if (p.ov && !G.overShown) {
    G.overShown = true; var win = p.ov.team === p.team;
    setTimeout(function () { snd(win ? 'win' : 'lose'); vox(win ? 'victoria' : 'derrota', true); endModal(win ? '¡Victoria!' : 'Derrota', win ? 'Tu equipo destruyó todos los edificios enemigos.' : 'Tu equipo perdió todos sus edificios.', p.sts, false, p.as, p.ov, p.t); }, 600);
  } else if (p.df && !G.defShown) {
    G.defShown = true; snd('lose'); vox('derrota', true);
    var hasAlly = aliveAllies().length > 0;
    endModal('Has sido derrotado', hasAlly ? 'Perdiste tus edificios, pero tus aliados siguen peleando. Puedes seguir mirando cómo termina la partida.' : 'Perdiste todos tus edificios. Puedes seguir mirando cómo termina la partida.', p.sts, true);
  }
}
function endModal(title, text, st, canWatch, all, ov, secs) {
  var h = '<h2>' + esc(title) + '</h2><p class="note">' + esc(text) + (secs ? ' Duración: ' + Math.floor(secs / 60) + ':' + ('0' + (secs % 60)).slice(-2) + '.' : '') + '</p>';
  if (all) {
    var rows = all.filter(Boolean).sort(function (a, b) { return (b.tm === (ov && ov.team) ? 1 : 0) - (a.tm === (ov && ov.team) ? 1 : 0) || b.sc - a.sc; }), top = 0; rows.forEach(function (r) { top = Math.max(top, r.sc); });
    h += '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px;text-align:center"><tr style="color:#c9b48a"><th style="text-align:left">Jugador</th><th title="Unidades entrenadas">Tropas</th><th title="Enemigos derrotados">Bajas</th><th title="Unidades perdidas">Pérdidas</th><th>Oro</th><th>Madera</th><th title="Edificios construidos">Edif.</th><th title="Nivel máximo de héroe">Héroe</th><th>Puntos</th></tr>';
    rows.forEach(function (r) {
      var win = ov && r.tm === ov.team; h += '<tr style="border-top:1px solid #4a3a28;' + (r.s === G.slot ? 'background:rgba(255,255,255,.07);' : '') + '"><td style="text-align:left;white-space:nowrap"><b style="color:' + D.CSS[r.s] + '">■</b> ' + esc(r.n || 'Jugador') + (r.ai ? ' (PC)' : '') + (win ? ' ★' : '') + '</td><td>' + r.tr + '</td><td>' + r.k + '</td><td>' + r.l + '</td><td>' + r.g + '</td><td>' + r.w + '</td><td>' + r.b + '</td><td>' + (r.hl || '–') + '</td><td><b>' + r.sc + '</b>' + (r.sc === top ? ' 🏆' : '') + '</td></tr>';
    });
    h += '</table></div><p class="note">★ equipo ganador · Puntos = combate + economía + construcción + héroes.</p>';
  } else if (st) h += '<p class="note">Unidades entrenadas: ' + st.trained + ' · Enemigos derrotados: ' + st.kills + ' · Unidades perdidas: ' + st.lost + '<br>Oro recolectado: ' + st.gold + ' · Madera recolectada: ' + st.wood + '</p>';
  var campWon = G && G.camp != null && ov && pStateWin(ov);
  if (campWon) { markCampDone(G.camp); }
  var nextCamp = campWon && G.camp + 1 < CAMPAIGN.length;
  h += (nextCamp ? '<button class="btn main" id="mNextCamp">Siguiente misión</button>' : '') +
    '<button class="btn' + (nextCamp ? '' : ' main') + '" id="mMenu">Volver al menú</button>' +
    (canWatch || (G && G.overShown) ? '<button class="btn" id="mWatch">Seguir mirando</button>' : '');
  var bds = {
    mMenu: leaveGame,
    mWatch: function () { if (G && (canWatch || G.overShown)) { G.spec = true; G.fog.on = false; R3.setFog(null, null); } closeModal(); }
  };
  if (nextCamp) bds.mNextCamp = function () { var nx = G.camp + 1; leaveGame(); startCampaignMission(nx); };
  modal(h, bds);
}
function pStateWin(ov) { var p = pst(); return !!(p && ov && ov.team === p.team); }
function cycleGfx() {
  var order = ['high', 'med', 'low', 'auto'], next = order[(order.indexOf(gfxMode) + 1) % order.length];
  applyGfx(next);
  toast('Gráficos: ' + GFX_LBL[gfxMode] + (R3.isSoftwareGl ? ' (modo software del navegador).' : gfxMode === 'auto' ? ' (' + GFX_LBL[R3.quality] + ').' : '.'));
}
if ($('bGfx')) $('bGfx').onclick = function () { ac(); cycleGfx(); };
function soundModal() {
  function row(id, lbl, k) { return '<label class="vol">' + lbl + ' <b id="' + id + 'V">' + Math.round(VOL[k] * 100) + '%</b><input type="range" id="' + id + '" min="0" max="100" value="' + Math.round(VOL[k] * 100) + '"></label>'; }
  var swNote = R3.isSoftwareGl ? '<p class="note" style="color:#ffbe70">Tu navegador usa renderizado por software (sin GPU). En Chrome activa la aceleración gráfica en Configuración → Sistema para mejorar los FPS.</p>' : '';
  var resOpts = [1, 0.85, 0.7, 0.5].map(function (v) { return '<option value="' + v + '"' + (Math.abs(resScale - v) < 0.01 ? ' selected' : '') + '>' + Math.round(v * 100) + '%</option>'; }).join('');
  var fpsOpts = [[0, 'Sin límite'], [60, '60 FPS'], [45, '45 FPS'], [30, '30 FPS']].map(function (o) { return '<option value="' + o[0] + '"' + (fpsCap === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('');
  modal('<h2>Sonido y gráficos</h2>' + row('vSfx', 'Efectos', 'sfx') + row('vVox', 'Voces', 'vox') + row('vMus', 'Música', 'mus') +
    swNote +
    '<div class="row" style="margin:8px 0;"><div><label class="f" for="mRes">Resolución interna</label><select class="t" id="mRes" style="width:100%;padding:6px 8px;border-radius:7px;border:1px solid var(--line);background:#1b130d;">' + resOpts + '</select></div>' +
    '<div><label class="f" for="mFpsCap">Límite de FPS</label><select class="t" id="mFpsCap" style="width:100%;padding:6px 8px;border-radius:7px;border:1px solid var(--line);background:#1b130d;">' + fpsOpts + '</select></div></div>' +
    '<button class="btn" id="mGfx">Gráficos: ' + GFX_LBL[gfxMode] + (gfxMode === 'auto' ? ' (' + GFX_LBL[R3.quality] + ')' : '') + '</button>' +
    '<button class="btn" id="mKeys">Teclas rápidas</button>' +
    '<button class="btn" id="mMute">' + (soundOn ? 'Silenciar todo' : 'Activar sonido') + '</button><button class="btn main" id="mOk">Listo</button>',
    { mGfx: function () { cycleGfx(); soundModal(); }, mKeys: hotkeysModal, mMute: function () { soundOn = !soundOn; store('gdr-snd', soundOn ? '1' : '0'); setVol(); soundModal(); }, mOk: closeModal });
  [['vSfx', 'sfx'], ['vVox', 'vox'], ['vMus', 'mus']].forEach(function (a) {
    $(a[0]).oninput = function () { VOL[a[1]] = this.value / 100; $(a[0] + 'V').textContent = this.value + '%'; saveVol(); if (a[1] === 'sfx') sfx('sword'); };
  });
  if ($('mRes')) $('mRes').onchange = function () { applyResScale(parseFloat(this.value)); toast('Resolución: ' + Math.round(resScale * 100) + '%.'); };
  if ($('mFpsCap')) $('mFpsCap').onchange = function () { fpsCap = parseInt(this.value, 10) || 0; store('gdr-fpscap', String(fpsCap)); toast(fpsCap ? 'Límite: ' + fpsCap + ' FPS.' : 'FPS sin límite.'); };
  ac();
}
$('bMenu').onclick = function () {
  ac(); if (!G) return;
  modal('<h2>Menú</h2>' + (G.mode === 'local' ? '' : '<p class="note">La partida online sigue en marcha mientras este menú está abierto.</p>') +
    '<button class="btn main" id="mBack">Continuar</button>' + (G.mode === 'local' ? '<button class="btn" id="mSw">Cambiar de jugador / observar</button>' : '') +
    '<button class="btn" id="mGfx">Gráficos: ' + GFX_LBL[gfxMode] + (gfxMode === 'auto' ? ' (' + GFX_LBL[R3.quality] + ')' : '') + '</button>' +
    '<button class="btn" id="mFps">' + (FPS.on ? 'Ocultar rendimiento (F3)' : 'Mostrar rendimiento (F3)') + '</button><button class="btn" id="mSnd">Sonido y gráficos</button><button class="btn" id="mKeys">Teclas rápidas</button><button class="btn" id="mHelp">Cómo jugar</button><button class="btn" id="mQuit">Abandonar la partida</button>',
    { mBack: closeModal, mSw: switchModal, mGfx: function () { cycleGfx(); closeModal(); }, mFps: function () { toggleFps(); closeModal(); }, mSnd: soundModal, mKeys: hotkeysModal, mHelp: function () { modal(HELP, { mClose: closeModal }); },
      mQuit: function () { modal('<h2>¿Abandonar?</h2><p class="note">' + (G && G.mode === 'host' ? 'Eres el anfitrión: si quedan otros jugadores conectados, uno de ellos continuará la partida.' : 'Perderás el progreso de esta partida.') + '</p><button class="btn main" id="mYes">Sí, abandonar</button><button class="btn" id="mNo">Seguir jugando</button>', { mYes: leaveGame, mNo: closeModal }); } });
};
/* ---------- cambiar de jugador / observar (solo partidas locales) ---------- */
function switchModal() {
  var h = '<h2>Cambiar de jugador</h2><p class="note">Toma el control de otro lugar (el que dejas lo maneja la computadora) u observa la partida sin niebla.</p>', b = {};
  G.cfg.players.forEach(function (p, i) {
    if (!p) return; var pp = G.sim.pstate(i), id = 'mS' + i;
    h += '<button class="btn' + (i === G.slot && !G.spec ? ' main' : '') + '" id="' + id + '">' + (p.name || ('Jugador ' + (i + 1))) + ' · Equipo ' + (G.teams[i] + 1) + ' · ' + (pp.race === 'o' ? 'Orcos' : 'Humanos') + (pp.df ? ' (derrotado)' : '') + '</button>';
    b[id] = function () { switchTo(i); };
  });
  h += '<button class="btn' + (G.spec ? ' main' : '') + '" id="mObs">Observar todo (sin niebla)</button><button class="btn" id="mBk">Volver</button>';
  b.mObs = function () { switchTo(-1); }; b.mBk = closeModal; modal(h, b);
}
function switchTo(s) {
  var sim = G.sim; closeModal();
  if (!G.spec) sim.setAI(G.slot, 'n');
  if (s < 0) { G.spec = true; G.fog.on = false; toast('Modo observador.'); }
  else { G.spec = false; G.fog.on = true; sim.setAI(s, null); G.slot = s; }
  G.fog.vis.fill(0); G.fog.exp.fill(0); G.fog.t = -1e9; G.fog.init = 0; R3.setFog(null, null); G.fog.sig = '';
  selClear(); cancelModes(); G.groups = {}; G.lastAlert = null; G.V.dirty = true;
  if (s >= 0) { var st = G.M.starts[s]; R3.cam.tx = st.x; R3.cam.tz = st.z + 2; toast('Ahora controlas a ' + (G.cfg.players[s].name || 'Jugador ' + (s + 1)) + '.'); }
  G.V.pst = sim.pstate(G.slot); afterPst(); buildCard(true); drawMapBase(G.miniBase.getContext('2d'), G.M, null);
}
/* ---------- medidor de rendimiento (F3) ---------- */
var FPS = { on: false, n: 0, t: 0, fps: 0, min: 999 };
function toggleFps() { FPS.on = !FPS.on; $('fpsBox').hidden = !FPS.on; FPS.n = 0; FPS.t = performance.now(); FPS.min = 999; }
function fpsTick(now) {
  if (gfxMode === 'auto' && !R3.isSoftwareGl && G && !G.paused && !document.hidden && R3.quality !== 'low') {
    autoFpsN++;
    if (!autoFpsT) autoFpsT = now;
    if (now - autoFpsT >= 1000) {
      var afps = autoFpsN * 1000 / (now - autoFpsT); autoFpsN = 0; autoFpsT = now;
      if (afps < 30) {
        autoLowStreak++;
        if (autoLowStreak >= 3) {
          var nextQ = R3.quality === 'high' ? 'med' : 'low';
          autoLowStreak = 0; R3.setQuality(nextQ); syncGfxBtn();
          toast('Gráficos ajustados a ' + GFX_LBL[nextQ] + ' para mayor fluidez.');
        }
      } else autoLowStreak = 0;
    }
  }
  if (!FPS.on) return; FPS.n++;
  if (now - FPS.t >= 500) {
    FPS.fps = Math.round(FPS.n * 1000 / (now - FPS.t)); FPS.min = Math.min(FPS.min, FPS.fps); FPS.n = 0; FPS.t = now;
    var inf = R3.renderer && R3.renderer.info.render;
    var rMode = R3.isSoftwareGl ? 'Software (lento)' : 'GPU';
    $('fpsBox').textContent = FPS.fps + ' FPS (mín ' + FPS.min + ') · ' + GFX_LBL[R3.quality] + '\nModo: ' + rMode + '\nEntidades: ' + (G ? G.V.list.length : 0) + '\nLlamadas: ' + (inf ? inf.calls : '-') + '  Triáng.: ' + (inf ? Math.round(inf.triangles / 1000) + 'k' : '-') + (G && G.mode === 'local' ? '\nVelocidad ×' + G.speed : '');
  }
}
$('bPause').onclick = function () {
  if (!G || G.mode === 'client') return; G.paused = !G.paused; $('bPause').textContent = G.paused ? 'Reanudar' : 'Pausa'; toast(G.paused ? 'Juego en pausa.' : 'Juego reanudado.');
  if (G.mode === 'host' && NET.groom) NET.groom.emit('chat', { l: 3, ep: G.ep, pz: G.paused ? 1 : 0 }).catch(function () { });
};
$('bSpeed').onclick = function () {
  if (!G || G.mode !== 'local') return; var L = [0.5, 1, 2, 4], i = L.indexOf(G.speed); G.speed = L[(i + 1) % L.length];
  $('bSpeed').textContent = 'Velocidad ×' + (G.speed === 0.5 ? '½' : G.speed); toast('Velocidad del juego ×' + G.speed + '.');
};
$('qHero').onclick = function () {
  if (!G) return; var hs = G.V.list.filter(function (e) { return e.hero && mine(e) && !e.hidden; }); if (!hs.length) { toast('Aún no tienes héroes. Construye un altar.'); return; }
  var h = hs[G.heroIdx++ % hs.length]; if (G.sel.length === 1 && G.sel[0] === h.id) centerOn([h.id]); setSel([h.id]); snd('sel');
};
$('qArmy').onclick = function () { if (!G) return; var ids = G.V.list.filter(function (e) { return mine(e) && !isB(e) && !e.hidden && U[e.k].cls !== 'worker'; }).map(function (e) { return e.id; }); if (!ids.length) { toast('No tienes tropas.'); return; } ids.sort(function (a, b) { return (vEnt(b).hero ? 1 : 0) - (vEnt(a).hero ? 1 : 0); }); setSel(ids); snd('sel'); };
$('qAlert').onclick = function () { goAlert(); };
$('qIdle').onclick = function () {
  if (!G) return; var now = performance.now(), ws = G.V.list.filter(function (e) { return mine(e) && U[e.k].cls === 'worker' && !e.hidden && now - e.idle > 1500; });
  if (!ws.length) { toast('No hay obreros inactivos.'); return; } var w = ws[G.idleIdx++ % ws.length]; setSel([w.id]); centerOn([w.id]); snd('sel');
};
$('qBox').onclick = function () { boxMode = !boxMode; $('qBox').setAttribute('aria-pressed', String(boxMode)); toast(boxMode ? 'Arrastra para seleccionar en grupo.' : 'Arrastra para mover la cámara.'); };

/* ---------- minimapa ---------- */
var mini = $('mini'), mctx = mini.getContext('2d'), miniT = 0;
function drawMini(now) {
  if (!G) return;
  if (G.miniDirty && now - (G.miniBaseT || 0) > 2000) { G.miniDirty = false; G.miniBaseT = now; drawMapBase(G.miniBase.getContext('2d'), G.M, R3.treeAlive); }
  mctx.drawImage(G.miniBase, 0, 0);
  G.V.list.forEach(function (e) {
    if (e.hidden || e.fg) return; var d = U[e.k];
    mctx.fillStyle = e.o < 8 ? D.CSS[e.o] : e.o === 9 ? '#d0603a' : '#ffd040';
    if (d.k === 'bld' || d.k === 'mine') { mctx.fillRect(e.tx - d.sz / 2, e.tz - d.sz / 2, d.sz, d.sz); if (e.o === G.slot) { mctx.strokeStyle = '#fff'; mctx.lineWidth = 0.5; mctx.strokeRect(e.tx - d.sz / 2, e.tz - d.sz / 2, d.sz, d.sz); } }
    else { var s = e.hero ? 3 : 2; mctx.fillRect(e.rx - s / 2, e.rz - s / 2, s, s); }
  });
  if (G.fog.on && !(G.V.pst && G.V.pst.df)) mctx.drawImage(G.fogCv, 0, 0);
  var cs = [[0, 0], [W, 0], [W, H - 184], [0, H - 184]].map(function (c) { return R3.screenToGround(c[0], Math.max(60, c[1]), W, H); });
  if (cs.every(Boolean)) { mctx.strokeStyle = '#fff'; mctx.lineWidth = 1; mctx.beginPath(); cs.forEach(function (p, i) { if (i) mctx.lineTo(p.x, p.z); else mctx.moveTo(p.x, p.z); }); mctx.closePath(); mctx.stroke(); }
  pings = pings.filter(function (p) { return now - p.t < 4000; });
  pings.forEach(function (p) { var r = 3 + ((now - p.t) / 250 % 4) * 2; mctx.strokeStyle = p.c || '#ff3030'; mctx.lineWidth = 1.5; mctx.beginPath(); mctx.arc(p.x, p.z, r, 0, 7); mctx.stroke(); });
}
var miniDrag = false;
function miniPt(e) { var r = mini.getBoundingClientRect(); return { x: clamp((e.clientX - r.left) / r.width * N, 0, N), z: clamp((e.clientY - r.top) / r.height * N, 0, N) }; }
mini.addEventListener('contextmenu', function (e) { e.preventDefault(); });
mini.addEventListener('pointerdown', function (e) {
  if (!G) return; ac(); var p = miniPt(e);
  if (e.altKey && e.button === 0) { sendPing(p.x, p.z); return; }
  if (e.pointerType === 'touch') { clearTimeout(G.miniLP); G.miniLP = setTimeout(function () { if (miniDrag) { miniDrag = false; sendPing(p.x, p.z); toast('Señal enviada al equipo.'); } }, 600); }
  if (e.button === 2) { var ids = myUnitSel(); if (ids.length) { send({ c: 'move', ids: ids, x: p.x, z: p.z }); snd('ack'); } return; }
  if (G.tm && (G.tm.k === 'move' || G.tm.k === 'amove') && myUnitSel().length) { send({ c: G.tm.k, ids: myUnitSel(), x: p.x, z: p.z }); snd('ack'); cancelModes(); buildCard(true); return; }
  miniDrag = true; try { mini.setPointerCapture(e.pointerId); } catch (x) { } R3.cam.tx = p.x; R3.cam.tz = p.z + 2;
});
mini.addEventListener('pointermove', function (e) { if (miniDrag) { var p = miniPt(e); R3.cam.tx = p.x; R3.cam.tz = p.z + 2; } });
mini.addEventListener('pointerup', function () { miniDrag = false; if (G) clearTimeout(G.miniLP); }); mini.addEventListener('pointercancel', function () { miniDrag = false; if (G) clearTimeout(G.miniLP); });

/* ---------- capa 2D: barras de vida y caja ---------- */
var floats = [];
function processHits(now) {
  G.V.list.forEach(function (e) {
    if (!e.hitD) return; var dmg = e.hitD; e.hitD = 0;
    if (e.fg || e.hidden || dmg <= 0) return; var d = U[e.k], bld = isB(e);
    e.flash = now; MUS.heat = now; if (bld && dmg > 8) sfx('thud', e.rx, e.rz);
    if (Math.abs(e.rx - R3.cam.tx) > 40 || Math.abs(e.rz - R3.cam.tz) > 40) return;
    var y = (e.air ? 3.4 : 0) + R3.entHeight(e.k) * (bld ? 0.7 : 0.8);
    if (bld) {
      R3.smoke(e.rx + (Math.random() - .5) * d.sz * .55, y * 0.6, e.rz + (Math.random() - .5) * d.sz * .55, 0x7a6c5a, dmg > 40 ? 3 : 1, 0.9, 1.4);
      R3.burst(e.rx + (Math.random() - .5) * d.sz * .6, y * 0.6, e.rz + (Math.random() - .5) * d.sz * .6, 0xffd088, dmg > 40 ? 4 : 2, 0.42, 1.6, 1.8, { sprite: true, s: 0.24 });
    } else {
      R3.burst(e.rx, y * 0.8, e.rz, dmg > 30 ? 0xffc060 : 0xfff0c8, dmg > 30 ? 5 : 3, 0.34, 1.8, 1.4, { sprite: true, s: dmg > 30 ? 0.28 : 0.2 });
    }
    if (R3.cam.d < 44 && floats.length < 48) floats.push({ x: e.rx + (Math.random() - .5) * 0.5, y: y + 0.6, z: e.rz, t: now, txt: String(Math.round(dmg)), c: mine(e) ? '#ff7060' : bld ? '#ffd890' : dmg > 36 ? '#ff9844' : '#fff6d0', s: clamp(11 + dmg / 7.5, 11, 22), big: dmg > 36 });
  });
}
function drawFloats(now) {
  floats = floats.filter(function (f) { return now - f.t < 920; });
  octx.textAlign = 'center'; octx.lineJoin = 'round';
  floats.forEach(function (f) {
    var k = (now - f.t) / 920, p = R3.project(f.x, f.y + k * 1.45, f.z, W, H); if (!p.ok) return;
    var pop = k < 0.14 ? (0.85 + (k / 0.14) * 0.42) : Math.max(1, 1.27 - (k - 0.14) * 0.65);
    octx.globalAlpha = 1 - k * k;
    octx.lineWidth = f.big ? 3.5 : 3; octx.strokeStyle = 'rgba(0,0,0,.8)';
    octx.font = '800 ' + Math.round(f.s * pop) + 'px "Nunito Sans",sans-serif';
    octx.strokeText(f.txt, p.x, p.y); octx.fillStyle = f.c; octx.fillText(f.txt, p.x, p.y);
  });
  octx.globalAlpha = 1;
}
function drawOverlay(now) {
  octx.setTransform(DPR, 0, 0, DPR, 0, 0); octx.clearRect(0, 0, W, H);
  if (!G) return;
  processHits(now); drawFloats(now);
  G.V.list.forEach(function (e) {
    if (e.hidden || e.fg) return; var d = U[e.k]; if (d.k === 'mine' && !G.selSet[e.id]) return;
    var isHero = !!e.hero;
    if (!(G.selSet[e.id] || e.hp < e.mhp || (isHero && mine(e)))) return;
    var p = R3.project(e.rx, (e.air ? 3.4 : 0) + R3.entHeight(e.k) * (e.air ? 0.25 : 1) + 0.3, e.rz, W, H); if (!p.ok || p.x < -40 || p.x > W + 40 || p.y < 0 || p.y > H) return;
    var w = d.k === 'bld' ? 48 : isHero ? 38 : 26, f = clamp(e.hp / Math.max(1, e.mhp), 0, 1);
    var bx = Math.round(p.x - w / 2), by = Math.round(p.y);
    octx.fillStyle = 'rgba(12,9,6,.82)'; octx.fillRect(bx - 1, by - 1, w + 2, isHero ? 10 : 6);
    octx.fillStyle = d.k === 'mine' ? '#e8b84a' : (f > 0.6 ? '#46df54' : f > 0.3 ? '#efc438' : '#ec4432');
    octx.fillRect(bx, by, Math.round(w * f), 4);
    octx.fillStyle = 'rgba(255,255,255,.2)'; octx.fillRect(bx, by, Math.round(w * f), 1);
    if (isHero) {
      octx.fillStyle = '#3f84ef'; octx.fillRect(bx, by + 5, Math.round(w * e.ex / 255), 3);
      octx.fillStyle = mine(e) ? '#ffe066' : ally(e.o) ? '#68c8ff' : '#ff6858';
      octx.beginPath(); octx.moveTo(p.x, by - 9); octx.lineTo(p.x + 4, by - 5); octx.lineTo(p.x, by - 1.5); octx.lineTo(p.x - 4, by - 5); octx.closePath(); octx.fill();
      octx.strokeStyle = 'rgba(0,0,0,.7)'; octx.lineWidth = 1; octx.stroke();
    }
  });
  // Barras de progreso visibles sobre edificios construyendo o entrenando/investigando
  var pCur = pst();
  if (pCur) G.V.list.forEach(function (e) {
    if (e.hidden || e.fg || !mine(e)) return; var d = U[e.k]; if (d.k !== 'bld') return;
    var pct = -1, col = '#f0c450', lbl = '';
    if (e.cons) { pct = clamp(e.prog || 0, 0, 1); col = '#f2bf4e'; lbl = 'Obra'; }
    else if (pCur.b && pCur.b[e.id] && pCur.b[e.id].q && pCur.b[e.id].q.length) {
      var q0 = pCur.b[e.id].q[0];
      pct = clamp((q0[2] || 0) / 100, 0, 1);
      col = q0[0] === 'r' || q0[0] === 't' ? '#c880ff' : '#50bfff';
      lbl = q0[0] === 't' ? 'Mejora' : (SHORT[q0[1]] || (U[q0[1]] && U[q0[1]].name) || (D.UP[q0[1]] && D.UP[q0[1]].name) || '');
      if (pCur.b[e.id].q.length > 1) lbl += ' ×' + pCur.b[e.id].q.length;
    }
    if (pct < 0) return;
    var p = R3.project(e.rx, R3.entHeight(e.k) + 0.72, e.rz, W, H); if (!p.ok || p.x < -50 || p.x > W + 50 || p.y < 16 || p.y > H - 16) return;
    var w = 52, bx = Math.round(p.x - w / 2), by = Math.round(p.y);
    octx.fillStyle = 'rgba(12,9,6,.85)'; octx.fillRect(bx - 1, by - 1, w + 2, 6);
    octx.fillStyle = col; octx.fillRect(bx, by, Math.round(w * pct), 4);
    if (lbl) {
      octx.font = '700 9.5px "Nunito Sans", system-ui, sans-serif'; octx.textAlign = 'center'; octx.textBaseline = 'bottom';
      octx.fillStyle = 'rgba(12,9,6,.75)'; octx.fillText(lbl, p.x + 1, by - 1);
      octx.fillStyle = '#f5ead2'; octx.fillText(lbl, p.x, by - 2);
    }
  });
  if (drag && drag.box && drag.moved) { var a = ptrs.values().next().value; if (a) { octx.strokeStyle = '#60ff70'; octx.lineWidth = 1.5; octx.fillStyle = 'rgba(96,255,112,.12)'; var x0 = Math.min(drag.x0, a.x), y0 = Math.min(drag.y0, a.y), w2 = Math.abs(a.x - drag.x0), h2 = Math.abs(a.y - drag.y0); octx.fillRect(x0, y0, w2, h2); octx.strokeRect(x0, y0, w2, h2); } }
}

/* sonidos de ambiente: golpes cuerpo a cuerpo y trabajo de obreros */
var workT = 0;
function gameSounds(now) {
  var q = G.V.atkQ; G.V.atkQ = [];
  for (var i = 0; i < q.length; i++) {
    var e = q[i], d = U[e.k]; if (!d || e.hidden || e.fg || d.cls !== 'melee') continue;
    MUS.heat = now; sfx(d.race === 'o' || d.race === 'n' ? 'axe' : 'sword', e.rx, e.rz);
  }
  if (now - workT > 700) {
    workT = now; var n = 0, bsites = null;
    G.V.list.forEach(function (e) {
      if (n >= 2 || e.anim !== 3 || e.hidden || e.fg || U[e.k].cls !== 'worker') return;
      if (Math.abs(e.rx - R3.cam.tx) > 30 || Math.abs(e.rz - R3.cam.tz) > 30) return;
      if (!bsites) bsites = G.V.list.filter(function (b) { return b.cons && isB(b); });
      var bld = bsites.some(function (b) { return Math.hypot(b.rx - e.rx, b.rz - e.rz) < U[b.k].sz / 2 + 2; });
      n++; sfx(bld ? 'build' : 'chop', e.rx, e.rz);
    });
  }
}

/* ====================== BUCLE DE DIBUJO ====================== */
var lastF = performance.now(), hudT = 0;
function afterDraw(cb) {
  var pause = document.hidden ? 80 : 40;
  try {
    var gl = R3.renderer.getContext();
    if (gl && gl.fenceSync) {
      var sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      var poll = function () {
        var st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) setTimeout(poll, 5);
        else { if (sync) gl.deleteSync(sync); setTimeout(cb, pause); }
      };
      setTimeout(poll, 5);
      return;
    }
  } catch (e) { }
  setTimeout(cb, pause);
}
/* ====================== GALERÍA 3D DE MODELOS ====================== */
var GAL_EXTRA = {
  hpe_g: { base: 'hpe', name: 'Campesino (oro)', race: 'h', cat: 'unit', bld: false },
  hpe_w: { base: 'hpe', name: 'Campesino (madera)', race: 'h', cat: 'unit', bld: false },
  hth_2: { base: 'hth', name: 'Torreón', race: 'h', cat: 'bld', bld: true },
  hth_3: { base: 'hth', name: 'Castillo', race: 'h', cat: 'bld', bld: true },
  ope_g: { base: 'ope', name: 'Peón (oro)', race: 'o', cat: 'unit', bld: false },
  ope_w: { base: 'ope', name: 'Peón (madera)', race: 'o', cat: 'unit', bld: false },
  oth_2: { base: 'oth', name: 'Bastión', race: 'o', cat: 'bld', bld: true },
  oth_3: { base: 'oth', name: 'Ciudadela', race: 'o', cat: 'bld', bld: true }
};
var GAL_CAT_LBL = { unit: 'Unidad', hero: 'Héroe', bld: 'Edificio', mon: 'Monstruo' };
var GAL_RACE_LBL = { h: 'Humanos', o: 'Orcos', n: 'Neutral' };
var GAL_FILTERS = [
  { id: 'all', label: 'Todos' },
  { id: 'h', label: 'Humanos' },
  { id: 'o', label: 'Orcos' },
  { id: 'n', label: 'Monstruos y Neutrales' },
  { id: 'unit', label: 'Unidades' },
  { id: 'hero', label: 'Héroes' },
  { id: 'bld', label: 'Edificios' }
];
var GAL_LIST = (function () {
  var order = [];
  var allKeys = Object.keys(U).concat(Object.keys(GAL_EXTRA));
  function rank(it) {
    var r = it.race === 'h' ? 0 : it.race === 'o' ? 1 : 2;
    var c = it.cat === 'hero' ? 0 : it.cat === 'unit' ? 1 : it.cat === 'mon' ? 2 : 3;
    return r * 10 + c;
  }
  allKeys.forEach(function (k) {
    if (R3.hasModel && !R3.hasModel(k)) return;
    var ex = GAL_EXTRA[k];
    if (ex) {
      order.push({ k: k, base: ex.base, name: ex.name, race: ex.race, cat: ex.cat, bld: ex.bld, o: ex.race === 'h' ? 0 : ex.race === 'o' ? 1 : 9 });
      return;
    }
    var d = U[k]; if (!d) return;
    var race = k === 'swe' ? 'h' : k === 'swo' ? 'o' : k[0] === 'h' ? 'h' : k[0] === 'o' ? 'o' : 'n';
    var bld = d.k === 'bld' || d.k === 'mine';
    var cat = bld ? 'bld' : d.k === 'hero' ? 'hero' : (race === 'n' ? 'mon' : 'unit');
    order.push({ k: k, base: k, name: d.name || k, race: race, cat: cat, bld: bld, o: race === 'h' ? 0 : race === 'o' ? 1 : 9 });
  });
  order.sort(function (a, b) { return rank(a) - rank(b); });
  return order;
})();
var MS_LIST = (function () {
  // En el menú principal empezamos destacando héroes, edificios y monstruos y recorremos los 56 modelos
  var feat = ['hpa', 'obm', 'hth_3', 'oth_3', 'ngo', 'hso', 'osh', 'mine', 'nsh', 'hkn', 'owr', 'swe', 'hba', 'oba', 'nog', 'nbd'];
  var out = [], seen = {};
  feat.forEach(function (k) {
    var it = GAL_LIST.find(function (x) { return x.k === k; });
    if (it) { out.push(it); seen[k] = 1; }
  });
  GAL_LIST.forEach(function (it) { if (!seen[it.k]) out.push(it); });
  return out;
})();
var GAL = {
  open: false,
  mode: R3.isSoftwareGl ? 'single' : 'grid',
  filter: 'all',
  sel: GAL_LIST[0] ? GAL_LIST[0].k : 'hpa',
  owner: null, // null = color por defecto de facción
  anim: 0,
  spin: true,
  rotY: 0.45,
  camYaw: 0,
  camPitch: 0.56,
  dist: 0,
  msIdx: 0,
  msAuto: true,
  msTimer: 0,
  msRotY: 0.4,
  msDrag: false
};
function galFiltered() {
  var f = GAL.filter;
  if (f === 'all') return GAL_LIST;
  if (f === 'h' || f === 'o' || f === 'n') return GAL_LIST.filter(function (it) { return it.race === f; });
  return GAL_LIST.filter(function (it) { return it.cat === f; });
}
function galOwnerFor(it) {
  if (it.race === 'n') return 9;
  if (GAL.owner != null) return GAL.owner;
  return it.race === 'h' ? 0 : 1;
}
function galCurItem() {
  var list = galFiltered();
  var it = list.find(function (x) { return x.k === GAL.sel; });
  if (!it && list.length) { it = list[0]; GAL.sel = it.k; }
  return it || GAL_LIST[0];
}
function galDefaultDist(mode, n) {
  if (mode === 'single') return 6.2;
  return Math.max(10.5, Math.sqrt(Math.max(1, n)) * 4.55);
}
function renderMenuShowHud() {
  var it = MS_LIST[GAL.msIdx]; if (!it) return;
  var col = it.race === 'h' ? '#58a8ff' : it.race === 'o' ? '#f06448' : '#e6ba5c';
  var ic = $('msIcon'), nm = $('msName'), sb = $('msSub'), pl = $('msPlay');
  if (ic) ic.innerHTML = iconSvg(it.base, col);
  if (nm) nm.textContent = it.name;
  if (sb) sb.textContent = GAL_RACE_LBL[it.race] + ' · ' + GAL_CAT_LBL[it.cat] + ' (' + (GAL.msIdx + 1) + '/' + MS_LIST.length + ')';
  if (pl) pl.textContent = GAL.msAuto ? '⏸' : '▶';
}
function stepMenuShow(d) {
  GAL.msIdx = (GAL.msIdx + d + MS_LIST.length) % MS_LIST.length;
  GAL.msTimer = 0;
  renderMenuShowHud();
}
function renderGalFilters() {
  var box = $('galFilters'); if (!box) return;
  box.innerHTML = '';
  GAL_FILTERS.forEach(function (f) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'gBtn';
    b.textContent = f.label;
    b.setAttribute('aria-pressed', String(GAL.filter === f.id));
    b.onclick = function () {
      ac(); GAL.filter = f.id;
      var list = galFiltered();
      if (!list.some(function (x) { return x.k === GAL.sel; }) && list.length) GAL.sel = list[0].k;
      if (GAL.mode === 'grid') { GAL.dist = 0; GAL.camYaw = 0; GAL.camPitch = 0.56; }
      renderGalleryUi();
    };
    box.appendChild(b);
  });
}
function renderGalStrip() {
  var strip = $('galStrip'); if (!strip) return;
  strip.innerHTML = '';
  var list = galFiltered();
  list.forEach(function (it) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'gTile';
    var dotCol = it.race === 'h' ? '#4a98f5' : it.race === 'o' ? '#e8583c' : '#d9ab52';
    b.innerHTML = '<i style="background:' + dotCol + '"></i>' + iconSvg(it.base, dotCol) + '<span>' + esc(it.name) + '</span>';
    b.setAttribute('aria-pressed', String(it.k === GAL.sel));
    b.onclick = function () {
      ac(); GAL.sel = it.k; GAL.anim = 0;
      renderGalStrip(); renderGalInfo();
    };
    strip.appendChild(b);
  });
}
function renderGalInfo() {
  var box = $('galInfo'); if (!box) return;
  var it = galCurItem(); if (!it) { box.hidden = true; return; }
  var d = U[it.base] || {};
  var ow = galOwnerFor(it);
  var owCol = ow < 8 ? D.CSS[ow] : '#c89b4e';
  var stats = [];
  if (d.hp) stats.push(['Vida', d.hp]);
  if (d.dmg) stats.push(['Daño', d.dmg[0] + '–' + d.dmg[1]]);
  if (d.arm != null) stats.push(['Armadura', d.arm]);
  if (d.rng) stats.push(['Alcance', d.rng]);
  if (d.spd) stats.push(['Velocidad', d.spd]);
  if (d.g) stats.push(['Oro', d.g]);
  if (d.w) stats.push(['Madera', d.w]);
  if (d.sz) stats.push(['Tamaño', d.sz + '×' + d.sz]);
  var html = '<div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">' +
    '<div class="msIcon" style="width:42px;height:42px;flex:0 0 42px;">' + iconSvg(it.base, owCol) + '</div>' +
    '<div><h3>' + esc(it.name) + '</h3><div class="giSub" style="margin:0;">' + GAL_RACE_LBL[it.race] + ' · ' + GAL_CAT_LBL[it.cat] + (d.air ? ' · Volador' : '') + '</div></div></div>';
  if (stats.length) {
    html += '<div class="giStats">' + stats.map(function (s) { return '<div><span>' + s[0] + '</span><b>' + s[1] + '</b></div>'; }).join('') + '</div>';
  }
  if (!it.bld) {
    var anims = [{ id: 0, l: 'Reposo' }, { id: 1, l: 'Caminar' }, { id: 2, l: 'Atacar' }];
    if (it.k === 'hpe_g' || it.k === 'hpe_w' || it.k === 'ope_g' || it.k === 'ope_w') anims.push({ id: 5, l: 'Cargar' });
    html += '<span class="giLbl">Animación</span><div class="giRow">' +
      anims.map(function (a) { return '<button type="button" class="gBtn" data-anim="' + a.id + '" aria-pressed="' + (GAL.anim === a.id) + '">' + a.l + '</button>'; }).join('') + '</div>';
  }
  if (it.race !== 'n') {
    var colors = [0, 1, 2, 3, 4, 5, 6, 7];
    html += '<span class="giLbl">Color del reino</span><div class="giRow">' +
      colors.map(function (ci) { return '<button type="button" class="sw" data-col="' + ci + '" aria-pressed="' + (ow === ci) + '" style="background:' + D.CSS[ci] + '" title="Color ' + (ci + 1) + '"></button>'; }).join('') + '</div>';
  }
  box.innerHTML = html;
  box.querySelectorAll('[data-anim]').forEach(function (b) {
    b.onclick = function () { ac(); GAL.anim = +b.getAttribute('data-anim'); renderGalInfo(); };
  });
  box.querySelectorAll('[data-col]').forEach(function (b) {
    b.onclick = function () { ac(); GAL.owner = +b.getAttribute('data-col'); renderGalInfo(); };
  });
}
function renderGalleryUi() {
  var list = galFiltered();
  if ($('galCount')) $('galCount').textContent = list.length + (list.length === 1 ? ' modelo' : ' modelos');
  if ($('galModeSingle')) $('galModeSingle').setAttribute('aria-pressed', String(GAL.mode === 'single'));
  if ($('galModeGrid')) $('galModeGrid').setAttribute('aria-pressed', String(GAL.mode === 'grid'));
  if ($('galSpin')) {
    $('galSpin').setAttribute('aria-pressed', String(GAL.spin));
    $('galSpin').textContent = 'Auto-giro: ' + (GAL.spin ? 'Sí' : 'No');
  }
  var isSingle = GAL.mode === 'single';
  if ($('galInfo')) $('galInfo').hidden = !isSingle;
  if ($('galStrip')) $('galStrip').hidden = !isSingle;
  if ($('galHint')) $('galHint').textContent = isSingle
    ? 'Arrastra para girar · Rueda para acercar · Flechas ← → para cambiar'
    : 'Todos girando en su propio eje · Arrastra para orbitar · Rueda para acercar · Clic en uno para inspeccionarlo';
  renderGalFilters();
  if (isSingle) { renderGalStrip(); renderGalInfo(); }
}
function openGallery(mode, selKey) {
  GAL.mode = mode || (R3.isSoftwareGl ? 'single' : 'grid');
  if (selKey) GAL.sel = selKey;
  GAL.anim = 0; GAL.dist = 0; GAL.camYaw = 0; GAL.camPitch = GAL.mode === 'grid' ? 0.56 : 0.32;
  show('sGallery');
  renderGalleryUi();
}
if ($('bGallery')) {
  $('bGallery').textContent = 'Modelos 3D (' + GAL_LIST.length + ')';
  $('bGallery').onclick = function () { ac(); openGallery(R3.isSoftwareGl ? 'single' : 'grid'); };
}
if ($('msPrev')) $('msPrev').onclick = function () { ac(); stepMenuShow(-1); };
if ($('msNext')) $('msNext').onclick = function () { ac(); stepMenuShow(1); };
if ($('msPlay')) $('msPlay').onclick = function () { ac(); GAL.msAuto = !GAL.msAuto; renderMenuShowHud(); };
if ($('msAll')) $('msAll').onclick = function () { ac(); openGallery(R3.isSoftwareGl ? 'single' : 'grid', MS_LIST[GAL.msIdx] && MS_LIST[GAL.msIdx].k); };
if ($('galBack')) $('galBack').onclick = function () { ac(); octx.clearRect(0, 0, ov.width, ov.height); show('sMenu'); renderMenuShowHud(); };
if ($('galModeSingle')) $('galModeSingle').onclick = function () { ac(); GAL.mode = 'single'; GAL.dist = 0; GAL.camYaw = 0; GAL.camPitch = 0.32; renderGalleryUi(); };
if ($('galModeGrid')) $('galModeGrid').onclick = function () { ac(); GAL.mode = 'grid'; GAL.dist = 0; GAL.camYaw = 0; GAL.camPitch = 0.56; renderGalleryUi(); };
if ($('galSpin')) $('galSpin').onclick = function () { ac(); GAL.spin = !GAL.spin; renderGalleryUi(); };
if ($('galZoomIn')) $('galZoomIn').onclick = function () { var d = GAL.dist || galDefaultDist(GAL.mode, galFiltered().length); GAL.dist = Math.max(3.2, d * 0.82); };
if ($('galZoomOut')) $('galZoomOut').onclick = function () { var d = GAL.dist || galDefaultDist(GAL.mode, galFiltered().length); GAL.dist = Math.min(62, d * 1.22); };
if ($('galReset')) $('galReset').onclick = function () { GAL.dist = 0; GAL.camYaw = 0; GAL.camPitch = GAL.mode === 'grid' ? 0.56 : 0.32; GAL.rotY = 0.45; };
renderMenuShowHud();

// Interacción arrastrar / girar / clic en vista previa del menú principal
(function () {
  var el = $('menuShowDrag'); if (!el) return;
  var lx = 0;
  el.addEventListener('pointerdown', function (e) { GAL.msDrag = true; lx = e.clientX; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', function (e) { if (!GAL.msDrag) return; GAL.msRotY += (e.clientX - lx) * 0.012; lx = e.clientX; });
  function end() { GAL.msDrag = false; }
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
})();
// Interacción arrastrar / zoom / clic en galería 3D completa
(function () {
  var el = $('galDrag'); if (!el) return;
  var down = false, moved = false, lx = 0, ly = 0, sx = 0, sy = 0;
  el.addEventListener('pointerdown', function (e) { down = true; moved = false; lx = sx = e.clientX; ly = sy = e.clientY; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', function (e) {
    if (!down) return;
    var dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY;
    if (Math.hypot(e.clientX - sx, e.clientY - sy) > 6) moved = true;
    if (GAL.mode === 'single') {
      GAL.rotY += dx * 0.011;
      GAL.camPitch = Math.max(0.08, Math.min(1.22, GAL.camPitch + dy * 0.006));
    } else {
      GAL.camYaw -= dx * 0.007;
      GAL.camPitch = Math.max(0.18, Math.min(1.38, GAL.camPitch + dy * 0.006));
    }
  });
  function up(e) {
    if (!down) return;
    down = false;
    if (!moved && GAL.mode === 'grid' && R3.pickShowcase) {
      var pick = R3.pickShowcase(e.clientX / Math.max(1, W), e.clientY / Math.max(1, H));
      if (pick) { ac(); GAL.sel = pick; GAL.mode = 'single'; GAL.dist = 0; GAL.camYaw = 0; GAL.camPitch = 0.32; GAL.anim = 0; renderGalleryUi(); }
    }
  }
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', function (e) {
    e.preventDefault();
    var d = GAL.dist || galDefaultDist(GAL.mode, galFiltered().length);
    GAL.dist = Math.max(3.2, Math.min(62, d * (e.deltaY > 0 ? 1.12 : 0.89)));
  }, { passive: false });
})();
window.addEventListener('keydown', function (e) {
  if (!GAL.open) return;
  if (e.key === 'Escape') { $('galBack').click(); return; }
  if (GAL.mode === 'single' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    var list = galFiltered(); if (!list.length) return;
    var idx = list.findIndex(function (x) { return x.k === GAL.sel; });
    idx = (idx + (e.key === 'ArrowRight' ? 1 : -1) + list.length) % list.length;
    GAL.sel = list[idx].k; GAL.anim = 0; renderGalStrip(); renderGalInfo();
  }
});

function drawGalleryLabels(labels) {
  octx.clearRect(0, 0, ov.width, ov.height);
  if (!labels || !labels.length) return;
  var dpr = ov.width / Math.max(1, W);
  octx.save();
  octx.scale(dpr, dpr);
  octx.font = '700 10.5px "Nunito Sans", system-ui, sans-serif';
  octx.textAlign = 'center';
  octx.textBaseline = 'top';
  var map = {}; GAL_LIST.forEach(function (it) { map[it.k] = it; });
  for (var i = 0; i < labels.length; i++) {
    var lb = labels[i];
    if (lb.x < -20 || lb.x > W + 20 || lb.y < 52 || lb.y > H - 48) continue;
    var it = map[lb.k]; if (!it) continue;
    var txt = it.name;
    var tw = octx.measureText(txt).width + 8;
    octx.fillStyle = 'rgba(18, 12, 8, 0.78)';
    octx.fillRect(lb.x - tw * 0.5, lb.y, tw, 15);
    octx.fillStyle = it.race === 'h' ? '#9ed0ff' : it.race === 'o' ? '#ff9f88' : '#f2d488';
    octx.fillText(txt, lb.x, lb.y + 2);
  }
  octx.restore();
}

/* ====================== TECLAS PERSONALIZABLES ====================== */
var HK_DEF = {
  move: 'M', stop: 'S', hold: 'H', amove: 'A', patrol: 'P', stance: 'T',
  build: 'B', repair: 'R', rally: 'R', autoheal: 'C', ab1: 'Q', ab2: 'W', ab3: 'E'
};
var HK_LBL = {
  move: 'Mover', stop: 'Detener', hold: 'Mantener', amove: 'Atacar', patrol: 'Patrullar', stance: 'Postura',
  build: 'Construir', repair: 'Reparar', rally: 'Punto reunión', autoheal: 'Auto-curar', ab1: 'Habilidad 1', ab2: 'Habilidad 2', ab3: 'Habilidad 3'
};
var HK = (function () {
  var out = {}; Object.keys(HK_DEF).forEach(function (k) { out[k] = HK_DEF[k]; });
  try {
    var sv = JSON.parse(store('gdr-hk') || 'null');
    if (sv && typeof sv === 'object') Object.keys(HK_DEF).forEach(function (k) { if (typeof sv[k] === 'string' && sv[k].length === 1) out[k] = sv[k].toUpperCase(); });
  } catch (e) {}
  return out;
})();
function hkOf(k) { return HK[k] || HK_DEF[k] || ''; }
function hotkeysModal() {
  var h = '<h2>Teclas rápidas</h2><p class="note">Pulsa una tecla y luego presiona la nueva letra para cambiarla.</p><div class="hkGrid">';
  Object.keys(HK_DEF).forEach(function (k) {
    h += '<div class="hkRow"><span>' + HK_LBL[k] + '</span><button type="button" class="hkBtn" data-hk="' + k + '">' + hkOf(k) + '</button></div>';
  });
  h += '</div><div class="row"><button class="btn" id="mHkReset">Restablecer</button><button class="btn main" id="mHkBack">Listo</button></div>';
  modal(h, {
    mHkReset: function () { Object.keys(HK_DEF).forEach(function (k) { HK[k] = HK_DEF[k]; }); store('gdr-hk', JSON.stringify(HK)); if (G) buildCard(true); toast('Teclas restablecidas.'); hotkeysModal(); },
    mHkBack: function () { if (G) buildCard(true); closeModal(); }
  });
  var waitBtn = null;
  function onCapture(e) {
    if (!waitBtn) return;
    e.preventDefault(); e.stopPropagation();
    if (e.key === 'Escape') { waitBtn.classList.remove('wait'); waitBtn.textContent = hkOf(waitBtn.getAttribute('data-hk')); waitBtn = null; window.removeEventListener('keydown', onCapture, true); return; }
    if (e.key.length === 1 && /^[a-z0-9]$/i.test(e.key)) {
      var id = waitBtn.getAttribute('data-hk'), nk = e.key.toUpperCase();
      HK[id] = nk; store('gdr-hk', JSON.stringify(HK));
      waitBtn.textContent = nk; waitBtn.classList.remove('wait'); waitBtn = null;
      window.removeEventListener('keydown', onCapture, true);
      if (G) buildCard(true); snd('ack');
    }
  }
  $('modalCard').querySelectorAll('[data-hk]').forEach(function (b) {
    b.onclick = function () {
      if (waitBtn) { waitBtn.classList.remove('wait'); waitBtn.textContent = hkOf(waitBtn.getAttribute('data-hk')); window.removeEventListener('keydown', onCapture, true); }
      waitBtn = b; b.classList.add('wait'); b.textContent = '…';
      window.addEventListener('keydown', onCapture, true);
    };
  });
}

/* ====================== CAMPAÑA GUIADA (4 MISIONES) ====================== */
var CAMPAIGN = [
  {
    id: 0, title: '1. Primeras Defensas', map: 0, race: 'h',
    desc: 'Tienes 2 minutos para prepararte antes del asalto orco. Rescata prisioneros y destruye todos los edificios enemigos.',
    slots: [{ k: 'me', race: 'h', diff: 'n' }, null, null, null, { k: 'ai', race: 'o', diff: 'e' }],
    camp: {
      prepSec: 120,
      playerFort: { blds: ['farm'], melee: 2, ranged: 0, extraWorkers: 1 },
      enemyForts: {
        4: { blds: ['bar', 'farm', 'farm'], towers: 2, melee: 3, ranged: 2, sectorGuards: 3, guardCenter: 3, guard: true }
      },
      rescue: { x: 40, z: 86, count: 2, guards: 3, enemySlot: 4 }
    },
    objs: [
      { id: 'gold', txt: 'Recolecta 150 de oro', chk: function (p) { return ((p.sts && p.sts.gold) || 0) >= 150; } },
      { id: 'bld', txt: 'Construye 1 edificio nuevo', chk: function (p) { return countMyBlds() >= 2; } },
      { id: 'army', txt: 'Entrena 3 tropas de combate', chk: function (p) { return countMyCombat() >= 3; } },
      { id: 'win', txt: 'Destruye todos los edificios enemigos', chk: function (p) { return !!p.ov && p.ov.team === p.team; } }
    ]
  },
  {
    id: 1, title: '2. Cruce de Hielo', map: 1, race: 'h',
    desc: 'El enemigo domina el castillo helado y sectores cercanos. Prepárate, invoca un héroe y arrasa su fortaleza.',
    slots: [{ k: 'me', race: 'h', diff: 'n' }, null, null, null, { k: 'ai', race: 'o', diff: 'n' }],
    camp: {
      prepSec: 105,
      playerFort: { blds: ['farm', 'bar'], melee: 2, ranged: 1, extraWorkers: 1 },
      enemyForts: {
        4: { tier: 2, blds: ['bar', 'farm', 'farm', 'smith', 'altar'], towers: 3, melee: 4, ranged: 3, sectorGuards: 3, guardCenter: 4, guard: true }
      },
      rescue: { x: 84, z: 42, count: 3, guards: 4, enemySlot: 4 }
    },
    objs: [
      { id: 'hero', txt: 'Invoca un héroe en el Altar', chk: function (p) { return (p.h && p.h.length > 0); } },
      { id: 'army', txt: 'Reúne 6 tropas de combate', chk: function (p) { return countMyCombat() >= 6; } },
      { id: 'win', txt: 'Destruye todos los edificios enemigos', chk: function (p) { return !!p.ov && p.ov.team === p.team; } }
    ]
  },
  {
    id: 2, title: '3. La Horda Despierta', map: 2, race: 'o',
    desc: 'Lidera a los orcos frente a una guarnición humana fortificada en las Dunas Rojas.',
    slots: [{ k: 'me', race: 'o', diff: 'n' }, null, null, null, { k: 'ai', race: 'h', diff: 'n' }],
    camp: {
      prepSec: 95,
      playerFort: { blds: ['farm', 'bar'], melee: 2, ranged: 1, extraWorkers: 1 },
      enemyForts: {
        4: { tier: 2, blds: ['bar', 'bar', 'farm', 'farm', 'smith', 'altar'], towers: 3, melee: 4, ranged: 3, cav: 1, sectorGuards: 4, guardCenter: 4, guard: true }
      },
      rescue: { x: 38, z: 84, count: 3, guards: 4, enemySlot: 4 }
    },
    objs: [
      { id: 'tier', txt: 'Mejora tu Fortaleza a nivel 2', chk: function (p) { return (p.tr || 1) >= 2; } },
      { id: 'army', txt: 'Reúne 8 tropas de combate', chk: function (p) { return countMyCombat() >= 8; } },
      { id: 'win', txt: 'Destruye todos los edificios enemigos', chk: function (p) { return !!p.ov && p.ov.team === p.team; } }
    ]
  },
  {
    id: 3, title: '4. Bastión de Ceniza', map: 4, race: 'h',
    desc: 'Asalto final 2 contra 2 contra una ciudadela oscura de dos bases. Coordina y comparte recursos con tu aliado.',
    slots: [{ k: 'me', race: 'h', diff: 'n' }, { k: 'ai', race: 'o', diff: 'n' }, null, null, { k: 'ai', race: 'o', diff: 'd' }, { k: 'ai', race: 'h', diff: 'n' }],
    camp: {
      prepSec: 90,
      playerFort: { blds: ['farm', 'bar'], melee: 3, ranged: 1, extraWorkers: 1 },
      enemyForts: {
        4: { tier: 2, blds: ['bar', 'bar', 'farm', 'farm', 'smith', 'altar'], towers: 3, melee: 4, ranged: 3, cav: 1, sectorGuards: 3, guardCenter: 5, guard: true },
        5: { tier: 2, blds: ['bar', 'farm', 'farm', 'smith'], towers: 3, melee: 4, ranged: 2, sectorGuards: 3, guard: true }
      },
      rescue: { x: 44, z: 88, count: 3, guards: 4, enemySlot: 4 }
    },
    objs: [
      { id: 'hero', txt: 'Lleva un héroe a nivel 2', chk: function (p) { return p.h && p.h.some(function (h) { return h.lv >= 2; }); } },
      { id: 'tier', txt: 'Alcanza nivel 2 de base', chk: function (p) { return (p.tr || 1) >= 2; } },
      { id: 'win', txt: 'Destruye todos los edificios enemigos', chk: function (p) { return !!p.ov && p.ov.team === p.team; } }
    ]
  }
];
function fmtClock(sec) { var s = Math.max(0, Math.ceil(sec || 0)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
function aliveAllies() {
  if (!G || !G.cfg || !G.cfg.players) return [];
  var meTeam = G.teams[G.slot], out = [];
  var p = pst();
  var all = p && p.as ? p.as : null;
  for (var i = 0; i < G.cfg.players.length; i++) {
    if (i === G.slot || !G.cfg.players[i] || G.teams[i] !== meTeam) continue;
    var dead = false;
    if (G.sim && G.sim.pstate) { var ps = G.sim.pstate(i); dead = !!(ps && ps.df); }
    else if (all) { var row = all.find(function (r) { return r && r.s === i; }); if (row && row.df) dead = true; }
    if (!dead) out.push({ slot: i, name: G.names[i] || G.cfg.players[i].name || ('Aliado ' + (i + 1)) });
  }
  return out;
}
function tributeModal() {
  var p = pst(); if (!G || !p || p.df) return;
  var allies = aliveAllies();
  if (!allies.length) { toast('No hay aliados vivos para recibir recursos.'); return; }
  var selSlot = allies[0].slot, gAmt = Math.min(100, p.g | 0), wAmt = Math.min(100, p.w | 0);
  function draw() {
    var pp = pst() || p;
    var opts = allies.map(function (a) { return '<option value="' + a.slot + '"' + (a.slot === selSlot ? ' selected' : '') + '>' + esc(a.name) + '</option>'; }).join('');
    modal('<h2>Enviar recursos a un aliado</h2>' +
      '<p class="note">Solo puedes transferir oro y madera a aliados vivos de tu equipo (tienes ' + (pp.g | 0) + ' oro y ' + (pp.w | 0) + ' madera).</p>' +
      '<label class="f" for="trAlly">Aliado</label>' +
      '<select class="t" id="trAlly">' + opts + '</select>' +
      '<label class="f">Oro a enviar: <b id="trGv" style="color:var(--gold)">' + gAmt + '</b></label>' +
      '<div class="row" style="gap:6px;margin-bottom:8px">' +
        '<button class="btn small" id="trG0">0</button><button class="btn small" id="trG50">+50</button><button class="btn small" id="trG100">+100</button><button class="btn small" id="trG250">+250</button><button class="btn small" id="trGall">Todo</button>' +
      '</div>' +
      '<label class="f">Madera a enviar: <b id="trWv" style="color:var(--wood)">' + wAmt + '</b></label>' +
      '<div class="row" style="gap:6px;margin-bottom:12px">' +
        '<button class="btn small" id="trW0">0</button><button class="btn small" id="trW50">+50</button><button class="btn small" id="trW100">+100</button><button class="btn small" id="trW250">+250</button><button class="btn small" id="trWall">Todo</button>' +
      '</div>' +
      '<div class="row"><button class="btn" id="trCancel">Cancelar</button><button class="btn main" id="trSend">Enviar</button></div>',
      {
        trG0: function () { gAmt = 0; draw(); },
        trG50: function () { gAmt = Math.min(pp.g | 0, gAmt + 50); draw(); },
        trG100: function () { gAmt = Math.min(pp.g | 0, gAmt + 100); draw(); },
        trG250: function () { gAmt = Math.min(pp.g | 0, gAmt + 250); draw(); },
        trGall: function () { gAmt = pp.g | 0; draw(); },
        trW0: function () { wAmt = 0; draw(); },
        trW50: function () { wAmt = Math.min(pp.w | 0, wAmt + 50); draw(); },
        trW100: function () { wAmt = Math.min(pp.w | 0, wAmt + 100); draw(); },
        trW250: function () { wAmt = Math.min(pp.w | 0, wAmt + 250); draw(); },
        trWall: function () { wAmt = pp.w | 0; draw(); },
        trCancel: closeModal,
        trSend: function () {
          var gg = Math.max(0, Math.min(pp.g | 0, gAmt | 0)), ww = Math.max(0, Math.min(pp.w | 0, wAmt | 0));
          if (!gg && !ww) { toast('Elige una cantidad de oro o madera.'); return; }
          send({ c: 'give', to: selSlot, g: gg, w: ww });
          snd('done');
          closeModal();
        }
      });
    if ($('trAlly')) $('trAlly').onchange = function () { selSlot = parseInt(this.value, 10); };
  }
  draw();
}
if ($('bTribute')) $('bTribute').onclick = function () { ac(); tributeModal(); };

function campDoneMap() { try { return JSON.parse(store('gdr-camp') || '{}') || {}; } catch (e) { return {}; } }
function markCampDone(id) { var m = campDoneMap(); m[id] = 1; store('gdr-camp', JSON.stringify(m)); }
function countMyBlds() { if (!G) return 0; var n = 0; G.V.list.forEach(function (e) { if (mine(e) && U[e.k].k === 'bld') n++; }); return n; }
function countMyCombat() { if (!G) return 0; var n = 0; G.V.list.forEach(function (e) { var d = U[e.k]; if (mine(e) && d.k !== 'bld' && d.k !== 'mine' && d.cls !== 'worker') n++; }); return n; }
function startCampaignMission(id) {
  var m = CAMPAIGN[id]; if (!m) return;
  closeModal();
  var players = [];
  for (var i = 0; i < 8; i++) {
    var sl = m.slots[i];
    if (!sl) players.push(null);
    else if (sl.k === 'me') players.push({ race: sl.race, ai: null, name: myNick() });
    else players.push({ race: sl.race, ai: sl.diff, name: (i < 4 ? 'Aliado' : 'Enemigo') + ' (' + D.AI[sl.diff].name + ')' });
  }
  startGame({ mode: 'local', map: m.map, seed: 1000 + id * 733 + (Date.now() & 0xfff), players: players, slot: 0, camp: m.camp, campId: id });
  if (G) { G.camp = id; G.campDone = {}; G.campSig = ''; renderCampHud(); toast(m.title + ': ' + m.desc); }
}
function openCampaignModal() {
  var dm = campDoneMap(), h = '<h2>Campaña</h2><p class="note">Cuatro misiones con bases enemigas fortificadas, tiempo de preparación y prisioneros por rescatar. Tu progreso se guarda en este navegador.</p><div class="campList">', bds = {};
  CAMPAIGN.forEach(function (m) {
    var bid = 'mCamp' + m.id, ok = !!dm[m.id];
    h += '<button type="button" class="campItem" id="' + bid + '"><div><b>' + esc(m.title) + '</b><span>' + esc(m.desc) + ' · ' + esc(D.MAPS[m.map].name) + '</span></div>' + (ok ? '<span class="campBadge">✓ Completada</span>' : '') + '</button>';
    bds[bid] = function () { startCampaignMission(m.id); };
  });
  h += '</div><button class="btn" id="mCampClose">Volver</button>';
  bds.mCampClose = closeModal;
  modal(h, bds);
}
function renderCampHud() {
  var box = $('campHud'); if (!box) return;
  if (!G || G.camp == null) { box.hidden = true; return; }
  var m = CAMPAIGN[G.camp], p = pst(); if (!m || !p) { box.hidden = true; return; }
  var html = '<h4>' + esc(m.title) + '</h4>', changed = false, sig = '';
  if (p.pr > 0) {
    sig += 'P' + p.pr + '|';
    html += '<div class="campObj" style="color:#ffd478"><i>⏳</i><span>Preparación: <b>' + fmtClock(p.pr) + '</b></span></div>';
  } else {
    sig += 'A|';
    html += '<div class="campObj" style="color:#ff9c8a"><i>⚔</i><span>Ataques enemigos activos</span></div>';
  }
  m.objs.forEach(function (o) {
    var ok = !!G.campDone[o.id];
    if (!ok && o.chk(p)) { G.campDone[o.id] = 1; ok = true; changed = true; if (o.id !== 'win') { toast('Objetivo completado: ' + o.txt); snd('done'); } }
    sig += ok ? '1' : '0';
    html += '<div class="campObj' + (ok ? ' done' : '') + '"><i>' + (ok ? '✓' : '○') + '</i><span>' + esc(o.txt) + '</span></div>';
  });
  if (m.camp && m.camp.rescue) {
    var rem = p.rs | 0;
    sig += 'R' + rem;
    html += '<div class="campObj' + (rem === 0 ? ' done' : '') + '"><i>' + (rem === 0 ? '✓' : '🛡') + '</i><span>' + (rem === 0 ? 'Prisioneros rescatados' : 'Prisioneros por rescatar: ' + rem) + '</span></div>';
  }
  if (sig !== G.campSig || changed) { G.campSig = sig; box.innerHTML = html; }
  box.hidden = false;
}
if ($('bCampaign')) $('bCampaign').onclick = function () { ac(); openCampaignModal(); };

var lastDrawCap = 0;
function frame(now) {
  now = now || performance.now();
  if (fpsCap > 0 && lastDrawCap && (now - lastDrawCap) < (1000 / fpsCap) - 1.5) {
    if (R3.isSoftwareGl) setTimeout(function () { frame(performance.now()); }, 8); else requestAnimationFrame(frame);
    return;
  }
  lastDrawCap = now;
  var dt = Math.min(0.1, (now - lastF) / 1000); lastF = now;
  if (!G) {
    if (GAL.open && R3.renderShowcase) {
      if (GAL.spin) GAL.rotY += dt * (GAL.mode === 'single' ? 0.65 : 0.55);
      var list = galFiltered();
      var items = GAL.mode === 'single'
        ? [galCurItem()].filter(Boolean).map(function (it) { return { k: it.k, o: galOwnerFor(it), bld: it.bld }; })
        : list.map(function (it) { return { k: it.k, o: galOwnerFor(it), bld: it.bld }; });
      R3.renderShowcase({
        mode: GAL.mode,
        items: items,
        owner: 0,
        anim: GAL.anim,
        rotY: GAL.rotY,
        camYaw: GAL.camYaw,
        camPitch: GAL.camPitch,
        dist: GAL.dist || galDefaultDist(GAL.mode, list.length),
        overlay: false,
        bg: 0x18120d
      }, now, dt);
      if (GAL.mode === 'grid' && R3.showcaseLabels) drawGalleryLabels(R3.showcaseLabels(W, H));
      else octx.clearRect(0, 0, ov.width, ov.height);
    } else {
      menuT += dt * 0.08; R3.cam.tx = 64 + Math.sin(menuT) * 24; R3.cam.tz = 64 + Math.cos(menuT * 0.78) * 18; R3.cam.d = 32;
      R3.frame({ list: [] }, now, dt, { selSet: {}, me: 0, ally: function () { return false; } }); octx.clearRect(0, 0, ov.width, ov.height);
      if (!$('sMenu').hidden && W >= 900 && R3.renderShowcase && $('menuShow')) {
        if (!GAL.msDrag) {
          GAL.msRotY += dt * 0.62;
          if (GAL.msAuto) { GAL.msTimer += dt; if (GAL.msTimer > 4.2) stepMenuShow(1); }
        }
        var msRect = $('menuShow').getBoundingClientRect();
        var msIt = MS_LIST[GAL.msIdx];
        if (msIt && msRect.width > 120 && msRect.height > 120) {
          var vTop = msRect.top, vH = Math.max(120, msRect.height - 70);
          R3.renderShowcase({
            mode: 'single',
            items: [{ k: msIt.k, o: msIt.o, bld: msIt.bld, span: 2.95 }],
            owner: msIt.o,
            anim: 0,
            rotY: GAL.msRotY,
            camYaw: 0,
            camPitch: 0.3,
            dist: 6.1,
            overlay: true,
            viewport: { x: Math.round(msRect.left), y: Math.round(H - (vTop + vH)), w: Math.round(msRect.width), h: Math.round(vH) }
          }, now, dt);
        }
      }
    }
    if (R3.isSoftwareGl) afterDraw(function () { frame(performance.now()); }); else requestAnimationFrame(frame);
    return;
  }
  // cámara por teclado y bordes
  var sp = R3.cam.d * 1.1 * dt;
  if (keys.ArrowLeft) R3.cam.tx -= sp; if (keys.ArrowRight) R3.cam.tx += sp; if (keys.ArrowUp) R3.cam.tz -= sp; if (keys.ArrowDown) R3.cam.tz += sp;
  if (!isTouch && mouse.in && !drag && document.hasFocus()) { var m = 10; if (mouse.x < m) R3.cam.tx -= sp; if (mouse.x > W - m) R3.cam.tx += sp; if (mouse.y < m) R3.cam.tz -= sp; if (mouse.y > H - m) R3.cam.tz += sp; }
  interp(G.V, now); updateFog(now); applyFog(); prune();
  var p = pst(), bs = myBldSel(), rally = null;
  if (bs && p && p.b[bs.id] && p.b[bs.id].ra) rally = p.b[bs.id].ra;
  R3.frame(G.V, now, dt, { fog: G.fog.on && !(G.V.pst && G.V.pst.df), selSet: G.selSet, me: G.slot, ally: ally, ghost: G.place && G.place.has ? G.place : null, rally: rally });
  drawOverlay(now); gameSounds(now); fpsTick(now);
  if (now - hudT > 200) {
    hudT = now; updateBan(now);
    if (p) {
      $('rGold').textContent = p.g; $('rWood').textContent = p.w; $('rFood').textContent = p.fu + '/' + p.fc; $('rFood').style.color = p.fu >= p.fc ? '#ff8060' : '';
      var tt = p.t | 0; $('tTime').textContent = Math.floor(tt / 60) + ':' + ('0' + tt % 60).slice(-2);
      if ($('bTribute')) $('bTribute').hidden = !(!p.df && aliveAllies().length > 0);
      if ($('graceBan')) {
        if (G.camp == null && p.ml >= 0 && !p.df) {
          $('graceBan').textContent = '⚠ Base principal destruida — reconstruye en ' + fmtClock(p.ml);
          $('graceBan').hidden = false;
        } else {
          $('graceBan').hidden = true;
        }
      }
    }
    buildCard(false); renderInfo(false); renderGroupsBar(); renderCampHud(); drawMini(now);
    if (G.place && G.place.has) G.place.ok = placeOk(G.place.b, G.place.gx, G.place.gz);
  }
  if (R3.isSoftwareGl) afterDraw(function () { frame(performance.now()); }); else requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
document.addEventListener('visibilitychange', function () { lastF = performance.now(); });
})();
