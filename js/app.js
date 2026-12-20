import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,GoogleAuthProvider,signInWithPopup,onAuthStateChanged,signOut} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,doc,getDoc,setDoc,deleteDoc,onSnapshot,collection,query,where} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

import {TRAINERS,firebaseConfig,TEMPLATE,STARTER} from './config.js';


const app=initializeApp(firebaseConfig),auth=getAuth(app),fs=getFirestore(app);
const $=s=>document.querySelector(s),$$=s=>document.querySelectorAll(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const add=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return ymd(d)};
const TODAY=ymd(new Date()),START=add(TODAY,-60);
const norm=e=>String(e||'').trim().toLowerCase();
const cref=e=>doc(fs,'clients',e);
const isTrainer=e=>TRAINERS.map(norm).includes(e);
const COL=()=>role==='solo'?'solo':'clients';   // solo users live in their own private collection
const dref=e=>doc(fs,COL(),e);
const canTick=()=>role==='client'||role==='solo';
const canEditPlan=()=>role==='trainer'||role==='solo';
const store={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};

/* ---------- appearance ---------- */
let theme=store.get('dt-theme')||'system';
if(!['system','light','dark'].includes(theme))theme='system';
function applyTheme(){
 document.documentElement.dataset.theme=theme;
 const next={system:'light',light:'dark',dark:'system'}[theme];
 $$('.theme-toggle').forEach(b=>{b.title='Theme: '+theme+' · switch to '+next;b.setAttribute('aria-label',b.title);b.innerHTML=theme==='dark'?'☾':theme==='light'?'☀':'◐'});
}
$$('.theme-toggle').forEach(b=>b.onclick=()=>{theme={system:'light',light:'dark',dark:'system'}[theme];store.set('dt-theme',theme);applyTheme()});
applyTheme();
/* ---------- icons ---------- */
const P={
 check:'<path d="M5 12l5 5L20 7"/>',swap:'<path d="M7 7h12l-3-3M17 17H5l3 3"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',
 sun:'<path d="M12 3v2M5.6 6.6l1.4 1.4M18.4 6.6L17 8M2 15h20M6.5 15a5.5 5.5 0 0111 0M5 19h14"/>',
 gym:'<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>',
 plate:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/>',
 cup:'<path d="M6 8h12l-1.5 12h-9z"/><path d="M10 8l1-5h3"/>',
 leaf:'<path d="M5 19c0-8 5-14 14-14 0 9-6 14-14 14z"/><path d="M5 19l7-7"/>',
 moon:'<path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/>',
 list:'<path d="M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',
 chart:'<path d="M4 20V10M10 20V4M16 20v-7M2 20h20"/>',
 users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0113 0M16 4.5a3.5 3.5 0 010 7M21.5 20a6.5 6.5 0 00-4-6"/>',
 clip:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',
 trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
 google:''
};
const I=(n,cls='i')=>`<svg class="${cls}" viewBox="0 0 24 24">${P[n]}</svg>`;
function iconFor(t){
 const l=String(t||'').toLowerCase();
 if(/workout|gym|protein|shake|pre-|post-/.test(l))return'gym';
 if(/early|morning|breakfast|wake/.test(l))return'sun';
 if(/juice|water|coconut|tea|coffee|drink/.test(l))return'cup';
 if(/evening|snack|salad/.test(l))return'leaf';
 if(/dinner|night|bed/.test(l))return'moon';
 return'';
}
const mealIcon=(label,food)=>iconFor(label)||iconFor(food)||'plate';
function ring(on,n,size=84,w=9){
 const r=(size-w)/2,c=2*Math.PI*r,f=n?on/n:0;
 return`<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="var(--soft)" stroke-width="${w}"/><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${f>=1?'var(--ok)':'var(--band)'}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${c*f} ${c}" transform="rotate(-90 ${size/2} ${size/2})" style="transition:stroke-dasharray .4s"/></svg>`;
}
const pctColor=p=>p===null?'var(--line)':p>=80?'var(--ok)':p>=60?'var(--acc)':'var(--bad)';
const AV=['#376b50','#597c65','#54758b','#88734b','#53658d','#865d75'];
const avColor=s=>{let h=0;for(const ch of s)h=(h*31+ch.charCodeAt(0))>>>0;return AV[h%AV.length]};
const initials=n=>String(n).trim().split(/\s+/).slice(0,2).map(w=>w[0]||'').join('').toUpperCase()||'?';
function greet(){const h=new Date().getHours();return h<12?'Good morning':h<17?'Good afternoon':'Good evening'}

let role=null,meEmail='',meName='',subs=[],dsubs=[];
let clients={},logs={},notes={};
let open=null,cur=TODAY,editing=null,templates={},pendingOpen=null;

