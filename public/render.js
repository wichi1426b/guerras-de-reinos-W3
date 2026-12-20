/* Guerra de Reinos — gráficos 3D (three.js r128) */
(function () {
var T = THREE, D = window.D, N = D.N, U = D.U;
var R3 = window.R3 = {};
var renderer, scene, camera, world, dummy = new T.Object3D(), md = new T.Object3D(), tmpC = new T.Color(), mobile = false;
var matV, matA, matGhost, groundY = 0;
R3.uTime = { value: 0 };
R3.cam = { tx: 64, tz: 64, d: 26 };

/* ---------------- primitivas y fusión de geometrías ---------------- */
var PR = {};
function prim(k) {
  if (PR[k]) return PR[k];
  var g;
  if (k === 'box') g = new T.BoxGeometry(1, 1, 1);
  else if (k === 'cyl') g = new T.CylinderGeometry(0.5, 0.5, 1, 8);
  else if (k === 'cyl10') g = new T.CylinderGeometry(0.5, 0.5, 1, 10);
  else if (k === 'sph') g = new T.SphereGeometry(0.5, 8, 6);
  else if (k === 'cone') g = new T.ConeGeometry(0.5, 1, 8);
  else if (k === 'cone4') g = new T.ConeGeometry(0.5, 1, 4);
  else if (k === 'cone10') g = new T.ConeGeometry(0.5, 1, 10);
  else if (k === 'prism') { g = new T.CylinderGeometry(0.5, 0.5, 1, 3); g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2); }
  else if (k === 'taper') g = new T.CylinderGeometry(0.35, 0.5, 1, 8);
  else if (k === 'hemi') g = new T.SphereGeometry(0.5, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2);
  else if (k === 'sphhi') g = new T.SphereGeometry(0.5, 8, 6);
  else if (k === 'sphlo') g = new T.SphereGeometry(0.5, 6, 4);
  else if (k === 'sphxs') g = new T.SphereGeometry(0.5, 5, 3);
  else if (k === 'oct') g = new T.OctahedronGeometry(0.5, 0);
  else if (k === 'wedge') { g = new T.CylinderGeometry(0.5, 0.5, 1, 3); g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2); g.translate(0, -0.125, 0); g.scale(1, 1 / 0.75, 1 / 0.866); }
  else if (k === 'rbox1' || k === 'rbox2') g = roundedBox(k === 'rbox1' ? 0.1 : 0.24);
  else {
    var m;
    if ((m = k.match(/^cap_([\d.]+)_([\d.]+)$/))) g = capsule(+m[1], +m[2]);
    else if ((m = k.match(/^chest_([\d.]+)$/))) g = chestGeo(+m[1]);
    else if ((m = k.match(/^cyl_(\d+)_([\d.]+)$/))) g = new T.CylinderGeometry(0.5 * +m[2], 0.5, 1, +m[1]);
    else if ((m = k.match(/^cone_(\d+)$/))) g = new T.ConeGeometry(0.5, 1, +m[1]);
    else if ((m = k.match(/^tor_([\d.]+)$/))) { g = new T.CylinderGeometry(0.5 * +m[1], 0.5, 1, 4); g.rotateY(Math.PI / 4); g.scale(Math.SQRT2, 1, Math.SQRT2); }
    else if ((m = k.match(/^ring_([\d.]+)(?:_(\d))?$/))) g = m[2] === '1' ? new T.TorusGeometry(0.5, 0.5 * +m[1], 3, 8) : m[2] === '2' ? new T.TorusGeometry(0.5, 0.5 * +m[1], 4, 11) : new T.TorusGeometry(0.5, 0.5 * +m[1], 5, 14);
    else g = new T.BoxGeometry(1, 1, 1);
  }
  return (PR[k] = g.index ? g.toNonIndexed() : g);
}
// caja con esquinas redondeadas y normales suaves
function roundedBox(r) {
  var g = new T.BoxGeometry(1, 1, 1, 2, 2, 2), p = g.attributes.position, n = g.attributes.normal, v = new T.Vector3(), inner = new T.Vector3(), d = new T.Vector3(), h = 0.5 - r;
  for (var i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); inner.set(Math.max(-h, Math.min(h, v.x)), Math.max(-h, Math.min(h, v.y)), Math.max(-h, Math.min(h, v.z)));
    d.subVectors(v, inner); var l = d.length(); if (l < 1e-6) continue; d.multiplyScalar(1 / l);
    p.setXYZ(i, inner.x + d.x * r, inner.y + d.y * r, inner.z + d.z * r); n.setXYZ(i, d.x, d.y, d.z);
  }
  return g;
}
// cápsula: radio abajo 0.5, radio arriba 0.5*ratio, largo total = aspect (en unidades de diámetro)
function capsule(ratio, aspect) {
  var rb = 0.5, rt = 0.5 * ratio, H = Math.max(aspect, rb + rt + 0.01), pts = [], i, a;
  for (i = 0; i <= 2; i++) { a = -Math.PI / 2 + i / 2 * Math.PI / 2; pts.push(new T.Vector2(Math.max(0.001, Math.cos(a) * rb), rb + Math.sin(a) * rb)); }
  for (i = 0; i <= 2; i++) { a = i / 2 * Math.PI / 2; pts.push(new T.Vector2(Math.max(0.001, Math.cos(a) * rt), H - rt + Math.sin(a) * rt)); }
  var g = new T.LatheGeometry(pts, 6); g.translate(0, -H / 2, 0); g.computeVertexNormals(); return g;
}
// torso abombado: cintura, pecho y hombros
function chestGeo(sh) {
  var prof = [[0.001, 0], [0.36, 0.02], [0.4, 0.25], [0.5, 0.6], [0.5 * sh + 0.02, 0.85], [0.42 * sh, 0.97], [0.001, 1.0]];
  var g = new T.LatheGeometry(prof.map(function (q) { return new T.Vector2(q[0], q[1]); }), 10); g.translate(0, -0.5, 0); g.computeVertexNormals(); return g;
}
var ROUND = 'rbox2';
function pt(k, col, x, y, z, sx, sy, sz, rx, ry, rz) {
  md.position.set(x, y, z); md.rotation.set(rx || 0, ry || 0, rz || 0); md.scale.set(sx, sy, sz); md.updateMatrix();
  return { k: k, col: col, m: md.matrix.clone(), b: 0, pv: null };
}
function box(c, w, h, d, x, y, z, rx, ry, rz) { return pt('box', c, x, y, z, w, h, d, rx, ry, rz); }
function cyl(c, r, h, x, y, z, rx, rz) { return pt('cyl', c, x, y, z, r * 2, h, r * 2, rx, 0, rz); }
function sph(c, r, x, y, z, sx, sy, sz) { return pt('sph', c, x, y, z, r * 2 * (sx || 1), r * 2 * (sy || 1), r * 2 * (sz || 1)); }
function cone(c, r, h, x, y, z, k, rx, ry) { return pt(k || 'cone', c, x, y, z, r * 2, h, r * 2, rx, ry, 0); }
function q20(v) { return Math.max(0.05, Math.round(v * 20) / 20); }
var LIB = {
  box: function (c, w, h, d, x, y, z, rx, ry, rz) { return pt(ROUND, c, x, y, z, w, h, d, rx, ry, rz); },
  sharp: function (c, w, h, d, x, y, z, rx, ry, rz) { return pt('box', c, x, y, z, w, h, d, rx, ry, rz); },
  cap: function (c, rt, rb, len, x, y, z, rx, ry, rz) { var b = Math.max(rb, 0.005); return pt('cap_' + q20(rt / b) + '_' + (Math.round(len / (2 * b) * 4) / 4), c, x, y, z, b * 2, b * 2, b * 2, rx, ry, rz); },
  chest: function (c, w, h, d, x, y, z, rx, ry, rz, sh) { return pt('chest_' + q20(sh || 1), c, x, y, z, w, h, d, rx, ry, rz); },
  round: function (lvl) { ROUND = lvl === 0 ? 'box' : lvl === 1 ? 'rbox1' : 'rbox2'; },
  bone: function (id, pv, parts, pv2) { (function walk(a) { a.forEach(function (q) { if (Array.isArray(q)) walk(q); else if (q) { q.b = id; q.pv = pv; q.pv2 = pv2 || null; } }); })(parts); return parts; },
  pat: function (pat, parts) { (function walk(a) { a.forEach(function (q) { if (Array.isArray(q)) walk(q); else if (q) q.pat = pat; }); })(parts); return parts; },
  cyl: function (c, rt, rb, h, x, y, z, seg, rx, ry, rz) { var b = Math.max(rb, 0.001); return pt('cyl_' + (seg || 8) + '_' + q20(rt / b), c, x, y, z, b * 2, h, b * 2, rx, ry, rz); },
  sph: function (c, r, x, y, z, sx, sy, sz, rx, ry, rz) { var big = r * Math.max(sx || 1, sy || 1, sz || 1); return pt(big < 0.045 ? 'sphxs' : big < 0.085 ? 'sphlo' : 'sphhi', c, x, y, z, r * 2 * (sx || 1), r * 2 * (sy || 1), r * 2 * (sz || 1), rx, ry, rz); },
  sphl: function (c, r, x, y, z, sx, sy, sz, rx, ry, rz) { return pt('sphlo', c, x, y, z, r * 2 * (sx || 1), r * 2 * (sy || 1), r * 2 * (sz || 1), rx, ry, rz); },
  hemi: function (c, r, x, y, z, sx, sy, sz, rx, ry, rz) { return pt('hemi', c, x, y, z, r * 2 * (sx || 1), r * 2 * (sy || 1), r * 2 * (sz || 1), rx, ry, rz); },
  cone: function (c, r, h, x, y, z, seg, rx, ry, rz) { return pt('cone_' + (seg || 8), c, x, y, z, r * 2, h, r * 2, rx, ry, rz); },
  torso: function (c, wt, wb, h, d, x, y, z, rx, ry, rz) { return pt('tor_' + q20(wt / wb), c, x, y, z, wb, h, d, rx, ry, rz); },
  ring: function (c, r, tube, x, y, z, rx, ry, rz) { return pt('ring_' + q20(tube / r) + '_' + (r < 0.1 ? 1 : r < 0.25 ? 2 : 3), c, x, y, z, r * 2, r * 2, r * 2, rx, ry, rz); },
  wedge: function (c, w, h, d, x, y, z, rx, ry, rz) { return pt('wedge', c, x, y, z, w, h, d, rx, ry, rz); },
  oct: function (c, s, x, y, z, sx, sy, sz, rx, ry, rz) { return pt('oct', c, x, y, z, s * (sx || 1), s * (sy || 1), s * (sz || 1), rx, ry, rz); }
};
function merge(parts, team) {
  var pos = [], nor = [], col = [], pats = [], bones = [], pivs = [], pivs2 = [], tc = new T.Color(team), td = new T.Color(team).multiplyScalar(0.62), c = new T.Color(), gs = [], minY = 1e9, maxY = -1e9, PM = window.MODEL_PAT || {};
  parts.forEach(function (p) {
    var g = prim(p.k).clone(); g.applyMatrix4(p.m); gs.push(g);
    var pa = g.attributes.position.array; for (var i = 1; i < pa.length; i += 3) { if (pa[i] < minY) minY = pa[i]; if (pa[i] > maxY) maxY = pa[i]; }
  });
  var span = Math.max(0.3, maxY - minY);
  parts.forEach(function (p, idx) {
    var g = gs[idx], pa = g.attributes.position.array, na = g.attributes.normal.array, team = p.col === 'T' || p.col === 'D' || p.col === 'R';
    if (p.col === 'T' || p.col === 'R') c.copy(tc); else if (p.col === 'D') c.copy(td); else c.set(p.col);
    var pat = p.pat != null ? p.pat : p.col === 'R' ? 3 : team ? 5 : (PM[p.col] != null ? PM[p.col] : 5), pv = p.pv || [0, 0, 0], pv2 = p.pv2 || pv, nv = pa.length / 3;
    for (var j = 0; j < nv; j++) { pats.push(pat); bones.push(p.b || 0); pivs.push(pv[0], pv[1], pv[2]); pivs2.push(pv2[0], pv2[1], pv2[2]); }
    var jit = team ? 1 : 1 + (((idx * 37) % 11) - 5) * 0.012;
    for (var i = 0; i < pa.length; i++) { pos.push(pa[i]); nor.push(na[i]); }
    for (i = 0; i < pa.length / 3; i++) { var t = Math.min(1, (pa[i * 3 + 1] - minY) / span * 1.7), ao = (team ? 0.82 + 0.18 * t : 0.66 + 0.34 * t) * jit; col.push(Math.min(1, c.r * ao), Math.min(1, c.g * ao), Math.min(1, c.b * ao)); }
  });
  var out = new T.BufferGeometry();
  out.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  out.setAttribute('aPat', new T.Float32BufferAttribute(pats, 1));
  out.setAttribute('aBone', new T.Float32BufferAttribute(bones, 1));
  out.setAttribute('aPivot', new T.Float32BufferAttribute(pivs, 3));
  out.setAttribute('aPivP', new T.Float32BufferAttribute(pivs2, 3));
  out.computeBoundingSphere();
  return out;
}

/* ---------------- modelos ---------------- */
var SK = 0xf0c8a0, ST = 0xb8c2cc, DST = 0x6b7480, LE = 0x7a5030, WO = 0x8a6038, GO = 0xe0b040, OS = 0x5f8a3a, BO = 0xe8dcc0, ME = 0x5a5a60, STONE = 0xd9d2c0;
function legs(c, w, h, sp) { return [box(c, w, h, w, -sp, h / 2, 0), box(c, w, h, w, sp, h / 2, 0)]; }
function quad(c, w, h, x, z, y) { return [box(c, w, h, w, -x, y + h / 2, -z), box(c, w, h, w, x, y + h / 2, -z), box(c, w, h, w, -x, y + h / 2, z), box(c, w, h, w, x, y + h / 2, z)]; }
var MODELS = {};
if (window.makeModels) { var NEWM = window.makeModels(LIB); window.MODEL_PAT = NEWM.__pat || {}; delete NEWM.__pat; Object.keys(NEWM).forEach(function (k) { MODELS[k] = NEWM[k]; }); }
var GEO = {};
R3.geoFor = function (k, o) { return geoFor(k, o); };
function geoFor(k, owner) { var key = k + '_' + owner; if (GEO[key]) return GEO[key]; var col = owner < 8 ? D.COLORS[owner] : owner === 9 ? 0x9a5a34 : 0x888888; return (GEO[key] = merge(MODELS[k](), col)); }

/* ---------------- instancias ---------------- */
var IM = {}, IMlist = [];
function inst(key, geo, mat, anim) {
  var o = IM[key];
  if (!o) { o = IM[key] = { key: key, geo: geo, mat: mat || matV, cap: 0, n: 0, mesh: null, anim: !!anim, aa: null }; IMlist.push(o); }
  return o;
}
function push(o) {
  if (o.n >= o.cap) {
    var cap = Math.max(16, o.cap * 2), m = new T.InstancedMesh(o.geo, o.mat, cap);
    m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    if (!isSoftwareGl && (o.mat === matV || o.mat === matA)) { m.castShadow = true; m.receiveShadow = true; }
    if (o.mesh) {
      m.instanceMatrix.array.set(o.mesh.instanceMatrix.array.subarray(0, o.n * 16));
      if (o.mesh.instanceColor) { m.setColorAt(0, tmpC.set(0)); m.instanceColor.array.set(o.mesh.instanceColor.array.subarray(0, o.n * 3)); }
      world.remove(o.mesh); o.mesh.dispose();
    }
    o.mesh = m; o.cap = cap; world.add(m);
    if (o.anim) { var arr = new Float32Array(cap * 4); if (o.aa) arr.set(o.aa.array.subarray(0, o.n * 4)); o.aa = new T.InstancedBufferAttribute(arr, 4); o.aa.setUsage(T.DynamicDrawUsage); o.geo.setAttribute('aAnim', o.aa); }
  }
  dummy.updateMatrix(); o.mesh.setMatrixAt(o.n, dummy.matrix);
  return o.n++;
}
function pushColor(o, c) { var i = push(o); tmpC.set(c); o.mesh.setColorAt(i, tmpC); return i; }
function pushRGB(o, r, g, b) { var i = push(o); tmpC.setRGB(r, g, b); o.mesh.setColorAt(i, tmpC); return i; }
function beginInst() { IMlist.forEach(function (o) { o.n = 0; }); }
function setAnim(o, i, st, t, sd, sty) { if (!o.aa) return; var a = o.aa.array; a[i * 4] = st; a[i * 4 + 1] = t; a[i * 4 + 2] = sd; a[i * 4 + 3] = sty || 0; }
function endInst() { IMlist.forEach(function (o) { if (!o.mesh) return; o.mesh.count = o.n; o.mesh.instanceMatrix.needsUpdate = true; if (o.mesh.instanceColor) o.mesh.instanceColor.needsUpdate = true; if (o.aa) o.aa.needsUpdate = true; }); }

