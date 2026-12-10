require('../src/sim.js');const S=Sim;const D=S.DEFS;
function run(seed,style,verbose){
 const st = S.create(seed,process.env.MAP); S.settle(st);const lv=t=>S.levels(st,t),cnt=t=>S.count(st,t);const rush=style==='rush';
 const geo=(type,t)=>{const c=S.canPlace(st,type,t);return c.ok||/^Need \d/.test(c.why||'')};
 const score=(type,t)=>{let v=S.effect(st,type,t,1).val*(type==='habitat'?0.05:1)+t.elev*0.01;for(const r of S.ripple(st,type,t,1))v+=Math.max(-100,Math.min(100,r.pct))*0.002;
   if(!['mine','pit','umine','turbine','burner'].includes(type)&&t.terrain==='hill')v-=0.5;if(type==='mine')v+=t.ore/2000+(t.feat==='vein'?5:0);if(t.terrain==='forest')v-=0.6;if(S.floodLevel(t)-st.sea<0.8)v-=3;return v};
 const best=(type)=>{let bt=null,bv=-1e9;for(const t of st.list){if(!S.canPlace(st,type,t).ok)continue;if(D[type].need&&!st.tech.grid&&S.effect(st,type,t,1).unplugged)continue;const v=score(type,t);if(v>bv){bv=v;bt=t}}return bt};
 const powerFor=(type)=>{ // put a source where sites of this type could then stand
   const srcs=['wheel'].concat(st.tech.wind&&st.tech.electronics&&cnt('turbine')<3?['turbine']:[],st.tech.steam&&(st.res.fuel>15||cnt('kiln')||cnt('pit'))&&cnt('burner')<(rush?3:2)&&!st.bld.some(x=>x.type==='burner'&&x.status!=='ok')?['burner']:[]);
   let bt=null,bs=null,bv=0;for(const src of srcs)for(const t of st.list){if(!S.canPlace(st,src,t).ok)continue;let v=0;for(const n of S.nbrs(st,t)){if(!n)continue;if(!n.b&&geo(type,n))v+=1+(type==='mine'&&n.feat==='vein'?3:0);if(n.b&&n.b.status==='unplugged')v+=2}
     if(src==='wheel')v+=0.5;if(src==='turbine')v+=0.3;if(v>bv){bv=v;bt=t;bs=src}}
   return bt&&S.place(st,bs,bt)};
 const build=t=>{let x=best(t);if(!x&&D[t].need&&!st.tech.grid){if(st.bld.some(b=>false))return null;powerFor(t);x=best(t)}const b=x&&S.place(st,t,x);if(b&&D[t].modes&&t!=='farm'&&t!=='pasture'&&t!=='dock')S.setMode(st,b,rush&&t==='mine');return b};
 const up=t=>{const b=st.bld.filter(b=>b.type===t&&S.canUpgrade(st,b.tile).ok&&!((t==='mine'||t==='pit')&&b.tile.ore<60)).sort((a,b)=>a.level-b.level)[0];return b&&S.upgrade(st,b.tile)};
 const grow=t=>up(t)||build(t);
 const order=['carpentry','sawmill','charcoal','steam','mining','smelting','rotation','replant','construction','coalpower','electronics','forestry','boats','rationing','masonry','apartments','earthworks','biofuel','millwork','hydro','survey','automation','wind','training','rewild','medicine','arcology','fission','biotech','arc','tidal','windfarm','grid','fusion'];
 const marks={};const LABS=+process.env.LABS||4;const f0=st.stats.startForests;
 for(let i=0;i<60*(+process.env.MIN||120)*4&&!st.over;i++){
  S.tick(st,0.25);
  for(const e of st.events){if(e.type==='tip')marks['tip'+e.n]=(st.t/60).toFixed(0)}st.events.length=0;
  if(st.dilemma){const n=S.EVENTS[st.dilemma.id].options.length;S.resolveDilemma(st,n-1)}
  if(i%8)continue;
  if(!st.research){const PATH=rush?['charcoal','steam','mining','smelting','coalpower','electronics','sawmill','survey','fission','fusion']:['carpentry','sawmill','rotation','replant','charcoal','steam','mining','smelting','forestry','electronics','millwork','hydro','wind','biotech','windfarm','tidal','survey','coalpower','fission','fusion'];const nx=PATH.find(id=>!st.tech[id]);for(const id of PATH)if(S.startResearch(st,id))break;if(!st.research&&(!nx||st.res.know>S.TECH[nx].cost.know+60))for(const id of order)if(S.startResearch(st,id))break;}
  const net=k=>st.rates[k].made-st.rates[k].used;
  const wantPop=48;const forests=st.list.filter(S.liveForest).length;
  for(const b of st.bld)if(((b.type==='mine'||b.type==='pit')&&b.tile.ore<=0)||(b.type==='camp'&&b.status==='nothing')||(b.type==='umine'&&b.tile.ore<=0)){S.demolish(st,b);break}
  // forestry policy: the careful colony fells only while most of the forest still stands
  for(const b of st.bld)if(b.type==='camp')S.setMode(st,b,rush&&forests>f0*0.55&&st.res.timber<120);
  if(cnt('kiln'))S.setPriority(st,'kiln',st.res.fuel>140||st.res.timber<50?0:2);
  if(st.res.timber<30&&net('timber')<=0){if(st.res.timber>=10&&!cnt('camp'))build('camp');else{const w=st.list.find(t=>S.consumable(st,t)&&S.consumable(st,t).kind==='forest');if(w)S.consume(st,w)}} // empty hands: fell by hand, as a player would
  const unplugged=st.bld.find(b=>b.status==='unplugged');
  const short=st.bld.find(b=>b.status==='nopower');
  if(net('food')<0.06&&st.res.food<60+st.pop*2){const dk=best('dock');build('pasture')||(dk&&S.effect(st,'dock',dk,1).val>0.15&&S.place(st,'dock',dk))||grow('farm')}
  else if(st.house-st.pop<2&&st.house<wantPop+3)grow('habitat');
  else if(!cnt('lab'))build('lab');
  else if(unplugged&&(powerFor(unplugged.type)||(S.demolish(st,unplugged),true))){}
  else if(short&&(()=>{const src=S.nbrs(st,short.tile).filter(n=>n&&n.b&&S.SOURCES.includes(n.b.type)).map(n=>n.b).sort((a,b)=>a.level-b.level)[0];if(src&&S.upgrade(st,src.tile))return true;if(S.nbrs(st,short.tile).some(n=>n&&!n.b&&['wheel','burner','turbine'].some(s=>S.canPlace(st,s,n).ok)))return !!powerFor(short.type);return false})()){}
  else if(st.idle>=2||st.pop>=wantPop){
   const fuelNeed=st.tech.charcoal&&(net('fuel')<0.05&&st.res.fuel<120);
   const steps=[()=>lv('camp')<5&&(build('camp')||up('camp')),()=>lv('lab')<LABS&&grow('lab'),
    ()=>fuelNeed&&rush&&st.tech.mining&&lv('pit')<2&&(build('pit')||up('pit')),()=>fuelNeed&&lv('kiln')<1&&grow('kiln'),()=>fuelNeed&&st.tech.biofuel&&lv('still')<3&&grow('still'),
    ()=>st.tech.mining&&lv('mine')<3&&(build('mine')||up('mine')),()=>st.tech.smelting&&lv('smelter')<2&&grow('smelter'),
    ()=>st.tech.electronics&&lv('factory')<Math.min(3,st.bld.reduce((n,b)=>n+(b.type==='mine'&&b.tile.feat==='vein'?b.level:0),0))&&grow('factory'),()=>lv('lab')<LABS+3&&st.tech.smelting&&grow('lab'),
    ()=>cnt('storehouse')<2&&build('storehouse'),()=>lv('smelter')<3&&grow('smelter'),()=>lv('mine')<4&&grow('mine'),()=>lv('lab')<5&&grow('lab')];
   for(const f of steps)if(f())break;
  }
  if(st.full.timber&&lv('storehouse')<2)grow('storehouse');
  // build up the lines: refit the best site of each kind that research allows
  for(const [from,to] of [['habitat','apartments'],['apartments','arcology'],['camp','sawmill'],['sawmill','mill'],['plantation','grove'],['wheel','dam'],['turbine','windfarm'],['burner','coalplant'],['coalplant','nuclear'],['nuclear','fusion']]){
   if(!st.tech[D[to].tech])continue;if(to==='nuclear'&&!(cnt('umine')&&st.res.uranium>20))continue;if(to==='fusion'&&!(cnt('bore')&&st.res.helium>30))continue;if(!rush&&to==='coalplant'&&st.tech.hydro)continue;
   const b=st.bld.filter(b=>b.type===from).sort((a,c)=>c.level-a.level)[0];if(b&&S.place(st,to,b.tile))break}
  if(st.tech.forestry&&cnt('plantation')+cnt('grove')<(rush?1:4)&&st.idle>=1)build('plantation');
  if(st.tech.fission&&(cnt('coalplant')||cnt('nuclear'))&&lv('umine')<2)build('umine')||up('umine');
  if(st.tech.survey&&(cnt('nuclear')||cnt('fusion'))&&lv('bore')<2)build('bore')||up('bore');
  if(st.tech.tidal&&cnt('tidal')<2){const t=st.list.find(t=>S.canPlace(st,'tidal',t).ok);if(t)S.place(st,'tidal',t)}
  if(st.tech.replant&&st.res.timber>140){const t=st.list.find(t=>S.canPlant(st,t).ok&&t.elev>=3);if(t)S.plant(st,t)}
  if(st.prio.lab!==3)S.setPriority(st,'lab',3);
  if(verbose&&i%1200===0)console.log((st.t/60).toFixed(0)+'m W',st.warm.toFixed(0),st.warmRate.toFixed(1),'sea',st.sea.toFixed(1),'pop',st.pop+'/'+st.house,'mood',st.mood.toFixed(2),'| f',st.res.food|0,net('food').toFixed(2),'t',st.res.timber|0,net('timber').toFixed(2),'fu',st.res.fuel|0,net('fuel').toFixed(2),'o',st.res.ore|0,'s',st.res.steel|0,'e',st.res.elec|0,'he',st.res.helium|0,'u',st.res.uranium|0,'k',st.res.know|0,st.rates.know.made.toFixed(2),'| pw',st.power.used.toFixed(0)+'/'+st.power.supply.toFixed(0)+'/'+st.power.demand.toFixed(0),'idle',st.idle,'for',forests,Object.keys(st.tech).length+'T',st.bld.map(b=>b.type.slice(0,2)+b.level+(b.status==='ok'?'':'!'+b.status.slice(0,3))).join(' '));
 }
 const o=st.over,r=S.rating(st);return [seed,style,(st.t/60).toFixed(1)+'m',o?'LOST':'ALIVE',r.score,r.title,'peak',st.stats.peakPop,'['+r.advanced.join(',')+']','W',st.warm.toFixed(0),'sea',st.sea.toFixed(1),'forests',st.list.filter(S.liveForest).length+'/'+st.stats.startForests,JSON.stringify(marks)].join(' ');
}
const V=process.argv[2];
if(V==='rush'||V==='careful')console.log(run(+process.argv[3]||3,V,true));
else for(const s of (V?V.split(',').map(Number):[3,1,5]))for(const style of ['rush','careful'])console.log(run(s,style));