/* ---------- writes: one at a time per document ---------- */
const q={};
const dstatus=t=>{$('#dstatus').textContent=t||''};
function put(path,data,okMsg){
  const r=doc(fs,path);
  q[path]=(q[path]||Promise.resolve())
    .then(()=>data===null?deleteDoc(r):setDoc(r,data))
    .then(()=>{if(okMsg)dstatus(okMsg)})
    .catch(e=>dstatus('Could not save ('+(e.code||'error')+'). Check your connection.'));
}

/* ---------- metrics ---------- */
function dayInfo(e,d){
  const p=(clients[e]||{}).plan||[],L=logs[e]||{};let on=0,any=0,done=0,sw=0,miss=0;
  for(const m of p){const r=L[d+'_'+m.id];if(r){any++;if(r.s==='done')done++;else if(r.s==='swap')sw++;else miss++}}
  on=done+sw;
  return{on,any,done,sw,miss,n:p.length,cls:!any?'':on===p.length?'full':on>p.length/2?'part':'low'};
}
function pct(e,days){
  const c=clients[e];if(!c)return null;const first=c.created||TODAY;let on=0,tot=0;
  for(let i=0;i<days;i++){const d=add(TODAY,-i);if(d<first)break;const x=dayInfo(e,d);if(d===TODAY&&!x.any)continue;on+=x.on;tot+=x.n}
  return tot?Math.round(on/tot*100):null;
}
function streak(e){let s=0,d=TODAY;if(dayInfo(e,d).cls!=='full')d=add(d,-1);while(d>=START&&dayInfo(e,d).cls==='full'){s++;d=add(d,-1)}return s}
function lastLogged(e){let m='';for(const v of Object.values(logs[e]||{}))if(v.d>m)m=v.d;return m}
function ago(d){if(!d)return'never';const n=Math.round((parse(TODAY)-parse(d))/864e5);return n===0?'today':n===1?'yesterday':n+' days ago'}
function mostMissed(e){
  const p=(clients[e]||{}).plan||[],L=logs[e]||{},c={},from=add(TODAY,-27);
  for(const v of Object.values(L))if(v.s==='miss'&&v.d>=from)c[v.m]=(c[v.m]||0)+1;
  let best=null;for(const m of p)if(c[m.id]&&(!best||c[m.id]>c[best.id]))best=m;
  return best?best.label+' ('+c[best.id]+'×)':'–';
}
const needsAttention=e=>{const p=pct(e,7),l=lastLogged(e);return(p!==null&&p<60)||!l||l<add(TODAY,-1)};

/* ---------- how it works ---------- */
const DEMO=`<div class="demo"><div class="lab">${I('sun')} Breakfast</div><div class="food">4 chila + 4 eggs + salad</div><div class="seg"><button aria-pressed="true" data-s="done" tabindex="-1">${I('check')}Done</button><button data-s="swap" tabindex="-1">${I('swap')}Swapped</button><button data-s="miss" tabindex="-1">${I('x')}Missed</button></div></div>`;
const big=n=>`<div class="big">${I(n)}</div>`;
const li=(n,t)=>`<li>${I(n)}<span>${t}</span></li>`;
const INTRO={
 client:[
  {art:big('clip'),t:'Your coach sets your plan',b:'<p>Every meal for the day is already here, set by your coach. This is <b>not</b> a food diary: you never type out what you ate.</p>'},
  {art:DEMO,t:'Tick each meal after you eat',b:`<ul>${li('check','<b>Done</b>: you ate it as planned')}${li('swap','<b>Swapped</b>: you ate something else. Add what.')}${li('x','<b>Missed</b>: you skipped it')}</ul>`},
  {art:big('chart'),t:'Your coach sees your progress',b:'<p>Your ticks, streak and daily notes go straight to your coach, so check-ins are quick. Check <b>Progress</b> to see how your week is going.</p>'}],
 solo:[
  {art:big('clip'),t:'Set your plan once',b:'<p>Open the <b>Plan</b> tab and write what you mean to eat at each meal. You can change it any time.</p>'},
  {art:DEMO,t:'Tick each meal after you eat',b:`<ul>${li('check','<b>Done</b>: you ate it as planned')}${li('swap','<b>Swapped</b>: you ate something else. Add what.')}${li('x','<b>Missed</b>: you skipped it')}</ul>`},
  {art:big('chart'),t:'Watch your streak grow',b:'<p><b>Progress</b> shows your last two weeks, a calendar and your streak, so you can see how consistent you are. Only you can see your data.</p>'}],
 trainer:[
  {art:big('users'),t:'Add clients and set their plans',b:'<p>Add each client with their Google email, then set their meals in the <b>Plan</b> tab. Save good plans as templates to reuse.</p>'},
  {art:DEMO,t:'Clients tick meals daily',b:'<p>After each meal they tap <b>Done</b>, <b>Swapped</b> (with what they ate instead) or <b>Missed</b>. They can\'t change the plan, only you can.</p>'},
  {art:big('chart'),t:'Spot who needs a nudge',b:'<p>Clients who are below 60% this week or haven\'t logged since yesterday are flagged. <b>Compare</b> ranks everyone side by side.</p>'}]
};
let islides=[],ipos=0;
function showIntro(){
  islides=INTRO[role]||INTRO.client;ipos=0;$('#intro').hidden=false;drawIntro();
  store.set('dt-intro-'+role+'-'+meEmail,'1');
}
function drawIntro(){
  const s=islides[ipos];$('#iart').innerHTML=s.art;$('#ititle').textContent=s.t;$('#ibody').innerHTML=s.b;
  $('#idots').innerHTML=islides.map((_,i)=>`<i class="${i===ipos?'on':''}"></i>`).join('');
  const last=ipos===islides.length-1;$('#inext').textContent=last?'Got it':'Next';$('#iskip').hidden=last;
}
$('#inext').onclick=()=>{if(ipos<islides.length-1){ipos++;drawIntro()}else $('#intro').hidden=true};
$('#iskip').onclick=()=>{$('#intro').hidden=true};
$('#intro').addEventListener('click',e=>{if(e.target.id==='intro')$('#intro').hidden=true});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('#intro').hidden=true});
document.addEventListener('click',e=>{if(e.target.closest('[data-help]'))showIntro()});
const maybeIntro=()=>{if(!store.get('dt-intro-'+role+'-'+meEmail))showIntro()};

