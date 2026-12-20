/* Guerra de Reinos — modelos 3D originales (v2: formas orgánicas, texturas pintadas y huesos para animar).
   Cada modelo mira hacia +z, el suelo es y = 0. 'T' = color de equipo, 'D' = equipo oscuro, 'R' = tejas del color de equipo.
   Huesos: 1/2 piernas, 3 brazo izq., 4 brazo del arma, 5 cabeza, 6/7 alas, 9-12 patas de montura, 13 cola, 14/15 brazos de tirador. */
window.makeModels = function (L) {
'use strict';
var B = L.box, C = L.cyl, S = L.sph, Hm = L.hemi, K = L.cone, Tz = L.torso, Rg = L.ring, Wd = L.wedge, O = L.oct, CP = L.cap, CH = L.chest, BN = L.bone;
var PI = Math.PI;
function flat(a, out) { out = out || []; a.forEach(function (x) { if (Array.isArray(x)) flat(x, out); else if (x) out.push(x); }); return out; }
function mir(f) { return [f(1), f(-1)]; }
function ring(n, f) { var o = []; for (var i = 0; i < n; i++) o.push(f(i, i / n * PI * 2)); return o; }

// ---------- paletas ----------
var STEEL = 0xc9d1da, STEEL_D = 0x7d8794, GOLD = 0xe8b53e, GOLD_D = 0xa87a22, LEATH = 0x7a4e2c, LEATH_D = 0x4e311c, CLOTH = 0xa68456,
    SKIN = 0xf0c49a, BEARD = 0x7a4420, BEARD_W = 0xe6e2da, WOOD = 0x8a5a32, WOOD_D = 0x5e3c22, WOOD_L = 0xc8955a, STONE = 0xb9b5ab, STONE_D = 0x8b867b,
    STONE_L = 0xd9d5ca, PLASTER = 0xefe5cd, THATCH = 0xd6a74a, MARBLE = 0xf3f0e8, GLOW = 0xffb040, FIRE = 0xff6a1a, DARK = 0x231c18, WHITE = 0xf6f4ee, ROOF_D = 0x5a5050, ROOF_D2 = 0x3e3838;
var OSK = 0x579433, OSK_D = 0x3e7022, OLEA = 0x6b4426, ODARK = 0x2a2420, OMET = 0x6c6c72, OMET_L = 0xbcc0c8, BONE = 0xefe2c2, HIDE = 0xb48a58,
    LOG = 0x7a4a28, LOG_END = 0xd8a96c, OST = 0x8c867a, OST_D = 0x605b53, FUR = 0x8c8c90, FUR_D = 0x5c5c62, TSK = 0xf4ecd4, BLOOD = 0x8a1a12, EYE = 0xffd030;
// patrón pintado por color: 0 liso, 1 piedra, 2 madera, 3 tejas, 4 paja, 5 piel/tela, 6 metal
var PAT = {};
[STONE, STONE_D, STONE_L, OST, OST_D, 0x8a8478, 0x9a8a6a].forEach(function (c) { PAT[c] = 1; });
[WOOD, WOOD_D, WOOD_L, LOG, 0x6a5a40, 0x6a4a30, 0x8a6a48, 0x6a5a48].forEach(function (c) { PAT[c] = 2; });
[ROOF_D, ROOF_D2, 0x8a5040].forEach(function (c) { PAT[c] = 3; });
[THATCH, 0xb88a34, HIDE, 0x9a7a50].forEach(function (c) { PAT[c] = 4; });
[STEEL, STEEL_D, GOLD, GOLD_D, OMET, OMET_L, 0x34343a, 0xe9eef4].forEach(function (c) { PAT[c] = 6; });
[FIRE, GLOW, DARK, EYE, 0xffd040, 0xffd27a, 0xffe082, 0xff9a30, 0x6aff80, 0x7fe0ff, 0x8ae8ff, 0x80e0ff, 0x38e0ff, 0xb060ff, 0xd070ff, 0xfff0a0, 0xfff0b0, LOG_END, 0x140f0c, 0xff5030, 0xff3030, 0xffffff, MARBLE, WHITE].forEach(function (c) { PAT[c] = 0; });

/* ---------- cuerpo humanoide orgánico con huesos ----------
   o: boot, leg, belt, torso, sleeve, fore, hand, skin, hr (radio cabeza), tw/td (ancho/fondo), lean, sh (hombros), bulk (grosor de brazos), ranged */
function body(o) {
  var tw = o.tw || 0.46, td = o.td || 0.28, s = tw / 2, lean = o.lean || 0, bk = o.bulk || 1, hy = 0.97 + (o.hr || 0.15) * 0.55;
  var b = { s: s, hy: hy, legs: [], T: [], R: [], L: [], H: [], rh: [s + 0.1, 0.44, 0.18], lh: [-(s + 0.1), 0.44, 0.12],
    pivR: [s + 0.04, 0.88, 0], pivL: [-(s + 0.04), 0.88, 0], pivH: [0, 0.95, 0], ar: o.ranged ? 14 : 4, al: o.ranged ? 15 : 3 };
  [1, -1].forEach(function (k) {
    var lg = [CP(o.leg, 0.07 * bk, 0.08 * bk, 0.4, 0.1 * k, 0.29, 0), B(o.boot, 0.16, 0.12, 0.25, 0.1 * k, 0.06, 0.035), B(o.boot, 0.17, 0.05, 0.16, 0.1 * k, 0.17, 0.02)];
    if (o.knee) lg.push(S(o.knee, 0.065, 0.1 * k, 0.3, 0.06, 1, 0.8, 0.7));
    b.legs.push(BN(k > 0 ? 2 : 1, [0.1 * k, 0.48, 0], lg));
  });
  b.T.push(B(o.belt, tw * 0.86, 0.12, td * 1.04, 0, 0.5, 0), CH(o.torso, tw, 0.46, td, 0, 0.73, lean * 0.12, lean, 0, 0, o.sh || 1.12));
  b.R.push(CP(o.sleeve || o.torso, 0.075 * bk, 0.07 * bk, 0.32, s + 0.06, 0.76, 0, 0, 0, 0.12), CP(o.fore || o.sleeve || o.torso, 0.07 * bk, 0.062 * bk, 0.29, s + 0.09, 0.56, 0.08, -0.55, 0, 0.05), S(o.hand || o.skin, 0.072 * bk, s + 0.1, 0.44, 0.18));
  b.L.push(CP(o.sleeve || o.torso, 0.075 * bk, 0.07 * bk, 0.32, -(s + 0.06), 0.76, 0, 0, 0, -0.12), CP(o.fore || o.sleeve || o.torso, 0.07 * bk, 0.062 * bk, 0.29, -(s + 0.09), 0.56, 0.05, -0.3, 0, -0.05), S(o.hand || o.skin, 0.072 * bk, -(s + 0.1), 0.45, 0.12));
  b.H.push(S(o.skin, o.hr || 0.15, 0, hy, 0.02 + lean * 0.2));
  b.all = function () { BN(b.ar, b.pivR, b.R); BN(b.al, b.pivL, b.L); BN(5, b.pivH, b.H); return [b.legs, b.T, b.R, b.L, b.H]; };
  return b;
}
/* ---------- ayudas de modelado: miembros entre articulaciones, armas bien agarradas, púas ---------- */
var SH = L.sharp, OSCAR = 0xb98a5c, ORUST = 0x5c4a44, ORUST_L = 0x8a7466, OBLK = 0x2c2624;
function nrm(d) { var l = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]) || 1; return [d[0] / l, d[1] / l, d[2] / l, l]; }
function aim(u) { return [Math.atan2(u[2], u[1]), -Math.asin(Math.max(-1, Math.min(1, u[0])))]; }   // [rx, rz] que llevan +y hacia u
function pAdd(a, u, t) { return [a[0] + u[0] * t, a[1] + u[1] * t, a[2] + u[2] * t]; }
function pMid(a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; }
function pSub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
// miembro (cápsula) de la articulación A (radio rA) a la articulación Bp (radio rB)
function limb(c, rA, rB, A, Bp) { var u = nrm(pSub(Bp, A)), a = aim(u), m = pAdd(pMid(A, Bp), u, (rB - rA) / 2); return CP(c, rB, rA, u[3] + rA + rB, m[0], m[1], m[2], a[0], 0, a[1]); }
// vara cilíndrica de A a Bp
function rod(c, r, A, Bp, seg) { var u = nrm(pSub(Bp, A)), a = aim(u), m = pMid(A, Bp); return C(c, r, r, u[3], m[0], m[1], m[2], seg || 6, a[0], 0, a[1]); }
// cono con la base en P y la punta hacia la dirección d
function spike(c, r, h, P, d, seg) { var u = nrm(d), a = aim(u), m = pAdd(P, u, h / 2); return K(c, r, h, m[0], m[1], m[2], seg || 5, a[0], 0, a[1]); }
// placa plana de ancho w y grosor t que va de A a Bp
function plate(c, w, t, A, Bp, sharp) { var u = nrm(pSub(Bp, A)), a = aim(u), m = pMid(A, Bp); return (sharp ? SH : B)(c, w, u[3], t, m[0], m[1], m[2], a[0], 0, a[1]); }
// punto del agarre: a distancia d de la mano H a lo largo de un asta inclinada th hacia delante
function ax(th) { return [0, Math.cos(th), Math.sin(th)]; }
function nz(th) { return [0, -Math.sin(th), Math.cos(th)]; }   // perpendicular "hacia delante" del asta
function at(H, th, d, e, f) { var u = ax(th), n = nz(th); return [H[0] + (f || 0), H[1] + u[1] * d + n[1] * (e || 0), H[2] + u[2] * d + n[2] * (e || 0)]; }
function pole(c, r, len, H, th, g, seg) { var u = ax(th), m = pAdd(H, u, len * (0.5 - g)); return C(c, r, r, len, m[0], m[1], m[2], seg || 6, th); }
function lash(c, r, H, th, d, f) { var p = at(H, th, d, 0, f); return C(c, r, r, 0.034, p[0], p[1], p[2], 7, th); }

/* cabeza de orco: cráneo hundido, ceño marcado, mandíbula adelantada, colmillos grandes y orejas puntiagudas */
function orcHead(x, y, z, r, o) {
  o = o || {};
  var sk = o.sk || OSK, sd = o.sd || OSK_D, P = [];
  P.push((o.lo ? L.sphl : S)(sk, r, x, y, z, 1.04, 0.94, 1.0), L.sphl(sk, r * 0.8, x, y - r * 0.46, z + r * 0.36, 1.18, 0.62, 0.98),
    L.sphl(sd, r * 0.3, x, y + r * 0.2, z + r * 0.84, 1.95, 0.55, 0.62),
    L.sphl(sd, r * 0.17, x, y - r * 0.08, z + r * 0.97, 1.5, 0.8, 0.9),
    mir(function (k) { return [S(o.eye || EYE, r * 0.1, x + r * 0.34 * k, y + r * 0.04, z + r * 0.88), spike(TSK, r * 0.15, r * 0.8, [x + r * 0.42 * k, y - r * 0.55, z + r * 1.0], [0.1 * k, 1, 0.28]),
      spike(sk, r * 0.2, r * 0.9, [x + r * 0.98 * k, y + r * 0.08, z - r * 0.08], [k, 0.55, -0.7])]; }));
  if (o.paint) P.push(mir(function (k) { return [S('T', r * 0.4, x + k * r * 0.52, y - r * 0.16, z + r * 0.8, 0.13, 1, 0.1, 0, -k * 0.55, k * 0.3), S('T', r * 0.4, x + k * r * 0.66, y - r * 0.12, z + r * 0.68, 0.13, 1, 0.1, 0, -k * 0.85, k * 0.3)]; }));
  if (o.scar) P.push(S(OSCAR, r * 0.3, x + r * 0.46 * o.scar, y + r * 0.1, z + r * 0.88, 0.1, 1, 0.1, 0, 0, 0.35 * o.scar));
  if (o.ring) P.push(Rg(GOLD, r * 0.09, r * 0.025, x - r * 1.0, y - r * 0.12, z + r * 0.02, 0, PI / 2));
  return P;
}
/* hombrera con púas */
function spikedPad(x, y, z, r, k, o) {
  o = o || {};
  var P = [Hm(o.c || ORUST, r, x, y, z, 1.05, 1.25, 1.05, 0, 0, -0.32 * k)];
  if (!o.lite) P.push(Rg(o.rim || ORUST_L, r * 1.05, r * 0.1, x - 0.02 * k, y + 0.0, z, PI / 2, 0, -0.32 * k));
  (o.lite ? [[0.45 * k, 0.85, 0], [0.95 * k, 0.3, 0.3]] : [[0.45 * k, 0.85, 0], [0.25 * k, 0.7, 0.62], [0.25 * k, 0.7, -0.62], [0.95 * k, 0.3, 0]]).forEach(function (d) {
    var u = nrm(d); P.push(spike(o.spike || BONE, r * 0.17, r * (o.sl || 0.65), [x + u[0] * r * 0.98 * 1.1, y + u[1] * r * 0.9 - 0.01, z + u[2] * r * 0.98 * 1.1], d, 5));
  });
  return P;
}
/* cráneo (adorno) */
function skull(x, y, z, r, ry) {
  return [S(BONE, r, x, y, z, 1, 0.9, 1.05, 0, ry || 0, 0), S(BONE, r * 0.6, x, y - r * 0.55, z + r * 0.35, 1, 0.7, 0.9, 0, ry || 0, 0), mir(function (k) { return S(DARK, r * 0.24, x + r * 0.4 * k, y + r * 0.04, z + r * 0.88); })];
}
function helmetHorns(x, y, z, r) {
  return [Hm(OMET, r, x, y, z, 1.05, 0.9, 1.05), Rg(OMET_L, r * 1.02, r * 0.1, x, y + 0.01, z, PI / 2), O(OMET_L, r * 0.6, x, y + r * 0.95, z, 0.6, 1.4, 0.6),
    mir(function (k) { return [CP(TSK, r * 0.12, r * 0.24, r * 1.1, x + r * 1.15 * k, y + r * 0.35, z, 0, 0, -1.1 * k), K(TSK, r * 0.13, r * 0.7, x + r * 1.75 * k, y + r * 0.95, z, 6, 0, 0, -0.35 * k)]; })];
}

// escala un grupo de piezas alrededor de un punto (antes de asignar huesos)
function scaleAbout(parts, s, c) {
  var m = new THREE.Matrix4().makeTranslation(c[0], c[1], c[2]).multiply(new THREE.Matrix4().makeScale(s, s, s)).multiply(new THREE.Matrix4().makeTranslation(-c[0], -c[1], -c[2]));
  (function walk(a) { a.forEach(function (q) { if (Array.isArray(q)) walk(q); else if (q) q.m = m.clone().multiply(q.m); }); })(parts);
  return parts;
}
function pScale(p, s, c) { return [c[0] + (p[0] - c[0]) * s, c[1] + (p[1] - c[1]) * s, c[2] + (p[2] - c[2]) * s]; }
function knightHelm(x, y, z, r, plume) {
  return [S(STEEL, r, x, y, z, 1, 1.08, 1.05), B(DARK, r * 1.2, r * 0.16, r * 0.3, x, y - r * 0.05, z + r * 0.92), B(STEEL_D, r * 0.18, r * 0.9, r * 0.3, x, y - r * 0.1, z + r * 0.95),
    Rg(GOLD, r * 0.98, r * 0.09, x, y - r * 0.45, z, PI / 2), plume ? [CP('T', r * 0.2, r * 0.32, r * 1.8, x, y + r * 0.95, z - r * 0.2, -1.0), CP('T', r * 0.16, r * 0.22, r * 1.0, x, y + r * 0.55, z - r * 1.05, -2.4)] : []];
}
function roundPad(x, y, z, r, k, c, trim) {
  return [Hm(c, r, x, y, z, 1.1, 0.95, 1.15, 0, 0, -0.3 * k), Rg(trim, r * 1.05, r * 0.12, x + 0.02 * k, y - 0.01, z, PI / 2, 0, -0.3 * k)];
}
// patas de cuadrúpedo con huesos 9..12
function qleg(c, hoof, x, z, top, r) {
  var id = z > 0 ? (x > 0 ? 9 : 10) : (x > 0 ? 11 : 12);
  return BN(id, [x, top, z], [CP(c, r * 1.25, r, top - 0.03, x, top / 2, z + (z > 0 ? 0.02 : -0.02)), S(hoof, r * 1.05, x, 0.05, z + (z > 0 ? 0.04 : 0.02), 1.1, 0.7, 1.3)]);
}
/* lobo salvaje de monta: pelaje erizado, hocico con colmillos, garras y armadura tosca */
function wleg(c, cd, x, z, front) {
  var id = z > 0 ? (x > 0 ? 9 : 10) : (x > 0 ? 11 : 12), k = x > 0 ? 1 : -1, hip = [x, 0.5, z], P;
  if (front) P = [limb(c, 0.1, 0.06, hip, [x * 1.04, 0.13, z + 0.02])];
  else { var kn = [x * 1.08, 0.3, z + 0.12]; P = [limb(c, 0.125, 0.07, hip, kn), limb(c, 0.07, 0.052, kn, [x * 1.04, 0.12, z - 0.02])]; }
  var pz = z + (front ? 0.06 : 0.04);
  P.push(SH(cd, 0.13, 0.07, 0.2, x * 1.04, 0.045, pz), ring(3, function (i) { return spike(BONE, 0.016, 0.075, [x * 1.04 + (i - 1) * 0.04, 0.035, pz + 0.095], [(i - 1) * 0.15, -0.2, 1], 4); }));
  return BN(id, hip, P);
}
function wolf(c, cd, o) {
  o = o || {};
  var P = [limb(c, 0.25, 0.27, [0, 0.63, -0.26], [0, 0.67, 0.22]), S(c, 0.27, 0, 0.6, -0.3, 1.05, 1.0, 1.1), S(c, 0.3, 0, 0.65, 0.26, 1.0, 1.05, 1.1),
    wleg(c, cd, 0.15, 0.32, true), wleg(c, cd, -0.15, 0.32, true), wleg(c, cd, 0.16, -0.34, false), wleg(c, cd, -0.16, -0.34, false)];
  // cresta de pelo erizado a lo largo del lomo
  for (var i = 0; i < 7; i++) { var z = 0.34 - i * 0.12, yy = 0.9 - Math.abs(i - 2) * 0.012; P.push(spike(FUR_D, 0.055, 0.17, [0, yy - 0.04, z], [0, 1, -0.55], 5)); }
  P.push(BN(13, [0, 0.68, -0.5], [limb(c, 0.06, 0.1, [0, 0.68, -0.5], [0, 0.6, -0.86]), S(FUR_D, 0.09, 0, 0.57, -0.9, 1, 1, 1.5), spike(FUR_D, 0.07, 0.16, [0, 0.55, -1.0], [0, -0.4, -1])]));
  P.push(BN(5, [0, 0.78, 0.4], [limb(c, 0.2, 0.15, [0, 0.76, 0.28], [0, 0.88, 0.6]), S(c, 0.18, 0, 0.9, 0.66, 1.05, 0.95, 1.08), limb(c, 0.095, 0.075, [0, 0.86, 0.74], [0, 0.82, 0.98]), S(DARK, 0.05, 0, 0.84, 1.05, 1.1, 0.8, 0.9),
    limb(cd, 0.06, 0.045, [0, 0.72, 0.7], [0, 0.66, 0.97]), SH(0x7a1a14, 0.11, 0.05, 0.22, 0, 0.76, 0.86),
    mir(function (k) { return [spike(TSK, 0.025, 0.1, [0.045 * k, 0.8, 0.95], [0, -1, 0.1], 4), spike(TSK, 0.022, 0.09, [0.04 * k, 0.69, 0.93], [0, 1, 0.1], 4), S(o.eye || 0xffc020, 0.034, 0.1 * k, 0.94, 0.78), S(FUR_D, 0.05, 0.1 * k, 0.99, 0.78, 1.3, 0.6, 1.2),
      spike(c, 0.075, 0.22, [0.11 * k, 1.02, 0.6], [0.3 * k, 1, -0.35]), spike(FUR_D, 0.055, 0.2, [0.17 * k, 0.88, 0.5], [k, 0.4, -0.6])]; }),
    // collar de hierro con púas
    Rg(OMET, 0.2, 0.04, 0, 0.84, 0.5, PI / 2 - 0.5), ring(5, function (i, a) { return spike(OMET_L, 0.025, 0.1, [Math.sin(a) * 0.21, 0.84 + Math.cos(a) * 0.19 * 0.87, 0.5 - Math.cos(a) * 0.19 * 0.5], [Math.sin(a), Math.cos(a) * 0.87, -Math.cos(a) * 0.5], 4); })]));
  if (o.armor) P.push(SH('T', 0.52, 0.06, 0.5, 0, 0.9, 0.0, 0), Rg(LEATH_D, 0.285, 0.02, 0, 0.65, 0.12, 0), SH(LEATH, 0.36, 0.1, 0.42, 0, 0.93, -0.02),
    SH(OMET, 0.34, 0.3, 0.1, 0, 0.74, 0.585, 0.3), studs([[-0.12, 0.8, 0.64], [0.12, 0.8, 0.64], [-0.12, 0.68, 0.62], [0.12, 0.68, 0.62]]),
    mir(function (k) { return [SH('T', 0.05, 0.3, 0.46, 0.27 * k, 0.76, -0.02), spike(OMET_L, 0.04, 0.14, [0.3 * k, 0.9, 0.26], [k, 1, 0.2])]; }));
  return P;
}
function horse(c, armor) {
  return [CP(c, 0.23, 0.25, 1.05, 0, 0.68, 0, PI / 2), S(c, 0.25, 0, 0.72, 0.3), S(c, 0.24, 0, 0.7, -0.3),
    qleg(c, DARK, 0.15, 0.32, 0.56, 0.06), qleg(c, DARK, -0.15, 0.32, 0.56, 0.06), qleg(c, DARK, 0.15, -0.34, 0.56, 0.065), qleg(c, DARK, -0.15, -0.34, 0.56, 0.065),
    BN(5, [0, 0.9, 0.42], [CP(c, 0.1, 0.13, 0.55, 0, 1.0, 0.52, -0.55), CP(c, 0.08, 0.1, 0.46, 0, 1.18, 0.72, PI / 2 - 0.25), B(DARK, 0.06, 0.34, 0.2, 0, 1.08, 0.44, -0.55), mir(function (k) { return K(c, 0.04, 0.12, 0.06 * k, 1.34, 0.64, 6); }),
      armor ? [B(STEEL, 0.2, 0.2, 0.36, 0, 1.22, 0.74, 0.25), O(STEEL, 0.1, 0, 1.36, 0.64, 0.6, 1.4, 0.6)] : []]),
    BN(13, [0, 0.74, -0.52], [CP(DARK, 0.05, 0.09, 0.5, 0, 0.55, -0.62, -2.6)]),
    armor ? [B('T', 0.52, 0.34, 0.9, 0, 0.68, 0), B(GOLD, 0.54, 0.05, 0.92, 0, 0.86, 0), B(LEATH_D, 0.46, 0.08, 0.36, 0, 0.92, -0.04)] : []];
}
function riderArms(c, fore, hand, y, s, weapon, shield, rangedW) {
  var pr = [s + 0.04, y + 0.18, -0.02], pl = [-(s + 0.04), y + 0.18, -0.02];
  return [BN(rangedW ? 14 : 4, pr, [CP(c, 0.065, 0.06, 0.28, s + 0.06, y + 0.06, 0, 0, 0, 0.15), CP(fore, 0.06, 0.055, 0.25, s + 0.08, y - 0.12, 0.08, -0.7), S(hand, 0.065, s + 0.09, y - 0.22, 0.18), weapon || []]),
    BN(3, pl, [CP(c, 0.065, 0.06, 0.28, -(s + 0.06), y + 0.06, 0, 0, 0, -0.15), CP(fore, 0.06, 0.055, 0.25, -(s + 0.08), y - 0.12, 0.06, -0.5), S(hand, 0.065, -(s + 0.09), y - 0.2, 0.14), shield || []])];
}
function stoneBase(w, d, h, c, c2) { return [B(c2 || STONE_D, w + 0.12, 0.12, d + 0.12, 0, 0.06, 0), B(c, w, h, d, 0, 0.12 + h / 2, 0)]; }

