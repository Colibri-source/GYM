/* Gym log: offline daily checklist, workout logger and sync to a private GitHub repo. */
{
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ds=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>ds(new Date());
const pd=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const shift=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ds(d)};
const fmtD=s=>pd(s).toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'short'});
const fmtS=s=>pd(s).toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'});
const r25=x=>Math.round(x*4)/4,n1=x=>String(Math.round(x*10)/10);
const GOAL=75,START=63,KCAL=2900,PROT=130,WK=['push','pull','legs'],WKN={push:'Push',pull:'Pull',legs:'Legs'};

/* ---------- content ---------- */
const START_W={'Barbell_Bench_Press_-_Medium_Grip':12.5,'Smith_Machine_Bench_Press':12.5,'Dumbbell_Bench_Press':14,'Machine_Bench_Press':30,
 'Dips_-_Triceps_Version':60,'Smith_Machine_Overhead_Shoulder_Press':17.5,'Dumbbell_Shoulder_Press':10,'Standing_Military_Press':7.5,'Machine_Shoulder_Military_Press':25,
 'Incline_Dumbbell_Press':17.5,'Smith_Machine_Incline_Bench_Press':10,'Side_Lateral_Raise':7,'Cable_Seated_Lateral_Raise':5,
 'Triceps_Pushdown_-_Rope_Attachment':15,'Standing_Dumbbell_Triceps_Extension':7.5,'Triceps_Pushdown':15,
 'Wide-Grip_Lat_Pulldown':35,'Close-Grip_Front_Lat_Pulldown':35,'V-Bar_Pulldown':35,'Band_Assisted_Pull-Up':40,
 'Bent_Over_Barbell_Row':10,'One-Arm_Dumbbell_Row':14,'Smith_Machine_Bent_Over_Row':10,'Seated_Cable_Rows':35,'Dumbbell_Incline_Row':10,
 'Face_Pull':15,'Reverse_Machine_Flyes':20,'Reverse_Flyes':4,'Dumbbell_Bicep_Curl':8,'Barbell_Curl':5,'Machine_Bicep_Curl':15,'Hammer_Curls':8,
 'Barbell_Squat':10,'Smith_Machine_Squat':15,'Goblet_Squat':14,'Dumbbell_Squat':10,'Romanian_Deadlift':10,'Stiff-Legged_Dumbbell_Deadlift':12,
 'Leg_Press':20,'Leg_Extensions':25,'Dumbbell_Lunges':6,'Lying_Leg_Curls':25,'Seated_Leg_Curl':25,'Standing_Calf_Raises':40,'Seated_Calf_Raise':20,'Cable_Crunch':20};
const UNIT_FIX={'Leg_Press':'kg/side','Calf_Press_On_The_Leg_Press_Machine':'kg/side','Hack_Squat':'kg/side'};
const FOOD={
 shake:[{n:'Gainer shake',d:'500 ml whole milk, ISO100 scoop, 60 g instant oats, 2 tbsp peanut butter, banana, 5 g creatine',k:965,p:58},
  {n:'No-blender shake',d:'ISO100 in 500 ml milk, 2 bananas, 30 g peanuts on the side',k:830,p:50},
  {n:'Lighter shake',d:'400 ml milk, ISO100, banana, 1 tbsp peanut butter',k:650,p:45},
  {n:'Convenience-store breakfast',d:'2 boxes of milk, 2 onigiri, 2 tea eggs',k:900,p:42}],
 meal:[{n:'Canteen plate',d:'Big rice, two meat or fish dishes, veg, plus 2 eggs',k:800,p:35},
  {n:'FamilyMart or Lawson bento',d:'Chicken or pork bento, a milk and a boiled egg',k:760,p:36},
  {n:'Hema ready meal',d:'Beef or chicken rice box plus a yoghurt',k:800,p:40},
  {n:'Beef noodle soup',d:'Large 牛肉面 with extra beef, 2 tea eggs',k:800,p:40},
  {n:'Dumplings',d:'20 pork dumplings (饺子) with vinegar',k:900,p:36},
  {n:'Rice with topping',d:'盖浇饭 with meat topping, add a fried egg',k:850,p:32}],
 mini:[{n:'Milk and peanuts',d:'250 ml milk with a handful (30 g) of peanuts',k:335,p:15},
  {n:'Eggs and bread',d:'2 tea eggs and a bread roll',k:330,p:16},
  {n:'Yoghurt and banana',d:'Greek-style yoghurt cup and a banana',k:300,p:15},
  {n:'Protein bar and milk',d:'One protein bar and a small milk',k:350,p:25}]};
const WARM=[{n:'Treadmill and bands',d:'5 min jog, band pull-aparts ×2, back stretch, then a light warm-up set of the first lift'},
 {n:'Treadmill, no bands',d:'5 min jog, light dumbbell rear-delt flyes 2×15 (2–4 kg), back stretch, then a light warm-up set of the first lift'},
 {n:'Cable face pulls',d:'5 min jog or bike, light cable face pulls 2×15, then a light warm-up set of the first lift'},
 {n:'Bike and arm circles',d:'5 min bike, 20 arm circles each way, prone Y-raises on a bench ×12, 10 empty-bar reps of the first lift'},
 {n:'Rower and shoulder openers',d:'5 min rowing machine, 10 broomstick or band dislocates, a light warm-up set of the first lift'}];