/* ---------- trainer home ---------- */
function renderHome(){
  const list=Object.values(clients).sort((a,b)=>a.name.localeCompare(b.name));
  const search=$('#client-search').value.trim().toLowerCase(),filter=$('#client-filter').value;
  const visible=list.filter(c=>(c.name+' '+c.email).toLowerCase().includes(search)&&(filter==='all'||(filter==='attention'?needsAttention(c.email):!needsAttention(c.email))));
  $('#client-count').textContent=visible.length+' of '+list.length;
  $('#hstatus').textContent=!list.length?'No clients yet. Add your first client.':!visible.length?'No clients match your filters.':'';
  $('#clist').innerHTML=visible.map(c=>{const p=pct(c.email,7),f=needsAttention(c.email),s=streak(c.email);
    return`<li><button class="ccard" data-e="${esc(c.email)}"><span class="av" style="background:${avColor(c.email)}">${esc(initials(c.name))}</span><span class="t"><span class="nm">${esc(c.name)}${f?'<span class="chip bad">Needs attention</span>':s>=3?`<span class="chip ok">${s}-day streak</span>`:''}</span><span class="meta" style="display:block">Last logged ${ago(lastLogged(c.email))}${s?` · streak ${s}`:''}</span></span><span class="ring">${ringPct(p)}<b>${p===null?'–':p+'%'}</b></span></button></li>`}).join('');
  const ps=list.map(c=>pct(c.email,7)).filter(x=>x!==null);
  $('#k1').textContent=list.length;
  $('#k2').textContent=ps.length?Math.round(ps.reduce((a,b)=>a+b,0)/ps.length)+'%':'–';
  $('#k3').textContent=list.filter(c=>needsAttention(c.email)).length;
  const rows=list.map(c=>({c,p7:pct(c.email,7),p28:pct(c.email,28)})).sort((a,b)=>(a.p7??-1)-(b.p7??-1));
  $('#rank').innerHTML=rows.length?rows.map(({c,p7})=>`<button data-e="${esc(c.email)}"><span class="nm">${esc(c.name)}</span><span class="tr"><i style="width:${p7||0}%;background:${pctColor(p7)}"></i></span><span class="v">${p7===null?'–':p7+'%'}</span></button>`).join(''):'<p class="muted" style="margin:0">No clients yet.</p>';
  $('#cmp').innerHTML=rows.map(({c,p7,p28})=>`<tr class="go" data-e="${esc(c.email)}"><td data-l="Client"><b>${esc(c.name)}</b></td><td class="n" data-l="7 days">${p7===null?'–':p7+'%'}</td><td class="n" data-l="28 days">${p28===null?'–':p28+'%'}</td><td class="n" data-l="Streak">${streak(c.email)}</td><td data-l="Last logged">${ago(lastLogged(c.email))}</td><td data-l="Most missed">${esc(mostMissed(c.email))}</td></tr>`).join('');
  const ts=Object.entries(templates).sort((a,b)=>a[1].name.localeCompare(b[1].name));
  const sel=$('#asrc'),v=sel.value;
  sel.innerHTML='<option value="blank">Start with a blank plan</option><option value="std">Start from the standard plan</option>'
    +(ts.length?'<optgroup label="Templates">'+ts.map(([id,t])=>`<option value="t:${esc(id)}">${esc(t.name)}</option>`).join('')+'</optgroup>':'')
    +(list.length?'<optgroup label="Copy a client">'+list.map(c=>`<option value="c:${esc(c.email)}">Copy ${esc(c.name)}'s plan</option>`).join('')+'</optgroup>':'');
  sel.value=[...sel.options].some(o=>o.value===v)?v:'blank';
  $('#tlist').innerHTML=ts.length?ts.map(([id,t])=>`<li><span><b>${esc(t.name)}</b> <span class="muted">· ${(t.plan||[]).length} meals</span></span><button data-t="${esc(id)}" aria-label="Delete template" style="color:var(--bad);width:44px;padding:0;display:grid;place-items:center">${I('trash')}</button></li>`).join(''):'<li class="muted" style="font-size:14px">No templates yet.</li>';
}
$('#client-search').addEventListener('input',renderHome);
$('#client-filter').addEventListener('change',renderHome);
function ringPct(p){return ring(p||0,100,52,6).replace(/stroke="var\(--(band|ok)\)"/,`stroke="${pctColor(p)}"`)}
for(const id of ['#clist','#rank','#cmp'])$(id).addEventListener('click',e=>{const b=e.target.closest('[data-e]');if(b)openClient(b.dataset.e)});
$('#hnav').addEventListener('click',e=>{const b=e.target.closest('[data-h]');if(!b)return;
  $$('#hnav [data-h]').forEach(x=>x.setAttribute('aria-current',String(x===b)));
  $('#home-title').textContent=b.dataset.h==='list'?'Client overview':'Client analytics';$('#h-list').hidden=b.dataset.h!=='list';$('#h-compare').hidden=b.dataset.h!=='compare';window.scrollTo(0,0)});