/* ---------- piezas de edificios ---------- */
function palisade(h, n, logH, ends) {
  var P = [], step = (2 * h) / n;
  [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d, side) {
    for (var i = 0; i < n; i++) {
      var t = -h + step * (i + 0.5), x = d[0] ? d[0] * h : t, z = d[1] ? d[1] * h : t;
      if (side === 2 && Math.abs(t) < h * 0.32) continue;
      var lh = logH * (0.85 + ((i * 7 + side * 3) % 5) * 0.06);
      P.push(C(LOG, 0.1, 0.11, lh, x, lh / 2, z, 6), C(LOG_END, 0.1, 0.1, 0.02, x, lh + 0.01, z, 6));
      if (i % 3 === 1) P.push(C(OMET_L, 0.115, 0.115, 0.07, x, lh * 0.62, z, 6));
    }
  });
  return P;
}
function roofStripes(len, h, d, x, y, z, n, c) { // franjas que siguen las dos caídas de un techo a dos aguas
  var P = [], half = d / 2, ang = Math.atan2(h, half), sl = Math.sqrt(h * h + half * half);
  for (var i = 0; i < n; i++) { var xx = x - len / 2 + (i + 0.5) * len / n; [1, -1].forEach(function (k) { P.push(B(c, 0.06, 0.03, sl, xx, y + 0.02, z + k * half / 2 + k * 0.01, ang * k)); }); }
  return P;
}
function coneBands(r, h, y0, n, c) { var P = []; for (var i = 1; i <= n; i++) { var t = i / (n + 1); P.push(Rg(c, r * (1 - t) + 0.01, 0.03, 0, y0 + h * t, 0, PI / 2)); } return P; }
function crenels(w, d, y, c, n) {
  var P = [], sz = Math.min(w, d) / (n * 2);
  for (var i = 0; i < n; i++) { var t = -w / 2 + (i + 0.5) * w / n; P.push(B(c, sz, sz, sz, t, y, d / 2 - sz / 2), B(c, sz, sz, sz, t, y, -d / 2 + sz / 2)); }
  for (i = 0; i < n; i++) { var u = -d / 2 + (i + 0.5) * d / n; P.push(B(c, sz, sz, sz, w / 2 - sz / 2, y, u), B(c, sz, sz, sz, -w / 2 + sz / 2, y, u)); }
  return P;
}
function roundTower(x, z, r, h, c, roofC, roofH) {
  return [C(c, r * 0.92, r, h, x, h / 2, z, 10), Rg(STONE_D, r * 0.98, r * 0.08, x, h * 0.35, z, PI / 2), C(STONE_D, r * 1.12, r * 1.12, 0.12, x, h + 0.06, z, 10),
    ring(6, function (i, a) { return B(c, 0.14, 0.16, 0.14, x + Math.sin(a) * r, h + 0.2, z + Math.cos(a) * r, 0, a); }),
    roofC ? [K(roofC, r * 1.05, roofH || r * 2, x, h + 0.12 + (roofH || r * 2) / 2, z, 10), S(GOLD, 0.06, x, h + 0.14 + (roofH || r * 2), z)] : [],
    B(DARK, 0.1, 0.22, 0.04, x + Math.sin(0.6) * r * 0.97, h * 0.6, z + Math.cos(0.6) * r * 0.97, 0, 0.6)];
}
function banner(x, y, z, h, w, ry) { return [C(WOOD_D, 0.025, 0.025, h + 0.2, x, y + (h + 0.2) / 2 - 0.1, z, 5), B('T', 0.03, h * 0.45, w, x, y + h - h * 0.22, z + w / 2, 0, ry || 0), K(GOLD, 0.04, 0.1, x, y + h + 0.12, z, 5)]; }
function hangBanner(x, y, z, w, h) { return [B('T', w, h, 0.03, x, y, z), B(GOLD, w * 1.05, 0.05, 0.05, x, y + h / 2, z), K('T', w * 0.5, h * 0.22, x, y - h / 2 - h * 0.1, z, 3, PI, PI / 6), O(GOLD, w * 0.35, x, y + h * 0.08, z + 0.02, 1, 1, 0.2)]; }
function tusk(x, y, z, len, rx, rz) { return [K(TSK, len * 0.13, len * 0.6, x, y, z, 6, rx, 0, rz), K(TSK, len * 0.08, len * 0.5, x + Math.sin(rz || 0) * -len * 0.45, y + len * 0.42, z + Math.sin(rx || 0) * len * 0.35, 6, (rx || 0) * 0.4, 0, (rz || 0) * 0.3)]; }
function spikes(r, y, n, len, c) { return ring(n, function (i, a) { return K(c || BONE, 0.05, len, Math.sin(a) * r, y, Math.cos(a) * r, 4, Math.cos(a) * 1.1, 0, -Math.sin(a) * 1.1); }); }
function barrel(x, y, z, s) { return [C(WOOD, 0.16 * s, 0.14 * s, 0.38 * s, x, y + 0.19 * s, z, 8), Rg(OMET, 0.155 * s, 0.015, x, y + 0.08 * s, z, PI / 2), Rg(OMET, 0.155 * s, 0.015, x, y + 0.3 * s, z, PI / 2)]; }
function crate(x, y, z, s, ry) { return [B(WOOD_L, 0.34 * s, 0.34 * s, 0.34 * s, x, y + 0.17 * s, z, 0, ry || 0), B(WOOD_D, 0.36 * s, 0.05, 0.36 * s, x, y + 0.3 * s, z, 0, ry || 0)]; }
// architectural & decorative prop helpers
function litWin(x, y, z, w, h, ry) {
  var r = ry || 0, cx = Math.sin(r) * 0.02, cz = Math.cos(r) * 0.02;
  return [B(0x3a2c22, w + 0.09, h + 0.09, 0.04, x, y, z, 0, r), B(0xffd27a, w, h, 0.03, x + cx, y, z + cz, 0, r),
    B(0x3a2c22, 0.03, h + 0.02, 0.04, x + cx * 1.6, y, z + cz * 1.6, 0, r), B(0x3a2c22, w + 0.02, 0.03, 0.04, x + cx * 1.6, y + h * 0.08, z + cz * 1.6, 0, r),
    B(STONE_D, w + 0.12, 0.05, 0.08, x + cx * 1.5, y - h / 2 - 0.04, z + cz * 1.5, 0, r)];
}
function brazier(x, y, z, s, cf) {
  s = s || 1; cf = cf || FIRE;
  return [C(OMET, 0.13 * s, 0.18 * s, 0.28 * s, x, y + 0.14 * s, z, 6), C(OMET_L, 0.2 * s, 0.12 * s, 0.14 * s, x, y + 0.32 * s, z, 7),
    Rg(OMET, 0.18 * s, 0.025 * s, x, y + 0.38 * s, z, PI / 2), K(cf, 0.15 * s, 0.3 * s, x, y + 0.5 * s, z, 6), K(0xffe082, 0.08 * s, 0.22 * s, x, y + 0.49 * s, z, 5)];
}
function wallTorch(x, y, z, s) {
  s = s || 1;
  return [B(OMET, 0.05 * s, 0.16 * s, 0.08 * s, x, y, z), C(WOOD_D, 0.03 * s, 0.02 * s, 0.24 * s, x, y + 0.1 * s, z + 0.09 * s, 5, 0.35),
    K(FIRE, 0.06 * s, 0.16 * s, x, y + 0.26 * s, z + 0.14 * s, 5), K(0xffe082, 0.035 * s, 0.1 * s, x, y + 0.25 * s, z + 0.14 * s, 5)];
}
function buttress(x, z, w, d, h, c) {
  return [B(c || STONE_D, w, h, d, x, h / 2, z), Wd(STONE_L, w * 1.04, 0.28, d * 1.06, x, h + 0.12, z)];
}
function totemPole(x, y, z, h) {
  return [C(LOG, 0.075, 0.095, h, x, y + h / 2, z, 6), C('T', 0.105, 0.105, 0.16, x, y + h * 0.52, z, 6),
    B(WOOD_D, 0.46, 0.06, 0.06, x, y + h * 0.78, z), S(BONE, 0.12, x, y + h + 0.06, z + 0.02, 1, 0.9, 1.1),
    mir(function (k) { return [K(TSK, 0.035, 0.22, x + 0.14 * k, y + h + 0.12, z, 5, 0, 0, -0.9 * k), B('T', 0.08, 0.32, 0.02, x + 0.2 * k, y + h * 0.6, z)]; })];
}
function shieldCrest(x, y, z, r, ry) {
  var q = ry || 0;
  return [C(OMET, r, r, 0.04, x, y, z, 9, PI / 2, 0, q), C('T', r * 0.84, r * 0.84, 0.05, x, y, z, 9, PI / 2, 0, q), S(GOLD, r * 0.24, x + Math.sin(q) * 0.03, y, z + Math.cos(q) * 0.03)];
}
function sashimono(x, y, z, h, w) {
  return [rod(WOOD_D, 0.018, [x, y - 0.15, z], [x, y + h, z], 5), rod(WOOD_D, 0.016, [x, y + h, z], [x, y + h, z - w], 5),
    B('T', 0.024, h * 0.66, w, x, y + h * 0.64, z - w * 0.5), B(GOLD, 0.028, 0.04, w * 1.02, x, y + h * 0.32, z - w * 0.5),
    O(GOLD, w * 0.24, x + 0.02, y + h * 0.72, z - w * 0.5, 0.25, 1, 1), S(GOLD, 0.035, x, y + h + 0.04, z)];
}


var M = {};

/* ======================= HUMANOS ======================= */
/* Caballeros de verdad: armadura de placas por capas, bordes dorados, cota de malla, tabardos y capas del color del equipo.
   Los miembros se construyen entre articulaciones (limb) y las armas se agarran con pole/at, como en los orcos. */
var MAIL = 0x8a929c, SKINH = 0xf0c49a;
function humHead(x, y, z, r, o) {
  o = o || {};
  var P = [S(SKINH, r, x, y, z, 1, 1.06, 1.0), S(0xe0a888, r * 0.17, x, y - r * 0.1, z + r * 0.96, 1, 1.3, 1.2),
    mir(function (k) { return [S(0x3a2a20, r * 0.1, x + r * 0.36 * k, y + r * 0.1, z + r * 0.9), S(SKINH, r * 0.22, x + r * 0.98 * k, y - r * 0.04, z, 0.5, 1, 0.8)]; })];
  if (o.beard) P.push(S(o.beard, r * 0.78, x, y - r * 0.55, z + r * 0.28, 1.05, 0.95, 0.8));
  if (o.hair) P.push(S(o.hair, r * 1.06, x, y + r * 0.12, z - r * 0.1, 1.0, 1.0, 1.0));
  return P;
}
// yelmo cerrado con visera, cresta y penacho del equipo
function greatHelm(x, y, z, r, o) {
  o = o || {};
  var P = [S(STEEL, r * 1.12, x, y, z, 1, 1.1, 1.05), SH(DARK, r * 1.1, r * 0.16, r * 0.3, x, y - r * 0.02, z + r * 1.0), SH(STEEL_D, r * 0.2, r * 0.9, r * 0.3, x, y - r * 0.18, z + r * 1.02),
    C(GOLD, r * 1.0, r * 1.0, r * 0.14, x, y - r * 0.55, z, 9), SH(GOLD, r * 0.12, r * 0.12, r * 2.2, x, y + r * 1.02, z)];
  if (o.plume) P.push(limb('T', r * 0.2, r * 0.16, [x, y + r * 1.05, z - r * 0.9], [x, y + r * 1.25, z + r * 0.05]), limb('T', r * 0.2, r * 0.07, [x, y + r * 1.05, z - r * 0.9], [x, y - r * 0.2, z - r * 1.9]));
  return P;
}
// hombrera de placas en capas: cúpula de acero, segunda placa y borde dorado
function plateShoulder(x, y, z, r, k, o) {
  o = o || {};
  return [Hm(o.c || STEEL, r, x, y, z, 1.1, 1.05, 1.1, 0, 0, -0.3 * k), C(o.trim || GOLD, r * 1.1, r * 1.1, 0.03, x - 0.02 * k, y + 0.005, z, 10, 0, 0, -0.3 * k),
    Hm(o.c || STEEL, r * 0.82, x + 0.1 * k * r, y - r * 0.5, z, 1.1, 0.8, 1.1, 0, 0, -0.45 * k), C(o.trim || GOLD, r * 0.9, r * 0.9, 0.025, x + 0.1 * k * r - 0.01 * k, y - r * 0.5, z, 9, 0, 0, -0.45 * k), S(o.trim || GOLD, 0.02, x + r * 0.6 * k, y + r * 0.45, z + r * 0.55)];
}
// brazalete / canillera de placas: cilindro sobre un tramo del miembro
function greave(c, trim, r, A, Bp, t0, t1) {
  var u = nrm(pSub(Bp, A)), a = pAdd(A, u, u[3] * t0), b = pAdd(A, u, u[3] * t1);
  return [limb(c, r, r * 0.92, a, b), C(trim, r * 1.06, r * 1.06, 0.03, a[0], a[1], a[2], 8, aim(u)[0], 0, aim(u)[1])];
}
// tabardo del color del equipo con emblema dorado
function tabard(w, y0, y1, zf, zb, k) {
  var h = y1 - y0, ym = (y0 + y1) / 2;
  return [SH('T', w, h, 0.035, 0, ym, zf), SH(GOLD, w * 1.04, 0.035, 0.04, 0, y0, zf), SH(GOLD, 0.035, h, 0.04, w / 2, ym, zf), SH(GOLD, 0.035, h, 0.04, -w / 2, ym, zf),
    O(GOLD, w * 0.5, 0, ym + h * 0.12, zf + 0.02, 1, 1.15, 0.2), SH('D', w * 0.9, h * 0.9, 0.035, 0, ym, zb)];
}
function kiteShield(x, y, z, s) {
  return [SH('T', 0.06, 0.62 * s, 0.4 * s, x, y, z), SH(STEEL, 0.075, 0.66 * s, 0.045, x, y, z + 0.2 * s), SH(STEEL, 0.075, 0.66 * s, 0.045, x, y, z - 0.2 * s), SH(STEEL, 0.075, 0.045, 0.44 * s, x, y + 0.31 * s, z),
    Wd('T', 0.06, 0.2 * s, 0.4 * s, x, y - 0.38 * s, z, 0, 0, PI / 2 * 0 + PI), O(GOLD, 0.2 * s, x - 0.045, y + 0.05 * s, z, 0.45, 1, 1), S(GOLD, 0.055 * s, x - 0.04, y + 0.05 * s, z, 0.6, 1, 1)];
}

M.hpe = function (carry) {
  var b = orcBody({ sk: SKINH, W: 0.24, A: 0.062, G: 0.068, lean: 0.12, cd: 0.28, sh: 1.05, hipY: 0.5, hx: 0.1, ul: 0.22, ex: 0.04, cy: 0.8, hdy: 0.09, hdz: 0.06, pants: 0x6a5a40, boot: LEATH_D, bw: 0.14, bl: 0.28, belt: LEATH, sleeve: 0xc4a874, fore: SKINH, chest: CLOTH, hand: SKINH,
    handPos: [0.31, 0.42, 0.24], handLPos: [-0.3, 0.42, 0.2] });
  var H = b.hand, th = 0.55, hy = b.head[1], hz = b.head[2];
  b.T.push(SH('T', 0.26, 0.34, 0.04, 0, 0.4, 0.13), SH('T', 0.2, 0.05, 0.05, 0, 0.58, 0.13), S(LEATH, 0.1, -0.2, 0.46, -0.08, 1, 1.15, 0.9), rod(LEATH_D, 0.025, [-0.2, 1.0, 0.0], [0.15, 0.62, 0.15]), SH(0x9a7a50, 0.34, 0.12, 0.3, 0, 0.7, 0));
  b.H.push(humHead(0, hy, hz, 0.14, { beard: BEARD }), Hm(0xd8b860, 0.2, 0, hy + 0.08, hz, 1.1, 0.6, 1.1), C(0xc89a40, 0.3, 0.3, 0.025, 0, hy + 0.1, hz, 12), Rg('T', 0.17, 0.02, 0, hy + 0.11, hz, PI / 2));
  if (!carry) b.R.push(pole(WOOD, 0.028, 0.8, H, th, 0.22), lash(LEATH_D, 0.035, H, th, 0.1), SH(STEEL_D, 0.06, 0.2, 0.3, at(H, th, 0.68, 0.06)[0], at(H, th, 0.68, 0.06)[1], at(H, th, 0.68, 0.06)[2], th), spike(STEEL, 0.035, 0.12, at(H, th, 0.68, 0.22), nz(th), 4));
  return orcFinish(b);
};

M.hft = function () {
  var b = orcBody({ sk: STEEL, W: 0.3, A: 0.08, G: 0.085, lean: 0.03, cd: 0.32, sh: 1.12, hipY: 0.58, hx: 0.12, ul: 0.26, ex: 0.05, cy: 0.93, hdy: 0.1, hdz: 0.03, pants: MAIL, shin: STEEL, boot: STEEL_D, bw: 0.17, bl: 0.34, belt: LEATH, sleeve: MAIL, fore: STEEL, chest: MAIL, hand: LEATH_D, knee: GOLD,
    handPos: [0.36, 0.55, 0.26], handLPos: [-0.36, 0.58, 0.18] });
  var H = b.hand, th = 0.2, ch = b.shy, hy = b.head[1], hz = b.head[2];
  // peto con relieve, gorjal y cinturón dorado; tabardo del equipo
  b.T.push(CH(STEEL, 0.64, 0.46, 0.34, 0, 0.98, 0.02, b.ln, 0, 0, 1.12), SH(STEEL_D, 0.03, 0.4, 0.03, 0, 0.98, 0.19), mir(function (k) { return Hm(0xe9eef4, 0.1, 0.1 * k, 1.04, 0.15, 1.1, 0.7, 0.9, -1.2); }),
    C(GOLD, 0.2, 0.2, 0.05, 0, ch + 0.08, 0.04, 10), SH(GOLD, 0.34, 0.06, 0.34, 0, 0.55, 0), S(GOLD, 0.045, 0, 0.55, 0.18), tabard(0.3, 0.2, 0.55, 0.19, -0.15), SH('T', 0.4, 0.5, 0.03, 0, 0.92, -0.2),
    mir(function (k) { return [plateShoulder(0.37 * k, ch + 0.07, 0.0, 0.13, k), SH(0x8a929c, 0.12, 0.2, 0.12, 0.16 * k, 0.48, 0.0)]; }));
  b.H.push(greatHelm(0, hy + 0.03, hz, 0.15, { plume: 1 }));
  var E = [b.sx + 0.05, b.shy - 0.26, b.shz + 0.04];
  b.R.push(greave(STEEL, GOLD, 0.075, E, [H[0], H[1] + 0.06, H[2] - 0.07], 0.35, 0.9)[0]);
  // espada recta con cruz dorada, bien agarrada
  b.R.push(pole(LEATH_D, 0.022, 0.2, H, th, 0.5), SH(GOLD, 0.26, 0.04, 0.05, at(H, th, 0.1)[0], at(H, th, 0.1)[1], at(H, th, 0.1)[2], th), plate(0xe9eef4, 0.06, 0.02, at(H, th, 0.12), at(H, th, 0.92), 1), spike(0xe9eef4, 0.03, 0.12, at(H, th, 0.92), ax(th), 4), S(GOLD, 0.035, at(H, th, -0.1)[0], at(H, th, -0.1)[1], at(H, th, -0.1)[2]));
  b.L.push(kiteShield(b.handL[0] - 0.1, b.handL[1] + 0.12, b.handL[2] + 0.02, 1));
  return orcFinish(b);
};