/* ---------------- sombreadores: texturas pintadas y huesos ---------------- */
var GL_ANIM = [
'attribute float aBone; attribute vec3 aPivot; attribute vec3 aPivP; attribute vec4 aAnim; uniform float uTime;',
'float sm(float a,float b,float x){ return smoothstep(a,b,x); }',
'float rg(float x,float lo,float hi){ return step(lo,x)*step(x,hi); }',
'bool ib(float b,float n){ return abs(b-n)<.5; }',
// curvas de ataque: t = segundos desde que el motor aplica el golpe; el contacto visible es a los 0.12 s
'float cR(float t){ return sm(0.,.07,t)*(1.-sm(.07,.12,t)); }',
'float cF(float t){ return sm(.07,.12,t)*(1.-sm(.2,.45,t)); }',
'float cH(float t){ return sm(0.,.06,t)*(1.-sm(.3,.45,t)); }',
'float parentOf(float b){ if(ib(b,16.))return 4.; if(ib(b,17.))return 3.; if(ib(b,21.))return 14.; if(ib(b,22.))return 15.; if(ib(b,18.))return 2.; if(ib(b,19.))return 1.; return 0.; }',
'bool inTorso(float b){ return ib(b,3.)||ib(b,4.)||ib(b,5.)||ib(b,14.)||ib(b,15.)||ib(b,16.)||ib(b,17.)||ib(b,20.)||ib(b,21.)||ib(b,22.); }',
'float twist(float st,float t,float sd,float sty){',
'  float walk=rg(st,.5,1.5), atk=rg(st,1.5,2.5), wrk=rg(st,2.5,3.5), cst=rg(st,3.5,4.5), car=rg(st,4.5,5.5), ham=rg(st,5.5,6.5), idle=1.-walk-atk-wrk-cst-car-ham;',
'  float wph=uTime*9.+sd*6.2831, y=(walk+car*t)*sin(wph)*.1 + idle*sin(uTime*.4+sd*7.)*.04;',
'  float W=0., Fv=0.;',
'  if(sty<1.5){W=.3;Fv=-.3;} else if(sty<2.5){W=.4;Fv=-.5;} else if(sty<3.5){W=.35;Fv=-.45;} else if(sty<4.5){W=0.;} else if(sty<5.5){W=.5;Fv=-.5;} else if(sty<6.5){W=.15;Fv=-.2;} else if(sty<7.5){W=.4;Fv=-.5;} else if(sty<8.5){W=.5;Fv=-.5;} else if(sty<9.5){W=.3;Fv=-.35;} else if(sty<10.5){W=0.;} else if(sty<11.5){W=.5;Fv=-.55;}',
'  y += atk*(W*cR(t)+Fv*cF(t));',
'  y += cst*.25*(sm(0.,.22,t)*(1.-sm(.28,.34,t)));',
'  float cp=fract(uTime+sd); y += wrk*(.3*sm(0.,.55,cp)*(1.-sm(.55,.65,cp)) - .3*sm(.55,.65,cp)*(1.-sm(.75,1.,cp)));',
'  float hp=fract(uTime*1.8+sd); y += ham*(.15*sm(0.,.6,hp)*(1.-sm(.6,.7,hp)) - .12*sm(.6,.7,hp)*(1.-sm(.8,1.,hp)));',
'  return y; }',
'vec3 boneA(float b,float st,float t,float sd,float sty){',
'  if (b<.5) return vec3(0.);',
'  float walk=rg(st,.5,1.5), atk=rg(st,1.5,2.5), wrk=rg(st,2.5,3.5), cst=rg(st,3.5,4.5), car=rg(st,4.5,5.5), ham=rg(st,5.5,6.5), idle=1.-walk-atk-wrk-cst-car-ham;',
'  float mv=walk+car*t, wph=uTime*9.+sd*6.2831, sw=sin(wph), cw=cos(wph), br=sin(uTime*1.7+sd*5.);',
'  float R=cR(t), F=cF(t), H=cH(t);',
'  if (ib(b,1.)) return vec3(mv*sw*.6,0.,0.);',
'  if (ib(b,2.)) return vec3(-mv*sw*.6 - atk*.25*F*step(sty,5.5),0.,0.);',
'  if (ib(b,18.)) return vec3(.8*max(0.,cw)*mv + atk*.2*R,0.,0.);',
'  if (ib(b,19.)) return vec3(.8*max(0.,-cw)*mv + atk*.2*R,0.,0.);',
'  if (ib(b,5.)) return vec3(0., idle*sin(uTime*.6+sd*9.)*.22 + walk*sin(wph*.5)*.06 + atk*.12*cF(t), 0.);',
'  if (ib(b,23.)) return vec3(atk*step(6.5,sty)*step(sty,7.5)*(.6*F-.2*R) + atk*step(12.5,sty)*(.6*F-.2*R), idle*sin(uTime*.6+sd*9.)*.22 + walk*sin(wph*.5)*.06, 0.);',
'  float fl=sin(uTime*(6.5+walk*3.5+atk*5.)+sd*6.2831)*.5+.1;',
'  if (ib(b,6.)) return vec3(0.,0.,fl);',
'  if (ib(b,7.)) return vec3(0.,0.,-fl);',
'  float gs=sin(uTime*10.5+sd*6.2831)*walk*.6;',
'  float up=atk*step(5.5,sty)*step(sty,6.5)*H, wb=atk*step(6.5,sty)*step(sty,7.5)*H;',
'  if (ib(b,9.)||ib(b,10.)) return vec3((ib(b,9.)?gs:-gs) - up*1.0 - wb*.5,0.,0.);',
'  if (ib(b,11.)||ib(b,12.)) return vec3((ib(b,11.)?-gs:gs) + up*.3,0.,0.);',
'  if (ib(b,13.)) return vec3(0.,sin(uTime*(2.5+walk*7.)+sd*4.)*.4,0.);',
'  if (ib(b,20.)) return vec3(0.);',
'  bool rA=ib(b,4.)||ib(b,14.), lA=ib(b,3.)||ib(b,15.), rF=ib(b,16.)||ib(b,21.), lF=ib(b,17.)||ib(b,22.);',
'  float rgd=(ib(b,14.)||ib(b,15.)||ib(b,21.)||ib(b,22.))?.15:1.;',
'  float Rx=0.,Rz=0.,RF=0.,Lx=0.,Lz=0.,LF=0.;',
'  float cp=fract(uTime+sd), cr=sm(0.,.55,cp)*(1.-sm(.55,.65,cp)), cf=sm(.55,.65,cp)*(1.-sm(.75,1.,cp));',
'  float hp=fract(uTime*1.8+sd), hr=sm(0.,.6,hp)*(1.-sm(.6,.7,hp)), hf=sm(.6,.7,hp)*(1.-sm(.8,1.,hp));',
'  float cu=sm(0.,.22,t)*(1.-sm(.28,.34,t)), cl=sm(.28,.34,t)*(1.-sm(.45,.6,t));',
'  float R2=cR(t-.18), F2=cF(t-.18), rl=sm(.14,.26,t)*(1.-sm(.3,.45,t)), kb=sm(0.,.04,t)*(1.-sm(.05,.2,t));',
'  if (sty<1.5) { Rx=-2.6*R-.4*F; RF=-.7*R-.1*F; Lx=-.5*R+.2*F; }',
'  else if (sty<2.5) { Rx=-2.4*R-.4*F; Rz=.5*R-.6*F; RF=-.5*R-.2*F; Lx=-1.1*H; Lz=-.35*H; LF=-.5*H; }',
'  else if (sty<3.5) { Rx=-3.0*R-.2*F; RF=-.2*R; Lx=-.5*H; }',
'  else if (sty<4.5) { Rx=-.16*kb; Lx=.9*rl; LF=-.3*rl; }',
'  else if (sty<5.5) { Rx=2.3*R-1.5*F; RF=-.4*R-.2*F; Lx=-.8*H; Lz=-.2*H; }',
'  else if (sty<6.5) { Rx=.3*R-.35*F; Lx=-.2*H; }',
'  else if (sty<7.5) { Rx=-2.5*R-.3*F; Rz=.4*R-.5*F; RF=-.4*R; }',
'  else if (sty<8.5) { Rx=1.8*R-1.2*F; RF=-.3*R; }',
'  else if (sty<9.5) { Rx=-2.9*R-.1*F; RF=-.2*R; Lx=-2.7*R-.1*F; Lz=.2*(R+F); }',
'  else if (sty<10.5) { Rx=-1.0*H-.5*F; Lx=-1.4*H; Lz=-.3*H; }',
'  else if (sty<11.5) { Rx=-2.7*R-.3*F; RF=-.3*R; Lx=-2.6*R2-.3*F2; }',
'  else if (sty<12.5) { Rx=-1.0*H-.55*F; Lx=-1.0*H; Lz=-.5*H; }',
'  else if (sty<13.5) { Rx=-2.2*R; Lx=-2.2*R; }',
'  else { Rx=2.0*sm(0.,.1,t)*(1.-sm(.14,.45,t)); }',
'  Rx*=atk; Rz*=atk; RF*=atk; Lx*=atk; Lz*=atk; LF*=atk;',
'  float castR=-2.3*cu-1.5*cl; Rx+=cst*castR; Lx+=cst*castR; Rz+=cst*(.5*cu-.3*cl); Lz-=cst*(.5*cu-.3*cl); RF-=cst*.3*cu; LF-=cst*.3*cu;',
'  Rx+=wrk*(-2.7*cr-.5*cf); RF+=wrk*(-.6*cr); Lx+=wrk*(-.8*cr+.2*cf);',
'  Rx+=ham*(-1.9*hr-.6*hf); RF+=ham*(-.5*hr); Lx+=ham*(-1.0*hr);',
'  Rx+=car*-.42; Lx+=car*-.42; RF+=car*-.8; LF+=car*-.8; Rz-=car*.3; Lz+=car*.3;',
'  float cat=step(13.5,sty); float ws=walk*sw*.45*(1.-cat); br*=1.-cat;',
'  if (rA) return vec3((ws-idle*br*.05)*rgd+Rx, 0., Rz);',
'  if (lA) return vec3((-ws+idle*br*.05)*rgd+Lx, 0., Lz);',
'  if (rF) return vec3(-.3*walk*(.6+.4*sin(wph+1.5))*rgd+RF, 0., 0.);',
'  if (lF) return vec3(-.3*walk*(.6+.4*sin(wph-1.5))*rgd+LF, 0., 0.);',
'  return vec3(0.);',
'}',
'mat3 rotE(vec3 a){ float cx=cos(a.x), sx=sin(a.x), cy=cos(a.y), sy=sin(a.y), cz=cos(a.z), sz=sin(a.z);',
'  mat3 Rx=mat3(1.,0.,0., 0.,cx,sx, 0.,-sx,cx), Ry=mat3(cy,0.,-sy, 0.,1.,0., sy,0.,cy), Rz=mat3(cz,sz,0., -sz,cz,0., 0.,0.,1.);',
'  return Ry*Rx*Rz; }'].join('\n');
var GL_PAT = [
'float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }',
'float vno(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x), mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x), f.y); }',
'vec2 puv(vec3 p, vec3 n){ vec3 a=abs(n); if (a.y>a.x && a.y>a.z) return p.xz; if (a.x>a.z) return p.zy; return p.xy; }',
'float patMul(float pat, vec3 p, vec3 n){',
'  if (pat < 0.5) return 1.;',
'  vec2 uv = puv(p, n); float nz = vno(uv*6.)*0.55 + vno(uv*17.)*0.45;',
'  if (pat < 1.5) { vec2 b = uv*vec2(3.,4.6); b.x += floor(b.y)*0.5; vec2 f = fract(b); float e = min(min(f.x,1.-f.x)*3., min(f.y,1.-f.y)*4.6);',
'    return mix(0.58, 0.84 + h21(floor(b))*0.24, smoothstep(0.,0.1,e)) * (0.9 + nz*0.18); }',
'  if (pat < 2.5) { float pl = fract(uv.x*5.); float ln = smoothstep(0.,0.07,min(pl,1.-pl)); float gr = 0.88 + 0.12*sin(uv.y*24. + vno(uv*vec2(2.,8.))*7.);',
'    return mix(0.62,1.,ln)*gr*(0.94 + nz*0.1); }',
'  if (pat < 3.5) { vec2 t = uv*vec2(5.5,6.5); t.x += floor(t.y)*0.5; vec2 f = fract(t); float ed = smoothstep(0.,0.14,f.y)*smoothstep(0.,0.07,min(f.x,1.-f.x));',
'    return (0.62 + 0.38*ed)*(0.88 + h21(floor(t))*0.2)*(0.78 + 0.22*f.y); }',
'  if (pat < 4.5) return 0.74 + vno(vec2(uv.x*38., uv.y*2.5))*0.32 + nz*0.06;',
'  if (pat < 5.5) return 0.9 + nz*0.17;',
'  if (pat < 6.5) return 0.82 + 0.3*smoothstep(0.35,0.95,fract(dot(p, vec3(0.7,1.6,0.4))*1.4)) + nz*0.05;',
'  return 1.;',
'}'].join('\n');
function patchMat(mat, anim, sway) {
  mat.onBeforeCompile = function (sh) {
    sh.uniforms.uTime = R3.uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + (sway && !anim ? 'uniform float uTime;\n' : '') + 'attribute float aPat; varying float vPat; varying vec3 vOP; varying vec3 vON;\n' + (anim ? GL_ANIM : ''))
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + (anim ? 'float hT = step(99.5, aAnim.w), sT = aAnim.w - 100. * hT; float bPar = parentOf(aBone); vec3 bA = boneA(aBone, aAnim.x, aAnim.y, aAnim.z, sT), bAp = bPar > .5 ? boneA(bPar, aAnim.x, aAnim.y, aAnim.z, sT) : vec3(0.); float bTw = (hT > .5 && (inTorso(aBone) || bPar > .5 && inTorso(bPar))) ? twist(aAnim.x, aAnim.y, aAnim.z, sT) : 0.; mat3 bR = rotE(bA), bRp = rotE(bAp), bRt = rotE(vec3(0., bTw, 0.)); objectNormal = bRt * (bRp * (bR * objectNormal));' : ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (anim ? 'transformed = bR * (transformed - aPivot) + aPivot; if (bPar > .5) transformed = bRp * (transformed - aPivP) + aPivP; transformed = bRt * transformed;' : '') + (sway ? 'float swH = smoothstep(0.45, 2.0, transformed.y); float swSeed = 0.0;\n#ifdef USE_INSTANCING\nswSeed = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.53;\n#endif\ntransformed.x += sin(uTime * 1.45 + swSeed) * 0.055 * swH;\ntransformed.z += cos(uTime * 1.15 + swSeed * 1.3) * 0.04 * swH;' : '') + '\nvPat = aPat; vOP = transformed; vON = objectNormal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vPat; varying vec3 vOP; varying vec3 vON;\n' + GL_PAT)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= patMul(vPat, vOP, normalize(vON));\nvec3 _vn = normalize(vON);\nfloat _rim = pow(clamp(1.0 - abs(dot(_vn, normalize(vec3(0.25, 0.72, 0.65)))), 0.0, 1.0), 2.4);\nfloat _isMet = step(5.5, vPat) * step(vPat, 6.5);\ndiffuseColor.rgb += mix(vec3(0.06, 0.07, 0.09), vec3(0.28, 0.24, 0.16), _isMet) * _rim * 0.55;');
  };
  mat.customProgramCacheKey = function () { return 'gdr-' + (anim ? 'a' : 's') + (sway ? '-w' : ''); };
}

/* ---------------- inicio ---------------- */
var gpuName = '';
var isSoftwareGl = (function () {
  try {
    var c = document.createElement('canvas');
    var gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    var ext = gl.getExtension('WEBGL_debug_renderer_info');
    var param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    gpuName = String(gl.getParameter(param) || '');
    var lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpuName);
  } catch (e) { return false; }
})();

var THEMES = {
  forest: {
    skyTop: 0x3b78b8, skyHor: 0xb7d9ec, sunCol: 0xfff3d4, sunGlow: 0xffe4a8, hemiSky: 0xdff2ff, hemiGnd: 0x3d4d2c,
    sky: 0xa6cee8, fog: 0xb4d6e8, fogNear: 68, fogFar: 165,
    g1: 0x4c7c30, g2: 0x62923c, gPatch: 0x3d6628, dirt: 0x937652, road: 0xa98d64,
    water: 0x22688e, waterShallow: 0x3ea4b8, foam: 0xeaf6fb, rock: 0x767a78, rockDark: 0x4e5456,
    bridgeWood: 0x7b5636, bridgeStone: 0x82847e, lantern: 0xffd066, amb: 0xfff0a8, ambMode: 'float', isIce: 0, isLava: 0
  },
  snow: {
    skyTop: 0x567ba6, skyHor: 0xdbe8f2, sunCol: 0xf4f8ff, sunGlow: 0xdceeff, hemiSky: 0xeaf4ff, hemiGnd: 0x728499,
    sky: 0xd2e2ee, fog: 0xd5e3ee, fogNear: 68, fogFar: 168,
    g1: 0xdce6ee, g2: 0xf0f5f9, gPatch: 0xc2d2e0, dirt: 0xa29c98, road: 0x8f9299,
    water: 0x4f8cb4, waterShallow: 0x92cde6, foam: 0xf7fbff, rock: 0x728394, rockDark: 0x4c5c6c,
    bridgeWood: 0x63554b, bridgeStone: 0x8a95a0, lantern: 0xffe08a, amb: 0xffffff, ambMode: 'snow', isIce: 1, isLava: 0
  },
  desert: {
    skyTop: 0x4f89b8, skyHor: 0xf0d2a0, sunCol: 0xffe8b8, sunGlow: 0xffd088, hemiSky: 0xffefd0, hemiGnd: 0x8f5b34,
    sky: 0xeccca0, fog: 0xe8c99e, fogNear: 68, fogFar: 165,
    g1: 0xd49c5a, g2: 0xe5bc7c, gPatch: 0xbe7e44, dirt: 0xb27646, road: 0xc2935e,
    water: 0x1d7b96, waterShallow: 0x49b7b8, foam: 0xedf6f0, rock: 0xa65e38, rockDark: 0x6e3a24,
    bridgeWood: 0x8a643c, bridgeStone: 0xb2875a, lantern: 0xffc85a, amb: 0xffe0a8, ambMode: 'dust', isIce: 0, isLava: 0
  },
  highland: {
    skyTop: 0x485888, skyHor: 0xe8b07e, sunCol: 0xffcf94, sunGlow: 0xffb26b, hemiSky: 0xffdfc0, hemiGnd: 0x4c3a24,
    sky: 0xddb28a, fog: 0xd8b08e, fogNear: 64, fogFar: 162,
    g1: 0x728238, g2: 0x8e8f3e, gPatch: 0x9c6e2c, dirt: 0x8a6842, road: 0xa88b68,
    water: 0x265e72, waterShallow: 0x529b9c, foam: 0xf4ead8, rock: 0x6d6a64, rockDark: 0x444240,
    bridgeWood: 0x6b472d, bridgeStone: 0x7e786e, lantern: 0xffb84d, amb: 0xf2a840, ambMode: 'leaf', isIce: 0, isLava: 0
  },
  volcanic: {
    skyTop: 0x28202c, skyHor: 0x8e4a38, sunCol: 0xffb078, sunGlow: 0xff7038, hemiSky: 0x9c6c60, hemiGnd: 0x281e1c,
    sky: 0x54322e, fog: 0x5e3832, fogNear: 58, fogFar: 152,
    g1: 0x433c3c, g2: 0x554a46, gPatch: 0x312a2b, dirt: 0x5e4a40, road: 0x6e5e54,
    water: 0x5a2414, waterShallow: 0xdc5e18, foam: 0xffbe50, rock: 0x403b3e, rockDark: 0x232024,
    bridgeWood: 0x4d3a34, bridgeStone: 0x544e52, lantern: 0xff8030, amb: 0xff8c30, ambMode: 'ember', isIce: 0, isLava: 1
  }
};