$('#addf').addEventListener('submit',async e=>{
  e.preventDefault();const name=$('#aname').value.trim(),email=norm($('#aemail').value),msg=$('#amsg');
  if(!name||!email)return;
  if(isTrainer(email)){msg.textContent="That's the trainer account. Use the client's own Google account.";return}
  try{
    if((await getDoc(cref(email))).exists()){msg.textContent=email+' is already a client.';return}
    const src=$('#asrc').value;let base;
    if(src.startsWith('t:'))base=(templates[src.slice(2)]||{}).plan;
    else if(src.startsWith('c:'))base=(clients[src.slice(2)]||{}).plan;
    else if(src==='std')base=TEMPLATE;
    if(!base||!base.length)base=[{id:'m0',label:'Meal 1',food:''}];
    await setDoc(cref(email),{name,email,plan:base.map(m=>({...m})),created:TODAY});
    $('#aname').value='';$('#aemail').value='';
    msg.textContent=name+' added. Send them the link and ask them to sign in with '+email+'.';
    pendingOpen=email;if(clients[email])openPending();
  }catch(err){msg.textContent='Could not add client ('+(err.code||'error')+').'}
});
$('#tlist').addEventListener('click',async e=>{const b=e.target.closest('[data-t]');if(!b)return;const t=templates[b.dataset.t];
  if(!t||!confirm('Delete template "'+t.name+'"? Clients already using it keep their plans.'))return;
  try{await deleteDoc(doc(fs,'templates',b.dataset.t))}catch(err){alert('Could not delete ('+(err.code||'error')+').')}});
function openPending(){const e=pendingOpen;pendingOpen=null;openClient(e);setTab('plan')}

