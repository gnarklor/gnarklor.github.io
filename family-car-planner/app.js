// Family Car & Money Planner. Everything the visitor types is kept in localStorage (key fcp_v1) on their device only.
(function(){
'use strict';
const KEY='fcp_v1';
const RATES={hysa:4.0,bank:0.57,asof:'Nov 2026'}; // Bankrate: top no-minimum high-yield accounts ~4%; national average savings 0.57%
const DEF={
  v:1,
  cars:[],
  plan:{extra:300,cash:1000,cushion:2000,apy:RATES.hysa,refi:7.5,dep:15,years:5,sell:0,repl:0,freed:150,gap:12},
  save:{start:2000,monthly:500,years:10,apy:RATES.hysa,open:false},
  next:{zip:'',cat:'',pt:'',maxp:'',maxmi:80000,ymin:2019,packs:[],mine:[],miles:15000,gas:2.86},
  deal:{price:25000,down:0,trade:0,owe:0,apr:9,term:60}
};
// Example household shown on a first visit, so the page isn't empty. Values are estimates (Dec 2026).
const EXAMPLE={cars:[
  {id:'e1',name:'Sentra',desc:'2026 Nissan Sentra SV · about 5k miles',pay:561,term:72,first:'2026-04',apr:'',fin:28000,bal:'',val:18500},
  {id:'e2',name:'F-150',desc:'2019 Ford F-150 Platinum · about 20k miles',paid:true,pay:'',term:'',first:'',apr:'',fin:'',bal:'',val:35000},
  {id:'e3',name:'Traverse',desc:'2025 Chevy Traverse RS · loan numbers are guesses',pay:1170,term:72,first:'2025-07',apr:11.9,fin:60000,bal:'',val:44000}]};

const clone=o=>JSON.parse(JSON.stringify(o));
function merge(a,b){for(const k in b){if(b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])&&a[k]&&typeof a[k]==='object')merge(a[k],b[k]);else a[k]=b[k]}return a}
let S=clone(DEF);
try{const raw=localStorage.getItem(KEY);if(raw)S=merge(clone(DEF),JSON.parse(raw))}catch(e){}
if(!S.cars.length&&S.isExample!==false){S.cars=clone(EXAMPLE.cars);S.isExample=true} // not saved until the visitor changes something
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}