const RECOV=[{n:'20-minute walk',d:'Easy pace, outside if you can'},{n:'10-minute stretch',d:'Hips, hamstrings, chest and shoulders, 30 s each'},{n:'Easy bike, 20 minutes',d:'Gentle, you should be able to chat'}];

/* ---------- state ---------- */
const KEY='gympwa.v1';
const blank=()=>({days:{},pref:{},plan:{},coach:null,set:{token:'',repo:'Colibri-source/gym-log'},rev:0,sent:0,lastSync:0});
let S=blank();
try{const c=JSON.parse(localStorage.getItem(KEY));if(c&&c.days)S=Object.assign(blank(),c)}catch(e){}
if(/\/gym$/i.test(S.set.repo||''))S.set.repo='Colibri-source/gym-log';
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('Phone storage is full: could not save')}};
function changed(){S.rev++;store();queueSync()}
const toast=t=>{const el=$('#toast');el.textContent=t;el.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>el.style.display='none',2800)};

/* ---------- day logic ---------- */
const trainedDays=()=>Object.keys(S.days).filter(k=>Object.values(S.days[k].sets||{}).some(a=>a.some(s=>s.d))).sort();
function getDay(k){
  if(S.days[k])return S.days[k];
  const past=trainedDays().filter(x=>x<k),last=past[past.length-1];
  const lastWk=last&&S.days[last].wk;
  const rec={type:last===shift(k,-1)?'rest':'train',wk:lastWk?WK[(WK.indexOf(lastWk)+1)%3]:'push',done:{},pick:{},sets:{},note:{}};
  return rec}
function ensure(k){if(!S.days[k])S.days[k]=getDay(k);const d=S.days[k];d.done=d.done||{};d.pick=d.pick||{};d.sets=d.sets||{};d.note=d.note||{};return d}
function tasksFor(d){
  const T=[{id:'weigh',when:'Wake up',kind:'weigh',n:'Weigh in',x:'After the toilet, before food'},
    {id:'shake',when:'Breakfast',kind:'food',alts:FOOD.shake},{id:'meal1',when:'Lunch',kind:'food',alts:FOOD.meal}];
  if(d.type==='train')T.push({id:'warmup',when:'Gym',kind:'alt',alts:WARM,pre:'Warm-up: '},{id:'workout',when:'Gym',kind:'workout'});
  else T.push({id:'recover',when:'Afternoon',kind:'alt',alts:RECOV,pre:'Recovery: '});
  T.push({id:'meal2',when:d.type==='train'?'After gym':'Dinner',kind:'food',alts:FOOD.meal},{id:'mini',when:'Evening',kind:'food',alts:FOOD.mini},
    {id:'creatine',when:'Any time',kind:'plain',n:'Creatine 5 g',x:'Skip if it went in your shake'},
    {id:'sleep',when:'23:30',kind:'plain',n:'In bed for 7+ hours',x:'Most muscle gets built while you sleep'});
  return T}
const pickIdx=(d,t)=>{const v=d.pick[t.id]??S.pref[t.id]??0;return Math.min(+v||0,t.alts.length-1)};
const exFor=(d,slot)=>{const v=d.pick[slot.id]||S.pref[slot.id];return slot.alts.includes(v)?v:slot.alts[0]};
const unitOf=id=>UNIT_FIX[id]||EX[id].u;
function incOf(id,slot){const u=unitOf(id);return u==='kg/side'?2.5:u==='kg/DB'?(slot.lo>=10?1:2):u==='kg'?(slot.lo>=10?2.5:5):u==='assist'?-5:0}
function lastFor(id,before){
  const ks=Object.keys(S.days).filter(k=>k<before).sort().reverse();
  for(const k of ks){const a=(S.days[k].sets||{})[id];const d=a&&a.filter(s=>s.d);if(d&&d.length)return{date:k,sets:d}}}
function suggest(id,slot,k){
  const L=lastFor(id,k),ov=S.plan[id],u=unitOf(id),inc=incOf(id,slot);
  if(u==='bw'||u==='sec'){const top=L?Math.max(...L.sets.map(s=>+s.r)):0;return{w:0,L,why:L?(top>=slot.hi?`You reached ${slot.hi}: add a set, slow the lowering, or swap to a harder version`:`Beat your best of ${top} ${u==='sec'?'seconds':'reps'}`):`Do as many clean ${u==='sec'?'seconds':'reps'} as you can, stop 1–2 short of failure`}}
  if(ov&&(!L||ov.date>=L.date))return{w:+ov.w,L,why:ov.note||'Target from your last report'};
  if(!L){const w=START_W[id];return{w:w??'',L,why:w!=null?'Starting guess: adjust after your first set':`Pick a weight you can lift ${slot.hi} times with 2 reps left`}}
  const w=+L.sets[L.sets.length-1].w||0;
  if(L.sets.length>=slot.s&&L.sets.every(s=>+s.r>=slot.hi))return{w:Math.max(0,r25(w+inc)),L,why:`Every set hit ${slot.hi}+ last time: ${inc>0?'add '+inc+' kg':'take '+(-inc)+' kg less assist'}`};
  if(L.sets.some(s=>+s.r<slot.lo)){const L2=lastFor(id,L.date),w2=L2&&+L2.sets[L2.sets.length-1].w;
    if(L2&&w2===w&&L2.sets.some(s=>+s.r<slot.lo))return{w:r25(inc<0?w*1.1:w*0.9),L,why:'Under the range two sessions running: drop 10% and build back up'};
    return{w,L,why:`A set fell under ${slot.lo}: same weight, rest a little longer`}}
  return{w,L,why:`Same weight: add a rep to each set until all reach ${slot.hi}`}}