/* ---------- one person's plan ---------- */
function show(id){for(const s of ['home','detail'])$('#'+s).hidden=s!==id;window.scrollTo(0,0)}
function openClient(e){
  open=e;cur=TODAY;editing=null;notes={};dstatus('');$('#tmsg').textContent='Reuse this plan for other clients.';
  dsubs.forEach(f=>f());dsubs=[];
  dsubs.push(onSnapshot(query(collection(fs,COL(),e,'notes'),where('d','>=',START)),
    s=>{const n={};for(const x of s.docs){const v=x.data();n[v.d+'_'+v.w]=v}notes=n;patchDay()},()=>{}));
  show('detail');renderDetail();setTab('day');
}
function renderDetail(){
  const c=clients[open];if(!c)return;const T=role==='trainer',S=role==='solo';
  $('#back').hidden=!T;
  const first=(meName||c.name||'').split(/\s+/)[0];
  $('#dname').textContent=T?c.name:greet()+(first&&!first.includes('@')?', '+first:'');
  $('#dsub').textContent=T?c.email:S?'Your own plan. Tick each meal as you eat it.':'Your plan from your coach. Tick each meal as you eat it.';
  $('#detail').classList.toggle('ro',T);
  $('#detail').dataset.role=role;
  $('#lme').textContent=T?c.name+"'s note":'My note';
  $('#n-me').readOnly=T;$('#n-coach').readOnly=!T;
  $('#n-me').placeholder=T?'Nothing from '+c.name+' yet':'How did today go? Energy, hunger, workout, anything off plan…';
  $('#n-coach').placeholder=T?'Feedback for '+c.name:'Nothing from your coach yet';
  $('#coachwrap').hidden=S;$('#trow').hidden=!T;$('#rmclient').hidden=!T;
  $('#phelp').textContent=S?'Write your planned meals. Historical percentages use the current meal list.':'Edits update the current plan. Historical percentages use the current meal list.';
  $('#pedit').hidden=!canEditPlan();$('#pview').hidden=canEditPlan();
  renderDay();renderHist();renderPlan();
}
function renderWeek(){
  const back=(parse(cur).getDay()+6)%7,mon=add(cur,-back);
  $('#days').innerHTML=[...Array(7)].map((_,i)=>{const d=add(mon,i),dt=parse(d),x=d>TODAY?{cls:''}:dayInfo(open,d),off=d>TODAY||d<START;
    return`<button class="day" data-d="${d}" aria-current="${d===cur}" ${off?'disabled':''} aria-label="${dt.toDateString()}"><small>${'MTWTFSS'[i]}</small><b>${dt.getDate()}</b><i class="${x.cls}"></i></button>`}).join('');
  $('#pw').disabled=add(mon,-1)<START;$('#nw').disabled=add(mon,7)>TODAY;
}
$('#days').addEventListener('click',e=>{const b=e.target.closest('[data-d]');if(!b||b.disabled)return;cur=b.dataset.d;renderDay();renderHist()});
$('#pw').onclick=()=>{cur=add(cur,-7);if(cur<START)cur=START;renderDay();renderHist()};
$('#nw').onclick=()=>{cur=add(cur,7);if(cur>TODAY)cur=TODAY;renderDay();renderHist()};
function renderDay(){
  const c=clients[open];if(!c)return;const T=role==='trainer',dis=T?'disabled':'';
  const dt=parse(cur),label=cur===TODAY?"Today's plan":cur===add(TODAY,-1)?"Yesterday's plan":dt.toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'short'});
  $('#dtitle').textContent=label;$('#date-label').textContent=dt.toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const plan=c.plan||[];
  $('#meals').innerHTML=plan.length?plan.map(m=>`<li class="meal" data-id="${esc(m.id)}"><div class="mi">${I(mealIcon(m.label,m.food))}</div><div class="mb"><div class="meal-heading"><div class="lab">${esc(m.label)}</div><span class="meal-state"></span><button class="meal-edit" type="button" aria-expanded="false" hidden>Edit</button></div><div class="food">${esc(m.food)||'<span class="muted">Nothing planned yet</span>'}</div><div class="seg"><button data-s="done" ${dis}>${I('check')}Done</button><button data-s="swap" ${dis}>${I('swap')}Swapped</button><button data-s="miss" ${dis}>${I('x')}Missed</button></div><input class="note" placeholder="What did you have instead?" ${T?'readonly':''} hidden></div></li>`).join('')
    :`<li class="card muted">No meals in this plan yet.${canEditPlan()?' Add some in the Plan tab.':''}</li>`;
  patchDay();
}
function patchDay(){
  if(!open)return;const L=logs[open]||{};
  for(const li of $$('.meal')){
    const r=L[cur+'_'+li.dataset.id],s=r?r.s:'';li.dataset.s=s;const edit=li.querySelector('.meal-edit');edit.hidden=s!=='done'||!canTick();if(s!=='done')li.classList.remove('editing');edit.setAttribute('aria-expanded',String(li.classList.contains('editing')));edit.textContent=li.classList.contains('editing')?'Close':'Edit';li.querySelector('.meal-state').textContent=({done:'Done',swap:'Swapped',miss:'Missed'})[s]||'Pending';
    li.querySelectorAll('[data-s]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.s===s)));
    const inp=li.querySelector('.note');inp.hidden=s!=='swap';
    if(document.activeElement!==inp)inp.value=r&&r.note||'';
  }
  const x=dayInfo(open,cur),left=x.n-x.any;
  const next=[...$('#meals').querySelectorAll('.meal')].find(m=>!m.dataset.s);
  $('#meals').querySelectorAll('.meal').forEach(m=>m.classList.toggle('next-meal',m===next));
  $('#remaining').textContent=left+' remaining';
  const st=streak(open);$('#daily-streak').textContent=st?st+'-day streak':'';
  $('#dring').innerHTML=ring(x.on,x.n,112,10)+`<b>${x.n?Math.round(x.on/x.n*100):'–'}${x.n?'%':''}<small>${x.on}/${x.n} on plan</small></b>`;
  $('#dline').textContent=!x.n?'':x.on===x.n?'Every meal on plan. Great day!':left===x.n?(role==='trainer'?'Nothing logged yet':'Tap Done after each meal'):x.on+' of '+x.n+' meals on plan';
  $('#legend').innerHTML=(x.done?`<span class="d">${x.done} done</span>`:'')+(x.sw?`<span class="s">${x.sw} swapped</span>`:'')+(x.miss?`<span class="m">${x.miss} missed</span>`:'')+(left?`<span>${left} to go</span>`:'');
  for(const w of ['me','coach']){const t=$('#n-'+w);if(document.activeElement!==t)t.value=(notes[cur+'_'+w]||{}).text||''}
  renderWeek();
}
$('#meals').addEventListener('click',e=>{
  const edit=e.target.closest('.meal-edit');
  if(edit&&canTick()){const meal=edit.closest('.meal');meal.classList.toggle('editing');edit.setAttribute('aria-expanded',String(meal.classList.contains('editing')));edit.textContent=meal.classList.contains('editing')?'Close':'Edit';return}
  const b=e.target.closest('[data-s]');if(!b||!canTick())return;
  const id=b.closest('.meal').dataset.id,k=cur+'_'+id,L=logs[open]||(logs[open]={}),old=L[k];
  if(old&&old.s===b.dataset.s){delete L[k];put(COL()+'/'+open+'/log/'+k,null)}
  else{const v={d:cur,m:id,s:b.dataset.s,note:old&&old.note||'',t:Date.now()};L[k]=v;put(COL()+'/'+open+'/log/'+k,v)}
  const meal=b.closest('.meal');meal.classList.remove('editing');patchDay();renderHist();
  if(b.dataset.s==='done'&&L[k])meal.querySelector('.meal-edit').focus();
  if(b.dataset.s==='swap'&&L[k])b.closest('.meal').querySelector('.note').focus();
});
$('#meals').addEventListener('change',e=>{
  if(!e.target.classList.contains('note')||!canTick())return;
  const id=e.target.closest('.meal').dataset.id,k=cur+'_'+id;
  const v={d:cur,m:id,s:'swap',note:e.target.value.trim(),t:Date.now()};
  (logs[open]||(logs[open]={}))[k]=v;put(COL()+'/'+open+'/log/'+k,v,'Saved.');
});
for(const w of ['me','coach'])$('#n-'+w).addEventListener('change',e=>{
  if((w==='me')!==canTick())return;
  const k=cur+'_'+w,text=e.target.value.trim();
  if(text){notes[k]={d:cur,w,text,t:Date.now()};put(COL()+'/'+open+'/notes/'+k,notes[k],'Note saved.')}
  else{delete notes[k];put(COL()+'/'+open+'/notes/'+k,null)}
});
$('#back').onclick=()=>{dsubs.forEach(f=>f());dsubs=[];open=null;show('home');renderHome()};

$('#dows').innerHTML=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>`<div class="dow">${d}</div>`).join('');
function renderHist(){
  if(!open)return;const back=(parse(TODAY).getDay()+6)%7,first=add(TODAY,-(21+back));let h='',full=0;
  for(let i=0;i<28;i++){
    const d=add(first,i),fut=d>TODAY,x=fut?{cls:''}:dayInfo(open,d);if(x.cls==='full')full++;
    h+=`<button class="cell ${x.cls}${fut?' fut':''}${d===cur?' sel':''}" data-d="${d}" ${fut?'disabled':''} aria-label="${parse(d).toDateString()}">${parse(d).getDate()}</button>`;
  }
  $('#cal').innerHTML=h;const p=pct(open,28);
  $('#s1').textContent=full;$('#s2').textContent=p===null?'–':p+'%';$('#s3').textContent=streak(open);
  let b='';
  for(let i=13;i>=0;i--){const d=add(TODAY,-i),x=dayInfo(open,d),f=x.n?x.on/x.n:0;
    b+=`<div title="${parse(d).toDateString()}: ${x.any?x.on+'/'+x.n:'not logged'}"><i class="${x.any?x.cls:'none'}" style="height:${x.any?Math.max(6,f*100):4}%"></i><span>${parse(d).getDate()}</span></div>`}
  $('#bars').innerHTML=b;
}
$('#cal').addEventListener('click',e=>{const c=e.target.closest('[data-d]');if(!c||c.disabled)return;cur=c.dataset.d;setTab('day');renderDay();renderHist()});

