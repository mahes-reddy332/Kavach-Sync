const $=id=>document.getElementById(id);
const money=x=>'₹'+Math.round(x).toLocaleString('en-IN');
const term=m=>Math.floor(m/12)+'y '+m%12+'m';
const specs=[
 ['principal','Original loan',5000000,100000,100000000,'₹'],
 ['rate','Original rate',8,0,25,'%'],
 ['revised','Revised rate',9,0,25,'%'],
 ['years','Loan term',20,1,40,'years'],
 ['elapsed','Years paid',5,0,39,'years'],
 ['cover','Life cover term',20,1,60,'years'],
 ['emi','New monthly EMI',0,0,100000000,'₹'],
 ['pre','One-time prepayment',0,0,100000000,'₹']
];
const base=Object.fromEntries(specs.map(([id,,v])=>[id,v]));base.mode='balance';
base.schedule='';
base.history='';
// Observations in basis points. SBI figures exclude borrower-specific additions.
const rateHistory={
 sbiRise:{source:'SBI benchmark',start:'15 Aug 2022',end:'15 Feb 2023',from:805,to:915},
 sbiFall:{source:'SBI benchmark',start:'15 Feb 2023',end:'15 Jun 2025',from:915,to:815},
 rbiHousing:{source:'RBI housing average',start:'Jan 2025',end:'Feb 2026',from:870,to:761}
};
function historicalRate(original,id){
 const {from,to}=rateHistory[id];
 return (Math.round(original*100)+to-from)/100;
}
function rateDescription(id){
 const {source,start,end,from,to}=rateHistory[id];
 return source+' moved from '+(from/100).toFixed(2)+'% ('+start+') to '+(to/100).toFixed(2)+'% ('+end+').';
}
const benefitNames={fixed:'Original repayment schedule',balance:'Tracks loan balance',certificate:'Entered certificate schedule'};
function certificateBenefits(schedule,expiry){
 const benefits=[];
 for(const [index,line] of schedule.trim().split(/\r?\n/).entries()){
   const row=line.trim().match(/^(\d+)\s*-\s*(\d+)\s*,\s*(\d+(?:\.\d{1,2})?)$/);
   if(!row)throw Error('Row '+(index+1)+' needs start-end, amount. Use digits without thousands separators.');
   const [start,end,amount]=row.slice(1).map(Number);
   if(start!==benefits.length || end<start || end>=expiry)
     throw Error('Row '+(index+1)+' must start at month '+benefits.length+' and end before month '+expiry+'. Check for gaps or overlaps.');
   if(!Number.isSafeInteger(Math.round(amount*100)))throw Error('Check the benefit amount on row '+(index+1)+'.');
   for(let month=start;month<=end;month++)benefits.push(amount);
 }
 if(benefits.length!==expiry)throw Error('Complete the schedule through month '+(expiry-1)+'.');
 return benefits;
}
function payment(p,r,n){
 // Avoid cancellation in 1 - (1 + r)^(-n) at small rates.
 return r ? p*r / -Math.expm1(-n*Math.log1p(r)) : p/n;
}
function calculate(x){
 const n=x.years*12,t=x.elapsed*12,c=x.cover*12,r=x.rate/1200,s=x.revised/1200;
 if(t>=n)throw Error('Years paid must be less than the original loan term.');
 const original=payment(x.principal,r,n),emi=x.emi||original;
 const L=[x.principal],B=[x.principal];
 function next(p,i,e){
   const remaining=p+p*i-e;
   return remaining<0.005 ? 0 : remaining;
 }
 // Value the remaining payments directly so rounding cannot extend the original term.
 for(let j=1;j<=n;j++){
   const months=n-j;
   const factor=r ? -Math.expm1(-months*Math.log1p(r))/r : months;
   B.push(months===0 ? 0 : original*factor);
 }
 for(let j=1;j<=t;j++)L.push(B[j]);
 if(x.pre>L[t]+0.0001)throw Error('Prepayment exceeds the outstanding '+money(L[t])+'.');
 L[t]=Math.max(0,L[t]-x.pre);
 const required=c>t?payment(L[t],s,c-t):null;
 if(L[t]>0 && emi<=L[t]*s)throw Error('EMI does not cover monthly interest. Increase it above '+money(L[t]*s)+' or lower the rate.');
 if(r===s && emi===original && x.pre===0){
   L.push(...B.slice(t+1));
 }else{
   while(L.at(-1)>0){
     if(L.length>1200)throw Error('Repayment exceeds 100 years. Increase the EMI or reduce the rate.');
     L.push(next(L.at(-1),s,emi));
   }
 }
 const end=L.length-1,last=Math.max(end,c,t+1);
 const monthly=[];
 const annual=[];
 for(let start=0;start<Math.max(1,end);start+=12){
   const stop=Math.min(start+12,end);
   const opening=start===0?x.principal:L[start];
   const closing=L[stop];
   const prepayment=(t>start && t<=stop || start===0 && t===0)?x.pre:0;
   let interest=0;
   for(let month=start+1;month<=stop;month++){
     const charge=L[month-1]*(month<=t?r:s);
     const extra=month===t?x.pre:0;
     const paid=L[month-1]-L[month]-extra;
     monthly.push({interest:charge,instalment:paid+charge,extra});
     interest+=charge;
   }
   const principal=opening-closing;
   annual.push({opening,interest,principal,prepayment,closing,instalments:principal+interest-prepayment});
 }
 const benefits=x.mode==='certificate'?certificateBenefits(x.schedule||'',c):null;
 const at=m=>{const debt=L[m]||0,cover=m>=c?0:benefits?benefits[m]:x.mode==='fixed'?(B[m]||0):debt;
 return {debt,cover,gap:Math.max(0,debt-cover)}};
 let peak=0,peakMonth=null;
 for(let month=t;month<c;month++){
   const gap=at(month).gap;
   if(gap>peak){peak=gap;peakMonth=month}
 }
 return {x,t,c,original,emi,required,end,last,at,peak,peakMonth,annual,monthly,tail:Math.max(0,end-c),balance:at(c).debt};
}
function monthlyCsv(plan){
 const rows=['Month,Instalment INR,Interest INR,Prepayment INR,Closing debt INR,Life benefit INR,Gap INR'];
 for(let month=0;month<=Math.max(plan.end,plan.c);month++){
   const {debt,cover,gap}=plan.at(month);
   const payment=plan.monthly[month-1];
   const extra=month===0 && plan.t===0?plan.x.pre:payment?.extra??0;
   const amounts=[payment?.instalment??0,payment?.interest??0,extra,debt,cover,gap];
   rows.push([month,...amounts.map(amount=>amount.toFixed(2))].join(','));
 }
 return rows.join('\r\n');
}
if(typeof module!=='undefined')module.exports={calculate,base,monthlyCsv,historicalRate};
if(typeof document!=='undefined'){
const ranges={rate:[0,15,.01],revised:[0,15,.01],years:[1,40,1],elapsed:[0,39,1]};
function fill(el){el.style.setProperty('--fill',100*(el.value-el.min)/(el.max-el.min)+'%')}
specs.forEach(([id,title,v,min,max,u],i)=>{
 const slide=ranges[id],rate=u==='%';
 $(i<5?'fields':'extra').insertAdjacentHTML('beforeend',`<div class="field"><label for="${id}">${title}</label><div class="input">${u==='₹'?u:''}<input id="${id}" type="number" min="${min}" max="${max}" step="${rate?'.01':'1'}" value="${v}" required>${u==='₹'?'':u}</div>${slide?`<input aria-label="${title} slider" type="range" id="s${id}" min="${slide[0]}" max="${slide[1]}" step="${slide[2]}">`:''}<div class="fine" id="hint${id}"></div></div>`);
 if(slide)$('s'+id).oninput=e=>{
   $(id).value=e.target.value;
   $(id).oninput();
 };
 $(id).oninput=()=>{
   if(id==='revised')$('history').value='';
   if(id==='years' && $('cover').value===previousYears && $(id).validity.valid){
     $('cover').value=$(id).value;
   }
   update();
 };
});
const demoProfile={...base,mode:'fixed'};
let previousYears=String(base.years),model,saved=[],serial=0;
for(const [id,item] of Object.entries(rateHistory)){
 const change=item.to-item.from;
 $('history').add(new Option(item.source+' · '+(change>0?'+':'')+change+' bps',id));
}
$('history').onchange=()=>update(true);
$('schedule').oninput=()=>update();
$('sampleSchedule').onclick=()=>load({...base,mode:'certificate',schedule:'0-59, 5000000\n60-119, 3500000\n120-179, 2200000\n180-239, 1000000'});
$('mode').onchange=()=>update();
function load(x){for(let k in x)$(k).value=x[k];update(true)}
function update(resetMonth=false){
 $('decision').textContent='';
 const x={mode:$('mode').value,schedule:$('schedule').value,history:$('history').value};
 if(x.history){
   $('revised').value=Number.isFinite($('rate').valueAsNumber)
     ? historicalRate($('rate').valueAsNumber,x.history) : '';
   $('rateContext').textContent=rateDescription(x.history)+' The model applies the full change once at your chosen reset. Your lender may apply a different rate.';
 }else{
   $('rateContext').textContent='Apply a past change to your original rate. Edit the revised rate to return to manual entry.';
 }
 $('scheduleFields').hidden=x.mode!=='certificate';
 for(const [id] of specs){
 x[id]=$(id).valueAsNumber;
 if(ranges[id]){let el=$('s'+id);el.max=Math.max(ranges[id][1],x[id]||0);el.value=x[id];fill(el)}
 }
 if($('years').validity.valid)previousYears=$('years').value;
 $('hintprincipal').textContent=x.principal?money(x.principal):'';
 $('hintemi').textContent='0 keeps the original EMI.';
 $('hintpre').textContent='Applied at the rate change.';
 $('hintrevised').textContent=Number.isFinite(x.revised-x.rate)?((x.revised>x.rate?'+':'')+Math.round((x.revised-x.rate)*100)+' basis points'):'';
 try{
 if(x.history && Number.isFinite(x.revised) && (x.revised<0 || x.revised>25)){
   throw Error('This historical change puts the revised rate outside 0–25%. Choose another scenario or enter a revised rate manually.');
 }
 for(const [id,label,,min,max] of specs)if(!$(id).validity.valid)throw Error(label+' must be between '+min+' and '+max+' with a valid increment.');
 const old=model;model=calculate(x);
 $('error').textContent='';
 for(const id of ['results','options'])$(id).hidden=false;
 $('report').disabled=false;
 const {c,t,tail,end,emi,original,peak,balance,required,last}=model;
 $('hintemi').textContent='0 keeps the original '+money(original)+' EMI.';
 $('tag').textContent=tail?'Balance at cover expiry':peak>=0.5?'Peak gap before expiry':'Projected shortfall';
 $('amount').textContent=money(tail?balance:peak);
 if(c<=t){
   $('sentence').textContent='Cover ended by the rate reset. Debt at reset was '+money(model.at(t).debt)+'.';
 }else if(tail){
   $('sentence').textContent=`Your loan runs ${tail} month${tail===1?'':'s'} beyond this life cover.`;
 }else{
   $('sentence').textContent=peak>=0.5
     ? 'The loan finishes by expiry, but the benefit falls short at '+term(model.peakMonth)+'.'
     : 'The model shows no gap from the rate reset through repayment.';
 }
 $('metrics').innerHTML=`
   <div>Monthly EMI<strong>${money(emi)}</strong></div>
   <div>Loan term<strong>${term(end)}</strong></div>
   <div>After expiry<strong class="${tail?'risk':''}">${tail} months</strong></div>
   <div>${tail?'Peak gap in cover':'Debt at expiry'}<strong class="${tail && peak>=0.5?'risk':''}">${tail && c<=t?'N/A':money(tail?peak:balance)}</strong></div>`;
 let slider=$('month');slider.min=t;slider.max=last;
 if(resetMonth||!old||old.c!==c||old.tail!==tail)slider.value=Math.min(last,Math.max(t,tail?c:Math.floor((t+end)/2)));
 const gapButton=$('inspectGap');
 gapButton.hidden=model.peak<0.5;
 gapButton.textContent='Inspect largest in-cover gap';
 gapButton.onclick=()=>{slider.value=model.peakMonth;inspect(model.peakMonth)};
 $('reviewSummary').textContent=reviewSummary(model);
 const interest=model.annual.reduce((sum,year)=>sum+year.interest,0);
 $('cost').textContent='Total interest '+money(interest)+' · Total repaid '+money(x.principal+interest);
 $('basis').textContent='Death benefit · '+benefitNames[x.mode]+' · '+x.cover+(x.cover===1?' year':' years');
 $('annualRows').innerHTML=model.annual.map((year,index)=>
   '<tr><th scope="row">'+(index+1)+'</th>'+['opening','instalments','interest','principal','prepayment','closing']
     .map(key=>'<td>'+money(year[key])+'</td>').join('')+'</tr>').join('');
 draw();inspect(+slider.value);choices();rows();
 }catch(e){model=null;$('error').textContent=e.message;for(const id of ['results','options'])$(id).hidden=true;$('report').disabled=true;rows()}
}
$('csv').onclick=()=>{
 if(!model)return;
 const link=document.createElement('a');
 const url=URL.createObjectURL(new Blob([monthlyCsv(model)],{type:'text/csv;charset=utf-8'}));
 link.href=url;
 link.download='KavachSync-monthly.csv';
 link.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
};
function draw(){
 if(!model)return;
 const {x,c,t,last,at}=model;
 const w=Math.max(300,$('plot').clientWidth),h=w<500?230:245,left=52,right=w-18,top=43,bottom=h-30;
 const ceiling=Math.max(x.principal,...Array.from({length:c},(_,m)=>at(m).cover));
 const X=i=>left+(right-left)*i/last,Y=v=>bottom-(bottom-top)*v/ceiling;
 const points=Array.from({length:last+1},(_,i)=>[i,at(i)]);
 const line=key=>points.map(([i,a])=>X(i)+','+Y(a[key])).join(' ');
 const area=points.map(([i,a])=>X(i)+','+Y(Math.min(a.cover,a.debt))).reverse().join(' ');
 let svg='';
 for(let j=0;j<=4;j++){
 let v=ceiling*j/4,y=Y(v);
 svg+=`<path d="M${left} ${y}H${right}" stroke="#dbe6e2" stroke-dasharray="4 4"/><text x="${left-8}" y="${y+4}" text-anchor="end">${v?'₹'+ +(v/100000).toFixed(2)+'L':'₹0'}</text>`;
 }
 const step=Math.max(1,Math.ceil(last/12/(w<520?4:6)));
 for(let m=0;m<=last;m+=step*12)svg+=`<text x="${X(m)}" y="${h-7}" text-anchor="middle">${m/12}y</text>`;
 const flag=Math.max(left+45,Math.min(right-46,X(c)));
 svg+=`<defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="#148576" stop-opacity=".17"/><stop offset="1" stop-color="#148576" stop-opacity=".02"/></linearGradient></defs>
 <polygon points="${line('debt')} ${right},${bottom} ${left},${bottom}" fill="url(#wash)"/>
 <polygon points="${line('debt')} ${area}" fill="#ffab9b" opacity=".85"/>
 <path d="M${X(c)} 29V${bottom}" stroke="#da634c" stroke-dasharray="4 4"/>
 <rect x="${flag-46}" y="6" rx="5" width="92" height="21" fill="#fff0e9"/><text x="${flag}" y="20" text-anchor="middle" fill="#b13c27">Cover ends · ${c/12}y</text>
 <polyline points="${line('debt')}" stroke="#185e62" stroke-width="3.5" fill="none"/>
 <polyline points="${line('cover')}" stroke="#53c997" stroke-width="2.5" stroke-dasharray="7 5" fill="none"/>
 <circle cx="${X(c)}" cy="${Y(at(c).debt)}" r="5" fill="#e76a53" stroke="white" stroke-width="2"/>
 <g id="cursor"><line y1="${top}" y2="${bottom}" stroke="#506e98" stroke-dasharray="2 3"/><circle r="4" fill="#075f58" stroke="white"/></g>`;
 $('plot').innerHTML=`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Loan balance and life cover by year" font-size="12" fill="#506662">${svg}</svg>`;
 function monthAtPointer(event){
   const rect=$('plot').getBoundingClientRect();
   const position=(event.clientX-rect.left)*w/rect.width;
   return Math.max(t,Math.min(last,Math.round((position-left)*last/(right-left))));
 }
 $('plot').onpointermove=event=>{
   if(event.pointerType==='mouse')inspect(monthAtPointer(event));
 };
 $('plot').onclick=event=>{
   $('month').value=monthAtPointer(event);
   inspect(+$('month').value);
 };
 $('plot').onpointerleave=()=>inspect(+$('month').value);
 model.X=X;model.Y=Y;read(+$('month').value);
}
function read(m){
 const {debt,cover,gap}=model.at(m);
 $('cursor').setAttribute('transform','translate('+model.X(m)+' 0)');
 $('cursor').lastElementChild.setAttribute('cy',model.Y(debt));
 $('readout').innerHTML=`<span>${term(m)}</span><span>Loan <b>${money(debt)}</b></span><span>Cover <b>${money(cover)}</b></span><span>Gap <b>${money(gap)}</b></span>`;
}
function inspect(m){
 if(!model)return;
 const {debt,gap}=model.at(m);
 $('when').textContent=term(m);
 $('month').setAttribute('aria-valuetext',term(+$('month').value));
 fill($('month'));read(m);
 $('death').innerHTML=m>=model.c
   ? `Cover has expired. Outstanding loan balance: <b>${money(debt)}</b>.`
   : `Estimated debt after applying an eligible death benefit to the loan: <b>${money(gap)}</b>.`;
}
$('month').oninput=e=>inspect(+e.target.value);
window.addEventListener('resize',draw);
function reviewSummary(m){
 const benefit=benefitNames[m.x.mode];
 const during=m.c<=m.t?'Cover had already ended at the reset.':m.peak>=0.5?
   'Largest projected shortfall while covered: '+money(m.peak)+' at '+term(m.peakMonth)+'.':
   'The model shows no shortfall while covered after the reset.';
 return 'Death benefit basis: '+benefit+'. '+during+' At expiry, '+money(m.balance)+' of debt remains. Repayment extends '+m.tail+' months beyond expiry.';
}
function choices(){
 const {required,emi,tail}=model;
 const diff=required===null?0:required-emi;
 const can=required!==null&&tail>0&&diff>0;
 $('choices').innerHTML=`<article><h3>${can?'Adjust the EMI':'Review repayment'}</h3><p>${can?'About '+money(required-emi)+' more per month would bring repayment back within the cover term.':required===null?'The selected cover has already ended.':'The current EMI repays the loan by expiry. Check for any earlier shortfall.'}</p><button class="primary" id="adjust">${can?'Try '+money(Math.ceil(required))+' EMI':'Review inputs'}</button></article>
 <article><h3>Review life cover</h3><p>Check the uncovered balance against any other protection you hold. Additional cover depends on eligibility.</p><button id="review">View coverage needs</button></article>
 <article><h3>Keep current plan</h3><p>Leave your repayment schedule unchanged and record the projected risk for this demo.</p><button id="ack">Acknowledge projection</button></article>`;
 $('adjust').onclick=()=>{if(can){save();$('emi').value=Math.ceil(required);update(true)}$('more').open=true;window.scrollTo({top:0,behavior:'smooth'})};
 $('review').onclick=()=>show('Life cover review',`<p>${reviewSummary(model)}</p><p>Check the policy certificate, other life insurance and the revised loan schedule. Ask an authorised adviser about eligible options. A gap-only benefit is a product concept. No cover can be purchased or extended here.</p>`);
 $('ack').onclick=()=>$('decision').textContent='Projection acknowledged in this session. No policy or payment has changed.';
}
function save(){if(!model)return;saved.push({name:'Plan '+ ++serial,m:model});rows();$('save').textContent='✓ Saved ('+saved.length+')'}
function rows(){
 const all=[...(model?[{name:'Current',m:model}]:[]),...saved];
 $('rows').innerHTML=all.map(({name,m},i)=>{
   const source=m.x.history?'<br>'+rateHistory[m.x.history].source:'';
   return `<tr><td>${name}${source}</td><td>${benefitNames[m.x.mode]}</td><td>${m.c<=m.t?'N/A':money(m.peak)}</td><td>${m.x.revised}%</td><td>${money(m.emi)}</td><td>${term(m.end)}</td><td>${m.tail} mo</td><td>${money(m.balance)}</td><td>${name==='Current'?'':`<button data-index="${i}">Load</button>`}</td></tr>`;
 }).join('');
 $('rows').querySelectorAll('button').forEach(b=>b.onclick=()=>{load(all[b.dataset.index].m.x);$('more').open=true;window.scrollTo(0,0)});
}
$('save').onclick=save;$('clear').onclick=()=>{saved=[];rows();$('save').textContent='＋ Save scenario'};
$('reset').onclick=()=>{$('more').open=false;load(demoProfile)};
document.querySelectorAll('[data-case]').forEach(b=>b.onclick=()=>{
 const k=+b.dataset.case;
 const x={...demoProfile,revised:[8,9,10,8,9][k],emi:k===3?39731:0,pre:k===4?500000:0};
 load(x);$('more').open=k>2;window.scrollTo({top:0,behavior:'smooth'});
});
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-go]').forEach(item=>item.classList.toggle('active',item===b));if(b.dataset.go==='main')window.scrollTo({top:0,behavior:'smooth'});else $('compare').scrollIntoView({behavior:'smooth'})});
function show(title,body){$('info').innerHTML='<h2>'+title+'</h2>'+body;document.querySelector('dialog').showModal()}
$('notes').onclick=$('how').onclick=()=>show('How the simulator works',`
<p>Start with Original plan below, then change 8% to 9%. The monthly EMI stays fixed unless you change it under EMI, prepayment &amp; cover. Drag the timeline to inspect a death scenario.</p>
<p><b>Loan.</b> Interest accrues monthly at annual rate ÷ 12. After the selected completed years, the lump sum reduces principal and the new rate applies to subsequent months. No missed payments, charges or further resets. The final EMI can be smaller. Calculations use full precision.</p>
<p><b>Life cover.</b> Choose a modelled loan-based benefit or enter a certificate schedule that specifies the amount for each covered month. All three end at the selected expiry, measured immediately after that month's payment. A valid claim is assumed. The gap equals outstanding debt minus modelled benefit, floored at zero.</p>
<p>These simplified models do not reproduce every contract provision. Check your own certificate. See the <a target="_blank" rel="noopener" href="https://www.sbilife.co.in/documents/d/sbil/product-brochure-prospectus-23">RiNn Raksha brochure, page 4</a> for context.</p><p>Saved comparisons last until reload. No information is sent to a financial institution. Independent educational concept, not financial advice.</p>`);
function prepare(){
 if(!model)return;
 const {x,original}=model;
 let el=$('printdata');if(!el){el=document.createElement('div');el.id='printdata';el.hidden=true;document.querySelector('.top').after(el)}
 el.textContent='KavachSync • Independent simulation | '+money(x.principal)+' over '+x.years+' years at '+x.rate+'% | EMI '+money(original)+' | After '+x.elapsed+' years: '+x.revised+'% with '+money(x.pre)+' prepaid | Cover: '+x.cover+' years, '+$('mode').selectedOptions[0].text+'. Monthly reducing balance, constant revised rate, eligible claim assumed. Illustrative only.';
 if(x.history)el.textContent+=' '+rateDescription(x.history)+' Full change applied as one hypothetical reset.';
 draw();
 inspect(+$("month").value);
}
window.onbeforeprint=prepare;window.onafterprint=draw;$('report').onclick=()=>{prepare();window.print()};
let step=0;
function resetDemo(){
 step=0;
 $('demo').textContent='▶ Pitch demo';
}
document.querySelector('aside').addEventListener('input',resetDemo);
$('sampleSchedule').addEventListener('click',resetDemo);
$('compare').addEventListener('click',event=>{
 if(event.target.matches('[data-case],[data-index]'))resetDemo();
});
$('choices').addEventListener('click',event=>{
 if(event.target.id==='adjust')resetDemo();
});
$('demo').onclick=()=>{
 const states=[{...demoProfile,revised:8},demoProfile,{...demoProfile,emi:44388}];
 load(states[step]);$('more').open=false;
 $('demo').textContent=['Next · Raise to 9%','Next · Adjust EMI','↺ Replay demo'][step];
 if(step===1)save();
 if(step>0)$('inspectGap').click();
 step=(step+1)%3;
 window.scrollTo(0,0);
};
$('reset').addEventListener('click',resetDemo);
load(demoProfile);
}

