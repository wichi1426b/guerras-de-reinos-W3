require('./public/data.js'); require('./public/sim.js');
const D=globalThis.D, SIM=globalThis.SIM;
let errs=0;
for(let run=0;run<6;run++){
 const players=[{team:0,race:run%2?'o':'h'},{team:0,race:'h',ai:'n'},null,null,{team:1,race:'o',ai:'d'},{team:1,race:run%2?'h':'o'},null,null];
 const sim=new SIM.Sim({map:run%3,players,seed:run}); sim.onError=e=>{errs++; if(errs<5)console.log(e.stack)};
 const R=SIM.RNG(run+7); const pick=a=>a[Math.floor(R()*a.length)];
 const cmds=['move','amove','stop','hold','attack','smart','build','train','research','cancel','cancelbuild','rally','cast','buy','use','revive','bogus','patrol','repair','stance'];
 for(let i=0;i<9000 && !sim.over();i++){
  sim.step();
  if(i%5===0) for(const s of [0,5]){
    const mine=sim.ents.filter(e=>e.o===s), any=sim.ents;
    if(!mine.length) continue;
    const c={c:pick(cmds), ids:[pick(mine).id,pick(mine).id, 99999], x:R()*140-6, z:R()*140-6, t:R()<0.5?pick(any).id:undefined,
      tree:R()<0.3?Math.floor(R()*3000):undefined, b:pick(D.TYPES), gx:Math.floor(R()*128), gz:Math.floor(R()*128), id:pick(mine).id,
      u:pick(D.TYPES), r:pick(['melee','ranged','armor','x']), i:Math.floor(R()*7)-1, a:pick(Object.keys(D.AB)), it:pick(D.ITKEYS.concat(['zz'])), h:pick(any).id, drop:R()<0.3, q:R()<0.4?1:0, s:Math.floor(R()*4)-0.0};
    if(R()<0.05) c.x=NaN; if(R()<0.03) c.ids='x';
    sim.command(s,c);
    // give money occasionally to exercise paths
    if(i%400===0){ sim.P[s].gold+=800; sim.P[s].wood+=400; }
  }
  if(i%100===0){ sim.ents.forEach(e=>{ if(!isFinite(e.x)||!isFinite(e.z)||!isFinite(e.hp)){errs++; console.log('NaN',e.k,e.order)} }); sim.P.forEach(p=>{if(p&&(p.gold<0||p.wood<0)){errs++;console.log('neg',p.slot,p.gold,p.wood)}}); }
 }
 console.log('run',run,'t',Math.round(sim.time()),'over',JSON.stringify(sim.over()),'ents',sim.ents.length);
}
console.log('errors',errs);