function renderPlan(){
  const c=clients[open];if(!c)return;
  $('#pvrows').innerHTML=(c.plan||[]).map(m=>`<div class="prow pv"><div class="mi">${I(mealIcon(m.label,m.food))}</div><div class="f" style="gap:0"><div class="lab">${esc(m.label)}</div><div>${esc(m.food)}</div></div></div>`).join('');
  if(canEditPlan()&&!editing){editing=(c.plan||[]).map(m=>({...m}));renderEditor()}
}
function renderEditor(){
  $('#prows').innerHTML=editing.map((m,i)=>`<div class="prow" data-i="${i}"><div class="mi">${I(mealIcon(m.label,m.food))}</div><div class="f"><div class="top"><input data-f="label" value="${esc(m.label)}" placeholder="Meal name, e.g. Breakfast" aria-label="Meal name"><button class="editor-icon" data-action="up" aria-label="Move meal up" ${i===0?'disabled':''}>↑</button><button class="editor-icon" data-action="down" aria-label="Move meal down" ${i===editing.length-1?'disabled':''}>↓</button><button class="editor-icon" data-action="duplicate" aria-label="Duplicate meal">⧉</button><button class="rm" aria-label="Remove meal">${I('trash')}</button></div><textarea data-f="food" placeholder="What to eat, e.g. 4 eggs + 2 rotis + salad" aria-label="Foods">${esc(m.food)}</textarea></div></div>`).join('');
}
$('#prows').addEventListener('input',e=>{const r=e.target.closest('.prow');if(r&&e.target.dataset.f)editing[+r.dataset.i][e.target.dataset.f]=e.target.value});
const newMealId=()=> 'm'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
$('#prows').addEventListener('click',e=>{
 if(!canEditPlan())return;
 const b=e.target.closest('button'),row=e.target.closest('.prow');if(!b||!row)return;
 const i=+row.dataset.i,a=b.dataset.action;
 if(b.classList.contains('rm'))editing.splice(i,1);
 else if(a==='duplicate')editing.splice(i+1,0,{...editing[i],id:newMealId()});
 else if(a==='up'&&i>0)[editing[i-1],editing[i]]=[editing[i],editing[i-1]];
 else if(a==='down'&&i<editing.length-1)[editing[i+1],editing[i]]=[editing[i],editing[i+1]];
 else return;
 renderEditor();
});
$('#addm').onclick=()=>{editing.push({id:newMealId(),label:'',food:''});renderEditor();const ins=$$('#prows input');ins[ins.length-1].focus()};
$('#reset').onclick=()=>{editing=clients[open].plan.map(m=>({...m}));renderEditor()};
$('#savep').onclick=()=>{
  const plan=editing.filter(m=>m.label.trim()||m.food.trim()).map((m,i)=>({id:m.id,label:m.label.trim()||'Meal '+(i+1),food:m.food.trim()}));
  if(!plan.length){$('#phelp').textContent='Add at least one meal before saving.';return}
  clients[open].plan=plan;editing=null;
  setDoc(dref(open),{plan},{merge:true}).then(()=>dstatus('Plan saved.')).catch(e=>dstatus('Could not save plan ('+(e.code||'error')+').'));
  renderDay();renderHist();renderPlan();setTab('day');
};
$('#savet').onclick=async()=>{
  const name=$('#tname').value.trim(),tm=$('#tmsg');if(!name){tm.textContent='Give the template a name first.';$('#tname').focus();return}
  const plan=editing.filter(m=>m.label.trim()||m.food.trim()).map(m=>({id:m.id,label:m.label.trim(),food:m.food.trim()}));
  if(!plan.length){tm.textContent='The plan is empty.';return}
  try{await setDoc(doc(fs,'templates','t'+Date.now().toString(36)),{name,plan});$('#tname').value='';tm.textContent='Saved as template "'+name+'". It now shows when adding a client.'}
  catch(err){tm.textContent='Could not save template ('+(err.code||'error')+').'}
};
$('#rmclient').onclick=async()=>{
  const c=clients[open];if(!c||!confirm('Remove '+c.name+'? They will no longer see their plan.'))return;
  try{await deleteDoc(cref(open));$('#back').click()}catch(e){dstatus('Could not remove ('+(e.code||'error')+').')}
};
function setTab(v){
  for(const s of ['day','history','plan'])$('#v-'+s).hidden=s!==v;
  $$('#dtabs [data-v]').forEach(b=>b.setAttribute('aria-current',String(b.dataset.v===v)));
  $('#week').hidden=v!=='day';$('#detail').dataset.tab=v;
  window.scrollTo(0,0);
}
$('#dtabs').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b)setTab(b.dataset.v)});