M.hcb = function () {
  var b = orcBody({ sk: SKINH, W: 0.27, A: 0.07, G: 0.075, lean: 0.06, cd: 0.3, sh: 1.1, hipY: 0.54, hx: 0.11, ul: 0.2, ex: 0.04, cy: 0.87, hdy: 0.1, hdz: 0.04, pants: 0x5a5040, boot: LEATH_D, bw: 0.15, bl: 0.3, belt: LEATH, sleeve: 0x8a6a48, fore: LEATH, chest: LEATH, hand: LEATH_D, ranged: 1,
    handPos: [0.2, 0.98, 0.32], handLPos: [-0.08, 1.0, 0.62] });
  var H = b.hand, hy = b.head[1], hz = b.head[2], ch = b.shy;
  b.T.push(CH(MAIL, 0.56, 0.3, 0.32, 0, 0.9, 0.02, b.ln, 0, 0, 1.1), SH('T', 0.3, 0.46, 0.035, 0, 0.62, 0.17), SH(GOLD, 0.3, 0.035, 0.04, 0, 0.4, 0.17), SH('T', 0.42, 0.7, 0.04, 0, 0.78, -0.18),
    limb(LEATH_D, 0.07, 0.065, [0.12, 0.66, -0.22], [0.2, 1.06, -0.26]), mir(function (k) { return plateShoulder(0.3 * k, ch + 0.04, 0, 0.085, k, { c: LEATH, trim: GOLD_D }); }),
    ring(3, function (i) { return [rod(WOOD_L, 0.011, [0.17 + i * 0.03, 1.0, -0.26], [0.2 + i * 0.03, 1.2, -0.27], 4), spike(STEEL_D, 0.02, 0.07, [0.2 + i * 0.03, 1.2, -0.27], [0, 1, 0], 4)]; }));
  b.H.push(humHead(0, hy, hz, 0.135, {}), Hm('T', 0.17, 0, hy + 0.05, hz - 0.01, 1.05, 0.9, 1.05), spike('T', 0.1, 0.22, [0, hy + 0.17, hz - 0.03], [0, 0.4, -1], 6), C(LEATH_D, 0.17, 0.17, 0.03, 0, hy + 0.05, hz - 0.01, 9));
  // ballesta de madera y acero con ambos brazos
  b.R.push(rod(WOOD, 0.032, [H[0], H[1] - 0.04, H[2] - 0.3], [H[0] - 0.08, H[1] + 0.0, H[2] + 0.62], 6), SH(WOOD_D, 0.07, 0.12, 0.16, H[0], H[1] - 0.09, H[2] - 0.02, 0.3), SH(STEEL_D, 0.64, 0.045, 0.06, H[0] - 0.06, H[1] + 0.02, H[2] + 0.5),
    SH(0xd8d0c0, 0.62, 0.012, 0.012, H[0] - 0.06, H[1] + 0.02, H[2] + 0.4), SH(STEEL, 0.05, 0.05, 0.1, H[0] - 0.05, H[1] + 0.05, H[2] + 0.1), SH(STEEL, 0.015, 0.015, 0.22, H[0] - 0.06, H[1] + 0.06, H[2] + 0.2));
  return orcFinish(b);
};

M.hpa = function () {
  var b = orcBody({ sk: 0xf6f4ee, W: 0.33, A: 0.088, G: 0.095, lean: 0.03, cd: 0.36, sh: 1.2, hipY: 0.62, hx: 0.13, ul: 0.29, ex: 0.06, cy: 1.0, hdy: 0.12, hdz: 0.03, pants: 0xd4d9e0, shin: GOLD, boot: GOLD_D, bw: 0.19, bl: 0.36, belt: GOLD_D, sleeve: 0xd4d9e0, fore: GOLD, chest: 0xd4d9e0, hand: GOLD_D, knee: GOLD,
    handPos: [0.4, 0.62, 0.3], handLPos: [-0.3, 0.9, 0.42] });
  var H = b.hand, th = 0.1, ch = b.shy, hy = b.head[1], hz = b.head[2];
  b.T.push(CH(0xf3f0e8, 0.74, 0.5, 0.38, 0, 1.05, 0.02, b.ln, 0, 0, 1.15), SH(GOLD, 0.05, 0.46, 0.04, 0, 1.05, 0.21), O(GOLD, 0.2, 0, 1.12, 0.21, 1, 1.1, 0.3), C(GOLD, 0.24, 0.24, 0.06, 0, ch + 0.08, 0.04, 10), SH(GOLD, 0.42, 0.08, 0.4, 0, 0.6, 0), O(GOLD, 0.1, 0, 0.6, 0.21, 1, 1, 0.4),
    tabard(0.34, 0.2, 0.6, 0.22, -0.18), Tz('T', 0.62, 0.5, 0.95, 0.04, 0, 0.98, -0.25, 0.04), SH(GOLD, 0.64, 0.05, 0.05, 0, 1.44, -0.24),
    Rg(0xffe082, 0.32, 0.032, 0, hy + 0.03, hz - 0.21, 0.1), ring(4, function (i, a) { return O(0xfff0a0, 0.05, Math.sin(a) * 0.34, hy + 0.03 + Math.cos(a) * 0.34, hz - 0.21, 0.8, 1.3, 0.5); }),
    mir(function (k) { return [plateShoulder(0.42 * k, ch + 0.07, 0.0, 0.14, k, { c: 0xe9eef4, trim: GOLD }), spike(GOLD, 0.04, 0.16, [0.5 * k, ch + 0.2, 0], [0.4 * k, 1, 0], 5), B(WOOD_D, 0.04, 0.24, 0.18, 0.22 * k, 0.55, 0.14, 0, 0, 0.1 * k)]; }));
  b.H.push(humHead(0, hy + 0.02, hz + 0.02, 0.17, { beard: BEARD_W }), Hm(GOLD, 0.185, 0, hy + 0.09, hz, 1.05, 0.7, 1.05), C(GOLD_D, 0.19, 0.19, 0.03, 0, hy + 0.09, hz, 10),
    mir(function (k) { return [Wd(GOLD, 0.03, 0.2, 0.18, 0.2 * k, hy + 0.12, hz - 0.04, 0, 0, 0.7 * k), Wd(0xf3f0e8, 0.03, 0.16, 0.14, 0.26 * k, hy + 0.2, hz - 0.04, 0, 0, 1.0 * k)]; }), S(0x7fe0ff, 0.025, 0, hy + 0.1, hz + 0.16));
  // martillo sagrado a dos manos con runas brillantes
  var hd = at(H, th, 1.0);
  b.R.push(pole(WOOD_D, 0.034, 1.4, H, th, 0.3), lash(GOLD, 0.04, H, th, 0.0), lash(GOLD, 0.04, H, th, 0.2), SH(GOLD, 0.3, 0.2, 0.2, hd[0], hd[1] + 0.12, hd[2] + 0.02, th), SH(0xf3f0e8, 0.34, 0.06, 0.24, hd[0], hd[1] + 0.12, hd[2] + 0.02, th),
    O(0x8ae8ff, 0.11, hd[0], hd[1] + 0.12, hd[2] + 0.14, 1, 1, 0.5), O(0x8ae8ff, 0.09, hd[0], hd[1] + 0.12, hd[2] - 0.11, 1, 1, 0.5), S(0xfff0a0, 0.06, hd[0], hd[1] + 0.26, hd[2] + 0.02), S(GOLD, 0.06, at(H, th, -0.2)[0], at(H, th, -0.2)[1], at(H, th, -0.2)[2]));
  return orcFinish(b);
};

function robedMage(o) {
  o = o || {};
  var ROBE = o.robe || 0xe9e2f2, HAIR = o.hair || 0xf2d880, b = orcBody({ sk: SKINH, W: 0.19, A: 0.05, G: 0.06, lean: 0.06, cd: 0.22, sh: 1.0, hipY: 0.6, hx: 0.09, ul: 0.22, ex: 0.05, cy: 1.0, hdy: 0.12, hdz: 0.03, noLegs: 1, pants: ROBE, belt: GOLD, sleeve: 'T', fore: SKINH, chest: ROBE, hand: SKINH,
    handPos: [0.3, 0.84, 0.22], handLPos: [-0.26, 0.82, 0.3] });
  var H = b.hand, th = 0.12, hy = b.head[1], hz = b.head[2], ch = b.shy;
  b.T.push(C('T', 0.2, 0.42, 0.75, 0, 0.4, 0, 12), ring(10, function (i, a) { return spike(i % 2 ? 'T' : 'D', 0.06, 0.12, [Math.sin(a) * 0.4, 0.05, Math.cos(a) * 0.4], [0, -1, 0], 4); }), C(GOLD, 0.43, 0.43, 0.04, 0, 0.08, 0, 12), C(GOLD, 0.205, 0.205, 0.05, 0, 0.76, 0, 10),
    SH('D', 0.26, 0.52, 0.04, 0, 0.5, 0.3), O(GOLD, 0.12, 0, 0.62, 0.32, 1, 1.2, 0.3), SH(GOLD, 0.26, 0.05, 0.26, 0, 0.78, 0), CH(ROBE, 0.36, 0.2, 0.24, 0, 1.0, 0.02, b.ln, 0, 0, 1.0), SH('D', 0.4, 0.8, 0.04, 0, 0.9, -0.2),
    mir(function (k) { return [Hm(GOLD, 0.07, 0.24 * k, ch + 0.05, 0, 1.1, 0.8, 1.1, 0, 0, -0.3 * k), Wd('T', 0.12, 0.18, 0.18, 0.27 * k, 0.66, 0.1, 0, 0, 0)]; }));
  if (o.hat) b.H.push(humHead(0, hy, hz, 0.135, { hair: HAIR }), C(ROBE, 0.2, 0.2, 0.025, 0, hy + 0.09, hz, 12), C(ROBE, 0.012, 0.12, 0.34, 0, hy + 0.27, hz - 0.01, 9), C('T', 0.125, 0.125, 0.04, 0, hy + 0.12, hz - 0.01, 9), S(GOLD, 0.03, 0, hy + 0.2, hz + 0.115), limb(HAIR, 0.12, 0.05, [0, hy - 0.02, hz - 0.12], [0, 0.78, -0.2]));
  else if (o.hood) b.H.push(humHead(0, hy, hz, 0.135, { hair: HAIR }), Hm(ROBE, 0.17, 0, hy + 0.03, hz - 0.03, 1.05, 1.0, 1.05), C(GOLD, 0.15, 0.15, 0.025, 0, hy + 0.1, hz + 0.01, 10), S('T', 0.04, 0, hy + 0.13, hz + 0.14), limb(ROBE, 0.12, 0.1, [0, hy + 0.02, hz - 0.14], [0, 0.8, -0.22]));
  else b.H.push(humHead(0, hy, hz, 0.135, { hair: HAIR }), C(GOLD, 0.15, 0.15, 0.025, 0, hy + 0.09, hz, 10), S(0x7fe0ff, 0.03, 0, hy + 0.1, hz + 0.145), limb(HAIR, 0.1, 0.07, [0, hy + 0.0, hz - 0.13], [0, 0.78, -0.22]), S(HAIR, 0.07, 0, 0.7, -0.2));
  var tp = at(H, th, 1.28);
  b.R.push(pole(WOOD_D, 0.024, 1.55, H, th, 0.3), lash(GOLD, 0.03, H, th, 0.05), C(GOLD, 0.07, 0.04, 0.12, at(H, th, 1.1)[0], at(H, th, 1.1)[1], at(H, th, 1.1)[2], 6, th), O(o.orb || 0x8ae8ff, o.top === 'sun' ? 0.11 : 0.14, tp[0], tp[1], tp[2], 1, 1.4, 1),
    mir(function (k) { var p = at(H, th, 1.14); return spike(GOLD, 0.02, 0.12, p, [0.7 * k, 0.8, 0], 4); }));
  if (o.top === 'sun') b.R.push(Rg(GOLD, 0.17, 0.02, tp[0], tp[1], tp[2], 0, 0, 0), ring(8, function (i, a) { return spike(GOLD, 0.02, 0.1, [tp[0] + Math.sin(a) * 0.17, tp[1] + Math.cos(a) * 0.17, tp[2]], [Math.sin(a), Math.cos(a), 0], 4); }));
  else b.R.push(Rg(o.orb || 0x8ae8ff, 0.2, 0.016, tp[0], tp[1], tp[2], PI / 2 - 0.3, 0.3));
  b.L.push(B(o.book || 0x5a2820, 0.14, 0.18, 0.06, b.handL[0], b.handL[1] + 0.06, b.handL[2] + 0.04, 0.3, 0.2), S(o.orb || 0x8ae8ff, 0.04, b.handL[0], b.handL[1] + 0.08, b.handL[2] + 0.08));
  return orcFinish(b);
}
M.hso = function () { return robedMage({ orb: 0x38e0ff, book: 0x2a4a88 }); };
M.hpr = function () { return robedMage({ robe: 0xf7f3ea, hair: 0x8a6a48, hood: 1, top: 'sun', orb: 0xfff0a0, book: 0x8a6a2a }); };
M.hmg = function () { return robedMage({ robe: 0x2a3a86, hair: 0xd8d8e0, hat: 1, orb: 0xff7a40, book: 0x5a1a1a }); };

/* caballo de guerra: cuello con crines, testera y peto de acero, gualdrapa con emblema */
function warhorse(c, o) {
  o = o || {};
  var P = [limb(c, 0.27, 0.29, [0, 0.8, -0.34], [0, 0.84, 0.3]), S(c, 0.31, 0, 0.84, 0.32, 1, 1.02, 1.05), S(c, 0.3, 0, 0.82, -0.38, 1, 1, 1.05)];
  [[0.16, 0.36, 1], [-0.16, 0.36, 1], [0.17, -0.4, 0], [-0.17, -0.4, 0]].forEach(function (q) {
    var x = q[0], z = q[1], id = z > 0 ? (x > 0 ? 9 : 10) : (x > 0 ? 11 : 12), hip = [x, 0.7, z], L2;
    if (q[2]) L2 = [limb(c, 0.1, 0.06, hip, [x * 1.02, 0.28, z + 0.02]), limb(c, 0.06, 0.045, [x * 1.02, 0.28, z + 0.02], [x * 1.02, 0.09, z])];
    else { var kn = [x * 1.04, 0.38, z + 0.14]; L2 = [limb(c, 0.13, 0.065, hip, kn), limb(c, 0.065, 0.045, kn, [x * 1.04, 0.09, z - 0.04])]; }
    L2.push(C(DARK, 0.065, 0.075, 0.1, x * 1.03, 0.05, z + (q[2] ? 0.02 : -0.03), 7), C(WHITE, 0.058, 0.058, 0.05, x * 1.03, 0.13, z + (q[2] ? 0.02 : -0.03), 7));
    P.push(BN(id, hip, L2));
  });
  for (var i = 0; i < 6; i++) P.push(spike(DARK, 0.04, 0.16, [0, 1.02 + i * 0.045, 0.52 - i * 0.04], [0, 0.5, -1], 4));
  P.push(BN(5, [0, 1.0, 0.4], [limb(c, 0.2, 0.14, [0, 0.98, 0.34], [0, 1.34, 0.62]), limb(c, 0.13, 0.085, [0, 1.38, 0.68], [0, 1.1, 1.0]), S(DARK, 0.05, 0, 1.1, 1.04, 1.4, 1, 1), mir(function (k) { return [spike(c, 0.04, 0.14, [0.07 * k, 1.5, 0.62], [0.2 * k, 1, -0.2], 4), S(0x2a1a10, 0.025, 0.1 * k, 1.36, 0.8)]; }),
    plate(STEEL, 0.16, 0.035, [0, 1.46, 0.7], [0, 1.2, 1.0]), plate(GOLD, 0.045, 0.045, [0, 1.47, 0.7], [0, 1.2, 1.0]), spike(STEEL, 0.03, 0.12, [0, 1.46, 0.7], [0, 1, 0.2], 4),
    mir(function (k) { return plate(STEEL, 0.1, 0.03, [0.115 * k, 1.34, 0.72], [0.085 * k, 1.12, 0.99]); }), limb(DARK, 0.06, 0.05, [0, 1.42, 0.58], [0, 1.52, 0.66])]));
  P.push(BN(13, [0, 0.9, -0.62], [limb(DARK, 0.06, 0.09, [0, 0.9, -0.62], [0, 0.55, -0.92]), limb(DARK, 0.09, 0.05, [0, 0.55, -0.92], [0, 0.2, -0.9])]));
  P.push(SH(STEEL, 0.5, 0.36, 0.1, 0, 0.82, 0.62, 0.25), SH(GOLD, 0.52, 0.05, 0.12, 0, 0.99, 0.6, 0.25), mir(function (k) { return S(GOLD, 0.03, 0.2 * k, 0.9, 0.67); }),
    limb('T', 0.3, 0.3, [0, 0.82, -0.04], [0, 0.84, 0.1]), SH(LEATH, 0.34, 0.08, 0.4, 0, 1.12, 0.0), Rg(LEATH_D, 0.3, 0.02, 0, 0.82, 0.18, 0));
  [1, -1].forEach(function (k) { P.push(SH('T', 0.05, 0.4, 0.62, 0.31 * k, 0.8, -0.04), SH(GOLD, 0.055, 0.04, 0.64, 0.31 * k, 0.6, -0.04), SH(GOLD, 0.055, 0.4, 0.04, 0.31 * k, 0.8, 0.28), O(GOLD, 0.13, 0.33 * k, 0.82, -0.04, 0.3, 1, 1)); });
  return P;
}
M.hkn = function () {
  var y0 = 1.15, b = orcBody({ sk: STEEL, W: 0.28, A: 0.075, G: 0.08, lean: 0.03, cd: 0.3, sh: 1.12, noLegs: 1, dy: y0 - 0.54 - 0.02, cy: 0.93 - 0.02, hdy: 0.1, hdz: 0.03, pants: STEEL, belt: LEATH, sleeve: MAIL, fore: STEEL, chest: MAIL, hand: LEATH_D, hipY: 0.54,
    handPos: [0.32, y0 + 0.2, 0.34], handLPos: [-0.32, y0 + 0.16, 0.2] });
  var H = b.hand, ch = b.shy, hy = b.head[1], hz = b.head[2];
  [1, -1].forEach(function (k) {
    var hip = [0.14 * k, y0 + 0.02, -0.03], kn = [0.35 * k, y0 - 0.2, 0.14], an = [0.37 * k, y0 - 0.5, 0.08];
    b.legs.push(limb(STEEL, 0.085, 0.07, hip, kn), limb(STEEL, 0.07, 0.058, kn, an), SH(GOLD, 0.1, 0.1, 0.06, kn[0], kn[1], kn[2] + 0.08), B(STEEL_D, 0.12, 0.08, 0.26, an[0], an[1] - 0.06, an[2] + 0.06), C(STEEL_D, 0.01, 0.01, 0.3, an[0], an[1] + 0.0, an[2] + 0.04, 4));
  });
  b.T.push(CH(STEEL, 0.6, 0.46, 0.34, 0, y0 + 0.4, 0.02, b.ln, 0, 0, 1.12), SH(GOLD, 0.34, 0.06, 0.34, 0, y0 + 0.14, 0), tabard(0.3, y0 - 0.05, y0 + 0.3, 0.18, -0.15), SH('T', 0.36, 0.5, 0.03, 0, y0 + 0.34, -0.19), C(GOLD, 0.19, 0.19, 0.05, 0, ch + 0.08, 0.04, 10),
    mir(function (k) { return plateShoulder(0.34 * k, ch + 0.06, 0, 0.125, k); }));
  b.H.push(greatHelm(0, hy + 0.03, hz, 0.15, { plume: 1 }));
  // lanza apoyada en el brazo, con pendón y guarda-mano
  var d = nrm([0, -0.07, 1]), A0 = pAdd(H, d, -0.8), B0 = pAdd(H, d, 1.2);
  b.R.push(rod(WOOD, 0.032, A0, B0, 6), spike(STEEL, 0.05, 0.3, B0, d, 6), spike(STEEL, 0.1, 0.12, pAdd(H, d, 0.1), [d[0], d[1], d[2] * -1], 8), SH('T', 0.02, 0.18, 0.3, B0[0], B0[1] - 0.1, B0[2] - 0.2));
  b.L.push(kiteShield(b.handL[0] - 0.1, b.handL[1] + 0.1, b.handL[2] + 0.02, 0.9));
  return [warhorse(0x7a5434), orcFinish(b, 0.88, [0, y0, 0])];
};