const unitLabel=u=>({assist:'kg assist','kg/side':'kg per side','kg/DB':'kg each','kg':'kg'}[u]||u);

/* ---------- today view ---------- */
let K=today();
function rToday(){
  K=today();const d=getDay(K),T=tasksFor(d);
  $('#hdate').textContent=fmtD(K);$('#htitle').textContent=d.type==='train'?WKN[d.wk]+' day':'Rest day';
  const nDone=T.filter(t=>isDone(d,t)).length;$('#pbar').style.width=(nDone/T.length*100)+'%';$('#ptxt').textContent=`${nDone} of ${T.length} done`;
  let h='';
  if(S.coach&&S.coach.text&&S.coach.date>=shift(K,-3))h+=`<div class="card coach"><div class="lab">From Claude, ${esc(fmtS(S.coach.date))}</div><div>${esc(S.coach.text)}</div></div>`;
  for(const t of T)h+=taskHtml(d,t);
  const kc=foodTotal(d);
  h+=`<div class="card"><div class="row"><b>Food so far</b><span class="sp"></span><span class="kp">${kc.k} / ${KCAL} kcal · ${kc.p} / ${PROT} g protein</span></div><div class="bar" style="margin-top:8px"><i style="width:${Math.min(100,kc.k/KCAL*100)}%"></i></div></div>
  <div class="row" style="margin:6px 0 10px"><button class="btn sm" data-act="type">${d.type==='train'?'Make today a rest day':'Train today instead'}</button>${d.type==='train'?WK.map(w=>`<button class="btn sm${w===d.wk?' pri':''}" data-wk="${w}">${WKN[w]}</button>`).join(''):''}</div>`;
  $('#v-today').innerHTML=h}
function isDone(d,t){if(t.id==='weigh')return !!d.kg;if(t.id==='workout')return !!d.done.workout||SLOTS[d.wk].every(sl=>((d.sets||{})[exFor(d,sl)]||[]).filter(s=>s.d).length>=sl.s);return !!d.done[t.id]}
function foodTotal(d){let k=0,p=0;for(const id of['shake','meal1','meal2','mini'])if(d.done[id]){const a=(id==='shake'?FOOD.shake:id==='mini'?FOOD.mini:FOOD.meal)[pickIdx(d,{id,alts:id==='shake'?FOOD.shake:id==='mini'?FOOD.mini:FOOD.meal})];k+=a.k;p+=a.p}return{k,p}}
function taskHtml(d,t){
  const dn=isDone(d,t);let title,desc='',side='',extra='',swap='';
  if(t.kind==='food'||t.kind==='alt'){const a=t.alts[pickIdx(d,t)];title=(t.pre||'')+a.n;desc=a.d;if(a.k)side=`<span class="kp">${a.k} kcal · ${a.p} g</span>`;swap=`<button class="swap" data-swap="${t.id}" type="button">Swap</button>`}
  else if(t.kind==='weigh'){title=t.n+(d.kg?`: ${n1(d.kg)} kg`:'');desc=t.x;extra=`<div class="inl"><input id="kg" inputmode="decimal" placeholder="Weight in kg" aria-label="Bodyweight in kg" value="${d.kg?esc(d.kg):''}"><button class="btn" data-act="kg" type="button">Save</button></div>`}
  else if(t.kind==='workout'){title=`${WKN[d.wk]} workout`;desc=SLOTS[d.wk].map(sl=>EX[exFor(d,sl)].n).join(' · ');extra=SLOTS[d.wk].map(sl=>exHtml(d,sl)).join('')}
  else{title=t.n;desc=t.x}
  return `<div class="card${dn?' done':''}" data-task="${t.id}"><div class="task"><button class="box" data-tick="${t.id}" aria-label="Mark ${esc(title)} done" aria-pressed="${dn}" type="button">${dn?'✓':''}</button>
  <div style="flex:1"><div class="row"><span class="when">${esc(t.when)}</span><span class="sp"></span>${side}</div><div class="tt">${esc(title)}</div><div class="td">${esc(desc)}</div>${t.kind!=='workout'&&swap?`<div style="margin-top:6px">${swap}</div>`:''}</div></div>${extra}</div>`}