/* ---------- sign-in and live data ---------- */
$$('.out').forEach(b=>b.onclick=()=>signOut(auth));
function gate(msg,btn,btn2,steps=true){
  $('#gate').hidden=false;$('#gmsg').textContent=msg||'';$('#gsteps').hidden=!steps;
  for(const[g,b]of[[$('#gbtn'),btn],[$('#gbtn2'),btn2]]){g.hidden=!b;if(b){g.innerHTML=b[0];g.onclick=b[1]}}
}
const GBTN='<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.8 6C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.3.8-4.7l-7.8-6C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.8-6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.8 6C6.6 42.6 14.6 48 24 48z"/></svg>Sign in with Google';
const signIn=()=>signInWithPopup(auth,new GoogleAuthProvider()).catch(e=>gate('Sign-in failed: '+(e.code||e.message),[GBTN,signIn]));
const out=['Sign out',()=>signOut(auth)];
function watchLogs(e){
  return onSnapshot(query(collection(fs,COL(),e,'log'),where('d','>=',START)),s=>{
    const n={};for(const x of s.docs){const v=x.data();n[v.d+'_'+v.m]=v}logs[e]=n;
    if(role==='trainer'&&!open)renderHome();
    if(open===e){patchDay();renderHist()}
  },()=>{});
}
// A client (added by the trainer) wins; otherwise someone tracking on their own; otherwise offer to start.
async function pickMode(u){
  const gen=authGen;let mode='';
  try{if((await getDoc(cref(meEmail))).exists())mode='client';}catch(e){}
  if(!mode){try{if((await getDoc(doc(fs,'solo',meEmail))).exists())mode='solo';}catch(e){}}
  if(gen!==authGen)return;
  if(!mode){
    gate("You're not linked to a coach yet. If your coach is adding you, ask them to use "+meEmail+". Or plan and track your diet on your own:",
      ['Start my own plan',async()=>{
        gate('Setting up your plan…',null,null,false);
        try{await setDoc(doc(fs,'solo',meEmail),{name:u.displayName||meEmail,email:meEmail,plan:STARTER,created:TODAY});pickMode(u)}
        catch(e){gate('Could not create your plan ('+(e.code||'error')+').',out,null,false)}
      }],out,false);
    return;
  }
  role=mode;let started=false;
  subs.push(onSnapshot(dref(meEmail),s=>{
    if(!s.exists()){if(!s.metadata.fromCache)gate(role==='client'?'Your coach removed your plan. Sign out and back in to start your own.':'Your plan was not found.',out,null,false);return}
    const v=s.data();clients[meEmail]={name:v.name||meEmail,email:meEmail,plan:v.plan||[],created:v.created||TODAY};
    $('#gate').hidden=true;
    if(!started){started=true;subs.push(watchLogs(meEmail));openClient(meEmail);
      if(role==='solo'&&!(v.plan||[]).some(m=>m.food))setTab('plan');
      maybeIntro()}
    else{renderDay();renderHist();renderPlan()}
  },e=>gate('Could not load your plan ('+(e.code||'error')+').',out,null,false)));
}