M.hea = function () {
  var E = 0x6a4a2a, EL = 0xf4f0e6, y0 = 0.5, P = [S(E, 0.3, 0, 0, 0, 1, 0.85, 1.55), S(0x8a5a2a, 0.22, 0, -0.04, 0.34, 1, 1, 1.1), S(E, 0.2, 0, -0.04, -0.5, 1, 0.7, 1.4), S(EL, 0.22, 0, 0.02, 0.18, 1, 0.9, 0.9)];
  P.push(BN(5, [0, 0.1, 0.4], [limb(EL, 0.14, 0.11, [0, 0.1, 0.4], [0, 0.26, 0.6]), S(EL, 0.14, 0, 0.3, 0.66, 1, 1, 1.1), limb(0xf0c030, 0.06, 0.03, [0, 0.28, 0.76], [0, 0.22, 0.94]), spike(0xf0c030, 0.045, 0.16, [0, 0.24, 0.92], [0, -1, 0.5], 4),
    mir(function (k) { return [S(0x1a1a1a, 0.03, 0.09 * k, 0.34, 0.74), S(E, 0.05, 0.09 * k, 0.37, 0.74, 1.3, 0.5, 1)]; })]));
  [1, -1].forEach(function (k) {
    var sh = [0.17 * k, 0.1, 0.0], e1 = [0.62 * k, 0.22, -0.02], e2 = [1.02 * k, 0.28, -0.1], e3 = [1.4 * k, 0.3, -0.2], W = [limb(E, 0.11, 0.08, sh, e1), limb(E, 0.08, 0.06, e1, e2), limb(0x4a321a, 0.06, 0.035, e2, e3)];
    function ft(c, root, ang, len, wd) { var dx = k * Math.sin(ang), dz = -Math.cos(ang), ry = Math.atan2(Math.cos(ang), k * Math.sin(ang)); return Wd(c, len, 0.04, wd, root[0] + dx * len / 2, root[1], root[2] + dz * len / 2, 0, ry, 0); }
    for (var i = 0; i < 4; i++) W.push(ft(0x8a5a2a, [(0.2 + i * 0.12) * k, 0.2, -0.05], 0.05 * i, 0.3 - i * 0.02, 0.17));
    for (var i2 = 0; i2 < 5; i2++) W.push(ft(i2 % 2 ? 0x4a321a : E, [(0.3 + i2 * 0.19) * k, 0.22 + i2 * 0.012, -0.12 - i2 * 0.02], 0.05 + i2 * 0.07, 0.62 - i2 * 0.03, 0.2));
    for (var j = 0; j < 4; j++) W.push(ft(j % 2 ? EL : 0x4a321a, [e3[0], e3[1] - 0.01 * j, e3[2]], 0.5 + j * 0.3, 0.66 - j * 0.05, 0.14));
    W.push(SH('T', 0.5, 0.045, 0.1, 0.65 * k, 0.215, 0.12, 0, 0, 0.08 * k));
    P.push(BN(k > 0 ? 6 : 7, sh, W));
  });
  P.push(BN(13, [0, -0.02, -0.55], [limb(EL, 0.07, 0.1, [0, -0.02, -0.55], [0, -0.05, -0.95]), SH(EL, 0.1, 0.02, 0.34, -0.1, -0.06, -1.1, 0, 0.2, 0), SH(0xd8d0c0, 0.1, 0.02, 0.34, 0.1, -0.06, -1.1, 0, -0.2, 0), SH(EL, 0.1, 0.02, 0.3, 0, -0.06, -1.16)]));
  mir(function (k) { P.push(limb(0xf0c030, 0.045, 0.035, [0.14 * k, -0.18, 0.06], [0.16 * k, -0.4, 0.14]), ring(3, function (i) { return spike(DARK, 0.022, 0.12, [0.16 * k + (i - 1) * 0.05, -0.4, 0.15], [(i - 1) * 0.2, -0.7, 1], 4); })); });
  var b = orcBody({ sk: STEEL, W: 0.25, A: 0.065, G: 0.07, lean: 0.12, cd: 0.28, sh: 1.1, noLegs: 1, dy: y0 + 0.1 - 0.54, cy: 0.82, hdy: 0.1, hdz: 0.05, pants: STEEL, belt: LEATH, sleeve: MAIL, fore: STEEL, chest: MAIL, hand: LEATH_D, hipY: 0.54, handPos: [0.3, y0 + 0.14, 0.42], handLPos: [-0.12, y0 + 0.12, 0.4] });
  [1, -1].forEach(function (k) {
    var hip = [0.14 * k, y0 + 0.12, 0.1], kn = [0.31 * k, y0 - 0.02, 0.3], an = [0.31 * k, y0 - 0.2, 0.24];
    b.legs.push(limb(STEEL, 0.08, 0.068, hip, kn), limb(STEEL, 0.068, 0.058, kn, an), B(STEEL_D, 0.11, 0.07, 0.22, an[0], an[1] - 0.06, an[2] + 0.04));
  });
  var hy = b.head[1], hz = b.head[2], H = b.hand, th = 0.2;
  b.T.push(CH(STEEL, 0.5, 0.36, 0.28, 0, y0 + 0.44, 0.04, b.ln, 0, 0, 1.12), tabard(0.26, y0 + 0.12, y0 + 0.4, 0.17, -0.13), SH('T', 0.3, 0.4, 0.03, 0, y0 + 0.4, -0.17), mir(function (k) { return plateShoulder(0.3 * k, b.shy + 0.05, b.shz, 0.12, k); }));
  b.H.push(greatHelm(0, hy + 0.03, hz, 0.13, { plume: 1 }));
  b.R.push(pole(WOOD_D, 0.02, 1.3, H, th, 0.3), spike(STEEL, 0.05, 0.26, at(H, th, 0.97), ax(th)), SH('T', 0.02, 0.2, 0.1, at(H, th, 0.84)[0], at(H, th, 0.84)[1], at(H, th, 0.84)[2], th));
  P.push(orcFinish(b, 0.92, [0, y0 + 0.1, 0.1]));
  return P;
};


M.swe = function () {
  var W1 = 0x3b8eea, W2 = 0x70beff, W3 = 0xc8eeff;
  return [S(W1, 0.44, 0, 0.16, 0, 1.18, 0.45, 1.18), C(W1, 0.25, 0.42, 0.42, 0, 0.42, 0, 10), S(W2, 0.34, 0, 0.8, 0, 1.12, 0.98, 0.98),
    O(0x38e0ff, 0.16, 0, 0.82, 0.26, 0.9, 1.15, 0.6), Rg(W3, 0.32, 0.026, 0, 0.56, 0, PI / 2),
    BN(5, [0, 0.96, 0], [S(W3, 0.2, 0, 1.14, 0.04), mir(function (k) { return [S(0xffffff, 0.04, 0.075 * k, 1.15, 0.2), O(W3, 0.07, 0.16 * k, 1.28, -0.02, 0.7, 1.3, 0.7)]; })]),
    mir(function (k) { return BN(k > 0 ? 4 : 3, [0.38 * k, 0.92, 0], [O(W3, 0.13, 0.42 * k, 1.0, 0.0, 1, 1.2, 1), S(W2, 0.16, 0.42 * k, 0.88, 0.02), S(W1, 0.14, 0.5 * k, 0.66, 0.1), S(W3, 0.11, 0.52 * k, 0.46, 0.18)]); }),
    ring(6, function (i, a) { return O(W3, 0.065, Math.sin(a) * 0.4, 1.22 + (i % 2) * 0.14, Math.cos(a) * 0.26, 0.7, 1.3, 0.7); })];
};

/* ======================= ORCOS ======================= */
/* cuerpo de orco: espalda y hombros enormes, brazos gruesos, piernas cortas, postura encorvada.
   Todas las articulaciones están definidas; los miembros se construyen ENTRE ellas, así nada se separa del hueso.
   o: sk piel, W ancho de pecho, A grosor de brazo, G grosor de pierna, lean encorvado, pants, boot, belt, chest (color del peto) */
function orcBody(o) {
  var sk = o.sk || OSK, W = o.W || 0.38, A = o.A || 0.105, G = o.G || 0.11, ln = o.lean == null ? 0.34 : o.lean, dy = o.dy || 0, cy = (o.cy || 0.86) + dy;
  var shy = cy + 0.19, shz = 0.02 + 0.19 * Math.sin(ln), sx = W * 1.16;
  var b = { sk: sk, A: A, sx: sx, shy: shy, shz: shz, legs: [], T: [], R: [], L: [], H: [], ln: ln, head: [0, shy + (o.hdy == null ? 0.1 : o.hdy), shz + (o.hdz == null ? 0.27 : o.hdz)], ar: o.ranged ? 14 : 4, al: o.ranged ? 15 : 3,
    pivR: [sx, shy, shz], pivL: [-sx, shy, shz], hand: o.handPos || [sx + 0.05, 0.46 + dy, 0.38], handL: o.handLPos || [-(sx + 0.05), 0.46 + dy, 0.38] };
  (o.noLegs ? [] : [1, -1]).forEach(function (k) {
    var LH = o.hipY || 0.54, hx = o.hx || 0.16, hip = [hx * k, LH, 0], knee = [hx * 1.25 * k, 0.12 + (LH - 0.12) * 0.43, o.kz == null ? 0.1 : o.kz], ank = [hx * 1.19 * k, 0.12, 0.02], pc = o.pants || sk;
    var lg = [limb(pc, G + 0.02, G, hip, knee), limb(o.shin || sk, G, G * 0.84, knee, ank), B(o.boot || OLEA, o.bw || 0.23, 0.17, o.bl || 0.42, ank[0], 0.085, 0.1)];
    if (o.knee) lg.push(SH(o.knee, G * 1.6, G * 1.4, G * 0.8, knee[0], knee[1], knee[2] + G * 0.75), spike(BONE, 0.03, 0.1, [knee[0], knee[1], knee[2] + G * 1.25], [0, 0.1, 1]));
    var thigh = lg.shift(); BN(k > 0 ? 18 : 19, knee, lg, hip); b.legs.push(BN(k > 0 ? 2 : 1, hip, [thigh]), lg);
  });
  b.T.push(SH(o.pants || sk, o.pw || 0.52, 0.24, 0.36, 0, (o.hipY || 0.54) + 0.04 + dy, 0.0), CH(o.chest || sk, W * 2, 0.56, o.cd || 0.5, 0, cy, 0.02, ln, 0, 0, o.sh || 1.2),
    SH(o.belt || OLEA, W * 1.56, 0.1, 0.4, 0, (o.hipY || 0.54) - 0.04 + dy, 0.0));
  [[1, b.R, b.hand, 4], [-1, b.L, b.handL, 3]].forEach(function (a) {
    var k = a[0], arr = a[1], H = a[2], Sh = [sx * k, shy, shz], E = [(sx + (o.ex == null ? 0.1 : o.ex)) * k, shy - (o.ul || 0.27), shz + 0.04], Wr = [H[0], H[1] + 0.06, H[2] - 0.07];
    b[k > 0 ? "ER" : "EL"] = E; arr.push(limb(o.sleeve || sk, A * 1.08, A * 0.96, Sh, E), limb(o.fore || o.sleeve || sk, A * 0.96, A * 0.86, E, Wr), S(o.hand || sk, A * 1.2, H[0], H[1], H[2]));
  });
  b.hp = [0, shy - 0.02, shz + 0.02];
  return b;
}
function orcFinish(b, s, c) {
  if (s) { scaleAbout([b.T, b.R, b.L, b.H], s, c); b.pivR = pScale(b.pivR, s, c); b.pivL = pScale(b.pivL, s, c); b.hp = pScale(b.hp, s, c); b.ER = pScale(b.ER, s, c); b.EL = pScale(b.EL, s, c); }
  // codo: brazo (hueso 4/3 o 14/15) + antebrazo con mano y arma (16/17 o 21/22) que cuelga del brazo
  var rg = b.ar === 14;
  var foR = b.R.splice(1), foL = b.L.splice(1);
  BN(rg ? 21 : 16, b.ER, foR, b.pivR); BN(rg ? 22 : 17, b.EL, foL, b.pivL);
  BN(b.ar, b.pivR, b.R); BN(b.al, b.pivL, b.L); b.R.push(foR); b.L.push(foL);
  // torso: el pecho y todo lo que lleva gira con la cintura (pantalón y cinturón quedan fijos)
  var tw = b.T.filter(function (q, i) { return i !== 0 && i !== 2; }); BN(20, [0, 0, 0], tw); b.T = [b.T[0], b.T[2], tw];
  BN(5, b.hp, b.H); return [b.legs, b.T, b.R, b.L, b.H]; }
// brazalete con tachuelas sobre el antebrazo
function bracer(A, E, Wr, r, c) { var P = [], u = nrm(pSub(Wr, E)); P.push(limb(c || OLEA, r, r * 0.92, pAdd(E, u, u[3] * 0.38), pAdd(E, u, u[3] * 0.92))); return P; }
function studs(pts, c) { return pts.map(function (p) { return S(c || OMET_L, 0.022, p[0], p[1], p[2]); }); }

M.ope = function (carry) {
  var b = orcBody({ W: 0.33, A: 0.088, G: 0.095, lean: 0.4, cy: 0.8, pants: HIDE, boot: OLEA, belt: OLEA, sleeve: OSK, chest: OSK });
  var H = b.hand, th = 0.55;
  b.T.push(SH('T', 0.3, 0.3, 0.05, 0, 0.36, 0.17, 0.08), SH('D', 0.3, 0.26, 0.05, 0, 0.38, -0.16, -0.06), rod(OLEA, 0.03, [-0.26, 1.08, 0.1], [0.24, 0.62, 0.26]), rod(OLEA, 0.03, [0.26, 1.0, -0.02], [-0.22, 0.6, 0.1]), S(OMET_L, 0.04, 0.0, 0.8, 0.25));
  b.T.push(spikedPad(-0.38, 1.0, 0.05, 0.11, -1, { c: HIDE, rim: OLEA, sl: 0.5 }), Rg('T', 0.1, 0.035, 0.38, 1.0, 0.05, PI / 2));
  b.H.push(orcHead(0, b.head[1] + 0.02, b.head[2] + 0.02, 0.15, { scar: 1 }), SH('T', 0.1, 0.2, 0.04, 0, b.head[1] - 0.02, b.head[2] - 0.17, -0.3), SH('T', 0.2, 0.04, 0.2, 0, b.head[1] + 0.16, b.head[2] - 0.03));
  var ha = at(H, th, 0.0);
  if (!carry) b.R.push(pole(WOOD, 0.03, 0.78, H, th, 0.22), lash(OLEA, 0.036, H, th, 0.12), lash(OLEA, 0.036, H, th, 0.3),
    // pico de minero / hacha tosca: cabeza de hierro atada con cuero
    rod(OMET, 0.04, at(H, th, 0.52, 0.2), at(H, th, 0.52, -0.2)), spike(OMET_L, 0.04, 0.2, at(H, th, 0.52, 0.2), nz(th)), spike(OMET_L, 0.04, 0.16, at(H, th, 0.52, -0.2), [0, -nz(th)[1], -nz(th)[2]]),
    Rg(OLEA, 0.045, 0.014, at(H, th, 0.52)[0], at(H, th, 0.52)[1], at(H, th, 0.52)[2], PI / 2 + th));
  return orcFinish(b);
};

M.ogr = function () {
  var b = orcBody({ W: 0.44, A: 0.125, G: 0.125, lean: 0.42, pants: 0x4a3a2a, boot: OLEA, belt: OLEA, sleeve: OSK, chest: OSK, knee: ORUST });
  var H = b.hand, th = 0.3, ch = b.shy;
  // peto de cuero con tachuelas y cinturón con calavera
  b.T.push(CH(OLEA, 0.9, 0.38, 0.55, 0, 0.74, 0.0, b.ln, 0, 0, 1.0), CH(ORUST, 0.5, 0.18, 0.3, 0, 0.9, 0.2, b.ln + 0.2, 0, 0, 1.0),
    studs([[-0.2, 0.7, 0.3], [-0.07, 0.72, 0.31], [0.07, 0.72, 0.31], [0.2, 0.7, 0.3], [-0.12, 0.6, 0.28], [0.12, 0.6, 0.28]]),
    SH('D', 0.34, 0.3, 0.05, 0, 0.36, 0.22, 0.05), SH(0x2a2018, 0.34, 0.3, 0.05, 0, 0.36, -0.2, -0.05), skull(0, 0.5, 0.23, 0.06), Rg(BONE, 0.04, 0.012, 0.0, 0.5, 0.22, 0),
    skull(0, 0.82, -0.29, 0.07, PI), Tz('T', 0.62, 0.46, 0.8, 0.05, 0, 0.66, -0.255, 0.03));  // capa del color del equipo a la espalda
  b.T.push(spikedPad(-b.sx - 0.04, ch + 0.1, b.shz, 0.2, -1), spikedPad(b.sx + 0.04, ch + 0.1, b.shz, 0.2, 1), Rg('T', 0.2, 0.04, b.sx + 0.05, ch + 0.06, b.shz, PI / 2, 0, -0.32), Rg('T', 0.2, 0.04, -b.sx - 0.05, ch + 0.06, b.shz, PI / 2, 0, 0.32));
  b.H.push(orcHead(0, b.head[1], b.head[2] + 0.02, 0.18, { paint: 1, scar: -1, ring: 1 }), Hm(ORUST, 0.215, 0, b.head[1] + 0.03, b.head[2] + 0.02, 1.0, 0.95, 1.0), C(ORUST_L, 0.222, 0.222, 0.035, 0, b.head[1] + 0.035, b.head[2] + 0.02, 10),
    spike(BONE, 0.045, 0.24, [0.2, b.head[1] + 0.08, b.head[2] + 0.02], [1, 0.5, -0.2]), spike(BONE, 0.045, 0.24, [-0.2, b.head[1] + 0.08, b.head[2] + 0.02], [-1, 0.5, -0.2]));
  // brazalete de hierro con púas en el brazo libre
  b.L.push(limb(ORUST, 0.118, 0.108, pAdd([-(b.sx + 0.1), ch - 0.27, b.shz + 0.04], nrm(pSub([b.handL[0], b.handL[1] + 0.06, b.handL[2] - 0.07], [-(b.sx + 0.1), ch - 0.27, b.shz + 0.04])), 0.1), pAdd([-(b.sx + 0.1), ch - 0.27, b.shz + 0.04], nrm(pSub([b.handL[0], b.handL[1] + 0.06, b.handL[2] - 0.07], [-(b.sx + 0.1), ch - 0.27, b.shz + 0.04])), 0.24)),
    spike(OMET_L, 0.03, 0.12, [-(b.sx + 0.1) - 0.05, b.shy - 0.4, b.shz + 0.14], [-1, 0.1, 0.2]));
  // hacha pesada y tosca: hoja de hierro con muescas, filo brillante y calavera en el pomo
  var hd = at(H, th, 0.98), n = nz(th), u = ax(th);
  b.R.push(pole(WOOD_D, 0.04, 1.3, H, th, 0.2), lash(OLEA, 0.046, H, th, 0.1), lash(OLEA, 0.046, H, th, 0.28), lash(OLEA, 0.046, H, th, 0.46),
    SH(OMET, 0.07, 0.5, 0.4, hd[0], hd[1] + 0.02, hd[2] + 0.02, th), plate(OMET_L, 0.05, 0.05, at(H, th, 0.78, 0.41), at(H, th, 1.28, 0.41), 1),
    spike(ORUST, 0.07, 0.3, at(H, th, 1.0, -0.18), [0, -n[1] * 1 + u[1] * 0.2, -n[2] + u[2] * 0.2]), spike(OMET_L, 0.05, 0.22, at(H, th, 1.28), u),
    S(BLOOD, 0.05, at(H, th, 0.95, 0.3)[0] + 0.04, at(H, th, 0.95, 0.3)[1], at(H, th, 0.95, 0.3)[2]),
    mir(function (k) { var p = at(H, th, 0.78 + 0.14 * (k + 1), 0.41); return spike(OMET_L, 0.03, 0.07, p, [0, -u[1] * 0.2 + n[1], -u[2] * 0.2 + n[2]], 4); }),
    skull(at(H, th, -0.22)[0], at(H, th, -0.22)[1] - 0.03, at(H, th, -0.22)[2], 0.06));
  return orcFinish(b);
};

M.osp = function () {
  var SKL = 0x6f9a52, SKD = 0x4a7438;
  var b = orcBody({ sk: SKL, W: 0.36, A: 0.09, G: 0.1, lean: 0.34, pants: HIDE, boot: OLEA, belt: OLEA, chest: SKL, sleeve: SKL, cy: 0.86 });
  var H = b.hand, th = 0.1;
  b.T.push(CH(0x6a4a2a, 0.76, 0.34, 0.46, 0, 0.76, 0.0, b.ln, 0, 0, 1.0), rod(OLEA, 0.035, [-0.2, 1.1, 0.12], [0.24, 0.62, 0.3]), rod(OLEA, 0.03, [-0.22, 0.62, 0.3], [0.22, 0.62, 0.3]),
    SH('T', 0.3, 0.26, 0.05, 0, 0.38, 0.2), SH('D', 0.3, 0.3, 0.05, 0, 0.38, -0.17),
    skull(0.12, 0.54, 0.22, 0.045), mir(function (k) { return [S(HIDE, 0.12, 0.38 * k, 1.04, 0.04, 1.1, 0.7, 1.1), spike(BONE, 0.03, 0.16, [0.4 * k, 1.1, 0.04], [k, 0.9, 0]), spike(BONE, 0.03, 0.12, [0.36 * k, 1.1, 0.12], [0.5 * k, 0.8, 0.5])]; }));
  // carcaj a la espalda con jabalinas de repuesto
  b.T.push(limb(OLEA, 0.07, 0.065, [0.1, 0.78, -0.3], [0.2, 1.16, -0.33]), Rg(OLEA_L(), 0.07, 0.015, 0.2, 1.15, -0.33, PI / 2 - 0.2, 0, -0.2),
    ring(3, function (i) { var p = [0.1 + i * 0.03 + 0.04, 1.02, -0.32 - i * 0.02]; return [rod(WOOD, 0.012, [p[0], p[1] - 0.1, p[2]], [p[0] + 0.1, p[1] + 0.42, p[2] - 0.05]), spike(OMET_L, 0.025, 0.1, [p[0] + 0.1, p[1] + 0.42, p[2] - 0.05], [0.2, 1, -0.1], 4)]; }));
  b.H.push(orcHead(0, b.head[1], b.head[2], 0.155, { sk: SKL, sd: SKD, paint: 1 }), CP('T', 0.06, 0.06, 0.26, 0, b.head[1] + 0.1, b.head[2] - 0.02, 0, 0, PI / 2), SH('T', 0.04, 0.14, 0.09, 0, b.head[1] + 0.2, b.head[2] - 0.14, -0.4),
    mir(function (k) { return rod(BONE, 0.012, [0.12 * k, b.head[1] + 0.06, b.head[2] - 0.02], [0.2 * k, b.head[1] + 0.22, b.head[2] - 0.12], 4); }));
  // jabalina larga con punta de hierro y trapo del equipo
  var tip = at(H, th, 1.12);
  b.R.push(pole(WOOD_D, 0.024, 1.5, H, th, 0.3), lash(OLEA, 0.03, H, th, 0.0), lash(OLEA, 0.03, H, th, 0.12), spike(OMET_L, 0.05, 0.3, tip, ax(th)), mir(function (k) { return spike(OMET_L, 0.028, 0.11, at(H, th, 1.12), [0.9 * k, -0.5, 0], 4); }),
    SH('T', 0.02, 0.2, 0.1, at(H, th, 0.98)[0], at(H, th, 0.98)[1], at(H, th, 0.98)[2], th), spike(BONE, 0.03, 0.08, at(H, th, 0.6), [1, 0, 0.1], 4));
  return orcFinish(b);
};
function OLEA_L() { return 0x8a5a34; }

