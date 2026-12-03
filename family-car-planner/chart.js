// Chart page: your cars plus any cars you add, on one bubble chart (price vs. MPG or gas cost). Tap a bubble for a photo, numbers and a live listings search.
(function(){
'use strict';
const A=window.APP;const {q,esc,money,howto,mkey,estPrice,ccURL,feURL,iihsURL,fuelYr,YEARS,SEARCH_MI,DEFAULT_ZIP}=A;
const $=s=>document.querySelector(s);
let LOOK=null,CATS=[],sel=null;const PHOTO={};
const COL={compact:'var(--s2)',threerow:'var(--s4)',minivan:'var(--s1)',commuter:'var(--s5)',trucks:'var(--s3)',mine:'var(--ink-3)'};
const colOf=c=>COL[c]||'var(--ink-3)';

async function load(){
  const CAT=await A.loadCatalog();
  if(!LOOK){LOOK=[...CAT.models];CATS=[...CAT.categories];
    for(const p of CAT.packs.filter(p=>p.file)){try{const d=await (await fetch(p.file)).json();LOOK.push(...d.models);d.categories.forEach(c=>{if(!CATS.find(x=>x.id===c.id))CATS.push(c)})}catch(e){console.error(e)}}}
  return [...LOOK,...A.S().next.mine.map(m=>({...m,cat:m.cat||'mine',mine:true}))];
}
const catName=id=>(CATS.find(c=>c.id===id)||{name:'Added by you'}).name;
const yearIn=t=>{const m=String(t||'').match(/\b(19[89]\d|20[0-3]\d)\b/);return m?+m[1]:null};
// Match one of your cars to a catalog model by its description ("2019 Ford F-150 Platinum"), for the photo and listings.
function matchOwn(c,all){const t=' '+String((c.desc||'')+' '+(c.name||'')).toLowerCase().replace(/\bchevy\b/g,'chevrolet')+' ';
  let best=null;for(const m of all){const mm=m.model.toLowerCase(),mk=m.make.toLowerCase();
    if(t.includes(mm)&&(t.includes(mk)||mm.length>=5)&&(!best||mm.length>best.model.length))best=m}return best}

function points(all){
  const S=A.S(),pts=[],nop=[];
  S.cars.forEach(c=>{if(S.chart.hide.includes(c.id))return;const m=matchOwn(c,all),val=+c.val,mpg=+c.mpg;
    const p={id:'own|'+c.id,own:true,c,m,label:c.name||'Your car',price:val||null,mpg:mpg||null,seats:m?m.seats:5,yr:yearIn(c.desc),col:'var(--ink)'};
    (p.price&&p.mpg?pts:nop).push(p)});
  S.chart.items.forEach(it=>{const m=all.find(x=>mkey(x)===it.mk);if(!m)return;const v=m.v.find(x=>x.pt===it.pt)||m.v[0];
    const price=+it.price||estPrice(v,it.yr);
    const p={id:it.id,it,m,v,label:`${it.yr} ${m.model}${m.v.length>1?' '+v.pt.toLowerCase():''}`,price,est:!+it.price,mpg:v.mpg,seats:m.seats,yr:it.yr,col:colOf(m.cat)};
    (price?pts:nop).push(p)});
  return {pts,nop};
}
const yval=p=>A.S().chart.y==='fuel'?fuelYr(p.v||{pt:'Gas',mpg:p.mpg}):p.mpg;

async function show(){
  const el=$('#tab-chart');el.innerHTML='<p class="note">Loading cars…</p>';
  let all;try{all=await load()}catch(e){el.innerHTML='<p class="callout bad">Could not load the car list.</p>';return}
  const S=A.S(),C=S.chart,N=S.next;
  const byCat={};all.forEach(m=>(byCat[m.cat]=byCat[m.cat]||[]).push(m));
  el.innerHTML=`${howto('Each bubble is a car. <b>Your cars are dark</b>; cars you add are colored by group. Further right costs more, higher up gets better gas mileage, and bigger bubbles have more seats. <b>Tap a bubble</b> for a photo, the numbers, and a search for ones for sale near you. Add cars with the picker below or the <b>Add to chart</b> buttons on the Next car page.')}
   <div class="card" style="margin-bottom:14px"><div class="fields ctool">
    <label class="f"><span>Up the side</span><select id="cy"><option value="mpg" ${C.y==='mpg'?'selected':''}>Miles per gallon</option><option value="fuel" ${C.y==='fuel'?'selected':''}>Gas cost per year</option></select></label>
    <label class="f"><span>Your ZIP</span><input id="czip" type="text" inputmode="numeric" maxlength="5" value="${esc(N.zip)}" placeholder="${DEFAULT_ZIP}"><span class="h">Listings within ${SEARCH_MI} miles</span></label>
    <label class="f wide2"><span>Add a car</span><select id="cm"><option value="">Pick a model…</option>${Object.keys(byCat).map(k=>`<optgroup label="${esc(catName(k))}">${byCat[k].map(m=>`<option value="${esc(mkey(m))}">${esc(m.make)} ${esc(m.model)}</option>`).join('')}</optgroup>`).join('')}</select></label>
    <label class="f"><span>Version</span><select id="cv" disabled><option>—</option></select></label>
    <label class="f"><span>Year</span><select id="cyr">${YEARS.map(y=>`<option>${y}</option>`).join('')}</select></label>
    <div class="f" style="justify-content:end"><button class="btn go lg" id="cadd" disabled>+ Add to chart</button></div>
   </div><div id="cnote"></div></div>
   <div class="stage"><div class="card chartcard"><svg id="cchart" role="img" aria-label="Bubble chart of price versus gas mileage"></svg><div class="legend" id="cleg"></div></div>
    <aside class="card panel" id="cpanel" aria-live="polite"></aside></div>`;
  $('#cy').onchange=e=>{C.y=e.target.value;A.save();draw()};
  $('#czip').oninput=e=>{const v=e.target.value.replace(/\D/g,'').slice(0,5);if(v!==e.target.value)e.target.value=v;N.zip=v;A.save();panel()};
  const fillV=()=>{const m=all.find(x=>mkey(x)===$('#cm').value);$('#cv').innerHTML=m?m.v.map(v=>`<option>${v.pt}</option>`).join(''):'<option>—</option>';$('#cv').disabled=!m||m.v.length<2;$('#cadd').disabled=!m};
  $('#cm').onchange=fillV;
  $('#cadd').onclick=()=>{const m=all.find(x=>mkey(x)===$('#cm').value);if(!m)return;const pt=$('#cv').value||m.v[0].pt,yr=+$('#cyr').value,id=mkey(m)+'|'+pt+'|'+yr;
    if(!C.items.some(x=>x.id===id)){C.items.push({id,mk:mkey(m),pt,yr});A.save()}sel=id;$('#cm').value='';fillV();draw();panel()};
  draw._all=all;draw();panel();
}

function draw(){
  const all=draw._all,svg=$('#cchart');if(!svg)return;const S=A.S(),C=S.chart;
  const {pts,nop}=points(all);
  const hidden=S.cars.filter(c=>C.hide.includes(c.id));
  $('#cnote').innerHTML=[
    nop.length?`<p class="note">Not on the chart yet (needs ${nop.some(p=>p.own)?'a value and MPG on Your cars, or ':''}a price): ${nop.map(p=>`<a href="#" data-sel="${esc(p.id)}">${esc(p.label)}</a>`).join(', ')}</p>`:'',
    hidden.length?`<p class="note">Hidden: ${hidden.map(c=>esc(c.name||'car')).join(', ')} <button class="btn" id="cunhide" style="padding:3px 9px">Show again</button></p>`:''].join('');
  $('#cnote').querySelectorAll('[data-sel]').forEach(a=>a.onclick=e=>{e.preventDefault();sel=a.dataset.sel;panel()});
  if($('#cunhide'))$('#cunhide').onclick=()=>{C.hide=[];A.save();draw()};
  const W=Math.max(300,svg.parentElement.clientWidth-32),narrow=W<560,H=Math.round(Math.min(520,Math.max(340,W*0.62)));
  const pad={l:narrow?46:58,r:14,t:16,b:narrow?52:56};
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.setAttribute('width',W);svg.setAttribute('height',H);
  if(!pts.length){svg.innerHTML=`<text x="${W/2}" y="${H/2}" text-anchor="middle" class="axt">Add a car to start the chart</text>`;$('#cleg').innerHTML='';return}
  const fuel=C.y==='fuel';
  const xs=pts.map(p=>p.price),ys=pts.map(yval);
  const xstep=Math.max(...xs)-Math.min(...xs)>40000?10000:5000;
  let x0=Math.floor((Math.min(...xs)*0.92)/xstep)*xstep,x1=Math.ceil((Math.max(...xs)*1.06)/xstep)*xstep;if(x1-x0<xstep*2)x1=x0+xstep*2;
  const ystep=fuel?500:5;let y0=Math.floor(Math.min(...ys)*0.9/ystep)*ystep,y1=Math.ceil(Math.max(...ys)*1.08/ystep)*ystep;if(y1-y0<ystep*2)y1=y0+ystep*2;
  const X=v=>pad.l+(v-x0)/(x1-x0)*(W-pad.l-pad.r),Y=v=>H-pad.b-(v-y0)/(y1-y0)*(H-pad.t-pad.b);
  let g='<g class="axis">';
  for(let v=x0;v<=x1;v+=xstep)g+=`<line x1="${X(v)}" x2="${X(v)}" y1="${pad.t}" y2="${H-pad.b}"/><text x="${X(v)}" y="${H-pad.b+19}" text-anchor="middle">$${v/1000}k</text>`;
  for(let v=y0;v<=y1;v+=ystep)g+=`<line x1="${pad.l}" x2="${W-pad.r}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${pad.l-8}" y="${Y(v)+4}" text-anchor="end">${fuel?'$'+(v>=1000?(v/1000)+'k':v):v}</text>`;
  g+='</g>';
  g+=`<text class="axt" x="${(pad.l+W-pad.r)/2}" y="${H-8}" text-anchor="middle">PRICE OR VALUE →</text>`;
  g+=`<g transform="translate(13 ${(pad.t+H-pad.b)/2}) rotate(-90)"><text class="axt" x="0" y="0" text-anchor="middle">${fuel?'← GAS COST A YEAR':'MILES PER GALLON →'}</text></g>`;
  const R=p=>(narrow?8:10)+Math.max(0,Math.min(4,p.seats-4))*(narrow?1.6:2.4);
  const N=pts.map(p=>({p,x:X(p.price),y:Y(yval(p)),rad:R(p)}));
  for(let it=0;it<80;it++){let moved=false;for(let i=0;i<N.length;i++)for(let j=i+1;j<N.length;j++){const a=N[i],b=N[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||.01,need=a.rad+b.rad+3;
    if(d<need){const push=(need-d)/2,ux=dx/d,uy=dy/d||(i%2?1:-1);a.x-=ux*push*.5;b.x+=ux*push*.5;a.y-=uy*push*.5;b.y+=uy*push*.5;moved=true}}if(!moved)break}
  N.forEach(n=>{n.x=Math.max(pad.l+n.rad,Math.min(W-pad.r-n.rad,n.x));n.y=Math.max(pad.t+n.rad,Math.min(H-pad.b-n.rad,n.y))});
  let nodes='',labs='';const placed=[];
  const hit=b=>placed.some(a=>!(a.x+a.w<b.x||b.x+b.w<a.x||a.y+a.h<b.y||b.y+b.h<a.y))||N.some(c=>{const cx=Math.max(b.x,Math.min(c.x,b.x+b.w)),cy=Math.max(b.y,Math.min(c.y,b.y+b.h));return (cx-c.x)**2+(cy-c.y)**2<(c.rad+2)**2})||b.x<pad.l||b.x+b.w>W-2||b.y<1||b.y+b.h>H-pad.b;
  [...N].sort((a,b)=>(b.p.own-a.p.own)||(b.p.id===sel)-(a.p.id===sel)).forEach(n=>{const p=n.p,on=p.id===sel;
    nodes+=`<g class="node" tabindex="0" role="button" data-id="${esc(p.id)}" aria-label="${esc((p.own?'Your car, ':'')+p.label)}, ${money(p.price)}, ${p.mpg} mpg"><title>${esc(p.label)} · ${money(p.price)}${p.est?' (est.)':''} · ${p.mpg} mpg · ${p.seats} seats</title>
      <circle class="b" cx="${n.x}" cy="${n.y}" r="${n.rad}" fill="${p.col}" ${p.own?'stroke="var(--gold)" stroke-width="3"':'fill-opacity=".85"'}/>
      ${p.own?`<text class="gl" x="${n.x}" y="${n.y+4}" text-anchor="middle" style="fill:#fff;font-size:11px">★</text>`:''}
      ${on?`<circle cx="${n.x}" cy="${n.y}" r="${n.rad+4}" fill="none" stroke="var(--ink)" stroke-width="1.5"/>`:''}</g>`;
    const w=p.label.length*(narrow?6:6.6)+4,h=13,o=n.rad+3;
    for(const [x,y] of [[n.x+o,n.y-h/2],[n.x-o-w,n.y-h/2],[n.x-w/2,n.y-o-h],[n.x-w/2,n.y+o]]){const b={x,y,w,h};if(hit(b))continue;placed.push(b);labs+=`<text class="lbl${p.own?' own':''}" x="${x+2}" y="${y+10}">${esc(p.label)}</text>`;break}
  });
  svg.innerHTML=g+nodes+labs;
  svg.querySelectorAll('.node').forEach(el=>{const go=()=>{sel=el.dataset.id;draw();panel();if(innerWidth<900)$('#cpanel').scrollIntoView({behavior:'smooth',block:'start'})};
    el.onclick=go;el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go()}}});
  const used=[...new Set(pts.filter(p=>!p.own).map(p=>p.m.cat))];
  $('#cleg').innerHTML=`<span><b class="dot" style="background:var(--ink);box-shadow:0 0 0 2px var(--gold)"></b> Your cars</span>${used.map(c=>`<span><b class="dot" style="background:${colOf(c)}"></b> ${esc(catName(c))}</span>`).join('')}<span>Bigger bubble = more seats</span>`;
}

async function photo(m){
  const t=(m.wiki||m.make+' '+m.model).replace(/ /g,'_');if(PHOTO[t])return PHOTO[t];
  PHOTO[t]=(async()=>{const s=await (await fetch('https://en.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(t))).json();
    const img=s.thumbnail&&s.thumbnail.source;if(!img)return null;const page=s.content_urls&&s.content_urls.desktop.page;
    let credit='';const file=decodeURIComponent((s.originalimage||s.thumbnail).source.split('?')[0].split('/').pop()).replace(/^\d+px-/,'');
    try{const r=await (await fetch(`https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=extmetadata&titles=File:${encodeURIComponent(file)}`)).json();
      const pg=Object.values(r.query.pages)[0],md=pg.imageinfo&&pg.imageinfo[0].extmetadata;
      if(md){const strip=h=>{const d=document.createElement('div');d.innerHTML=h||'';return d.textContent.trim()};credit=[strip(md.Artist&&md.Artist.value),md.LicenseShortName&&md.LicenseShortName.value].filter(Boolean).join(', ')}}catch(e){}
    return {img,page,file,credit}})().catch(()=>null);
  return PHOTO[t];
}

function panel(){
  const el=$('#cpanel');if(!el)return;const all=draw._all,S=A.S(),C=S.chart;
  const {pts,nop}=points(all);const p=[...pts,...nop].find(x=>x.id===sel);
  if(!p){el.innerHTML=`<h3>Tap a bubble</h3><p class="note">You'll see a photo, the numbers, and a link to ones for sale within ${SEARCH_MI} miles of ${/^\d{5}$/.test(S.next.zip)?S.next.zip:'you'}.</p>`;return}
  const m=p.m,ph=m?`<figure class="cphoto"><div class="ph" id="cph"></div><figcaption id="cpcap"></figcaption></figure>`:'';
  const gas=fuelYr(p.v||{pt:'Gas',mpg:p.mpg||25});
  if(p.own){const c=p.c;
    el.innerHTML=`<div class="eyebrow">Your car</div><h3>${esc(c.name||'Your car')}</h3><p class="note" style="margin-top:2px">${esc(c.desc||'')}</p>${ph}
      <table class="mini"><tr><td>Worth about</td><td class="num">${money(p.price)}</td></tr><tr><td>Miles per gallon</td><td class="num">${p.mpg||'—'}</td></tr><tr><td>Gas a year ${q('mpg')}</td><td class="num">${p.mpg?money(gas):'—'}</td></tr></table>
      <div class="links">${m?`<a class="btn go" href="${ccURL(m,p.yr)}" target="_blank" rel="noopener">See ones like it for sale ↗</a>`:''}<button class="btn" id="cedit">Edit on Your cars</button><button class="btn" id="chide">Hide from chart</button></div>
      ${m?'':'<p class="note">Add the year, make and model to its description on Your cars to get a photo and a listings link.</p>'}`;
    $('#cedit').onclick=()=>A.go('cars');$('#chide').onclick=()=>{C.hide.push(c.id);A.save();sel=null;draw();panel()};
  }else{const it=p.it,v=p.v,est=estPrice(v,it.yr);
    el.innerHTML=`<div class="eyebrow">${esc(catName(m.cat))}</div><h3>${it.yr} ${esc(m.make)} ${esc(m.model)} ${m.v.length>1?`<span class="pill ${v.pt==='Hybrid'?'hy':v.pt==='Plug-in'?'ph':''}">${v.pt}</span>`:''}</h3>${ph}
      <div class="fields" style="grid-template-columns:1fr 1fr;margin:8px 0">
       <label class="f"><span>Year</span><select id="pyr">${YEARS.map(y=>`<option ${y===it.yr?'selected':''}>${y}</option>`).join('')}</select></label>
       <label class="f"><span>Price you found ${q('estprice')}</span><span class="pre" data-p="$" style="display:block;font-weight:400"><input id="pprice" type="number" step="500" inputmode="decimal" value="${esc(it.price||'')}" placeholder="${est||''}"></span><span class="h">${est?`Blank = rough guess, ${money(est)}`:'Needed to place it on the chart'}</span></label></div>
      <table class="mini"><tr><td>Miles per gallon</td><td class="num">${v.mpg}${v.er?` + ${v.er} mi electric`:''}</td></tr><tr><td>Gas a year ${q('mpg')}</td><td class="num">${money(gas)}</td></tr><tr><td>Seats</td><td class="num">${m.seats}</td></tr></table>
      ${m.why?`<p class="note">${esc(m.why)}</p>`:''}
      <div class="links"><a class="btn go" href="${ccURL(m,it.yr,v)}" target="_blank" rel="noopener">Find ${it.yr}s within ${SEARCH_MI} mi ↗</a><a class="btn" href="${iihsURL(m)}" target="_blank" rel="noopener">Crash tests ↗</a><a class="btn" href="${feURL(m,it.yr)}" target="_blank" rel="noopener">MPG ↗</a><button class="btn danger" id="crm">Remove</button></div>`;
    $('#pyr').onchange=e=>{const yr=+e.target.value,id=it.mk+'|'+it.pt+'|'+yr;if(C.items.some(x=>x.id===id&&x!==it)){C.items=C.items.filter(x=>x!==it)}else{it.yr=yr;it.id=id;it.price=''}sel=id;A.save();draw();panel()};
    let t;$('#pprice').oninput=e=>{it.price=e.target.value===''?'':+e.target.value;A.save();clearTimeout(t);t=setTimeout(draw,300)};
    $('#crm').onclick=()=>{C.items=C.items.filter(x=>x!==it);A.save();sel=null;draw();panel()};
  }
  if(m){const id=sel;photo(m).then(r=>{if(sel!==id||!$('#cph'))return;
    if(!r){$('#cph').outerHTML='';$('#cpcap').textContent='';return}
    $('#cph').innerHTML=`<img src="${esc(r.img)}" alt="${esc(m.make+' '+m.model)}" loading="lazy">`;
    $('#cpcap').innerHTML=`Example photo, not this exact car. <a href="${esc(r.page)}" target="_blank" rel="noopener">Wikipedia</a>${r.credit?' · '+esc(r.credit):''}`})}
}

addEventListener('resize',()=>{clearTimeout(window._ct);window._ct=setTimeout(()=>{if(!$('#tab-chart').classList.contains('hidden'))draw()},150)});
window.ChartTab={show};
if(!$('#tab-chart').classList.contains('hidden'))show();
})();