let authGen=0;
onAuthStateChanged(auth,u=>{
  authGen++;
  subs.forEach(f=>f());dsubs.forEach(f=>f());subs=[];dsubs=[];
  clients={};logs={};notes={};templates={};open=null;editing=null;pendingOpen=null;$('#intro').hidden=true;$('#client-search').value='';$('#client-filter').value='all';
  if(!u){$('#home').hidden=true;$('#detail').hidden=true;gate('',[GBTN,signIn]);return}
  meEmail=norm(u.email);meName=u.displayName||'';role=null;gate('Loading…',null,null,false);

  if(isTrainer(meEmail)){
    role='trainer';const logSubs={};let first=true;
    subs.push(onSnapshot(collection(fs,'clients'),s=>{
      const n={};for(const x of s.docs){const v=x.data();n[x.id]={name:v.name||x.id,email:x.id,plan:v.plan||[],created:v.created||TODAY}}
      for(const e in n)if(!logSubs[e])logSubs[e]=watchLogs(e);
      for(const e in logSubs)if(!n[e]){logSubs[e]();delete logSubs[e];delete logs[e]}
      clients=n;$('#gate').hidden=true;
      if(pendingOpen&&clients[pendingOpen]){openPending();return}
      if(open&&!clients[open]){$('#back').click();return}
      if(open){renderDay();renderHist();renderPlan()}else{show('home');renderHome()}
      if(first){first=false;maybeIntro()}
    },e=>gate('Could not load clients ('+(e.code||'error')+'). Check that the trainer email is in the Firestore rules.',out,null,false)));
    subs.push(()=>Object.values(logSubs).forEach(f=>f()));
    subs.push(onSnapshot(collection(fs,'templates'),s=>{const n={};for(const x of s.docs)n[x.id]=x.data();templates=n;if(!open)renderHome()},()=>{}));
  }else{
    pickMode(u);
  }
});