/* hacha pesada de un orco: asta, ligaduras, hoja de hierro con muescas y filo brillante. s = tamaño */
function orcAxe(H, th, s, o) {
  o = o || {};
  var u = ax(th), n = nz(th), len = 1.2 * s, hd = at(H, th, len * 0.8), P = [pole(WOOD_D, 0.036 * s, len, H, th, 0.2), lash(OLEA, 0.044 * s, H, th, 0.08), lash(OLEA, 0.044 * s, H, th, 0.26 * s)];
  P.push(SH(o.blade || OMET, 0.065 * s, 0.46 * s, 0.38 * s, hd[0], hd[1], hd[2] + 0.0, th), plate(OMET_L, 0.04 * s, 0.045 * s, at(H, th, len * 0.8 - 0.23 * s, 0.38 * s), at(H, th, len * 0.8 + 0.23 * s, 0.38 * s), 1),
    spike(ORUST, 0.06 * s, 0.26 * s, at(H, th, len * 0.8, -0.18 * s), [0, -n[1], -n[2]]), spike(OMET_L, 0.04 * s, 0.2 * s, at(H, th, len * 0.8 + 0.23 * s), u));
  if (o.dbl) P.push(SH(o.blade || OMET, 0.065 * s, 0.46 * s, 0.38 * s, hd[0], hd[1] - n[1] * 0.0, hd[2], th), plate(OMET_L, 0.04 * s, 0.045 * s, at(H, th, len * 0.8 - 0.23 * s, -0.38 * s), at(H, th, len * 0.8 + 0.23 * s, -0.38 * s), 1));
  P.push(S(BLOOD, 0.04 * s, at(H, th, len * 0.8 - 0.1, 0.1)[0] + 0.035 * s, at(H, th, len * 0.8 - 0.1, 0.1)[1], at(H, th, len * 0.8 - 0.1, 0.1)[2]));
  return P;
}

function axeMaster(o) {
  o = o || {};
  var b = orcBody({ W: o.zerk ? 0.46 : 0.5, A: 0.145, G: 0.135, lean: 0.4, pants: o.zerk ? 0x5a2a22 : 0x3a2a22, boot: OLEA, belt: 'D', sleeve: OSK, chest: OSK, knee: ORUST });
  var H = b.hand, HL = b.handL, ch = b.shy;
  b.T.push(CH(OLEA, 1.04, 0.2, 0.56, 0, 0.7, 0.0, b.ln, 0, 0, 0.95),
    rod(OLEA, 0.04, [-0.34, 1.12, 0.14], [0.34, 0.7, 0.32]), rod(OLEA, 0.04, [0.34, 1.12, 0.14], [-0.34, 0.7, 0.32]), O(GOLD, 0.13, 0.0, 0.92, 0.34, 1, 1, 0.4),
    Tz('T', 0.46, 0.4, 0.5, 0.05, 0, 0.3, 0.2, 0.05), SH(GOLD, 0.4, 0.04, 0.07, 0, 0.06 + 0.12, 0.22), SH(GOLD, 0.44, 0.04, 0.07, 0, 0.5, 0.0 + 0.0),
    Tz('D', 0.6, 0.46, 0.9, 0.05, 0, 0.7, -0.27, 0.03), O(GOLD, 0.2, 0, 0.8, -0.3, 1, 1.2, 0.3), skull(-0.3, 0.46, 0.2, 0.06, 0.3), skull(0.32, 0.46, 0.18, 0.05, -0.3),
    spikedPad(b.sx + 0.04, ch + 0.12, b.shz, 0.23, 1, { sl: 0.9 }), Rg(GOLD, 0.235, 0.02, b.sx + 0.06, ch + 0.1, b.shz, PI / 2, 0, -0.32));
  // hombrera izquierda de piel con huesos
  b.T.push(S(FUR, 0.2, -b.sx - 0.05, ch + 0.12, b.shz, 1.15, 0.85, 1.1), S(FUR_D, 0.14, -b.sx - 0.1, ch + 0.2, b.shz + 0.1, 1.2, 0.8, 1), spike(BONE, 0.035, 0.28, [-b.sx - 0.1, ch + 0.28, b.shz], [-0.5, 1, 0]), spike(BONE, 0.03, 0.22, [-b.sx - 0.05, ch + 0.25, b.shz + 0.14], [-0.3, 1, 0.5]), Rg(GOLD, 0.15, 0.025, -b.sx - 0.1, ch + 0.0, b.shz, PI / 2, 0, 0.3));
  b.H.push(orcHead(0, b.head[1], b.head[2] + 0.03, 0.185, { eye: 0xff5030, paint: 1, scar: 1, ring: 1 }), S(ODARK, 0.07, 0, b.head[1] + 0.2, b.head[2] - 0.06), limb(ODARK, 0.04, 0.025, [0, b.head[1] + 0.18, b.head[2] - 0.06], [0, b.head[1] + 0.12, b.head[2] - 0.28]),
    spike(GOLD, 0.03, 0.06, [0.0, b.head[1] + 0.26, b.head[2] - 0.06], [0, 1, 0]));
  // brazaletes dorados
  [[1, b.R, H], [-1, b.L, HL]].forEach(function (a) { var k = a[0], E = [(b.sx + 0.1) * k, b.shy - 0.27, b.shz + 0.04], Wr = [a[2][0], a[2][1] + 0.06, a[2][2] - 0.07], u = nrm(pSub(Wr, E));
    a[1].push(limb(OLEA, 0.15 * 0.92, 0.15 * 0.84, pAdd(E, u, u[3] * 0.4), pAdd(E, u, u[3] * 0.9)), Rg(GOLD, 0.145, 0.016, pAdd(E, u, u[3] * 0.9)[0], pAdd(E, u, u[3] * 0.9)[1], pAdd(E, u, u[3] * 0.9)[2], PI / 2 - 0.5)); });
  if (o.zerk) {
    var hy2 = b.head[1], hz2 = b.head[2];
    b.H.push(ring(5, function (i) { var a = (i - 2) * 0.28; return spike(0xd02818, 0.05, 0.26, [Math.sin(a) * 0.08, hy2 + 0.2, hz2 - 0.02 - Math.abs(a) * 0.1], [Math.sin(a) * 0.4, 1, -0.5], 4); }));
    b.T.push(mir(function (k) { return spike(OMET_L, 0.045, 0.28, [0.18 * k, 1.02, -0.26], [0.35 * k, 0.85, -0.5], 4); }));
    b.R.push(orcAxe(H, 0.3, 1.0));
  } else {
    b.T.push(sashimono(0.24, 0.92, -0.28, 1.15, 0.44));
    b.R.push(orcAxe(H, 0.32, 1.12, { dbl: 1 }));
  }
  b.L.push(orcAxe(HL, 0.28, 0.82));
  return orcFinish(b);
}
M.obm = function () { return axeMaster(); };
M.obk = function () { return axeMaster({ zerk: 1 }); };

function shaman(o) {
  o = o || {};
  var SKS = o.sk || 0x6a9a58, SKD = o.skd || 0x44683a, ROBE = o.robe || 0x4a3a58, ORB = o.orb || 0x7fe0d0, EYEC = o.eye || 0x7fffe0;
  var b = orcBody({ sk: SKS, W: 0.33, A: 0.085, G: 0.09, lean: 0.5, pants: ROBE, boot: OLEA, belt: OLEA, sleeve: ROBE, fore: SKS, chest: ROBE, cy: 0.84 });
  var H = b.hand, ch = b.shy, th = 0.12;
  // túnica ahumada con dobladillo rasgado y fajín del color del equipo
  b.T.push(C(ROBE, 0.24, 0.4, 0.62, 0, 0.36, 0.0, 10), ring(10, function (i, a) { return spike(i % 2 ? ROBE : 0x372b44, 0.07, 0.17, [Math.sin(a) * 0.38, 0.09, Math.cos(a) * 0.38], [Math.sin(a) * 0.1, -1, Math.cos(a) * 0.1], 4); }),
    Rg('T', 0.27, 0.05, 0, 0.62, 0, PI / 2), SH('T', 0.14, 0.4, 0.04, 0.0, 0.42, 0.3), SH('T', 0.14, 0.34, 0.04, -0.12, 0.45, -0.29),
    CH(0x6a5a78, 0.62, 0.26, 0.44, 0, 0.9, 0.04, b.ln, 0, 0, 1.0),
    // collar de huesos y colmillos
    ring(7, function (i, a) { var ang = (i - 3) * 0.32; return spike(BONE, 0.022, 0.085, [Math.sin(ang) * 0.2, 1.02 - Math.cos(ang) * 0.06 - 0.06, 0.34 + Math.cos(ang) * 0.02 + 0.0], [Math.sin(ang) * 0.4, -1, 0.3], 4); }), Rg(OLEA, 0.2, 0.014, 0, 1.0, 0.24, PI / 2 - 0.9),
    S(FUR, 0.2, 0, ch + 0.1, b.shz - 0.02, 1.9, 0.6, 1.2), mir(function (k) { return [S(FUR, 0.16, 0.36 * k, ch + 0.06, b.shz, 1.1, 0.85, 1.1), S(FUR_D, 0.1, 0.4 * k, ch + 0.14, b.shz + 0.08, 1.1, 0.8, 1), spike(BONE, 0.03, 0.2, [0.4 * k, ch + 0.2, b.shz], [0.5 * k, 1, 0]), S('T', 0.04, 0.46 * k, ch - 0.02, b.shz + 0.1)]; }),
    // bolsita de hierbas y fetiches colgando del cinturón
    S(LEATH, 0.07, -0.26, 0.5, 0.18, 1, 1.2, 0.9), rod(OLEA, 0.01, [-0.26, 0.56, 0.18], [-0.2, 0.62, 0.22]), skull(0.24, 0.52, 0.2, 0.04, -0.3), spike(0x4fe0c0, 0.025, 0.12, [0.1, 0.5, 0.23], [0, -1, 0.1], 4));
  // cabeza con tocado de cráneo astado y plumas
  var hy = b.head[1], hz = b.head[2];
  b.H.push(orcHead(0, hy, hz + 0.02, 0.15, { sk: SKS, sd: SKD, eye: EYEC, paint: 1, scar: -1 }),
    Hm(BONE, 0.15, 0, hy + 0.13, hz - 0.05, 1.1, 0.85, 1.1), Rg(GOLD, 0.16, 0.02, 0, hy + 0.14, hz - 0.05, PI / 2 - 0.1), mir(function (k) { return [limb(BONE, 0.05, 0.025, [0.14 * k, hy + 0.14, hz], [0.32 * k, hy + 0.34, hz - 0.06]), spike(BONE, 0.025, 0.2, [0.32 * k, hy + 0.34, hz - 0.06], [0.3 * k, 1, -0.2], 4)]; }),
    ring(5, function (i) { var a = (i - 2) * 0.35; return spike(i % 2 ? 'T' : 0x4fe0c0, 0.03, 0.34, [Math.sin(a) * 0.1, hy + 0.14, hz - 0.12], [Math.sin(a) * 0.5, 0.6, -1], 4); }));
  // bastón con cráneo, plumas y orbe espiritual; brazo izquierdo con fetiche
  var tip = at(H, th, 1.46);
  b.R.push(pole(WOOD_D, 0.03, 1.6, H, th, 0.28), lash(OLEA, 0.038, H, th, 0.1), lash('T', 0.04, H, th, 0.4),
    S(ORB, 0.11 * (o.orbS || 1), tip[0], tip[1] + 0.12, tip[2], 1, 1, 1), Rg(ORB, 0.17 * (o.orbS || 1), 0.015, tip[0], tip[1] + 0.12, tip[2], PI / 2 - 0.25, 0.3),
    ring(3, function (i, a) { return spike(WOOD_D, 0.02, 0.2, [tip[0] + Math.sin(a) * 0.06, tip[1] - 0.04, tip[2] + Math.cos(a) * 0.06], [Math.sin(a) * 0.9, 1, Math.cos(a) * 0.9], 4); }),
    skull(at(H, th, 1.28)[0], at(H, th, 1.28)[1], at(H, th, 1.28)[2], 0.06), spike('T', 0.025, 0.2, at(H, th, 1.0, 0, 0.0), [0.5, -1, 0.0], 4), spike(BONE, 0.02, 0.2, at(H, th, 0.92, 0, 0), [-0.5, -1, 0.1], 4));
  b.L.push(S(ORB, 0.07, b.handL[0], b.handL[1] - 0.12, b.handL[2] + 0.04), rod(OLEA, 0.01, b.handL, [b.handL[0], b.handL[1] - 0.1, b.handL[2] + 0.04]));
  return orcFinish(b);
}
M.osh = function () { return shaman(); };
// curandero: túnica clara de hojas, cuernos pequeños y bastón con orbe verde
M.opr = function () { return shaman({ sk: 0x7aa860, skd: 0x4e7a3c, robe: 0x7a6a3a, orb: 0x6aff80, eye: 0xb0ff80, orbS: 1.25 }); };
// brujo: túnica negra y morada, ojos violetas y orbe oscuro
M.obr = function () { return shaman({ sk: 0x5a8a74, skd: 0x34584a, robe: 0x2a1a3a, orb: 0xb060ff, eye: 0xd070ff, orbS: 1.35 }); };

/* ---------- jinetes ---------- */
function orcRider(y0, o) {
  var b = orcBody({ sk: OSK, W: 0.34, A: 0.095, G: 0.1, lean: 0.46, dy: y0 - 0.54, noLegs: 1, pants: OLEA, belt: OLEA, sleeve: OSK, chest: o.chest || OSK, cy: 0.8,
    handPos: o.hand || [0.4, y0 - 0.02, 0.42], handLPos: o.handL || [-0.16, y0 + 0.02, 0.42] });
  [1, -1].forEach(function (k) {
    var hip = [0.17 * k, y0 + 0.02, -0.02], kn = [0.3 * k, y0 - 0.15, 0.15], an = [0.35 * k, y0 - 0.36, 0.07];
    b.legs.push(limb(HIDE, 0.105, 0.085, hip, kn), limb(OLEA, 0.085, 0.07, kn, an), B(OLEA, 0.12, 0.08, 0.26, an[0], an[1] - 0.06, an[2] + 0.06), Rg(OMET_L, 0.07, 0.015, an[0], an[1] - 0.02, an[2], PI / 2));
  });
  return b;
}
M.owr = function () {
  var y0 = 0.99, b = orcRider(y0, {}), H = b.hand, ch = b.shy;
  b.T.push(SH('T', 0.4, 0.16, 0.44, 0, y0 + 0.06, 0.0), spikedPad(b.sx + 0.03, ch + 0.07, b.shz, 0.15, 1, { sl: 0.8, lite: 1 }), spikedPad(-b.sx - 0.03, ch + 0.07, b.shz, 0.15, -1, { sl: 0.8, lite: 1 }),
    Tz('T', 0.4, 0.34, 0.6, 0.04, 0, y0 + 0.36, -0.22, 0.2), skull(0.0, y0 + 0.14, 0.22, 0.04));
  var hy = b.head[1], hz = b.head[2];
  b.H.push(orcHead(0, hy, hz + 0.02, 0.15, { paint: 1, scar: 1, lo: 1 }), Hm(OMET, 0.165, 0, hy + 0.06, hz + 0.0, 1.05, 0.7, 1.05), C(OMET_L, 0.17, 0.17, 0.03, 0, hy + 0.062, hz, 9),
    mir(function (k) { return [limb(BONE, 0.04, 0.025, [0.15 * k, hy + 0.08, hz], [0.28 * k, hy + 0.2, hz - 0.02]), spike(BONE, 0.025, 0.2, [0.28 * k, hy + 0.2, hz - 0.02], [0.4 * k, 1, 0.1], 4)]; }));
  // espada curva y mellada (en el hueso del brazo del arma)
  var th = 1.05;
  b.R.push(pole(WOOD_D, 0.028, 0.3, H, th, 0.4), SH(OMET_L, 0.1, 0.03, 0.04, at(H, th, 0.16)[0], at(H, th, 0.16)[1], at(H, th, 0.16)[2], th),
    plate(OMET, 0.1, 0.03, at(H, th, 0.15), at(H, th, 0.74, 0.04), 1), plate(OMET_L, 0.07, 0.03, at(H, th, 0.74, 0.04), at(H, th, 1.0, 0.16), 1), spike(OMET_L, 0.035, 0.16, at(H, th, 1.0, 0.16), [0, 0.5, 1], 4),
    mir(function (k) { return spike(OMET_L, 0.02, 0.07, at(H, th, 0.5 + 0.14 * (k + 1), 0.08), [0, -0.3, -1], 3); }));
  b.L.push(S(LEATH_D, 0.04, b.handL[0], b.handL[1] - 0.05, b.handL[2] + 0.02), rod(LEATH_D, 0.012, [b.handL[0], b.handL[1] - 0.02, b.handL[2]], [0.0, 0.88, 0.7]));
  var rider = orcFinish(b, 0.88, [0, y0, 0]);
  return [wolf(0x6a6a70, 0x44444a, { armor: 1 }), rider];
};
M.swo = function () { return wolf(0x8ac4ff, 0x5a9ae8, { eye: 0xffffff }).concat([S(0xc8ecff, 0.04, 0.09, 0.88, 0.69), S(0xc8ecff, 0.04, -0.09, 0.88, 0.69)]); };