function exHtml(d,sl){
  const id=exFor(d,sl),e=EX[id],u=unitOf(id),sg=suggest(id,sl,K),sets=(d.sets||{})[id]||[],n=Math.max(sl.s,sets.length),noW=u==='bw'||u==='sec';
  let rows='';for(let i=0;i<n;i++){const s=sets[i]||{};rows+=`<div class="set${s.d?' d':''}" data-i="${i}"><span class="no">${i+1}</span>${noW?`<span class="u" style="grid-column:span 2">${u==='sec'?'Hold':'Bodyweight'}</span>`:`<input class="w" inputmode="decimal" aria-label="Weight, set ${i+1}" placeholder="${esc(sg.w)}" value="${esc(s.w??'')}"><span class="u">${esc(u==='assist'?'assist':u)}</span>`}<span class="x">×</span><input class="r" inputmode="numeric" aria-label="${u==='sec'?'Seconds':'Reps'}, set ${i+1}" placeholder="${sl.lo}–${sl.hi}" value="${esc(s.r??'')}"><button class="ck" aria-label="Set ${i+1} done" type="button">✓</button></div>`}
  const last=sg.L?`Last time (${esc(fmtS(sg.L.date))}): ${sg.L.sets.map(x=>(noW?'':esc(x.w)+'×')+esc(x.r)).join(', ')}`:'First time logging this one';
  return `<div class="ex" data-ex="${esc(id)}" data-slot="${sl.id}">
  <div class="row" style="margin-bottom:8px"><div><div class="lab">${esc(sl.n)} · ${sl.s} × ${sl.lo}–${sl.hi}${u==='sec'?' s':''}</div><h3>${esc(e.n)}</h3></div><span class="sp"></span><button class="swap" data-swapex="${sl.id}" type="button">Swap</button></div>
  <div class="pic" data-pic="${esc(id)}"><img src="img/${esc(id)}-0.webp" alt="${esc(e.n)}, start position" loading="lazy"><span>Tap: start / finish</span></div>
  <div class="tags"><span>${esc(e.eq)}</span>${e.pm.map(m=>`<span class="pm">${esc(m)}</span>`).join('')}${e.sm.slice(0,3).map(m=>`<span>${esc(m)}</span>`).join('')}<span>${esc(e.lv)}</span></div>
  <div class="tgt">${noW?`<b>${u==='sec'?'Hold':'Bodyweight'}</b>`:`<b>${sg.w===''?'?':n1(sg.w)}</b><span>${esc(unitLabel(u))}${u==='assist'?' (0 = no assist)':''}</span>`}</div>
  <div class="why">${esc(sg.why)}</div>${rows}
  <div class="row"><button class="btn sm" data-addset type="button">+ Set</button><span class="sp"></span><span class="lab">${last}</span></div>
  <input class="exnote" placeholder="Note: machine, form, how it felt" value="${esc(d.note&&d.note[id]||'')}" style="margin-top:8px" aria-label="Note for ${esc(e.n)}">
  <details><summary>How to do it</summary><ol>${e.ins.map(s=>`<li>${esc(s)}</li>`).join('')}</ol></details></div>`}

const vT=$('#v-today');
vT.addEventListener('input',ev=>{const t=ev.target,exEl=t.closest('.ex');
  if(exEl&&(t.classList.contains('w')||t.classList.contains('r'))){const d=ensure(K),id=exEl.dataset.ex,i=+t.closest('.set').dataset.i;const a=d.sets[id]=d.sets[id]||[];while(a.length<=i)a.push({w:'',r:'',d:false});a[i][t.classList.contains('w')?'w':'r']=t.value.trim();store()}
  else if(exEl&&t.classList.contains('exnote')){const d=ensure(K);d.note[exEl.dataset.ex]=t.value;store();queueSync()}});
vT.addEventListener('change',ev=>{if(ev.target.closest('.ex'))changed()});
vT.addEventListener('click',ev=>{
  const pic=ev.target.closest('[data-pic]');if(pic){const im=pic.querySelector('img'),one=im.src.includes('-0.');im.src=`img/${pic.dataset.pic}-${one?1:0}.webp`;im.alt=im.alt.replace(one?'start':'finish',one?'finish':'start');return}
  const b=ev.target.closest('button');if(!b)return;const d0=getDay(K);
  if(b.dataset.tick){const d=ensure(K),id=b.dataset.tick;if(id==='weigh'){$('#kg').focus();return}d.done[id]=!isDone(d,{id});if(id==='workout'&&d.done[id])toast('Workout done. Get your post-gym meal in within 2 hours.');changed();rToday();return}
  if(b.dataset.swap){openSwap(b.dataset.swap);return}
  if(b.dataset.swapex){openSwapEx(b.dataset.swapex);return}
  if(b.dataset.wk){const d=ensure(K);d.wk=b.dataset.wk;changed();rToday();return}
  if(b.dataset.act==='type'){const d=ensure(K);d.type=d.type==='train'?'rest':'train';changed();rToday();return}
  if(b.dataset.act==='kg'){const v=parseFloat($('#kg').value);if(!(v>30&&v<200)){toast('Enter your weight in kg');return}ensure(K).kg=v;changed();rToday();toast('Saved '+n1(v)+' kg');return}
  const exEl=b.closest('.ex');if(!exEl)return;const id=exEl.dataset.ex,sl=SLOTS[d0.wk].find(s=>s.id===exEl.dataset.slot),u=unitOf(id);
  if(b.hasAttribute('data-addset')){const d=ensure(K),a=d.sets[id]=d.sets[id]||[];while(a.length<=Math.max(sl.s,a.length))a.push({w:'',r:'',d:false});changed();rToday();return}
  if(b.classList.contains('ck')){const row=b.closest('.set'),i=+row.dataset.i,d=ensure(K),a=d.sets[id]=d.sets[id]||[];while(a.length<=i)a.push({w:'',r:'',d:false});const s=a[i];
    if(!s.d){const wi=row.querySelector('.w'),ri=row.querySelector('.r');s.r=ri.value.trim();if(wi)s.w=wi.value.trim()||wi.placeholder;
      if(!s.r){ri.focus();toast(u==='sec'?'Enter the seconds first':'Enter your reps first');return}
      if(wi&&isNaN(parseFloat(s.w))){wi.focus();toast('Enter the weight');return}
      s.w=wi?parseFloat(s.w):0;s.r=parseInt(s.r);s.d=true;startRest(sl.lo<=8?150:90)}else s.d=false;
    changed();rToday();const again=document.querySelector(`.ex[data-ex="${CSS.escape(id)}"] .set[data-i="${i+1}"] .r`);again&&!a[i+1]?.d&&again.scrollIntoView({block:'center',behavior:'smooth'});return}});