// A private link can carry starting numbers in the #load= fragment (never sent to the server).
(function(){const m=location.hash.match(/^#load=([A-Za-z0-9_-]+)/);if(!m)return;
  try{const json=decodeURIComponent(escape(atob(m[1].replace(/-/g,'+').replace(/_/g,'/'))));const d=JSON.parse(json);
    const has=S.cars.length>0;
    if(!has||confirm('This link has starting numbers in it. Load them? They will replace the cars saved in this browser.')){S=merge(clone(S),d);save()}
  }catch(e){console.error(e)}
  history.replaceState(null,'',location.pathname+location.search)})();

const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>v==null||!isFinite(v)?'—':(v<0?'−':'')+'$'+Math.round(Math.abs(v)).toLocaleString('en-US');
const money2=v=>(v<0?'−':'')+'$'+Math.abs(v).toFixed(2);
const kfmt=v=>Math.abs(v)<1?'$0':(v<0?'−':'')+'$'+(Math.abs(v)>=1e6?(Math.abs(v)/1e6).toFixed(1)+'M':(Math.abs(v)/1000).toFixed(Math.abs(v)<10000?1:0)+'k');
const pct=v=>v==null?'—':(+v).toFixed(2).replace(/\.?0+$/,'')+'%';
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const NOW=new Date();
const monthLabel=add=>{const d=new Date(NOW.getFullYear(),NOW.getMonth()+add,1);return MON[d.getMonth()]+' '+d.getFullYear()};

// ---------- explainers ----------
const TIPS={
  apr:['APR (interest rate)','The yearly price of borrowing, as a percent of what you still owe. At 13%, every $1,000 you owe costs about $130 a year. Lower is better; used-car loans for people with good credit are often well under 10%.'],
  financed:['Amount financed','How much you actually borrowed: the car price plus add-ons (GAP, warranties, fees) plus any old loan rolled in, minus your down payment and trade-in. It\'s in a box at the top of your loan contract.'],
  total:['Total of payments','Monthly payment × number of months. It\'s what the loan costs in all if you only ever pay the minimum.'],
  balance:['Balance today','What you\'d need to pay to own the car outright today. If you leave it blank, the planner estimates it from the loan. For the exact number, ask your lender for a payoff quote.'],
  worth:['What it\'s worth','What someone would pay for the car today. A dealer trade-in offer is the low end; a private sale is the high end. Free estimates: Kelley Blue Book, Edmunds, or an instant offer from CarMax or Carvana.'],
  equity:['Equity','What the car is worth minus what you owe on it. Positive = selling it puts money in your pocket. Negative = you\'re "underwater": selling it leaves a bill.'],
  underwater:['Underwater','You owe more than the car is worth. It happens with long loans, high rates, no money down, or an old loan rolled into a new one. It shrinks as you pay down the loan faster than the car loses value.'],
  perday:['Interest per day','What the loan charges you each day right now: balance × rate ÷ 365. Every extra dollar you pay toward the balance lowers this number for good.'],
  payoff:['Payoff date','When the loan ends if you keep paying the same amount each month.'],
  interestleft:['Interest still to pay','The extra you\'ll pay on top of the balance if you only pay the minimum until the end. Paying early or refinancing cuts this.'],
  extra:['Extra each month','Money you can set aside every month on top of your current car payments. Each plan decides where it goes: savings, the worst loan, and so on.'],
  avalanche:['Worst loan first','Put every spare dollar on the loan with the highest rate while paying the minimum on the rest. When it\'s gone, roll its whole payment onto the next one. Mathematically this saves the most interest.'],
  refi:['Refinance','Replace a loan with a new one at a lower rate, often from a credit union. You keep the car; only the lender and rate change. Here you keep paying the same monthly amount, so the loan ends sooner.'],
  sell:['Sell a car','Selling pays off its loan. If the car is worth less than you owe, you pay the difference (from savings, or a small loan). The payment, insurance and gas you no longer spend go to your other goals.'],
  dep:['Cars lose value','Most cars lose roughly 10–20% of their value each year. It\'s a real cost, even though you never get a bill for it.'],
  net:['Where you\'d stand','Savings + what your cars are worth − everything you owe. It\'s the fairest way to compare plans, because selling a car, saving cash and paying a loan all show up in one number.'],
  hysa:['High-yield savings account','A regular, insured savings account, usually from an online bank, that pays about 7 times the national average rate. You can take money out any time. Look for FDIC (bank) or NCUA (credit union) insurance.'],
  apy:['APY','The yearly growth rate of savings, including interest earned on interest. 4% APY on $10,000 is about $400 in a year.'],
  compound:['Interest on interest','Each month, interest is added to your balance, and next month you earn interest on that too. Small at first, it snowballs the longer you leave it.'],
  cash:['Cash at home','Safe from the bank, but it earns nothing, and prices rise about 2–3% a year, so it buys a little less every year. It can also be lost, stolen or burned, with no insurance.'],
  bankavg:['Typical bank savings','The national average savings rate (about 0.57% in Nov 2026). Most big-bank accounts pay close to this.'],
  inflation:['Inflation','Prices go up over time. If your money grows slower than prices, you\'re slowly losing buying power even if the number in the account goes up.'],
  gap:['GAP insurance','If the car is totaled or stolen while you\'re underwater, regular insurance pays only what it\'s worth. GAP covers the difference you\'d still owe. Dealers often charge much more for it than your car insurer would.'],
  negeq:['Rolling over negative equity','When you trade in a car you\'re underwater on, the dealer pays off the old loan and adds what\'s left over to your new loan. You end up paying interest on a car you don\'t own anymore.'],
  deal:['Check a deal','Enter the numbers from a buyer\'s order before you sign. The planner shows the payment, the total cost, and any old debt hiding inside the new loan.'],
  mpg:['Miles per gallon','EPA combined rating for the most common version. Real-world mileage varies with speed, AC and driving style.'],
  phev:['Plug-in hybrid','Runs on battery power for a set number of miles after charging, then drives like a regular hybrid. It saves the most if you plug in every night and drive short days.'],
  hybrid:['Hybrid','Uses a battery and electric motor to help the gas engine. No plugging in. It saves most in stop-and-go driving.'],
  horizon:['Years to compare','How far ahead to compare the plans. Longer horizons favor plans that cost more now but save every month.'],
  cushion:['Savings cushion','Money you always keep in savings for emergencies. In the pay-down plans, savings above this amount go toward the highest-rate loan; the cushion itself is never touched.'],
  repl:['Replacement car','If you sell a car you still need, you might replace it with a cheaper one bought with cash. 0 means you keep one fewer car.']
};
function q(k){return TIPS[k]?`<button type="button" class="q" data-t="${k}" aria-label="What is ${esc(TIPS[k][0])}?">?</button>`:''}
let pop=null,popFor=null,hideT=null,shownAt=0;
function showTip(btn){const k=btn.dataset.t,t=TIPS[k];if(!t)return;clearTimeout(hideT);if(popFor!==btn||!pop||pop.style.display!=='block')shownAt=Date.now();
  if(!pop){pop=document.createElement('div');pop.className='pop';pop.setAttribute('role','tooltip');pop.onmouseenter=()=>clearTimeout(hideT);pop.onmouseleave=()=>hideTip(200);document.body.appendChild(pop)}
  pop.innerHTML=`<b>${esc(t[0])}</b>${esc(t[1])}<br><a href="learn.html#${k}">Learn more →</a>`;popFor=btn;pop.style.display='block';
  const r=btn.getBoundingClientRect(),w=Math.min(300,innerWidth-24);pop.style.maxWidth=w+'px';
  let x=r.left+scrollX-10;if(x+w>scrollX+innerWidth-12)x=scrollX+innerWidth-12-w;pop.style.left=Math.max(scrollX+12,x)+'px';
  const below=r.bottom+scrollY+8;pop.style.top=below+'px'}
function hideTip(d){clearTimeout(hideT);hideT=setTimeout(()=>{if(pop)pop.style.display='none';popFor=null},d||0)}
document.addEventListener('mouseover',e=>{const b=e.target.closest('.q[data-t]');if(b)showTip(b)});
document.addEventListener('mouseout',e=>{const b=e.target.closest('.q[data-t]');if(b)hideTip(250)});
document.addEventListener('focusin',e=>{const b=e.target.closest('.q[data-t]');if(b)showTip(b)});
document.addEventListener('click',e=>{const b=e.target.closest('.q[data-t]');if(b){e.preventDefault();if(popFor===b&&pop.style.display==='block'&&Date.now()-shownAt>600)hideTip();else showTip(b);return}if(pop&&!e.target.closest('.pop'))hideTip()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')hideTip()});

// ---------- loan math ----------
const mrate=apr=>apr/1200;
function pmtFor(P,apr,n){const r=mrate(apr);return r?P*r/(1-Math.pow(1+r,-n)):P/n}
function pvFor(pay,apr,n){const r=mrate(apr);return r?pay*(1-Math.pow(1+r,-n))/r:pay*n}
function balAfter(P,apr,pay,k){const r=mrate(apr);let b=P;for(let i=0;i<k&&b>0;i++)b=b*(1+r)-pay;return Math.max(0,b)}
function solveApr(P,pay,n){if(pay*n<=P)return 0;let lo=0,hi=100;for(let i=0;i<80;i++){const m=(lo+hi)/2;if(pvFor(pay,m,n)>P)lo=m;else hi=m}return (lo+hi)/2}
function amort(bal,apr,pay){const r=mrate(apr);let b=bal,n=0,int=0;if(b<=0)return{n:0,int:0};if(pay<=b*r)return{n:Infinity,int:Infinity};
  while(b>0.005&&n<900){const i=b*r;int+=i;b=b+i-pay;n++}return{n,int}}
function paymentsMade(first,term){if(!/^\d{4}-\d{2}$/.test(first||''))return 0;const [y,m]=first.split('-').map(Number);
  const d=(NOW.getFullYear()-y)*12+(NOW.getMonth()+1-m)+1;return Math.max(0,Math.min(term||0,d))}
const num=v=>v===''||v==null||isNaN(+v)?null:+v;

function derive(c){
  if(c.paid){const val=num(c.val);return {paid:true,ok:true,pay:0,term:0,apr:0,bal:0,val,equity:val,n:0,int:0,perDay:0,warn:[]}}
  const pay=num(c.pay)||0,term=num(c.term)||0,val=num(c.val);let apr=num(c.apr),fin=num(c.fin);
  const o={pay,term,val,warn:[]};
  if(fin!=null&&pay&&term&&fin>=pay*term)o.warn.push(`The amount financed (${money(fin)}) can't be more than ${money(pay)} × ${term} months = ${money(pay*term)}. Check the number on the contract.`);
  if(apr==null&&fin&&pay&&term&&fin<pay*term){apr=solveApr(fin,pay,term);o.aprSolved=true}
  if(fin==null&&apr!=null&&pay&&term)fin=pvFor(pay,apr,term),o.finSolved=true;
  o.apr=apr;o.fin=fin;o.made=paymentsMade(c.first,term);
  if(num(c.bal)!=null){o.bal=num(c.bal);o.balEst=false}
  else if(fin!=null&&apr!=null&&pay){o.bal=balAfter(fin,apr,pay,o.made);o.balEst=true}
  else o.bal=null;
  o.total=pay*term;
  if(o.bal!=null&&apr!=null&&pay){const a=amort(o.bal,apr,pay);o.n=a.n;o.int=a.int;o.perDay=o.bal*apr/100/365}
  if(o.bal!=null&&val!=null)o.equity=val-o.bal;
  o.ok=o.bal!=null&&apr!=null&&pay>0;
  return o;
}

// ---------- tabs ----------
const TABS=['cars','ways','save','next','fuel'];
let current='cars';
document.querySelectorAll('.tab').forEach(t=>t.onclick=()=>go(t.dataset.tab));
function go(k){current=k;document.querySelectorAll('.tab').forEach(x=>x.setAttribute('aria-selected',x.dataset.tab===k));
  TABS.forEach(t=>$('#tab-'+t).classList.toggle('hidden',t!==k));hideTip();
  ({cars:drawCars,ways:drawWays,save:drawSave,next:drawNext,fuel:()=>window.FuelCalc&&FuelCalc.show()})[k]();
  try{sessionStorage.setItem('fcp_tab',k)}catch(e){}}

// field helpers
function fld(label,key,val,{tip,pre,suf,step='any',type='number',hint,ph,cls=''}={}){
  return `<label class="f ${cls}"><span>${label} ${tip?q(tip):''}</span><span class="${pre?'pre':''}${suf?' suf':''}" ${pre?`data-p="${pre}"`:''} ${suf?`data-s="${suf}"`:''} style="display:block;font-weight:400"><input type="${type}" data-k="${key}" value="${esc(val??'')}" ${type==='number'?`step="${step}" inputmode="decimal"`:''} ${ph?`placeholder="${esc(ph)}"`:''}></span>${hint?`<span class="h">${hint}</span>`:''}</label>`}
function slider(label,key,val,min,max,step,fmt,{tip,hint}={}){
  return `<div class="sl"><div class="fl"><span>${label} ${tip?q(tip):''}</span><output>${fmt(val)}</output></div><input type="range" data-k="${key}" min="${min}" max="${max}" step="${step}" value="${val}" aria-label="${esc(label)}">${hint?`<div class="h">${hint}</div>`:''}</div>`}
function wire(root,obj,onchange,fmts){root.querySelectorAll('input[data-k],select[data-k]').forEach(i=>{
  const ev=i.type==='range'||i.tagName==='SELECT'?'input':'input';
  i.addEventListener(ev,()=>{const k=i.dataset.k;let v=i.value;if(i.type==='number'||i.type==='range')v=v===''?'':+v;obj[k]=v;
    if(i.type==='range'&&fmts&&fmts[k]){i.parentElement.querySelector('output').textContent=fmts[k](v)}save();onchange(k,i)})})}

// ---------- 1. your cars ----------
function drawCars(){
  const el=$('#tab-cars');
  if(!S.cars.length){el.innerHTML=`<div class="card"><h2>Start with the cars you have</h2><p class="sub">Add each car you own, paid off or not. For a car with a loan, you need three things from the loan paperwork or the lender's app: the monthly payment, the number of months, and either the interest rate (APR) or the amount financed. Not sure? Add what you know; the planner fills in the rest.</p>
    <div class="row"><button class="btn go" id="addcar">+ Add a car</button><button class="btn" id="example">Try it with example numbers</button></div></div>`;
    $('#addcar').onclick=()=>{addCar();drawCars()};$('#example').onclick=()=>{S.cars=clone(EXAMPLE.cars);S.isExample=true;save();drawCars()};return}
  el.innerHTML=`${S.isExample?`<div class="callout" style="margin-bottom:14px"><b>These are example numbers</b> for a family with three cars, so you can see how the planner works. Type over them with your own, or <button class="btn" id="blank" style="vertical-align:middle">start with a blank page</button></div>`:''}
   <div id="carhero"></div><div class="g2" id="carlist" style="margin-top:14px">${S.cars.map((c,i)=>carCard(c,i)).join('')}</div>
   <div class="row" style="margin-top:14px"><button class="btn go" id="addcar">+ Add another car</button><button class="btn" id="towork">Next: compare ways out →</button></div>`;
  $('#addcar').onclick=()=>{S.isExample=false;addCar();drawCars()};$('#towork').onclick=()=>go('ways');
  if($('#blank'))$('#blank').onclick=()=>{S.cars=[];S.isExample=false;save();drawCars()};
  S.cars.forEach((c,i)=>{const card=$('#car-'+i);
    wire(card,c,()=>{if(S.isExample){S.isExample=false;save()}updCar(i);drawCarHero()});
    card.querySelector('[data-paid]').onchange=e=>{c.paid=e.target.checked;S.isExample=false;save();drawCars()};
    card.querySelector('.x').onclick=()=>{if(confirm(`Remove ${c.name||'this car'}?`)){S.cars.splice(i,1);save();drawCars()}};
    updCar(i)});
  drawCarHero();
}
function addCar(){S.cars.push({id:'c'+Date.now(),name:'Car '+(S.cars.length+1),desc:'',pay:'',term:72,first:'',apr:'',fin:'',bal:'',val:''});save()}
function carCard(c,i){
  return `<div class="card carcard" id="car-${i}">
   <button class="btn x danger" aria-label="Remove this car">Remove</button>
   <div class="fields" style="grid-template-columns:1fr 1.6fr;margin-right:80px">${fld('Nickname','name',c.name,{type:'text'})}${fld('Year, make, model','desc',c.desc,{type:'text',ph:'e.g. 2022 Honda Pilot EX'})}</div>
   <label class="row" style="margin-top:10px;font-weight:600;gap:6px"><input type="checkbox" data-paid ${c.paid?'checked':''}> Paid off (no loan)</label>
   ${c.paid?`<div class="sec"><div class="fields">${fld('What the car is worth','val',c.val,{tip:'worth',pre:'$',step:100,hint:'<a href="https://www.kbb.com/whats-my-car-worth/" target="_blank" rel="noopener">KBB</a> · <a href="https://www.edmunds.com/appraisal/" target="_blank" rel="noopener">Edmunds</a> · <a href="https://www.carmax.com/sell-my-car" target="_blank" rel="noopener">CarMax offer</a>'})}</div></div>`:`
   <div class="sec"><h4>The loan</h4><div class="fields">
    ${fld('Monthly payment','pay',c.pay,{pre:'$',step:1})}
    ${fld('Loan length','term',c.term,{suf:'mo',step:1})}
    ${fld('First payment','first',c.first,{type:'month',hint:'Month and year'})}
    ${fld('Interest rate (APR)','apr',c.apr,{tip:'apr',suf:'%',step:0.01,hint:'Leave blank if you don\'t know it'})}
    ${fld('Amount financed','fin',c.fin,{tip:'financed',pre:'$',step:1,hint:'From the contract'})}
    ${fld('Balance today','bal',c.bal,{tip:'balance',pre:'$',step:1,hint:'Optional: payoff quote'})}
    ${fld('What the car is worth','val',c.val,{tip:'worth',pre:'$',step:100,hint:'<a href="https://www.kbb.com/whats-my-car-worth/" target="_blank" rel="noopener">KBB</a> · <a href="https://www.edmunds.com/appraisal/" target="_blank" rel="noopener">Edmunds</a> · <a href="https://www.carmax.com/sell-my-car" target="_blank" rel="noopener">CarMax offer</a>'})}
   </div>
   <details class="helper"><summary>Where do I find these numbers?</summary>
    <p class="note" style="font-size:var(--text-sm);color:var(--ink-2)">Your loan contract (usually called a <b>Retail Installment Sales Contract</b>) has four boxes near the top: <b>Annual Percentage Rate</b>, <b>Finance Charge</b>, <b>Amount Financed</b> and <b>Total of Payments</b>. Enter the APR or the Amount Financed (or both). Lost it? Log into the lender's app or call them: they can tell you the rate and give you a payoff quote, which is the exact balance today. The contract also has an itemized list showing what you were charged for add-ons such as GAP or a warranty, and how much old loan was rolled in. ${q('negeq')}</p></details>
   </div>`}
   <div class="sec"><h4>${c.paid?'What it means for you':'What this loan is costing you'}</h4><div class="out"></div></div></div>`}
function updCar(i){
  const c=S.cars[i],d=derive(c),out=$('#car-'+i+' .out');if(!out)return;
  if(d.paid){out.innerHTML=`<div class="kpis"><div class="kpi good"><div class="k">Payment</div><div class="v">$0</div><div class="s">no interest</div></div><div class="kpi good"><div class="k">Equity ${q('equity')}</div><div class="v">${money(d.val)}</div><div class="s">all of its value is yours</div></div></div>
    <p class="note">A paid-off car is money you can use. Selling it could pay off a high-rate loan; see the "Sell a car" plan on Ways out.</p>`;return}
  if(!d.ok){out.innerHTML=`<p class="note">Enter the monthly payment, the loan length, and either the APR or the amount financed to see the numbers.</p>${d.warn.map(w=>`<p class="callout bad" style="margin-top:8px">${esc(w)}</p>`).join('')}`;return}
  const hi=d.apr>=10,uw=d.equity!=null&&d.equity<0;
  const k=(lab,v,s,cls,tip)=>`<div class="kpi ${cls||''}"><div class="k">${lab} ${tip?q(tip):''}</div><div class="v">${v}</div>${s?`<div class="s">${s}</div>`:''}</div>`;
  out.innerHTML=`<div class="kpis">
    ${k('Rate',pct(d.apr),d.aprSolved?'worked out from your payment':hi?'high':'',hi?'bad':'','apr')}
    ${k('Owe today',money(d.bal),d.balEst?`estimate · ${d.made} of ${d.term} paid`:'from your payoff quote','','balance')}
    ${d.equity!=null?k(uw?'Underwater':'Equity',money(Math.abs(d.equity)),uw?'owe more than it\'s worth':'worth more than you owe',uw?'bad':'good',uw?'underwater':'equity'):k('Equity','—','enter what it\'s worth','','equity')}
    ${k('Interest per day',money2(d.perDay||0),money((d.perDay||0)*30.4)+' a month','','perday')}
    ${k('Interest still to pay',isFinite(d.int)?money(d.int):'never paid off','if you pay the minimum',d.int>3000?'bad':'','interestleft')}
    ${k('Paid off',isFinite(d.n)?monthLabel(d.n):'—',isFinite(d.n)?`${d.n} more payments`:'','','payoff')}
   </div>
   <p class="note">${d.fin?`Borrowed ${money(d.fin)}${d.finSolved?' (worked out from the rate)':''}. `:''}${d.total?`All ${d.term} payments add up to <b>${money(d.total)}</b> ${q('total')}${d.fin?`, so the loan costs <b>${money(d.total-d.fin)}</b> in interest if it runs the full term.`:'.'}`:''}</p>
   ${d.warn.map(w=>`<p class="callout bad" style="margin-top:8px">${esc(w)}</p>`).join('')}`;
}
function carsDerived(){return S.cars.map(c=>({c,d:derive(c)})).filter(x=>x.d.ok)}
function drawCarHero(){
  const all=carsDerived(),L=all.filter(x=>x.d.bal>0),h=$('#carhero');if(!h)return;
  if(!L.length){h.innerHTML='';return}
  const int=L.reduce((a,x)=>a+(isFinite(x.d.int)?x.d.int:0),0),day=L.reduce((a,x)=>a+(x.d.perDay||0),0),owe=L.reduce((a,x)=>a+x.d.bal,0);
  const uw=L.filter(x=>x.d.equity!=null&&x.d.equity<0),paid=all.filter(x=>x.d.paid);
  const list=a=>a.length<2?a[0]:a.slice(0,-1).join(', ')+' and '+a[a.length-1];
  h.innerHTML=`<a class="hero warnh" href="learn.html#interest" style="text-decoration:none">
    <div class="eyebrow">If you keep paying the minimum</div>
    <div class="big">${money(int)}</div>
    <div class="lead">more in interest before ${L.length>1?'these loans are':'this loan is'} paid off. Right now that's <b>${money2(day)} a day</b>. You owe ${money(owe)} in all.${uw.length?` You're <b>underwater</b> on ${list(uw.map(x=>`${esc(x.c.name)} (${money(-x.d.equity)})`))}.`:''}${paid.length?` ${list(paid.map(x=>esc(x.c.name)))} ${paid.length>1?'are':'is'} paid off, worth about ${money(paid.reduce((a,x)=>a+(x.d.val||0),0))}.`:''}</div>
    <span class="more">How interest works →</span></a>`;
}

// ---------- 2. ways out ----------
const SCEN=[
  {k:'keep',t:'Keep paying as usual',c:'var(--s3)',d:'Pay the minimum on every loan. Your extra money goes into savings.'},
  {k:'aval',t:'Pay off the worst loan first',c:'var(--s2)',tip:'avalanche',d:'Extra money, and savings above your cushion, go to the highest-rate loan. When it\'s gone, its payment rolls onto the next.'},
  {k:'refi',t:'Refinance, then worst first',c:'var(--s1)',tip:'refi',d:'Move loans above the new rate to a cheaper lender, keep paying the same amount, and put extra on the worst loan.'},
  {k:'sell',t:'Sell a car',c:'var(--s4)',tip:'sell',d:''}
];
function sim(L,P,mode){
  const loans=L.map(x=>({bal:x.d.bal,apr:x.d.apr,pay:x.d.pay}));let vals=L.map(x=>x.d.val??0);
  let cash=+P.cash||0,budget=loans.reduce((a,l)=>a+l.pay,0)+(+P.extra||0);
  let intPaid=0,intEarned=0,debtFree=null,soldNote='';
  if(mode==='refi')loans.forEach(l=>{if(l.bal>0&&+P.refi<l.apr)l.apr=+P.refi});
  if(mode==='sell'){const i=Math.min(+P.sell||0,loans.length-1);const gapAmt=vals[i]-loans[i].bal;cash+=gapAmt;loans[i].bal=0;loans[i].pay=0;vals[i]=0;budget+=(+P.freed||0);
    if(+P.repl>0){cash-=+P.repl;vals.push(+P.repl)}soldNote=gapAmt}
  const H=(+P.years||5)*12,dep=Math.pow(1-(+P.dep||0)/100,1/12),ar=Math.pow(1+(+P.apy||0)/100,1/12)-1,gr=(+P.gap||0)/1200;
  const net=()=>cash+vals.reduce((a,b)=>a+b,0)-loans.reduce((a,l)=>a+l.bal,0);
  const series=[net()];let atH=null;
  for(let m=1;m<=Math.max(H,600);m++){
    loans.forEach(l=>{if(l.bal>0){const i=l.bal*l.apr/1200;l.bal+=i;intPaid+=i}});
    if(cash>=0){const e=cash*ar;cash+=e;if(m<=H)intEarned+=e}else{const i=-cash*gr;cash-=i;intPaid+=i}
    let left=budget;
    loans.forEach(l=>{const p=Math.min(l.pay,l.bal);l.bal-=p;left-=p});
    if(mode!=='keep'){
      const spare=Math.max(0,cash-(+P.cushion||0));cash-=spare;left+=spare; // savings above the cushion also go to the debt
      while(left>0.005){let best=null,ba=-1;loans.forEach(l=>{if(l.bal>0.005&&l.apr>+P.apy&&l.apr>ba){ba=l.apr;best=l}});
        if(cash<-0.005&&+P.gap>ba){const p=Math.min(left,-cash);cash+=p;left-=p;continue}
        if(!best)break;const p=Math.min(left,best.bal);best.bal-=p;left-=p}
    }
    cash+=left;
    vals=vals.map(v=>v*dep);
    const debt=loans.reduce((a,l)=>a+l.bal,0)+Math.max(0,-cash);
    if(debtFree==null&&debt<1)debtFree=m;
    if(m<=H)series.push(net());
    if(m===H)atH={cash,debt,vals:vals.reduce((a,b)=>a+b,0),net:net(),intPaid,intEarned};
    if(m>=H&&debtFree!=null)break;
  }
  return {mode,series,debtFree,intPaidAll:intPaid,atH,soldNote};
}
function drawWays(){
  const el=$('#tab-ways'),L=carsDerived(),P=S.plan;
  if(!L.length){el.innerHTML=`<div class="card"><h2>First, add your cars</h2><p class="sub">The plans compare what happens to your loans, so they need at least one car with a loan.</p><button class="btn go" onclick="document.querySelector('[data-tab=cars]').click()">Go to Your cars now</button></div>`;return}
  if(+P.sell>=L.length)P.sell=0;
  const fm={years:v=>v+(v==1?' year':' years'),dep:v=>v+'% a year',apy:v=>pct(v),refi:v=>pct(v),gap:v=>pct(v)};
  el.innerHTML=`<div class="calc"><div class="card">
     <h3 class="ch">Your money</h3>
     <div class="fields" style="grid-template-columns:1fr 1fr">
      ${fld('Extra each month','extra',P.extra,{tip:'extra',pre:'$',step:25,hint:'On top of car payments'})}
      ${fld('Cash saved now','cash',P.cash,{pre:'$',step:100,hint:'At home or in the bank'})}
      ${fld('Keep as a cushion','cushion',P.cushion,{tip:'cushion',pre:'$',step:250,hint:'Never spent on loans',cls:'wide'})}
     </div>
     ${slider('Years to compare','years',P.years,1,10,1,fm.years,{tip:'horizon'})}
     <h3 class="ch">If you sell a car</h3>
     <div class="fields" style="grid-template-columns:1fr 1fr">
      <label class="f wide"><span>Which car ${q('sell')}</span><select data-k="sell">${L.map((x,i)=>`<option value="${i}" ${+P.sell===i?'selected':''}>${esc(x.c.name||'Car '+(i+1))}${x.c.desc?' · '+esc(x.c.desc):''}</option>`).join('')}</select></label>
      ${fld('Replace it with a cash car','repl',P.repl,{tip:'repl',pre:'$',step:500,hint:'0 = one fewer car'})}
      ${fld('Monthly costs you\'d stop paying','freed',P.freed,{pre:'$',step:10,hint:'Its insurance, gas, upkeep'})}
     </div>
     <details class="helper"><summary>Rates and assumptions</summary>
      ${slider('Savings account rate (APY)','apy',P.apy,0,6,0.05,fm.apy,{tip:'hysa',hint:`Default ${RATES.hysa}%: typical top high-yield account, ${RATES.asof}.`})}
      ${slider('Refinance rate','refi',P.refi,3,20,0.25,fm.refi,{tip:'refi',hint:'Credit unions often beat dealer rates. Get a real quote; it depends on your credit.'})}
      ${slider('Cars lose value','dep',P.dep,0,30,1,fm.dep,{tip:'dep'})}
      ${slider('Rate if selling leaves you short','gap',P.gap,0,30,0.5,fm.gap,{hint:'If you\'re underwater and short on cash, the gap is borrowed at this rate and paid off first.'})}
     </details>
    </div>
    <div class="grid" style="min-width:0"><div id="wverdict"></div><div class="g2" id="wcards" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr))"></div>
     <div class="card chart"><div class="eyebrow" style="display:flex;gap:6px;align-items:center">Where you'd stand, month by month ${q('net')}</div><div id="wchart"></div><div class="legend" id="wleg"></div></div>
     <p class="note">Every plan spends the same money each month: your current car payments plus the extra. Selling also frees up that car's insurance and gas money. Car values drop ${P.dep}% a year. Taxes and fees are left out.</p></div></div>`;
  wire(el,P,(k)=>{if(k==='sell')P.sell=+P.sell;drawWaysOut()},fm);
  drawWaysOut();
}
function drawWaysOut(){
  const L=carsDerived(),P=S.plan;if(!$('#wcards'))return;
  const R=SCEN.map(s=>({s,r:sim(L,P,s.k)}));
  const base=R[0].r.atH.net,best=R.reduce((a,b)=>b.r.atH.net>a.r.atH.net?b:a);
  const anyRefi=L.some(x=>x.d.apr>+P.refi);
  const sellName=esc(L[+P.sell]?.c.name||'a car');
  $('#wcards').innerHTML=R.map(({s,r})=>{const a=r.atH,diff=a.net-base;const isBest=s===best.s&&diff>1;
    let desc=s.d;if(s.k==='sell'){const g=r.soldNote;desc=`Sell ${sellName} now${g<0?`; you'd need ${money(-g)} to cover being underwater`:`; it brings in ${money(g)}${L[+P.sell]&&L[+P.sell].d.bal>0?' after its loan is paid':''}, which goes to the worst loan`}.${+P.repl>0?` Buy a ${money(+P.repl)} car with cash.`:L.length>1?` You'd be down to ${L.length===2?'one car':(L.length-1)+' cars'}.`:' You\'d have no car.'}`}
    if(s.k==='refi'&&!anyRefi)desc=`None of your loans is above ${pct(P.refi)}, so this is the same as paying the worst loan first.`;
    return `<div class="card scen" style="--c:${s.c}"><h3><span>${s.t} ${s.tip?q(s.tip):''}</span>${isBest?'<span class="tag">Best</span>':''}</h3><p class="desc">${desc}</p>
     <div class="srow"><span>Debt-free</span><b>${r.debtFree?monthLabel(r.debtFree):'not in 50 yrs'}</b></div>
     <div class="srow"><span>Interest you'd pay</span><b class="neg">${money(r.intPaidAll)}</b></div>
     <div class="srow"><span>Savings in ${P.years} yr</span><b>${money(Math.max(0,a.cash))}</b></div>
     <div class="srow"><span>Interest earned</span><b class="pos">${money(a.intEarned)}</b></div>
     <div class="srow"><span>Where you'd stand ${q('net')}</span><b>${money(a.net)}</b></div>
     ${s.k!=='keep'?`<div class="srow"><span>vs. keep paying</span><b class="${diff>=0?'pos':'neg'}">${diff>=0?'+':'−'}${money(Math.abs(diff)).replace('−','')}</b></div>`:''}</div>`}).join('');
  const bd=best.r.atH.net-base;
  $('#wverdict').innerHTML=bd>1?`<div class="callout good"><b>${esc(best.s.t)}</b> leaves you about <b>${money(bd)}</b> better off in ${P.years} years than keeping things as they are, and you'd pay <b>${money(R[0].r.intPaidAll-best.r.intPaidAll)}</b> less interest. ${best.r.debtFree?`You'd be free of car debt by <b>${monthLabel(best.r.debtFree)}</b>.`:''}</div>`
    :`<div class="callout">With these numbers, keeping things as they are comes out about even with the other plans. Try a bigger monthly extra, or check the refinance rate.</div>`;
  lineChart($('#wchart'),R.map(({s,r})=>({c:s.c,name:s.t,pts:r.series.map((v,i)=>[i/12,v])})),{xmax:P.years,xl:'years from now'});
  $('#wleg').innerHTML=R.map(({s})=>`<span><i style="background:${s.c}"></i>${esc(s.t)}</span>`).join('');
}

// ---------- shared line chart ----------
function lineChart(el,lines,{xmax,xl,yfmt=kfmt,endLabels=false}){
  const W=Math.max(300,el.clientWidth||640),H=Math.round(Math.min(320,Math.max(220,W*0.45))),pl=56,pr=endLabels?92:14,pt=12,pb=36;
  const all=lines.flatMap(l=>l.pts.map(p=>p[1]));let lo=Math.min(0,...all),hi=Math.max(0,...all);const pad=(hi-lo)*0.06||100;lo-=pad;hi+=pad;
  const X=x=>pl+(W-pl-pr)*x/xmax,Y=v=>pt+(H-pt-pb)*(hi-v)/(hi-lo);
  const step=Math.pow(10,Math.floor(Math.log10((hi-lo)/4)));const st=[1,2,2.5,5,10].map(x=>x*step).find(x=>(hi-lo)/x<=6);
  let g='';for(let v=Math.ceil(lo/st)*st;v<=hi;v+=st){g+=`<line x1="${pl}" x2="${W-pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="${Math.abs(v)<1e-6?'var(--ink-3)':'var(--line)'}" ${Math.abs(v)<1e-6?'stroke-width="1.5"':''}/><text x="${pl-6}" y="${Y(v)+4}" text-anchor="end" class="ax">${yfmt(v)}</text>`}
  const xs=xmax<=10?1:xmax<=20?2:5;for(let x=0;x<=xmax;x+=xs)g+=`<text x="${X(x)}" y="${H-18}" text-anchor="middle" class="ax">${x}</text>`;
  g+=`<text x="${(pl+W-pr)/2}" y="${H-3}" text-anchor="middle" class="ax">${esc(xl)} →</text>`;
  const ends=[];
  lines.forEach(l=>{g+=`<path d="${l.pts.map((p,i)=>(i?'L':'M')+X(p[0]).toFixed(1)+','+Y(p[1]).toFixed(1)).join('')}" fill="none" stroke="${l.c}" stroke-width="${l.w||2.5}" ${l.dash?'stroke-dasharray="5 4"':''} stroke-linejoin="round"/>`;const e=l.pts[l.pts.length-1];ends.push({y:Y(e[1]),v:e[1],c:l.c,x:X(e[0])})});
  if(endLabels){ends.sort((a,b)=>a.y-b.y);for(let i=1;i<ends.length;i++)if(ends[i].y-ends[i-1].y<14)ends[i].y=ends[i-1].y+14;ends.forEach(e=>g+=`<text x="${e.x+6}" y="${e.y+4}" class="axb" style="fill:${e.c}">${money(e.v)}</text>`)}
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Line chart">${g}</svg>`;
}

// ---------- 3. savings ----------
function fv(start,monthly,apy,years){const r=Math.pow(1+apy/100,1/12)-1,n=Math.round(years*12);let b=start;const pts=[[0,b]];for(let m=1;m<=n;m++){b=b*(1+r)+monthly;if(m%12===0||m===n)pts.push([m/12,b])}return {b,pts}}
function drawSave(){
  const el=$('#tab-save'),V=S.save;
  const fm={start:v=>money(v),monthly:v=>money(v)+'/mo',years:v=>v+(v==1?' year':' years'),apy:v=>pct(v)};
  el.innerHTML=`<button class="hero" id="shero" aria-expanded="${!!V.open}"></button>
   <div id="sdetail" class="${V.open?'':'hidden'}" style="margin-top:14px"><div class="calc"><div class="card">
     <h3 class="ch">Try your own numbers</h3>
     ${slider('Starting amount','start',V.start,0,50000,250,fm.start)}
     ${slider('Added each month','monthly',V.monthly,0,5000,25,fm.monthly,{tip:'extra'})}
     ${slider('Years','years',V.years,1,30,1,fm.years)}
     ${slider('High-yield rate (APY)','apy',V.apy,0,6,0.05,fm.apy,{tip:'apy',hint:`Default ${RATES.hysa}%: what top high-yield accounts paid in ${RATES.asof}. Rates change; check before you open one.`})}
    </div>
    <div class="grid" style="min-width:0">
     <div class="card chart"><div class="eyebrow">How the same money grows in different places</div><div id="schart"></div><div class="legend" id="sleg"></div></div>
     <div class="card"><div class="eyebrow">Where to keep it</div><div class="tablewrap"><table id="stab"></table></div>
      <p class="note">Same deposits every row: ${money(V.start)} to start plus ${money(V.monthly)} a month. Cash at home doesn't grow, and prices rise about 2–3% a year ${q('inflation')}, so it buys less over time.</p></div>
     <div class="callout"><b>Why does it speed up?</b> Interest is added every month, then next month you earn interest on that interest too. <a href="learn.html#compound">See how compounding works →</a><br><br><b>Got car loans?</b> Paying down a loan "earns" its interest rate, guaranteed. A 13% loan beats any savings account, so many people keep a small safety cushion in savings and send the rest to the loan. Compare it on <a href="#" id="tow">Ways out</a>.</div>
    </div></div></div>`;
  $('#shero').onclick=()=>{V.open=!V.open;save();$('#sdetail').classList.toggle('hidden',!V.open);$('#shero').setAttribute('aria-expanded',V.open);drawSaveOut();if(V.open)$('#sdetail').scrollIntoView({behavior:'smooth',block:'start'})};
  $('#tow').onclick=e=>{e.preventDefault();go('ways')};
  wire(el,V,drawSaveOut,fm);
  drawSaveOut();
}
function drawSaveOut(){
  const V=S.save;const hy=fv(V.start,V.monthly,V.apy,V.years),bk=fv(V.start,V.monthly,RATES.bank,V.years),cs=fv(V.start,V.monthly,0,V.years);
  const gain=hy.b-cs.b;
  $('#shero').innerHTML=`<div class="eyebrow">${money(V.monthly)} a month for ${V.years} years, in a high-yield savings account</div>
   <div class="big">${money(hy.b)}</div>
   <div class="lead">That's <b>${money(gain)} more</b> than keeping the same cash at home, just for putting it somewhere that pays interest. You can still take it out any time.</div>
   <span class="more">${V.open?'Hide the details ↑':'See how it grows and change the numbers ↓'}</span>`;
  if(!V.open)return;
  const L=carsDerived().filter(x=>x.d.bal>0).sort((a,b)=>b.d.apr-a.d.apr),worst=L[0];
  const rows=[['Cash at home',0,cs,'cash'],['Typical bank savings',RATES.bank,bk,'bankavg'],['High-yield savings',V.apy,hy,'hysa']];
  let loanRow='';
  if(worst){const d=worst.d,base=amort(d.bal,d.apr,d.pay),fast=amort(Math.max(0,d.bal-V.start),d.apr,d.pay+V.monthly);
    loanRow=`<tr><td>Putting it toward ${esc(worst.c.name)}'s loan first ${q('avalanche')}</td><td class="num">${pct(d.apr)}</td><td colspan="2" class="num pos" style="white-space:normal">saves ${money(base.int-fast.int)} interest; paid off ${base.n-fast.n} months sooner, then save its payment too</td></tr>`}
  $('#stab').innerHTML=`<thead><tr><th>Where</th><th class="num">Rate</th><th class="num">After ${V.years} yr</th><th class="num">More than cash</th></tr></thead><tbody>${rows.map(r=>`<tr class="${r[3]==='hysa'?'me':''}"><td>${r[0]} ${q(r[3])}</td><td class="num">${pct(r[1])}</td><td class="num">${money(r[2].b)}</td><td class="num ${r[2].b-cs.b>0?'pos':''}">${money(r[2].b-cs.b)}</td></tr>`).join('')}${loanRow}</tbody>`;
  const lines=[{c:'var(--ink-3)',name:'Cash at home',pts:cs.pts,dash:true},{c:'var(--s2)',name:'Typical bank',pts:bk.pts},{c:'var(--accent)',name:'High-yield savings',pts:hy.pts,w:3.5}];
  lineChart($('#schart'),lines,{xmax:V.years,xl:'years',endLabels:true});
  $('#sleg').innerHTML=lines.map(l=>`<span><i style="background:${l.c}"></i>${l.name}</span>`).join('');
}

// ---------- 4. next car ----------
let CAT=null;const PACKS={};
async function loadCatalog(){if(CAT)return CAT;const r=await fetch('cars.json');CAT=await r.json();
  for(const id of S.next.packs){try{await loadPack(id)}catch(e){console.error(e)}}return CAT}
async function loadPack(id){if(PACKS[id])return PACKS[id];const p=CAT.packs.find(x=>x.id===id);if(!p)return null;const r=await fetch(p.file);PACKS[id]=await r.json();return PACKS[id]}
function allCats(){const c=[...CAT.categories];Object.values(PACKS).forEach(p=>p.categories.forEach(x=>{if(!c.find(y=>y.id===x.id))c.push(x)}));
  if(S.next.mine.some(m=>!c.find(y=>y.id===m.cat)))c.push({id:'mine',name:'Models you added'});return c}
function allModels(){const m=[...CAT.models];Object.values(PACKS).forEach(p=>m.push(...p.models));S.next.mine.forEach(x=>m.push({...x,mine:true}));return m}
const slug=s=>String(s).toLowerCase().replace(/\+/g,'_plus').replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'');
function ccURL(m){const N=S.next;const q=[`makes[]=${slug(m.make)}`];
  const mds=m.cc||[...new Set(m.v.map(v=>v.cc||slug(m.model)))];mds.forEach(x=>q.push(`models[]=${x.includes('-')?x:slug(m.make)+'-'+x}`));
  q.push('stock_type=used');
  if(/^\d{5}$/.test(N.zip))q.push(`zip=${N.zip}`,'maximum_distance=150');else q.push('maximum_distance=all');
  if(+N.ymin)q.push(`year_min=${+N.ymin}`);if(+N.maxmi)q.push(`mileage_max=${+N.maxmi}`);if(+N.maxp)q.push(`list_price_max=${+N.maxp}`);
  q.push('sort=list_price','page_size=50');return 'https://www.cars.com/shopping/results/?'+q.join('&')}