M.ovr = function () {
  var V = 0x4a3426, VD = 0x2e2018, VL = 0x6a4a34, NK = 0xc8826e, y0 = 0.44;
  var P = [S(V, 0.32, 0, 0, 0.0, 1, 0.85, 1.55), S(VL, 0.22, 0, -0.04, 0.34, 1, 1, 1.1), S(V, 0.2, 0, -0.04, -0.5, 1, 0.7, 1.4)];
  // gola de plumas desordenadas y cuello pelado
  P.push(BN(5, [0, 0.08, 0.4], [limb(NK, 0.08, 0.06, [0, 0.1, 0.42], [0, 0.28, 0.66]), S(NK, 0.13, 0, 0.32, 0.72, 1, 0.92, 1.18), S(0xa86250, 0.05, 0, 0.36, 0.8, 1.6, 0.8, 1),
    limb(0xd8b858, 0.05, 0.03, [0, 0.3, 0.8], [0, 0.27, 0.96]), spike(0xd8b858, 0.04, 0.16, [0, 0.26, 0.94], [0, -1, 0.7], 4),
    ring(8, function (i, a) { return spike(i % 2 ? 0xe8e0d0 : VL, 0.04, 0.16, [Math.sin(a) * 0.17, 0.06 + Math.cos(a) * 0.12, 0.4 + Math.cos(a) * 0.14], [Math.sin(a), Math.cos(a) * 0.7, -0.3], 4); }),
    mir(function (k) { return [S(0xffd040, 0.028, 0.08 * k, 0.37, 0.8), S(0x7a3a2e, 0.05, 0.08 * k, 0.4, 0.78, 1.2, 0.6, 1)]; })]));
  [1, -1].forEach(function (k) {
    var sh = [0.17 * k, 0.1, 0.0], e1 = [0.6 * k, 0.22, -0.02], e2 = [1.0 * k, 0.28, -0.1], e3 = [1.4 * k, 0.3, -0.2], W = [limb(V, 0.11, 0.08, sh, e1), limb(V, 0.08, 0.06, e1, e2), limb(VD, 0.06, 0.035, e2, e3)];
    function ft(c, root, ang, len, wd) { var dx = k * Math.sin(ang), dz = -Math.cos(ang), ry = Math.atan2(Math.cos(ang), k * Math.sin(ang)); return Wd(c, len, 0.04, wd, root[0] + dx * len / 2, root[1], root[2] + dz * len / 2, 0, ry, 0); }
    for (var i = 0; i < 4; i++) { var t = 0.25 + i * 0.22; W.push(ft(VL, [(0.17 + (0.6 - 0.17) * t * 1.5) * k, 0.2, -0.05], 0.05 * i, 0.3 - i * 0.02, 0.17)); }
    for (var i2 = 0; i2 < 5; i2++) { var x2 = (0.3 + i2 * 0.19) * k; W.push(ft(i2 % 2 ? VD : V, [x2, 0.22 + i2 * 0.012, -0.12 - i2 * 0.02], 0.05 + i2 * 0.07, 0.62 - i2 * 0.03, 0.2)); }
    for (var j = 0; j < 4; j++) W.push(ft(j % 2 ? V : VD, e3.map(function (q, qi) { return qi === 1 ? q - 0.01 * j : q; }), 0.5 + j * 0.3, 0.66 - j * 0.05, 0.14));
    W.push(Rg('T', 0.07, 0.025, 0.62 * k, 0.24, -0.02, 0, PI / 2), spike(TSK, 0.03, 0.12, [1.4 * k, 0.3, -0.2], [k, 0.2, 0.3], 4));
    P.push(BN(k > 0 ? 6 : 7, sh, W));
  });
  P.push(BN(13, [0, -0.02, -0.55], [limb(VD, 0.05, 0.1, [0, -0.02, -0.55], [0, -0.05, -0.95]), SH(VD, 0.1, 0.02, 0.34, -0.1, -0.06, -1.1, 0, 0.2, 0), SH(V, 0.1, 0.02, 0.34, 0.1, -0.06, -1.1, 0, -0.2, 0), SH(VD, 0.1, 0.02, 0.3, 0, -0.06, -1.16)]));
  mir(function (k) { P.push(limb(0xc8a060, 0.045, 0.035, [0.14 * k, -0.18, 0.06], [0.16 * k, -0.4, 0.14]), ring(3, function (i) { return spike(DARK, 0.022, 0.12, [0.16 * k + (i - 1) * 0.05, -0.4, 0.15], [(i - 1) * 0.2, -0.7, 1], 4); })); });
  // jinete sentado con las piernas a los lados del cuerpo
  var b = orcBody({ sk: OSK, W: 0.3, A: 0.085, G: 0.09, lean: 0.4, dy: y0 + 0.1 - 0.54, noLegs: 1, pants: OLEA, belt: OLEA, sleeve: OSK, chest: OSK, cy: 0.8, handPos: [0.34, y0 + 0.08, 0.5], handLPos: [-0.16, y0 + 0.06, 0.46] });
  [1, -1].forEach(function (k) {
    var hip = [0.15 * k, y0 + 0.12, 0.1], kn = [0.31 * k, y0 - 0.02, 0.3], an = [0.31 * k, y0 - 0.2, 0.24];
    b.legs.push(limb(HIDE, 0.09, 0.075, hip, kn), limb(OLEA, 0.075, 0.062, kn, an), B(OLEA, 0.11, 0.07, 0.22, an[0], an[1] - 0.06, an[2] + 0.04));
  });
  b.T.push(SH('T', 0.34, 0.14, 0.4, 0, y0 + 0.02, 0.1), spikedPad(b.sx + 0.03, b.shy + 0.06, b.shz, 0.13, 1, { sl: 0.8, lite: 1 }), spikedPad(-b.sx - 0.03, b.shy + 0.06, b.shz, 0.13, -1, { sl: 0.8, lite: 1 }));
  var hy = b.head[1], hz = b.head[2], H = b.hand, th = 0.2;
  b.H.push(orcHead(0, hy, hz + 0.01, 0.14, { paint: 1 }), Hm(OMET, 0.15, 0, hy + 0.06, hz, 1.05, 0.7, 1.05), C(OMET_L, 0.157, 0.157, 0.028, 0, hy + 0.062, hz, 9), spike('T', 0.03, 0.26, [0, hy + 0.1, hz - 0.1], [0, 0.7, -1], 4));
  b.R.push(pole(WOOD_D, 0.02, 1.3, H, th, 0.3), spike(OMET_L, 0.05, 0.26, at(H, th, 0.97), ax(th)), mir(function (k) { return spike(OMET_L, 0.028, 0.12, at(H, th, 0.97), [0.9 * k, -0.4, 0], 4); }), SH('T', 0.02, 0.2, 0.1, at(H, th, 0.84)[0], at(H, th, 0.84)[1], at(H, th, 0.84)[2], th));
  P.push(orcFinish(b, 0.9, [0, y0 + 0.1, 0.1]));
  return P;
};

/* ======================= EDIFICIOS HUMANOS ======================= */
M.hth = function () {
  return [stoneBase(3.6, 3.6, 0.2, STONE, STONE_D), B(STONE_D, 1.5, 0.09, 0.85, 0, 0.14, 1.45), B(STONE, 2.35, 1.75, 2.05, 0, 1.16, 0.1), B(STONE_D, 2.4, 0.1, 2.1, 0, 0.65, 0.1), B(STONE_L, 2.4, 0.09, 2.1, 0, 2.02, 0.1),
    Wd('R', 2.55, 0.92, 2.25, 0, 2.48, 0.1), Wd('D', 2.58, 0.08, 2.28, 0, 2.06, 0.1), B(STONE, 1.04, 1.24, 0.92, 0, 2.32, -0.5), K('R', 0.74, 1.05, 0, 3.44, -0.5, 4, 0, PI / 4), S(GOLD, 0.09, 0, 3.98, -0.5),
    B(STONE_D, 0.95, 1.12, 0.14, 0, 0.75, 1.14), C(STONE_D, 0.48, 0.48, 0.14, 0, 1.32, 1.14, 10, PI / 2), B(WOOD_D, 0.72, 0.98, 0.07, 0, 0.68, 1.18), B(OMET, 0.74, 0.04, 0.08, 0, 0.92, 1.19),
    mir(function (k) { return [hangBanner(0.78 * k, 1.35, 1.2, 0.38, 0.7), litWin(0.78 * k, 1.82, 1.15, 0.22, 0.3), brazier(0.68 * k, 0.2, 1.56, 0.85), buttress(1.18 * k, 0.85, 0.22, 0.28, 1.1, STONE_D)]; }),
    litWin(0, 2.65, -0.02, 0.28, 0.34), litWin(0, 2.65, -0.98, 0.24, 0.3, PI),
    roundTower(1.42, 1.42, 0.42, 2.35, STONE, 'R', 1.05), roundTower(-1.42, 1.42, 0.42, 2.35, STONE, 'R', 1.05), roundTower(1.42, -1.42, 0.46, 2.65, STONE, 'R', 1.12), roundTower(-1.42, -1.42, 0.46, 2.65, STONE, 'R', 1.12),
    banner(1.42, 3.65, -1.42, 0.72, 0.52), banner(-1.42, 3.65, -1.42, 0.62, 0.42)];
};
M.hfa = function () {
  return [B(0x9a8a6a, 1.6, 0.12, 1.3, 0, 0.06, -0.15), B(PLASTER, 1.34, 0.72, 1.04, 0, 0.48, -0.15), B(STONE_D, 1.38, 0.18, 1.08, 0, 0.2, -0.15),
    mir(function (k) { return [B(WOOD_D, 0.08, 0.74, 0.06, 0.65 * k, 0.48, 0.38), B(WOOD_D, 0.06, 0.62, 0.06, 0.26 * k, 0.52, 0.38, 0, 0, 0.5 * k)]; }), B(WOOD_D, 1.36, 0.06, 0.06, 0, 0.84, 0.38),
    Wd(THATCH, 1.6, 0.72, 1.36, 0, 1.18, -0.15), Wd(0xb88a34, 1.62, 0.08, 1.4, 0, 0.86, -0.15), B(STONE_D, 0.24, 0.6, 0.24, 0.46, 1.34, -0.45), B(STONE_L, 0.3, 0.06, 0.3, 0.46, 1.65, -0.45),
    B(WOOD_D, 0.32, 0.44, 0.05, -0.26, 0.34, 0.39), litWin(0.3, 0.56, 0.39, 0.2, 0.18), B(0x4a7836, 0.28, 0.08, 0.08, 0.3, 0.41, 0.43), S(0xff5544, 0.04, 0.22, 0.47, 0.43), S(0xffd040, 0.04, 0.38, 0.47, 0.43),
    banner(0, 1.48, -0.15, 0.38, 0.3),
    ring(7, function (i) { return C(WOOD, 0.035, 0.035, 0.38, -0.9 + i * 0.3, 0.19, 0.88, 5); }), B(WOOD, 1.9, 0.05, 0.04, 0, 0.27, 0.88), B(WOOD, 1.9, 0.05, 0.04, 0, 0.14, 0.88),
    C(THATCH, 0.22, 0.26, 0.3, 0.72, 0.15, 0.45, 8), C(THATCH, 0.16, 0.2, 0.26, -0.78, 0.13, 0.5, 8), barrel(-0.62, 0.12, 0.62, 0.65)];
};
M.hba = function () {
  return [stoneBase(2.75, 2.65, 0.14, STONE, STONE_D), B(STONE, 2.34, 1.24, 1.74, -0.1, 0.8, 0.1), B(STONE_L, 2.38, 0.08, 1.78, -0.1, 1.44, 0.1), Wd('R', 2.54, 0.88, 2.0, -0.1, 1.88, 0.1), Wd('D', 2.56, 0.08, 2.04, -0.1, 1.47, 0.1),
    B(WOOD_D, 0.72, 0.88, 0.06, -0.1, 0.62, 0.99), C(STONE_D, 0.38, 0.38, 0.08, -0.1, 1.07, 0.99, 10, PI / 2),
    mir(function (k) { return [litWin(-0.1 + 0.75 * k, 1.0, 0.99, 0.18, 0.26), hangBanner(-0.1 + 0.75 * k, 0.76, 1.02, 0.32, 0.56), wallTorch(-0.1 + 0.45 * k, 0.92, 1.0, 0.8)]; }),
    roundTower(1.05, -0.75, 0.46, 2.55, STONE, 'R', 1.05), crenels(2.3, 1.7, 1.52, STONE, 4), shieldCrest(-0.1, 1.65, 1.05, 0.22, 0),
    C(WOOD, 0.04, 0.04, 0.82, 1.05, 0.41, 0.85, 5), B(WOOD, 0.5, 0.05, 0.05, 1.05, 0.6, 0.85), S(THATCH, 0.13, 1.05, 0.88, 0.85), B('T', 0.2, 0.24, 0.12, 1.05, 0.58, 0.85),
    B(WOOD_D, 0.62, 0.05, 0.08, -1.0, 0.7, 1.05), ring(4, function (i) { return B(0xe8eef4, 0.03, 0.5, 0.06, -1.22 + i * 0.14, 0.45, 1.08, 0.08); }), brazier(1.02, 0.14, 1.15, 0.75)];
};
M.hbs = function () {
  return [stoneBase(2.65, 2.45, 0.14, STONE_D, 0x6a665e), B(STONE_D, 1.42, 0.92, 1.62, -0.55, 0.58, -0.1), B(PLASTER, 1.22, 0.82, 1.52, 0.6, 0.53, -0.2), mir(function (k) { return B(WOOD_D, 0.06, 0.82, 0.06, 0.6 + 0.58 * k, 0.53, 0.57); }),
    B(WOOD_D, 1.24, 0.06, 0.06, 0.6, 0.9, 0.57), Wd(ROOF_D, 2.54, 0.72, 1.94, 0, 1.36, -0.15), Wd(ROOF_D2, 2.56, 0.07, 1.96, 0, 1.01, -0.15),
    B(STONE_D, 0.52, 1.85, 0.52, -0.85, 1.32, -0.6), B(STONE_L, 0.6, 0.12, 0.6, -0.85, 2.25, -0.6), B(FIRE, 0.36, 0.07, 0.36, -0.85, 2.32, -0.6), B(GLOW, 0.54, 0.52, 0.06, -0.55, 0.45, 0.72), litWin(0.6, 0.62, 0.58, 0.24, 0.22),
    B('T', 1.3, 0.06, 0.62, 0.55, 1.0, 0.84, -0.35), C(WOOD, 0.03, 0.03, 0.75, 1.15, 0.6, 1.06, 5), C(WOOD, 0.03, 0.03, 0.75, 0.0, 0.6, 1.06, 5),
    B(0x34343a, 0.44, 0.17, 0.22, 0.55, 0.38, 0.95), B(0x34343a, 0.18, 0.2, 0.14, 0.55, 0.22, 0.95), K(0x34343a, 0.08, 0.2, 0.82, 0.38, 0.95, 4, 0, 0, -PI / 2),
    B(0xff9a30, 0.28, 0.04, 0.08, 0.55, 0.48, 0.95), barrel(-0.25, 0.14, 1.02, 1), crate(1.0, 0.14, 0.5, 0.9, 0.3), brazier(-1.05, 0.14, 0.95, 0.78)];
};
M.hal = function () {
  return [B(MARBLE, 2.85, 0.2, 2.85, 0, 0.1, 0), B(0xe6e2d8, 2.45, 0.2, 2.45, 0, 0.3, 0), B(MARBLE, 2.05, 0.2, 2.05, 0, 0.5, 0), B(GOLD, 2.07, 0.04, 2.07, 0, 0.6, 0), B(MARBLE, 1.0, 0.12, 0.46, 0, 0.16, 1.48),
    ring(4, function (i, a) { var x = Math.sin(a + PI / 4) * 1.15, z = Math.cos(a + PI / 4) * 1.15; return [C(MARBLE, 0.13, 0.16, 1.64, x, 1.02, z, 10), B(MARBLE, 0.36, 0.14, 0.36, x, 1.88, z), B(GOLD, 0.38, 0.04, 0.38, x, 1.96, z), O(0xfff0b0, 0.14, x, 2.1, z)]; }),
    B(MARBLE, 2.6, 0.14, 0.3, 0, 1.96, 1.15), B(MARBLE, 2.6, 0.14, 0.3, 0, 1.96, -1.15), C(GOLD, 0.32, 0.4, 0.32, 0, 0.76, 0, 10), C(MARBLE, 0.18, 0.22, 0.5, 0, 1.16, 0, 10),
    O(0xfff0a0, 0.44, 0, 1.78, 0, 1, 1.42, 1), Rg(GOLD, 0.38, 0.04, 0, 1.78, 0, PI / 2), Rg(GOLD, 0.38, 0.04, 0, 1.78, 0),
    mir(function (k) { return [hangBanner(0.65 * k, 1.5, 1.33, 0.34, 0.6), brazier(0.85 * k, 0.2, 1.25, 0.85, 0xffe082)]; })];
};
M.hav = function () {
  return [stoneBase(2.65, 2.65, 0.14, STONE, STONE_D), C(STONE, 0.6, 0.85, 2.45, 0, 1.42, 0, 10), Rg(STONE_D, 0.76, 0.08, 0, 0.9, 0, PI / 2), Rg(STONE_D, 0.66, 0.07, 0, 1.9, 0, PI / 2),
    C(WOOD, 1.28, 0.95, 0.3, 0, 2.72, 0, 10), ring(14, function (i, a) { return C(WOOD_L, 0.035, 0.035, 0.5, Math.sin(a) * 1.12, 2.88, Math.cos(a) * 1.12, 4, Math.cos(a) * 0.9, 0, -Math.sin(a) * 0.9); }),
    C(0x9a7a50, 1.0, 1.0, 0.1, 0, 2.88, 0, 10), S(WHITE, 0.16, -0.3, 3.0, 0.2, 1, 1.25, 1), S(WHITE, 0.14, 0.25, 2.98, -0.15, 1, 1.25, 1),
    ring(3, function (i, a) { return banner(Math.sin(a + 0.5) * 1.08, 2.82, Math.cos(a + 0.5) * 1.08, 0.72, 0.35, a); }), C(WOOD_D, 0.05, 0.06, 0.52, 0.2, 3.16, -0.3, 5), O(GOLD, 0.17, 0.2, 3.48, -0.3, 0.8, 1.2, 0.8),
    B(WOOD_D, 0.5, 0.75, 0.06, 0, 0.5, 0.78), litWin(0.45, 1.5, 0.55, 0.16, 0.22, 0.6), banner(-0.92, 0.2, 0.92, 1.0, 0.5), brazier(0.82, 0.14, 0.82, 0.78)];
};
M.hto = function () {
  return [B(STONE_D, 1.78, 0.16, 1.78, 0, 0.08, 0), roundTower(0, 0, 0.72, 2.75, STONE, 'R', 1.35), B(WOOD_D, 0.34, 0.62, 0.06, 0, 0.45, 0.69),
    banner(0, 4.2, 0, 0.64, 0.46), mir(function (k) { return [litWin(0.35 * k, 1.75, 0.6, 0.14, 0.26, k * 0.45), brazier(0.68 * k, 0.16, 0.68, 0.68)]; }), shieldCrest(0, 2.38, 0.73, 0.18, 0)];
};
M.hmk = function () {
  return [B(WOOD_D, 2.85, 0.14, 2.85, 0, 0.07, 0), B(PLASTER, 1.32, 1.02, 1.12, -0.6, 0.65, -0.7), mir(function (k) { return B(WOOD_D, 0.07, 1.02, 0.07, -0.6 + 0.62 * k, 0.65, -0.14); }), B(WOOD_D, 1.34, 0.07, 0.07, -0.6, 1.12, -0.14),
    Wd(0x8a5040, 1.54, 0.62, 1.34, -0.6, 1.46, -0.7), B(WOOD_D, 0.34, 0.5, 0.05, -0.6, 0.39, -0.14), litWin(-0.22, 0.78, -0.14, 0.18, 0.18),
    [[0.75, -0.4], [0.75, 0.65], [-0.45, 0.75]].map(function (p, j) {
      return [ring(4, function (i) { return C(WOOD, 0.035, 0.035, 1.0, p[0] + (i % 2 ? 0.4 : -0.4), 0.64, p[1] + (i < 2 ? 0.28 : -0.28), 5); }),
        ring(4, function (i) { return B(i % 2 ? WHITE : 'T', 0.22, 0.05, 0.7, p[0] - 0.33 + i * 0.22, 1.18 + (i % 2 ? 0.02 : 0), p[1], 0.18); }),
        B(WOOD_L, 0.8, 0.08, 0.5, p[0], 0.46, p[1]), j === 0 ? [S(0xd8402a, 0.08, p[0] - 0.2, 0.56, p[1]), S(0xe8c040, 0.08, p[0], 0.56, p[1]), S(0x60a040, 0.08, p[0] + 0.2, 0.56, p[1])] : j === 1 ? [barrel(p[0] - 0.2, 0.5, p[1], 0.6), crate(p[0] + 0.2, 0.5, p[1], 0.6)] : [B(0x8a4ab0, 0.3, 0.1, 0.3, p[0], 0.55, p[1]), O(0x80e0ff, 0.12, p[0] + 0.25, 0.6, p[1])]];
    }), banner(1.25, 0.14, -1.2, 1.25, 0.46), brazier(0.15, 0.14, 1.1, 0.75, 0xffe082)];
};

