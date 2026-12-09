export default async function(p){
  await p.click('#beginBtn');await p.waitForTimeout(600);
  await p.screenshot({path:'h1.png'});
  const r=await p.evaluate(()=>{const T=window.__tidefall,{st,S}=T;const out=[];
    for(const k of Object.keys(st.res))st.res[k]=280;st.res.know=900;
    out.push('hidden veins shown? '+st.list.filter(t=>S.knownFeat(st,t)==='vein').length);
    for(const id of Object.keys(S.TECH))st.tech[id]=true;delete st.tech.grid;
    st.events.push({type:'researched',id:'mining',unlocks:['Mine']});st.events.push({type:'researched',id:'survey',unlocks:['Deep bore']});
    const land=st.list.filter(t=>!t.flooded&&t.terrain!=='sea');
    const tryW=(id)=>{const t=land.find(t=>S.canWork(st,id,t).ok);out.push(id+' '+(t?S.work(st,id,t):'no tile'));return t};
    const m=tryW('marsh'),l=tryW('levee');tryW('fill');tryW('canal');tryW('level');tryW('plant');
    // a second wall with a site inside
    const hp=land.find(t=>S.knownFeat(st,t)==='helium');
    const src=S.nbrs(st,hp).find(n=>n&&S.canPlace(st,'burner',n).ok);out.push('burner '+!!(src&&S.place(st,'burner',src)));
    out.push('bore '+!!S.place(st,'bore',hp));
    const q=land.find(t=>S.canPlace(st,'quarry',t).ok);out.push('quarry '+!!S.place(st,'quarry',q));
    const c=S.nbrs(st,src).find(n=>n&&S.canPlace(st,'cryo',n).ok);out.push('cryo '+!!(c&&S.place(st,'cryo',c)));
    st.pop=30;
    return out.join(' | ')});
  console.log(r);
  await p.waitForTimeout(2500);await p.screenshot({path:'h2.png'});
  // force a decision with a marked tile
  console.log(await p.evaluate(()=>{const {st,S}=window.__tidefall;st.ev.count=3;st.warm=20;const t=S.EVENTS.wildfire.setup(st);st.dilemma={id:'wildfire',expires:st.t+50,ti:t.i};st.events.push({type:'decision',id:'wildfire',tile:t});return 'decision '+t.i}));
  await p.waitForTimeout(900);await p.screenshot({path:'h3.png'});
  await p.click('#card [data-o="0"]');await p.waitForTimeout(600);
  // raise the sea to see walls and marsh hold
  console.log(await p.evaluate(()=>{const {st,S}=window.__tidefall;st.warm=28;st.sea=1.9;return 'sea up; walls '+st.list.filter(t=>t.levee).length}));
  await p.waitForTimeout(2500);
  console.log(await p.evaluate(()=>{const {st,S}=window.__tidefall;return 'dry below sea: '+st.list.filter(t=>!t.flooded&&t.terrain!=='sea'&&st.sea>=S.groundLevel(t)).map(t=>t.terrain+(t.levee?'+wall':'')+t.elev).join(',')+' | he '+st.res.helium.toFixed(0)+' prop '+st.res.propellant.toFixed(0)+' status '+st.bld.map(b=>b.type+':'+b.status).join(' ')}));
  await p.screenshot({path:'h4.png'});
  await p.keyboard.press('r');await p.waitForTimeout(700);await p.screenshot({path:'h5.png'});await p.keyboard.press('Escape');
  await p.evaluate(()=>{const T=window.__tidefall;T.setTool('levee')});await p.waitForTimeout(500);await p.screenshot({path:'h6.png'});
  await p.evaluate(()=>window.__tidefall.save());await p.reload();await p.waitForTimeout(1200);
  console.log('after reload', await p.evaluate(()=>{const {st}=window.__tidefall;return [st.t|0,st.list.filter(t=>t.levee).length,st.list.filter(t=>t.terrain==='marsh').length]}));
}