const feURL=m=>`https://www.fueleconomy.gov/feg/PowerSearch.do?action=noform&path=1&year1=${S.next.ymin||2019}&year2=2026&make=${encodeURIComponent(m.make)}&baseModel=${encodeURIComponent(m.fe||m.model)}&srchtyp=ymm&pageno=1&sortBy=Comb&tabView=0&rowLimit=50`;
const iihsURL=()=>'https://www.iihs.org/ratings'; // IIHS has no stable per-model search URL; this page lets you pick make, model and year
function fuelYr(v){const N=S.next,miles=+N.miles||15000,gas=+N.gas||2.86;if(v.pt==='Plug-in'){const e=Math.min(miles*0.5,(v.er||30)*0.9*300);return (miles-e)/v.mpg*gas+e*(v.kwh||35)/100*0.16}return miles/v.mpg*gas}
async function drawNext(){
  const el=$('#tab-next');el.innerHTML='<p class="note">Loading cars…</p>';
  try{await loadCatalog()}catch(e){el.innerHTML='<p class="callout bad">Could not load the car list (cars.json).</p>';return}
  const N=S.next,cats=allCats();
  el.innerHTML=`<p class="sub">Starter picks for a family with two kids: popular models with strong safety and reliability reputations, in four groups. Check each one's crash-test and fuel numbers with the links, search used listings near you, and check any deal before you sign. Switch on a pack, or add other models, below.</p>
   <div class="card" style="margin-bottom:14px"><div class="fields">
    <label class="f"><span>Group</span><select data-k="cat"><option value="">All groups</option>${cats.map(c=>`<option value="${c.id}" ${N.cat===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label>
    <label class="f"><span>Powertrain</span><select data-k="pt"><option value="">Any</option>${['Gas','Hybrid','Plug-in'].map(p=>`<option ${N.pt===p?'selected':''}>${p}</option>`).join('')}</select></label>
    ${fld('Your ZIP','zip',N.zip,{type:'text',ph:'e.g. 79401',hint:'Listings within 150 mi; blank = nationwide'})}
    ${fld('Max price','maxp',N.maxp,{pre:'$',step:1000,ph:'any'})}
    ${fld('Max miles','maxmi',N.maxmi,{step:5000})}
    ${fld('Oldest year','ymin',N.ymin,{step:1})}
    ${fld('Miles you drive a year','miles',N.miles,{step:1000,hint:'For the fuel estimates'})}
    ${fld('Regular gas','gas',N.gas,{pre:'$',step:0.05,hint:'Lubbock avg, Dec 3, 2026'})}
   </div></div>
   <div class="g3" id="vlist"></div>
   <div class="g2" style="margin-top:18px">
    <div class="card" id="deal"></div>
    <div class="grid" style="align-content:start">
     <div class="card"><h3>Add-on packs</h3><p class="note" style="margin-bottom:8px">More groups you can switch on. They download only when you add them.</p><div class="grid" id="packs" style="gap:10px"></div>
      <div class="row" style="margin-top:10px"><label class="btn" for="packfile">Load a pack file</label><input type="file" id="packfile" accept=".json" class="hidden"><button class="btn" id="packexport">Share the models I added</button></div></div>
     <div class="card" id="addv"></div>
    </div></div>`;
  wire(el.querySelector('.card'),N,(k,i)=>{if(k==='zip'){const v=String(i.value).replace(/\D/g,'').slice(0,5);if(i.value!==v)i.value=v;N.zip=v;save()}drawVList()});
  drawVList();drawPacks();drawDeal();drawAddV();
}
function drawVList(){
  const N=S.next;const cats=allCats();const cn=id=>(cats.find(c=>c.id===id)||{name:'Models you added'}).name;
  let L=allModels().filter(m=>(!N.cat||m.cat===N.cat||(N.cat==='mine'&&m.mine))&&(!N.pt||m.v.some(v=>v.pt===N.pt)));
  $('#vlist').innerHTML=L.length?L.map((m,i)=>{
    const vs=m.v.filter(v=>!N.pt||v.pt===N.pt);
    return `<div class="card vcard"><div class="t"><div><div class="cat">${esc(cn(m.cat))}${m.mine?' · added by you':''}</div><h3>${esc(m.make)} ${esc(m.model)}</h3></div><span class="pill">${m.seats} seats</span></div>
     <div class="chips">${vs.map(v=>`<span class="pill ${v.pt==='Hybrid'?'hy':v.pt==='Plug-in'?'ph':''}" title="About ${money(fuelYr(v))} a year in fuel">${v.pt} · ${v.mpg} mpg${v.er?` + ${v.er} mi electric`:''}</span>`).join('')}</div>
     <p>${esc(m.why||'')}</p>
     <p><b>Fuel:</b> about ${vs.map(v=>`${money(fuelYr(v))}/yr ${vs.length>1?'('+v.pt.toLowerCase()+')':''}`).join(', ')} ${q('mpg')}</p>
     <div class="links"><a class="btn go" href="${ccURL(m)}" target="_blank" rel="noopener">Find listings ↗</a><a class="btn" href="${iihsURL(m)}" target="_blank" rel="noopener">Crash tests ↗</a><a class="btn" href="${feURL(m)}" target="_blank" rel="noopener">MPG by year ↗</a>${m.mine?`<button class="btn danger" data-rm="${esc(m.id)}">Remove</button>`:''}</div></div>`}).join(''):'<p class="note">No vehicles match. Clear a filter or add a pack.</p>';
  $('#vlist').querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{S.next.mine=S.next.mine.filter(x=>x.id!==b.dataset.rm);save();drawVList()});
}
function drawPacks(){
  $('#packs').innerHTML=CAT.packs.map(p=>{const on=S.next.packs.includes(p.id);return `<div class="pack"><div><b>${esc(p.name)}</b><div class="note" style="margin:0">${esc(p.blurb)}</div></div>${p.file?`<button class="btn ${on?'':'go'}" data-pack="${p.id}">${on?'Remove':'Add'}</button>`:'<button class="btn" disabled style="opacity:.55;cursor:default">Coming later</button>'}</div>`}).join('');
  $('#packs').querySelectorAll('[data-pack]').forEach(b=>b.onclick=async()=>{const id=b.dataset.pack;const N=S.next;
    if(N.packs.includes(id)){N.packs=N.packs.filter(x=>x!==id);delete PACKS[id]}else{b.textContent='Loading…';try{await loadPack(id);N.packs.push(id)}catch(e){alert('Could not load that pack.')}}
    save();drawNext()});
  $('#packfile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const d=JSON.parse(await f.text());const ms=(d.models||[]).filter(m=>m.make&&m.model&&Array.isArray(m.v));
      const cat=(d.categories&&d.categories[0]&&d.categories[0].id)||'mine';
      ms.forEach(m=>S.next.mine.push({id:'u'+Date.now()+Math.random().toString(36).slice(2,6),cat:m.cat||cat,make:String(m.make),model:String(m.model),seats:+m.seats||5,why:String(m.why||''),v:m.v.map(v=>({pt:['Gas','Hybrid','Plug-in'].includes(v.pt)?v.pt:'Gas',mpg:+v.mpg||25,er:+v.er||0,kwh:+v.kwh||0}))}));
      save();alert(`Added ${ms.length} vehicle${ms.length==1?'':'s'}.`);drawNext()}catch(err){alert('That file is not a pack file this planner can read.')}};
  $('#packexport').onclick=()=>{if(!S.next.mine.length){alert('Add a model to the list first, then you can share it.');return}
    download('my-car-pack.json',{name:'My car pack',categories:[{id:'mine',name:'Models you added'}],models:S.next.mine.map(({id,mine,...m})=>m)})};
}
function drawAddV(){
  const el=$('#addv');const cats=allCats().filter(c=>c.id!=='mine');
  el.innerHTML=`<h3>Missing a model? Add it to the list</h3><p class="note" style="margin-bottom:8px">Shopping for a model that isn't listed above? Add it here. It's saved in this browser and shows up in the list and in the gas vs. hybrid tool.</p>
   <form id="vform" class="fields">
    <label class="f"><span>Make</span><input name="make" required placeholder="Toyota"></label>
    <label class="f"><span>Model</span><input name="model" required placeholder="Sienna"></label>
    <label class="f"><span>Group</span><select name="cat">${cats.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></label>
    <label class="f"><span>Seats</span><input name="seats" type="number" min="2" max="9" value="5"></label>
    <label class="f"><span>Powertrain</span><select name="pt"><option>Gas</option><option>Hybrid</option><option>Plug-in</option></select></label>
    <label class="f"><span>MPG (combined)</span><input name="mpg" type="number" step="1" required placeholder="30"></label>
    <label class="f"><span>Electric miles (plug-in)</span><input name="er" type="number" step="1" placeholder="0"></label>
    <label class="f wide"><span>Notes / trim</span><input name="why" placeholder="e.g. XLE trim, has the tow package"></label>
    <div class="f wide"><button class="btn go" type="submit">Add to the list</button></div></form>
    <p class="note">Find MPG on <a href="https://www.fueleconomy.gov/feg/findacar.shtml" target="_blank" rel="noopener">fueleconomy.gov</a>.</p>`;
  $('#vform').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);const pt=f.get('pt');
    S.next.mine.push({id:'u'+Date.now(),cat:f.get('cat'),make:f.get('make').trim(),model:f.get('model').trim(),seats:+f.get('seats')||5,why:f.get('why').trim(),v:[{pt,mpg:+f.get('mpg')||25,...(pt==='Plug-in'?{er:+f.get('er')||25,kwh:40}:{})}]});
    save();drawNext();$('#vlist').scrollIntoView({behavior:'smooth'})};
}
function drawDeal(){
  const el=$('#deal'),D=S.deal;
  el.innerHTML=`<h3>Before you sign: check a deal ${q('deal')}</h3><p class="note" style="margin-bottom:10px">Type in the numbers from the dealer's offer sheet. Leave out taxes and fees, or add them to the price.</p>
   <div class="fields" style="grid-template-columns:1fr 1fr">
    ${fld('Price of the car','price',D.price,{pre:'$',step:100,hint:'Plus any add-ons they include'})}
    ${fld('Cash down','down',D.down,{pre:'$',step:100})}
    ${fld('Trade-in offer','trade',D.trade,{pre:'$',step:100})}
    ${fld('Still owed on the trade-in','owe',D.owe,{pre:'$',step:100,tip:'negeq'})}
    ${fld('Interest rate (APR)','apr',D.apr,{suf:'%',step:0.1,tip:'apr'})}
    ${fld('Loan length','term',D.term,{suf:'mo',step:12})}
   </div><div id="dealout" style="margin-top:12px"></div>`;
  wire(el,D,drawDealOut);drawDealOut();
}
function drawDealOut(){
  const D=S.deal;const price=+D.price||0,down=+D.down||0,trade=+D.trade||0,owe=+D.owe||0,apr=+D.apr||0,term=+D.term||1;
  const neg=Math.max(0,owe-trade),fin=Math.max(0,price-down-(trade-owe)),pay=pmtFor(fin,apr,term),tot=pay*term;
  const pay48=pmtFor(fin,apr,48);
  $('#dealout').innerHTML=`<div class="kpis">
    <div class="kpi"><div class="k">Amount financed</div><div class="v">${money(fin)}</div></div>
    <div class="kpi"><div class="k">Monthly payment</div><div class="v">${money(pay)}</div><div class="s">${term} months</div></div>
    <div class="kpi bad"><div class="k">Interest</div><div class="v">${money(tot-fin)}</div></div>
    <div class="kpi"><div class="k">You'd pay in all</div><div class="v">${money(tot+down)}</div><div class="s">for a ${money(price)} car</div></div></div>
   ${neg>0?`<p class="callout bad" style="margin-top:10px"><b>${money(neg)} of old debt is hiding in this loan.</b> You owe more on the trade-in than they're giving you for it, so the difference is added to the new loan, and you'll pay ${pct(apr)} interest on it for ${term} months. ${q('negeq')}</p>`:''}
   ${term>60?`<p class="callout" style="margin-top:10px">A ${term}-month loan keeps the payment low but costs more interest, and you'll likely owe more than the car is worth for years. Over 48 months the payment would be ${money(pay48)} and you'd save ${money(tot-pay48*48)} in interest.</p>`:''}
   <p class="note">A "special" trade-in bonus only helps if the price of the new car didn't go up to pay for it. Compare the price on the offer sheet with the price before any trade-in, and get your own loan quote from a credit union before you go: then you can see whether the dealer's rate is actually better.</p>`;
}

// ---------- backup / restore ----------
function download(name,obj){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
$('#b-export').onclick=()=>download('car-money-planner-backup.json',S);
$('#b-import').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const d=JSON.parse(await f.text());if(!d||typeof d!=='object'||!('cars' in d))throw 0;
  if(confirm('Replace the numbers in this browser with the ones in this file?')){S=merge(clone(DEF),d);save();location.reload()}}catch(err){alert('That file isn\'t a backup from this planner.')}};
$('#b-clear').onclick=()=>{if(confirm('Erase all your cars and numbers from this browser? Save a backup first if you want to keep them.')){try{localStorage.removeItem(KEY)}catch(e){}location.reload()}};

addEventListener('resize',()=>{clearTimeout(window._rt);window._rt=setTimeout(()=>{if(current==='ways')drawWaysOut();if(current==='save')drawSaveOut();if(current==='fuel'&&window.FuelCalc)FuelCalc.draw()},150)});

window.APP={S:()=>S,save,q,esc,money,lineChart,loadCatalog,allModels,go};
let start='cars';try{start=sessionStorage.getItem('fcp_tab')||'cars'}catch(e){}
go(TABS.includes(start)?start:'cars');
})();