/* ---------- swap sheet ---------- */
function sheet(title,html){$('#shtitle').textContent=title;$('#shbody').innerHTML=html;$('#sheet').hidden=false;$('#shbody button')?.focus()}
const closeSheet=()=>{$('#sheet').hidden=true};
$('#sheet').addEventListener('click',ev=>{if(ev.target.closest('[data-close]'))closeSheet()});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape')closeSheet()});
function openSwap(id){const d=getDay(K),t=tasksFor(d).find(x=>x.id===id),cur=pickIdx(d,t);
  sheet('Swap: '+(t.pre||'').replace(': ','')+(t.kind==='food'?t.when:''),t.alts.map((a,i)=>`<button class="alt${i===cur?' on':''}" data-pick="${i}" type="button"><div style="flex:1"><b>${esc(a.n)}</b><small>${esc(a.d)}</small></div>${a.k?`<span class="kp">${a.k} kcal<br>${a.p} g</span>`:''}</button>`).join('')+(t.kind==='food'?'<p class="lab">Calories and protein are close estimates.</p>':''));
  $('#shbody').onclick=ev=>{const b=ev.target.closest('[data-pick]');if(!b)return;const dd=ensure(K);dd.pick[id]=+b.dataset.pick;S.pref[id]=+b.dataset.pick;changed();closeSheet();rToday()}}
function openSwapEx(slotId){const d=getDay(K),sl=SLOTS[d.wk].find(s=>s.id===slotId),cur=exFor(d,sl);
  sheet('Swap: '+sl.n,sl.alts.map(id=>{const e=EX[id],L=lastFor(id,K+'~');return`<button class="alt${id===cur?' on':''}" data-ex="${esc(id)}" type="button"><img src="img/${esc(id)}-0.webp" alt="" loading="lazy"><div style="flex:1"><b>${esc(e.n)}</b><small>${esc(e.eq)} · ${esc(e.pm.join(', '))}</small><small>${L?'Last: '+L.sets.map(x=>x.w?x.w+'×'+x.r:x.r).join(', '):'Not tried yet'}</small></div></button>`}).join('')+'<p class="lab">Your weights are tracked separately for each exercise, so swapping back keeps your progress.</p>');
  $('#shbody').onclick=ev=>{const b=ev.target.closest('[data-ex]');if(!b)return;const dd=ensure(K);dd.pick[slotId]=b.dataset.ex;S.pref[slotId]=b.dataset.ex;changed();closeSheet();rToday()}}