function makeTexHash(x, y, s) {
  var n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return n - Math.floor(n);
}
function smoothNoise(x, y, s) {
  var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  var ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  var a = makeTexHash(ix, iy, s), b = makeTexHash(ix + 1, iy, s);
  var c = makeTexHash(ix, iy + 1, s), d = makeTexHash(ix + 1, iy + 1, s);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
function fbm2(x, y, s) {
  return smoothNoise(x, y, s) * 0.55 + smoothNoise(x * 2.13, y * 2.13, s + 11) * 0.3 + smoothNoise(x * 4.3, y * 4.3, s + 29) * 0.15;
}

var TERRAIN_TEX = {};
function getTerrainTex(theme) {
  if (TERRAIN_TEX[theme]) return TERRAIN_TEX[theme];
  var sz = 256, cv = document.createElement('canvas'); cv.width = sz; cv.height = sz;
  var ctx = cv.getContext('2d');
  ctx.fillStyle = '#e8e8e8'; ctx.fillRect(0, 0, sz, sz);
  var rng = SIM.RNG(theme.charCodeAt(0) * 997 + theme.charCodeAt(2) * 31);
  // Subtle seamless painterly blotches
  for (var i = 0; i < 180; i++) {
    var x = rng() * sz, y = rng() * sz, r = 8 + rng() * 24;
    var bright = rng() > 0.5 ? 255 : 196;
    ctx.fillStyle = 'rgba(' + bright + ',' + bright + ',' + bright + ',0.09)';
    for (var ox = -sz; ox <= sz; ox += sz) for (var oy = -sz; oy <= sz; oy += sz) {
      if (x + ox + r < 0 || x + ox - r > sz || y + oy + r < 0 || y + oy - r > sz) continue;
      ctx.beginPath(); ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Biome-specific brushstroke texture
  if (theme === 'forest' || theme === 'highland') {
    for (i = 0; i < 520; i++) {
      x = rng() * sz; y = rng() * sz; var l = 4 + rng() * 8;
      ctx.strokeStyle = rng() > 0.45 ? 'rgba(255,255,240,0.16)' : 'rgba(60,65,50,0.14)';
      ctx.lineWidth = 1 + rng() * 1.4;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rng() - 0.5) * 4, y - l); ctx.stroke();
    }
  } else if (theme === 'desert') {
    for (var row = 0; row < 28; row++) {
      ctx.strokeStyle = row % 2 ? 'rgba(255,248,225,0.18)' : 'rgba(120,85,55,0.12)';
      ctx.lineWidth = 2 + rng() * 2.5;
      ctx.beginPath();
      var by = (row / 28) * sz;
      for (var px = 0; px <= sz; px += 8) {
        var py = by + Math.sin(px / sz * Math.PI * 2 + row * 0.6) * 4;
        if (px === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  } else if (theme === 'snow') {
    for (i = 0; i < 240; i++) {
      x = rng() * sz; y = rng() * sz;
      ctx.fillStyle = rng() > 0.35 ? 'rgba(255,255,255,0.38)' : 'rgba(170,195,220,0.22)';
      ctx.fillRect(x, y, 2 + rng() * 3, 1.5 + rng() * 2);
    }
  } else {
    for (i = 0; i < 220; i++) {
      x = rng() * sz; y = rng() * sz; r = 3 + rng() * 10;
      ctx.strokeStyle = rng() > 0.25 ? 'rgba(20,18,22,0.22)' : 'rgba(255,150,70,0.12)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rng() - 0.5) * r * 2, y + (rng() - 0.5) * r * 2); ctx.stroke();
    }
  }
  var tex = new T.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.minFilter = T.LinearMipmapLinearFilter;
  if (renderer && renderer.capabilities) tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return (TERRAIN_TEX[theme] = tex);
}

var SOFT_SHADOW_TEX = null, SEL_RING_TEX = null;
function getSoftShadowTex() {
  if (SOFT_SHADOW_TEX) return SOFT_SHADOW_TEX;
  var c = document.createElement('canvas'); c.width = c.height = 64;
  var ctx = c.getContext('2d'), g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  g.addColorStop(0, 'rgba(0,0,0,0.58)'); g.addColorStop(0.55, 'rgba(0,0,0,0.26)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  return (SOFT_SHADOW_TEX = new T.CanvasTexture(c));
}
function getSelRingTex() {
  if (SEL_RING_TEX) return SEL_RING_TEX;
  var c = document.createElement('canvas'); c.width = c.height = 128;
  var ctx = c.getContext('2d'), g = ctx.createRadialGradient(64, 64, 42, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.25)');
  g.addColorStop(0.62, 'rgba(255,255,255,1)');
  g.addColorStop(0.76, 'rgba(255,255,255,0.6)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  return (SEL_RING_TEX = new T.CanvasTexture(c));
}
var GLOW_TEX = null;
function getGlowTex() {
  if (GLOW_TEX) return GLOW_TEX;
  var c = document.createElement('canvas'); c.width = c.height = 64;
  var ctx = c.getContext('2d'), g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.32, 'rgba(255,255,255,0.68)');
  g.addColorStop(0.7, 'rgba(255,255,255,0.16)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  return (GLOW_TEX = new T.CanvasTexture(c));
}

function makeSkyDome(th) {
  var g = new T.SphereGeometry(210, 24, 16);
  var mat = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: {
      uTop: { value: new T.Color(th.skyTop) },
      uHor: { value: new T.Color(th.skyHor) },
      uSunCol: { value: new T.Color(th.sunGlow) },
      uSunDir: { value: new T.Vector3(-0.42, 0.52, -0.58).normalize() }
    },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: [
      'uniform vec3 uTop, uHor, uSunCol, uSunDir;',
      'varying vec3 vDir;',
      'void main(){',
      '  float h = clamp(vDir.y * 1.35 + 0.08, 0.0, 1.0);',
      '  vec3 col = mix(uHor, uTop, pow(h, 0.62));',
      '  float sd = max(0.0, dot(normalize(vDir), uSunDir));',
      '  col += uSunCol * (pow(sd, 10.0) * 0.25 + pow(sd, 120.0) * 0.7);',
      '  gl_FragColor = vec4(col, 1.0);',
      '}'
    ].join('\n')
  });
  var mesh = new T.Mesh(g, mat);
  mesh.position.set(N / 2, -6, N / 2);
  return mesh;
}

function makeWaterMat(th) {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {
      uTime: R3.uTime,
      uDeep: { value: new T.Color(th.water) },
      uShal: { value: new T.Color(th.waterShallow) },
      uFoam: { value: new T.Color(th.foam) },
      uFogCol: { value: new T.Color(th.fog) },
      uFogNear: { value: th.fogNear },
      uFogFar: { value: th.fogFar },
      uIsIce: { value: th.isIce || 0 },
      uIsLava: { value: th.isLava || 0 }
    },
    vertexShader: [
      'uniform float uTime, uIsIce, uIsLava;',
      'attribute float aShore;',
      'varying vec2 vWpos; varying float vShore; varying vec3 vFog; varying float vDepth;',
      'void main(){',
      '  vec3 p = position;',
      '  float wave = (1.0 - uIsIce * 0.92) * (sin(p.x * 0.55 + uTime * 1.8) * 0.035 + cos(p.z * 0.65 - uTime * 1.4) * 0.03);',
      '  p.y += wave;',
      '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
      '  vWpos = p.xz; vShore = aShore; vFog = color; vDepth = -mv.z;',
      '  gl_Position = projectionMatrix * mv;',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform float uTime, uFogNear, uFogFar, uIsIce, uIsLava;',
      'uniform vec3 uDeep, uShal, uFoam, uFogCol;',
      'varying vec2 vWpos; varying float vShore; varying vec3 vFog; varying float vDepth;',
      'float wh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
      'float wn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(wh(i), wh(i+vec2(1,0)), f.x), mix(wh(i+vec2(0,1)), wh(i+vec2(1,1)), f.x), f.y); }',
      'void main(){',
      '  float t = uTime * (uIsLava > 0.5 ? 0.25 : 0.65);',
      '  float r1 = wn(vWpos * 0.85 + vec2(t * 0.7, t * 0.4));',
      '  float r2 = wn(vWpos * 1.55 - vec2(t * 0.5, -t * 0.6));',
      '  float rip = (r1 + r2) * 0.5;',
      '  float shore = clamp(vShore, 0.0, 1.0);',
      '  vec3 col = mix(uDeep, uShal, smoothstep(0.15, 0.92, shore) * 0.85 + rip * 0.14);',
      '  if (uIsIce > 0.5) {',
      '    float crack = smoothstep(0.46, 0.5, abs(r1 - 0.5)) * 0.3;',
      '    col = mix(col, uFoam, crack + smoothstep(0.75, 1.0, rip) * 0.22);',
      '  } else if (uIsLava > 0.5) {',
      '    float vein = smoothstep(0.46, 0.62, rip + 0.18 * sin(uTime * 1.5 + vWpos.x * 0.5));',
      '    col = mix(uDeep, vec3(1.0, 0.42, 0.08), vein);',
      '    col = mix(col, uFoam, smoothstep(0.74, 0.96, vein) * 0.9);',
      '  } else {',
      '    float glint = smoothstep(0.72, 0.93, rip) * 0.28;',
      '    col += vec3(0.75, 0.9, 1.0) * glint;',
      '  }',
      '  float fmWave = 0.5 + 0.5 * sin(shore * 20.0 - uTime * 2.6 + r1 * 3.0);',
      '  float foam = smoothstep(0.55, 0.96, shore) * (0.45 + 0.55 * fmWave);',
      '  col = mix(col, uFoam, foam * (uIsLava > 0.5 ? 0.55 : 0.72));',
      '  col *= vFog;',
      '  float fogF = smoothstep(uFogNear, uFogFar, vDepth);',
      '  col = mix(col, uFogCol * (0.2 + 0.8 * vFog.r), fogF);',
      '  float alpha = uIsIce > 0.5 ? 0.94 : uIsLava > 0.5 ? 0.96 : mix(0.88, 0.76, shore);',
      '  gl_FragColor = vec4(col, alpha);',
      '}'
    ].join('\n'),
    vertexColors: true
  });
}

function buildTreeVariants(theme) {
  var vs = [];
  if (theme === 'desert') {
    // 3 oasis palm / desert acacia variants
    var p1 = [cyl(0x8e6b43, 0.1, 1.75, 0, 0.85, 0, 0.08, 0.06)];
    for (var l = 0; l < 7; l++) { var a = l / 7 * Math.PI * 2; p1.push(box(l % 2 ? 0x568832 : 0x6b9e38, 0.95, 0.06, 0.24, Math.sin(a) * 0.44, 1.7, Math.cos(a) * 0.44, 0, a + Math.PI / 2, 0.36)); }
    p1.push(sph(0x6c4820, 0.1, 0.12, 1.56, 0.06), sph(0x6c4820, 0.09, -0.08, 1.54, 0.1));
    vs.push(p1);
    var p2 = [cyl(0x9a784a, 0.09, 1.45, -0.1, 0.7, 0, -0.14, 0.05), cyl(0x84643c, 0.08, 1.25, 0.12, 0.6, 0.04, 0.16, -0.06)];
    for (l = 0; l < 5; l++) { a = l / 5 * Math.PI * 2; p2.push(box(0x52822c, 0.8, 0.05, 0.22, -0.22 + Math.sin(a) * 0.36, 1.4, Math.cos(a) * 0.36, 0, a + Math.PI / 2, 0.32)); }
    for (l = 0; l < 5; l++) { a = l / 5 * Math.PI * 2 + 0.4; p2.push(box(0x6e9c3a, 0.7, 0.05, 0.2, 0.22 + Math.sin(a) * 0.32, 1.2, Math.cos(a) * 0.32, 0, a + Math.PI / 2, 0.3)); }
    vs.push(p2);
    vs.push([cyl(0x7c5a36, 0.12, 0.95, 0, 0.46, 0), cyl(0x7c5a36, 0.07, 0.55, 0.22, 0.88, 0, 0, -0.6), cyl(0x7c5a36, 0.07, 0.5, -0.2, 0.84, 0.06, 0.2, 0.55), sph(0x6a8e36, 0.56, 0, 1.15, 0, 1.35, 0.38, 1.25), sph(0x7ca23f, 0.4, 0.28, 1.1, 0.1, 1.1, 0.35, 1.1)]);
  } else if (theme === 'snow') {
    vs.push([cyl(0x543c2c, 0.13, 0.7, 0, 0.34, 0), cone(0x224f3c, 0.66, 1.2, 0, 0.95, 0), cone(0x2b5f46, 0.5, 1.0, 0, 1.5, 0), cone(0x366f52, 0.35, 0.75, 0, 1.98, 0), cone(0xf2f7fb, 0.33, 0.42, 0, 2.12, 0), cone(0xeaf2f8, 0.48, 0.24, 0, 1.48, 0), cone(0xe8f0f6, 0.62, 0.22, 0, 0.92, 0)]);
    vs.push([cyl(0x4c3628, 0.11, 0.9, 0, 0.42, 0), cone(0x1f473a, 0.52, 1.4, 0, 1.18, 0), cone(0x295948, 0.4, 1.05, 0, 1.82, 0), cone(0xf4f8fc, 0.28, 0.48, 0, 2.34, 0), cone(0xeaf2f8, 0.4, 0.2, 0, 1.72, 0)]);
    vs.push([cyl(0x5e4838, 0.1, 0.65, 0, 0.32, 0), sph(0x3b6856, 0.48, 0, 1.0, 0, 1.1, 1.05, 1.1), sph(0xeef5fa, 0.42, 0.05, 1.24, 0.04, 1.0, 0.65, 1.0), sph(0x2c5646, 0.34, -0.24, 0.85, 0.16, 0.9, 0.85, 0.9)]);
  } else if (theme === 'highland') {
    // Golden autumn oaks, crimson maples & highland pines
    vs.push([cyl(0x5e3e28, 0.15, 0.85, 0, 0.4, 0), sph(0xd98a26, 0.56, 0, 1.2, 0, 1.2, 0.95, 1.15), sph(0xf0ad38, 0.42, 0.28, 1.42, 0.12, 1.0, 0.9, 1.0), sph(0xb86622, 0.38, -0.26, 1.1, -0.15, 0.95, 0.8, 0.95)]);
    vs.push([cyl(0x543826, 0.13, 0.9, 0, 0.44, 0), sph(0xb53c28, 0.52, 0, 1.25, 0, 1.15, 1.0, 1.15), sph(0xd85830, 0.38, -0.22, 1.48, 0.16, 0.95, 0.9, 0.95), sph(0x8e2c22, 0.35, 0.24, 1.05, -0.12, 0.9, 0.85, 0.9)]);
    vs.push([cyl(0x4c3424, 0.12, 0.65, 0, 0.32, 0), cone(0x3a5b32, 0.62, 1.15, 0, 0.98, 0), cone(0x4c7036, 0.46, 0.95, 0, 1.54, 0), cone(0x7c8a38, 0.32, 0.7, 0, 2.0, 0)]);
  } else if (theme === 'volcanic') {
    vs.push([cyl(0x2a2426, 0.12, 0.7, 0, 0.35, 0), cone(0x3a3234, 0.56, 1.2, 0, 1.0, 0), cone(0x483b36, 0.42, 0.95, 0, 1.56, 0), cone(0x5c4234, 0.26, 0.6, 0, 2.0, 0)]);
    vs.push([cyl(0x282124, 0.13, 1.35, 0, 0.68, 0, 0.08, 0.08), cyl(0x342a2c, 0.07, 0.7, 0.26, 1.12, 0.04, 0.2, -0.68), cyl(0x342a2c, 0.06, 0.62, -0.22, 1.0, -0.06, -0.18, 0.62), sph(0xc44c18, 0.09, 0.08, 1.32, 0.05)]);
    vs.push([cyl(0x2c2426, 0.14, 0.65, 0, 0.32, 0), sph(0x3d3836, 0.48, 0, 1.08, 0, 1.1, 0.92, 1.05), sph(0x52443a, 0.34, 0.24, 1.26, 0.1, 0.9, 0.8, 0.9)]);
  } else {
    // Lush painted forest: pine, rounded oak, slender cypress
    vs.push([cyl(0x624228, 0.13, 0.7, 0, 0.34, 0), cone(0x275d2c, 0.66, 1.2, 0, 0.96, 0), cone(0x327234, 0.5, 1.0, 0, 1.52, 0), cone(0x41883c, 0.34, 0.72, 0, 2.0, 0)]);
    vs.push([cyl(0x68462a, 0.16, 0.82, 0, 0.4, 0), sph(0x2d6a2e, 0.58, 0, 1.2, 0, 1.18, 0.95, 1.15), sph(0x468d3a, 0.42, 0.26, 1.44, 0.14, 1.0, 0.92, 1.0), sph(0x245626, 0.38, -0.26, 1.08, -0.15, 0.92, 0.84, 0.95)]);
    vs.push([cyl(0x5a3e28, 0.11, 0.55, 0, 0.26, 0), sph(0x295e34, 0.38, 0, 1.18, 0, 0.9, 1.9, 0.9), cone(0x3c7d42, 0.3, 0.85, 0, 2.02, 0)]);
  }
  return vs.map(function (p) { return merge(p, 0); });
}

function buildRockVariants(th) {
  var c1 = th.rock, c2 = th.rockDark;
  var r0 = merge([
    pt('oct', c1, 0, 0.36, 0, 1.08, 0.88, 1.0, 0.12, 0.3, 0.08),
    pt('oct', c2, 0.26, 0.22, 0.22, 0.62, 0.55, 0.6, -0.2, 0.7, 0.15),
    pt('oct', c1, -0.28, 0.2, -0.18, 0.52, 0.48, 0.52, 0.2, -0.5, 0.1)
  ], 0);
  var r1 = merge([
    pt('cyl', c2, 0, 0.52, 0, 0.82, 1.12, 0.78, 0.08, 0.2, 0.06),
    cone(c1, 0.38, 0.55, 0, 1.24, 0, 'cone', 0.08, 0.2),
    pt('oct', c1, -0.28, 0.24, 0.18, 0.55, 0.55, 0.52, 0.1, 0.5, -0.15)
  ], 0);
  var r2 = merge([
    box(c1, 0.95, 0.65, 0.85, 0, 0.3, 0, 0.08, 0.35, -0.06),
    box(c2, 0.7, 0.42, 0.62, 0.08, 0.72, -0.04, -0.05, 0.8, 0.08),
    pt('oct', c1, -0.32, 0.18, 0.24, 0.48, 0.42, 0.46, 0, 0.2, 0.2)
  ], 0);
  return [r0, r1, r2];
}

function buildBridgeGroup(b, th) {
  var grp = new T.Group();
  var wMat = new T.MeshLambertMaterial({ color: th.bridgeWood });
  var sMat = new T.MeshLambertMaterial({ color: th.bridgeStone });
  var lMat = new T.MeshBasicMaterial({ color: th.lantern });
  var deck = new T.Mesh(new T.BoxGeometry(b.w, 0.26, b.len), wMat);
  deck.position.set(0, 0.02, 0); deck.receiveShadow = true; deck.castShadow = !isSoftwareGl;
  grp.add(deck);
  // Plank grooves / cross beams
  var nPlank = Math.max(4, Math.floor(b.len / 0.85));
  for (var p = 0; p < nPlank; p++) {
    var pz = -b.len / 2 + (p + 0.5) * (b.len / nPlank);
    var beam = new T.Mesh(new T.BoxGeometry(b.w + 0.18, 0.08, 0.22), sMat);
    beam.position.set(0, 0.14, pz); beam.receiveShadow = true;
    grp.add(beam);
  }
  // Stone piers resting on riverbed
  [-1, 1].forEach(function (sx) {
    [-0.36, 0.36].forEach(function (sz) {
      var pier = new T.Mesh(new T.BoxGeometry(0.65, 1.35, 0.72), sMat);
      pier.position.set(sx * (b.w / 2 - 0.18), -0.58, sz * b.len);
      pier.castShadow = !isSoftwareGl; pier.receiveShadow = true;
      grp.add(pier);
    });
    // Side parapet rail
    var rail = new T.Mesh(new T.BoxGeometry(0.24, 0.58, b.len), wMat);
    rail.position.set(sx * (b.w / 2 - 0.12), 0.42, 0);
    rail.castShadow = !isSoftwareGl; rail.receiveShadow = true;
    grp.add(rail);
    // Corner posts + glowing lanterns
    [-1, 1].forEach(function (ez) {
      var post = new T.Mesh(new T.BoxGeometry(0.46, 1.08, 0.46), sMat);
      post.position.set(sx * (b.w / 2 - 0.12), 0.52, ez * (b.len / 2 - 0.28));
      post.castShadow = !isSoftwareGl; post.receiveShadow = true;
      grp.add(post);
      var cap = new T.Mesh(new T.BoxGeometry(0.56, 0.16, 0.56), sMat);
      cap.position.set(post.position.x, 1.08, post.position.z);
      grp.add(cap);
      var lant = new T.Mesh(new T.SphereGeometry(0.16, 8, 6), lMat);
      lant.position.set(post.position.x, 1.28, post.position.z);
      grp.add(lant);
    });
  });
  grp.position.set(b.x, 0, b.z);
  return grp;
}

function buildLandmarkGroup(lm, th) {
  var grp = new T.Group();
  var sh = !isSoftwareGl;
  var stoneCol = lm.dark ? 0x3b3538 : (th.bridgeStone || 0x8f8a80);
  var stoneDarkCol = lm.dark ? 0x262024 : (th.rockDark || 0x5c5750);
  var woodCol = th.bridgeWood || 0x6f4f32;
  var waterCol = lm.dark ? 0xe05820 : (lm.kind === 'ruinKeep' ? 0x4ca8d8 : 0x39a8c8);
  var sMat = new T.MeshLambertMaterial({ color: stoneCol });
  var sdMat = new T.MeshLambertMaterial({ color: stoneDarkCol });
  var wMat = new T.MeshLambertMaterial({ color: woodCol });
  var plazaMat = new T.MeshLambertMaterial({ color: lm.dark ? 0x362f30 : (lm.kind === 'desertTown' ? 0xc2a274 : 0x9b9484) });
  var waterMat = new T.MeshBasicMaterial({ color: waterCol, transparent: true, opacity: 0.85 });
  var lantMat = new T.MeshBasicMaterial({ color: lm.dark ? 0xff7a2a : (lm.kind === 'ruinKeep' ? 0x88d4ff : (th.lantern || 0xffcc66)) });

  function addBox(w, h, d, mat, x, y, z, ry) {
    var m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    if (ry) m.rotation.y = ry;
    m.castShadow = sh && h > 0.35;
    m.receiveShadow = true;
    grp.add(m);
    return m;
  }
  function addCyl(rt, rb, h, seg, mat, x, y, z) {
    var m = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    m.castShadow = sh && h > 0.35;
    m.receiveShadow = true;
    grp.add(m);
    return m;
  }
  function addCottage(cx, cz, ry, roofCol, wallCol) {
    var cg = new T.Group();
    var bodyMat = new T.MeshLambertMaterial({ color: wallCol });
    var roofMat = new T.MeshLambertMaterial({ color: roofCol });
    var body = new T.Mesh(new T.BoxGeometry(2.2, 1.35, 1.75), bodyMat);
    body.position.y = 0.68; body.castShadow = sh; body.receiveShadow = true; cg.add(body);
    var roof = new T.Mesh(new T.ConeGeometry(1.75, 1.15, 4), roofMat);
    roof.position.y = 1.92; roof.rotation.y = Math.PI / 4; roof.scale.set(1.08, 1, 0.86);
    roof.castShadow = sh; roof.receiveShadow = true; cg.add(roof);
    var door = new T.Mesh(new T.BoxGeometry(0.46, 0.78, 0.08), wMat);
    door.position.set(0, 0.39, 0.88); cg.add(door);
    var win = new T.Mesh(new T.BoxGeometry(0.32, 0.32, 0.08), lantMat);
    win.position.set(0.62, 0.78, 0.88); cg.add(win);
    var chim = new T.Mesh(new T.BoxGeometry(0.34, 0.9, 0.34), sdMat);
    chim.position.set(-0.62, 2.05, -0.32); chim.castShadow = sh; cg.add(chim);
    cg.position.set(cx, 0, cz); cg.rotation.y = ry;
    grp.add(cg);
  }
  function addLanternPost(lx, lz) {
    addCyl(0.08, 0.11, 1.45, 6, wMat, lx, 0.72, lz);
    var cap = new T.Mesh(new T.BoxGeometry(0.28, 0.12, 0.28), sdMat);
    cap.position.set(lx, 1.48, lz); grp.add(cap);
    var bulb = new T.Mesh(new T.SphereGeometry(0.14, 8, 6), lantMat);
    bulb.position.set(lx, 1.64, lz); grp.add(bulb);
  }

  if (lm.kind === 'village') {
    // Plaza empedrada central + fuente de piedra de dos niveles + casas y linternas
    addCyl(5.6, 5.9, 0.12, 16, plazaMat, 0, 0.02, 0);
    addCyl(6.1, 6.25, 0.08, 16, sdMat, 0, 0.0, 0);
    // Fuente ornamental
    addCyl(1.75, 1.9, 0.48, 8, sMat, 0, 0.24, 0);
    addCyl(1.42, 1.42, 0.12, 8, waterMat, 0, 0.44, 0);
    addCyl(0.32, 0.42, 1.15, 8, sMat, 0, 0.95, 0);
    addCyl(0.85, 0.42, 0.28, 8, sMat, 0, 1.52, 0);
    addCyl(0.68, 0.68, 0.08, 8, waterMat, 0, 1.64, 0);
    addCyl(0.12, 0.2, 0.62, 6, waterMat, 0, 1.92, 0);
    // Casas alrededor dejando caminos amplios en cruz
    var vSpots = [
      { x: -5.4, z: -5.2, r: 0.78 },
      { x: 5.4, z: -5.2, r: -0.78 },
      { x: -5.4, z: 5.2, r: 2.36 },
      { x: 5.4, z: 5.2, r: -2.36 }
    ];
    vSpots.forEach(function (sp, idx) {
      addCottage(sp.x, sp.z, sp.r, idx % 2 ? 0x8d5732 : 0x7a4232, idx % 2 ? 0xcab898 : 0xbcae94);
    });
    // Postes de luz en las esquinas de la plaza
    [[-3.6, -3.6], [3.6, -3.6], [-3.6, 3.6], [3.6, 3.6]].forEach(function (p) { addLanternPost(p[0], p[1]); });
  } else if (lm.kind === 'castle') {
    // Fortaleza vacía con patio amplio, 4 torreones en esquina y murallas parciales con puertas anchas
    var R = 8.4;
    addCyl(7.2, 7.6, 0.1, 8, plazaMat, 0, 0.02, 0);
    addBox(3.8, 0.12, 16.4, sdMat, 0, 0.01, 0);
    addBox(16.4, 0.12, 3.8, sdMat, 0, 0.01, 0);
    // Altar o brasero central
    addCyl(1.45, 1.65, 0.38, 8, sdMat, 0, 0.19, 0);
    addCyl(0.95, 1.1, 0.52, 8, sMat, 0, 0.58, 0);
    if (lm.dark) {
      var core = new T.Mesh(new T.OctahedronGeometry(0.56, 0), lantMat);
      core.position.set(0, 1.48, 0); grp.add(core);
    } else {
      addCyl(0.76, 0.76, 0.1, 8, waterMat, 0, 0.85, 0);
    }
    // 4 torreones de esquina con almenas
    [[-R, -R], [R, -R], [-R, R], [R, R]].forEach(function (c) {
      addCyl(1.45, 1.62, 4.4, 8, sMat, c[0], 2.2, c[1]);
      addCyl(1.62, 1.56, 0.5, 8, sdMat, c[0], 4.5, c[1]);
      for (var k = 0; k < 6; k++) {
        var ang = (k / 6) * Math.PI * 2;
        addBox(0.52, 0.65, 0.52, sMat, c[0] + Math.cos(ang) * 1.25, 4.95, c[1] + Math.sin(ang) * 1.25, ang);
      }
      var flame = new T.Mesh(new T.SphereGeometry(0.28, 8, 6), lantMat);
      flame.position.set(c[0], 5.15, c[1]); grp.add(flame);
    });
    // Segmentos de muralla dejando puertas muy anchas (6+ tiles) al N/S/E/W
    var seg = 4.1, wh = 2.55, off = 5.45;
    addBox(seg, wh, 1.15, sMat, -off, wh / 2, -R);
    addBox(seg, wh, 1.15, sMat, off, wh / 2, -R);
    addBox(seg, wh, 1.15, sMat, -off, wh / 2, R);
    addBox(seg, wh, 1.15, sMat, off, wh / 2, R);
    addBox(1.15, wh, seg, sMat, -R, wh / 2, -off);
    addBox(1.15, wh, seg, sMat, -R, wh / 2, off);
    addBox(1.15, wh, seg, sMat, R, wh / 2, -off);
    addBox(1.15, wh, seg, sMat, R, wh / 2, off);
    // Remates superiores oscuros
    [-R, R].forEach(function (zz) {
      addBox(seg + 0.16, 0.24, 1.32, sdMat, -off, wh + 0.12, zz);
      addBox(seg + 0.16, 0.24, 1.32, sdMat, off, wh + 0.12, zz);
    });
    [-R, R].forEach(function (xx) {
      addBox(1.32, 0.24, seg + 0.16, sdMat, xx, wh + 0.12, -off);
      addBox(1.32, 0.24, seg + 0.16, sdMat, xx, wh + 0.12, off);
    });
  } else if (lm.kind === 'desertTown') {
    // Oasis y pueblo de adobe con pozo central y arcadas
    var adobeMat = new T.MeshLambertMaterial({ color: 0xc9a574 });
    var roofMat = new T.MeshLambertMaterial({ color: 0xa88250 });
    var clothMat = new T.MeshLambertMaterial({ color: 0xb84c2e });
    addCyl(5.8, 6.1, 0.1, 14, plazaMat, 0, 0.02, 0);
    // Pozo/fuente del oasis
    addCyl(1.7, 1.85, 0.56, 8, adobeMat, 0, 0.28, 0);
    addCyl(1.35, 1.35, 0.14, 8, waterMat, 0, 0.52, 0);
    addBox(0.28, 1.85, 0.28, wMat, -1.25, 1.2, 0);
    addBox(0.28, 1.85, 0.28, wMat, 1.25, 1.2, 0);
    addBox(2.9, 0.22, 0.9, clothMat, 0, 2.2, 0);
    // Casas de adobe planas con toldos en las diagonales
    [[-5.2, -5.0, 0.6], [5.2, -5.0, -0.6], [-5.2, 5.0, 2.5], [5.2, 5.0, -2.5]].forEach(function (p) {
      var hg = new T.Group();
      var b1 = new T.Mesh(new T.BoxGeometry(2.3, 1.65, 2.0), adobeMat);
      b1.position.y = 0.82; b1.castShadow = sh; b1.receiveShadow = true; hg.add(b1);
      var b2 = new T.Mesh(new T.BoxGeometry(2.5, 0.16, 2.2), roofMat);
      b2.position.y = 1.68; hg.add(b2);
      var dr = new T.Mesh(new T.BoxGeometry(0.55, 0.95, 0.08), wMat);
      dr.position.set(0, 0.48, 1.01); hg.add(dr);
      var aw = new T.Mesh(new T.BoxGeometry(1.4, 0.08, 0.8), clothMat);
      aw.position.set(0, 1.18, 1.35); aw.rotation.x = 0.24; hg.add(aw);
      hg.position.set(p[0], 0, p[1]); hg.rotation.y = p[2];
      grp.add(hg);
    });
    [[-3.4, -3.4], [3.4, -3.4], [-3.4, 3.4], [3.4, 3.4]].forEach(function (p) { addLanternPost(p[0], p[1]); });
  } else if (lm.kind === 'ruinKeep') {
    // Ruinas antiguas con obeliscos, arcadas partidas y estanque rúnico brillante
    addCyl(6.2, 6.6, 0.12, 10, plazaMat, 0, 0.02, 0);
    addCyl(1.85, 2.05, 0.45, 8, sdMat, 0, 0.22, 0);
    addCyl(1.45, 1.45, 0.12, 8, waterMat, 0, 0.42, 0);
    var runeGem = new T.Mesh(new T.OctahedronGeometry(0.45, 0), lantMat);
    runeGem.position.set(0, 1.25, 0); grp.add(runeGem);
    for (var i = 0; i < 6; i++) {
      var a = (i / 6) * Math.PI * 2 + 0.26;
      var rad = 6.1;
      var ph = i % 2 === 0 ? 3.9 : 2.6;
      var px = Math.cos(a) * rad, pz = Math.sin(a) * rad;
      addBox(0.85, ph, 0.85, sMat, px, ph / 2, pz, -a);
      var cap = new T.Mesh(new T.BoxGeometry(1.05, 0.25, 1.05), sdMat);
      cap.position.set(px, ph + 0.12, pz); cap.rotation.y = -a; grp.add(cap);
      if (i % 2 === 0) {
        var strip = new T.Mesh(new T.BoxGeometry(0.18, 1.4, 0.92), lantMat);
        strip.position.set(px, ph * 0.56, pz); strip.rotation.y = -a; grp.add(strip);
      }
    }
  } else if (lm.kind === 'citadelCity') {
    // Gran ciudad amurallada de 48x48 casillas: murallas altas, 4 puertas monumentales,
    // torreones, 4 edificios gigantes emblemáticos, 16 casas urbanas, puestos y fuente real
    var cWallMat = new T.MeshLambertMaterial({ color: 0x9b9589 });
    var cTrimMat = new T.MeshLambertMaterial({ color: 0x6f695f });
    var cFloorMat = new T.MeshLambertMaterial({ color: 0xa69f8f });
    var cPlazaMat = new T.MeshLambertMaterial({ color: 0xc2b9a4 });
    var cSlateMat = new T.MeshLambertMaterial({ color: 0x354d66 });
    var cTerraMat = new T.MeshLambertMaterial({ color: 0x8e3f2d });
    var cCopperMat = new T.MeshLambertMaterial({ color: 0x3a6f74 });
    var cGoldMat = new T.MeshLambertMaterial({ color: 0xdca944 });
    var cBanRed = new T.MeshLambertMaterial({ color: 0x9c2c26 });
    var cBanBlue = new T.MeshLambertMaterial({ color: 0x264b84 });
    var cWinMat = new T.MeshBasicMaterial({ color: 0xffd578 });
    var cArcMat = new T.MeshBasicMaterial({ color: 0x6cc8ff });
    var cTimberMat = new T.MeshLambertMaterial({ color: 0x4c3522 });
    var cLeafMat = new T.MeshLambertMaterial({ color: 0x3b7230 });
    function rectLocal(x0, z0, x1, z1) {
      return { cx: (x0 + x1 + 1) / 2 - lm.x, cz: (z0 + z1 + 1) / 2 - lm.z, w: x1 - x0 + 1, d: z1 - z0 + 1 };
    }
    function addBanner(bx, by, bz, mat, ry) {
      addCyl(0.05, 0.06, 2.2, 5, cTimberMat, bx, by + 1.1, bz);
      var fl = new T.Mesh(new T.BoxGeometry(0.08, 1.35, 0.72), mat);
      fl.position.set(bx, by + 1.5, bz + 0.38); if (ry) fl.rotation.y = ry;
      fl.castShadow = sh; grp.add(fl);
      var fin = new T.Mesh(new T.SphereGeometry(0.11, 6, 5), cGoldMat);
      fin.position.set(bx, by + 2.28, bz); grp.add(fin);
    }
    function addStall(sx, sz, ry, clothHex) {
      var sg = new T.Group();
      var cl = new T.MeshLambertMaterial({ color: clothHex });
      var tbl = new T.Mesh(new T.BoxGeometry(2.0, 0.65, 1.05), wMat);
      tbl.position.y = 0.32; tbl.castShadow = sh; tbl.receiveShadow = true; sg.add(tbl);
      [[-0.9, -0.45], [0.9, -0.45], [-0.9, 0.45], [0.9, 0.45]].forEach(function (p) {
        var post = new T.Mesh(new T.BoxGeometry(0.12, 1.65, 0.12), cTimberMat);
        post.position.set(p[0], 0.82, p[1]); sg.add(post);
      });
      var roof = new T.Mesh(new T.BoxGeometry(2.25, 0.12, 1.38), cl);
      roof.position.set(0, 1.68, 0); roof.rotation.x = 0.18; roof.castShadow = sh; sg.add(roof);
      sg.position.set(sx, 0, sz); sg.rotation.y = ry; grp.add(sg);
    }
    function addGableRoof(x, y, z, w, h, d, mat, rotY) {
      var rg = new T.Group();
      var sideLen = Math.hypot(d / 2 + 0.3, h);
      var ang = Math.atan2(h, d / 2 + 0.3);
      var p1 = new T.Mesh(new T.BoxGeometry(w + 0.45, 0.22, sideLen), mat);
      p1.position.set(0, h / 2, (d / 4) + 0.08); p1.rotation.x = ang; p1.castShadow = sh; p1.receiveShadow = true; rg.add(p1);
      var p2 = new T.Mesh(new T.BoxGeometry(w + 0.45, 0.22, sideLen), mat);
      p2.position.set(0, h / 2, -(d / 4) - 0.08); p2.rotation.x = -ang; p2.castShadow = sh; p2.receiveShadow = true; rg.add(p2);
      // Gable triangle walls
      var triShape = new T.Shape();
      triShape.moveTo(-d / 2, 0); triShape.lineTo(d / 2, 0); triShape.lineTo(0, h); triShape.closePath();
      var triGeo = new T.ExtrudeGeometry(triShape, { depth: w, bevelEnabled: false });
      triGeo.translate(0, 0, -w / 2);
      triGeo.rotateY(Math.PI / 2);
      var tri = new T.Mesh(triGeo, cWallMat);
      tri.castShadow = sh; tri.receiveShadow = true; rg.add(tri);
      rg.position.set(x, y, z); if (rotY) rg.rotation.y = rotY; grp.add(rg);
    }

    // 1. Suelo empedrado de toda la ciudad y gran plaza real central
    addBox(46.2, 0.06, 46.2, cFloorMat, 0, 0.01, 0);
    addBox(16.2, 0.09, 16.2, cTrimMat, 0, 0.02, 0);
    addBox(15.2, 0.11, 15.2, cPlazaMat, 0, 0.03, 0);
    // Avenidas monumentales en cruz (coinciden con los accesos libres de 8 casillas)
    addBox(7.2, 0.09, 51.0, cPlazaMat, 0, 0.02, 0);
    addBox(51.0, 0.09, 7.2, cPlazaMat, 0, 0.02, 0);
    // Anillo ornamental en el centro de la plaza
    addCyl(5.6, 5.8, 0.13, 24, cTrimMat, 0, 0.03, 0);
    addCyl(5.1, 5.2, 0.14, 24, cPlazaMat, 0, 0.03, 0);

    // 2. Murallas exteriores macizas (h = 4.2, grosor 2.0) con adarve y almenas
    var wh = 4.2;
    var wallSegs = [
      [40, 40, 59, 41], [68, 40, 87, 41],
      [40, 86, 59, 87], [68, 86, 87, 87],
      [40, 40, 41, 59], [40, 68, 41, 87],
      [86, 40, 87, 59], [86, 68, 87, 87]
    ];
    wallSegs.forEach(function (ws, idx) {
      var r = rectLocal(ws[0], ws[1], ws[2], ws[3]);
      addBox(r.w, wh, r.d, cWallMat, r.cx, wh / 2, r.cz);
      addBox(r.w + 0.18, 0.34, r.d + 0.18, cTrimMat, r.cx, wh + 0.12, r.cz);
      // Base de zócalo ligeramente ensanchada
      addBox(r.w + 0.24, 0.65, r.d + 0.24, cTrimMat, r.cx, 0.32, r.cz);
      // Almenas a lo largo de la cara exterior
      var horiz = idx < 4;
      var len = horiz ? r.w : r.d;
      var nCre = Math.floor(len / 2.2);
      for (var ci = 0; ci < nCre; ci++) {
        var off = -len / 2 + 1.1 + ci * ((len - 2.2) / Math.max(1, nCre - 1));
        if (horiz) {
          addBox(0.85, 0.72, 0.45, cWallMat, r.cx + off, wh + 0.62, r.cz + (r.cz < 0 ? -0.78 : 0.78));
          addBox(0.85, 0.56, 0.38, cTrimMat, r.cx + off, wh + 0.54, r.cz + (r.cz < 0 ? 0.78 : -0.78));
        } else {
          addBox(0.45, 0.72, 0.85, cWallMat, r.cx + (r.cx < 0 ? -0.78 : 0.78), wh + 0.62, r.cz + off);
          addBox(0.38, 0.56, 0.85, cTrimMat, r.cx + (r.cx < 0 ? 0.78 : -0.78), wh + 0.54, r.cz + off);
        }
      }
    });

    // 3. Cuatro grandes torreones de esquina
    [[-23, -23], [23, -23], [-23, 23], [23, 23]].forEach(function (c, i) {
      addCyl(2.55, 2.85, 6.9, 10, cWallMat, c[0], 3.45, c[1]);
      addCyl(2.95, 2.65, 0.55, 10, cTrimMat, c[0], 6.95, c[1]);
      addCyl(2.95, 2.95, 0.45, 10, cWallMat, c[0], 7.35, c[1]);
      var coneRoof = new T.Mesh(new T.ConeGeometry(2.8, 3.6, 10), i % 2 ? cBanBlue : cSlateMat);
      coneRoof.position.set(c[0], 9.25, c[1]); coneRoof.castShadow = sh; coneRoof.receiveShadow = true; grp.add(coneRoof);
      addCyl(0.08, 0.14, 1.4, 6, cGoldMat, c[0], 11.4, c[1]);
      var fl = new T.Mesh(new T.BoxGeometry(0.95, 0.48, 0.08), i % 2 ? cBanRed : cBanBlue);
      fl.position.set(c[0] + 0.48, 11.8, c[1]); grp.add(fl);
      addBox(0.36, 0.9, 0.36, cWinMat, c[0] * 0.89, 5.2, c[1] * 0.89);
    });

    // 4. Ocho torres intermedias de vigilancia
    [[-14, -23], [14, -23], [-14, 23], [14, 23], [-23, -14], [-23, 14], [23, -14], [23, 14]].forEach(function (p) {
      addBox(3.4, 5.9, 3.4, cWallMat, p[0], 2.95, p[1]);
      addBox(3.85, 0.46, 3.85, cTrimMat, p[0], 5.98, p[1]);
      for (var mx = -1; mx <= 1; mx += 2) for (var mz = -1; mz <= 1; mz += 2) {
        addBox(0.85, 0.82, 0.85, cWallMat, p[0] + mx * 1.42, 6.58, p[1] + mz * 1.42);
      }
      var lnt = new T.Mesh(new T.SphereGeometry(0.24, 8, 6), cWinMat);
      lnt.position.set(p[0], 6.42, p[1]); grp.add(lnt);
    });

    // 5. Cuatro puertas monumentales con arco elevado (el paso de 8 casillas queda despejado)
    var gates = [
      { x: 0, z: -23, ry: 0 },
      { x: 0, z: 23, ry: Math.PI },
      { x: -23, z: 0, ry: Math.PI / 2 },
      { x: 23, z: 0, ry: -Math.PI / 2 }
    ];
    gates.forEach(function (gt) {
      var gg = new T.Group();
      [-5.4, 5.4].forEach(function (gx) {
        var tw = new T.Mesh(new T.BoxGeometry(2.8, 7.6, 3.4), cWallMat);
        tw.position.set(gx, 3.8, 0); tw.castShadow = sh; tw.receiveShadow = true; gg.add(tw);
        var cap = new T.Mesh(new T.BoxGeometry(3.25, 0.52, 3.85), cTrimMat);
        cap.position.set(gx, 7.68, 0); gg.add(cap);
        var rf = new T.Mesh(new T.ConeGeometry(2.35, 3.1, 4), cSlateMat);
        rf.position.set(gx, 9.45, 0); rf.rotation.y = Math.PI / 4; rf.castShadow = sh; gg.add(rf);
        var bnr = new T.Mesh(new T.BoxGeometry(0.95, 2.2, 0.1), cBanBlue);
        bnr.position.set(gx, 4.9, -1.78); gg.add(bnr);
        var goldTrim = new T.Mesh(new T.BoxGeometry(0.98, 0.18, 0.12), cGoldMat);
        goldTrim.position.set(gx, 3.9, -1.78); gg.add(goldTrim);
      });
      // Puente/dintel alto sobre el paso abierto (base a y=4.6 para dejar libre toda tropa)
      var lintel = new T.Mesh(new T.BoxGeometry(9.0, 1.9, 2.55), cWallMat);
      lintel.position.set(0, 5.55, 0); lintel.castShadow = sh; lintel.receiveShadow = true; gg.add(lintel);
      var lTrim = new T.Mesh(new T.BoxGeometry(9.2, 0.36, 2.95), cTrimMat);
      lTrim.position.set(0, 6.55, 0); gg.add(lTrim);
      for (var cr = -3; cr <= 3; cr += 2) {
        var mer = new T.Mesh(new T.BoxGeometry(0.9, 0.68, 0.44), cWallMat);
        mer.position.set(cr, 7.05, -1.18); gg.add(mer);
        var mer2 = new T.Mesh(new T.BoxGeometry(0.9, 0.68, 0.44), cWallMat);
        mer2.position.set(cr, 7.05, 1.18); gg.add(mer2);
      }
      // Escudo real sobre la puerta
      var crest = new T.Mesh(new T.OctahedronGeometry(0.58, 0), cGoldMat);
      crest.position.set(0, 5.55, -1.36); crest.scale.set(0.85, 1.15, 0.35); gg.add(crest);
      // Faroles en la entrada
      [-4.2, 4.2].forEach(function (fx) {
        var lp = new T.Mesh(new T.SphereGeometry(0.26, 8, 6), cWinMat);
        lp.position.set(fx, 3.8, -1.9); gg.add(lp);
      });
      gg.position.set(gt.x, 0, gt.z); gg.rotation.y = gt.ry; grp.add(gg);
    });

    // 6. Cuatro enormes edificios emblemáticos dentro de las murallas
    (lm.major || []).forEach(function (mb) {
      var r = rectLocal(mb.x0, mb.z0, mb.x1, mb.z1);
      addBox(r.w + 0.1, 0.36, r.d + 0.1, cTrimMat, r.cx, 0.18, r.cz);
      if (mb.kind === 'cathedral') {
        // Gran Catedral Gótica: nave alta, transepto, torres gemelas, rosetón y aguja dorada
        addBox(r.w - 0.5, 5.2, 4.6, cWallMat, r.cx, 2.75, r.cz);
        addBox(4.2, 5.2, r.d - 0.3, cWallMat, r.cx, 2.75, r.cz);
        addGableRoof(r.cx, 5.35, r.cz, r.w - 0.4, 2.5, 4.7, cSlateMat, 0);
        addGableRoof(r.cx, 5.35, r.cz, r.d - 0.2, 2.2, 4.3, cSlateMat, Math.PI / 2);
        // Contrafuertes laterals
        [-3.1, 0, 3.1].forEach(function (bx) {
          addBox(0.6, 3.8, 5.6, cTrimMat, r.cx + bx, 2.05, r.cz);
        });
        // Torres campanario gemelas en la fachada sur
        [-2.7, 2.7].forEach(function (tx) {
          addBox(2.2, 8.6, 2.2, cWallMat, r.cx + tx, 4.45, r.cz + 2.35);
          addBox(2.5, 0.42, 2.5, cTrimMat, r.cx + tx, 8.75, r.cz + 2.35);
          var sp = new T.Mesh(new T.ConeGeometry(1.45, 3.4, 4), cSlateMat);
          sp.position.set(r.cx + tx, 10.65, r.cz + 2.35); sp.rotation.y = Math.PI / 4; sp.castShadow = sh; grp.add(sp);
          addCyl(0.06, 0.08, 1.0, 5, cGoldMat, r.cx + tx, 12.6, r.cz + 2.35);
          addBox(0.65, 1.4, 0.14, cWinMat, r.cx + tx, 6.2, r.cz + 3.48);
        });
        // Aguja central
        addBox(2.2, 2.1, 2.2, cTrimMat, r.cx, 7.6, r.cz);
        var cSpire = new T.Mesh(new T.ConeGeometry(1.15, 4.2, 8), cSlateMat);
        cSpire.position.set(r.cx, 10.65, r.cz); cSpire.castShadow = sh; grp.add(cSpire);
        addCyl(0.06, 0.08, 1.6, 5, cGoldMat, r.cx, 13.3, r.cz);
        addBox(0.62, 0.12, 0.12, cGoldMat, r.cx, 13.6, r.cz);
        // Rosetón luminoso y portón
        var rose = new T.Mesh(new T.CylinderGeometry(0.95, 0.95, 0.16, 12), cArcMat);
        rose.rotation.x = Math.PI / 2; rose.position.set(r.cx, 4.4, r.cz + 3.85); grp.add(rose);
        addBox(1.6, 2.2, 0.2, cTimberMat, r.cx, 1.35, r.cz + 3.88);
      } else if (mb.kind === 'keep') {
        // Gran Fortaleza Real interior: cuerpo escalonado, 4 torres de esquina y torreón central
        addBox(r.w - 0.8, 5.2, r.d - 0.8, cWallMat, r.cx, 2.75, r.cz);
        addBox(r.w - 0.4, 0.45, r.d - 0.4, cTrimMat, r.cx, 5.45, r.cz);
        addBox(4.8, 7.8, 4.4, cWallMat, r.cx, 4.05, r.cz);
        addBox(5.2, 0.48, 4.8, cTrimMat, r.cx, 8.05, r.cz);
        addGableRoof(r.cx, 8.2, r.cz, 4.8, 2.4, 4.4, cBanBlue, 0);
        addCyl(0.07, 0.1, 1.6, 5, cGoldMat, r.cx, 11.2, r.cz);
        var kf = new T.Mesh(new T.BoxGeometry(1.1, 0.55, 0.08), cBanRed);
        kf.position.set(r.cx + 0.55, 11.65, r.cz); grp.add(kf);
        [[-3.4, -2.9], [3.4, -2.9], [-3.4, 2.9], [3.4, 2.9]].forEach(function (tc) {
          addCyl(1.15, 1.28, 7.2, 8, cWallMat, r.cx + tc[0], 3.75, r.cz + tc[1]);
          addCyl(1.38, 1.25, 0.42, 8, cTrimMat, r.cx + tc[0], 7.45, r.cz + tc[1]);
          var tr = new T.Mesh(new T.ConeGeometry(1.42, 2.6, 8), cBanBlue);
          tr.position.set(r.cx + tc[0], 8.92, r.cz + tc[1]); tr.castShadow = sh; grp.add(tr);
        });
        addBox(1.8, 2.4, 0.2, cTimberMat, r.cx, 1.45, r.cz + 3.65);
        [-2.2, 2.2].forEach(function (wx) { addBox(0.55, 1.15, 0.14, cWinMat, r.cx + wx, 3.6, r.cz + 3.65); });
        addBanner(r.cx - 1.5, 0.36, r.cz + 3.9, cBanRed, 0);
        addBanner(r.cx + 1.5, 0.36, r.cz + 3.9, cBanRed, 0);
      } else if (mb.kind === 'guildhall') {
        // Gran Salón del Gremio y Mercado: columnata, tejado de terracota y torre del reloj
        addBox(r.w - 0.8, 4.1, r.d - 1.4, cWallMat, r.cx, 2.2, r.cz);
        addGableRoof(r.cx, 4.25, r.cz, r.w - 0.5, 2.6, r.d - 1.0, cTerraMat, 0);
        // Columnata frontal con arcadas y toldos
        for (var col = -3.4; col <= 3.4; col += 1.7) {
          addBox(0.45, 2.55, 0.45, cTrimMat, r.cx + col, 1.45, r.cz - 3.35);
          addBox(0.45, 2.55, 0.45, cTrimMat, r.cx + col, 1.45, r.cz + 3.35);
        }
        addBox(r.w - 1.2, 0.32, 1.2, cBanRed, r.cx, 2.75, r.cz - 3.25);
        // Torre central del reloj
        addBox(2.4, 7.2, 2.4, cWallMat, r.cx, 3.75, r.cz - 0.3);
        var clRoof = new T.Mesh(new T.ConeGeometry(1.75, 2.6, 4), cTerraMat);
        clRoof.position.set(r.cx, 8.65, r.cz - 0.3); clRoof.rotation.y = Math.PI / 4; clRoof.castShadow = sh; grp.add(clRoof);
        var dial = new T.Mesh(new T.CylinderGeometry(0.68, 0.68, 0.16, 12), cGoldMat);
        dial.rotation.x = Math.PI / 2; dial.position.set(r.cx, 6.1, r.cz - 1.52); grp.add(dial);
        var dial2 = dial.clone(); dial2.position.z = r.cz + 0.92; grp.add(dial2);
        [-2.8, 0, 2.8].forEach(function (wx) {
          addBox(0.75, 0.95, 0.16, cWinMat, r.cx + wx, 3.1, r.cz - 3.32);
        });
      } else if (mb.kind === 'academy') {
        // Academia Arcana y Observatorio: claustro, torre cilíndrica, cúpula azul-cobre y anillos dorados
        addBox(r.w - 0.8, 3.8, r.d - 0.8, cWallMat, r.cx, 2.05, r.cz);
        addBox(r.w - 0.4, 0.36, r.d - 0.4, cTrimMat, r.cx, 4.05, r.cz);
        addGableRoof(r.cx, 4.2, r.cz + 1.5, r.w - 0.9, 1.9, 3.8, cCopperMat, 0);
        // Torre del observatorio
        addCyl(2.15, 2.35, 7.6, 12, cWallMat, r.cx, 3.95, r.cz - 0.7);
        addCyl(2.45, 2.25, 0.42, 12, cTrimMat, r.cx, 7.85, r.cz - 0.7);
        var dome = new T.Mesh(new T.SphereGeometry(2.15, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), cCopperMat);
        dome.position.set(r.cx, 8.0, r.cz - 0.7); dome.castShadow = sh; dome.receiveShadow = true; grp.add(dome);
        addCyl(0.08, 0.12, 2.2, 6, cGoldMat, r.cx, 10.9, r.cz - 0.7);
        var orb = new T.Mesh(new T.OctahedronGeometry(0.42, 0), cArcMat);
        orb.position.set(r.cx, 12.15, r.cz - 0.7); grp.add(orb);
        // Ventanales arcanos brillantes
        for (var ai = 0; ai < 6; ai++) {
          var aa = (ai / 6) * Math.PI * 2;
          var wM = new T.Mesh(new T.BoxGeometry(0.42, 1.25, 0.16), cArcMat);
          wM.position.set(r.cx + Math.cos(aa) * 2.22, 6.2, r.cz - 0.7 + Math.sin(aa) * 2.22);
          wM.rotation.y = -aa + Math.PI / 2; grp.add(wM);
        }
        addBox(1.5, 2.1, 0.2, cTimberMat, r.cx, 1.35, r.cz - 3.65);
      }
    });

    // 7. Dieciséis casas pequeñas, tiendas y viviendas urbanas con entramado de madera
    (lm.houses || []).forEach(function (hs, idx) {
      var r = rectLocal(hs.x0, hs.z0, hs.x1, hs.z1);
      var bMat = new T.MeshLambertMaterial({ color: hs.wall });
      var rMat = new T.MeshLambertMaterial({ color: hs.roof });
      var hgt = 1.95 + (idx % 3) * 0.42;
      addBox(2.65, 0.26, 2.55, cTrimMat, r.cx, 0.13, r.cz);
      addBox(2.45, hgt, 2.32, bMat, r.cx, 0.26 + hgt / 2, r.cz);
      // Vigas de madera oscuras en esquinas
      [[-1.2, -1.12], [1.2, -1.12], [-1.2, 1.12], [1.2, 1.12]].forEach(function (bp) {
        addBox(0.14, hgt, 0.14, cTimberMat, r.cx + bp[0], 0.26 + hgt / 2, r.cz + bp[1]);
      });
      var rf = new T.Mesh(new T.ConeGeometry(2.08, 1.48, 4), rMat);
      rf.position.set(r.cx, 0.26 + hgt + 0.72, r.cz); rf.rotation.y = Math.PI / 4; rf.scale.set(1.06, 1, 1.0);
      rf.castShadow = sh; rf.receiveShadow = true; grp.add(rf);
      addBox(0.38, 1.05, 0.38, cTrimMat, r.cx - 0.62, 0.26 + hgt + 0.85, r.cz - 0.35);
      // Puerta y ventanas cálidas mirando hacia la calle central
      var fDir = r.cz < 0 ? 1 : -1;
      addBox(0.56, 0.96, 0.08, cTimberMat, r.cx - 0.35, 0.74, r.cz + fDir * 1.18);
      addBox(0.42, 0.42, 0.08, cWinMat, r.cx + 0.56, 1.32, r.cz + fDir * 1.18);
      addBox(0.42, 0.42, 0.08, cWinMat, r.cx + (r.cx < 0 ? 1.24 : -1.24), 1.32, r.cz);
    });

    // 8. Fuente Real monumental en el corazón exacto (cabe en el bloque sólido 2x2)
    addCyl(1.18, 1.3, 0.56, 12, cWallMat, 0, 0.28, 0);
    addCyl(0.95, 0.95, 0.12, 12, waterMat, 0, 0.52, 0);
    addCyl(0.28, 0.38, 1.55, 8, cTrimMat, 0, 1.15, 0);
    addCyl(0.76, 0.36, 0.32, 10, cWallMat, 0, 1.92, 0);
    addCyl(0.6, 0.6, 0.08, 10, waterMat, 0, 2.06, 0);
    addCyl(0.11, 0.22, 0.86, 8, waterMat, 0, 2.48, 0);
    var fCrown = new T.Mesh(new T.OctahedronGeometry(0.24, 0), cGoldMat);
    fCrown.position.set(0, 3.05, 0); grp.add(fCrown);

    // 9. Puestos de mercado, jardineras y faroles en las esquinas de la plaza (sin tapar las avenidas de 8 casillas)
    [[-6.0, -6.0, 0.78, 0x9c2c26], [6.0, -6.0, -0.78, 0x264b84], [-6.0, 6.0, 2.36, 0xc47e28], [6.0, 6.0, -2.36, 0x2d6e4a]].forEach(function (st) {
      addStall(st[0], st[1], st[2], st[3]);
    });
    [[-4.4, -4.4], [4.4, -4.4], [-4.4, 4.4], [4.4, 4.4], [-4.4, -18], [4.4, -18], [-4.4, 18], [4.4, 18], [-18, -4.4], [18, -4.4], [-18, 4.4], [18, 4.4]].forEach(function (lp) {
      addLanternPost(lp[0], lp[1]);
    });
    // Árboles ornamentales recortados en las 4 esquinas exteriores de la plaza
    [[-7.8, -5.0], [7.8, -5.0], [-7.8, 5.0], [7.8, 5.0]].forEach(function (tp) {
      addCyl(0.55, 0.62, 0.36, 8, cTrimMat, tp[0], 0.18, tp[1]);
      addCyl(0.14, 0.18, 0.85, 6, cTimberMat, tp[0], 0.68, tp[1]);
      var crown = new T.Mesh(new T.SphereGeometry(0.66, 8, 7), cLeafMat);
      crown.position.set(tp[0], 1.48, tp[1]); crown.castShadow = sh; grp.add(crown);
    });
  }

  grp.position.set(lm.x, 0, lm.z);
  return grp;
}


var gfxLevel = isSoftwareGl ? 'low' : 'high', gfxW = 1, gfxH = 1, resScale = 1;
function gfxCfg(lvl) {
  var basePr = (lvl === 'low' || isSoftwareGl) ? 1 : lvl === 'med' ? Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.5) : Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
  var pr = Math.max(0.5, basePr * resScale);
  if (lvl === 'low' || isSoftwareGl) return { pr: pr, shadows: false, map: 512, sd: 30, soft: false, treeSh: false, rockSh: false, amb: 0.45, parts: 180 };
  if (lvl === 'med') return { pr: pr, shadows: true, map: mobile ? 768 : 1024, sd: mobile ? 32 : 36, soft: false, treeSh: true, rockSh: false, amb: 0.72, parts: mobile ? 160 : 300 };
  return { pr: pr, shadows: true, map: mobile ? 1024 : 2048, sd: mobile ? 34 : 44, soft: true, treeSh: true, rockSh: true, amb: 1, parts: mobile ? 200 : 420 };
}
function applyQuality(lvl) {
  gfxLevel = isSoftwareGl ? 'low' : (lvl === 'med' || lvl === 'low' ? lvl : 'high');
  var cfg = gfxCfg(gfxLevel);
  if (renderer) {
    renderer.setPixelRatio(cfg.pr);
    renderer.shadowMap.enabled = cfg.shadows;
    renderer.shadowMap.type = cfg.soft ? T.PCFSoftShadowMap : T.PCFShadowMap;
    renderer.shadowMap.needsUpdate = true;
    renderer.setSize(gfxW, gfxH, false);
  }
  if (sunLight) {
    sunLight.castShadow = cfg.shadows;
    if (cfg.shadows) {
      if (sunLight.shadow.mapSize.width !== cfg.map) {
        if (sunLight.shadow.map) { sunLight.shadow.map.dispose(); sunLight.shadow.map = null; }
        sunLight.shadow.mapSize.set(cfg.map, cfg.map);
      }
      sunLight.shadow.camera.left = -cfg.sd; sunLight.shadow.camera.right = cfg.sd;
      sunLight.shadow.camera.top = cfg.sd; sunLight.shadow.camera.bottom = -cfg.sd;
      sunLight.shadow.camera.updateProjectionMatrix();
    }
  }
  if (R3.ground) R3.ground.receiveShadow = cfg.shadows;
  rockMeshes.forEach(function (rm) { rm.castShadow = cfg.shadows && cfg.rockSh; rm.receiveShadow = false; });
  treeMeshes.forEach(function (tm) { tm.castShadow = cfg.shadows && cfg.treeSh; tm.receiveShadow = false; });
  if (ambMesh) ambMesh.count = Math.max(12, Math.round(ambData.length * cfg.amb));
  R3.quality = gfxLevel;
}
R3.setQuality = applyQuality;
R3.setResScale = function (s) {
  resScale = Math.max(0.5, Math.min(1, +s || 1));
  applyQuality(gfxLevel);
};
R3.gpuName = gpuName;
R3.quality = gfxLevel;

R3.init = function (canvas, isMobile) {
  mobile = isMobile;
  renderer = new T.WebGLRenderer({ canvas: canvas, antialias: !isMobile && !isSoftwareGl, powerPreference: 'high-performance' });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  scene = new T.Scene();
  camera = new T.PerspectiveCamera(44, 1, 0.5, 320);
  matV = new T.MeshLambertMaterial({ vertexColors: true }); patchMat(matV, false, false);
  matA = new T.MeshLambertMaterial({ vertexColors: true }); patchMat(matA, true, false);
  applyQuality(isSoftwareGl ? 'low' : 'high');
  R3.renderer = renderer; R3.camera = camera; R3.mats = { V: matV, A: matA };
};
R3.resize = function (w, h) { gfxW = Math.max(1, w); gfxH = Math.max(1, h); renderer.setSize(gfxW, gfxH, false); camera.aspect = gfxW / gfxH; camera.updateProjectionMatrix(); };

var M_trees = [], gBase = null, waterMesh = null, rockMeshes = [], rockLists = [], treeMeshes = [], treeMeta = [], treeAlive = null, treeMat = [], treeFog = [], sunLight = null, propMesh = null, propList = [], ambMesh = null, ambData = [], FX = {}, shadowO, selO, ghost, rallyFlag, skyDome = null;
var matTree = null;

R3.buildMap = function (M) {
  if (world) {
    scene.remove(world);
    world.traverse(function (o) {
      if (o.geometry && o.geometry.dispose && !o.isInstancedMesh) o.geometry.dispose();
    });
  }
  IM = {}; IMlist = []; GEO = {};
  rockMeshes = []; rockLists = []; treeMeshes = []; treeMeta = []; treeMat = []; treeFog = []; propMesh = null; propList = []; ambData = []; ambMesh = null;
  while (scene.children.length) scene.remove(scene.children[0]);
  world = new T.Group(); scene.add(world);
  var th = THEMES[M.theme] || THEMES.forest; R3.theme = th;
  scene.background = new T.Color(th.sky);
  scene.fog = new T.Fog(th.fog, th.fogNear, th.fogFar);

  skyDome = makeSkyDome(th);
  scene.add(skyDome);

  // Balanced warm/cool outdoor lighting rig + dynamic shadow sun
  var hemi = new T.HemisphereLight(th.hemiSky, th.hemiGnd, 0.72);
  scene.add(hemi);
  var rim = new T.DirectionalLight(th.skyHor, 0.28);
  rim.position.set(55, 38, -60);
  scene.add(rim);
  var sun = new T.DirectionalLight(th.sunCol, 0.92);
  sun.position.set(24, 66, 92);
  var cfg = gfxCfg(gfxLevel);
  if (!isSoftwareGl) {
    sun.castShadow = cfg.shadows;
    sun.shadow.mapSize.width = cfg.map;
    sun.shadow.mapSize.height = cfg.map;
    var sd = cfg.sd;
    sun.shadow.camera.left = -sd; sun.shadow.camera.right = sd;
    sun.shadow.camera.top = sd; sun.shadow.camera.bottom = -sd;
    sun.shadow.camera.near = 10; sun.shadow.camera.far = 160;
    sun.shadow.bias = -0.0006;
  }
  sun.target.position.set(N / 2, 0, N / 2);
  scene.add(sun); scene.add(sun.target); sunLight = sun;

  var rng = SIM.RNG(M.def.seed + 5), g = M.g, roads = M.roads;
  function cell(x, z) { if (x < 0 || z < 0 || x >= N || z >= N) return 2; return g[z * N + x]; }
  function roadAt(x, z) { if (!roads || x < 0 || z < 0 || x >= N || z >= N) return 0; return roads[z * N + x]; }

  // Precompute shore proximity for smooth banks + water foam shader
  var shoreDist = new Float32Array((N + 1) * (N + 1));
  for (var vz = 0; vz <= N; vz++) for (var vx = 0; vx <= N; vx++) {
    var best = 9;
    for (var dz = -2; dz <= 2; dz++) for (var dx = -2; dx <= 2; dx++) {
      var v = cell(vx + dx, vz + dz);
      if (v !== 1) { var d = Math.hypot(dx, dz); if (d < best) best = d; }
    }
    shoreDist[vz * (N + 1) + vx] = Math.max(0, 1 - best / 2.6);
  }

  // Ground terrain with procedural canvas texture, smooth rolling hills, roads, and shores
  var geo = new T.PlaneGeometry(N, N, N, N); geo.rotateX(-Math.PI / 2); geo.translate(N / 2, 0, N / 2);
  var pa = geo.attributes.position.array, cols = new Float32Array(pa.length);
  var c1 = new T.Color(th.g1), c2 = new T.Color(th.g2), cP = new T.Color(th.gPatch);
  var cd = new T.Color(th.dirt), crd = new T.Color(th.road), cw = new T.Color(th.water), cRk = new T.Color(th.rock), c = new T.Color();
  var nSeed = (M.def.seed % 997) * 0.13;
  for (var i = 0; i < pa.length / 3; i++) {
    vx = Math.round(pa[i * 3]); vz = Math.round(pa[i * 3 + 2]);
    var wn = 0, tn = 0, rk = 0, nr = 0;
    [[-1, -1], [0, -1], [-1, 0], [0, 0]].forEach(function (o) {
      var ox = vx + o[0], oz = vz + o[1], vv = cell(ox, oz);
      if (vv === 1) wn++;
      if (vv === 3) tn++;
      if (vv === 2) { if (M.noRock && ox >= 0 && oz >= 0 && ox < N && oz < N && M.noRock[oz * N + ox]) nr++; else rk++; }
    });
    var nz = fbm2(vx * 0.09, vz * 0.09, nSeed);
    var nz2 = fbm2(vx * 0.22, vz * 0.22, nSeed + 41);
    c.copy(c1).lerp(c2, nz);
    if (nz2 > 0.62) c.lerp(cP, (nz2 - 0.62) * 1.15);
    var rv = Math.max(roadAt(vx, vz), roadAt(vx - 1, vz), roadAt(vx, vz - 1), roadAt(vx - 1, vz - 1));
    if (rv > 0.04) c.lerp(crd, Math.min(0.88, rv * 0.92));
    var dmin = 1e9; M.starts.forEach(function (s) { var dd = Math.hypot(s.x - vx, s.z - vz); if (dd < dmin) dmin = dd; });
    if (dmin < 9) c.lerp(cd, Math.min(0.62, (9 - dmin) / 9 * 0.72));
    if (tn) c.multiplyScalar(0.76);
    if (rk) c.lerp(cRk, 0.45);
    if (nr) c.lerp(crd, 0.55);
    // Keep playable land completely flat (y=0) so buildings/units never float, raise cliffs/riverbeds/outer rim
    var edgeD = Math.min(vx, vz, N - vx, N - vz);
    var yy = 0;
    if (wn >= 2) { yy = -0.82; c.lerp(cw, 0.6).multiplyScalar(0.76); }
    else if (wn === 1) { yy = -0.18; c.lerp(cd, 0.45); }
    else if (rk >= 3) { yy = 0.22 + nz2 * 0.22; }
    else if (edgeD <= 2) { yy = (3 - edgeD) * 0.65 + nz * 0.45; }
    pa[i * 3 + 1] = yy;
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new T.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  gBase = cols.slice();
  var gMat = new T.MeshLambertMaterial({ vertexColors: true, map: getTerrainTex(M.theme) });
  var ground = new T.Mesh(geo, gMat);
  ground.receiveShadow = cfg.shadows;
  world.add(ground); R3.ground = ground;

  // Extended natural horizon apron + distant mountain silhouettes (never a floating slab!)
  var under = new T.Mesh(new T.PlaneGeometry(520, 520), new T.MeshLambertMaterial({ color: new T.Color(th.gPatch).lerp(new T.Color(th.fog), 0.35) }));
  under.rotation.x = -Math.PI / 2; under.position.set(N / 2, -0.4, N / 2); world.add(under);
  var mntGeo = new T.ConeGeometry(1, 1, 6).toNonIndexed();
  mntGeo.computeVertexNormals();
  var mntMat = new T.MeshLambertMaterial({ color: th.rockDark });
  var mntCount = 56, mntMesh = new T.InstancedMesh(mntGeo, mntMat, mntCount);
  for (var mi = 0; mi < mntCount; mi++) {
    var ang = (mi / mntCount) * Math.PI * 2 + (rng() - 0.5) * 0.08;
    var rad = 96 + rng() * 34;
    var mh = 12 + rng() * 20, mw = 14 + rng() * 14;
    dummy.position.set(N / 2 + Math.cos(ang) * rad, mh * 0.36 - 2, N / 2 + Math.sin(ang) * rad);
    dummy.rotation.set(0, rng() * Math.PI, 0);
    dummy.scale.set(mw, mh, mw * (0.8 + rng() * 0.4));
    dummy.updateMatrix(); mntMesh.setMatrixAt(mi, dummy.matrix);
    tmpC.set(mi % 2 ? th.rock : th.rockDark).lerp(new T.Color(th.fog), 0.25);
    mntMesh.setColorAt(mi, tmpC);
  }
  mntMesh.frustumCulled = false;
  if (mntMesh.instanceColor) mntMesh.instanceColor.needsUpdate = true;
  world.add(mntMesh);

  // Animated water shader mesh with shore foam & depth gradient
  var wgeo = new T.PlaneGeometry(N, N, N, N); wgeo.rotateX(-Math.PI / 2); wgeo.translate(N / 2, 0, N / 2);
  wgeo.setAttribute('color', new T.BufferAttribute(new Float32Array(wgeo.attributes.position.count * 3).fill(1), 3));
  wgeo.setAttribute('aShore', new T.BufferAttribute(shoreDist, 1));
  var water = new T.Mesh(wgeo, makeWaterMat(th));
  water.position.set(0, -0.22, 0);
  world.add(water); waterMesh = water;

  // 3D Bridges over river gaps
  if (M.bridges && M.bridges.length) {
    M.bridges.forEach(function (br) { world.add(buildBridgeGroup(br, th)); });
  }

  // Landmarks: deserted villages, plazas, fountains, desert towns, ruined keeps, empty walled castles
  if (M.landmarks && M.landmarks.length) {
    M.landmarks.forEach(function (lm) { world.add(buildLandmarkGroup(lm, th)); });
  }

  // Rocks (3 multi-part variants per biome)
  var rockGeos = buildRockVariants(th);
  var rBuckets = [[], [], []];
  for (var z = 0; z < N; z++) for (var x = 0; x < N; x++) if (g[z * N + x] === 2 && !(M.noRock && M.noRock[z * N + x])) rBuckets[(x * 7 + z * 13) % 3].push([x, z]);
  rockGeos.forEach(function (rg, vi) {
    var list = rBuckets[vi]; if (!list.length) return;
    var rm = new T.InstancedMesh(rg, matV, list.length);
    rm.castShadow = cfg.shadows && cfg.rockSh; rm.receiveShadow = false; rm.frustumCulled = false;
    list.forEach(function (r, k) {
      dummy.position.set(r[0] + 0.5 + (rng() - 0.5) * 0.16, 0, r[1] + 0.5 + (rng() - 0.5) * 0.16);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      var s = 0.88 + rng() * 0.42;
      dummy.scale.set(s, s * (0.85 + rng() * 0.45), s);
      dummy.updateMatrix(); rm.setMatrixAt(k, dummy.matrix);
      tmpC.setScalar(0.86 + rng() * 0.24); rm.setColorAt(k, tmpC);
    });
    if (rm.instanceColor) rm.instanceColor.needsUpdate = true;
    world.add(rm); rockMeshes.push(rm); rockLists.push(list);
  });

  // Trees (3 multi-part variants per biome with subtle wind sway!)
  if (!matTree) { matTree = new T.MeshLambertMaterial({ vertexColors: true }); patchMat(matTree, false, true); }
  M_trees = M.trees; treeAlive = new Uint8Array(M.trees.length).fill(1);
  treeMat = new Array(M.trees.length); treeMeta = new Array(M.trees.length); treeFog = new Float32Array(M.trees.length).fill(1);
  var treeGeos = buildTreeVariants(M.theme);
  var tBuckets = [[], [], []];
  M.trees.forEach(function (tr, k) {
    var vi = Math.floor(rng() * 3) % 3;
    tBuckets[vi].push({ tr: tr, k: k });
  });
  tBuckets.forEach(function (list, vi) {
    var tm = new T.InstancedMesh(treeGeos[vi], matTree, Math.max(1, list.length));
    tm.castShadow = cfg.shadows && cfg.treeSh; tm.receiveShadow = false; tm.frustumCulled = false; tm.count = list.length;
    list.forEach(function (item, idx) {
      var tr = item.tr;
      dummy.position.set(tr.x + (rng() - 0.5) * 0.28, 0, tr.z + (rng() - 0.5) * 0.28);
      dummy.rotation.set(0, rng() * 6.283, 0);
      var s = 0.82 + rng() * 0.42;
      dummy.scale.set(s, s * (0.9 + rng() * 0.34), s);
      dummy.updateMatrix();
      var mClone = dummy.matrix.clone();
      treeMat[item.k] = mClone;
      treeMeta[item.k] = { v: vi, idx: idx, tint: 0.86 + rng() * 0.26 };
      tm.setMatrixAt(idx, mClone);
      tmpC.setScalar(treeMeta[item.k].tint);
      tm.setColorAt(idx, tmpC);
    });
    if (tm.instanceColor) tm.instanceColor.needsUpdate = true;
    world.add(tm); treeMeshes.push(tm);
  });

  // Decorative non-blocking biome props (grass tufts, shrubs, crystals, ruined stones)
  var propGeo;
  if (M.theme === 'desert') propGeo = merge([box(0x4d8232, 0.14, 0.65, 0.14, 0, 0.32, 0), box(0x4d8232, 0.1, 0.32, 0.1, 0.14, 0.38, 0, 0, 0, -0.5), box(0x4d8232, 0.09, 0.26, 0.09, -0.14, 0.46, 0, 0, 0, 0.45)], 0);
  else if (M.theme === 'snow') propGeo = merge([cone(0x9bd6f0, 0.16, 0.52, 0, 0.24, 0, 'cone', 0.12, 0.2), cone(0xc8ecff, 0.11, 0.38, 0.12, 0.18, 0.08, 'cone', -0.2, 0.5)], 0);
  else if (M.theme === 'volcanic') propGeo = merge([cone(0x3a3236, 0.14, 0.55, 0, 0.24, 0, 'cone', 0.15, 0), sph(0xff7222, 0.1, 0.06, 0.1, 0.04)], 0);
  else if (M.theme === 'highland') propGeo = merge([sph(0xc47e28, 0.26, 0, 0.18, 0, 1.2, 0.72, 1.1), sph(0xd99e36, 0.18, 0.14, 0.2, 0.08, 1.0, 0.68, 1.0)], 0);
  else propGeo = merge([sph(0x3c762e, 0.24, 0, 0.16, 0, 1.25, 0.7, 1.1), sph(0x528f38, 0.16, 0.14, 0.2, 0.06, 1.0, 0.65, 1.0), sph(0xf2d95c, 0.05, 0.12, 0.28, 0.14)], 0);
  var props = [];
  for (var pi = 0; pi < 520; pi++) {
    var px = Math.floor(4 + rng() * (N - 8)), pz = Math.floor(4 + rng() * (N - 8));
    if (cell(px, pz) !== 0 || roadAt(px, pz) > 0.25) continue;
    var nearFeat = false;
    for (var oz = -1; oz <= 1 && !nearFeat; oz++) for (var ox = -1; ox <= 1; ox++) { if (cell(px + ox, pz + oz) !== 0) nearFeat = true; }
    if (!nearFeat && rng() > 0.16) continue;
    var nearStart = M.starts.some(function (s) { return Math.hypot(s.x - px, s.z - pz) < 10; });
    if (nearStart) continue;
    props.push([px + rng(), pz + rng(), 0.7 + rng() * 0.75, rng() * 6.283]);
  }
  if (props.length) {
    propMesh = new T.InstancedMesh(propGeo, matV, props.length);
    propMesh.frustumCulled = false; propList = props;
    props.forEach(function (pr, k) {
      dummy.position.set(pr[0], 0, pr[1]); dummy.rotation.set(0, pr[3], 0); dummy.scale.set(pr[2], pr[2], pr[2]); dummy.updateMatrix();
      propMesh.setMatrixAt(k, dummy.matrix); tmpC.setScalar(0.85 + rng() * 0.3); propMesh.setColorAt(k, tmpC);
    });
    if (propMesh.instanceColor) propMesh.instanceColor.needsUpdate = true;
    world.add(propMesh);
  }

  // Ambient floating biome particles (pollen/fireflies, snow, dust, autumn leaves, embers)
  var ambCount = mobile ? 55 : 110;
  var aGeo = M.theme === 'highland' ? new T.BoxGeometry(0.18, 0.04, 0.12) : new T.SphereGeometry(0.085, 5, 4);
  ambMesh = new T.InstancedMesh(aGeo, new T.MeshBasicMaterial({ color: th.amb, transparent: true, opacity: M.theme === 'snow' ? 0.8 : 0.65, blending: th.isLava || M.theme === 'forest' ? T.AdditiveBlending : T.NormalBlending, depthWrite: false }), ambCount);
  ambMesh.frustumCulled = false;
  for (var ai = 0; ai < ambCount; ai++) {
    ambData.push({ ox: (rng() - 0.5) * 58, oy: 0.6 + rng() * 14, oz: (rng() - 0.5) * 58, ph: rng() * 6.283, sp: 0.4 + rng() * 0.9, sc: 0.6 + rng() * 0.8 });
  }
  ambMesh.count = Math.max(12, Math.round(ambData.length * cfg.amb));
  world.add(ambMesh);

  // Soft selection rings, soft contact shadows, FX & rally banner
  var addMat = function () { return new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: T.AdditiveBlending, depthWrite: false }); };
  var pgeo = new T.PlaneGeometry(2.2, 2.2); pgeo.rotateX(-Math.PI / 2);
  selO = inst('sel', pgeo, new T.MeshBasicMaterial({ map: getSelRingTex(), color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false }));
  var sgeo = new T.PlaneGeometry(2.1, 2.1); sgeo.rotateX(-Math.PI / 2);
  shadowO = inst('shadow', sgeo, new T.MeshBasicMaterial({ map: getSoftShadowTex(), color: 0xffffff, transparent: true, opacity: 0.72, depthWrite: false }));
  var rgeo = new T.RingGeometry(0.78, 1.0, 32); rgeo.rotateX(-Math.PI / 2);
  var pilGeo = new T.CylinderGeometry(0.18, 1.0, 1.0, 16, 1, true); pilGeo.translate(0, 0.5, 0);
  FX.glow = inst('fxglow', new T.SphereGeometry(0.5, 7, 5), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false }));
  FX.smoke = inst('fxsmoke', new T.SphereGeometry(0.55, 6, 4), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.52, depthWrite: false }));
  FX.ring = inst('fxring', rgeo, addMat());
  FX.pillar = inst('fxpillar', pilGeo, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.42, blending: T.AdditiveBlending, side: T.DoubleSide, depthWrite: false }));
  FX.dome = inst('fxdome', new T.SphereGeometry(0.9, 14, 10), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, blending: T.AdditiveBlending, depthWrite: false }));
  FX.bolt = inst('fxbolt', new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: 0xffffff }));
  FX.zap = inst('fxzap', new T.BoxGeometry(1, 1, 1), addMat());
  FX.sprite = inst('fxsprite', (function () { var g = new T.PlaneGeometry(1.1, 1.1); return g; })(), new T.MeshBasicMaterial({ map: getGlowTex(), color: 0xffffff, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
  ghost = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: 0x40ff60, transparent: true, opacity: 0.38, depthWrite: false })); ghost.visible = false; world.add(ghost);
  rallyFlag = new T.Group(); var pole = new T.Mesh(new T.CylinderGeometry(.04, .04, 1.5, 6), new T.MeshLambertMaterial({ color: 0x8a6038 })); pole.position.y = .75; rallyFlag.add(pole);
  var fl = new T.Mesh(new T.BoxGeometry(.04, .38, .55), new T.MeshBasicMaterial({ color: 0xffffff })); fl.position.set(0, 1.28, .28); rallyFlag.add(fl); rallyFlag.flag = fl; rallyFlag.visible = false; world.add(rallyFlag);
  particles = []; projs = []; zaps = []; dying = []; shakeState = { amp: 0, dur: 0, t: 0 };
};
/* niebla de guerra: vis/exp son mapas N*N (1 = visible / explorado). null = sin niebla */
R3.setFog = function (vis, exp) {
  if (!R3.ground || !gBase) return;
  function lv(x, z) { if (x < 0 || z < 0 || x >= N || z >= N) return 0; var c = z * N + x; return vis[c] ? 1 : exp[c] ? 0.45 : 0.05; }
  var gc = R3.ground.geometry.attributes.color, wc = waterMesh.geometry.attributes.color, n = N + 1;
  for (var vz = 0; vz < n; vz++) for (var vx = 0; vx < n; vx++) {
    var f = vis ? Math.max(lv(vx - 1, vz - 1), lv(vx, vz - 1), lv(vx - 1, vz), lv(vx, vz)) : 1, i = (vz * n + vx) * 3;
    gc.array[i] = gBase[i] * f; gc.array[i + 1] = gBase[i + 1] * f; gc.array[i + 2] = gBase[i + 2] * f;
    wc.array[i] = wc.array[i + 1] = wc.array[i + 2] = f;
  }
  gc.needsUpdate = true; wc.needsUpdate = true;
  if (treeMeshes.length) {
    M_trees.forEach(function (tr, k) {
      var m = treeMeta[k]; if (!m) return;
      var f = (vis ? lv(Math.floor(tr.x), Math.floor(tr.z)) : 1) * m.tint;
      tmpC.setScalar(f);
      treeMeshes[m.v].setColorAt(m.idx, tmpC);
    });
    treeMeshes.forEach(function (tm) { if (tm.instanceColor) tm.instanceColor.needsUpdate = true; });
  }
  rockMeshes.forEach(function (rm, vi) {
    rockLists[vi].forEach(function (q, k) { tmpC.setScalar(vis ? lv(q[0], q[1]) : 1); rm.setColorAt(k, tmpC); });
    if (rm.instanceColor) rm.instanceColor.needsUpdate = true;
  });
  if (propMesh) {
    propList.forEach(function (pr, k) { tmpC.setScalar(vis ? lv(Math.floor(pr[0]), Math.floor(pr[1])) : 1); propMesh.setColorAt(k, tmpC); });
    if (propMesh.instanceColor) propMesh.instanceColor.needsUpdate = true;
  }
};
R3.setTrees = function (bits) {
  if (!treeMeshes.length || !bits) return;
  var dirty = [false, false, false], zero = new T.Matrix4().makeScale(0, 0, 0);
  for (var i = 0; i < treeAlive.length; i++) {
    var a = (bits[i >> 3] >> (i & 7)) & 1;
    if (a !== treeAlive[i]) {
      treeAlive[i] = a;
      var m = treeMeta[i];
      if (m) {
        treeMeshes[m.v].setMatrixAt(m.idx, a ? treeMat[i] : zero);
        dirty[m.v] = true;
      }
      if (!a) R3.burst(treeMat[i].elements[12], 0.7, treeMat[i].elements[14], 0x8a6a3a, 6, 0.65);
    }
  }
  for (var vi = 0; vi < treeMeshes.length; vi++) if (dirty[vi]) treeMeshes[vi].instanceMatrix.needsUpdate = true;
};
R3.treeAlive = function (i) { return treeAlive && treeAlive[i] === 1; };