/* ======================= EDIFICIOS ORCOS ======================= */
M.oth = function () {
  return [B(0x6a5a40, 3.95, 0.09, 3.95, 0, 0.045, 0), palisade(1.84, 10, 0.58),
    C(OST, 1.34, 1.44, 0.52, 0, 0.3, 0, 12), Rg(OST_D, 1.4, 0.06, 0, 0.54, 0, PI / 2), C(LOG, 1.22, 1.27, 0.92, 0, 1.0, 0, 12), ring(12, function (i, a) { return C(WOOD_D, 0.05, 0.05, 0.94, Math.sin(a) * 1.26, 1.0, Math.cos(a) * 1.26, 4); }),
    K('R', 1.66, 0.98, 0, 1.92, 0, 12), coneBands(1.66, 0.98, 1.43, 3, ODARK),
    C(LOG, 0.64, 0.74, 0.64, 0, 2.62, 0, 10), K('R', 0.84, 0.78, 0, 3.3, 0, 10), coneBands(0.84, 0.78, 2.92, 2, ODARK), C(OMET, 0.12, 0.12, 0.32, 0, 3.78, 0, 6), O(OMET_L, 0.15, 0, 4.02, 0, 0.7, 1.35, 0.7),
    ring(6, function (i, a) { return K(OMET_L, 0.05, 0.24, Math.sin(a) * 0.7, 2.98, Math.cos(a) * 0.7, 4, Math.cos(a) * 1.2, 0, -Math.sin(a) * 1.2); }),
    B(WOOD_D, 0.78, 0.88, 0.12, 0, 0.55, 1.26), B(0xff9a30, 0.42, 0.18, 0.04, 0, 1.65, 1.28), O(BONE, 0.13, 0, 1.12, 1.32, 1.2, 1, 0.4), mir(function (k) { return S(DARK, 0.03, 0.04 * k, 1.14, 1.37); }),
    [[1.22, 1.22], [-1.22, 1.22], [1.22, -1.22], [-1.22, -1.22]].map(function (p) { return [B(OST, 0.44, 1.18, 0.44, p[0], 0.6, p[1]), B(OLEA, 0.48, 0.1, 0.48, p[0], 1.22, p[1]), tusk(p[0], 1.48, p[1], 0.92, 0, p[0] > 0 ? -0.35 : 0.35)]; }),
    mir(function (k) { return [shieldCrest(0.78 * k, 0.8, 1.38, 0.22, 0), brazier(0.68 * k, 0.09, 1.66, 0.9, FIRE)]; }),
    totemPole(-1.62, 0.09, 1.12, 1.65), C(WOOD_D, 0.04, 0.04, 1.35, 1.62, 1.12, 1.0, 5), B('T', 0.03, 0.52, 0.46, 1.62, 1.54, 1.24)];
};
M.ofa = function () {
  return [B(0x8a6a48, 1.74, 0.08, 1.74, 0, 0.04, 0), K(HIDE, 0.8, 1.54, 0, 0.85, 0, 7), ring(7, function (i, a) { return B(LEATH_D, 0.03, 1.66, 0.03, Math.sin(a) * 0.42, 0.82, Math.cos(a) * 0.42, -Math.cos(a) * 0.48, 0, Math.sin(a) * 0.48); }),
    Rg('T', 0.22, 0.06, 0, 1.4, 0, PI / 2), Rg('T', 0.3, 0.05, 0, 1.24, 0, PI / 2), ring(4, function (i, a) { return C(WOOD_D, 0.03, 0.035, 0.62, Math.sin(a) * 0.08, 1.72, Math.cos(a) * 0.08, 5, Math.cos(a) * 0.25, 0, -Math.sin(a) * 0.25); }),
    B(OLEA, 0.36, 0.5, 0.05, 0, 0.28, 0.61, 0.45), B(0xff9a30, 0.16, 0.14, 0.03, 0, 0.34, 0.64, 0.45),
    ring(4, function (i, a) { var x = Math.sin(a + PI / 4) * 0.72, z = Math.cos(a + PI / 4) * 0.72; return [C(LOG, 0.07, 0.08, 0.62, x, 0.31, z, 6), C(LOG_END, 0.07, 0.07, 0.02, x, 0.62, z, 6), tusk(x * 0.85, 0.56, z * 0.85, 0.72, Math.cos(a + PI / 4) * -0.6, Math.sin(a + PI / 4) * 0.6)]; }),
    mir(function (k) { return [B(0xe8dcc0, 0.32, 0.28, 0.03, 0.36 * k, 0.55, 0.5, 0.4, 0.5 * k), O('T', 0.1, 0.36 * k, 0.56, 0.52, 1, 1, 0.3)]; }), brazier(0.68, 0.08, 0.72, 0.58)];
};
M.oba = function () {
  return [B(0x6a5a40, 2.85, 0.09, 2.85, 0, 0.045, 0), B(OST, 2.34, 0.42, 1.94, 0, 0.25, -0.1), B(LOG, 2.14, 0.82, 1.74, 0, 0.86, -0.1), ring(8, function (i) { return C(WOOD_D, 0.05, 0.05, 0.84, -0.95 + i * 0.27, 0.86, 0.77, 4); }),
    Wd('R', 2.54, 0.88, 2.14, 0, 1.68, -0.1), roofStripes(2.34, 0.88, 2.14, 0, 1.68, -0.1, 6, ODARK), Wd(OLEA, 2.56, 0.1, 2.16, 0, 1.29, -0.1),
    B(OMET, 2.6, 0.08, 0.1, 0, 2.12, -0.1), ring(4, function (i) { return K(OMET_L, 0.05, 0.26, -0.9 + i * 0.6, 2.26, -0.1, 4); }),
    B(WOOD_D, 0.74, 0.82, 0.08, 0, 0.6, 0.8), O(BONE, 0.14, 0, 1.14, 0.84, 1.2, 1, 0.4), tusk(-0.5, 0.6, 1.06, 1.02, -0.5, 0.3), tusk(0.5, 0.6, 1.06, 1.02, -0.5, -0.3),
    mir(function (k) { return [C(OST, 0.22, 0.26, 1.32, 1.06 * k, 0.66, 0.9, 6), B(OLEA, 0.5, 0.08, 0.5, 1.06 * k, 1.34, 0.9), tusk(1.06 * k, 1.52, 0.9, 0.82, 0, -0.3 * k), shieldCrest(1.06 * k, 0.75, 1.15, 0.2, 0), brazier(0.62 * k, 0.09, 1.18, 0.78)]; }),
    B(OMET_L, 0.04, 0.62, 0.06, -1.26, 0.5, -0.9), totemPole(-1.25, 0.09, 1.12, 1.3), C(WOOD_D, 0.04, 0.04, 1.44, 1.2, 0.72, -1.1, 5), B('T', 0.03, 0.52, 0.46, 1.2, 1.22, -0.88)];
};
M.obs = function () {
  return [B(0x6a5a40, 2.85, 0.09, 2.85, 0, 0.045, 0), C(OST, 1.02, 1.12, 0.72, -0.2, 0.4, -0.2, 10), C(0x9a7a5a, 0.86, 0.96, 0.72, -0.2, 1.1, -0.2, 10), K(ODARK, 1.14, 0.74, -0.2, 1.82, -0.2, 10),
    ring(8, function (i, a) { return C(WOOD_D, 0.04, 0.04, 0.74, -0.2 + Math.sin(a) * 0.94, 1.1, -0.2 + Math.cos(a) * 0.94, 4); }),
    mir(function (k) { return [B(OST_D, 0.44, 1.94, 0.44, -0.2 + 0.55 * k, 1.37, -0.85), B('T', 0.48, 0.4, 0.48, -0.2 + 0.55 * k, 1.92, -0.85), B(OMET, 0.52, 0.1, 0.52, -0.2 + 0.55 * k, 2.34, -0.85), B(FIRE, 0.32, 0.09, 0.32, -0.2 + 0.55 * k, 2.42, -0.85)]; }),
    B(ODARK, 0.72, 0.62, 0.06, -0.2, 0.5, 0.72), B(GLOW, 0.52, 0.38, 0.04, -0.2, 0.46, 0.75),
    C(OST, 0.44, 0.5, 0.42, 0.9, 0.25, 0.7, 8), C(FIRE, 0.32, 0.32, 0.06, 0.9, 0.48, 0.7, 8), B(0x34343a, 0.5, 0.18, 0.22, 0.75, 0.34, 1.2), K(0x34343a, 0.09, 0.22, 1.08, 0.34, 1.2, 4, 0, 0, -PI / 2),
    B(0xff9a30, 0.26, 0.04, 0.08, 0.75, 0.44, 1.2), C(LOG, 0.1, 0.12, 0.4, 0.45, 0.2, 1.2, 6), barrel(1.1, 0.09, -0.5, 1.1), tusk(-1.15, 0.3, 0.9, 0.82, -0.3, 0.4), brazier(-0.98, 0.09, 1.15, 0.78)];
};
M.oal = function () {
  return [B(OST_D, 2.85, 0.2, 2.85, 0, 0.1, 0), B(OST, 2.35, 0.3, 2.35, 0, 0.35, 0), B(OST, 1.64, 0.2, 1.64, 0, 0.6, 0), B(0x5a1a10, 0.72, 0.025, 2.05, 0, 0.71, 0.4),
    mir(function (k) { return [B(OST, 0.44, 1.94, 0.44, 0.96 * k, 1.47, -0.6), B(OST_D, 0.52, 0.12, 0.52, 0.96 * k, 0.56, -0.6), C(OMET, 0.25, 0.17, 0.24, 0.96 * k, 2.54, -0.6, 8), K(FIRE, 0.19, 0.44, 0.96 * k, 2.86, -0.6, 6), K(0xffe082, 0.1, 0.32, 0.96 * k, 2.88, -0.6, 6),
      Rg(OMET, 0.1, 0.03, 0.96 * k, 1.5, -0.38), B(OMET, 0.03, 0.03, 1.0, 0.5 * k, 1.65, -0.6, 0, 0, 0.3 * k), brazier(1.08 * k, 0.2, 1.05, 0.82)]; }),
    C(LOG, 0.2, 0.26, 2.05, 0, 1.72, -0.45, 8), ring(3, function (i) { return C('T', 0.24, 0.24, 0.14, 0, 1.0 + i * 0.45, -0.45, 8); }), S(BONE, 0.25, 0, 2.9, -0.4, 1, 0.9, 1.2), mir(function (k) { return [S(0xff5030, 0.05, 0.09 * k, 2.92, -0.2), K(TSK, 0.08, 0.52, 0.3 * k, 3.08, -0.42, 6, 0, 0, -1.0 * k)]; }),
    B('T', 0.56, 0.92, 0.03, 0, 1.62, -0.2), O(0x6aff80, 0.2, 0, 1.12, 0.2, 0.9, 1.3, 0.9)];
};
M.oav = function () {
  return [B(0x6a5a40, 2.85, 0.09, 2.85, 0, 0.045, 0), ring(4, function (i, a) { var x = Math.sin(a + PI / 4) * 0.92, z = Math.cos(a + PI / 4) * 0.92; return [C(LOG, 0.1, 0.13, 2.85, x * 0.92, 1.42, z * 0.92, 6, z * 0.05, 0, -x * 0.05), C(LOG_END, 0.1, 0.1, 0.02, x * 0.88, 2.85, z * 0.88, 6)]; }),
    ring(4, function (i, a) { return B(WOOD_D, 1.54, 0.08, 0.08, Math.sin(a) * 0.84, 1.22, Math.cos(a) * 0.84, 0, a + PI / 2, 0.5 * (i % 2 ? 1 : -1)); }),
    B(WOOD, 2.04, 0.14, 2.04, 0, 2.62, 0), C(WOOD_D, 1.02, 0.76, 0.36, 0, 2.88, 0, 10), ring(12, function (i, a) { return C(0x9a7a50, 0.03, 0.03, 0.52, Math.sin(a) * 0.86, 2.98, Math.cos(a) * 0.86, 4, Math.cos(a) * 1.0, 0, -Math.sin(a) * 1.0); }),
    ring(4, function (i, a) { var x = Math.sin(a + PI / 4) * 1.02, z = Math.cos(a + PI / 4) * 1.02; return [K(BONE, 0.06, 0.42, x, 2.88, z, 4, z * 0.6, 0, -x * 0.6), B('T', 0.03, 0.58, 0.4, x, 2.22, z, 0, a + PI / 4)]; }),
    C(WOOD_D, 0.05, 0.05, 1.54, 0.95, 3.38, -0.95, 5), B('T', 0.03, 0.46, 0.5, 0.95, 3.88, -0.7), ring(5, function (i) { return B(WOOD_L, 0.5, 0.06, 0.12, 0.6, 0.25 + i * 0.5, 1.2); }), mir(function (k) { return C(WOOD_D, 0.03, 0.03, 2.62, 0.6 + 0.22 * k, 1.31, 1.2, 4); }),
    brazier(-0.98, 0.09, 1.05, 0.78), totemPole(-1.12, 0.09, -0.92, 1.45)];
};
M.oto = function () {
  return [B(0x6a5a40, 1.84, 0.09, 1.84, 0, 0.045, 0), ring(4, function (i, a) { var x = Math.sin(a + PI / 4) * 0.74, z = Math.cos(a + PI / 4) * 0.74; return [C(LOG, 0.08, 0.1, 2.64, x * 0.8, 1.32, z * 0.8, 6, z * 0.1, 0, -x * 0.1), B(OLEA, 0.22, 0.1, 0.22, x, 0.12, z)]; }),
    ring(4, function (i, a) { return B(WOOD_D, 1.18, 0.06, 0.06, Math.sin(a) * 0.64, 1.02, Math.cos(a) * 0.64, 0, a + PI / 2, 0.55 * (i % 2 ? 1 : -1)); }),
    B(WOOD, 1.54, 0.12, 1.54, 0, 2.52, 0), ring(4, function (i, a) { return B(LOG, 1.54, 0.36, 0.08, Math.sin(a) * 0.74, 2.75, Math.cos(a) * 0.74, 0, a, 0); }), B(0xe8dcc0, 0.62, 0.32, 0.04, 0, 2.74, 0.79), O(BLOOD, 0.13, 0, 2.74, 0.82, 1, 1, 0.3),
    ring(4, function (i, a) { var x = Math.sin(a + PI / 4) * 0.7, z = Math.cos(a + PI / 4) * 0.7; return C(LOG, 0.05, 0.06, 0.72, x, 3.22, z, 5); }),
    K('R', 1.24, 0.84, 0, 3.88, 0, 4, 0, PI / 4),
    C(WOOD_D, 0.03, 0.03, 0.84, 0, 4.54, 0, 5), B('T', 0.02, 0.3, 0.42, 0, 4.76, 0.2), S(BONE, 0.09, 0.55, 2.42, 0.74), S(BONE, 0.09, -0.5, 2.42, 0.74),
    brazier(0.7, 0.09, 0.7, 0.65), brazier(-0.7, 0.09, 0.7, 0.65)];
};
M.omk = function () {
  return [B(0x6a5a40, 2.85, 0.09, 2.85, 0, 0.045, 0), C(LOG, 0.77, 0.87, 0.92, -0.55, 0.5, -0.5, 9), K(HIDE, 1.04, 0.82, -0.55, 1.37, -0.5, 9), Rg('T', 0.52, 0.05, -0.55, 1.42, -0.5, PI / 2),
    B(OLEA, 0.4, 0.6, 0.05, -0.55, 0.35, 0.34), B(0xff9a30, 0.16, 0.14, 0.03, -0.55, 0.42, 0.37), ring(4, function (i) { return C(WOOD_D, 0.04, 0.04, 1.22, 0.3 + (i % 2) * 0.9, 0.61, 0.2 + (i < 2 ? 0.8 : 0), 5); }),
    B('T', 1.14, 0.05, 1.04, 0.75, 1.17, 0.6, 0.2), ring(3, function (i) { return B(ODARK, 0.06, 0.06, 1.04, 0.4 + i * 0.35, 1.18, 0.6, 0.2); }),
    B(WOOD_L, 1.04, 0.08, 0.62, 0.75, 0.42, 0.6), S(0xd04030, 0.09, 0.5, 0.52, 0.55), S(0x50a040, 0.09, 0.75, 0.52, 0.65), O(0x80e0ff, 0.13, 1.0, 0.56, 0.6),
    barrel(-1.1, 0.09, 0.9, 1), crate(-0.6, 0.09, 1.05, 0.9, 0.4), tusk(1.15, 0.2, -1.0, 0.72, 0, -0.4),
    C(WOOD_D, 0.04, 0.04, 1.54, 1.2, 0.8, -0.9, 5), B('T', 0.03, 0.46, 0.42, 1.2, 1.32, -0.69), brazier(0.15, 0.09, 1.12, 0.72)];
};
M.mine = function () {
  var R1 = 0x857c70, R2 = 0x6a635a, R3 = 0x9a9286, G = 0xffc832;
  return [B(0x6a5a48, 3.2, 0.09, 3.2, 0, 0.045, 0), O(R1, 1.55, -0.1, 0.68, -0.2, 1.72, 1.12, 1.62), O(R2, 1.14, 0.78, 0.56, -0.62, 1.22, 1.1, 1.1), O(R3, 1.02, -0.82, 0.46, 0.42, 1.22, 0.92, 1.1), O(R2, 0.82, 0.62, 0.36, 0.72, 1.12, 0.82, 1),
    O(R1, 0.72, -0.2, 1.4, -0.4, 1, 1, 1), B(0x140f0c, 0.84, 0.88, 0.32, 0, 0.46, 1.06),
    mir(function (k) { return C(WOOD, 0.07, 0.07, 1.04, 0.47 * k, 0.52, 1.22, 5); }), B(WOOD, 1.18, 0.13, 0.16, 0, 1.04, 1.22),
    // lantern hanging inside mouth
    rod(OMET, 0.015, [0.36, 0.98, 1.26], [0.36, 0.8, 1.26], 4), B(OMET, 0.11, 0.04, 0.11, 0.36, 0.82, 1.26), S(0xffe082, 0.065, 0.36, 0.74, 1.26),
    // rails & filled minecart
    B(WOOD_D, 0.045, 0.035, 1.05, 0.13, 0.06, 1.48), B(WOOD_D, 0.045, 0.035, 1.05, -0.13, 0.06, 1.48),
    B(WOOD_D, 0.46, 0.24, 0.54, 0, 0.26, 1.48), mir(function (k) { return [C(OMET, 0.08, 0.08, 0.05, 0.24 * k, 0.13, 1.32, 7, 0, 0, PI / 2), C(OMET, 0.08, 0.08, 0.05, 0.24 * k, 0.13, 1.64, 7, 0, 0, PI / 2)]; }),
    O(G, 0.16, -0.06, 0.4, 1.46), O(0xffe082, 0.12, 0.1, 0.4, 1.54),
    [[-0.5, 0.98, 0.56], [0.3, 1.3, 0.1], [0.88, 0.72, 0.2], [-0.92, 0.72, -0.1], [0.1, 0.42, 0.98], [0.58, 0.32, 1.02], [-0.58, 0.3, 1.06], [-0.15, 1.6, -0.25]].map(function (p, i) { return O(i % 3 === 0 ? 0xffe082 : G, 0.17 + (i % 3) * 0.05, p[0], p[1], p[2], 1, 0.8, 1, i, i * 2, 0); }),
    B(WOOD, 0.52, 0.26, 0.36, 0.96, 0.17, 1.06, 0, 0.4), S(G, 0.18, 0.96, 0.34, 1.06, 1.4, 0.65, 1.1)];
};

/* ---- carga de recursos: el obrero la lleva abrazada contra el pecho (pose de carga, estado 5 del sombreador) ---- */
function sackLoad(sack, tie, y, z, s) {
  var P = [S(sack, 0.2 * s, 0, y, z, 1.05, 1.1, 0.95), S(sack, 0.12 * s, 0, y + 0.2 * s, z, 1, 0.8, 1), Rg(tie, 0.07 * s, 0.018, 0, y + 0.27 * s, z, PI / 2), K(sack, 0.06 * s, 0.16 * s, 0, y + 0.36 * s, z, 6)];
  for (var i = 0; i < 6; i++) { var a = i * 1.05; P.push(C(0xffd23a, 0.05, 0.05, 0.02, Math.sin(a) * 0.1 * s, y + 0.3 * s + (i % 2) * 0.02, z + Math.cos(a) * 0.08 * s, 8, 0.3 * Math.sin(a), 0, 0.3 * Math.cos(a))); }
  P.push(S(0xfff0a0, 0.045, 0.02, y + 0.33 * s, z + 0.04, 1, 0.6, 1));
  return P;
}
function logLoad(bark, wood, y, z, s) {
  var P = [], L = [[-0.09, 0], [0.09, 0], [0, 0.15]];
  L.forEach(function (q) { var yy = y + q[1] * s, zz = z + q[0] * s; P.push(rod(bark, 0.075 * s, [-0.34 * s, yy, zz], [0.34 * s, yy, zz], 7), S(wood, 0.062 * s, 0.35 * s, yy, zz, 0.45, 1, 1), S(wood, 0.062 * s, -0.35 * s, yy, zz, 0.45, 1, 1)); });
  P.push(rod(OLEA, 0.016, [-0.12 * s, y - 0.02, z - 0.12 * s], [-0.12 * s, y + 0.26 * s, z + 0.08 * s], 4), rod(OLEA, 0.016, [0.12 * s, y - 0.02, z - 0.12 * s], [0.12 * s, y + 0.26 * s, z + 0.08 * s], 4));
  return P;
}
M.hpe_g = function () { return [M.hpe(1), sackLoad(0xb08a58, LEATH_D, 0.76, 0.5, 0.95)]; };
M.hpe_w = function () { return [M.hpe(1), logLoad(0x6a4a2c, 0xc8a070, 0.78, 0.5, 0.95)]; };
M.ope_g = function () { return [M.ope(1), sackLoad(0x6a5648, OLEA, 0.76, 0.56, 0.95)]; };
M.ope_w = function () { return [M.ope(1), logLoad(0x4e3826, 0xb08858, 0.86, 0.54, 1.05)]; };