/* ---------- rest timer ---------- */
let rEnd=0,rIv=null,ac=null;
function beep(){try{navigator.vibrate&&navigator.vibrate([300,150,300]);if(!ac)return;[0,.25,.5].forEach(o=>{const g=ac.createGain(),os=ac.createOscillator();os.frequency.value=880;os.connect(g);g.connect(ac.destination);g.gain.setValueAtTime(.25,ac.currentTime+o);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+o+.2);os.start(ac.currentTime+o);os.stop(ac.currentTime+o+.22)})}catch(e){}}
function startRest(sec){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){}rEnd=Date.now()+sec*1000;$('#rest').className='on';document.body.classList.add('resting');clearInterval(rIv);tick();rIv=setInterval(tick,250)}
function tick(){const left=Math.ceil((rEnd-Date.now())/1000);if(left<=0){$('#rt').textContent='Go';if(!$('#rest').classList.contains('go')){$('#rest').classList.add('go');beep()}return}$('#rt').textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0')}
$('#r30').onclick=()=>{rEnd=Math.max(rEnd,Date.now())+30000;$('#rest').classList.remove('go');tick()};
$('#rstop').onclick=()=>{clearInterval(rIv);$('#rest').className='';document.body.classList.remove('resting')};

/* ---------- progress view ---------- */
const bodyList=()=>Object.keys(S.days).filter(k=>+S.days[k].kg).sort().map(k=>({date:k,kg:+S.days[k].kg}));
function avg(L,a,b){const v=L.filter(x=>x.date>=a&&x.date<=b).map(x=>x.kg);return v.length?v.reduce((p,q)=>p+q)/v.length:null}
function rProgress(){const L=bodyList(),t=today(),cur=L.length?L[L.length-1].kg:null;
  const a1=avg(L,shift(t,-6),t),a2=avg(L,shift(t,-13),shift(t,-7)),a3=avg(L,shift(t,-20),shift(t,-14));
  const rate=a1!=null&&a2!=null?a1-a2:null,rate2=a2!=null&&a3!=null?a2-a3:null;
  let adv='Weigh in every morning. The weekly average is what counts, not single days.';
  if(rate!=null){if(rate<0.2&&rate2!=null&&rate2<0.2)adv='Under 0.2 kg a week for two weeks: add about 250 kcal a day (an extra 250 ml milk and 1 tbsp peanut butter in the shake).';else if(rate>0.7)adv='Over 0.7 kg a week: hold calories where they are, slower keeps it mostly muscle.';else if(rate>=0.3)adv='On track: 0.3–0.5 kg a week is the target.'}
  const wks=rate>0.05&&cur?Math.ceil((GOAL-cur)/rate):null;
  const lifts={};for(const k of Object.keys(S.days).sort())for(const[id,a]of Object.entries(S.days[k].sets||{})){const d=a.filter(s=>s.d);if(!d.length||!EX[id])continue;const u=unitOf(id);if(u==='bw'||u==='sec')continue;const top=u==='assist'?Math.min(...d.map(s=>+s.w)):Math.max(...d.map(s=>+s.w));const x=lifts[id]=lifts[id]||{first:top,u};x.last=top;x.reps=Math.max(...d.filter(s=>+s.w===top).map(s=>+s.r));x.date=k}
  const sess=trainedDays().reverse();
  $('#v-progress').innerHTML=`<div class="card"><div class="row" style="align-items:flex-end"><span class="num" style="font-size:52px">${cur?n1(cur):'–'}</span><span class="lab" style="padding-bottom:6px">kg now · goal ${GOAL} by summer 2027</span></div>
  <div class="stats"><div><div class="lab">7-day avg</div><div class="num">${a1!=null?n1(a1):'–'}</div></div><div><div class="lab">Per week</div><div class="num ${rate>0?'up':''}">${rate!=null?(rate>0?'+':'')+n1(rate):'–'}</div></div><div><div class="lab">To ${GOAL} kg</div><div class="num">${wks?(wks>99?'99+':wks)+' wk':'–'}</div></div></div>
  <div class="fig"><svg id="bchart" role="img" aria-label="Bodyweight over time and the 75 kg goal"></svg></div><p class="td">${adv}</p></div>
  <div class="card"><h3>Lifts</h3>${Object.keys(lifts).length?`<table><thead><tr><th>Exercise</th><th class="n">Latest</th><th class="n">Since start</th></tr></thead><tbody>${Object.entries(lifts).map(([id,x])=>{const ch=x.u==='assist'?x.first-x.last:x.last-x.first;return`<tr><td>${esc(EX[id].n)}</td><td class="n">${esc(n1(x.last))} × ${esc(x.reps)}</td><td class="n ${ch>0?'up':''}">${ch>0?'+'+n1(ch)+' kg':'='}</td></tr>`}).join('')}</tbody></table>`:'<p class="empty">Your lifts show up after your first logged set.</p>'}</div>
  <div class="card"><h3>Workouts</h3>${sess.length?sess.slice(0,30).map(k=>`<details><summary>${esc(WKN[S.days[k].wk]||'')} · ${esc(fmtS(k))}</summary><pre style="white-space:pre-wrap;font:14px/1.5 Barlow;margin:6px 0">${esc(dayText(k))}</pre></details>`).join(''):'<p class="empty">No workouts yet.</p>'}</div>`;
  draw()}
function draw(){const s=$('#bchart');if(!s)return;const W=s.clientWidth,H=s.clientHeight;if(!W)return;const L=bodyList();
  const t0=L.length?pd(L[0].date):new Date(),t1=new Date(Math.max(Date.now(),t0.getTime()+28*864e5));
  const lo=Math.min(START,...L.map(b=>b.kg))-1,hi=GOAL+1,pl=34,pr=10,pt=12,pb=18,X=d=>pl+(d-t0)/(t1-t0||1)*(W-pl-pr),Y=v=>pt+(hi-v)/(hi-lo)*(H-pt-pb);
  let g='';for(let v=Math.ceil(lo);v<=hi;v+=3)g+=`<line x1="${pl}" x2="${W-pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${pl-6}" y="${Y(v)+4}" text-anchor="end" font-size="11" fill="var(--mute)">${v}</text>`;
  g+=`<line x1="${pl}" x2="${W-pr}" y1="${Y(GOAL)}" y2="${Y(GOAL)}" stroke="var(--red)" stroke-dasharray="5 4" stroke-width="1.5"/><text x="${W-pr}" y="${Y(GOAL)-5}" text-anchor="end" font-size="12" fill="var(--red)">Goal ${GOAL}</text>`;
  if(L.length){const k0=L[0].kg,wk=(t1-t0)/6048e5;g+=`<line x1="${X(t0)}" y1="${Y(k0)}" x2="${X(t1)}" y2="${Y(Math.min(GOAL,k0+.4*wk))}" stroke="var(--blue)" stroke-width="1.5" opacity=".6"/><polyline fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-linejoin="round" points="${L.map(b=>X(pd(b.date))+','+Y(b.kg)).join(' ')}"/>`+L.map(b=>`<circle cx="${X(pd(b.date))}" cy="${Y(b.kg)}" r="3.5" fill="var(--card)" stroke="var(--ink)" stroke-width="2"/>`).join('')+`<text x="${pl+4}" y="${H-3}" font-size="11" fill="var(--blue)">Blue: 0.4 kg/week pace</text>`}
  else g+=`<text x="${W/2}" y="${H/2}" text-anchor="middle" font-size="14" fill="var(--mute)">Your morning weigh-ins draw here</text>`;
  s.innerHTML=g}
const ro=new ResizeObserver(()=>draw());
function dayText(k){const d=S.days[k];if(!d)return'';const L=[`${k} ${d.type==='train'?WKN[d.wk]+' day':'Rest day'}${d.kg?' · bodyweight '+d.kg+' kg':''}`];
  for(const[id,a]of Object.entries(d.sets||{})){const s=a.filter(x=>x.d);if(!s.length||!EX[id])continue;const u=unitOf(id);L.push(`- ${EX[id].n}: ${s.map(x=>(u==='bw'||u==='sec'?'':x.w+' '+u+' ')+'x'+x.r).join(', ')}${d.note&&d.note[id]?' ('+d.note[id]+')':''}`)}
  const f=['shake','meal1','meal2','mini'].filter(x=>d.done&&d.done[x]);if(f.length)L.push('Ate: '+f.join(', '));return L.join('\n')}

/* ---------- sync to GitHub ---------- */
const b64e=s=>btoa(unescape(encodeURIComponent(s))),b64d=s=>decodeURIComponent(escape(atob(s.replace(/\s/g,''))));
const payload=()=>JSON.stringify({app:'gym-log',sentAt:new Date().toISOString(),rev:S.rev,days:S.days,pref:S.pref,plan:S.plan},null,1);
let syncing=false,syncT=null;
function setSync(txt,cls){const p=$('#sync');p.textContent=txt;p.className='pill '+(cls||'')}
function syncLabel(){const st=S.set;if(!st.token||!st.repo)return setSync('Sync not set up','warn');
  if(S.sent>=S.rev)return setSync(S.lastSync?'Sent '+new Date(S.lastSync).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}):'Up to date','ok');
  setSync(navigator.onLine?'Sending soon…':'Offline · will send',navigator.onLine?'':'warn')}