/* ---------------- partículas y efectos ---------------- */
var particles = [], projs = [], zaps = [], dying = [], shakeState = { amp: 0, dur: 0, t: 0 };
var reducedMotion = false;
try { reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
function maxParts() { return gfxCfg(gfxLevel).parts; }
R3.shake = function (amp, dur, wx, wz) {
  if (reducedMotion) return;
  if (wx != null && wz != null) {
    var d = Math.hypot(wx - R3.cam.tx, wz - R3.cam.tz);
    if (d > 48) return;
    amp *= Math.max(0.15, 1 - d / 52);
  }
  if (amp >= shakeState.amp * (1 - shakeState.t / Math.max(0.01, shakeState.dur))) {
    shakeState.amp = Math.min(0.9, amp);
    shakeState.dur = dur || 0.35;
    shakeState.t = 0;
  }
};
R3.burst = function (x, y, z, color, n, life, up, spread, opts) {
  var cap = maxParts();
  opts = opts || {};
  for (var i = 0; i < n && particles.length < cap; i++) {
    particles.push({
      x: x, y: y, z: z,
      vx: (Math.random() - .5) * (spread || 2),
      vy: (up != null ? up : 1.5) * (0.4 + Math.random()),
      vz: (Math.random() - .5) * (spread || 2),
      t: 0, life: life * (0.65 + Math.random() * 0.55),
      c: color, s: (opts.s || 0.24) + Math.random() * (opts.sv || 0.18),
      grav: opts.grav != null ? opts.grav : 1.2,
      grow: opts.grow || 0,
      kind: opts.smoke ? 'smoke' : (opts.sprite ? 'sprite' : 'glow')
    });
  }
};
R3.smoke = function (x, y, z, color, n, life, spread) {
  R3.burst(x, y, z, color || 0x4a4644, n || 1, life || 1.4, 1.35, spread || 0.45, { smoke: true, grav: -0.5, grow: 1.5, s: 0.38, sv: 0.28 });
};
R3.pillar = function (x, z, color, r, h, life) {
  if (particles.length >= maxParts()) return;
  particles.push({ pillar: 1, x: x, y: 0.05, z: z, t: 0, life: life || 0.85, c: color, r: r || 1.0, h: h || 5.2 });
};
R3.ring = function (x, z, color, maxR, life, shrink) {
  if (particles.length >= maxParts()) return;
  particles.push({ ring: 1, sh: shrink ? 1 : 0, x: x, y: 0.09, z: z, t: 0, life: life || 0.6, c: color, s: maxR || 2 });
};
R3.proj = function (x0, y0, z0, x1, y1, z1, kind, dur) { projs.push({ x0: x0, y0: y0, z0: z0, x1: x1, y1: y1, z1: z1, k: kind, t: 0, d: Math.max(0.08, dur), tr: 0 }); };
R3.zap = function (x0, y0, z0, x1, y1, z1, color) { zaps.push({ a: [x0, y0, z0], b: [x1, y1, z1], t: 0, c: color }); R3.burst(x1, y1, z1, color || 0x80c0ff, 5, 0.28, 1.2, 1.8, { sprite: true, s: 0.3 }); };
R3.die = function (ve) {
  var isBld = U[ve.k].k === 'bld', isMine = U[ve.k].k === 'mine';
  dying.push({ k: ve.k, o: ve.o, x: ve.rx, z: ve.rz, y: ve.ry || 0, f: ve.rf, t: 0, air: !!U[ve.k].air, mnt: !!MOUNT[ve.k], dir: (ve.id * 7 + 3) % 3, sgn: ve.id % 2 ? 1 : -1, bld: isBld || isMine, sz: U[ve.k].sz || 1 });
  if (isBld) {
    var sz = U[ve.k].sz || 3;
    R3.smoke(ve.rx, 0.8, ve.rz, 0x5c534a, 14, 1.8, sz * 1.15);
    R3.burst(ve.rx, 0.9, ve.rz, 0xff9438, 10, 0.85, 2.4, sz * 0.9, { sprite: true, s: 0.36 });
    R3.burst(ve.rx, 0.6, ve.rz, 0x9a8a70, 14, 1.2, 2.6, 3.8);
    R3.ring(ve.rx, ve.rz, 0xd8b882, sz * 1.3, 0.65);
    R3.shake(0.32, 0.45, ve.rx, ve.rz);
  }
};
var PCOL = { rock: 0x8a8478, bolt: 0x6a4a2a, spear: 0x7a5a3a, axe: 0x9a9aa0, hammer: 0xe0b040, magic: 0xc080ff, water: 0x60b0ff };

/* ---------------- cámara ---------------- */
function placeCam() {
  var c = R3.cam; c.tx = Math.max(2, Math.min(N - 2, c.tx)); c.tz = Math.max(4, Math.min(N + 2, c.tz)); c.d = Math.max(12, Math.min(48, c.d));
  var sx = 0, sz = 0;
  if (shakeState.amp > 0.001 && shakeState.t < shakeState.dur) {
    var sf = (1 - shakeState.t / shakeState.dur) * shakeState.amp;
    sx = Math.sin(shakeState.t * 68) * sf;
    sz = Math.cos(shakeState.t * 53) * sf * 0.8;
  }
  camera.position.set(c.tx + sx, c.d * 0.82, c.tz + c.d * 0.58 + sz); camera.lookAt(c.tx + sx * 0.5, 0, c.tz + sz * 0.5);
}
var ray = new T.Raycaster(), v2 = new T.Vector2(), plane = new T.Plane(new T.Vector3(0, 1, 0), 0), hit = new T.Vector3(), pv = new T.Vector3();
R3.screenToGround = function (x, y, w, h) {
  v2.set(x / w * 2 - 1, -(y / h) * 2 + 1); ray.setFromCamera(v2, camera);
  return ray.ray.intersectPlane(plane, hit) ? { x: hit.x, z: hit.z } : null;
};
R3.project = function (x, y, z, w, h) { pv.set(x, y, z).project(camera); return { x: (pv.x + 1) / 2 * w, y: (1 - pv.y) / 2 * h, ok: pv.z < 1 && pv.z > -1 }; };
R3.placeCam = placeCam;

/* ---------------- dibujo por cuadro ---------------- */
// estilo de ataque por tipo (4º valor de aAnim); +100 = el modelo tiene hueso de torso (giro de cintura)
var STY = { nbd: 4, nsp: 6, nog: 3, ngo: 3, hca: 14, oca: 14, hpe: 1, ope: 1, hft: 2, ogr: 3, hcb: 4, osp: 5, hkn: 6, owr: 7, hea: 8, ovr: 8, hpa: 9, hso: 10, obm: 11, osh: 12, swe: 13, swo: 13, hpr: 10, hmg: 10, hrg: 4, opr: 12, obr: 12, obk: 11 };
var NOTW = { nsp: 1, ngo: 1, swe: 1, swo: 1, hca: 1, oca: 1 };
function styOf(k) { return (STY[k] || 0) + (NOTW[k] || !STY[k] ? 0 : 100); }
var MOUNT = { hkn: 1, owr: 1 };
function entY(d) { return d.air ? 3.4 : 0; }
R3.entHeight = function (k) { var d = U[k]; if (d.k === 'bld') return d.sz >= 4 ? 3.2 : d.sz * 0.9; if (d.k === 'mine') return 1.6; return (d.air ? 3.6 : 0) + (d.k === 'hero' ? 1.5 : 1.25); };
R3.frame = function (V, now, dt, ui) {
  if (shakeState.t < shakeState.dur) shakeState.t += dt; else shakeState.amp = 0;
  placeCam(); R3.uTime.value = (now / 1000) % 10000;
  beginInst();
  var sel = ui.selSet, ts = now / 1000, ut = R3.uTime.value, cons = [];
  V.list.forEach(function (e) { if (!e.hidden && (e.cons || (e.hp < e.mhp && U[e.k].k === 'bld' && ui.ally(e.o)))) cons.push(e); });
  V.list.forEach(function (e) {
    if (e.hidden || e.fg) return;
    var d = U[e.k];
    var isU = d.k !== 'bld' && d.k !== 'mine';
    var mk = e.k, st = e.anim || 0, ham = false;
    if (d.main && e.lv > 1) mk = e.k + '_' + e.lv;
    if (isU && (e.k === 'hpe' || e.k === 'ope')) {
      if (st === 3) { for (var ci = 0; ci < cons.length; ci++) { var cb = cons[ci], cdx = cb.rx - e.rx, cdz = cb.rz - e.rz, cr2 = (U[cb.k].sz || 3) * 0.5 + 3; if (cdx * cdx + cdz * cdz < cr2 * cr2) { ham = true; break; } } st = ham ? 6 : 3; }
      else if ((e.cg || e.cw) && st < 2) { mk = e.k + (e.cg ? '_g' : '_w'); st = 5; }
    }
    var o = inst(mk + '_' + e.o, geoFor(mk, e.o), isU ? matA : matV, isU);
    var y = entY(d) + (e.air ? Math.sin(ts * 2 + e.id) * 0.15 : 0), sy = 1, rx = 0, rz = 0, sc = d.k === 'hero' ? 1.18 : 1, sd = (e.id * 0.6180339) % 1, at = 0;
    if (e.cons) sy = 0.25 + 0.75 * e.prog;
    else if (d.k === 'bld' && e.hp < e.mhp * 0.55 && !e.dim && Math.abs(e.rx - R3.cam.tx) < 38 && Math.abs(e.rz - R3.cam.tz) < 38) {
      e.smk = (e.smk || 0) + dt; var hf = e.hp / e.mhp;
      if (e.smk > (hf < 0.28 ? 0.13 : 0.34)) {
        e.smk = 0; var sx = e.rx + (Math.random() - .5) * d.sz * .6, sz = e.rz + (Math.random() - .5) * d.sz * .6, sh = d.sz * 0.55 + 0.5;
        R3.smoke(sx, sh, sz, hf < 0.28 ? 0x352e2a : 0x524c48, 1, 1.85, 0.35);
        if (hf < 0.28) R3.burst(sx, sh - 0.1, sz, Math.random() < .5 ? 0xff7018 : 0xffcc44, 1, 0.55, 2.2, 0.45, { sprite: true, grav: -0.4, s: 0.42 });
      }
    } else if (d.k === 'mine' && !e.dim && Math.abs(e.rx - R3.cam.tx) < 36 && Math.abs(e.rz - R3.cam.tz) < 36) {
      e.glt = (e.glt || Math.random() * 1.6) - dt;
      if (e.glt <= 0) {
        e.glt = 0.9 + Math.random() * 1.4;
        R3.burst(e.rx + (Math.random() - .5) * 1.8, 0.7 + Math.random() * 0.8, e.rz + (Math.random() - .5) * 1.8, 0xffe478, 1, 0.9, 0.9, 0.25, { sprite: true, grav: -0.3, s: 0.32, sv: 0.12 });
      }
    } else if (d.k === 'bld' && !e.dim && gfxLevel !== 'low' && !isSoftwareGl && Math.abs(e.rx - R3.cam.tx) < 34 && Math.abs(e.rz - R3.cam.tz) < 34) {
      var bk = e.k;
      if (bk === 'hbs' || bk === 'obs' || bk === 'hfa') {
        e.csmk = (e.csmk != null ? e.csmk : Math.random() * 0.8) - dt;
        if (e.csmk <= 0) {
          e.csmk = bk === 'hfa' ? 0.95 + Math.random() * 0.45 : 0.42 + Math.random() * 0.28;
          if (bk === 'hbs') R3.smoke(e.rx - 0.85, 2.38, e.rz - 0.6, 0x5c5856, 1, 1.55, 0.16);
          else if (bk === 'hfa') R3.smoke(e.rx + 0.46, 1.72, e.rz - 0.45, 0xc8c4bc, 1, 1.45, 0.12);
          else R3.smoke(e.rx + (Math.random() < 0.5 ? -0.75 : 0.35), 2.48, e.rz - 0.85, 0x453e3a, 1, 1.6, 0.18);
        }
      }
      if (bk === 'hbs' || bk === 'obs' || bk === 'hal' || bk === 'oal' || bk === 'hth' || bk === 'oth') {
        e.emb = (e.emb != null ? e.emb : Math.random() * 1.1) - dt;
        if (e.emb <= 0) {
          e.emb = 0.8 + Math.random() * 0.65;
          var sgn = Math.random() < 0.5 ? -1 : 1, ex = e.rx, ey = 0.65, ez = e.rz, ec = 0xffb040;
          if (bk === 'hbs') { ex -= 1.05; ey = 0.55; ez += 0.95; }
          else if (bk === 'obs') { ex += (sgn < 0 ? -0.75 : 0.35); ey = 2.48; ez -= 0.85; ec = 0xff8028; }
          else if (bk === 'hal') { ex += 0.85 * sgn; ey = 0.65; ez += 1.25; ec = 0xffe082; }
          else if (bk === 'oal') { ex += 1.08 * sgn; ey = 0.65; ez += 1.05; ec = 0xff7020; }
          else if (bk === 'hth') { ex += 0.68 * sgn; ey = 0.65; ez += 1.56; }
          else { ex += 0.68 * sgn; ey = 0.55; ez += 1.66; ec = 0xff7824; }
          R3.burst(ex, ey, ez, ec, 1, 0.65, 1.15, 0.22, { sprite: true, grav: -0.35, s: 0.2, sv: 0.08 });
        }
      }
    }
    if (isU) {
      if (st === 5) { var mvg = e.anim === 1; if (mvg) y += Math.abs(Math.sin(ts * 9 + sd * 6.2831)) * 0.04; rx = -0.05; }
      else if (e.anim === 1) { y += Math.abs(Math.sin(ts * 9 + sd * 6.2831)) * 0.05; rx = 0.07; }
      else if (e.anim === 2) { var cyc = Math.max(0.55, d.cd || 1); at = e.atk ? ((now - e.atk) / 1000) % cyc : 0.2; var pp = Math.min(1, at / 0.45); rx = pp < 0.32 ? -0.06 * pp / 0.32 : 0.12 * Math.sin(Math.min(1, (pp - 0.32) / 0.4) * Math.PI); }
      else if (e.anim === 3) { rx = 0.1; var fp = st === 6 ? ut * 1.8 + sd : ut + sd, fi = Math.floor(fp); if (fp - fi >= 0.6 && e.fxc !== fi) { e.fxc = fi; var fx = e.rx + Math.sin(e.rf) * 0.8, fz = e.rz + Math.cos(e.rf) * 0.8; if (st === 6) { R3.burst(fx, 0.55, fz, 0xffd060, 5, 0.35, 1.6, 1.2, { sprite: true, s: 0.2 }); R3.burst(fx, 0.4, fz, 0xb0a080, 2, 0.5, 0.6, 1); } else R3.burst(fx, 0.6, fz, 0xd0a870, 5, 0.5, 1.4, 1); } }
      else if (e.anim === 4) { y += 0.08; }
      if (e.air) rz = Math.sin(ts * 3 + e.id) * 0.12;
    }
    dummy.position.set(e.rx, y, e.rz); dummy.rotation.set(rx, d.k === 'bld' || d.k === 'mine' ? 0 : e.rf, rz, 'YXZ'); dummy.scale.set(sc, sc * sy, sc);
    var fl = e.flash ? Math.max(0, 1 - (now - e.flash) / 170) : 0, dm = e.dim ? 0.42 : 1;
    var ii = pushRGB(o, (1 + 1.3 * fl) * dm, (1 + 0.45 * fl) * dm, (1 + 0.45 * fl) * dm * (e.dim ? 1.1 : 1)); if (isU) setAnim(o, ii, st, st === 5 ? (e.anim === 1 ? 1 : 0) : at, sd, styOf(e.k));
    if (d.k !== 'bld' && d.k !== 'mine') { dummy.position.set(e.rx, 0.03, e.rz); dummy.rotation.set(0, 0, 0); var r = d.r * (e.air ? 1.3 : 1.15); dummy.scale.set(r, 1, r); push(shadowO); }
    if (sel[e.id]) {
      var pulse = 1 + Math.sin(ts * 5.2 + sd * 6.28) * 0.045;
      var rr = ((d.k === 'bld' || d.k === 'mine') ? d.sz * 0.72 : d.r * 1.35 * sc) * pulse;
      dummy.position.set(e.rx, 0.055, e.rz); dummy.rotation.set(0, 0, 0); dummy.scale.set(rr, 1, rr);
      pushColor(selO, e.o === ui.me ? 0x40ff60 : e.o >= 8 ? 0xffe060 : (ui.ally(e.o) ? 0x40c0ff : 0xff4040));
      if (d.k === 'hero' && e.o === ui.me) {
        dummy.position.set(e.rx, 0.065, e.rz); dummy.scale.set(rr * 0.82, 1, rr * 0.82);
        pushColor(selO, 0xffe060);
      }
    }
    if (e.shield) {
      var shP = 1 + Math.sin(ts * 6.5) * 0.06;
      dummy.position.set(e.rx, entY(d) + 0.85, e.rz); dummy.rotation.set(0, ts * 1.5, 0); dummy.scale.set(1.25 * shP, 1.45 * shP, 1.25 * shP);
      pushColor(FX.dome, 0xffd258);
      dummy.position.set(e.rx, 0.1, e.rz); dummy.rotation.set(0, 0, 0); dummy.scale.set(1.35 * shP, 1, 1.35 * shP);
      pushColor(FX.ring, 0xffe278);
    }
    if (d.k === 'hero' && !e.dim) {
      var aCol = e.k === 'hpa' ? 0xffd85c : e.k === 'hso' ? 0x6cd8ff : e.k === 'hrg' ? 0x68f090 : e.k === 'obm' ? 0xff6838 : e.k === 'osh' ? 0x58f080 : 0xc068ff;
      var aPul = 0.96 + Math.sin(ts * 3.4 + sd * 6.28) * 0.09;
      dummy.position.set(e.rx, 0.075, e.rz); dummy.rotation.set(0, 0, 0); dummy.scale.set(0.95 * aPul, 1, 0.95 * aPul);
      pushColor(FX.ring, aCol);
      if (gfxLevel !== 'low' && !isSoftwareGl && Math.abs(e.rx - R3.cam.tx) < 36 && Math.abs(e.rz - R3.cam.tz) < 36) {
        e.auraT = (e.auraT != null ? e.auraT : Math.random() * 0.9) - dt;
        if (e.auraT <= 0) {
          e.auraT = 0.55 + Math.random() * 0.35;
          var aa = Math.random() * 6.2831;
          R3.burst(e.rx + Math.cos(aa) * 0.58, 0.18, e.rz + Math.sin(aa) * 0.58, aCol, 1, 0.72, 1.25, 0.25, { sprite: true, grav: -0.35, s: 0.22, sv: 0.08 });
        }
      }
    }
    if (isU && !e.air && e.anim === 1 && !e.dim && gfxLevel !== 'low' && !isSoftwareGl && Math.abs(e.rx - R3.cam.tx) < 32 && Math.abs(e.rz - R3.cam.tz) < 32) {
      var heavy = e.k === 'hkn' || e.k === 'owr' || e.k === 'hca' || e.k === 'oca' || e.k === 'nog' || e.k === 'ngo';
      e.dstT = (e.dstT != null ? e.dstT : Math.random() * 0.5) - dt;
      if (e.dstT <= 0) {
        e.dstT = heavy ? 0.26 + Math.random() * 0.16 : 0.45 + Math.random() * 0.28;
        var th = R3.theme, dc = th && th.ambMode === 'snow' ? 0xdde8f2 : th && th.ambMode === 'ember' ? 0x62564e : th && th.fog === 0xdab888 ? 0xcfa978 : 0x9c8868;
        R3.smoke(e.rx - Math.sin(e.rf) * 0.35, 0.12, e.rz - Math.cos(e.rf) * 0.35, dc, 1, heavy ? 0.68 : 0.5, heavy ? 0.38 : 0.22);
      }
    }
  });
  // muertes
  for (var i = dying.length - 1; i >= 0; i--) {
    var m = dying[i]; m.t += dt; var dur = m.bld ? 1.6 : 1.4; if (m.t > dur) { dying.splice(i, 1); continue; }
    var k = m.t / dur, mu = !m.bld, ob = inst(m.k + '_' + m.o, geoFor(m.k, m.o), mu ? matA : matV, mu);
    if (m.bld) { dummy.position.set(m.x, -k * 2.5, m.z); dummy.rotation.set(Math.sin(m.t * 30) * 0.02, 0, 0); dummy.scale.set(1, 1 - k * 0.5, 1); }
    else if (m.air || m.y > 0) { dummy.position.set(m.x + Math.sin(m.f) * k * 0.6, Math.max(0, 3.4 - k * k * 6), m.z + Math.cos(m.f) * k * 0.6); dummy.rotation.set(k * 1.3, m.f, k * 7 * m.sgn, 'YXZ'); dummy.scale.set(1, 1, 1); }
    else {
      var fk = Math.min(1, k * 2.6), ez = 1 - (1 - fk) * (1 - fk), ax = 0, az = 0;
      if (m.mnt) az = m.sgn * 1.45 * ez; else if (m.dir === 0) ax = -1.45 * ez; else if (m.dir === 1) az = m.sgn * 1.45 * ez; else ax = 1.45 * ez;
      var kb = m.dir === 0 && !m.mnt ? -ez * 0.35 : 0;
      dummy.position.set(m.x + Math.sin(m.f) * kb, -Math.max(0, k - 0.5) * 1.2, m.z + Math.cos(m.f) * kb); dummy.rotation.set(ax, m.f, az, 'YXZ'); dummy.scale.set(1, 1, 1);
    }
    var di = push(ob); if (mu) setAnim(ob, di, 0, 0, 0, styOf(m.k));
  }
  // proyectiles con estelas
  for (i = projs.length - 1; i >= 0; i--) {
    var p = projs[i]; p.t += dt; var q = p.t / p.d;
    if (q >= 1) {
      projs.splice(i, 1);
      if (p.k === 'magic') {
        R3.burst(p.x1, p.y1, p.z1, 0xd888ff, 7, 0.42, 1.3, 1.8, { sprite: true, s: 0.34 });
        R3.ring(p.x1, p.z1, 0xc070ff, 1.3, 0.34);
      } else if (p.k === 'water') {
        R3.burst(p.x1, p.y1, p.z1, 0x62ccff, 7, 0.4, 1.6, 1.8, { sprite: true, s: 0.32 });
        R3.burst(p.x1, p.y1, p.z1, 0xe8f8ff, 3, 0.32, 1.9, 1.2, { sprite: true, s: 0.22 });
        R3.ring(p.x1, p.z1, 0x70d0ff, 1.1, 0.32);
      } else if (p.k === 'axe' || p.k === 'hammer') {
        R3.burst(p.x1, p.y1, p.z1, p.k === 'hammer' ? 0xffe068 : 0xd8e0ec, 5, 0.32, 1.4, 1.6, { sprite: true, s: 0.26 });
        R3.ring(p.x1, p.z1, p.k === 'hammer' ? 0xffd058 : 0xc0cad8, 0.85, 0.22);
      } else if (p.k === 'bolt' || p.k === 'spear') {
        R3.burst(p.x1, p.y1, p.z1, 0xd4b484, 3, 0.24, 1.0, 1.1, { sprite: false, s: 0.14 });
        R3.burst(p.x1, p.y1, p.z1, 0xfff0cc, 2, 0.2, 0.9, 0.9, { sprite: true, s: 0.18 });
      } else if (p.k === 'rock') {
        R3.burst(p.x1, 0.3, p.z1, 0x8a7a64, 14, 0.9, 2.8, 3.4);
        R3.smoke(p.x1, 0.45, p.z1, 0x625a50, 7, 1.15, 1.8);
        R3.burst(p.x1, 0.35, p.z1, 0xff9a38, 6, 0.45, 2.2, 2.4, { sprite: true, s: 0.36 });
        R3.ring(p.x1, p.z1, 0xd8be8c, 2.8, 0.48);
        R3.shake(0.22, 0.28, p.x1, p.z1);
      }
      continue;
    }
    var px = p.x0 + (p.x1 - p.x0) * q, pz = p.z0 + (p.z1 - p.z0) * q, py = p.y0 + (p.y1 - p.y0) * q + Math.sin(q * Math.PI) * (p.k === 'rock' ? Math.min(5.5, Math.hypot(p.x1 - p.x0, p.z1 - p.z0) * 0.42) : Math.min(2, Math.hypot(p.x1 - p.x0, p.z1 - p.z0) * 0.12));
    var ang = Math.atan2(p.x1 - p.x0, p.z1 - p.z0);
    p.tr = (p.tr || 0) - dt;
    if (p.tr <= 0 && !isSoftwareGl) {
      if (p.k === 'rock') { p.tr = 0.045; R3.smoke(px, py, pz, 0x6b6258, 1, 0.55, 0.15); R3.burst(px, py, pz, 0xff9a38, 1, 0.25, 0.3, 0.2, { sprite: true, s: 0.32 }); }
      else if (p.k === 'magic' || p.k === 'water') { p.tr = 0.04; R3.burst(px, py, pz, PCOL[p.k], 1, 0.28, 0.15, 0.12, { sprite: true, grav: 0, s: 0.26 }); }
      else if (p.k === 'spear' || p.k === 'hammer') { p.tr = 0.055; R3.burst(px, py, pz, p.k === 'hammer' ? 0xffe070 : 0xd8cdb8, 1, 0.2, 0.1, 0.1, { sprite: true, grav: 0, s: 0.16 }); }
    }
    dummy.position.set(px, py, pz);
    if (p.k === 'magic' || p.k === 'water') {
      dummy.rotation.set(0, 0, 0); dummy.scale.set(.32, .32, .32); pushColor(FX.glow, PCOL[p.k]);
      dummy.lookAt(camera.position); dummy.scale.set(.72, .72, .72); pushColor(FX.sprite, PCOL[p.k]);
    } else if (p.k === 'rock') {
      dummy.rotation.set(ts * 6, ts * 4, 0); dummy.scale.set(.44, .44, .44); pushColor(FX.bolt, PCOL.rock);
    } else {
      dummy.rotation.set(p.k === 'axe' || p.k === 'hammer' ? ts * 20 : -0.3 + q * 0.6, ang, 0, 'YXZ');
      dummy.scale.set(p.k === 'axe' || p.k === 'hammer' ? .22 : .06, p.k === 'axe' || p.k === 'hammer' ? .22 : .06, p.k === 'spear' ? .82 : p.k === 'bolt' ? .48 : .22);
      pushColor(FX.bolt, PCOL[p.k]);
    }
  }
  // rayos (doble capa: núcleo brillante + halo exterior)
  for (i = zaps.length - 1; i >= 0; i--) {
    var zp = zaps[i]; zp.t += dt; if (zp.t > 0.35) { zaps.splice(i, 1); continue; }
    var f = 1 - zp.t / 0.35, a = zp.a, b = zp.b, segs = 5, last = a;
    for (var s = 1; s <= segs; s++) {
      var nx = a[0] + (b[0] - a[0]) * s / segs + (s < segs ? (Math.random() - .5) * .65 : 0), ny = a[1] + (b[1] - a[1]) * s / segs + (s < segs ? (Math.random() - .5) * .55 : 0), nz = a[2] + (b[2] - a[2]) * s / segs + (s < segs ? (Math.random() - .5) * .65 : 0);
      var dx = nx - last[0], dy = ny - last[1], dz = nz - last[2], len = Math.sqrt(dx * dx + dy * dy + dz * dz);
      dummy.position.set((nx + last[0]) / 2, (ny + last[1]) / 2, (nz + last[2]) / 2); dummy.lookAt(nx, ny, nz);
      dummy.scale.set(.18 * f, .18 * f, len); tmpC.set(zp.c).multiplyScalar(f * 0.7); var ix = push(FX.zap); FX.zap.mesh.setColorAt(ix, tmpC);
      dummy.scale.set(.07, .07, len); tmpC.set(0xffffff).multiplyScalar(f); var ix2 = push(FX.zap); FX.zap.mesh.setColorAt(ix2, tmpC);
      last = [nx, ny, nz];
    }
  }
  // partículas (brillo, humo, anillos y pilares de luz)
  for (i = particles.length - 1; i >= 0; i--) {
    var pa = particles[i]; pa.t += dt; if (pa.t >= pa.life) { particles.splice(i, 1); continue; }
    var prog = pa.t / pa.life, fk = 1 - prog;
    if (pa.ring) {
      var rs = pa.sh ? pa.s * (1 - 0.72 * prog) : pa.s * (0.18 + 0.82 * Math.sqrt(prog));
      dummy.position.set(pa.x, pa.y, pa.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(rs, 1, rs);
      tmpC.set(pa.c).multiplyScalar(fk); var ri = push(FX.ring); FX.ring.mesh.setColorAt(ri, tmpC); continue;
    }
    if (pa.pillar) {
      var pr = pa.r * (1 + prog * 0.35), ph = pa.h * (0.75 + prog * 0.45);
      dummy.position.set(pa.x, pa.y, pa.z); dummy.rotation.set(0, ts * 2, 0); dummy.scale.set(pr, ph, pr);
      tmpC.set(pa.c).multiplyScalar(fk * fk); var pli = push(FX.pillar); FX.pillar.mesh.setColorAt(pli, tmpC); continue;
    }
    pa.vy -= dt * pa.grav; pa.x += pa.vx * dt; pa.y += pa.vy * dt; pa.z += pa.vz * dt;
    if (pa.y < 0.05) { pa.y = 0.05; pa.vy = pa.grav > 0 ? Math.abs(pa.vy) * 0.25 : 0; }
    dummy.position.set(pa.x, pa.y, pa.z);
    var ss = pa.s * (1 + pa.grow * prog) * (pa.kind === 'smoke' ? (0.65 + 0.35 * fk) : (0.45 + 0.55 * fk));
    dummy.scale.set(ss, ss, ss);
    if (pa.kind === 'smoke') {
      dummy.rotation.set(0, 0, 0);
      tmpC.set(pa.c).multiplyScalar(0.5 + 0.5 * fk);
      var si = push(FX.smoke); FX.smoke.mesh.setColorAt(si, tmpC);
    } else if (pa.kind === 'sprite') {
      dummy.lookAt(camera.position);
      dummy.scale.set(ss * 1.65, ss * 1.65, 1);
      tmpC.set(pa.c).multiplyScalar(fk);
      var spi = push(FX.sprite); FX.sprite.mesh.setColorAt(spi, tmpC);
    } else {
      dummy.rotation.set(0, 0, 0);
      tmpC.set(pa.c).multiplyScalar(fk);
      var pi = push(FX.glow); FX.glow.mesh.setColorAt(pi, tmpC);
    }
  }
  endInst();
  // Keep dynamic shadow frustum tight and grid-snapped around active camera target
  if (sunLight && sunLight.castShadow) {
    var stx = Math.round(R3.cam.tx * 2) * 0.5, stz = Math.round(R3.cam.tz * 2) * 0.5;
    sunLight.target.position.set(stx, 0, stz);
    sunLight.position.set(stx - 32, 62, stz + 28);
    sunLight.target.updateMatrixWorld();
  }
  // Animate ambient biome particles around camera view
  if (ambMesh && ambData.length && R3.theme) {
    var mode = R3.theme.ambMode, ambLim = ambMesh.count || ambData.length;
    for (var ai = 0; ai < ambLim; ai++) {
      var ad = ambData[ai], at2 = ts * ad.sp + ad.ph;
      var ax = R3.cam.tx + ad.ox + Math.sin(at2 * 0.7) * 2.2;
      var az = R3.cam.tz + ad.oz + Math.cos(at2 * 0.55) * 2.0;
      var ay;
      if (mode === 'snow' || mode === 'leaf') ay = 14 - ((ts * (mode === 'snow' ? 2.1 : 1.4) + ad.ph * 2.2) % 13.5);
      else if (mode === 'ember') ay = 0.4 + ((ts * 2.4 + ad.ph * 2.3) % 11.5);
      else ay = 0.8 + ((ad.oy + Math.sin(at2) * 1.4) % 9);
      dummy.position.set(ax, ay, az);
      dummy.rotation.set(mode === 'leaf' ? at2 * 1.8 : 0, at2, mode === 'leaf' ? Math.sin(at2 * 2) * 0.8 : 0);
      var asc = ad.sc * (mode === 'float' ? (0.7 + 0.4 * Math.sin(at2 * 2.3)) : 1);
      dummy.scale.set(asc, asc, asc);
      dummy.updateMatrix();
      ambMesh.setMatrixAt(ai, dummy.matrix);
    }
    ambMesh.instanceMatrix.needsUpdate = true;
  }
  // fantasma de construcción y bandera de reunión
  if (ui.ghost) { var gg = ui.ghost; ghost.visible = true; ghost.position.set(gg.gx + gg.sz / 2, 0.6, gg.gz + gg.sz / 2); ghost.scale.set(gg.sz, 1.2, gg.sz); ghost.material.color.set(gg.ok ? 0x40ff60 : 0xff4040); }
  else ghost.visible = false;
  if (ui.rally) { rallyFlag.visible = true; rallyFlag.position.set(ui.rally[0], 0, ui.rally[1]); rallyFlag.flag.material.color.set(D.COLORS[ui.me] || 0xffffff); rallyFlag.flag.rotation.y = Math.sin(ts * 4.5) * 0.22; } else rallyFlag.visible = false;
  renderer.render(scene, camera);
};
R3.isSoftwareGl = isSoftwareGl;
R3.clearFx = function () { particles = []; projs = []; zaps = []; dying = []; };

/* ---------------- galería 3D / plataforma giratoria ---------------- */
var showScene = null, showCam = null, showGroup = null, showFloor = null, showPed = null;
var showGeoCache = {}, showEntries = [], showSig = '', showRay = new T.Raycaster(), showV2 = new T.Vector2();
function ensureShow() {
  if (showScene) return;
  showScene = new T.Scene();
  showCam = new T.PerspectiveCamera(36, 1, 0.2, 220);
  var hemi = new T.HemisphereLight(0xfff1d6, 0x3b2c1e, 0.88);
  showScene.add(hemi);
  var key = new T.DirectionalLight(0xffe7bf, 1.05);
  key.position.set(14, 24, 18);
  showScene.add(key);
  var rim = new T.DirectionalLight(0x9ec6ff, 0.45);
  rim.position.set(-16, 12, -14);
  showScene.add(rim);
  var fill = new T.DirectionalLight(0xf2a85c, 0.3);
  fill.position.set(0, 6, -18);
  showScene.add(fill);
  showGroup = new T.Group();
  showScene.add(showGroup);
  // Suelo tenue de plaza para la vista de todos los modelos
  var fGeo = new T.CircleGeometry(1, 48);
  var fMat = new T.MeshLambertMaterial({ color: 0x261d15 });
  showFloor = new T.Mesh(fGeo, fMat);
  showFloor.rotation.x = -Math.PI / 2;
  showFloor.position.y = -0.02;
  showScene.add(showFloor);
}
function showGeo(k, owner) {
  var id = k + '_' + owner;
  if (showGeoCache[id]) return showGeoCache[id];
  if (!MODELS[k]) return null;
  var col = owner < 8 ? D.COLORS[owner] : owner === 9 ? 0x9a5a34 : 0x888888;
  var g = merge(MODELS[k](), col);
  g.computeBoundingBox();
  showGeoCache[id] = g;
  return g;
}
function makePedestal(rad, ornate) {
  var grp = new T.Group();
  var h1 = ornate ? 0.24 : 0.16, h2 = ornate ? 0.14 : 0.1;
  var base = new T.Mesh(new T.CylinderGeometry(rad * 1.04, rad * 1.14, h1, 10), new T.MeshLambertMaterial({ color: 0x3b322b }));
  base.position.y = h1 * 0.5;
  grp.add(base);
  var top = new T.Mesh(new T.CylinderGeometry(rad * 0.94, rad * 1.0, h2, 10), new T.MeshLambertMaterial({ color: 0x56483b }));
  top.position.y = h1 + h2 * 0.5;
  grp.add(top);
  var ringG = new T.TorusGeometry(rad * 0.96, ornate ? 0.045 : 0.032, 8, 28);
  var ringM = new T.MeshBasicMaterial({ color: ornate ? 0xd9ab52 : 0xa88242 });
  var rg = new T.Mesh(ringG, ringM);
  rg.rotation.x = Math.PI / 2;
  rg.position.y = h1 + h2 - 0.01;
  grp.add(rg);
  grp.userData.topY = h1 + h2;
  return grp;
}
function clearShowGroup() {
  if (!showGroup) return;
  while (showGroup.children.length) {
    var ch = showGroup.children.pop();
    ch.traverse(function (o) {
      if (o.isMesh && !o.isInstancedMesh && o.geometry && o.geometry.dispose) o.geometry.dispose();
    });
  }
  showEntries = [];
  showPed = null;
}
function buildShowEntry(k, owner, span, isBld, rad, ornate) {
  var g = showGeo(k, owner);
  if (!g) return null;
  var bb = g.boundingBox;
  var sx = bb.max.x - bb.min.x, sy = bb.max.y - bb.min.y, sz = bb.max.z - bb.min.z;
  var maxD = Math.max(0.25, sx, sy, sz);
  var fit = span / maxD;
  var cx = (bb.min.x + bb.max.x) * 0.5, cz = (bb.min.z + bb.max.z) * 0.5;
  var isU = !isBld;
  var mat = isU ? matA : matV;
  var aa = null;
  if (isU) {
    aa = new T.InstancedBufferAttribute(new Float32Array(4), 4);
    aa.setUsage(T.DynamicDrawUsage);
    g.setAttribute('aAnim', aa);
  }
  var m = new T.InstancedMesh(g, mat, 1);
  m.frustumCulled = false;
  m.setColorAt(0, tmpC.setRGB(1, 1, 1));
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  // Matriz interna para centrar sobre el eje Y y apoyar en el pedestal
  var inner = new T.Group();
  var matObj = new T.Matrix4();
  matObj.makeScale(fit, fit, fit);
  var offY = -bb.min.y * fit;
  matObj.setPosition(-cx * fit, offY, -cz * fit);
  m.setMatrixAt(0, matObj);
  m.instanceMatrix.needsUpdate = true;
  inner.add(m);
  var ped = makePedestal(rad, ornate);
  inner.position.y = ped.userData.topY;
  var hitH = Math.max(1.2, sy * fit + 0.35);
  var hitGeo = new T.CylinderGeometry(rad * 0.95, rad * 0.95, hitH, 8);
  var hitMat = new T.MeshBasicMaterial({ visible: false });
  var hitM = new T.Mesh(hitGeo, hitMat);
  hitM.position.y = ped.userData.topY + hitH * 0.5 - 0.15;
  var root = new T.Group();
  root.add(ped);
  root.add(inner);
  root.add(hitM);
  root.userData.key = k;
  return { k: k, owner: owner, isU: isU, root: root, spin: inner, mesh: m, aa: aa, sty: isU ? styOf(k) : 0, h: sy * fit, r: rad, pickObj: hitM };
}
R3.hasModel = function (k) { return !!MODELS[k]; };
R3.clearShowcase = function () { clearShowGroup(); showSig = ''; };
R3.showcaseLabels = function (w, h) {
  if (!showCam || !showEntries.length) return [];
  var out = [], p = new T.Vector3();
  for (var i = 0; i < showEntries.length; i++) {
    var e = showEntries[i];
    p.set(e.root.position.x, 0.08, e.root.position.z + e.r * 1.15);
    p.project(showCam);
    if (p.z < 1 && p.z > -1) out.push({ k: e.k, x: (p.x + 1) * 0.5 * w, y: (1 - p.y) * 0.5 * h });
  }
  return out;
};
R3.pickShowcase = function (nx, ny) {
  if (!showScene || !showCam || !showEntries.length) return null;
  showV2.set(nx * 2 - 1, -(ny * 2 - 1));
  showRay.setFromCamera(showV2, showCam);
  var objs = [];
  for (var i = 0; i < showEntries.length; i++) objs.push(showEntries[i].pickObj);
  var hits = showRay.intersectObjects(objs, false);
  if (!hits.length) return null;
  var o = hits[0].object;
  while (o && o.parent && o.userData.key == null) o = o.parent;
  return o && o.userData.key ? o.userData.key : null;
};
R3.renderShowcase = function (opts, now, dt) {
  ensureShow();
  var items = opts.items || [];
  var mode = opts.mode || 'single';
  var owner = opts.owner != null ? opts.owner : 0;
  var sig = mode + '|' + owner + '|' + items.map(function (it) { return it.k + (it.o != null ? ':' + it.o : ''); }).join(',');
  if (sig !== showSig) {
    showSig = sig;
    clearShowGroup();
    if (mode === 'single' && items.length) {
      var it0 = items[0];
      var en = buildShowEntry(it0.k, it0.o != null ? it0.o : owner, it0.span || 2.8, !!it0.bld, 1.85, true);
      if (en) {
        showGroup.add(en.root);
        showEntries.push(en);
        showFloor.visible = false;
      }
    } else if (mode === 'grid' && items.length) {
      var count = items.length;
      var cols = Math.max(1, Math.ceil(Math.sqrt(count * 1.25)));
      var rows = Math.ceil(count / cols);
      var gap = 3.5;
      var ox = (cols - 1) * gap * 0.5, oz = (rows - 1) * gap * 0.5;
      for (var i = 0; i < count; i++) {
        var it = items[i], c = i % cols, r = Math.floor(i / cols);
        var e = buildShowEntry(it.k, it.o != null ? it.o : owner, it.bld ? 2.45 : 2.1, !!it.bld, 1.28, false);
        if (!e) continue;
        e.root.position.set(c * gap - ox, 0, r * gap - oz);
        e.phase = i * 0.42;
        showGroup.add(e.root);
        showEntries.push(e);
      }
      var fRad = Math.max(cols, rows) * gap * 0.72 + 4;
      showFloor.scale.set(fRad, fRad, 1);
      showFloor.visible = true;
    }
  }
  // Animar tiempo del shader y giro sobre su propio eje Y
  R3.uTime.value = (now / 1000) % 10000;
  var ts = now / 1000, animSt = opts.anim || 0;
  for (var ei = 0; ei < showEntries.length; ei++) {
    var ent = showEntries[ei];
    if (mode === 'single') {
      ent.spin.rotation.y = opts.rotY || 0;
    } else {
      ent.spin.rotation.y = (opts.rotY || 0) + (ent.phase || 0);
    }
    if (ent.isU && ent.aa) {
      var st = mode === 'single' ? animSt : 0;
      var at = st === 2 ? (ts % 1.05) : st === 5 ? 0 : 0;
      ent.aa.array[0] = st;
      ent.aa.array[1] = at;
      ent.aa.array[2] = (ei * 0.618) % 1;
      ent.aa.array[3] = ent.sty;
      ent.aa.needsUpdate = true;
    }
  }
  // Cámara y viewport
  var vp = opts.viewport || { x: 0, y: 0, w: gfxW, h: gfxH };
  var aspect = Math.max(0.2, vp.w / Math.max(1, vp.h));
  showCam.aspect = aspect;
  showCam.updateProjectionMatrix();
  var yaw = opts.camYaw || 0, pitch = opts.camPitch != null ? opts.camPitch : (mode === 'grid' ? 0.62 : 0.34);
  var dist = opts.dist || (mode === 'grid' ? Math.max(11, Math.sqrt(Math.max(1, items.length)) * 4.4) : 6.2);
  var tgtY = mode === 'grid' ? 0.7 : 1.45;
  var panX = opts.panX || 0, panZ = opts.panZ || 0;
  var cp = Math.cos(pitch), sp = Math.sin(pitch);
  showCam.position.set(panX + Math.sin(yaw) * dist * cp, tgtY + dist * sp, panZ + Math.cos(yaw) * dist * cp);
  showCam.lookAt(panX, tgtY, panZ);
  var prevAuto = renderer.autoClear;
  var prevBg = showScene.background;
  if (opts.overlay) {
    renderer.autoClear = false;
    renderer.setScissorTest(true);
    renderer.setViewport(vp.x, vp.y, vp.w, vp.h);
    renderer.setScissor(vp.x, vp.y, vp.w, vp.h);
    renderer.clearDepth();
    showScene.background = null;
    renderer.render(showScene, showCam);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, gfxW, gfxH);
    renderer.autoClear = prevAuto;
  } else {
    showScene.background = new T.Color(opts.bg != null ? opts.bg : 0x1a130e);
    renderer.autoClear = true;
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, gfxW, gfxH);
    renderer.render(showScene, showCam);
  }
  showScene.background = prevBg;
};
})();
