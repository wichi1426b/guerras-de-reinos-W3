require('./public/data.js'); require('./public/sim.js');
const D=globalThis.D, SIM=globalThis.SIM, N=D.N;
function conn(M){ // BFS over ground-free cells from start0
  const g=M.g, seen=new Uint8Array(N*N), q=[]; const s=M.starts[0]; const st=(s.z+3)*N+s.x; q.push(st); seen[st]=1;
  while(q.length){const c=q.pop(),x=c%N,z=(c/N)|0;[[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dz])=>{const nx=x+dx,nz=z+dz;if(nx<0||nz<0||nx>=N||nz>=N)return;const n=nz*N+nx;if(seen[n]||g[n]!==0)return;seen[n]=1;q.push(n);});}
  const bad=[]; M.starts.forEach((s,i)=>{ if(!seen[(s.z+3)*N+s.x]) bad.push('start'+i); });
  M.mines.forEach((m,i)=>{ const c=(m.gz+3)*N+m.gx+1, c2=(m.gz-1)*N+m.gx+1; if(!seen[c]&&!seen[c2]&&!seen[(m.gz+1)*N+m.gx-1]&&!seen[(m.gz+1)*N+m.gx+3]) bad.push('mine'+i); });
  return bad;
}
const diffs=['e','n','d'];
for(let map=0;map<D.MAPS.length;map++){
  const M=SIM.genMap(map); console.log('map',map,D.MAPS[map].name,'trees',M.trees.length,'unreachable:',conn(M));
  const players=[]; for(let s=0;s<8;s++) players.push({team:s<4?0:1,race:s%2?'o':'h',ai:diffs[(s+map)%3],name:'P'+s});
  const sim=new SIM.Sim({map,players,seed:42+map}); let errs=0; sim.onError=e=>{errs++; if(errs<4) console.log('ERR',e.stack);};
  let maxT=0,tot=0,ticks=0, bad=0, stuckWorkers=0;
  for(let i=0;i<18000 && !sim.over();i++){
    const t0=process.hrtime.bigint(); sim.step(); const dt=Number(process.hrtime.bigint()-t0)/1e6; tot+=dt; ticks++; if(dt>maxT&&i>10)maxT=dt;
    if(i%50===0){ sim.snapshot(); sim.takeFx(); for(let s=0;s<8;s++) JSON.stringify(sim.pstate(s));
      sim.P.forEach(p=>{ if(p&&(p.gold<0||p.wood<0||isNaN(p.gold))) bad++; });
      sim.ents.forEach(e=>{ if(isNaN(e.x)||isNaN(e.z)||isNaN(e.hp)) bad++; if(e.d.k!=='bld'&&e.d.k!=='mine'&&!e.air&&!e.hidden){ const c=Math.floor(e.z)*N+Math.floor(e.x); if(sim.M.g[c]!==0) bad++; } });
    }
    if(i%3000===0){ const P=sim.P; console.log(' t='+Math.round(sim.time())+'s ents='+sim.ents.length, P.map(p=>p?(p.defeated?'X':p.gold+'/'+p.wood+' f'+p.fu+'/'+p.fc+' w'+p.aiS.wave):'').join(' | ')); }
  }
  const P=sim.P; const idle=sim.ents.filter(e=>e.d.cls==='worker'&&!e.order).length;
  console.log(' end t='+Math.round(sim.time())+' over=',JSON.stringify(sim.over()),'errs',errs,'bad',bad,'avg ms',(tot/ticks).toFixed(2),'max ms',maxT.toFixed(1),'idleWorkers',idle);
  console.log(' stats', P.map(p=>p&&JSON.stringify(p.st)).join(' '));
  console.log(' heroes', P.map(p=>p&&p.heroes.map(h=>h.k+':'+h.hero.lv).join(',')).join(' | '));
  console.log(' snap bytes', sim.snapshot().length, 'ups', P.map(p=>p&&p.up.melee+''+p.up.ranged+p.up.armor).join(','));
  const kinds={}; sim.ents.forEach(e=>{kinds[e.k]=(kinds[e.k]||0)+1}); console.log(' alive', JSON.stringify(kinds));
}