async function outbox(){if(!('caches' in window)||!S.set.token)return;try{const c=await caches.open('gym-outbox');await c.put('outbox',new Response(JSON.stringify({token:S.set.token,repo:S.set.repo,body:payload(),rev:S.rev})));const r=await navigator.serviceWorker?.ready;r&&r.sync&&await r.sync.register('gym-log')}catch(e){}}
function queueSync(){syncLabel();clearTimeout(syncT);syncT=setTimeout(()=>{outbox();sync()},4000)}
async function gh(path,opt={}){const r=await fetch(`https://api.github.com/repos/${S.set.repo}/contents/${path}`,Object.assign({cache:'no-store'},opt,{headers:{Authorization:'Bearer '+S.set.token,Accept:'application/vnd.github+json'}}));return r}
async function sync(manual){
  if(!S.set.token||!S.set.repo){syncLabel();if(manual)location.hash='settings';return}
  if(!navigator.onLine){syncLabel();if(manual)toast('No connection: your log will send when you are back online');return}
  if(syncing)return;syncing=true;setSync('Sending…');
  try{
    const t=await gh('targets.json');
    if(t.ok){const j=JSON.parse(b64d((await t.json()).content));if(j&&j.ex){for(const[id,v]of Object.entries(j.ex))if(EX[id]&&v&&v.date)S.plan[id]=v}if(j&&j.message)S.coach={text:String(j.message).slice(0,600),date:j.date||today()}}
    else if(t.status===401||t.status===403)throw new Error('token refused ('+t.status+')');
    if(!S.merged){const g=await gh('log.json');if(g.ok){const j=JSON.parse(b64d((await g.json()).content));let n=0;if(j&&j.days)for(const[k,v]of Object.entries(j.days))if(!S.days[k]){S.days[k]=v;n++}if(j&&j.pref)S.pref=Object.assign({},j.pref,S.pref);if(j&&j.plan)for(const[id,v]of Object.entries(j.plan))if(!S.plan[id]||S.plan[id].date<v.date)S.plan[id]=v;if(n)toast('Loaded '+n+' days from your cloud log');S.rev++}S.merged=true}
    if(S.sent<S.rev){if(S.okRepo!==S.set.repo){const r=await fetch('https://api.github.com/repos/'+S.set.repo,{cache:'no-store',headers:{Authorization:'Bearer '+S.set.token,Accept:'application/vnd.github+json'}});if(!r.ok)throw new Error(r.status===404?'repo not found':'GitHub said '+r.status);const j=await r.json();if(!j.private)throw new Error(S.set.repo+' is public. Use your private gym-log repo');S.okRepo=S.set.repo}
      const rev=S.rev,g=await gh('log.json'),sha=g.ok?(await g.json()).sha:undefined;
      const p=await gh('log.json',{method:'PUT',body:JSON.stringify({message:'Gym log '+new Date().toISOString(),content:b64e(payload()),sha})});
      if(!p.ok)throw new Error(p.status===404?'repo not found':'GitHub said '+p.status);
      S.sent=rev;S.lastSync=Date.now();try{(await caches.open('gym-outbox')).delete('outbox')}catch(e){}}
    store();syncLabel();if(manual)toast('Log sent');if(cur==='today')rToday()
  }catch(e){setSync('Not sent','warn');if(manual||cur==='settings')toast('Not sent: '+(e.message||'network error'))}
  syncing=false}
