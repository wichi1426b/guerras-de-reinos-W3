/* Guerra de Reinos — motor de simulación (lo ejecuta el anfitrión o la partida local) */
(function (root) {
var D = root.D, N = D.N, U = D.U, DT = D.TICK;

function RNG(seed) { var s = (seed >>> 0) || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function hyp(x, z) { return Math.sqrt(x * x + z * z); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function distRect(x, z, r) { var dx = x < r.x0 ? r.x0 - x : x > r.x1 ? x - r.x1 : 0, dz = z < r.z0 ? r.z0 - z : z > r.z1 ? z - r.z1 : 0; return Math.sqrt(dx * dx + dz * dz); }

/* ====================== MAPA ====================== */
function genMap(id) {
  var M = D.MAPS[id], rng = RNG(M.seed), g = new Uint8Array(N * N), roads = new Float32Array(N * N), bridges = [], i, x, z;
  function put(x, z, v) { if (x < 0 || z < 0 || x >= N || z >= N) return; g[z * N + x] = v; g[(N - 1 - z) * N + (N - 1 - x)] = v; }
  function putRoad(x, z, w) {
    if (x < 0 || z < 0 || x >= N || z >= N) return;
    var c = z * N + x, m = (N - 1 - z) * N + (N - 1 - x);
    if (w > roads[c]) roads[c] = w;
    if (w > roads[m]) roads[m] = w;
  }
  function disc(cx, cz, r, v, rag) { var R = Math.ceil(r); for (var dz = -R; dz <= R; dz++) for (var dx = -R; dx <= R; dx++) { var lim = r * r; if (rag) lim -= rng() * r * 1.6; if (dx * dx + dz * dz <= lim) put(cx + dx, cz + dz, v); } }
  function rect(x0, z0, w, h, v) { for (var zz = z0; zz < z0 + h; zz++) for (var xx = x0; xx < x0 + w; xx++) put(xx, zz, v); }
  for (i = 0; i < N; i++) for (var b = 0; b < 3; b++) { put(i, b, 3); put(b, i, 3); }
  M.forests.forEach(function (f) { disc(f.x, f.z, f.r, 3, 1); });
  M.water.forEach(function (w) { disc(w.x, w.z, w.r, 1, 0); });
  M.rocks.forEach(function (r) { disc(r.x, r.z, r.r, 2, 1); });
  if (M.river) {
    var amp = M.river.waveAmp || 0, frq = M.river.waveFreq || 0.055;
    var rMid = (M.river.z0 + M.river.z1) / 2, rHalf = (M.river.z1 - M.river.z0) / 2;
    for (x = 0; x < N; x++) {
      var gap = M.river.gaps.some(function (q) { return x >= q[0] && x <= q[1]; });
      var off = amp ? Math.sin((x - (N - 1) / 2) * frq) * amp : 0;
      var rz0 = Math.round(rMid - rHalf + off), rz1 = Math.round(rMid + rHalf + off);
      if (!gap) {
        for (z = rz0; z <= rz1; z++) put(x, z, 1);
      } else {
        for (z = rz0 - 1; z <= rz1 + 1; z++) putRoad(x, z, 0.92);
      }
    }
    if (M.river.bridges) {
      M.river.gaps.forEach(function (q) {
        var cx = (q[0] + q[1] + 1) / 2;
        var off = amp ? Math.sin((cx - (N - 1) / 2) * frq) * amp : 0;
        var cz = rMid + off + 0.5;
        var span = (M.river.z1 - M.river.z0) + 3.2;
        var w = (q[1] - q[0]) + 1.2;
        bridges.push({ x: cx, z: cz, w: w, len: span, dir: 'z' });
      });
    }
  }
  if (M.ridge) for (x = 26; x <= 101; x++) for (z = 0; z < N; z++) {
    if (Math.abs(x + z - 127) > 1) continue;
    var gp = M.ridge.gaps.some(function (q) { return x >= q[0] && x <= q[1]; });
    if (!gp) put(x, z, 2); else putRoad(x, z, 0.9);
  }
  if (M.roads) {
    M.roads.forEach(function (poly) {
      for (var k = 0; k < poly.length - 1; k++) {
        var p0 = poly[k], p1 = poly[k + 1], dx = p1[0] - p0[0], dz = p1[1] - p0[1];
        var steps = Math.max(1, Math.ceil(hyp(dx, dz) * 1.5));
        for (var s = 0; s <= steps; s++) {
          var t = s / steps, rx = p0[0] + dx * t, rz = p0[1] + dz * t;
          var ix = Math.round(rx), iz = Math.round(rz);
          for (var ox = -2; ox <= 2; ox++) for (var oz = -2; oz <= 2; oz++) {
            var d = Math.hypot(rx - (ix + ox), rz - (iz + oz));
            if (d <= 2.35) {
              var inten = clamp(1 - d / 2.35, 0, 1);
              putRoad(ix + ox, iz + oz, inten * inten * 0.95 + 0.08 * inten);
            }
          }
        }
      }
    });
  }
  var starts = [], mines = [];
  M.starts.forEach(function (s) {
    disc(s.x, s.z, 11, 0, 0);
    var px = s.md[1], pz = s.md[0];
    disc(s.x - s.md[0] * 0 + px * 11 + s.md[0] * 2, s.z + pz * 11 + s.md[1] * 2, 3.6, 3, 1);
    disc(s.x - px * 11 + s.md[0] * 2, s.z - pz * 11 + s.md[1] * 2, 3.6, 3, 1);
    var gx = s.md[0] < 0 ? s.x - 9 : s.md[0] > 0 ? s.x + 6 : s.x - 1, gz = s.md[1] < 0 ? s.z - 9 : s.md[1] > 0 ? s.z + 6 : s.z - 1;
    rect(gx - 1, gz - 1, 5, 5, 0); rect(s.x - 3, s.z - 3, 6, 6, 0);
    starts.push({ x: s.x, z: s.z, mine: { gx: gx, gz: gz } });
  });
  M.starts.forEach(function (s, k) { var a = starts[k]; starts.push({ x: N - a.x, z: N - a.z, mine: { gx: N - a.mine.gx - 3, gz: N - a.mine.gz - 3 } }); });
  starts.forEach(function (s) { mines.push({ gx: s.mine.gx, gz: s.mine.gz, gold: 12500 }); });
  M.exp.forEach(function (e) { disc(e.x, e.z, 5, 0, 0); mines.push({ gx: e.x - 1, gz: e.z - 1, gold: 8000 }); mines.push({ gx: N - e.x - 2, gz: N - e.z - 2, gold: 8000 }); });
  if (M.camps) M.camps.forEach(function (c) { disc(c.x, c.z, 3.2, 0, 0); });
  if (M.shops) M.shops.forEach(function (sh) { disc(sh.x, sh.z, 3.8, 0, 0); });
  // Estructuras de pueblos desiertos, plazas, fuentes y fortalezas/castillos vacíos en los mismos mapas
  var landmarks = [], noRock = new Uint8Array(N * N);
  function wallRect(x0, z0, x1, z1) {
    for (var zz = z0; zz <= z1; zz++) for (var xx = x0; xx <= x1; xx++) {
      if (xx >= 0 && zz >= 0 && xx < N && zz < N) { var ci = zz * N + xx; g[ci] = 2; noRock[ci] = 1; }
    }
  }
  function paveRect(x0, z0, x1, z1, inten) {
    for (var zz = z0; zz <= z1; zz++) for (var xx = x0; xx <= x1; xx++) {
      if (xx >= 0 && zz >= 0 && xx < N && zz < N) { var ci = zz * N + xx; g[ci] = 0; noRock[ci] = 0; roads[ci] = Math.max(roads[ci], inten); }
    }
  }
  if (id === 0) {
    // Valle del Bosque: pueblo antiguo con plaza empedrada, fuente y casitas alrededor
    disc(64, 64, 8.5, 0, 0);
    for (z = 56; z <= 72; z++) for (x = 56; x <= 72; x++) {
      var ld = hyp(x - 64, z - 64);
      if (ld < 7.2) { g[z * N + x] = 0; roads[z * N + x] = Math.max(roads[z * N + x], ld < 5.5 ? 0.94 : 0.65); }
    }
    landmarks.push({ kind: 'village', x: 64, z: 64, r: 7 });
  } else if (id === 1) {
    // Tundra Helada: fortaleza / castillo vacío con murallas y puertas amplias
    for (z = 52; z <= 76; z++) for (x = 52; x <= 76; x++) {
      var ld1 = hyp(x - 64, z - 64);
      if (ld1 < 11) { g[z * N + x] = 0; roads[z * N + x] = Math.max(roads[z * N + x], ld1 < 8 ? 0.85 : 0.45); }
    }
    landmarks.push({ kind: 'castle', x: 64, z: 64, r: 9.5 });
  } else if (id === 2) {
    // Dunas Rojas: aldea desierta con arcos, pozo-fuente y casas de adobe
    for (z = 55; z <= 73; z++) for (x = 55; x <= 73; x++) {
      var ld2 = hyp(x - 64, z - 64);
      if (ld2 < 8.5) { g[z * N + x] = 0; roads[z * N + x] = Math.max(roads[z * N + x], ld2 < 6 ? 0.92 : 0.55); }
    }
    landmarks.push({ kind: 'desertTown', x: 64, z: 64, r: 7.5 });
  } else if (id === 3) {
    // Bosque del Crepúsculo: plaza ritual y ruinas de castillo con fuente rúnica
    for (z = 54; z <= 74; z++) for (x = 54; x <= 74; x++) {
      var ld3 = hyp(x - 64, z - 64);
      if (ld3 < 9) { g[z * N + x] = 0; roads[z * N + x] = Math.max(roads[z * N + x], ld3 < 6.5 ? 0.88 : 0.5); }
    }
    landmarks.push({ kind: 'ruinKeep', x: 64, z: 64, r: 8.5 });
  } else if (id === 4) {
    // Garganta de Basalto: ciudadela amurallada de obsidiana en el paso central
    for (z = 52; z <= 76; z++) for (x = 52; x <= 76; x++) {
      var ld4 = hyp(x - 64, z - 64);
      if (ld4 < 10.5) { g[z * N + x] = 0; roads[z * N + x] = Math.max(roads[z * N + x], ld4 < 7.5 ? 0.82 : 0.48); }
    }
    landmarks.push({ kind: 'castle', x: 64, z: 64, r: 9.5, dark: true });
  } else if (id === 5) {
    // Ciudadela Real: enorme ciudad medieval amurallada (48x48 casillas: x=40..87, z=40..87)
    // 1. Limpiar y pavimentar todo el interior + accesos exteriores
    paveRect(36, 36, 91, 91, 0.35);
    paveRect(40, 40, 87, 87, 0.72);
    // Gran plaza central y avenidas en cruz de 8 casillas de ancho
    paveRect(56, 56, 71, 71, 0.96);
    paveRect(60, 34, 67, 93, 0.92);
    paveRect(34, 60, 93, 67, 0.92);
    // 2. Murallas exteriores sólidas (g=2, noRock=1) dejando 4 puertas monumentales abiertas de 8 casillas
    wallRect(40, 40, 59, 41); wallRect(68, 40, 87, 41); // Norte
    wallRect(40, 86, 59, 87); wallRect(68, 86, 87, 87); // Sur
    wallRect(40, 40, 41, 59); wallRect(40, 68, 41, 87); // Oeste
    wallRect(86, 40, 87, 59); wallRect(86, 68, 87, 87); // Este
    // 3. Cuatro grandes edificios emblemáticos (catedral, fortaleza, gran salón de mercado, academia arcana)
    var majorBlds = [
      { kind: 'cathedral', x0: 45, z0: 45, x1: 54, z1: 52 },
      { kind: 'keep',      x0: 74, z0: 45, x1: 82, z1: 52 },
      { kind: 'guildhall', x0: 45, z0: 75, x1: 54, z1: 82 },
      { kind: 'academy',   x0: 74, z0: 75, x1: 82, z1: 82 }
    ];
    majorBlds.forEach(function (b) { wallRect(b.x0, b.z0, b.x1, b.z1); });
    // 4. Casas pequeñas, tiendas y viviendas urbanas dejando calles amplias alrededor de cada manzana
    var smallHouses = [
      // Cuadrante NO
      { x0: 45, z0: 55, x1: 47, z1: 57, roof: 0x8b3a2e, wall: 0xd8cab0 },
      { x0: 50, z0: 55, x1: 52, z1: 57, roof: 0x3b5878, wall: 0xd2c4aa },
      { x0: 56, z0: 45, x1: 58, z1: 47, roof: 0x7c5334, wall: 0xccbca0 },
      { x0: 56, z0: 50, x1: 58, z1: 52, roof: 0x8e4a32, wall: 0xd6c8ae },
      // Cuadrante NE
      { x0: 70, z0: 45, x1: 72, z1: 47, roof: 0x365272, wall: 0xd8ccb4 },
      { x0: 70, z0: 50, x1: 72, z1: 52, roof: 0x8a3f2f, wall: 0xcec0a4 },
      { x0: 75, z0: 55, x1: 77, z1: 57, roof: 0x785032, wall: 0xd4c6ab },
      { x0: 80, z0: 55, x1: 82, z1: 57, roof: 0x3d5c78, wall: 0xd8cab0 },
      // Cuadrante SO
      { x0: 45, z0: 70, x1: 47, z1: 72, roof: 0x3d5c78, wall: 0xd4c6ab },
      { x0: 50, z0: 70, x1: 52, z1: 72, roof: 0x8a3c2f, wall: 0xd8cab0 },
      { x0: 56, z0: 75, x1: 58, z1: 77, roof: 0x7a5134, wall: 0xcec0a4 },
      { x0: 56, z0: 80, x1: 58, z1: 82, roof: 0x8d4c32, wall: 0xd6c8ae },
      // Cuadrante SE
      { x0: 70, z0: 75, x1: 72, z1: 77, roof: 0x8b3a2e, wall: 0xd6c8ae },
      { x0: 70, z0: 80, x1: 72, z1: 82, roof: 0x385574, wall: 0xd2c4aa },
      { x0: 75, z0: 70, x1: 77, z1: 72, roof: 0x7c5334, wall: 0xd8ccb4 },
      { x0: 80, z0: 70, x1: 82, z1: 72, roof: 0x8a4230, wall: 0xd0c2a8 }
    ];
    smallHouses.forEach(function (h) { wallRect(h.x0, h.z0, h.x1, h.z1); });
    // Fuente central monumental (sólida de 2x2 para no atravesar el agua)
    wallRect(63, 63, 64, 64);
    landmarks.push({ kind: 'citadelCity', x: 64, z: 64, r: 24, major: majorBlds, houses: smallHouses });
  }
  // Ensure roads don't bleed into solid water tiles except inside bridge gaps
  for (z = 0; z < N; z++) for (x = 0; x < N; x++) if (g[z * N + x] === 1 || g[z * N + x] === 2) roads[z * N + x] = 0;
  var trees = [], treeAt = new Int32Array(N * N).fill(-1);
  for (z = 0; z < N; z++) for (x = 0; x < N; x++) if (g[z * N + x] === 3) { treeAt[z * N + x] = trees.length; trees.push({ x: x + 0.5, z: z + 0.5, w: 50 }); }
  return { id: id, def: M, theme: M.theme, g: g, roads: roads, bridges: bridges, landmarks: landmarks, noRock: noRock, trees: trees, treeAt: treeAt, starts: starts, mines: mines };
}

/* ====================== MOTOR ====================== */
function Sim(cfg) {
  var S = this, M = genMap(cfg.map), g = M.g, trees = M.trees, treeAt = M.treeAt;
  var rnd = RNG(cfg.seed || 99);
  var occ = new Int32Array(N * N);
  var ents = [], byId = new Map(), nextId = 1, t = 0, tick = 0, fx = [], projs = [], aoes = [], treesDirty = true, over = null;
  var P = [];
  S.mk = mk; S.placeBuilding = function (k, o, gx, gz) { return placeBuilding(k, o, gx, gz, true); }; S.M = M; S.byId = byId; S.ents = ents; S.P = P; S.fxOut = fx;

  /* ---------- utilidades de casillas ---------- */
  function inB(cx, cz) { return cx >= 0 && cz >= 0 && cx < N && cz < N; }
  function blockedC(cx, cz) { if (!inB(cx, cz)) return true; var c = cz * N + cx; return g[c] !== 0 || occ[c] !== 0; }
  function blockedAt(x, z) { return blockedC(Math.floor(x), Math.floor(z)); }
  function rectOf(e) { if (e.d.k === 'bld' || e.d.k === 'mine') return e.rect || (e.rect = { x0: e.gx, z0: e.gz, x1: e.gx + e.d.sz, z1: e.gz + e.d.sz }); return null; }
  function isEnemy(a, b) { if (a.o === 9) return b.o < 8 && !!P[b.o]; if (b.o === 9) return a.o < 8 && !!P[a.o]; return a.o < 8 && b.o < 8 && P[a.o] && P[b.o] && P[a.o].team !== P[b.o].team; }
  function isAlly(a, b) { return a.o < 8 && b.o < 8 && P[a.o] && P[b.o] && P[a.o].team === P[b.o].team; }
  function isBld(e) { return e.d.k === 'bld' || e.d.k === 'mine'; }
  function edgeDist(a, b) { if (isBld(b)) return distRect(a.x, a.z, rectOf(b)) - (isBld(a) ? 0 : a.d.r); return hyp(a.x - b.x, a.z - b.z) - (isBld(a) ? a.d.r : a.d.r) - b.d.r; }
  function msg(o, s, x, z) { var p = P[o]; if (!p) return; p.mseq++; p.msgs.push({ i: p.mseq, s: s, x: x, z: z }); if (p.msgs.length > 8) p.msgs.shift(); }
  function msgAll(s) { for (var i = 0; i < 8; i++) if (P[i]) msg(i, s); }

  var campCfg = cfg.camp || null, isCamp = !!campCfg;
  var prepLeft = campCfg && campCfg.prepSec ? campCfg.prepSec : 0;
  var rescueGroups = [];
  /* ---------- jugadores ---------- */
  for (var s = 0; s < 8; s++) {
    var pc = cfg.players[s];
    if (!pc) { P.push(null); continue; }
    var race = pc.race === 'r' ? (rnd() < 0.5 ? 'h' : 'o') : pc.race;
    P.push({ slot: s, team: s < 4 ? 0 : 1, race: race, ai: pc.ai || null, name: pc.name || D.COLNAMES[s], gold: D.START.gold, wood: D.START.wood, fu: 0, fc: 0,
      up: { melee: 0, ranged: 0, armor: 0 }, resq: {}, heroes: [], defeated: false, mainLostT: -1, msgs: [], mseq: 0, lastAlert: -99, ack: 0,
      rep: { g: 0, w: 0 }, st: { trained: 0, kills: 0, lost: 0, gold: 0, wood: 0, built: 0 }, aiS: { wave: 0, thr: 0, attacking: false, next: s * 0.13, lastOrd: 0, heroPick: 0 } });
  }

  /* ---------- entidades ---------- */
  function mk(k, o, x, z) {
    var d = U[k], e = { id: nextId++, k: k, d: d, o: o, x: x, z: z, f: 0, hp: d.hp, mhp: d.hp, mp: 0, mmp: 0, cd: 0, order: null, path: null, pi: 0, goal: null,
      anim: 0, animT: 0, hidden: false, carry: 0, ctype: '', alive: true, air: !!d.air, aArm: 0, aDmg: 0, aMp: 0, shieldT: 0, life: d.life || 0, acq: 0, needPath: false, prx: x, prz: z, stT: 0, stuck: 0, oq: null, stn: 0 };
    if (e.air) e.y = 3.5;
    ents.push(e); byId.set(e.id, e); return e;
  }
  function placeBuilding(k, o, gx, gz, done) {
    var d = U[k], e = mk(k, o, gx + d.sz / 2, gz + d.sz / 2);
    e.gx = gx; e.gz = gz; e.tier = 1; e.xarm = 0; e.done = !!done; e.prog = done ? 1 : 0; e.queue = []; e.rally = null; e.bcount = 0;
    if (!done) e.hp = Math.max(1, Math.round(d.hp * 0.1));
    for (var zz = gz; zz < gz + d.sz; zz++) for (var xx = gx; xx < gx + d.sz; xx++) occ[zz * N + xx] = e.id;
    return e;
  }
  function canPlace(k, gx, gz, margin) { return canPlaceSz(U[k].sz, gx, gz, margin); }
  function canPlaceSz(sz, gx, gz, margin) {
    var m = margin || 0;
    for (var zz = gz - m; zz < gz + sz + m; zz++) for (var xx = gx - m; xx < gx + sz + m; xx++) {
      if (!inB(xx, zz)) return false; var c = zz * N + xx; if (g[c] !== 0 || occ[c] !== 0) return false;
    }
    return true;
  }
  S.canPlace = canPlace;
  function pushOut(b) {
    var r = rectOf(b);
    ents.forEach(function (u) {
      if (!u.alive || isBld(u) || u.air || u.hidden) return;
      if (u.x >= r.x0 - 0.2 && u.x <= r.x1 + 0.2 && u.z >= r.z0 - 0.2 && u.z <= r.z1 + 0.2) { var c = freeNear(u.x, u.z, 8); if (c) { u.x = c[0]; u.z = c[1]; u.path = null; } }
    });
  }
  function freeNear(x, z, maxR) {
    var cx = Math.floor(x), cz = Math.floor(z);
    if (!blockedC(cx, cz)) return [cx + 0.5, cz + 0.5];
    for (var r = 1; r <= maxR; r++) {
      var best = null, bd = 1e9;
      for (var dz = -r; dz <= r; dz++) for (var dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
        if (!blockedC(cx + dx, cz + dz)) { var dd = dx * dx + dz * dz; if (dd < bd) { bd = dd; best = [cx + dx + 0.5, cz + dz + 0.5]; } }
      }
      if (best) return best;
    }
    return null;
  }
  function itemSum(e, key) { var s = 0; if (!e.hero) return 0; e.hero.items.forEach(function (it) { if (it && D.IT[it][key]) s += D.IT[it][key]; }); return s; }
  function heroMax(e) {
    var d = e.d, lv = e.hero.lv, nh = d.hp + d.hpL * (lv - 1) + itemSum(e, 'hp'), nm = d.mp + d.mpL * (lv - 1);
    if (e.mhp) e.hp = e.hp * nh / e.mhp; else e.hp = nh;
    if (e.mmp) e.mp = e.mp * nm / e.mmp; else e.mp = nm;
    e.mhp = nh; e.mmp = nm;
  }
  function armorOf(e) {
    var a = e.d.arm || 0;
    if ((e.d.k === 'unit' || e.d.k === 'sum') && P[e.o]) a += 2 * P[e.o].up.armor;
    if (e.xarm) a += e.xarm;
    if (e.hero) a += itemSum(e, 'arm');
    return a + e.aArm;
  }
  function dmgBonus(e) {
    var b = 0, p = P[e.o];
    if (e.d.k === 'unit' && p) { if (e.d.cls === 'melee') b += 2 * p.up.melee; else if (e.d.cls === 'ranged') b += 2 * p.up.ranged; }
    if (e.hero) b += itemSum(e, 'dmg') + e.d.dmgL * (e.hero.lv - 1);
    return b;
  }
  function speedOf(e) { var s = e.d.spd; if (e.hero) s += itemSum(e, 'spd'); if (e.slowT > 0) s *= 0.5; return s; }
  function allStats() {
    return P.map(function (q) {
      if (!q) return null; var lv = 0, hn = 0, army = 0; q.heroes.forEach(function (h) { lv = Math.max(lv, h.hero.lv); hn++; });
      var s = q.st, mil = s.kills * 12 + s.trained * 3, eco = Math.round((s.gold + s.wood) / 10), bl = s.built * 8;
      return { s: q.slot, n: q.name, tm: q.team, r: q.race, ai: q.ai ? 1 : 0, df: q.defeated ? 1 : 0, tr: s.trained, k: s.kills, l: s.lost, g: s.gold, w: s.wood, b: s.built, hl: lv, sc: mil + eco + bl + lv * 20 };
    });
  }
  S.stats = function (e) { return { arm: Math.round(armorOf(e) * 10) / 10, dmin: Math.round(e.d.dmg ? e.d.dmg[0] + dmgBonus(e) : 0), dmax: Math.round(e.d.dmg ? e.d.dmg[1] + dmgBonus(e) : 0) }; };
  function learned(e, a) { if (!e.hero) return false; var ab = D.AB[a]; return e.d.ab.indexOf(a) >= 0 && e.hero.lv >= ab.lv; }

  /* ---------- tabla espacial ---------- */
  var HC = 4, HN = N / HC, hash = []; for (var hi = 0; hi < HN * HN; hi++) hash.push([]);
  function rebuildHash() {
    for (var i = 0; i < hash.length; i++) hash[i].length = 0;
    for (i = 0; i < ents.length; i++) { var e = ents[i]; if (!e.alive || isBld(e) || e.hidden) continue; var hx = clamp(Math.floor(e.x / HC), 0, HN - 1), hz = clamp(Math.floor(e.z / HC), 0, HN - 1); hash[hz * HN + hx].push(e); }
  }
  function near(x, z, r, fn) {
    var x0 = clamp(Math.floor((x - r) / HC), 0, HN - 1), x1 = clamp(Math.floor((x + r) / HC), 0, HN - 1), z0 = clamp(Math.floor((z - r) / HC), 0, HN - 1), z1 = clamp(Math.floor((z + r) / HC), 0, HN - 1);
    for (var hz = z0; hz <= z1; hz++) for (var hx = x0; hx <= x1; hx++) { var b = hash[hz * HN + hx]; for (var i = 0; i < b.length; i++) fn(b[i]); }
  }
  var blds = [];

  /* ---------- búsqueda de caminos (A*) ---------- */
  var GS = N * N, gsc = new Float32Array(GS), came = new Int32Array(GS), seen = new Uint32Array(GS), shut = new Uint32Array(GS), gen = 0;
  var hp_ = new Int32Array(GS), hf = new Float32Array(GS), hn = 0;
  function hpush(n, f) { var i = hn++; while (i > 0) { var p = (i - 1) >> 1; if (hf[p] <= f) break; hp_[i] = hp_[p]; hf[i] = hf[p]; i = p; } hp_[i] = n; hf[i] = f; }
  function hpop() { var top = hp_[0], ln = hp_[--hn], lf = hf[hn], i = 0; for (;;) { var l = 2 * i + 1; if (l >= hn) break; var r = l + 1, c = (r < hn && hf[r] < hf[l]) ? r : l; if (hf[c] >= lf) break; hp_[i] = hp_[c]; hf[i] = hf[c]; i = c; } if (hn > 0) { hp_[i] = ln; hf[i] = lf; } return top; }
  var NB = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];
  var pathBudget = 0;
  function astar(sx, sz, goal, maxExp) {
    gen++; if (gen > 4e9) { gen = 1; seen.fill(0); shut.fill(0); }
    var s0 = clamp(Math.floor(sz), 0, N - 1) * N + clamp(Math.floor(sx), 0, N - 1), gx = goal.x, gz = goal.z, rect = goal.rect, reach = goal.reach + 0.75;
    function h(c) { var x = (c % N) + 0.5, z = ((c / N) | 0) + 0.5, dx = Math.abs(x - gx), dz = Math.abs(z - gz); return (dx > dz ? dx + 0.4142 * dz : dz + 0.4142 * dx); }
    function ok(c) { var x = (c % N) + 0.5, z = ((c / N) | 0) + 0.5; return rect ? distRect(x, z, rect) <= reach : hyp(x - gx, z - gz) <= reach; }
    hn = 0; seen[s0] = gen; gsc[s0] = 0; came[s0] = -1; hpush(s0, h(s0));
    var best = s0, bh = h(s0), exp = 0, found = -1;
    while (hn > 0 && exp < maxExp) {
      var c = hpop(); if (shut[c] === gen) continue; shut[c] = gen; exp++;
      if (ok(c)) { found = c; break; }
      var hc = h(c); if (hc < bh) { bh = hc; best = c; }
      var cx = c % N, cz = (c / N) | 0;
      for (var k = 0; k < 8; k++) {
        var nx = cx + NB[k][0], nz = cz + NB[k][1];
        if (blockedC(nx, nz)) continue;
        if (k >= 4 && (blockedC(cx + NB[k][0], cz) || blockedC(cx, cz + NB[k][1]))) continue;
        var n = nz * N + nx; if (shut[n] === gen) continue;
        var ng = gsc[c] + NB[k][2];
        if (seen[n] !== gen || ng < gsc[n]) { seen[n] = gen; gsc[n] = ng; came[n] = c; hpush(n, ng + h(n)); }
      }
    }
    pathBudget -= exp;
    var end = found >= 0 ? found : best, cells = [];
    for (var q = end; q !== -1 && q !== s0; q = came[q]) cells.push(q);
    cells.reverse();
    return { cells: cells, full: found >= 0 };
  }
  function los(x0, z0, x1, z1) {
    var dx = x1 - x0, dz = z1 - z0, d = hyp(dx, dz), n = Math.ceil(d / 0.3);
    for (var i = 1; i <= n; i++) { var x = x0 + dx * i / n, z = z0 + dz * i / n; if (blockedAt(x, z) || blockedAt(x + 0.3, z) || blockedAt(x - 0.3, z) || blockedAt(x, z + 0.3) || blockedAt(x, z - 0.3)) return false; }
    return true;
  }
  function buildPath(e) {
    var G = e.goal, r = astar(e.x, e.z, G, 5000), pts = r.cells.map(function (c) { return [(c % N) + 0.5, ((c / N) | 0) + 0.5]; });
    if (r.full && !G.rect && pts.length && !blockedAt(G.x, G.z)) pts[pts.length - 1] = [G.x, G.z];
    if (!pts.length && !G.rect && !blockedAt(G.x, G.z) && los(e.x, e.z, G.x, G.z)) pts = [[G.x, G.z]];
    var out = [], cx = e.x, cz = e.z, i = 0;
    while (i < pts.length) { var j = Math.min(pts.length - 1, i + 12); while (j > i && !los(cx, cz, pts[j][0], pts[j][1])) j--; out.push(pts[j]); cx = pts[j][0]; cz = pts[j][1]; i = j + 1; }
    e.path = out; e.pi = 0; e.partial = !r.full; e.needPath = false;
  }

  /* ---------- movimiento ---------- */
  function setGoal(e, x, z, rect, reach) {
    var G = e.goal;
    var tol = rect ? 0.01 : (reach > 0.5 ? 2.0 : 0.6);
    if (G && G.rect === rect && Math.abs(G.x - x) < tol && Math.abs(G.z - z) < tol && (e.path || e.air || e.needPath)) { G.x = x; G.z = z; G.reach = reach || 0.2; return; }
    e.goal = { x: x, z: z, rect: rect || null, reach: reach || 0.2 };
    e.path = null; e.needPath = !e.air; e.stuck = 0; e.stT = t; e.prx = e.x; e.prz = e.z;
  }
  function goalDist(e) { var G = e.goal; return G.rect ? distRect(e.x, e.z, G.rect) - e.d.r : hyp(e.x - G.x, e.z - G.z); }
  function tryMove(e, nx, nz) {
    if (e.air) { e.x = clamp(nx, 1, N - 1); e.z = clamp(nz, 1, N - 1); return; }
    if (!blockedAt(nx, nz)) { e.x = nx; e.z = nz; return; }
    if (!blockedAt(nx, e.z)) { e.x = nx; return; }
    if (!blockedAt(e.x, nz)) { e.z = nz; }
  }
  // 1 = llegó, 0 = en camino, 2 = no puede acercarse más
  function stepMove(e) {
    var G = e.goal; if (!G) return 1;
    if (goalDist(e) <= G.reach) { e.path = null; return 1; }
    var tx, tz;
    if (e.air) {
      if (G.rect) { tx = clamp(e.x, G.rect.x0, G.rect.x1); tz = clamp(e.z, G.rect.z0, G.rect.z1); } else { tx = G.x; tz = G.z; }
    } else {
      if (e.needPath || !e.path) { e.needPath = true; return 0; }
      if (e.pi >= e.path.length) { e.path = null; return e.partial ? 2 : (goalDist(e) <= G.reach + 1.2 ? 1 : (e.needPath = true, 0)); }
      tx = e.path[e.pi][0]; tz = e.path[e.pi][1];
    }
    var dx = tx - e.x, dz = tz - e.z, d = hyp(dx, dz), sp = speedOf(e) * DT;
    if (d > 0.001) e.f = Math.atan2(dx, dz);
    if (d <= sp) { tryMove(e, tx, tz); if (!e.air) e.pi++; } else tryMove(e, e.x + dx / d * sp, e.z + dz / d * sp);
    e.anim = 1;
    if (t - e.stT >= 1) {
      var moved = hyp(e.x - e.prx, e.z - e.prz);
      if (moved < 0.25) { e.stuck++; if (e.stuck >= 4) { e.path = null; return 2; } if (!e.air) e.needPath = true; } else e.stuck = 0;
      e.stT = t; e.prx = e.x; e.prz = e.z;
    }
    return 0;
  }
  function stopMove(e) { e.path = null; e.goal = null; e.needPath = false; }
  function separate() {
    for (var i = 0; i < ents.length; i++) {
      var a = ents[i]; if (!a.alive || isBld(a) || a.hidden) continue;
      near(a.x, a.z, 1.4, function (b) {
        if (b === a || b.id < a.id || b.air !== a.air || b.hidden) return;
        var dx = b.x - a.x, dz = b.z - a.z, d = hyp(dx, dz), min = a.d.r + b.d.r;
        if (d >= min) return;
        if (d < 0.001) { dx = (a.id % 7) - 3 || 1; dz = (b.id % 5) - 2 || 1; d = hyp(dx, dz); }
        var ov = (min - d) * 0.5, ux = dx / d, uz = dz / d;
        var am = a.goal ? 0.3 : 1, bm = b.goal ? 0.3 : 1, tot = am + bm;
        if (a.order && a.order.t === 'construct') am = 0.05; if (b.order && b.order.t === 'construct') bm = 0.05; tot = am + bm;
        tryMove(a, a.x - ux * ov * 2 * am / tot * 0.7, a.z - uz * ov * 2 * am / tot * 0.7);
        tryMove(b, b.x + ux * ov * 2 * bm / tot * 0.7, b.z + uz * ov * 2 * bm / tot * 0.7);
      });
    }
  }

  /* ---------- combate ---------- */
  function canHit(a, b) {
    if (!b || !b.alive || b.hidden || b.d.k === 'mine' || !a.d.dmg) return false;
    if (b.air) return !!a.d.hitAir;
    return true;
  }
  function acquire(e, range) {
    var best = null, bs = 1e9;
    if (e.d.siege) { for (var si = 0; si < blds.length; si++) { var sb = blds[si]; if (!sb.alive || sb.d.k !== 'bld' || !isEnemy(e, sb)) continue; var sd = edgeDist(e, sb); if (sd <= range && sd < bs) { bs = sd; best = sb; } } if (best) return best; bs = 1e9; }
    near(e.x, e.z, range + 1, function (b) {
      if (!isEnemy(e, b) || !canHit(e, b)) return;
      var d = edgeDist(e, b); if (d > range) return;
      var sc = d + (b.d.cls === 'worker' ? 2 : 0); if (sc < bs) { bs = sc; best = b; }
    });
    if (!best) for (var i = 0; i < blds.length; i++) {
      var b = blds[i]; if (!b.alive || !isEnemy(e, b)) continue; var d = edgeDist(e, b); if (d <= range && d + 4 < bs) { bs = d + 4; best = b; }
    }
    return best;
  }
  function armorMul(a) { return a >= 0 ? 1 - (0.06 * a) / (1 + 0.06 * a) : 2 - Math.pow(0.94, -a); }
  function damage(b, amt, src, spell) {
    if (!b.alive || b.d.k === 'mine') return;
    if (b.shieldT > 0) return;
    if (!spell && b.hero && learned(b, 'evade') && rnd() < 0.2) { fx.push([14, b.id, 4, 0, 0]); return; }
    if (b.curseT > 0) amt *= 1.3;
    if (!spell) amt *= armorMul(armorOf(b));
    b.hp -= amt;
    var p = P[b.o];
    if (p && src && src.o !== b.o && t - p.lastAlert > 20) { p.lastAlert = t; msg(b.o, '¡Te están atacando!', b.x, b.z); }
    if (b.hp <= 0) { kill(b, src); return; }
    if (src && !isBld(b) && !b.order && b.stn !== 2 && b.d.sight && b.d.cls !== 'worker' && !isBld(src) && canHit(b, src) && isEnemy(b, src)) setOrder(b, { t: 'attack', tid: src.id, auto: 1, ox: b.x, oz: b.z });
  }
  function doAttack(a, b) {
    var d = a.d, amt = d.dmg[0] + rnd() * (d.dmg[1] - d.dmg[0]) + dmgBonus(a);
    amt *= 1 + a.aDmg;
    if (d.atk && b.d.at) amt *= D.DMG[d.atk][b.d.at];
    if (isBld(b) && d.vsB) amt *= d.vsB;
    if (a.hero && learned(a, 'crit') && rnd() < 0.2) { amt *= 2.5; fx.push([11, a.id, 0, 0, 0]); }
    if (d.rage) amt *= 1 + 0.7 * (1 - clamp(a.hp / a.mhp, 0, 1));
    if (a.hero && learned(a, 'drain')) { a.hp = Math.min(a.mhp, a.hp + amt * 0.2); }
    a.cd = d.cd * (a.slowT > 0 ? 1.5 : 1); a.anim = 2; a.animT = 0.45;
    a.f = Math.atan2(b.x - a.x, b.z - a.z);
    if (d.proj) { var dist = hyp(b.x - a.x, b.z - a.z); projs.push({ src: a, tid: b.id, amt: amt, left: dist / (d.pspd || 14) + 0.05, bx: b.x, bz: b.z }); fx.push([1, a.id, b.id, 0, 0]); }
    else damage(b, amt, a, false);
  }
  function xpValue(e) { if (e.d.xp) return e.d.xp; if (e.hero) return 100 + 60 * e.hero.lv; if (e.d.k === 'bld') return 25; if (e.d.k === 'sum') return 15; return Math.round(((e.d.g || 0) + (e.d.w || 0)) / 3); }
  function addXp(h, xp) {
    if (h.hero.lv >= D.HEROMAX) return;
    h.hero.xp += xp;
    while (h.hero.lv < D.HEROMAX && h.hero.xp >= D.XPLV[h.hero.lv]) {
      h.hero.lv++; var oh = h.mhp, om = h.mmp; heroMax(h); h.hp = Math.min(h.mhp, h.hp + (h.mhp - oh)); h.mp = Math.min(h.mmp, h.mp + (h.mmp - om));
      fx.push([6, h.id, 0, 0, 0]);
      var extra = ''; h.d.ab.forEach(function (a) { if (D.AB[a].lv === h.hero.lv) extra = ' Nueva habilidad: ' + D.AB[a].name + '.'; });
      msg(h.o, h.d.name + ' subió a nivel ' + h.hero.lv + '.' + extra);
    }
  }
  function campDown(m, src) {
    var c = m.camp; c.left--;
    if (c.left > 0 || c.done) return; c.done = true;
    var item = c.loot[Math.floor(rnd() * c.loot.length)], it = D.IT[item], tm = src && src.o < 8 && P[src.o] ? P[src.o].team : -1, hero = null, bd = 22;
    ents.forEach(function (h) { if (h.alive && h.hero && P[h.o] && P[h.o].team === tm && hyp(h.x - c.x, h.z - c.z) < bd && h.hero.items.indexOf(null) >= 0) { bd = hyp(h.x - c.x, h.z - c.z); hero = h; } });
    if (tm < 0) return; var who = src.o;
    if (hero) { hero.hero.items[hero.hero.items.indexOf(null)] = item; heroMax(hero); msg(hero.o, '¡' + hero.d.name + ' encontró ' + it.name + '!', c.x, c.z); }
    else { var gg = Math.round(it.g * 0.5); P[who].gold += gg; msg(who, 'Campamento despejado: ' + gg + ' de oro del botín.', c.x, c.z); }
    fx.push([6, src.id, 0, 0, 0]);
  }
  function kill(b, src) {
    if (!b.alive) return;
    var bo = b.order;
    b.alive = false; b.hp = 0; b.order = null; b.path = null;
    if (isBld(b)) { for (var zz = b.gz; zz < b.gz + b.d.sz; zz++) for (var xx = b.gx; xx < b.gx + b.d.sz; xx++) if (occ[zz * N + xx] === b.id) occ[zz * N + xx] = 0; }
    if (b.d.k === 'mine' && b.inside) { var w = byId.get(b.inside); if (w) { w.hidden = false; } }
    if (bo && bo.t === 'gold' && bo.ph === 'in') { var m = byId.get(bo.mid); if (m && m.inside === b.id) m.inside = 0; }
    var p = P[b.o];
    if (p && b.d.k !== 'sum') p.st.lost++;
    if (b.o === 9 && b.camp) campDown(b, src);
    if (src && src.o < 8 && P[src.o] && (b.o < 8 || b.o === 9) && isEnemy(src, b)) {
      P[src.o].st.kills++; if (b.d.bg) P[src.o].gold += b.d.bg;
      var xp = xpValue(b), hs = [];
      ents.forEach(function (h) { if (h.alive && h.hero && P[h.o].team === P[src.o].team && hyp(h.x - b.x, h.z - b.z) < 12) hs.push(h); });
      hs.forEach(function (h) { addXp(h, Math.round(xp / hs.length)); });
    }
    if (b.hero && p) { msg(b.o, 'Tu héroe ' + b.d.name + ' ha muerto. Puedes revivirlo en el altar.'); }
  }

  /* ---------- pasos de unidades ---------- */
  function setOrder(e, o) {
    var old = e.order;
    if (old && old.t === 'gold' && old.ph === 'in' && old !== o) {
      var m = byId.get(old.mid); if (m && m.inside === e.id) m.inside = 0;
      e.hidden = false; var c = freeNear(e.x, e.z + (m ? m.d.sz / 2 + 0.6 : 0), 6); if (c) { e.x = c[0]; e.z = c[1]; }
    }
    e.order = o; stopMove(e); e.anim = 0;
  }
  function attackStep(e, o) {
    var b = byId.get(o.tid);
    if (!b || !canHit(e, b) || (o.auto && hyp(e.x - o.ox, e.z - o.oz) > (o.lsh || (e.d.sight || 7) * 2.2))) { endAttack(e, o); return; }
    var d = edgeDist(e, b), rng = e.d.rng;
    if (d <= rng + 0.15) {
      if (e.goal) stopMove(e);
      e.f = Math.atan2(b.x - e.x, b.z - e.z);
      if (e.cd <= 0) doAttack(e, b);
      return;
    }
    if (o.hold) { endAttack(e, o); return; }
    if (o.auto && isBld(b) && t >= e.acq) { e.acq = t + 1; var u = acquire(e, e.d.sight || 7); if (u && !isBld(u)) { o.tid = u.id; return; } }
    if (isBld(b)) setGoal(e, b.x, b.z, rectOf(b), rng);
    else setGoal(e, b.x, b.z, null, rng + e.d.r + b.d.r - 0.05);
    stepMove(e);
  }
  function endAttack(e, o) {
    if (o.resume) { setOrder(e, o.resume); return; }
    if (o.hold) { setOrder(e, { t: 'hold' }); return; }
    if (o.auto && e.o === 9 && e.home) { setOrder(e, { t: 'move', x: e.home.x, z: e.home.z }); setGoal(e, e.home.x, e.home.z, null, 0.6); return; }
    if (o.auto && e.stn === 1 && o.ox != null && hyp(e.x - o.ox, e.z - o.oz) > 1.2) { setOrder(e, { t: 'move', x: o.ox, z: o.oz }); setGoal(e, o.ox, o.oz, null, 0.5); return; }
    setOrder(e, null);
  }
  function monsterIdle(e) {
    var h = e.home; if (!h) return;
    if (e.hp < e.mhp) e.hp = Math.min(e.mhp, e.hp + e.mhp * 0.02 * DT);
    if (t < e.acq) return; e.acq = t + 0.4 + rnd() * 0.2;
    var b = acquire(e, e.d.sight || 7);
    if (b) { setOrder(e, { t: 'attack', tid: b.id, auto: 1, ox: h.x, oz: h.z, lsh: 11 }); return; }
    if (hyp(e.x - h.x, e.z - h.z) > 1.8) { setOrder(e, { t: 'move', x: h.x, z: h.z }); setGoal(e, h.x, h.z, null, 0.6); }
  }
  function idleStep(e) {
    e.anim = e.animT > 0 ? e.anim : 0;
    if (e.o === 9) { monsterIdle(e); return; }
    if (!e.d.sight || e.d.cls === 'worker' || t < e.acq || e.stn === 2) return;
    e.acq = t + 0.4 + rnd() * 0.2;
    var def = e.stn === 1, b = acquire(e, def ? e.d.rng + 2.5 : e.d.sight); if (b) setOrder(e, { t: 'attack', tid: b.id, auto: 1, ox: e.x, oz: e.z, lsh: def ? 5 + e.d.rng : 0 });
  }
  function nearestDrop(e) {
    var best = null, bd = 1e9;
    for (var i = 0; i < blds.length; i++) { var b = blds[i]; if (!b.alive || !b.done || b.o !== e.o || !b.d.drop) continue; var d = distRect(e.x, e.z, rectOf(b)); if (d < bd) { bd = d; best = b; } }
    return best;
  }
  function nearestMine(x, z, maxD) {
    var best = null, bd = maxD;
    for (var i = 0; i < blds.length; i++) { var m = blds[i]; if (!m.alive || m.d.k !== 'mine') continue; var d = hyp(m.x - x, m.z - z); if (d < bd) { bd = d; best = m; } }
    return best;
  }
  function nearestTree(x, z, maxR) {
    var cx = Math.floor(x), cz = Math.floor(z), best = -1, bd = 1e9;
    for (var r = 0; r <= maxR; r++) {
      for (var dz = -r; dz <= r; dz++) for (var dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
        var xx = cx + dx, zz = cz + dz; if (!inB(xx, zz)) continue;
        var ti = treeAt[zz * N + xx]; if (ti < 0 || trees[ti].w <= 0) continue;
        if (!hasFreeNb(xx, zz)) continue;
        var dd = dx * dx + dz * dz; if (dd < bd) { bd = dd; best = ti; }
      }
      if (best >= 0 && r * r > bd) break;
    }
    return best;
  }
  function hasFreeNb(x, z) { return !blockedC(x + 1, z) || !blockedC(x - 1, z) || !blockedC(x, z + 1) || !blockedC(x, z - 1); }
  function treeRect(ti) { var tr = trees[ti], x = Math.floor(tr.x), z = Math.floor(tr.z); return { x0: x, z0: z, x1: x + 1, z1: z + 1 }; }
  function removeTree(ti) { var tr = trees[ti]; tr.w = 0; var c = Math.floor(tr.z) * N + Math.floor(tr.x); if (g[c] === 3) g[c] = 0; treesDirty = true; }
  function deliverStep(e, o, next) {
    var dr = nearestDrop(e);
    if (!dr) { msg(e.o, 'Necesitas un edificio principal para entregar recursos.'); setOrder(e, null); return; }
    setGoal(e, dr.x, dr.z, rectOf(dr), 0.35);
    var r = stepMove(e);
    if (r === 1 || (r === 2 && distRect(e.x, e.z, rectOf(dr)) < 1.6)) {
      var p = P[e.o]; if (e.ctype === 'g') { p.gold += e.carry; p.st.gold += e.carry; } else if (e.ctype === 'w') { p.wood += e.carry; p.st.wood += e.carry; }
      e.carry = 0; e.ctype = ''; o.ph = next; stopMove(e);
    } else if (r === 2) { stopMove(e); }
  }
  function goldStep(e, o) {
    if (e.carry > 0 && o.ph !== 'ret' && o.ph !== 'in') o.ph = 'ret';
    if (o.ph === 'ret') { deliverStep(e, o, 'go'); return; }
    var m = byId.get(o.mid);
    if (!m || !m.alive) {
      var dr = nearestDrop(e), nm = nearestMine(dr ? dr.x : e.x, dr ? dr.z : e.z, 30);
      if (nm) { o.mid = nm.id; o.ph = 'go'; return; }
      setOrder(e, null); return;
    }
    if (o.ph === 'go') {
      setGoal(e, m.x, m.z, rectOf(m), 0.35);
      var r = stepMove(e);
      if (r === 1 || (r === 2 && distRect(e.x, e.z, rectOf(m)) < 1.8)) {
        stopMove(e);
        if (!m.inside) { m.inside = e.id; e.hidden = true; o.ph = 'in'; o.tm = 1.0; e.x = m.x; e.z = m.z; }
        else { e.anim = 0; o.wait = (o.wait || 0) + DT; }
      } else if (r === 2) stopMove(e);
      return;
    }
    if (o.ph === 'in') {
      o.tm -= DT; if (o.tm > 0) return;
      var amt = Math.min(10, m.hp); m.hp -= amt; e.carry = amt; e.ctype = 'g'; m.inside = 0; e.hidden = false;
      var dr2 = nearestDrop(e), tx = dr2 ? dr2.x : m.x, tz = dr2 ? dr2.z : m.z + 3, rc = rectOf(m);
      var ex = clamp(tx, rc.x0 - 0.6, rc.x1 + 0.6), ez = clamp(tz, rc.z0 - 0.6, rc.z1 + 0.6);
      if (ex > rc.x0 - 0.5 && ex < rc.x1 + 0.5 && ez > rc.z0 - 0.5 && ez < rc.z1 + 0.5) ez = rc.z1 + 0.6;
      var fc = freeNear(ex, ez, 4); if (fc) { e.x = fc[0]; e.z = fc[1]; }
      if (m.hp <= 0) { kill(m, null); msgAll('Una mina de oro se agotó.'); }
      o.ph = 'ret';
    }
  }
  function woodStep(e, o) {
    if (e.carry > 0 && e.ctype === 'g') o.ph = 'ret';
    if (o.ph === 'ret') { deliverStep(e, o, 'go'); return; }
    var tr = trees[o.tree];
    if (!tr || tr.w <= 0) {
      var ref = tr || e, ni = nearestTree(ref.x, ref.z, 12);
      if (ni < 0) ni = nearestTree(e.x, e.z, 16);
      if (ni < 0) { if (e.carry > 0) o.ph = 'ret'; else setOrder(e, null); return; }
      o.tree = ni; o.ph = 'go'; tr = trees[ni];
    }
    if (o.ph === 'go') {
      if (!o.rc || o.rcT !== o.tree) { o.rc = treeRect(o.tree); o.rcT = o.tree; }
      var rc = o.rc; setGoal(e, tr.x, tr.z, rc, 0.3);
      var r = stepMove(e);
      if (r === 1 || (r === 2 && distRect(e.x, e.z, rc) < 1.3)) { stopMove(e); o.ph = 'chop'; o.tm = 1.0; }
      else if (r === 2) { o.bad = (o.bad || 0) + 1; stopMove(e); var alt = nearestTree(e.x, e.z, 10); if (alt >= 0 && alt !== o.tree && o.bad < 4) o.tree = alt; else if (o.bad >= 4) setOrder(e, null); }
      return;
    }
    if (o.ph === 'chop') {
      e.f = Math.atan2(tr.x - e.x, tr.z - e.z); e.anim = 3;
      o.tm -= DT; if (o.tm > 0) return; o.tm = 1.0;
      var take = Math.min(2, tr.w); tr.w -= take; e.carry += take; e.ctype = 'w';
      if (tr.w <= 0) removeTree(o.tree);
      if (e.carry >= 10) o.ph = 'ret';
      else if (tr.w <= 0) o.ph = 'go';
    }
  }
  function buildStep(e, o) {
    var d = U[o.b], rc = o.rc || (o.rc = { x0: o.gx, z0: o.gz, x1: o.gx + d.sz, z1: o.gz + d.sz });
    setGoal(e, o.gx + d.sz / 2, o.gz + d.sz / 2, rc, 0.5);
    var r = stepMove(e);
    if (r === 0) return;
    if (r === 2 && distRect(e.x, e.z, rc) > 2.5) { msg(e.o, 'El obrero no puede llegar a ese lugar.'); setOrder(e, null); return; }
    stopMove(e);
    var p = P[e.o];
    if (!canPlace(o.b, o.gx, o.gz)) { msg(e.o, 'No se puede construir ahí.'); setOrder(e, null); return; }
    if (p.gold < d.g || p.wood < d.w) { msg(e.o, p.gold < d.g ? 'No hay suficiente oro.' : 'No hay suficiente madera.'); setOrder(e, null); return; }
    p.gold -= d.g; p.wood -= d.w;
    var b = placeBuilding(o.b, e.o, o.gx, o.gz, false); blds.push(b);
    pushOut(b);
    setOrder(e, { t: 'construct', bid: b.id, after: o.after || null });
  }
  function constructStep(e, o) {
    var b = byId.get(o.bid);
    if (!b || !b.alive || b.done) { var aft = o.after; setOrder(e, null); if (aft) setOrder(e, aft); return; }
    var rc = rectOf(b);
    if (distRect(e.x, e.z, rc) - e.d.r > 1.0) { setGoal(e, b.x, b.z, rc, 0.5); if (stepMove(e) === 2) setOrder(e, null); return; }
    stopMove(e); e.anim = 3; e.f = Math.atan2(b.x - e.x, b.z - e.z);
    b.bcount++;
  }
  function followStep(e, o) {
    var b = byId.get(o.tid); if (!b || !b.alive || b.hidden) { setOrder(e, null); return; }
    if (hyp(b.x - e.x, b.z - e.z) < 2 + b.d.r) { stopMove(e); e.anim = 0; return; }
    setGoal(e, b.x, b.z, null, 1.6 + b.d.r); stepMove(e);
  }
  function holdStep(e) {
    if (t < e.acq) return; e.acq = t + 0.4;
    var b = acquire(e, e.d.rng + 0.1); if (b) setOrder(e, { t: 'attack', tid: b.id, auto: 1, hold: 1, ox: e.x, oz: e.z });
  }
  function patrolStep(e, o) {
    if (t >= e.acq && e.d.sight && e.stn !== 2) { e.acq = t + 0.4; var b = acquire(e, e.d.sight); if (b) { setOrder(e, { t: 'attack', tid: b.id, auto: 1, ox: e.x, oz: e.z, resume: o }); return; } }
    var px = o.leg ? o.bx : o.ax, pz = o.leg ? o.bz : o.az;
    setGoal(e, px, pz, null, 0.6); if (stepMove(e)) { o.leg = o.leg ? 0 : 1; stopMove(e); }
  }
  function repairStep(e, o) {
    var b = byId.get(o.tid);
    if (!b || !b.alive || b.d.k !== 'bld' || !b.done || b.hp >= b.mhp || !isAlly(e, b)) { setOrder(e, null); return; }
    var rc = rectOf(b);
    if (distRect(e.x, e.z, rc) - e.d.r > 1.0) { setGoal(e, b.x, b.z, rc, 0.5); if (stepMove(e) === 2) setOrder(e, null); return; }
    stopMove(e); e.anim = 3; e.f = Math.atan2(b.x - e.x, b.z - e.z);
    var hpr = b.mhp / (b.d.t * 1.6) * DT, fr = hpr / b.mhp, p = P[b.o], r = p.rep;
    r.g += b.d.g * 0.35 * fr; r.w += b.d.w * 0.35 * fr;
    var wg = Math.floor(r.g), ww = Math.floor(r.w);
    if (wg > 0 || ww > 0) {
      if (p.gold < wg || p.wood < ww) { msg(e.o, p.gold < wg ? 'No hay suficiente oro para reparar.' : 'No hay suficiente madera para reparar.'); setOrder(e, null); return; }
      p.gold -= wg; p.wood -= ww; r.g -= wg; r.w -= ww;
    }
    b.hp = Math.min(b.mhp, b.hp + hpr);
  }
  function amoveStep(e, o) {
    if (t >= e.acq && e.d.sight) { e.acq = t + 0.4; var b = acquire(e, e.d.sight); if (b) { var res = o; setOrder(e, { t: 'attack', tid: b.id, auto: 1, ox: e.x, oz: e.z, resume: res }); return; } }
    setGoal(e, o.x, o.z, null, 0.6); var r = stepMove(e); if (r) setOrder(e, null);
  }

  /* ---------- habilidades ---------- */
  function canCastNow(e, a) {
    var ab = D.AB[a];
    if (!learned(e, a)) return 'Tu héroe aún no aprende esa habilidad.';
    if (ab.passive) return 'Esa habilidad es pasiva.';
    if ((e.hero.cds[a] || 0) > 0) return 'La habilidad aún no está lista.';
    if (e.mp < ab.mana) return 'No hay suficiente maná.';
    return '';
  }
  function summon(k, o, x, z) { var c = freeNear(x, z, 4) || [x, z], s = mk(k, o, c[0], c[1]); s.life = U[k].life; fx.push([7, s.id, 0, 0, 0]); return s; }
  function castStep(e, o) {
    var ab = D.AB[o.a], er = canCastNow(e, o.a);
    if (er) { msg(e.o, er); setOrder(e, null); return; }
    var lv = e.hero.lv, tg = null;
    if (ab.tgt === 'ally' || ab.tgt === 'enemy') {
      tg = byId.get(o.tid);
      if (!tg || !tg.alive || tg.hidden || isBld(tg) || (ab.tgt === 'ally' ? !isAlly(e, tg) : !isEnemy(e, tg))) { setOrder(e, null); return; }
      if (edgeDist(e, tg) > ab.rng) { setGoal(e, tg.x, tg.z, null, ab.rng + e.d.r + tg.d.r - 0.2); if (stepMove(e) === 2) setOrder(e, null); return; }
    } else if (ab.tgt === 'point') {
      if (hyp(o.x - e.x, o.z - e.z) > ab.rng) { setGoal(e, o.x, o.z, null, ab.rng - 0.2); if (stepMove(e) === 2) setOrder(e, null); return; }
    }
    stopMove(e);
    e.mp -= ab.mana; e.hero.cds[o.a] = ab.cd; e.anim = 4; e.animT = 0.6;
    if (tg) e.f = Math.atan2(tg.x - e.x, tg.z - e.z); else if (ab.tgt === 'point') e.f = Math.atan2(o.x - e.x, o.z - e.z);
    if (o.a === 'holy') { tg.hp = Math.min(tg.mhp, tg.hp + 200 + 40 * lv); fx.push([4, tg.id, 0, 0, 0]); }
    else if (o.a === 'shield') { e.shieldT = 8; fx.push([9, e.id, 0, 0, 0]); }
    else if (o.a === 'fire') { aoes.push({ x: o.x, z: o.z, r: 3, amt: 40 + 8 * lv, waves: 3, next: 0, src: e }); }
    else if (o.a === 'elem') { summon('swe', e.o, e.x + 1.5, e.z + 1.5); }
    else if (o.a === 'whirl') {
      fx.push([5, e.id, 0, 0, 0]); var am = 80 + 15 * lv, hit = [];
      near(e.x, e.z, 4.5, function (b) { if (isEnemy(e, b) && !b.air && hyp(b.x - e.x, b.z - e.z) - b.d.r <= 3.2) hit.push(b); });
      hit.forEach(function (b) { damage(b, am, e, true); });
    }
    else if (o.a === 'chain') {
      var amt = 100 + 20 * lv, done = {}, cur = tg, prev = e;
      for (var j = 0; j < 4 && cur; j++) {
        fx.push([3, prev.id, cur.id, 0, 0]); done[cur.id] = 1; damage(cur, amt, e, true); amt *= 0.8; prev = cur;
        var nx = null, nd = 5; near(prev.x, prev.z, 5.5, function (b) { if (!done[b.id] && b.alive && isEnemy(e, b) && !isBld(b)) { var dd = hyp(b.x - prev.x, b.z - prev.z); if (dd < nd) { nd = dd; nx = b; } } }); cur = nx;
      }
    }
    else if (o.a === 'frost') { damage(tg, 60 + 15 * lv, e, true); if (tg.alive) { tg.slowT = 5; fx.push([14, tg.id, 1, 0, 0]); } fx.push([3, e.id, tg.id, 0, 0]); }
    else if (o.a === 'curse') { tg.curseT = 12; fx.push([14, tg.id, 3, 0, 0]); fx.push([3, e.id, tg.id, 0, 0]); }
    else if (o.a === 'volley') {
      var vt = []; near(e.x, e.z, 10, function (b) { if (isEnemy(e, b) && !isBld(b) && b.alive && !b.hidden && hyp(b.x - e.x, b.z - e.z) <= 9) vt.push(b); });
      vt.sort(function (a1, b1) { return hyp(a1.x - e.x, a1.z - e.z) - hyp(b1.x - e.x, b1.z - e.z); });
      vt.slice(0, 6).forEach(function (b) { fx.push([1, e.id, b.id, 0, 0]); damage(b, 120 + 20 * lv, e, true); });
    }
    else if (o.a === 'quake') { aoes.push({ x: o.x, z: o.z, r: 5, amt: 60 + 10 * lv, waves: 4, next: 0, src: e, stun: 1.2, ground: 1 }); }
    else if (o.a === 'wolves') { summon('swo', e.o, e.x + 1, e.z); summon('swo', e.o, e.x - 1, e.z); }
    else if (o.a === 'aheal') {
      fx.push([10, e.id, 0, 0, 0]); var hv = 150 + 20 * lv;
      near(e.x, e.z, 6.5, function (b) { if (isAlly(e, b) && !isBld(b) && hyp(b.x - e.x, b.z - e.z) <= 6) { b.hp = Math.min(b.mhp, b.hp + hv); fx.push([4, b.id, 0, 0, 0]); } });
    }
    setOrder(e, null);
  }

  /* ---------- edificios ---------- */
  function spawnFrom(b, k) {
    var rc = rectOf(b), tx = b.rally ? b.rally.x : b.x, tz = b.rally ? b.rally.z : rc.z1 + 2;
    var best = null, bd = 1e9;
    for (var r = 1; r <= 6 && !best; r++) {
      for (var zz = b.gz - r; zz < b.gz + b.d.sz + r; zz++) for (var xx = b.gx - r; xx < b.gx + b.d.sz + r; xx++) {
        if (xx >= b.gx && xx < b.gx + b.d.sz && zz >= b.gz && zz < b.gz + b.d.sz) continue;
        if (blockedC(xx, zz)) continue;
        var d = hyp(xx + 0.5 - tx, zz + 0.5 - tz); if (d < bd) { bd = d; best = [xx + 0.5, zz + 0.5]; }
      }
    }
    if (U[k].air && !best) best = [b.x, rc.z1 + 1];
    if (!best) best = [b.x, rc.z1 + 0.6];
    var u = mk(k, b.o, best[0], best[1]);
    if (u.d.k === 'hero') { u.hero = { lv: 1, xp: 0, items: [null, null, null, null, null, null], cds: {} }; u.mhp = 0; u.mmp = 0; heroMax(u); u.hp = u.mhp; u.mp = u.mmp; P[b.o].heroes.push(u); fx.push([6, u.id, 0, 0, 0]); }
    P[b.o].st.trained++;
    if (b.rally) applyRally(u, b.rally);
    return u;
  }
  function applyRally(u, ra) {
    if (u.d.cls === 'worker') {
      if (ra.tid) { var m = byId.get(ra.tid); if (m && m.alive && m.d.k === 'mine') { setOrder(u, { t: 'gold', mid: m.id, ph: 'go' }); return; } }
      if (ra.tree != null && trees[ra.tree] && trees[ra.tree].w > 0) { setOrder(u, { t: 'wood', tree: ra.tree, ph: 'go' }); return; }
    }
    setOrder(u, { t: 'move' }); setGoal(u, ra.x, ra.z, null, 0.8); u.order.x = ra.x; u.order.z = ra.z;
  }
  function bldStep(b) {
    if (b.d.k === 'mine') return;
    if (!b.done) {
      var rate = b.bcount > 0 ? (b.d.race === 'h' ? 1 + 0.5 * (b.bcount - 1) : 1) : 0; b.bcount = 0;
      var dp = DT / b.d.t * rate; if (dp <= 0) return;
      b.prog = Math.min(1, b.prog + dp); b.hp = Math.min(b.mhp, b.hp + b.mhp * 0.9 * dp);
      if (b.prog >= 1) { b.done = true; if (P[b.o]) P[b.o].st.built++; fx.push([8, b.id, 0, 0, 0]); msg(b.o, 'Construcción terminada: ' + b.d.name + '.', b.x, b.z); }
      return;
    }
    if (b.d.dmg) {
      if (b.cd > 0) b.cd -= DT;
      var tg = b.tgt ? byId.get(b.tgt) : null;
      if (!tg || !canHit(b, tg) || edgeDist(b, tg) > b.d.rng) { tg = null; b.tgt = 0; if (t >= b.acq) { b.acq = t + 0.3; tg = acquire(b, b.d.rng); if (tg) b.tgt = tg.id; } }
      if (tg && b.cd <= 0) doAttack(b, tg);
    }
    var q = b.queue[0]; if (!q) return;
    var p = P[b.o];
    if (q.k === 'u') {
      var d = U[q.u];
      if (!q.st) { if (p.fu + d.food > p.fc) { if (!q.warn) { q.warn = 1; msg(b.o, p.fc >= D.FOODMAX ? 'Llegaste al límite de comida.' : 'Necesitas más comida: construye granjas.'); } return; } q.st = 1; p.fu += d.food; }
      q.p += DT / d.t;
      if (q.p >= 1) { b.queue.shift(); spawnFrom(b, q.u); }
    } else if (q.k === 'r') {
      var lvl = p.up[q.r]; q.p += DT / D.UPCOST[lvl][2];
      if (q.p >= 1) { b.queue.shift(); p.up[q.r] = lvl + 1; p.resq[q.r] = 0; msg(b.o, 'Mejora completada: ' + D.UP[q.r].name + ' nivel ' + p.up[q.r] + '.'); }
    } else if (q.k === 't') {
      var tc = D.TIERUP[b.tier - 1]; if (!tc) { b.queue.shift(); return; }
      q.p += DT / tc[2];
      if (q.p >= 1) {
        b.queue.shift(); b.tier++; b.mhp += D.TIERHP[b.tier - 2]; b.hp += D.TIERHP[b.tier - 2]; b.xarm += 1; fx.push([8, b.id, 0, 0, 0]);
        if (b.tier >= 3 && U[b.k].t3) b.d = Object.assign({}, U[b.k], U[b.k].t3);
        msg(b.o, D.TIERN[P[b.o].race][b.tier - 1] + ': nivel ' + b.tier + ' completado.', b.x, b.z);
      }
    } else if (q.k === 'v') {
      var h = byId.get(q.h);
      if (!h || h.alive) { b.queue.shift(); return; }
      q.p += DT / (15 + 3 * h.hero.lv);
      if (q.p >= 1) {
        b.queue.shift(); var c = freeNear(b.x, rectOf(b).z1 + 1, 6) || [b.x, b.z + 3];
        h.alive = true; h.x = c[0]; h.z = c[1]; h.hp = h.mhp; h.mp = h.mmp; h.order = null; h.path = null; h.goal = null; h.shieldT = 0;
        ents.push(h); fx.push([6, h.id, 0, 0, 0]); msg(b.o, h.d.name + ' ha revivido.');
        if (b.rally) applyRally(h, b.rally);
      }
    }
  }
  function reviveCost(h) { return { g: 100 + 40 * h.hero.lv, w: 0 }; }
  S.reviveCost = reviveCost;

  /* ---------- requisitos ---------- */
  function hasDone(o, k) { for (var i = 0; i < blds.length; i++) { var b = blds[i]; if (b.alive && b.o === o && b.k === k && b.done) return true; } return false; }
  function tierOf(o) { var tr = 1; for (var i = 0; i < blds.length; i++) { var b = blds[i]; if (b.alive && b.o === o && b.d.main && b.done && b.tier > tr) tr = b.tier; } return tr; }
  function reqOk(o, d) { return (!d.req || d.req.every(function (k) { return hasDone(o, k); })) && (!d.tier || tierOf(o) >= d.tier); }
  S.reqOk = function (o, k) { return reqOk(o, U[k]); };
  function heroCount(o, k) {
    var n = 0; P[o].heroes.forEach(function (h) { if (h.k === k) n++; });
    blds.forEach(function (b) { if (b.alive && b.o === o) b.queue.forEach(function (q) { if (q.k === 'u' && q.u === k) n++; }); });
    return n;
  }

  /* ---------- órdenes de los jugadores ---------- */
  function own(s, id) { var e = byId.get(id); return e && e.alive && e.o === s ? e : null; }
  function formation(cx, cz, n, air) {
    var pts = [[cx, cz]], sp = air ? 1.3 : 1.1;
    for (var ring = 1; pts.length < n && ring < 14; ring++) {
      var ringPts = [];
      for (var i = -ring; i <= ring; i++) for (var j = -ring; j <= ring; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== ring) continue;
        var x = clamp(cx + i * sp, 1, N - 1), z = clamp(cz + j * sp, 1, N - 1);
        if (air || !blockedAt(x, z)) ringPts.push([x, z, i * i + j * j]);
      }
      ringPts.sort(function (a, b) { return a[2] - b[2]; }); ringPts.forEach(function (p) { pts.push(p); });
    }
    return pts;
  }
  function moveGroup(us, x, z, kind) {
    var gnd = us.filter(function (u) { return !u.air; }), air = us.filter(function (u) { return u.air; });
    [gnd, air].forEach(function (grp, gi) {
      if (!grp.length) return;
      var pts = formation(x, z, grp.length, gi === 1);
      grp.sort(function (a, b) { return hyp(a.x - x, a.z - z) - hyp(b.x - x, b.z - z); });
      grp.forEach(function (u, i) { var p = pts[Math.min(i, pts.length - 1)]; setOrder(u, { t: kind, x: p[0], z: p[1] }); setGoal(u, p[0], p[1], null, kind === 'amove' ? 0.6 : 0.25); });
    });
  }
  function command(s, c) {
    var p = P[s]; if (!p || p.defeated || over || !c || typeof c !== 'object') return;
    var ids = Array.isArray(c.ids) ? c.ids.slice(0, D.MAXSEL) : [], us = [];
    ids.forEach(function (id) { var e = own(s, id); if (e && !isBld(e)) us.push(e); });
    var b, d, i;
    var QK = { move: 1, amove: 1, attack: 1, smart: 1, patrol: 1, repair: 1, build: 1 };
    if (QK[c.c] && !c.nq) {
      if (c.q) {
        var rest = [];
        us.forEach(function (u) { if (!u.order && !(u.oq && u.oq.length)) rest.push(u); else { if (!u.oq) u.oq = []; if (u.oq.length < 8) u.oq.push({ c: c.c, x: c.x, z: c.z, t: c.t, tree: c.tree, b: c.b, gx: c.gx, gz: c.gz }); } });
        if (!rest.length) return; us = rest;
      } else us.forEach(function (u) { u.oq = null; });
    } else if (c.c === 'stop' || c.c === 'hold' || c.c === 'cast') us.forEach(function (u) { u.oq = null; });
    switch (c.c) {
      case 'stance': us.forEach(function (u) { if (u.d.cls !== 'worker' && (c.s === 0 || c.s === 1 || c.s === 2)) { u.stn = c.s; if (c.s === 2 && u.order && u.order.auto) setOrder(u, null); } }); break;
      case 'autoheal': us.forEach(function (u) { if (u.d.support) u.noHeal = c.v ? 0 : 1; }); break;
      case 'give': {
        var to = c.to | 0, tp = P[to];
        if (!tp || tp.defeated || to === s || tp.team !== p.team) { msg(s, 'Solo puedes enviar recursos a un aliado vivo.'); return; }
        var gg = Math.max(0, Math.min(Math.floor(+c.g || 0), Math.floor(p.gold)));
        var ww = Math.max(0, Math.min(Math.floor(+c.w || 0), Math.floor(p.wood)));
        if (gg <= 0 && ww <= 0) return;
        p.gold -= gg; p.wood -= ww; tp.gold += gg; tp.wood += ww;
        var desc = (gg ? gg + ' oro' : '') + (gg && ww ? ' y ' : '') + (ww ? ww + ' madera' : '');
        msg(s, 'Enviaste ' + desc + ' a ' + tp.name + '.');
        msg(to, p.name + ' te envió ' + desc + '.');
        return;
      }
      case 'patrol':
        if (isFinite(c.x) && isFinite(c.z)) {
          var ptx = clamp(+c.x, 0.5, N - 0.5), ptz = clamp(+c.z, 0.5, N - 0.5), pp = formation(ptx, ptz, us.length, false);
          us.forEach(function (u, ui) { var q2 = pp[Math.min(ui, pp.length - 1)]; setOrder(u, { t: 'patrol', ax: u.x, az: u.z, bx: u.air ? ptx : q2[0], bz: u.air ? ptz : q2[1], leg: 1 }); });
        }
        break;
      case 'repair':
        b = byId.get(c.t);
        if (b && b.alive && b.d.k === 'bld' && b.done && isAlly(us[0] || b, b) && b.hp < b.mhp) us.forEach(function (u) { if (u.d.cls === 'worker') setOrder(u, { t: 'repair', tid: b.id }); });
        else if (b && b.alive && b.d.k === 'bld' && b.hp >= b.mhp) msg(s, 'Ese edificio no necesita reparación.');
        break;
      case 'move': case 'amove': if (isFinite(c.x) && isFinite(c.z)) moveGroup(us, clamp(+c.x, 0.5, N - 0.5), clamp(+c.z, 0.5, N - 0.5), c.c); break;
      case 'stop': us.forEach(function (u) { if (u.order && u.order.t === 'gold' && u.order.ph === 'in') return; setOrder(u, null); }); break;
      case 'hold': us.forEach(function (u) { if (u.d.cls !== 'worker') setOrder(u, { t: 'hold' }); }); break;
      case 'attack': b = byId.get(c.t); if (b && b.alive) us.forEach(function (u) { if (canHit(u, b) && b !== u) setOrder(u, { t: 'attack', tid: b.id }); }); break;
      case 'smart': smart(s, us, c); break;
      case 'build':
        d = U[c.b]; var w = us.filter(function (u) { return u.d.cls === 'worker'; })[0];
        if (!w || !d || d.k !== 'bld' || D.RACES[p.race].builds.indexOf(c.b) < 0) break;
        if (!reqOk(s, d)) { msg(s, 'Falta un requisito para construir ' + d.name + '.'); break; }
        if (p.gold < d.g || p.wood < d.w) { msg(s, p.gold < d.g ? 'No hay suficiente oro.' : 'No hay suficiente madera.'); break; }
        if (!canPlace(c.b, c.gx | 0, c.gz | 0)) { msg(s, 'No se puede construir ahí.'); break; }
        if (w.order && w.order.t === 'gold' && w.order.ph === 'in') break;
        var after = (w.order && (w.order.t === 'gold' || w.order.t === 'wood')) ? w.order : null;
        if (after) after.ph = 'go';
        setOrder(w, { t: 'build', b: c.b, gx: c.gx | 0, gz: c.gz | 0, after: after });
        break;
      case 'train':
        b = own(s, c.id); d = U[c.u];
        if (!b || !b.done || !d || !b.d.trains || b.d.trains.indexOf(c.u) < 0) break;
        if (!reqOk(s, d)) { msg(s, 'Falta un requisito para entrenar ' + d.name + '.'); break; }
        if (b.queue.length >= 5) { msg(s, 'La cola está llena.'); break; }
        if (d.k === 'hero') { if (heroCount(s, c.u) > 0) { msg(s, 'Ya tienes a ' + d.name + '.'); break; } }
        if (p.gold < d.g || p.wood < d.w) { msg(s, p.gold < d.g ? 'No hay suficiente oro.' : 'No hay suficiente madera.'); break; }
        p.gold -= d.g; p.wood -= d.w; b.queue.push({ k: 'u', u: c.u, p: 0 });
        break;
      case 'research':
        b = own(s, c.id); var key = c.r;
        if (!b || !b.done || !b.d.res || b.d.res.indexOf(key) < 0) break;
        var lvl = p.up[key]; if (lvl >= 3 || p.resq[key]) { msg(s, lvl >= 3 ? 'Esa mejora ya está al máximo.' : 'Esa mejora ya se está investigando.'); break; }
        if (b.queue.length >= 5) break;
        var cost = D.UPCOST[lvl]; if (p.gold < cost[0] || p.wood < cost[1]) { msg(s, p.gold < cost[0] ? 'No hay suficiente oro.' : 'No hay suficiente madera.'); break; }
        p.gold -= cost[0]; p.wood -= cost[1]; p.resq[key] = 1; b.queue.push({ k: 'r', r: key, p: 0 });
        break;
      case 'tier':
        b = own(s, c.id); if (!b || !b.done || !b.d.main) break;
        var tcost = D.TIERUP[b.tier - 1]; if (!tcost) { msg(s, 'Ya está en el nivel máximo.'); break; }
        if (b.queue.length) { msg(s, 'Termina o cancela la cola antes de mejorar.'); break; }
        if (p.gold < tcost[0] || p.wood < tcost[1]) { msg(s, p.gold < tcost[0] ? 'No hay suficiente oro.' : 'No hay suficiente madera.'); break; }
        p.gold -= tcost[0]; p.wood -= tcost[1]; b.queue.push({ k: 't', p: 0 });
        break;
      case 'cancel':
        b = own(s, c.id); if (!b || !b.queue) break; i = c.i | 0; var q = b.queue[i]; if (!q) break;
        b.queue.splice(i, 1);
        if (q.k === 'u') { d = U[q.u]; p.gold += d.g; p.wood += d.w; if (q.st) p.fu -= d.food; }
        else if (q.k === 'r') { var cc = D.UPCOST[p.up[q.r]]; p.gold += cc[0]; p.wood += cc[1]; p.resq[q.r] = 0; }
        else if (q.k === 'v') { p.gold += q.g; }
        else if (q.k === 't') { var tc2 = D.TIERUP[b.tier - 1]; p.gold += tc2[0]; p.wood += tc2[1]; }
        break;
      case 'cancelbuild':
        b = own(s, c.id); if (!b || b.done || b.d.k !== 'bld') break;
        p.gold += Math.round(b.d.g * 0.75); p.wood += Math.round(b.d.w * 0.75); kill(b, null); p.st.lost--;
        break;
      case 'rally':
        b = own(s, c.id); if (!b || b.d.k !== 'bld' || !isFinite(c.x) || !isFinite(c.z)) break;
        b.rally = { x: clamp(+c.x, 0.5, N - 0.5), z: clamp(+c.z, 0.5, N - 0.5), tid: c.t || 0, tree: c.tree != null ? c.tree | 0 : null };
        break;
      case 'cast':
        var h = us.filter(function (u) { return u.hero; })[0]; if (!h) break;
        if (h.d.ab.indexOf(c.a) < 0) break;
        var er = canCastNow(h, c.a); if (er) { msg(s, er); break; }
        setOrder(h, { t: 'cast', a: c.a, x: +c.x || h.x, z: +c.z || h.z, tid: c.t || 0 });
        break;
      case 'buy':
        b = own(s, c.id); if (!b) { b = byId.get(c.id); if (!b || !b.alive || b.o !== 8 || !b.d.shop) b = null; }
        var it = D.IT[c.it]; if (!b || !b.done || !b.d.shop || !it) break;
        if (b.stock && !(b.stock[c.it] > 0)) { msg(s, 'Ese objeto está agotado.'); break; }
        var hero = null, hd = D.SHOPRANGE;
        p.heroes.forEach(function (hh) { if (hh.alive && hyp(hh.x - b.x, hh.z - b.z) <= hd) { hd = hyp(hh.x - b.x, hh.z - b.z); hero = hh; } });
        if (!hero) { msg(s, 'Acerca un héroe a la tienda para comprar.'); break; }
        var slot = hero.hero.items.indexOf(null); if (slot < 0) { msg(s, 'El inventario del héroe está lleno.'); break; }
        if (p.gold < it.g) { msg(s, 'No hay suficiente oro.'); break; }
        p.gold -= it.g; if (b.stock) b.stock[c.it]--; hero.hero.items[slot] = c.it; heroMax(hero); msg(s, hero.d.name + ' compró ' + it.name + '.');
        break;
      case 'use':
        h = us.filter(function (u) { return u.hero; })[0]; if (!h) break; i = c.i | 0; var ik = h.hero.items[i]; if (!ik) break;
        var idf = D.IT[ik];
        if (idf.use === 'hp') { h.hp = Math.min(h.mhp, h.hp + idf.v); h.hero.items[i] = null; fx.push([4, h.id, 0, 0, 0]); }
        else if (idf.use === 'mp') { h.mp = Math.min(h.mmp, h.mp + idf.v); h.hero.items[i] = null; fx.push([12, h.id, 0, 0, 0]); }
        else if (c.drop) { h.hero.items[i] = null; heroMax(h); p.gold += Math.round(idf.g * 0.5); msg(s, 'Vendiste ' + idf.name + ' por ' + Math.round(idf.g * 0.5) + ' de oro.'); }
        break;
      case 'revive':
        b = own(s, c.id); h = byId.get(c.h);
        if (!b || !b.done || !b.d.altar || !h || h.alive || h.o !== s) break;
        if (b.queue.some(function (qq) { return qq.k === 'v' && qq.h === h.id; }) || blds.some(function (bb) { return bb.alive && bb.o === s && bb.queue.some(function (qq) { return qq.k === 'v' && qq.h === h.id; }); })) break;
        var rc = reviveCost(h); if (p.gold < rc.g) { msg(s, 'No hay suficiente oro.'); break; }
        if (b.queue.length >= 5) break;
        p.gold -= rc.g; b.queue.push({ k: 'v', h: h.id, p: 0, g: rc.g });
        break;
    }
  }
  function smart(s, us, c) {
    if (!us.length) return;
    var b = c.t ? byId.get(c.t) : null; if (b && (!b.alive || b.hidden)) b = null;
    var tree = (c.tree != null && trees[c.tree] && trees[c.tree].w > 0) ? (c.tree | 0) : -1;
    var movers = [];
    us.forEach(function (u) {
      var wk = u.d.cls === 'worker';
      if (b) {
        if (b.d.k === 'mine' && wk) { setOrder(u, { t: 'gold', mid: b.id, ph: 'go' }); return; }
        if (isEnemy(u, b)) { if (canHit(u, b)) { setOrder(u, { t: 'attack', tid: b.id }); return; } setOrder(u, { t: 'follow', tid: b.id }); return; }
        if (b.o === s && isBld(b) && !b.done && wk) { setOrder(u, { t: 'construct', bid: b.id }); return; }
        if (isAlly(u, b) && b.d.k === 'bld' && b.done && b.hp < b.mhp && wk && !(b.d.drop && u.carry > 0)) { setOrder(u, { t: 'repair', tid: b.id }); return; }
        if (b.o === s && isBld(b) && b.d.drop && wk && u.carry > 0) { setOrder(u, u.ctype === 'g' ? { t: 'gold', mid: (nearestMine(b.x, b.z, 30) || {}).id || 0, ph: 'ret' } : { t: 'wood', tree: nearestTree(u.x, u.z, 14), ph: 'ret' }); return; }
        if (!isBld(b) && b !== u && isAlly(u, b)) { setOrder(u, { t: 'follow', tid: b.id }); return; }
      }
      if (tree >= 0 && wk) { setOrder(u, { t: 'wood', tree: tree, ph: 'go' }); return; }
      movers.push(u);
    });
    if (movers.length && isFinite(c.x) && isFinite(c.z)) moveGroup(movers, clamp(+c.x, 0.5, N - 0.5), clamp(+c.z, 0.5, N - 0.5), 'move');
  }
  S.command = function (s, c) { try { command(s, c); } catch (err) { if (S.onError) S.onError(err); } };

  /* ---------- inicio de partida ---------- */
  M.mines.forEach(function (m) { var e = placeBuilding('mine', 8, m.gx, m.gz, true); e.hp = e.mhp = m.gold; e.inside = 0; blds.push(e); });
  P.forEach(function (p, s) {
    if (!p) return; var st = M.starts[s], R = D.RACES[p.race];
    var hall = placeBuilding(R.hall, s, st.x - 2, st.z - 2, true); blds.push(hall);
    var mine = blds.filter(function (m) { return m.d.k === 'mine' && m.gx === st.mine.gx && m.gz === st.mine.gz; })[0];
    for (var i = 0; i < 5; i++) {
      var c = freeNear(hall.x + (mine.x - hall.x) * 0.5 + (i - 2) * 0.9, hall.z + (mine.z - hall.z) * 0.5 + (i % 2) * 0.9, 6);
      var w = mk(R.worker, s, c[0], c[1]); setOrder(w, { t: 'gold', mid: mine.id, ph: 'go' });
    }
    hall.rally = { x: mine.x, z: mine.z, tid: mine.id, tree: null };
  });

  /* ---------- campamentos neutrales y tiendas ---------- */
  var camps = [];
  function mkCamp(x, z, lv) {
    var p = freeNear(x, z, 12) || [x, z], comp = D.CAMPS[lv]; if (!comp) return;
    var camp = { x: p[0], z: p[1], lv: lv, left: comp.length, loot: D.CAMPLOOT[lv], done: false }; camps.push(camp);
    var pts = formation(p[0], p[1], comp.length, false);
    comp.forEach(function (k, i) { var q = pts[Math.min(i, pts.length - 1)], m = mk(k, 9, q[0], q[1]); m.camp = camp; m.home = { x: q[0], z: q[1] }; m.f = rnd() * 6.28; });
  }
  var expN = 0;
  M.mines.forEach(function (m, mi) {
    if (mi < M.starts.length) return;
    var dx = 64 - (m.gx + 1.5), dz = 64 - (m.gz + 1.5), dl = Math.max(1, hyp(dx, dz)), lv = Math.floor((mi - M.starts.length) / 2) % 2 + 1;
    mkCamp(m.gx + 1.5 + dx / dl * 5, m.gz + 1.5 + dz / dl * 5, lv);
  });
  (M.def.camps || []).forEach(function (c) { mkCamp(c.x, c.z, c.lv); mkCamp(N - c.x, N - c.z, c.lv); });
  (M.def.shops || []).forEach(function (c) {
    [[c.x, c.z], [N - c.x, N - c.z]].forEach(function (q) {
      for (var r = 0; r < 12; r++) { var done = false; for (var dz = -r; dz <= r && !done; dz++) for (var dx = -r; dx <= r && !done; dx++) { if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue; var gx = Math.round(q[0]) + dx - 1, gz = Math.round(q[1]) + dz - 1; if (canPlaceSz(3, gx, gz, 1)) { var sh = placeBuilding('nsh', 8, gx, gz, true); blds.push(sh); sh.stock = {}; D.ITKEYS.forEach(function (k) { sh.stock[k] = D.SHOPSTOCK; }); done = true; } } if (done) break; }
    });
  });

  /* ---------- escenarios fortificados de campaña ---------- */
  if (campCfg) {
    function spawnNearHall(hall, k, owner, count, guardHome, distBias) {
      var out = [], d = distBias || 5;
      for (var i = 0; i < count; i++) {
        var ang = (i / Math.max(1, count)) * 6.2831 + 0.35;
        var p = freeNear(hall.x + Math.cos(ang) * d, hall.z + Math.sin(ang) * d, 10);
        if (!p) continue;
        var u = mk(k, owner, p[0], p[1]);
        if (guardHome) { u.stn = 1; u.guard = { x: p[0], z: p[1] }; }
        out.push(u);
      }
      return out;
    }
    function buildFort(s, spec) {
      var p = P[s]; if (!p) return;
      var R = D.RACES[p.race];
      var hall = blds.filter(function (b) { return b.alive && b.o === s && b.d.main; })[0];
      if (!hall) return;
      var hm = nearestMine(hall.x, hall.z, 22);
      if (spec.tier && spec.tier > 1) { hall.tier = Math.min(3, spec.tier); hall.mhp = D.TIERHP[hall.tier - 1]; hall.hp = hall.mhp; }
      (spec.blds || []).forEach(function (bk) {
        var bKey = bk === 'bar' ? R.bar : bk === 'farm' ? R.farm : bk === 'smith' ? R.smith : bk === 'altar' ? R.altar : bk === 'tower' ? R.tower : bk === 'air' ? R.air : bk === 'work' ? R.work : bk;
        if (!U[bKey]) return;
        var spot = findSpot(hall, U[bKey].sz, hm);
        if (spot) { var nb = placeBuilding(bKey, s, spot[0], spot[1], true); blds.push(nb); }
      });
      // Añadir torres de vigilancia hacia el centro del mapa para fortificar accesos
      var dxC = 64 - hall.x, dzC = 64 - hall.z, dlC = Math.max(1, hyp(dxC, dzC));
      var nTow = spec.towers || 0;
      for (var ti = 0; ti < nTow; ti++) {
        var lat = (ti - (nTow - 1) / 2) * 5.2;
        var tx = hall.x + (dxC / dlC) * 10.5 - (dzC / dlC) * lat;
        var tz = hall.z + (dzC / dlC) * 10.5 + (dxC / dlC) * lat;
        var fake = { x: clamp(tx, 5, N - 5), z: clamp(tz, 5, N - 5) };
        var ts = findSpot(fake, 2, hm);
        if (ts) { var tw = placeBuilding(R.tower, s, ts[0], ts[1], true); blds.push(tw); }
      }
      if (spec.gold) p.gold = Math.max(p.gold, spec.gold);
      if (spec.wood) p.wood = Math.max(p.wood, spec.wood);
      // Obreros adicionales moderados
      for (var wi = 0; wi < (spec.extraWorkers || 0); wi++) {
        var wp = freeNear(hall.x + (wi - 1) * 1.4, hall.z + 3.2, 8);
        if (wp) { var w = mk(R.worker, s, wp[0], wp[1]); var tr = nearestTree(hall.x, hall.z, 22); if (tr >= 0) setOrder(w, { t: 'wood', tree: tr, ph: 'go' }); }
      }
      // Guarnición de la base enemiga o escolta inicial del jugador
      var gMe = spec.melee || 0, gRn = spec.ranged || 0, gCv = spec.cav || 0;
      spawnNearHall(hall, R.melee, s, gMe, !!spec.guard, 7);
      spawnNearHall(hall, R.ranged, s, gRn, !!spec.guard, 8.5);
      if (gCv && R.cav) spawnNearHall(hall, R.cav, s, gCv, !!spec.guard, 9.5);
      // Soldados patrullando / vigilando solo un sector conquistado cercano (deja rutas libres)
      if (spec.sectorGuards) {
        var sx = clamp(hall.x + (dxC / dlC) * 24, 14, N - 14);
        var sz = clamp(hall.z + (dzC / dlC) * 24, 14, N - 14);
        var sp = freeNear(sx, sz, 12);
        if (sp) {
          for (var si = 0; si < spec.sectorGuards; si++) {
            var k2 = si % 2 === 0 ? R.melee : R.ranged;
            var sq = freeNear(sp[0] + (si - 1) * 1.6, sp[1] + (si % 2) * 1.2, 8);
            if (sq) { var sg = mk(k2, s, sq[0], sq[1]); sg.stn = 1; sg.guard = { x: sq[0], z: sq[1] }; }
          }
        }
      }
      // Si es enemigo de campaña y controla el landmark central (ciudadela/aldea), vigilarlo
      if (spec.guardCenter && M.landmarks && M.landmarks.length) {
        var lm = M.landmarks[0];
        var cnt = spec.guardCenter;
        for (var ci = 0; ci < cnt; ci++) {
          var a2 = (ci / Math.max(1, cnt)) * 6.2831;
          var cp = freeNear(lm.x + Math.cos(a2) * 5.2, lm.z + Math.sin(a2) * 5.2, 8);
          if (cp) { var cu = mk(ci % 3 === 0 ? R.ranged : R.melee, s, cp[0], cp[1]); cu.stn = 1; cu.guard = { x: cp[0], z: cp[1] }; }
        }
      }
    }
    if (campCfg.playerFort) buildFort(0, campCfg.playerFort);
    Object.keys(campCfg.enemyForts || {}).forEach(function (sk) {
      var es = +sk;
      if (P[es]) buildFort(es, campCfg.enemyForts[sk]);
    });
    // Pequeños grupos de soldados cautivos rescatables vigilados por enemigos en un sector exterior
    if (campCfg.rescue && P[0]) {
      var rP = P[0], rR = D.RACES[rP.race], eSlot = campCfg.rescue.enemySlot != null ? campCfg.rescue.enemySlot : 4;
      var eP = P[eSlot], eR = eP ? D.RACES[eP.race] : D.RACES.o;
      var rx = campCfg.rescue.x, rz = campCfg.rescue.z;
      var rp = freeNear(rx, rz, 14) || [rx, rz];
      var grp = { x: rp[0], z: rp[1], slot: 0, captives: [], guards: [], done: false };
      for (var ri = 0; ri < (campCfg.rescue.count || 2); ri++) {
        var rq = freeNear(rp[0] + (ri - 0.5) * 1.3, rp[1] + 0.6, 8);
        if (rq) { var cap = mk(ri === 0 ? rR.melee : rR.ranged, 8, rq[0], rq[1]); cap.stn = 2; cap.rescue = grp; grp.captives.push(cap); }
      }
      if (eP) {
        for (var gi = 0; gi < (campCfg.rescue.guards || 3); gi++) {
          var ga = (gi / Math.max(1, campCfg.rescue.guards || 3)) * 6.2831;
          var gq = freeNear(rp[0] + Math.cos(ga) * 3.8, rp[1] + Math.sin(ga) * 3.8, 8);
          if (gq) { var grd = mk(gi === 0 ? eR.ranged : eR.melee, eSlot, gq[0], gq[1]); grd.stn = 1; grd.guard = { x: gq[0], z: gq[1] }; grp.guards.push(grd); }
        }
      }
      rescueGroups.push(grp);
    }
  }

  /* ---------- IA ---------- */
  function aiStep(p) {
    var cf = D.AI[p.ai], R = D.RACES[p.race], s = p.slot, A = p.aiS;
    var extraHalls = [], mine = [], hall = null, workers = [], army = [], heroes = [], bcount = {}, bcons = {}, prod = [];
    ents.forEach(function (e) {
      if (!e.alive || e.o !== s) return;
      if (e.d.k === 'bld') { bcount[e.k] = (bcount[e.k] || 0) + 1; if (!e.done) bcons[e.k] = (bcons[e.k] || 0) + 1; mine.push(e); if (e.d.main && (!hall || (e.done && (!hall.done || e.id < hall.id)))) hall = e; if (e.d.main && e.done && e.id !== (hall && hall.id)) extraHalls.push(e); if (e.done && e.d.trains && !e.d.altar && !e.d.main) prod.push(e); }
      else if (e.d.cls === 'worker') workers.push(e);
      else { army.push(e); if (e.hero) heroes.push(e); }
    });
    if (!hall) return;
    var hx = hall.x, hz = hall.z;
    // obreros
    var goldW = 0; workers.forEach(function (w) { if (w.order && w.order.t === 'gold') goldW++; });
    var hm = nearestMine(hx, hz, 22) || nearestMine(hx, hz, 60);
    if (goldW > 5) workers.forEach(function (w) {
      if (goldW <= 5 || !w.order || w.order.t !== 'gold' || w.order.ph === 'in' || w.carry) return;
      var ti = nearestTree(hx, hz, 22); if (ti < 0) return; setOrder(w, { t: 'wood', tree: ti, ph: 'go' }); goldW--;
    });
    workers.forEach(function (w) {
      if (w.order) return;
      if (hm && goldW < 5 && hyp(hm.x - hx, hm.z - hz) < 22) { setOrder(w, { t: 'gold', mid: hm.id, ph: 'go' }); goldW++; return; }
      for (var ei = 0; ei < extraHalls.length; ei++) {
        var eh = extraHalls[ei], em = nearestMine(eh.x, eh.z, 14);
        if (em) {
          var eGold = 0; workers.forEach(function (ow) { if (ow.order && ow.order.t === 'gold' && ow.order.mid === em.id) eGold++; });
          if (eGold < 4) { setOrder(w, { t: 'gold', mid: em.id, ph: 'go' }); return; }
        }
      }
      var ti = nearestTree(hx, hz, 22); if (ti >= 0) setOrder(w, { t: 'wood', tree: ti, ph: 'go' });
      else if (hm) setOrder(w, { t: 'gold', mid: hm.id, ph: 'go' });
    });
    if (hall.done && workers.length < cf.workers && hall.queue.length === 0 && p.gold >= 75) command(s, { c: 'train', id: hall.id, u: R.worker });
    // edificios
    function want(k, n) { return (bcount[k] || 0) < n; }
    function tryBuildAt(k, x, z, mineE) {
      var d = U[k]; if (p.gold < d.g || p.wood < d.w || !reqOk(s, d)) return false;
      var fake = { x: x, z: z }, spot = findSpot(fake, d.sz, mineE); if (!spot) return false;
      var cand = workers.filter(function (w) { return w.order && w.order.t === 'wood' && !w.carry; })[0] || workers.filter(function (w) { return !w.order || w.order.t === 'wood'; })[0];
      if (!cand) return false;
      command(s, { c: 'build', ids: [cand.id], b: k, gx: spot[0], gz: spot[1] }); return true;
    }
    function tryBuild(k) {
      var d = U[k]; if (p.gold < d.g || p.wood < d.w || !reqOk(s, d)) return false;
      var spot = findSpot(hall, d.sz, hm); if (!spot) return false;
      var cand = workers.filter(function (w) { return w.order && w.order.t === 'wood' && !w.carry; })[0] || workers.filter(function (w) { return !w.order || w.order.t === 'wood'; })[0] || workers.filter(function (w) { return w.order && w.order.t === 'gold' && w.order.ph !== 'in'; })[0];
      if (!cand) return false;
      command(s, { c: 'build', ids: [cand.id], b: k, gx: spot[0], gz: spot[1] });
      return true;
    }
    var nextB = null, armyProd = prod.length;
    var farmsBuilding = workers.some(function (w) { return w.order && w.order.t === 'build' && w.order.b === R.farm; }) || (bcons[R.farm] || 0) > 0;
    if (p.fc < D.FOODMAX && p.fc - p.fu <= 4 + armyProd * 2 && !farmsBuilding) { tryBuild(R.farm); }
    var plan = [[R.altar, 1], [R.bar, 1], [R.smith, 1], [R.bar, cf.bars], [R.tower, 1], [R.air, 1], [R.shop, 1]];
    if (cf.siege) plan.push([R.work, 1]);
    var pendingB = workers.some(function (w) { return w.order && w.order.t === 'build' && w.order.b !== R.farm; });
    if (!pendingB) for (var i = 0; i < plan.length; i++) { if (want(plan[i][0], plan[i][1]) && reqOk(s, U[plan[i][0]])) { nextB = plan[i][0]; break; } }
    if (nextB && workers.length >= Math.min(8, cf.workers - 2)) { if (tryBuild(nextB)) nextB = null; }
    var reserve = nextB ? U[nextB].g * cf.reserve : 0;
    // héroes
    var altar = mine.filter(function (b) { return b.d.altar && b.done; })[0];
    var hlimit = function () { return p.heroes.length === 0 || (p.heroes.length < 3 && p.heroes.every(function (h) { return h.hero.lv >= 1 + 2 * p.heroes.length; })); };
    var wantHero = altar && (p.heroes.some(function (h) { return !h.alive; }) || hlimit());
    if (wantHero && altar.queue.length === 0) reserve = Math.max(reserve, 425);
    if (altar && altar.queue.length === 0) {
      var deadH = p.heroes.filter(function (h) { return !h.alive; })[0];
      if (deadH) { if (p.gold >= reviveCost(deadH).g) command(s, { c: 'revive', id: altar.id, h: deadH.id }); }
      else if (hlimit()) {
        var hk = R.heroes.filter(function (k) { return heroCount(s, k) === 0 && reqOk(s, U[k]); }); if (hk.length) command(s, { c: 'train', id: altar.id, u: hk[(A.heroPick++ + s) % hk.length] });
      }
    }
    // mejora del edificio principal
    var tcost = D.TIERUP[(hall.tier || 1) - 1];
    if (tcost && (hall.tier || 1) < cf.tier && hall.done && !hall.queue.length && workers.length >= cf.workers - 2) {
      if (p.gold >= tcost[0] && p.wood >= tcost[1]) command(s, { c: 'tier', id: hall.id }); else reserve = Math.max(reserve, tcost[0]);
    }
    if (A.save && t - A.saveT < 30) reserve = Math.max(reserve, A.save);
    // expansión: despejar el campamento que guarda una mina libre y fundar otra base
    if (cf.expand && t > 200) { var ex = aiExpand(p, hall, workers, army, extraHalls, tryBuildAt); if (ex) return; }
    // reparación inteligente de edificios clave (Normal y Difícil)
    if (p.ai !== 'e' && p.gold >= 60 && p.wood >= 30 && !workers.some(function (w) { return w.order && w.order.t === 'repair'; })) {
      var dmgB = mine.filter(function (b) { return b.done && b.hp < b.mhp * 0.72 && (b.d.main || b.d.atk || b.d.altar); })
        .sort(function (a, b) { return (a.hp / a.mhp) - (b.hp / b.mhp); })[0];
      if (dmgB) {
        var repW = workers.filter(function (w) { return !w.carry && w.order && w.order.t === 'wood'; })[0];
        if (repW) command(s, { c: 'repair', ids: [repW.id], t: dmgB.id });
      }
    }
    // ejército
    var nSiege = 0; army.forEach(function (u) { if (u.d.siege) nSiege++; }); mine.forEach(function (b) { b.queue.forEach(function (q) { if (q.k === 'u' && U[q.u].siege) nSiege++; }); });
    var seeAir = false;
    if (p.ai === 'd') {
      ents.forEach(function (e) { if (!seeAir && e.alive && e.air && isEnemy(hall, e) && hyp(e.x - hx, e.z - hz) < 42) seeAir = true; });
    }
    prod.forEach(function (b) {
      if (b.queue.length >= (p.ai === 'd' ? 2 : 1)) return;
      var opts = b.d.trains.filter(function (k) { return reqOk(s, U[k]) && (!U[k].siege || nSiege < cf.siege); }), k; if (!opts.length) return;
      if (opts.length === 1) k = opts[0];
      else {
        var r = rnd(), ns = 0; army.forEach(function (u) { if (u.d.support) ns++; });
        if (seeAir && opts.indexOf(R.ranged) >= 0 && r < 0.65) k = R.ranged;
        else if (opts.indexOf(R.support) >= 0 && r < 0.14 && ns < (p.ai === 'e' ? 1 : p.ai === 'n' ? 2 : 4) && army.length > 6) k = R.support;
        else if (opts.indexOf(R.elite) >= 0 && r > 0.85) k = R.elite;
        else k = (opts.indexOf(R.cav) >= 0 && r < 0.3) ? R.cav : (r < 0.6 ? R.melee : R.ranged);
        if (opts.indexOf(k) < 0) k = opts[0];
      }
      var d = U[k]; if (p.gold >= d.g + reserve && p.wood >= d.w && p.fu + d.food <= p.fc - (wantHero ? 5 : 0)) command(s, { c: 'train', id: b.id, u: k });
    });
    // mejoras
    if (cf.upgrades) mine.forEach(function (b) {
      if (!b.done || !b.d.res || b.queue.length) return;
      var ks = ['melee', 'armor', 'ranged'].filter(function (k) { return p.up[k] < 3 && !p.resq[k]; }); if (!ks.length) return;
      ks.sort(function (a, c) { return p.up[a] - p.up[c]; }); var cc = D.UPCOST[p.up[ks[0]]];
      if (p.gold >= cc[0] + 150 + reserve && p.wood >= cc[1] + 50) command(s, { c: 'research', id: b.id, r: ks[0] });
    });
    // héroes: habilidades y retirada
    heroes.forEach(function (h) { aiHero(h, p, hall); });
    // defensa y ataque (en campaña la IA respeta el tiempo de preparación antes de lanzar oleadas)
    if (!A.thr) A.thr = cf.first;
    var fighters = army.filter(function (u) { return !u.aiRet; }), food = 0; fighters.forEach(function (u) { food += u.d.food || 1; });
    var activeFighters = fighters.filter(function (u) { return !u.guard; });
    var threat = null;
    for (var j = 0; j < mine.length && !threat; j++) { var bb = mine[j]; near(bb.x, bb.z, 16, function (e) { if (!threat && isEnemy(bb, e) && e.alive) threat = e; }); }
    if (threat && !A.attacking) {
      if (t - A.lastOrd > 3) { A.lastOrd = t; moveGroup(fighters.filter(function (u) { return !u.order || u.order.t !== 'attack'; }), threat.x, threat.z, 'amove'); }
      return;
    }
    // Durante la preparación de campaña, la IA no ataca la base del jugador: solo defiende y repone bajas lentamente
    if (isCamp && prepLeft > 0 && p.team === 1) return;
    var waveUnits = isCamp && p.team === 1 ? (activeFighters.length >= 3 ? activeFighters : fighters.slice(Math.floor(fighters.length * 0.45))) : fighters;
    if (!A.attacking && food >= A.thr) { A.attacking = true; A.wave++; A.thr += cf.grow; A.lastOrd = -99; }
    if (A.attacking) {
      if (food < (A.thr - cf.grow) * 0.3) { A.attacking = false; moveGroup(waveUnits, hx, hz, 'move'); return; }
      if (t - A.lastOrd > 8) {
        A.lastOrd = t; var cx = 0, cz = 0; waveUnits.forEach(function (u) { cx += u.x; cz += u.z; }); cx /= Math.max(1, waveUnits.length); cz /= Math.max(1, waveUnits.length);
        var tgt = null, td = 1e9;
        for (var k2 = 0; k2 < blds.length; k2++) { var eb = blds[k2]; if (!eb.alive || eb.d.k !== 'bld' || !isEnemy(hall, eb)) continue; var dd = hyp(eb.x - cx, eb.z - cz); if (dd < td) { td = dd; tgt = eb; } }
        if (!tgt) { A.attacking = false; return; }
        moveGroup(waveUnits.filter(function (u) { return !u.order || u.order.t !== 'attack'; }), tgt.x, tgt.z, 'amove');
      }
    }
  }
  function aiExpand(p, hall, workers, army, extraHalls, tryBuildAt) {
    var s = p.slot, R = D.RACES[p.race], A = p.aiS;
    // bases extra: producir obreros y mandarlos a su mina
    extraHalls.forEach(function (h) {
      var mm = nearestMine(h.x, h.z, 14); if (!mm) return;
      if (!h.rally || h.rally.tid !== mm.id) h.rally = { x: mm.x, z: mm.z, tid: mm.id, tree: null };
      if (!h.queue.length && workers.length < D.AI[p.ai].workers + 6 * extraHalls.length && p.gold >= 75 && p.fu < p.fc) command(s, { c: 'train', id: h.id, u: R.worker });
    });
    if (extraHalls.length >= 1 || blds.some(function (b) { return b.alive && b.o === s && b.d.main && !b.done && b !== hall; })) return false;
    if (workers.some(function (w) { return w.order && w.order.t === 'build' && w.order.b === R.hall; })) return true;
    // mina libre más cercana
    var best = null, bd = 1e9;
    blds.forEach(function (m) {
      if (!m.alive || m.d.k !== 'mine' || m.hp <= 0) return;
      var d = hyp(m.x - hall.x, m.z - hall.z); if (d > 75 || d < 14 || d >= bd) return;
      for (var i = 0; i < blds.length; i++) { var b = blds[i]; if (b.alive && b.d.main && hyp(b.x - m.x, b.z - m.z) < 12) return; }
      bd = d; best = m;
    });
    if (!best) return false;
    var guards = []; ents.forEach(function (e) { if (e.alive && e.o === 9 && hyp(e.x - best.x, e.z - best.z) < 13) guards.push(e); });
    var fighters = army.filter(function (u) { return !u.aiRet && !u.d.siege; }), food = 0; fighters.forEach(function (u) { food += u.d.food || 1; });
    if (guards.length) {
      if (A.attacking) return false;
      var pw = 0; guards.forEach(function (g2) { pw += g2.hp * (g2.d.dmg[0] + g2.d.dmg[1]) / 2 / g2.d.cd; });
      if (food < 10 + pw / 450) return false;
      if (t - A.lastOrd > 4) { A.lastOrd = t; var gx = guards[0].x, gz = guards[0].z; moveGroup(fighters.filter(function (u) { return !u.order || u.order.t !== 'attack'; }), gx, gz, 'amove'); }
      return true;
    }
    if (t - (A.lastExp || -99) < 25) return false;
    A.lastExp = t;
    if (p.gold >= U[R.hall].g && p.wood >= U[R.hall].w) { tryBuildAt(R.hall, best.x, best.z, best); } else { A.save = U[R.hall].g; A.saveT = t; }
    return false;
  }
  function aiHero(h, p, hall) {
    var s = p.slot;
    // usar pociones de vida o maná del inventario automáticamente
    if (h.hero && h.hero.items) {
      for (var ii = 0; ii < h.hero.items.length; ii++) {
        var ik = h.hero.items[ii];
        if (ik === 'pot' && h.hp < h.mhp * 0.45) { command(s, { c: 'use', ids: [h.id], i: ii }); break; }
        if (ik === 'mpot' && h.mp < h.mmp * 0.32) { command(s, { c: 'use', ids: [h.id], i: ii }); break; }
      }
    }
    if (p.ai === 'd' || p.ai === 'n') {
      if (!h.aiRet && h.hp < h.mhp * (p.ai === 'd' ? 0.3 : 0.25)) { h.aiRet = true; setOrder(h, { t: 'move', x: hall.x, z: hall.z }); setGoal(h, hall.x, hall.z, null, 1); }
    }
    if (h.aiRet) { if (h.hp > h.mhp * 0.78) h.aiRet = false; return; }
    if (h.order && h.order.t === 'cast') return;
    var enemies = [], allies = [];
    near(h.x, h.z, 9.5, function (e) { if (isEnemy(h, e) && !isBld(e)) enemies.push(e); else if (isAlly(h, e) && !isBld(e)) allies.push(e); });
    // centro del grupo enemigo más denso para hechizos de área
    function bestCluster(list, rad) {
      var best = list[0], bn = -1;
      for (var i = 0; i < list.length; i++) {
        var c = 0, a = list[i];
        for (var j = 0; j < list.length; j++) if (hyp(list[j].x - a.x, list[j].z - a.z) <= rad) c++;
        if (c > bn || (c === bn && a.id < best.id)) { bn = c; best = a; }
      }
      return best;
    }
    h.d.ab.forEach(function (a) {
      if (h.order && h.order.t === 'cast') return;
      if (canCastNow(h, a)) return;
      if (a === 'fire' && enemies.length >= 2) { var e0 = bestCluster(enemies, 3.6); command(s, { c: 'cast', ids: [h.id], a: a, x: e0.x, z: e0.z }); }
      else if (a === 'chain' && enemies.length) { var ct = enemies.slice().sort(function (x1, y1) { return x1.hp - y1.hp || x1.id - y1.id; })[0]; command(s, { c: 'cast', ids: [h.id], a: a, t: ct.id }); }
      else if (a === 'whirl' && enemies.filter(function (e) { return !e.air && hyp(e.x - h.x, e.z - h.z) < 3.2; }).length >= 2) command(s, { c: 'cast', ids: [h.id], a: a });
      else if (a === 'holy') {
        var hurt = allies.filter(function (u) { return u.hp < u.mhp * 0.62; })
          .sort(function (x1, y1) { return (y1.hero ? 1 : 0) - (x1.hero ? 1 : 0) || (x1.hp / x1.mhp) - (y1.hp / y1.mhp) || x1.id - y1.id; })[0];
        if (hurt) command(s, { c: 'cast', ids: [h.id], a: a, t: hurt.id });
      }
      else if ((a === 'elem' || a === 'wolves') && enemies.length) command(s, { c: 'cast', ids: [h.id], a: a });
      else if (a === 'shield' && h.hp < h.mhp * 0.45 && enemies.length) command(s, { c: 'cast', ids: [h.id], a: a });
      else if ((a === 'frost' || a === 'curse') && enemies.length) { var big = enemies.slice().sort(function (x1, y1) { return (y1.hero ? 1 : 0) - (x1.hero ? 1 : 0) || y1.hp - x1.hp || x1.id - y1.id; })[0]; command(s, { c: 'cast', ids: [h.id], a: a, t: big.id }); }
      else if (a === 'volley' && enemies.length >= 3) command(s, { c: 'cast', ids: [h.id], a: a });
      else if (a === 'quake') {
        var gnd = enemies.filter(function (e) { return !e.air; });
        if (gnd.length >= 3) { var e1 = bestCluster(gnd, 4.5); command(s, { c: 'cast', ids: [h.id], a: a, x: e1.x, z: e1.z }); }
      }
      else if (a === 'aheal' && allies.filter(function (u) { return u.hp < u.mhp * 0.72; }).length >= 2) command(s, { c: 'cast', ids: [h.id], a: a });
    });
  }
  function findSpot(hall, sz, mine) {
    var cx = Math.floor(hall.x), cz = Math.floor(hall.z), mx = mine ? mine.x : -999, mz = mine ? mine.z : -999;
    for (var r = 5; r <= 17; r++) {
      for (var dz = -r; dz <= r; dz++) for (var dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
        var gx = cx + dx - Math.floor(sz / 2), gz = cz + dz - Math.floor(sz / 2), bx = gx + sz / 2, bz = gz + sz / 2;
        if (mine && segDist(bx, bz, hall.x, hall.z, mx, mz) < 3 + sz / 2) continue;
        if (canPlaceSz(sz, gx, gz, 1)) return [gx, gz];
      }
    }
    return null;
  }
  function segDist(px, pz, ax, az, bx, bz) { var dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, u = l ? clamp(((px - ax) * dx + (pz - az) * dz) / l, 0, 1) : 0; return hyp(px - ax - u * dx, pz - az - u * dz); }

  /* ---------- paso principal ---------- */
  S.step = function () {
    if (over) return;
    t += DT; tick++;
    blds = blds.filter(function (b) { return b.alive; });
    rebuildHash();
    // auras y regeneración
    ents.forEach(function (e) { e.aArm = 0; e.aDmg = 0; e.aMp = 0; });
    ents.forEach(function (h) {
      if (!h.alive || !h.hero) return;
      var aur = learned(h, 'prot') ? 'prot' : learned(h, 'clarity') ? 'clarity' : learned(h, 'warcry') ? 'warcry' : null; if (!aur) return;
      near(h.x, h.z, 9, function (u) { if (!isAlly(h, u) || hyp(u.x - h.x, u.z - h.z) > 9) return; if (aur === 'prot') u.aArm = 3; else if (aur === 'clarity') u.aMp = 1; else u.aDmg = 0.15; });
    });
    for (var i = 0; i < ents.length; i++) {
      var e = ents[i]; if (!e.alive) continue;
      if (e.hero) { e.hp = Math.min(e.mhp, e.hp + 0.6 * DT); e.mp = Math.min(e.mmp, e.mp + (0.5 + e.aMp) * DT); for (var a in e.hero.cds) if (e.hero.cds[a] > 0) e.hero.cds[a] -= DT; }
      if (e.shieldT > 0) e.shieldT -= DT;
      if (e.slowT > 0) e.slowT -= DT;
      if (e.curseT > 0) e.curseT -= DT;
      if (e.life > 0) { e.life -= DT; if (e.life <= 0) { kill(e, null); continue; } }
    }
    // caminos con presupuesto
    pathBudget = 30000;
    for (var k = 0; k < ents.length && pathBudget > 0; k++) { var pe = ents[(k + tick * 7) % ents.length]; if (pe.alive && pe.needPath && pe.goal) buildPath(pe); }
    // unidades
    for (i = 0; i < ents.length; i++) {
      e = ents[i]; if (!e.alive) continue;
      if (isBld(e)) { bldStep(e); continue; }
      if (e.cd > 0) e.cd -= DT;
      if (e.stunT > 0) { e.stunT -= DT; e.anim = 0; continue; }
      if (e.d.support && !e.hidden && !e.noHeal) {
        e.hT = (e.hT || 0) - DT;
        if (e.hT <= 0) {
          var hb = null, hr = 0.9; near(e.x, e.z, 7, function (u) { if (u.alive && !isBld(u) && u.d.k !== 'mine' && isAlly(e, u) && u.hp < u.mhp && hyp(u.x - e.x, u.z - e.z) <= 6.5) { var rr = u.hp / u.mhp; if (rr < hr) { hr = rr; hb = u; } } });
          if (hb) { hb.hp = Math.min(hb.mhp, hb.hp + 22); fx.push([4, hb.id, e.id, 0, 0]); e.hT = 1.5; } else e.hT = 0.5;
        }
      }
      if (e.animT > 0) { e.animT -= DT; if (e.animT <= 0 && (e.anim === 2 || e.anim === 4)) e.anim = 0; }
      if (e.anim === 1) e.anim = 0;
      if (e.anim === 3 && !(e.order && (e.order.t === 'construct' || e.order.t === 'repair' || (e.order.t === 'wood' && e.order.ph === 'chop')))) e.anim = 0;
      var o = e.order;
      if (!o) {
        if (e.oq && e.oq.length && !e.hidden) { var nx = e.oq.shift(); command(e.o, Object.assign({}, nx, { ids: [e.id], q: 0, nq: 1 })); if (e.order) continue; }
        idleStep(e); continue;
      }
      switch (o.t) {
        case 'move': if (stepMove(e)) setOrder(e, null); break;
        case 'amove': amoveStep(e, o); break;
        case 'attack': attackStep(e, o); break;
        case 'hold': holdStep(e); break;
        case 'gold': goldStep(e, o); break;
        case 'wood': woodStep(e, o); break;
        case 'build': buildStep(e, o); break;
        case 'construct': constructStep(e, o); break;
        case 'cast': castStep(e, o); break;
        case 'follow': followStep(e, o); break;
        case 'patrol': patrolStep(e, o); break;
        case 'repair': repairStep(e, o); break;
        default: setOrder(e, null);
      }
    }
    // proyectiles
    for (i = projs.length - 1; i >= 0; i--) {
      var pr = projs[i]; pr.left -= DT; if (pr.left > 0) continue;
      projs.splice(i, 1); var tg = byId.get(pr.tid); if (tg && tg.alive && !tg.hidden) damage(tg, pr.amt, pr.src, false);
      if (pr.src.d.splash) { var sx = tg && tg.alive ? tg.x : pr.bx, sz2 = tg && tg.alive ? tg.z : pr.bz, sp = pr.src.d.splash; near(sx, sz2, sp + 1, function (v) { if (v !== tg && isEnemy(pr.src, v) && !v.air && hyp(v.x - sx, v.z - sz2) <= sp + v.d.r) damage(v, pr.amt * 0.5, pr.src, false); }); }
    }
    for (i = aoes.length - 1; i >= 0; i--) {
      var ao = aoes[i]; ao.next -= DT; if (ao.next > 0) continue;
      ao.next = 0.7; ao.waves--; fx.push([2, ao.ground ? 1 : 0, 0, Math.round(ao.x * 10), Math.round(ao.z * 10)]);
      var hit = []; near(ao.x, ao.z, ao.r + 1, function (b) { if (ao.src.o < 8 && isEnemy(ao.src, b) && hyp(b.x - ao.x, b.z - ao.z) <= ao.r + b.d.r) hit.push(b); });
      for (var bi = 0; bi < blds.length; bi++) { var bb = blds[bi]; if (bb.alive && isEnemy(ao.src, bb) && distRect(ao.x, ao.z, rectOf(bb)) <= ao.r) hit.push(bb); }
      hit.forEach(function (b) { if (ao.ground && b.air) return; damage(b, ao.amt, ao.src, true); if (ao.stun && b.alive && !isBld(b)) { b.stunT = ao.stun; fx.push([14, b.id, 2, 0, 0]); } });
      if (ao.waves <= 0) aoes.splice(i, 1);
    }
    separate();
    if (tick % Math.round(D.SHOPREST / DT) === 0) blds.forEach(function (sb) { if (sb.stock) for (var sk in sb.stock) if (sb.stock[sk] < D.SHOPSTOCK) sb.stock[sk]++; });
    // limpiar muertos
    for (i = ents.length - 1; i >= 0; i--) if (!ents[i].alive) { var dead = ents[i]; ents.splice(i, 1); if (!dead.hero) byId.delete(dead.id); }
    // comida
    P.forEach(function (p) { if (p) { p.fu = 0; p.fc = 0; } });
    ents.forEach(function (e) { var p = P[e.o]; if (!p) return; if (e.d.k === 'bld') { if (e.done && e.d.food) p.fc += e.d.food + (e.d.main ? (e.tier - 1) * D.TIERFOOD : 0); e.queue.forEach(function (q) { if (q.k === 'u' && q.st) p.fu += U[q.u].food; }); } else p.fu += e.d.food || 0; });
    P.forEach(function (p) { if (p) p.fc = Math.min(D.FOODMAX, p.fc); });
    // IA
    if (prepLeft > 0) prepLeft = Math.max(0, prepLeft - DT);
    P.forEach(function (p) { if (p && p.ai && !p.defeated) { p.aiS.next -= DT; if (p.aiS.next <= 0) { p.aiS.next = D.AI[p.ai].every; try { aiStep(p); } catch (err) { if (S.onError) S.onError(err); } } } });
    // derrota, tiempo de gracia (4 min en escaramuza si cae la base principal) y rescate en campaña
    if (tick % 10 === 0) { checkRescues(); checkEnd(); }
  };
  function checkRescues() {
    if (!rescueGroups.length) return;
    rescueGroups.forEach(function (grp) {
      if (grp.done) return;
      var aliveGuards = grp.guards.some(function (g2) { return g2.alive; });
      if (aliveGuards) return;
      var nearAlly = ents.some(function (u) { return u.alive && !isBld(u) && u.o === grp.slot && hyp(u.x - grp.x, u.z - grp.z) < 7.5; });
      if (!nearAlly) return;
      grp.done = true;
      var cnt = 0;
      grp.captives.forEach(function (c) {
        if (!c.alive) return;
        c.o = grp.slot; c.stn = 0; c.rescue = null; cnt++;
        fx.push([6, c.id, 0, 0, 0]);
      });
      if (cnt) msg(grp.slot, '¡Rescataste ' + cnt + ' soldados aliados!', grp.x, grp.z);
    });
  }
  function checkEnd() {
    P.forEach(function (p) {
      if (!p || p.defeated) return;
      var myBlds = blds.filter(function (b) { return b.alive && b.o === p.slot && b.d.k === 'bld'; });
      if (!myBlds.length) {
        p.defeated = true; p.mainLostT = -1;
        ents.forEach(function (e) { if (e.alive && e.o === p.slot) kill(e, null); });
        msgAll(p.name + ' ha sido derrotado.');
        return;
      }
      // En escaramuza: si pierde su base principal, tiene 4 minutos (240 s) para reconstruirla
      if (!isCamp) {
        var hasMainDone = myBlds.some(function (b) { return b.d.main && b.done; });
        if (!hasMainDone) {
          if (p.mainLostT < 0) {
            p.mainLostT = 240;
            msgAll(p.name + ' perdió su base principal. Tiene 4:00 para reconstruirla.');
          } else {
            p.mainLostT = Math.max(0, p.mainLostT - 1);
            if (p.mainLostT <= 0) {
              p.defeated = true; p.mainLostT = -1;
              ents.forEach(function (e) { if (e.alive && e.o === p.slot) kill(e, null); });
              msgAll(p.name + ' no reconstruyó su base principal a tiempo.');
            }
          }
        } else if (p.mainLostT >= 0) {
          p.mainLostT = -1;
          msgAll(p.name + ' reconstruyó su base principal.');
        }
      }
    });
    var alive = [0, 0]; P.forEach(function (p) { if (p && !p.defeated) alive[p.team]++; });
    var teams = [0, 0]; P.forEach(function (p) { if (p) teams[p.team]++; });
    if (teams[0] && teams[1]) { if (!alive[0] || !alive[1]) over = { team: alive[0] ? 0 : 1, t: t }; }
    else if (!alive[0] && !alive[1]) over = { team: -1, t: t };
  }
  S.over = function () { return over; };
  S.time = function () { return t; };
  S.tickN = function () { return tick; };
  S.setAI = function (slot, diff) { if (P[slot]) P[slot].ai = diff; };
  S.notice = function (s) { msgAll(String(s).slice(0, 90)); };
  S.ping = function () { };

  /* ---------- codificación para la vista / red ---------- */
  var REC = 16;
  S.snapshot = function () {
    var list = ents.filter(function (e) { return e.alive; }), buf = new Uint8Array(list.length * REC), dv = new DataView(buf.buffer);
    list.forEach(function (e, i) {
      var o = i * REC, fl = 0, ex = 0, lv = 0;
      if (isBld(e) && e.d.k === 'bld' && !e.done) { fl |= 1; ex = Math.round(e.prog * 255); }
      if (e.hidden) fl |= 2; if (e.shieldT > 0) fl |= 4; if (e.d.k === 'sum') fl |= 8;
      if (e.carry > 0) fl |= e.ctype === 'g' ? 16 : 32;
      if (e.d.main) lv = e.tier || 1;
      if (e.hero) { fl |= 64; ex = e.mmp ? Math.round(e.mp / e.mmp * 255) : 0; lv = e.hero.lv; }
      if (e.aArm || e.aDmg || e.aMp) fl |= 128;
      if (e.d.k === 'bld' && e.done && e.queue.length) ex = Math.round(Math.min(1, e.queue[0].p) * 255);
      dv.setUint16(o, e.id & 65535); dv.setUint8(o + 2, D.TIDX[e.k]); dv.setUint8(o + 3, ((e.o & 15) << 4) | (e.anim & 15));
      dv.setUint16(o + 4, clamp(Math.round(e.x * 32), 0, 65535)); dv.setUint16(o + 6, clamp(Math.round(e.z * 32), 0, 65535));
      dv.setUint16(o + 8, clamp(Math.ceil(e.hp), 0, 65535)); dv.setUint16(o + 10, clamp(Math.round(e.mhp), 1, 65535));
      var f = e.f % (Math.PI * 2); if (f < 0) f += Math.PI * 2; dv.setUint8(o + 12, Math.round(f / (Math.PI * 2) * 256) & 255);
      dv.setUint8(o + 13, ex); dv.setUint8(o + 14, lv); dv.setUint8(o + 15, fl);
    });
    return buf;
  };
  S.takeFx = function () { var out = fx.splice(0, fx.length); return out; };
  S.treeBits = function () { var b = new Uint8Array(Math.ceil(trees.length / 8)); for (var i = 0; i < trees.length; i++) if (trees[i].w > 0) b[i >> 3] |= 1 << (i & 7); treesDirty = false; return b; };
  S.treesDirty = function () { return treesDirty; };
  S.pstate = function (s) {
    var p = P[s]; if (!p) return null;
    var bq = {};
    blds.forEach(function (b) {
      if (!b.alive || b.o !== s || b.d.k !== 'bld') return;
      bq[b.id] = { q: b.queue.map(function (q) { return [q.k, q.k === 'u' ? q.u : q.k === 'r' ? q.r : q.k === 't' ? 'tier' : q.h, Math.round(Math.min(1, q.p) * 100), q.k === 'u' && !q.st && q.warn ? 1 : 0]; }), ra: b.rally ? [Math.round(b.rally.x * 10) / 10, Math.round(b.rally.z * 10) / 10] : null };
    });
    var shs = {}; blds.forEach(function (sb) { if (sb.alive && sb.stock) shs[sb.id] = sb.stock; });
    var sn = {}, nh = {}; ents.forEach(function (u) { if (u.alive && u.o === s) { if (u.stn) sn[u.id] = u.stn; if (u.noHeal) nh[u.id] = 1; } });
    var hs = p.heroes.map(function (h) {
      var cds = {}; for (var a in h.hero.cds) if (h.hero.cds[a] > 0) cds[a] = Math.ceil(h.hero.cds[a]);
      return { id: h.id, k: h.k, lv: h.hero.lv, xp: h.hero.xp, nx: h.hero.lv < D.HEROMAX ? D.XPLV[h.hero.lv] : 0, al: h.alive ? 1 : 0, mp: Math.floor(h.mp), mmp: Math.round(h.mmp), it: h.hero.items.slice(), cd: cds, st: S.stats(h) };
    });
    return { s: s, g: Math.floor(p.gold), w: Math.floor(p.wood), fu: p.fu, fc: p.fc, up: [p.up.melee, p.up.ranged, p.up.armor], rq: Object.keys(p.resq).filter(function (k) { return p.resq[k]; }),
      b: bq, h: hs, sn: sn, nh: nh, tr: tierOf(s), sh: shs, m: p.msgs.slice(), df: p.defeated ? 1 : 0, ml: p.mainLostT, pr: Math.max(0, Math.ceil(prepLeft)), rs: rescueGroups.filter(function (g2) { return !g2.done; }).length, ov: over, t: Math.floor(t), race: p.race, team: p.team,
      pl: P.map(function (q) { return q ? [q.name, q.defeated ? 1 : 0, q.race, q.ai ? 1 : 0] : null; }), sts: p.st, as: over ? allStats() : null };
  };
  S.statsFor = function (id) { var e = byId.get(id); return e ? S.stats(e) : null; };
  S.mineGold = function () { return blds.filter(function (b) { return b.alive && b.d.k === 'mine'; }).map(function (b) { return [b.id, b.hp]; }); };
}

var api = { Sim: Sim, genMap: genMap, RNG: RNG };
root.SIM = api;
})(typeof window !== 'undefined' ? window : globalThis);
