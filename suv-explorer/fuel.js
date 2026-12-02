// Hybrid vs Plug-in cost calculator: any hybrid row vs any plug-in row. No storage; all in memory.
(function(){
const CURMY=2027; // NH permit fee steps down by model year: current model year = 18 mills
const MILLS=[18,15,12,9,6,3],CITY=[5,4,3,2,1];
const S={h:'sportageh_2026',p:'sportagephev_2026',hyb:0,phev:0,miles:19000,day:45,days:7,charges:1,
  rangeS:33,rangeW:18,wmonths:4,mpgH:35,mpgP:36,kwh:43,gasR:4.14,gasP:5.21,gasChg:0,elec:0,years:8,charger:0,city:false};
const $=s=>document.querySelector(s);
const money=v=>(v<0?'−':'')+'$'+Math.round(Math.abs(v)).toLocaleString('en-US');
const k=v=>Math.abs(v)<1?'$0':(v<0?'−':'')+'$'+(Math.abs(v)/1000).toFixed(1)+'k';
const row=key=>D.my.find(r=>r.key===key);
const fuelOf=r=>{const f=r.m.fuel;return f.by&&f.by[r.year]?{...f,...f.by[r.year]}:f};
const nm=r=>`${r.year}${r.new?' new':''} ${r.m.name} ${r.m.trim.split(/[ ,(]/)[0]}`;
const price=r=>Math.round((typeof priceOf==='function'?priceOf(r).v:r.pr.nat.med)/100)*100;

function model(o){
  const H=row(o.h),P=row(o.p),fh=fuelOf(H),fp=fuelOf(P);
  const gH=fh.gas==='premium'?o.gasP:o.gasR, gP=fp.gas==='premium'?o.gasP:o.gasR;
  const days=o.days*52;
  let dayMi=o.day; if(dayMi*days>o.miles) dayMi=o.miles/days;
  const local=dayMi*days, road=Math.max(0,o.miles-local);
  const wf=o.wmonths/12, sf=1-wf;
  const eS=Math.min(dayMi,o.rangeS*o.charges), eW=Math.min(dayMi,Math.min(o.rangeW,o.rangeS)*o.charges);
  const elec=days*(eS*sf+eW*wf);
  const gasMi=o.miles-elec;
  const galH=o.miles/o.mpgH, galP=gasMi/o.mpgP;
  const kwh=elec*o.kwh/100;
  // registration estimate: purchase price stands in for the original sticker
  const ageH=Math.max(0,CURMY-H.year),ageP=Math.max(0,CURMY-P.year);
  const fee=(p,a)=>((MILLS[Math.min(a,5)]+(o.city?(CITY[Math.min(a,4)]||0):0))/1000)*p;
  const reg=y=>fee(o.phev,ageP+y)-fee(o.hyb,ageH+y);
  const premium=o.phev-o.hyb+o.charger;
  let bal=premium,series=[{y:0,v:bal}],payback=null;
  for(let y=0;y<15;y++){
    const inf=Math.pow(1+o.gasChg/100,y);
    const save=galH*gH*inf-(galP*gP*inf+kwh*o.elec/100);
    const prev=bal; bal=bal-save+reg(y);
    if(payback==null&&prev>0&&bal<=0) payback=y+prev/(prev-bal);
    series.push({y:y+1,v:bal});
  }
  if(premium<=0) payback=0;
  const costH=galH*gH, costP=galP*gP+kwh*o.elec/100;
  const regTot=[...Array(o.years)].reduce((a,_,y)=>a+reg(y),0);
  return {H,P,fh,fp,gH,gP,dayMi,local,road,elec,share:elec/o.miles,gasMi,galH,galP,kwh,premium,yr1:costH-costP,payback,series,end:series[o.years].v,regTot,costH,costP};
}

function slider(id,label,min,max,step,fmt,help){
  return `<div class="fi"><div class="fl"><label for="f-${id}">${label}</label><output id="o-${id}"></output></div>
  <input type="range" id="f-${id}" min="${min}" max="${max}" step="${step}" data-k="${id}" data-fmt="${fmt}">${help?`<div class="fh" id="h-${id}">${help}</div>`:''}</div>`;
}
const FMT={mi:v=>(+v).toLocaleString('en-US')+' mi',d:v=>v+' days',r:v=>v+' mi',mo:v=>v+(v==1?' month':' months'),mpg:v=>v+' mpg',
  gas:v=>'$'+(+v).toFixed(2),pct:v=>(v>0?'+':'')+v+'%/yr',c:v=>v+'¢/kWh',y:v=>v+' years',usd:v=>'$'+(+v).toLocaleString('en-US'),kwh:v=>v+' kWh/100 mi'};

function setHybrid(key){S.h=key;const r=row(key);S.hyb=price(r);S.mpgH=fuelOf(r).mpg}
function setPlug(key){S.p=key;const r=row(key),f=fuelOf(r);S.phev=price(r);S.mpgP=f.mpg;S.rangeS=f.er;S.rangeW=Math.round(f.er*0.55);S.kwh=f.kwh}

function build(){
  const el=$('#fuelcalc'); if(!el) return;
  if(D.gas){S.gasR=D.gas.regular;S.gasP=D.gas.premium}
  const hy=D.my.filter(r=>r.m.fuel.t==='hev'),pl=D.my.filter(r=>r.m.fuel.t==='phev');
  if(!row(S.h))S.h=hy[0].key; if(!row(S.p))S.p=pl[0].key;
  setHybrid(S.h);setPlug(S.p);
  const opts=(L,sel)=>L.map(r=>`<option value="${r.key}" ${r.key===sel?'selected':''}>${esc(nm(r))}</option>`).join('');
  el.innerHTML=`
  <div class="calc">
   <div class="card cin">
    <h4 class="ch">1 · Pick the two cars</h4>
    <div class="prices" style="grid-template-columns:1fr">
      <label>Hybrid<select id="f-hsel">${opts(hy,S.h)}</select></label>
      <label>Plug-in<select id="f-psel">${opts(pl,S.p)}</select></label>
    </div>
    <div class="prices">
      <label>Hybrid price<input type="number" id="f-hyb" data-k="hyb" step="100" inputmode="numeric"></label>
      <label>Plug-in price<input type="number" id="f-phev" data-k="phev" step="100" inputmode="numeric"></label>
    </div>
    <div class="fh" id="pricenote"></div>
    ${slider('charger','Home charger install',0,3000,50,'usd','$0 = use the included 120V cord, which adds about 3 miles of range per hour.')}

    <h4 class="ch">2 · How you drive</h4>
    ${slider('miles','Miles per year',6000,30000,500,'mi')}
    ${slider('day','Miles on a typical day',5,120,1,'mi','Add up all the trips in a normal day. Miles beyond this (visits, road trips) are counted as gas.')}
    ${slider('days','Days you drive per week',1,7,1,'d')}
    <div class="fi"><div class="fl"><span>How often you plug in</span></div>
      <div class="seg" id="f-charges"><button class="btn" data-ch="1">Overnight only</button><button class="btn" data-ch="1.5">Sometimes between trips</button><button class="btn" data-ch="2">Between most trips</button></div>
      <div class="fh">A midday top-up really needs a 240V charger.</div></div>

    <h4 class="ch">3 · Plug-in battery and winter</h4>
    ${slider('rangeS','Electric range, mild weather',10,45,1,'r','<span id="rangesrc"></span>')}
    ${slider('rangeW','Gas-free miles per charge, winter',0,45,1,'r','In the cold, the engine also runs to heat the cabin, even with a full battery. The default is 55% of the EPA range.')}
    ${slider('wmonths','Winter months',0,6,1,'mo')}
    ${slider('kwh','Plug-in electricity use',30,65,1,'kwh','EPA figure. It only matters if you pay for electricity.')}

    <h4 class="ch">4 · Fuel economy and prices</h4>
    ${slider('mpgH','Hybrid, mpg',20,45,1,'mpg','<span id="mpghsrc"></span>')}
    ${slider('mpgP','Plug-in with the battery empty, mpg',20,45,1,'mpg','<span id="mpgpsrc"></span>')}
    ${slider('gasR','Regular gas, per gallon',2.5,7,0.05,'gas','NH average on Nov 5, 2026: $4.14 (AAA).')}
    ${slider('gasP','Premium gas, per gallon',3,8,0.05,'gas','NH average on Nov 5, 2026: $5.21 (AAA). The XC60 T8 and NX 450h+ use premium.')}
    ${slider('gasChg','Gas price change per year',-5,10,1,'pct')}
    ${slider('elec','Electricity cost',0,40,1,'c','$0 because your electricity is free.')}
    ${slider('years','Years you will keep it',3,15,1,'y')}
    <label class="ck"><input type="checkbox" id="f-city" data-k="city"> My city adds the Manchester/Nashua permit surcharge</label>
   </div>

   <div class="cout">
    <div class="card verdict" id="verdict"></div>
    <div class="kpis kp5" id="fkpis"></div>
    <div class="card cchart"><div class="cct">Plug-in's extra cost still to earn back, by year owned</div><div id="fchart"></div>
      <div class="legend" style="border-top:0;padding-top:4px"><span class="li"><i class="ln" style="background:var(--accent)"></i>Your settings</span><span class="li"><i class="ln dash"></i>Gas $1 cheaper / $1 pricier</span><span class="li">Below the zero line = the Plug-in has paid for itself</span></div></div>
    <div class="card" style="padding:14px"><div class="cct">Years to pay back, at your prices and miles</div><div class="tablewrap"><table class="sens" id="fsens"></table></div>
      <p class="note">Each cell changes only the regular gas price (premium moves by the same amount) and how often you plug in.</p></div>
    <div class="card" style="padding:14px" id="fbreak"></div>
    <div class="card fnotes" style="padding:14px" id="fnotes"></div>
   </div>
  </div>`;
  el.querySelectorAll('input[type=range]').forEach(i=>{i.oninput=()=>{S[i.dataset.k]=+i.value;draw()}});
  ['hyb','phev'].forEach(id=>{const i=$('#f-'+id);i.oninput=()=>{S[id]=+i.value||0;draw()}});
  $('#f-hsel').onchange=e=>{setHybrid(e.target.value);sync();draw()};
  $('#f-psel').onchange=e=>{setPlug(e.target.value);sync();draw()};
  $('#f-city').onchange=e=>{S.city=e.target.checked;draw()};
  el.querySelectorAll('[data-ch]').forEach(b=>b.onclick=()=>{S.charges=+b.dataset.ch;draw()});
  sync();draw();
}
function sync(){
  document.querySelectorAll('#fuelcalc input[type=range]').forEach(i=>i.value=S[i.dataset.k]);
  $('#f-hyb').value=S.hyb;$('#f-phev').value=S.phev;
}

function chart(m){
  const W=Math.max(300,$('#fchart').clientWidth||600),H=244,pl=58,pr=14,pt=12,pb=42,N=S.years;
  const lo=model({...S,gasR:Math.max(0.5,S.gasR-1),gasP:Math.max(0.5,S.gasP-1)}),hi=model({...S,gasR:S.gasR+1,gasP:S.gasP+1});
  const all=[m,lo,hi].flatMap(x=>x.series.slice(0,N+1).map(p=>p.v));
  let ymin=Math.min(0,...all),ymax=Math.max(0,...all);const pad=(ymax-ymin)*0.08||500;ymin-=pad;ymax+=pad;
  const X=y=>pl+(W-pl-pr)*y/N,Y=v=>pt+(H-pt-pb)*(ymax-v)/(ymax-ymin);
  const path=s=>s.slice(0,N+1).map((p,i)=>(i?'L':'M')+X(p.y).toFixed(1)+','+Y(p.v).toFixed(1)).join('');
  const step=Math.pow(10,Math.floor(Math.log10((ymax-ymin)/4)));const st=[1,2,2.5,5,10].map(x=>x*step).find(x=>(ymax-ymin)/x<=6);
  let grid='';for(let v=Math.ceil(ymin/st)*st;v<=ymax;v+=st){grid+=`<line x1="${pl}" x2="${W-pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)" ${Math.abs(v)<1e-6?'stroke="var(--ink-3)" stroke-width="1.5"':''}/><text x="${pl-6}" y="${Y(v)+4}" text-anchor="end" class="ax">${k(v)}</text>`}
  let xt='';for(let y=0;y<=N;y++){if(N>10&&y%2)continue;xt+=`<text x="${X(y)}" y="${H-26}" text-anchor="middle" class="ax">${y}</text>`}
  const pb2=m.premium>0&&m.payback!=null&&m.payback<=N?`<circle cx="${X(m.payback)}" cy="${Y(0)}" r="5" fill="var(--accent)"/><text x="${X(m.payback)}" y="${Y(0)-10}" text-anchor="middle" class="axb">pays back ~${m.payback.toFixed(1)} yr</text>`:'';
  const endv=m.series[N].v;
  $('#fchart').innerHTML=`<svg width="${W}" height="${H}" role="img" aria-label="Plug-in remaining extra cost by year">${grid}${xt}
   <text x="${(pl+W-pr)/2}" y="${H-6}" text-anchor="middle" class="ax">years owned →</text>
   <path d="${path(lo.series)}" fill="none" stroke="var(--ink-3)" stroke-dasharray="4 4" stroke-width="1.5"/>
   <path d="${path(hi.series)}" fill="none" stroke="var(--ink-3)" stroke-dasharray="4 4" stroke-width="1.5"/>
   <path d="${path(m.series)}" fill="none" stroke="var(--accent)" stroke-width="3"/>${pb2}
   <text x="${X(N)-4}" y="${Y(endv)+(endv>0?-8:16)}" text-anchor="end" class="axb">${endv<=0?'Plug-in ahead '+money(-endv):'Plug-in behind '+money(endv)}</text></svg>`;
}

function draw(){
  if(!$('#fchart'))return;
  const m=model(S);
  document.querySelectorAll('#fuelcalc input[type=range]').forEach(i=>{$('#o-'+i.dataset.k).textContent=FMT[i.dataset.fmt](S[i.dataset.k])});
  document.querySelectorAll('[data-ch]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.ch===S.charges));
  const H=m.H,P=m.P,hn=`${H.year} ${H.m.short}`,pn=`${P.year} ${P.m.short}`;
  const ph=priceOf(H),pp=priceOf(P);
  $('#pricenote').innerHTML=`Starting prices are the chart prices: ${hn}: ${esc(ph.src)}; ${pn}: ${esc(pp.src)}. Type over them for a specific car.`;
  $('#rangesrc').innerHTML=`EPA for the ${pn}: ${m.fp.er} mi. <a href="${m.fp.src}" target="_blank" rel="noopener">Source</a>${m.fp.note?'. '+esc(m.fp.note):''}`;
  $('#mpghsrc').innerHTML=`EPA for the ${hn}: ${m.fh.mpg} mpg, ${m.fh.gas} gas. <a href="${H.m.spec_src}" target="_blank" rel="noopener">Source</a>`;
  $('#mpgpsrc').innerHTML=`EPA for the ${pn}: ${m.fp.mpg} mpg, ${m.fp.gas} gas${m.fp.gasnote?' ('+esc(m.fp.gasnote)+')':''}.`;
  const pct=Math.round(m.share*100);
  const pb=m.payback==null||m.payback>15?null:m.payback;
  const end=-m.end;
  $('#verdict').innerHTML=`<div class="vk">${m.premium<=0?'The Plug-in costs no more up front':pb!=null&&pb<=S.years?`Pays back in about <b>${pb.toFixed(1)} years</b>`:pb!=null?`Pays back in about <b>${pb.toFixed(1)} years</b>, after you'd sell`:m.yr1<=0?'The Plug-in costs more to fuel':'Does not pay back within 15 years'}</div>
   <p>${esc(hn)} vs ${esc(pn)}. About <b>${pct}%</b> of your miles would be electric. The Plug-in would ${m.yr1>=0?`save about <b>${money(m.yr1)} a year</b>`:`cost about <b>${money(-m.yr1)} a year</b> more`} in fuel against a <b>${money(Math.abs(m.premium))}</b> ${m.premium>=0?'higher':'lower'} price. After ${S.years} years you'd be <b class="${end>=0?'pos':'neg'}">${end>=0?money(end)+' ahead':money(-end)+' behind'}</b> with the Plug-in, including estimated registration.</p>`;
  const kp=[['Price gap',money(m.premium)],['Electric miles',pct+'%'],['Hybrid fuel/yr',money(m.costH)],['Plug-in fuel/yr',money(m.costP)],['Saved/yr',money(m.yr1)]];
  $('#fkpis').innerHTML=kp.map(([a,b])=>`<div class="kpi"><div class="k">${a}</div><div class="v">${b}</div></div>`).join('');
  chart(m);
  const gases=[3.5,S.gasR,5,6].filter((v,i,a)=>a.findIndex(x=>Math.abs(x-v)<0.01)===i).sort((a,b)=>a-b);
  const chs=[[1,'Overnight only'],[1.5,'Sometimes between trips'],[2,'Between most trips']];
  const cell=(g,c)=>{const r=model({...S,gasR:g,gasP:S.gasP+(g-S.gasR),charges:c});const p=r.premium<=0?0:r.payback;const cls=p==null||p>S.years?'bad':p<=S.years*0.6?'good':'mid';if(r.premium<=0)return `<td class="num good${Math.abs(g-S.gasR)<0.01&&c===S.charges?' me':''}">No gap<div class="sub2">${Math.round(r.share*100)}% electric</div></td>`;return `<td class="num ${cls}${Math.abs(g-S.gasR)<0.01&&c===S.charges?' me':''}">${p==null||p>15?'15+':p.toFixed(1)} yr<div class="sub2">${Math.round(r.share*100)}% electric</div></td>`};
  $('#fsens').innerHTML=`<thead><tr><th>Regular gas</th>${chs.map(c=>`<th class="num">${c[1]}</th>`).join('')}</tr></thead><tbody>${gases.map(g=>`<tr><td>${FMT.gas(g)}${Math.abs(g-S.gasR)<0.01?' <span class="sub2">(now)</span>':''}</td>${chs.map(c=>cell(g,c[0])).join('')}</tr>`).join('')}</tbody>`;
  $('#fbreak').innerHTML=`<div class="cct">How the miles split (per year)</div>
   <div class="split"><i style="width:${m.share*100}%;background:var(--accent)"></i><i style="width:${(m.local-m.elec)/S.miles*100}%;background:var(--r3)"></i><i style="width:${m.road/S.miles*100}%;background:var(--ink-3)"></i></div>
   <div class="legend" style="border-top:0;padding:6px 0 0"><span class="li"><span class="sw" style="background:var(--accent)"></span>Electric ${Math.round(m.elec).toLocaleString()} mi</span><span class="li"><span class="sw" style="background:var(--r3)"></span>Daily driving on gas ${Math.round(m.local-m.elec).toLocaleString()} mi</span><span class="li"><span class="sw" style="background:var(--ink-3)"></span>Longer trips on gas ${Math.round(m.road).toLocaleString()} mi</span></div>
   <table class="sens" style="margin-top:10px"><tbody>
    <tr><td>Hybrid (${m.fh.gas})</td><td class="num">${Math.round(m.galH)} gal/yr at ${FMT.gas(m.gH)}</td><td class="num">${money(m.costH)}</td></tr>
    <tr><td>Plug-in (${m.fp.gas})</td><td class="num">${Math.round(m.galP)} gal at ${FMT.gas(m.gP)} + ${Math.round(m.kwh).toLocaleString()} kWh/yr</td><td class="num">${money(m.costP)}</td></tr>
    <tr><td>Extra registration over ${S.years} yr (estimate)</td><td class="num"></td><td class="num">${money(m.regTot)}</td></tr></tbody></table>`;
  const hs=H.m.spec,ps=P.m.spec;
  $('#fnotes').innerHTML=`<div class="cct">What the money doesn't show</div>
   <ul>
    <li><b>Space:</b> ${esc(H.m.short)} has ${hs.cargo} cu ft of cargo and ${hs.rearleg} in of rear legroom. ${esc(P.m.short)} has ${ps.cargo} cu ft and ${ps.rearleg} in (<a href="${H.m.spec_src}" target="_blank" rel="noopener">${esc(H.m.short)} specs</a>, <a href="${P.m.spec_src}" target="_blank" rel="noopener">${esc(P.m.short)} specs</a>).</li>
    <li><b>Fuel grade:</b> ${m.fp.gas==='premium'?`the ${esc(P.m.short)} uses premium (${esc((m.fp.gasnote||'').replace('premium ',''))}), so its gas miles cost more per gallon.`:`both use regular.`}</li>
    <li><b>Not included:</b> resale value, insurance, loan interest on the higher price, and electric miles on the first leg of road trips.</li>
    <li><b>Registration is an estimate.</b> NH town permit fees run 18 down to 3 mills of the original sticker price, stepping down each model year (<a href="https://www.gc.nh.gov/rsa/html/XXI/261/261-153.htm" target="_blank" rel="noopener">RSA 261:153</a>). Original stickers aren't on file, so this uses the purchase prices instead and slightly understates the fee.</li>
   </ul>
   <p class="note">Sources: EPA figures via Edmunds and fueleconomy.gov (linked above) · <a href="https://gasprices.aaa.com/?state=NH" target="_blank" rel="noopener">AAA NH gas prices</a> · <a href="https://www.consumerreports.org/cars/kia/sportage-plug-in-hybrid/2026/road-test-report/" target="_blank" rel="noopener">Consumer Reports Sportage Plug-in road test</a> · <a href="https://www.caaquebec.com/en/advices/buying-or-selling-a-vehicle/road-tests/kia-sportage-phev-2024" target="_blank" rel="noopener">CAA-Quebec winter test</a>.</p>`;
}
window.FuelCalc={build,draw};
})();