/* ---- asedio: catapultas y talleres ---- */
function siegeWheel(c, rim, x, z, R) {
  var P = [Rg(rim, R, 0.05, x, R + 0.02, z, 0, PI / 2), C(c, 0.09, 0.09, 0.24, x, R + 0.02, z, 6, 0, 0, PI / 2)];
  for (var i = 0; i < 4; i++) { var a = i * PI / 4; P.push(B(c, 0.07, R * 1.9, 0.05, x, R + 0.02, z, a, 0, 0, 0)); }
  return P;
}
function catapult(o) {
  var P = [B(o.frame, 0.9, 0.12, 1.7, 0, 0.5, 0), mir(function (k) { return [B(o.frame2, 0.12, 0.14, 1.9, 0.38 * k, 0.5, 0), B(o.frame, 0.1, 0.8, 0.12, 0.34 * k, 0.9, 0.2), B(o.frame2, 0.1, 0.12, 0.7, 0.34 * k, 1.28, 0.05, 0.4 * k)]; }),
    B(o.frame2, 0.9, 0.1, 0.12, 0, 0.5, 0.75), B(o.frame2, 0.9, 0.1, 0.12, 0, 0.5, -0.75), C(o.frame2, 0.05, 0.05, 0.9, 0, 1.0, 0.2, 6, 0, 0, PI / 2),
    mir(function (k) { return [siegeWheel(o.wheel, o.rim, 0.55 * k, 0.55, 0.34), siegeWheel(o.wheel, o.rim, 0.55 * k, -0.5, 0.34)]; }),
    B('T', 0.5, 0.36, 0.04, 0, 0.95, -0.82), o.extra || []];
  // brazo de lanzamiento (hueso 4): pivote en el eje, en reposo apunta atrás y arriba; al disparar gira hacia delante
  P.push(BN(4, [0, 1.0, 0.2], [rod(o.arm, 0.07, [0, 1.0, 0.2], [0, 1.75, -0.75], 6), C(o.arm, 0.2, 0.15, 0.1, 0, 1.78, -0.8, 8, -0.6), S(o.rock, 0.17, 0, 1.9, -0.8, 1, 0.9, 1), rod(o.frame2, 0.05, [0, 1.0, 0.2], [0, 0.7, 0.55], 5), B(o.frame2, 0.3, 0.22, 0.22, 0, 0.65, 0.6)]));
  return P;
}
M.hca = function () {
  return catapult({ frame: WOOD, frame2: WOOD_D, wheel: WOOD_D, rim: STEEL_D, arm: WOOD_L, rock: 0x8a8880, extra: [rod(LEATH_D, 0.02, [-0.3, 1.0, 0.2], [-0.4, 0.55, 0.6], 4), rod(LEATH_D, 0.02, [0.3, 1.0, 0.2], [0.4, 0.55, 0.6], 4), SH(STEEL, 0.5, 0.05, 0.2, 0, 0.58, 0.8)] });
};
M.oca = function () {
  return catapult({ frame: OLEA, frame2: 0x3a2a20, wheel: 0x4a3a2c, rim: OMET, arm: 0x5a4030, rock: 0x6a5a50,
    extra: [spike(BONE, 0.04, 0.3, [-0.45, 0.62, 0.9], [-0.3, 0.2, 1]), spike(BONE, 0.04, 0.3, [0.45, 0.62, 0.9], [0.3, 0.2, 1]), S(BONE, 0.11, 0, 0.7, 0.95, 1, 0.9, 0.9), spike(OMET, 0.03, 0.2, [0.2, 1.4, 0.3], [0.2, 1, 0.2]), spike(OMET, 0.03, 0.2, [-0.2, 1.4, 0.3], [-0.2, 1, 0.2])] });
};
M.hwk = function () {
  return [stoneBase(2.65, 2.65, 0.14, STONE, STONE_D), B(WOOD_D, 2.24, 1.02, 1.72, 0, 0.71, -0.35), B(PLASTER, 2.02, 0.92, 0.06, 0, 0.71, -1.22), Wd('R', 2.54, 0.78, 2.04, 0, 1.65, -0.35), Wd(ROOF_D2, 2.56, 0.07, 2.06, 0, 1.22, -0.35),
    mir(function (k) { return [B(WOOD, 0.16, 1.32, 0.16, 1.0 * k, 0.81, 0.55), B(WOOD_D, 0.06, 1.0, 0.06, 0.55 * k, 0.8, 0.5), litWin(0.76 * k, 0.84, -1.26, 0.2, 0.2, PI)]; }), B(WOOD, 2.14, 0.14, 0.16, 0, 1.32, 0.55), B(0x1a1410, 1.2, 0.82, 0.05, 0, 0.55, 0.52),
    B(WOOD, 0.82, 0.1, 1.02, 0.35, 0.28, 1.0), rod(WOOD_L, 0.05, [0.35, 0.35, 1.0], [0.35, 0.98, 0.45], 5), mir(function (k) { return [siegeWheel(WOOD_D, STEEL_D, 0.7 * k + 0.35, 1.1, 0.22), B(WOOD, 0.08, 0.5, 0.08, 0.5 * k + 0.35, 0.5, 1.0)]; }),
    barrel(-0.95, 0.14, 1.1, 1), crate(-0.4, 0.14, 1.2, 0.9), C(LEATH_D, 0.05, 0.05, 0.9, 0.8, 0.16, 1.5, 6, 0, 0, PI / 2), S(0x8a8880, 0.22, -1.0, 0.3, 0.2), banner(1.1, 1.78, -0.8, 0.62, 0.46), brazier(-0.95, 0.14, 0.52, 0.72)];
};
M.owk = function () {
  return [B(0x5a4a38, 2.85, 0.09, 2.85, 0, 0.045, 0), B(OST_D, 2.34, 0.92, 1.74, 0, 0.56, -0.4), B(OLEA, 2.44, 0.18, 1.84, 0, 1.1, -0.4), Wd('R', 2.64, 0.82, 2.16, 0, 1.58, -0.4), Wd(ODARK, 2.66, 0.07, 2.18, 0, 1.22, -0.4),
    mir(function (k) { return [C(LOG, 0.14, 0.16, 1.54, 1.05 * k, 0.81, 0.5, 7), spike(BONE, 0.05, 0.42, [1.05 * k, 1.52, 0.5], [0.2 * k, 1, 0]), S(BONE, 0.14, 0.9 * k, 1.37, 0.52, 1, 0.9, 0.9)]; }), B(ODARK, 1.32, 0.82, 0.05, 0, 0.5, 0.48), B(GLOW, 0.82, 0.42, 0.04, 0, 0.46, 0.51),
    B('T', 0.92, 0.52, 0.03, 0, 1.22, 0.6),
    B(OLEA, 0.82, 0.1, 1.02, 0.45, 0.25, 1.1), rod(0x5a4030, 0.05, [0.45, 0.3, 1.1], [0.45, 1.02, 0.55], 5), mir(function (k) { return [siegeWheel(0x4a3a2c, OMET, 0.8 * k + 0.45, 1.15, 0.22)]; }),
    barrel(-1.0, 0.09, 1.1, 1.1), S(0x6a5a50, 0.24, -0.9, 0.3, 0.3), tusk(1.15, 0.3, 0.95, 0.82, -0.3, 0.4), C(LOG, 0.1, 0.12, 0.4, -0.5, 0.2, 1.3, 6), brazier(-1.02, 0.09, 0.52, 0.72)];
};

/* ---- neutrales: monstruos, tienda y variantes de nivel del edificio principal ---- */
M.nbd = function () {
  var b = orcBody({ sk: SKINH, W: 0.28, A: 0.072, G: 0.078, lean: 0.12, cd: 0.3, sh: 1.1, hipY: 0.54, hx: 0.11, ul: 0.2, ex: 0.04, cy: 0.87, hdy: 0.1, hdz: 0.04, pants: 0x3a3430, boot: LEATH_D, bw: 0.15, bl: 0.3, belt: LEATH, sleeve: 0x7a3a2a, fore: LEATH, chest: 0x5a4a38, hand: LEATH_D, ranged: 1,
    handPos: [0.2, 0.98, 0.32], handLPos: [-0.08, 1.0, 0.62] });
  var H = b.hand, hy = b.head[1], hz = b.head[2];
  b.T.push(SH(0x4a4038, 0.5, 0.5, 0.36, 0, 0.8, 0.0, 0.05), SH('T', 0.3, 0.12, 0.04, 0, 0.6, 0.18), SH(LEATH_D, 0.44, 0.6, 0.04, 0, 0.74, -0.2), SH(0x8a1a1a, 0.5, 0.14, 0.38, 0, 1.0, 0.02));
  b.H.push(humHead(0, hy, hz, 0.135, { beard: 0x2a2018 }), Hm(0x8a1a1a, 0.16, 0, hy + 0.06, hz - 0.01, 1.05, 0.8, 1.05), SH(0x2a2420, 0.26, 0.12, 0.06, 0, hy - 0.06, hz + 0.12), limb(0x8a1a1a, 0.04, 0.03, [0.1, hy + 0.1, hz - 0.1], [0.2, hy - 0.1, hz - 0.2]));
  b.R.push(rod(WOOD, 0.032, [H[0], H[1] - 0.04, H[2] - 0.3], [H[0] - 0.08, H[1] + 0.0, H[2] + 0.62], 6), SH(WOOD_D, 0.07, 0.12, 0.16, H[0], H[1] - 0.09, H[2] - 0.02, 0.3), SH(STEEL_D, 0.6, 0.045, 0.06, H[0] - 0.06, H[1] + 0.02, H[2] + 0.5), SH(STEEL, 0.015, 0.015, 0.22, H[0] - 0.06, H[1] + 0.06, H[2] + 0.2));
  return orcFinish(b);
};
M.nog = function () {
  var OG = 0xc29a68, b = orcBody({ sk: OG, W: 0.6, A: 0.17, G: 0.17, lean: 0.5, cd: 0.7, sh: 1.25, hipY: 0.66, hx: 0.22, ul: 0.38, ex: 0.14, cy: 1.0, hdy: 0.08, hdz: 0.22, pants: 0x4a3a2a, boot: OLEA, bw: 0.3, bl: 0.5, belt: OLEA, sleeve: OG, chest: OG, hand: OG, shin: OG });
  var H = b.hand, th = 0.3, hy = b.head[1], hz = b.head[2];
  b.T.push(SH(0x6a4a2a, 0.9, 0.4, 0.5, 0, 0.62, 0.1), skull(0, 0.7, 0.34, 0.08), SH(OLEA, 0.7, 0.14, 0.5, 0, 1.12, 0.0), mir(function (k) { return spike(BONE, 0.05, 0.2, [0.42 * k, b.shy + 0.2, b.shz], [k, 1, 0], 4); }), Tz('T', 0.7, 0.5, 0.7, 0.05, 0, 0.7, -0.3, 0.03));
  b.H.push(S(OG, 0.27, 0, hy, hz, 1.05, 0.95, 1.05), S(0xb08a58, 0.2, 0, hy - 0.16, hz + 0.1, 1.2, 0.8, 1), mir(function (k) { return [S(0xffe070, 0.04, 0.1 * k, hy + 0.04, hz + 0.24), K(TSK, 0.05, 0.22, 0.12 * k, hy - 0.18, hz + 0.24, 6, -0.5, 0, 0.3 * k), S(OG, 0.07, 0.27 * k, hy, hz, 0.5, 1, 0.8)]; }), K(BONE, 0.07, 0.3, 0, hy + 0.27, hz + 0.02, 6, 0.2));
  b.R.push(pole(WOOD_D, 0.06, 1.5, H, th, 0.2), lash(OLEA, 0.07, H, th, 0.1), S(0x5a4a3c, 0.2, at(H, th, 1.22)[0], at(H, th, 1.22)[1], at(H, th, 1.22)[2], 1, 1.3, 1), spike(OMET, 0.04, 0.14, at(H, th, 1.34), ax(th)), spike(OMET, 0.04, 0.14, at(H, th, 1.2, 0.18), [0, 1, 1]), spike(OMET, 0.04, 0.14, at(H, th, 1.2, -0.18), [0, 1, -1]));
  return orcFinish(b);
};
M.nsp = function () {
  var SK = 0x2a2830, SK2 = 0x4a2c3a, P = [S(SK2, 0.5, 0, 0.62, -0.62, 1.0, 0.85, 1.35), S(SK, 0.36, 0, 0.56, 0.0, 1.0, 0.8, 1.2), S(SK, 0.28, 0, 0.6, 0.5, 1.0, 0.95, 1.0), SH('T', 0.5, 0.05, 0.4, 0, 0.98, -0.6, -0.25), SH('T', 0.12, 0.05, 0.5, 0, 0.9, -0.2)];
  [-0.08, 0.08].forEach(function (x) { P.push(S(0xff3030, 0.05, x, 0.68, 0.76), S(0xff5020, 0.035, x * 2, 0.74, 0.7)); });
  [-1, 1].forEach(function (k) { P.push(spike(0xe8e0c8, 0.04, 0.2, [0.07 * k, 0.5, 0.78], [0.2 * k, -1, 0.5], 4)); });
  [1, -1].forEach(function (k) {
    [0.3, 0.12, -0.1, -0.32].forEach(function (z0, i) {
      var id = i < 2 ? (k > 0 ? 9 : 10) : (k > 0 ? 11 : 12), sx = 0.2 * k, kx = (0.75 + i * 0.03) * k, kz = z0 + (i < 2 ? 0.32 : -0.28), fx = 1.05 * k, fz = z0 + (i < 2 ? 0.55 : -0.5);
      P.push(BN(id, [sx, 0.6, z0], [limb(SK, 0.055, 0.04, [sx, 0.6, z0], [kx, 1.05, kz]), limb(SK, 0.04, 0.025, [kx, 1.05, kz], [fx, 0.02, fz]), S(SK2, 0.05, kx, 1.05, kz)]));
    });
  });
  return P;
};
M.ngo = function () {
  var R1 = 0x7d7a74, R2 = 0x625f5a, R3c = 0x948f86, MOSS = 0x4a7a3a, EYE2 = 0xffa030, P = [];
  [1, -1].forEach(function (k) {
    var hip = [0.3 * k, 0.95, 0];
    P.push(BN(k > 0 ? 2 : 1, hip, [B(R2, 0.4, 0.5, 0.4, 0.3 * k, 0.75, 0), B(R1, 0.36, 0.5, 0.38, 0.3 * k, 0.38, 0.02), B(R2, 0.5, 0.16, 0.6, 0.3 * k, 0.08, 0.1), S(MOSS, 0.1, 0.3 * k, 0.98, 0.18, 1, 0.5, 1)]));
  });
  P.push(O(R1, 0.78, 0, 1.55, 0, 1.15, 1.0, 0.8), O(R2, 0.5, 0, 1.0, 0.0, 1.1, 0.7, 0.8), O(R3c, 0.35, 0, 1.55, 0.45, 1.1, 0.9, 0.5), S(MOSS, 0.2, -0.3, 1.95, -0.1, 1.2, 0.5, 1), S(MOSS, 0.14, 0.35, 1.7, -0.45, 1, 0.5, 1),
    O(R3c, 0.36, 0, 2.3, 0.05, 1.1, 0.9, 1.0), O(0xff9a30, 0.16, 0, 1.56, 0.72, 1, 1.2, 0.4), mir(function (k) { return [S(EYE2, 0.075, 0.13 * k, 2.34, 0.38), S(0xffe082, 0.04, 0.13 * k, 2.34, 0.43), K(R3c, 0.1, 0.3, 0.2 * k, 2.6, 0.0, 5, 0, 0, -0.4 * k), O(0xff9a30, 0.09, 0.86 * k, 2.18, 0.18, 0.8, 1.2, 0.5)]; }), SH('T', 0.5, 0.06, 0.1, 0, 1.55, 0.78), SH('T', 0.1, 0.6, 0.06, 0, 1.5, 0.8));
  [1, -1].forEach(function (k) {
    var sh = [0.85 * k, 2.0, 0];
    P.push(BN(k > 0 ? 4 : 3, sh, [O(R3c, 0.4, 0.85 * k, 2.05, 0, 1, 0.9, 1), limb(R1, 0.2, 0.18, sh, [1.0 * k, 1.15, 0.2]), limb(R2, 0.19, 0.2, [1.0 * k, 1.15, 0.2], [1.05 * k, 0.55, 0.45]), O(R1, 0.32, 1.05 * k, 0.45, 0.5, 1, 0.9, 1), S(MOSS, 0.1, 0.9 * k, 2.25, 0.05, 1, 0.5, 1)]));
  });
  return P;
};
M.nsh = function () {
  var P = [B(0x6a5a48, 2.85, 0.12, 2.85, 0, 0.06, 0), B(WOOD, 2.24, 0.52, 0.92, 0, 0.36, 0.8), B(WOOD_L, 2.34, 0.07, 1.02, 0, 0.64, 0.8)];
  [-1, 1].forEach(function (k) { P.push(C(WOOD_D, 0.07, 0.07, 2.05, 1.1 * k, 1.12, 1.2, 6), C(WOOD_D, 0.07, 0.07, 2.05, 1.1 * k, 1.12, -0.9, 6), brazier(1.25 * k, 0.12, 1.25, 0.65, 0xffe082)); });
  for (var i = 0; i < 6; i++) P.push(Wd(i % 2 ? 0xf4f0e4 : 0xc83a2a, 0.4, 0.52, 2.55, -1.0 + i * 0.4, 2.02, 0.15, 0, 0, 0));
  P.push(B(WOOD_D, 2.24, 0.08, 0.08, 0, 2.08, 1.2), B(0x2a2018, 2.0, 1.4, 0.06, 0, 1.0, -0.95), barrel(-0.8, 0.14, -0.5, 1.1), crate(0.9, 0.12, -0.5, 1.2), barrel(1.0, 0.12, 1.55, 0.9));
  [[0xe03a3a, -0.7], [0x3a6ae0, -0.3], [0xe0b030, 0.1], [0x60c860, 0.5], [0xc060e0, 0.9]].forEach(function (q) { P.push(C(0xd8e8f0, 0.07, 0.09, 0.14, q[1], 0.72, 0.8, 6), S(q[0], 0.07, q[1], 0.78, 0.8), S(0xb08a58, 0.12, q[1] + 0.05, 0.1, 1.4)); });
  P.push(C(GOLD, 0.35, 0.35, 0.05, 0, 2.74, 0.15, 14, PI / 2), Rg(GOLD, 0.35, 0.04, 0, 2.74, 0.15, 0, 0), O(0x38e0ff, 0.14, 0, 2.74, 0.22, 1, 1.3, 0.6));
  return P;
};
M.hth_2 = function () { return [M.hth(), mir(function (k) { return [C(WOOD_D, 0.04, 0.04, 1.35, 1.95 * k, 2.62, 1.95, 5), B('T', 0.03, 0.52, 0.42, 1.95 * k, 3.04, 2.12), K(GOLD, 0.06, 0.15, 1.95 * k, 3.38, 1.95, 5), brazier(1.88 * k, 0.2, 1.88, 0.85, 0xffe082)]; }), shieldCrest(0, 2.02, 1.18, 0.24, 0)]; };
M.hth_3 = function () {
  return [M.hth_2(), mir(function (k) { return [C(STONE, 0.32, 0.36, 1.78, 2.15 * k, 0.9, 0, 10), K('R', 0.45, 0.75, 2.15 * k, 2.12, 0, 10), K(GOLD, 0.05, 0.14, 2.15 * k, 2.58, 0, 5), litWin(2.15 * k, 1.25, 0.31, 0.14, 0.24, 0)]; }), C(GOLD, 0.22, 0.28, 0.22, 0, 4.15, 0, 10), S(0xffe082, 0.2, 0, 4.4, 0), Rg(GOLD, 0.28, 0.03, 0, 4.4, 0, PI / 2)];
};
M.oth_2 = function () { return [M.oth(), mir(function (k) { return [C(LOG, 0.1, 0.12, 2.1, 2.05 * k, 1.05, 2.05, 6), S(BONE, 0.18, 2.05 * k, 2.2, 2.05, 1, 0.9, 0.9), spike(BONE, 0.05, 0.42, [2.05 * k, 2.35, 2.05], [0.4 * k, 1, 0]), brazier(1.82 * k, 0.09, 2.1, 0.85, FIRE)]; })]; };
M.oth_3 = function () { return [M.oth_2(), spikes(2.15, 0.82, 14, 0.92, BONE), mir(function (k) { return [C(LOG, 0.17, 0.19, 2.7, 2.3 * k, 1.35, 0, 7), S(BONE, 0.24, 2.3 * k, 2.78, 0, 1, 0.9, 1), spike(0xd04020, 0.08, 0.55, [2.3 * k, 2.94, 0], [0, 1, 0]), brazier(2.26 * k, 0.09, 1.12, 0.88, 0xff5030)]; })]; };

// montaraz: capa verde con capucha, carcaj y arco largo
M.hrg = function () {
  var GRN = 0x3f7a42, GRN_D = 0x2a5230;
  var b = orcBody({ sk: SKINH, W: 0.26, A: 0.07, G: 0.075, lean: 0.06, cd: 0.3, sh: 1.08, hipY: 0.54, hx: 0.11, ul: 0.2, ex: 0.04, cy: 0.87, hdy: 0.1, hdz: 0.04, pants: 0x4a4a38, boot: LEATH_D, bw: 0.15, bl: 0.3, belt: LEATH, sleeve: GRN, fore: LEATH, chest: GRN, hand: LEATH_D, ranged: 1,
    handPos: [0.14, 1.0, 0.4], handLPos: [-0.08, 1.0, 0.62] });
  var H = b.hand, hy = b.head[1], hz = b.head[2], ch = b.shy;
  b.T.push(CH(GRN_D, 0.52, 0.3, 0.32, 0, 0.9, 0.02, b.ln, 0, 0, 1.08), SH('T', 0.3, 0.1, 0.035, 0, 0.62, 0.17), SH(GOLD, 0.3, 0.035, 0.04, 0, 0.58, 0.17), SH(GRN, 0.5, 0.86, 0.04, 0, 0.62, -0.2), SH('T', 0.5, 0.05, 0.05, 0, 0.2, -0.2),
    limb(LEATH_D, 0.08, 0.07, [0.1, 0.62, -0.26], [0.18, 1.06, -0.3]), ring(4, function (i) { return [rod(WOOD_L, 0.011, [0.14 + i * 0.03, 1.0, -0.3], [0.18 + i * 0.03, 1.22, -0.32], 4), spike('T', 0.025, 0.08, [0.18 + i * 0.03, 1.22, -0.32], [0, 1, 0], 4)]; }),
    mir(function (k) { return plateShoulder(0.3 * k, ch + 0.04, 0, 0.08, k, { c: GRN_D, trim: GOLD }); }));
  b.H.push(humHead(0, hy, hz, 0.135, { hair: 0x5a3a20 }), Hm(GRN, 0.175, 0, hy + 0.04, hz - 0.02, 1.08, 0.95, 1.1), spike(GRN, 0.12, 0.3, [0, hy + 0.1, hz - 0.1], [0, 0.3, -1], 6), spike('T', 0.025, 0.24, [0.1, hy + 0.14, hz - 0.08], [0.4, 0.8, -0.6], 4));
  var x = H[0], y = H[1], z = H[2];
  b.R.push(rod(WOOD_L, 0.03, [x, y + 0.55, z - 0.02], [x, y + 0.28, z + 0.14], 6), rod(WOOD_L, 0.034, [x, y + 0.28, z + 0.14], [x, y - 0.28, z + 0.14], 6), rod(WOOD_L, 0.03, [x, y - 0.28, z + 0.14], [x, y - 0.55, z - 0.02], 6),
    SH(GOLD, 0.05, 0.12, 0.05, x, y, z + 0.14), rod(0xe8e0d0, 0.008, [x, y + 0.55, z - 0.02], [x, y - 0.55, z - 0.02], 4), rod(WOOD_D, 0.012, [x, y, z - 0.02], [x, y, z + 0.5], 4), spike(STEEL, 0.03, 0.09, [x, y, z + 0.5], [0, 0, 1], 4));
  return orcFinish(b);
};
var BLD = { hth: 1, hfa: 1, hba: 1, hbs: 1, hal: 1, hav: 1, hto: 1, hmk: 1, hwk: 1, owk: 1, nsh: 1, hth_2: 1, hth_3: 1, oth_2: 1, oth_3: 1, oth: 1, ofa: 1, oba: 1, obs: 1, oal: 1, oav: 1, oto: 1, omk: 1, mine: 1 };
var out = {};
Object.keys(M).forEach(function (k) { out[k] = function () { L.round(BLD[k] ? 1 : 2); var r = flat(M[k]()); L.round(2); return r; }; });
out.__pat = PAT;
return out;
};
