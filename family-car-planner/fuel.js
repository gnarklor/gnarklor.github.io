// Gas vs hybrid vs plug-in: does the thriftier vehicle earn back its higher price? Works for any two vehicles in the list.
(function(){
'use strict';
const A=window.APP;const {q,esc,money}=A;
const FDEF={a:'',b:'',extra:2500,pay:'cash',apr:9,term:60,miles:15000,day:40,days:6,charges:1,rangeW:85,wmonths:2,gas:2.86,gasChg:0,elec:16,years:8};
let F,V=[];
const $=s=>document.querySelector(s);
const kfmt=v=>Math.abs(v)<1?'$0':(v<0?'−':'')+'$'+(Math.abs(v)/1000).toFixed(1)+'k';
const vid=(m,v)=>slug(m.make+' '+m.model+' '+v.pt);
const slug=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,'_');
const vname=x=>`${x.m.make} ${x.m.model} ${x.v.pt.toLowerCase()}`;

function fuelCost(x,o,inf){
  const v=x.v,gas=o.gas*inf,el=o.elec/100*inf;
  if(v.pt!=='Plug-in'){const gal=o.miles/v.mpg;return {cost:gal*gas,gal,kwh:0,elec:0}}
  const days=o.days*52;let dayMi=o.day;if(dayMi*days>o.miles)dayMi=o.miles/days;
  const rS=v.er||25,rW=rS*o.rangeW/100,wf=o.wmonths/12;
  const elec=days*(Math.min(dayMi,rS*o.charges)*(1-wf)+Math.min(dayMi,rW*o.charges)*wf);
  const gal=(o.miles-elec)/v.mpg,kwh=elec*(v.kwh||38)/100;
  return {cost:gal*gas+kwh*el,gal,kwh,elec,share:elec/o.miles};
}
function model(o){
  const a=V.find(x=>x.id===o.a),b=V.find(x=>x.id===o.b);
  const r=o.apr/1200,n=+o.term||60,interest=o.pay==='loan'&&o.extra>0?(r?o.extra*r/(1-Math.pow(1+r,-n))*n-o.extra:0):0;
  const premium=o.extra+interest;
  let bal=premium,series=[{y:0,v:bal}],payback=null;
  for(let y=0;y<15;y++){const inf=Math.pow(1+o.gasChg/100,y);const save=fuelCost(a,o,inf).cost-fuelCost(b,o,inf).cost;const prev=bal;bal-=save;
    if(payback==null&&prev>0&&bal<=0)payback=y+prev/(prev-bal);series.push({y:y+1,v:bal})}
  if(premium<=0)payback=0;
  const fa=fuelCost(a,o,1),fb=fuelCost(b,o,1);
  return {a,b,fa,fb,premium,interest,yr1:fa.cost-fb.cost,payback,series,end:series[o.years].v};
}
function sl(id,label,min,max,step,fmt,help,tip){return `<div class="sl"><div class="fl"><span>${label} ${tip?q(tip):''}</span><output id="o-${id}"></output></div><input type="range" data-k="${id}" data-fmt="${fmt}" min="${min}" max="${max}" step="${step}" aria-label="${esc(label)}">${help?`<div class="h">${help}</div>`:''}</div>`}
const FMT={mi:v=>(+v).toLocaleString('en-US')+' mi',d:v=>v+(v==1?' day':' days'),mo:v=>v+(v==1?' month':' months'),gas:v=>'$'+(+v).toFixed(2),pct:v=>(v>0?'+':'')+v+'%/yr',c:v=>v+'¢/kWh',y:v=>v+' years',p:v=>v+'%'};

async function show(){
  const el=$('#fuelcalc');
  if(!V.length){el.innerHTML='<p class="note">Loading cars…</p>';try{await A.loadCatalog()}catch(e){el.innerHTML='<p class="callout bad">Could not load the car list.</p>';return}}
  V=[];A.allModels().forEach(m=>m.v.forEach(v=>V.push({id:vid(m,v),m,v})));
  const S=A.S();if(!S.fuel)S.fuel={...FDEF};F=S.fuel;for(const k in FDEF)if(F[k]==null)F[k]=FDEF[k];
  if(!V.find(x=>x.id===F.a))F.a=(V.find(x=>x.id==='toyota_rav4_gas')||V[0]).id;
  if(!V.find(x=>x.id===F.b))F.b=(V.find(x=>x.id==='toyota_rav4_hybrid')||V[1]).id;
  const opts=sel=>V.map(x=>`<option value="${x.id}" ${x.id===sel?'selected':''}>${esc(vname(x))} (${x.v.mpg} mpg${x.v.er?', '+x.v.er+' mi electric':''})</option>`).join('');
  el.innerHTML=`<div class="calc"><div class="card">
    <h3 class="ch">1 · The two vehicles</h3>
    <label class="f"><span>A: the cheaper one</span><select data-s="a">${opts(F.a)}</select></label>
    <label class="f" style="margin-top:8px"><span>B: the one that uses less gas</span><select data-s="b">${opts(F.b)}</select></label>
    <div class="fields" style="grid-template-columns:1fr 1fr;margin-top:8px">
     <label class="f"><span>How much more B costs</span><span class="pre" data-p="$" style="display:block;font-weight:400"><input type="number" data-n="extra" step="100" value="${F.extra}"></span></label>
     <label class="f"><span>Paying for it with</span><select data-s="pay"><option value="cash" ${F.pay==='cash'?'selected':''}>Cash</option><option value="loan" ${F.pay==='loan'?'selected':''}>The car loan</option></select></label>
     <label class="f loanf"><span>Loan rate ${q('apr')}</span><span class="suf" data-s="%" style="display:block;font-weight:400"><input type="number" data-n="apr" step="0.1" value="${F.apr}"></span></label>
     <label class="f loanf"><span>Loan length</span><span class="suf" data-s="mo" style="display:block;font-weight:400"><input type="number" data-n="term" step="12" value="${F.term}"></span></label>
    </div>
    <h3 class="ch">2 · How you drive</h3>
    ${sl('miles','Miles per year',5000,40000,500,'mi')}
    ${sl('years','Years you\'ll keep it',3,15,1,'y')}
    <div id="phevin">
    <h3 class="ch">3 · Plug-in charging ${q('phev')}</h3>
    ${sl('day','Miles on a typical day',5,150,1,'mi','Miles beyond this (trips, visits) are counted as gas.')}
    ${sl('days','Days you drive per week',1,7,1,'d')}
    <div class="sl"><div class="fl"><span>How often you plug in</span></div><div class="seg"><button class="btn" data-ch="1">Overnight only</button><button class="btn" data-ch="1.5">Sometimes between trips</button><button class="btn" data-ch="2">Between most trips</button></div></div>
    ${sl('wmonths','Cold months',0,6,1,'mo','Batteries give fewer miles in the cold. Lubbock: about 2.')}
    ${sl('rangeW','Range in cold months',40,100,5,'p','Share of normal electric range.')}
    ${sl('elec','Electricity',0,40,1,'c','Texas average is about 16¢.')}
    </div>
    <h3 class="ch">4 · Gas prices</h3>
    ${sl('gas','Gas, per gallon',2,6,0.05,'gas','Lubbock average Dec 3, 2026: $2.86 (AAA).')}
    ${sl('gasChg','Gas price change per year',-5,10,1,'pct')}
   </div>
   <div class="grid" style="min-width:0">
    <div class="hero" id="fverdict" style="cursor:default"></div>
    <div class="kpis" id="fkpis"></div>
    <div class="card chart"><div class="eyebrow">B's extra cost still to earn back, by year</div><div id="fchart"></div>
     <div class="legend"><span><i style="background:var(--accent)"></i>Your settings</span><span><i style="background:var(--ink-3)"></i>Gas $1 cheaper / $1 pricier (dashed)</span><span>Below zero = B has paid for itself</span></div></div>
    <div class="card"><div class="eyebrow">Years to pay back at other gas prices and mileage</div><div class="tablewrap"><table id="fsens"></table></div></div>
    <div class="card" id="fbreak"></div>
   </div></div>`;
  el.querySelectorAll('select[data-s]').forEach(s=>s.onchange=()=>{F[s.dataset.s]=s.value;A.save();draw()});
  el.querySelectorAll('input[data-n]').forEach(i=>i.oninput=()=>{F[i.dataset.n]=+i.value||0;A.save();draw()});
  el.querySelectorAll('input[type=range]').forEach(i=>{i.value=F[i.dataset.k];i.oninput=()=>{F[i.dataset.k]=+i.value;A.save();draw()}});
  el.querySelectorAll('[data-ch]').forEach(b=>b.onclick=()=>{F.charges=+b.dataset.ch;A.save();draw()});
  draw();
}
function draw(){
  if(!$('#fchart')||!F)return;const m=model(F);
  document.querySelectorAll('#fuelcalc input[type=range]').forEach(i=>{$('#o-'+i.dataset.k).textContent=FMT[i.dataset.fmt](F[i.dataset.k])});
  document.querySelectorAll('[data-ch]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.ch===F.charges));
  document.querySelectorAll('.loanf').forEach(x=>x.classList.toggle('hidden',F.pay!=='loan'));
  const anyP=m.a.v.pt==='Plug-in'||m.b.v.pt==='Plug-in';$('#phevin').classList.toggle('hidden',!anyP);
  const an=esc(vname(m.a)),bn=esc(vname(m.b));
  const pb=m.payback==null||m.payback>15?null:m.payback,end=-m.end;
  $('#fverdict').innerHTML=`<div class="eyebrow">${an} vs ${bn}</div>
   <div class="big" style="font-size:var(--text-xl)">${m.premium<=0?'B costs no more up front':pb!=null&&pb<=F.years?`Pays back in ${pb.toFixed(1)} years`:pb!=null?`Pays back in ${pb.toFixed(1)} years, after you'd sell`:m.yr1<=0?'B costs more to fuel':'Doesn\'t pay back in 15 years'}</div>
   <div class="lead">B ${m.yr1>=0?`saves about <b>${money(m.yr1)} a year</b>`:`costs about <b>${money(-m.yr1)} a year</b> more`} in fuel, against <b>${money(Math.abs(m.premium))}</b> ${m.premium>=0?'more':'less'} up front${m.interest>0?` (${money(F.extra)} plus ${money(m.interest)} loan interest)`:''}. After ${F.years} years you'd be <b class="${end>=0?'pos':'neg'}">${end>=0?money(end)+' ahead':money(-end)+' behind'}</b> with B.</div>`;
  const k=[['Extra up front',money(m.premium)],['A fuel / yr',money(m.fa.cost)],['B fuel / yr',money(m.fb.cost)],['Saved / yr',money(m.yr1)]];
  if(anyP){const p=m.b.v.pt==='Plug-in'?m.fb:m.fa;k.push(['Electric miles',Math.round((p.share||0)*100)+'%'])}
  $('#fkpis').innerHTML=k.map(([a,b])=>`<div class="kpi"><div class="k">${a}</div><div class="v">${b}</div></div>`).join('');
  const lo=model({...F,gas:Math.max(0.5,F.gas-1)}),hi=model({...F,gas:F.gas+1}),N=F.years;
  A.lineChart($('#fchart'),[{c:'var(--ink-3)',pts:lo.series.slice(0,N+1).map(p=>[p.y,p.v]),dash:true,w:1.5},{c:'var(--ink-3)',pts:hi.series.slice(0,N+1).map(p=>[p.y,p.v]),dash:true,w:1.5},{c:'var(--accent)',pts:m.series.slice(0,N+1).map(p=>[p.y,p.v]),w:3}],{xmax:N,xl:'years owned'});
  const gases=[2.5,F.gas,3.5,4.5].filter((v,i,a)=>a.findIndex(x=>Math.abs(x-v)<0.01)===i).sort((a,b)=>a-b);
  const miles=[10000,F.miles,20000,25000].filter((v,i,a)=>a.indexOf(v)===i).sort((a,b)=>a-b);
  const cell=(g,mi)=>{const r=model({...F,gas:g,miles:mi});const p=r.premium<=0?0:r.payback;const cls=p==null||p>F.years?'neg':p<=F.years*0.6?'pos':'';const me=Math.abs(g-F.gas)<0.01&&mi===F.miles;
    return `<td class="num ${cls}" style="${me?'outline:2px solid var(--ink);outline-offset:-2px;font-weight:800':''}">${r.premium<=0?'now':p==null||p>15?'15+ yr':p.toFixed(1)+' yr'}</td>`};
  $('#fsens').innerHTML=`<thead><tr><th>Gas</th>${miles.map(x=>`<th class="num">${(x/1000)}k mi/yr</th>`).join('')}</tr></thead><tbody>${gases.map(g=>`<tr><td>${FMT.gas(g)}${Math.abs(g-F.gas)<0.01?' (now)':''}</td>${miles.map(mi=>cell(g,mi)).join('')}</tr>`).join('')}</tbody>`;
  const row=(x,f)=>`<tr><td>${esc(vname(x))}</td><td class="num">${Math.round(f.gal)} gal${f.kwh?` + ${Math.round(f.kwh).toLocaleString()} kWh`:''}</td><td class="num">${money(f.cost)}</td></tr>`;
  $('#fbreak').innerHTML=`<div class="eyebrow">Fuel per year</div><table><tbody>${row(m.a,m.fa)}${row(m.b,m.fb)}</tbody></table>
   <p class="note">MPG is the EPA combined rating for the most common version; check the exact year on fueleconomy.gov. Not included: resale value, insurance, repairs. Hybrids often hold their value better, which favors B.</p>`;
}
window.FuelCalc={show,draw};
if(!$('#tab-fuel').classList.contains('hidden'))show(); // page reopened on this tab
})();