window.addEventListener('online',()=>sync());
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){if(today()!==K&&cur==='today')rToday();sync()}});
$('#sync').onclick=()=>sync(true);
navigator.serviceWorker?.addEventListener('message',e=>{if(e.data&&e.data.type==='sent'&&e.data.rev>=S.sent){S.sent=e.data.rev;S.lastSync=e.data.at;store();syncLabel()}});

/* ---------- settings view ---------- */
let installEv=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEv=e;if(cur==='settings')rSettings()});
function rSettings(){const st=S.set,ios=/iphone|ipad|ipod/i.test(navigator.userAgent),standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
  $('#v-settings').innerHTML=`<div class="card"><h2>Send your log to Claude</h2><p class="td">The app keeps everything on your phone and works with no internet. When you're online it sends your log to a private GitHub repository that Claude reads, and picks up new targets Claude leaves there.</p>
  <label class="lab" for="repo">Repository (username/gym-log)</label><input id="repo" autocapitalize="off" autocomplete="off" spellcheck="false" value="${esc(st.repo)}" placeholder="yourname/gym-log">
  <label class="lab" for="tok" style="display:block;margin-top:8px">GitHub access token</label><input id="tok" type="password" autocomplete="off" value="${esc(st.token)}" placeholder="github_pat_…">
  <div class="row" style="margin-top:10px"><button class="btn pri" id="ssave" type="button">Save and send now</button><button class="btn" id="share" type="button">Share log as text</button></div>
  <details><summary>How to get the token (2 minutes)</summary><ol class="steps"><li>On github.com open Settings, then Developer settings, then Personal access tokens, then Fine-grained tokens.</li><li>Generate new token. Expiration: 1 year. Repository access: Only select repositories, pick <code>gym-log</code>.</li><li>Permissions: Contents, Read and write. Nothing else.</li><li>Copy the token and paste it above. It stays on this phone.</li></ol></details></div>
  <div class="card"><h2>Home screen</h2>${standalone?'<p class="td">Installed. You are running the home-screen app.</p>':ios?'<p class="td">In Safari, tap the Share button, then “Add to Home Screen”.</p>':installEv?'<button class="btn pri" id="inst" type="button">Install app</button>':'<p class="td">In Chrome, open the ⋮ menu and choose “Add to Home screen” or “Install app”.</p>'}
  <p class="lab">Exercise photos: free-exercise-db (public domain).</p></div>`}
$('#v-settings').addEventListener('click',async ev=>{const b=ev.target.closest('button');if(!b)return;
  if(b.id==='ssave'){S.set.repo=$('#repo').value.trim().replace(/^https:\/\/github\.com\//,'').replace(/\/$/,'');if(/\/gym$/i.test(S.set.repo)){S.set.repo='Colibri-source/gym-log';$('#repo').value=S.set.repo;toast('Fixed: your log goes to the private gym-log repo, not GYM')}S.set.token=$('#tok').value.trim();if(S.sent>=S.rev)S.rev++;store();await outbox();sync(true)}
  if(b.id==='share'){const txt=Object.keys(S.days).sort().slice(-7).map(dayText).join('\n\n');try{if(navigator.share)await navigator.share({title:'Gym log',text:txt});else{await navigator.clipboard.writeText(txt);toast('Copied the last 7 days')}}catch(e){}}
  if(b.id==='inst'&&installEv){installEv.prompt();installEv=null}});

/* ---------- routing ---------- */
const V=['today','progress','settings'];let cur='today';
function show(){const h=location.hash.slice(1);cur=V.includes(h)?h:'today';V.forEach(v=>$('#v-'+v).classList.toggle('on',v===cur));document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.dataset.v===cur));
  if(cur==='today')rToday();if(cur==='progress'){rProgress();const s=$('#bchart');s&&ro.observe(s)}if(cur==='settings')rSettings();if(cur!=='today'){const d=getDay(today());$('#hdate').textContent=fmtD(today());$('#htitle').textContent=cur==='progress'?'Progress':'Sync and install'}}
window.addEventListener('hashchange',show);
show();syncLabel();sync();
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
}
