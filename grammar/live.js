// المكالمة الصوتية بنفس الاتصال المباشر، ولا تُسجّل.
// مجموعة خاصة تتصل مباشرة بين الأجهزة (PeerJS). لا يوجد خادم بيانات: آخر نشاط لكل شخص يُحفظ على أجهزة المجموعة فقط.
{
const LS={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const rnd=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(x=>'abcdefghjkmnpqrstuvwxyz23456789'[x%31]).join('');
const okCode=c=>typeof c==='string'&&/^[a-z0-9]{10,40}$/.test(c);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const url=new URL(location.href),fromLink=url.searchParams.get('g');
let code=okCode(fromLink)?fromLink:LS.get('warsha-room',null),name=LS.get('warsha-name',''),uid=LS.get('warsha-uid',null);
if(!okCode(code))code=null;if(!uid){uid=rnd(14);LS.set('warsha-uid',uid)}
const SLOTS=8,PRE='warsha7-';
const link=()=>location.origin+location.pathname+'?g='+code;

/* الأصدقاء المحفوظون على هذا الجهاز */
const friends=LS.get('warsha-friends-'+code,{}),snaps=[];let st;
const fireDocs=()=>snaps.forEach(f=>f({docs:Object.entries(friends).map(([id,d])=>({id,exists:true,data:()=>d})),metadata:{fromCache:false}}));
const keepFriends=()=>{clearTimeout(st);st=setTimeout(()=>{LS.set('warsha-friends-'+code,friends);fireDocs()},400)};
const db={doc:p=>{const id=p.split('/')[1];return{set:async d=>{friends[id]={...d,name};keepFriends()},delete:async()=>{delete friends[id];keepFriends()}}},
  collection:()=>({onSnapshot(f){snaps.push(f);setTimeout(fireDocs);return()=>{}}})};
const user={id:async()=>uid,profiles:async ids=>Object.fromEntries(ids.map(i=>[i,{name:live.get(i)?.name||friends[i]?.name||''}]))};

/* الاتصال */
const live=new Map(),conns=new Map(),subs=[];let peer=null,slot=0,mine={},ft,pt;
const all=()=>[{peer:'me',by:uid,isMe:true,sameTab:true,kind:'viewer',guest:false,presence:mine,updatedAt:Date.now()},...[...conns.values()].filter(c=>c.m&&c.m.id!==uid).map(c=>({peer:c.peer,by:c.m.id,isMe:false,sameTab:false,kind:'viewer',guest:false,presence:c.m.p,updatedAt:c.at}))];
const fire=()=>{clearTimeout(ft);ft=setTimeout(()=>{subs.forEach(f=>f({peers:all(),joined:[],left:[],updated:[]}));sync()},30)};
const msg=()=>({id:uid,n:name,p:mine,c:inCall?(muted?2:1):0,f:follow||''});
const cast=()=>{clearTimeout(pt);pt=setTimeout(()=>{for(const c of conns.values())if(c.open)try{c.send(msg())}catch{}},80)};
const room={peers:all,presence:async p=>{mine={...mine,...p};for(const k in mine)if(mine[k]===null)delete mine[k];cast();fire()},onPeers:f=>{subs.push(f);fire();return()=>{}}};
const drop=c=>{if(conns.get(c.peer)===c){conns.delete(c.peer);hang(c.peer);fire()}};
const attach=c=>{
  const old=conns.get(c.peer);if(old&&old!==c)try{old.close()}catch{}
  conns.set(c.peer,c);c.at=Date.now();
  c.on('open',()=>{c.at=Date.now();c.send(msg())});
  c.on('data',d=>{
    const now=Date.now();if(now-(c.w||0)>1000){c.w=now;c.k=0}if(++c.k>15)return;
    if(!d||typeof d!=='object'||typeof d.id!=='string'||!/^[a-z0-9]{8,30}$/.test(d.id)||JSON.stringify(d).length>9000)return;
    if(c.m&&c.m.id!==d.id)return;
    const p=d.p&&typeof d.p==='object'&&!Array.isArray(d.p)?d.p:{},L=p.L&&typeof p.L==='object'?p.L:null;
    c.at=Date.now();c.m={id:d.id,p,c:d.c===1||d.c===2?d.c:0,f:d.f===uid};const n=String(d.n||'').slice(0,24);live.set(d.id,{name:n});
    if(d.id!==uid){if(L){const lg=Array.isArray(L.log)?L.log.filter(x=>x&&typeof x==='object').slice(0,30).map(x=>({t:+x.t||0,x:String(x.x||'').slice(0,110),y:typeof x.y==='boolean'?x.y:null})):[];
      friends[d.id]={name:n,b:L.b&&typeof L.b==='object'?L.b:{},log:lg.length?lg:friends[d.id]?.log||[],t:Date.now()};
      const ids=Object.keys(friends);if(ids.length>30)ids.sort((a,b)=>(friends[a].t||0)-(friends[b].t||0)).slice(0,ids.length-30).forEach(i=>delete friends[i])}else if(!L&&friends[d.id])delete friends[d.id];keepFriends()}
    fire()});
  c.on('close',()=>drop(c));c.on('error',()=>drop(c));
};
let netErr='',joinedAt=0,stuck=0;
const pid=s=>PRE+code+'-'+s;
const mesh=()=>{
  if(!peer||peer.destroyed)return;if(peer.disconnected){try{peer.reconnect()}catch{}return}if(!peer.open)return;
  for(const c of [...conns.values()])if(!calls.get(c.peer)?.ok&&Date.now()-c.at>(c.open?80000:15000)){try{c.close()}catch{}drop(c)}
  for(let s=1;s<slot;s++)if(!conns.has(pid(s)))attach(peer.connect(pid(s),{reliable:true,serialization:'json'}));
  cast();sync();
};
const claim=s=>{
  if(s>SLOTS)return setTimeout(()=>claim(1),15000);
  slot=s;const p=peer=new Peer(pid(s),window.PEER_OPTS||{});let again=false;
  const retry=(n,ms)=>{if(again)return;again=true;try{p.destroy()}catch{}setTimeout(()=>claim(n),ms)};
  p.on('open',()=>{netErr='';mesh()});p.on('connection',c=>{if([...Array(SLOTS)].some((_,i)=>c.peer===pid(i+1)))attach(c);else c.close()});
  p.on('call',m=>{const c=conns.get(m.peer);if(inCall&&c?.m&&c.m.id!==uid){c.m.c||=1;hang(m.peer);watch(m);m.answer(stream)}else m.close()});
  p.on('error',e=>{if(!/unavailable-id|peer-unavailable/.test(e.type)){netErr=e.type;fire()}if(e.type==='unavailable-id')retry(s+1,50);else if(e.type==='peer-unavailable'){for(const c of [...conns.values()])if(!c.open&&e.message.includes(c.peer))drop(c)}else if(e.type==='browser-incompatible')again=true;else if(!p.open)retry(s,6000)});
};
addEventListener('pagehide',()=>{if(inCall)leave();try{peer?.destroy()}catch{}});
addEventListener('pageshow',e=>{if(e.persisted&&joined){conns.clear();claim(1)}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)mesh()});
let joined=false,go;const ready=new Promise(r=>go=r);
const join=()=>{if(joined){cast();return}joined=true;joinedAt=Date.now();LS.set('warsha-room',code);LS.set('warsha-name',name);history.replaceState(null,'','?g='+code+location.hash);$('gstart')?.remove();go();claim(1);setInterval(mesh,5000)};
window.claude={use:n=>n==='room'?ready.then(()=>room):n==='user'?ready.then(()=>user):n==='db'?ready.then(()=>db):Promise.resolve(null)};

/* المكالمة: كل جهازين في المكالمة بينهما اتصال واحد، يبدؤه صاحب الرقم الأعلى */
const $=i=>document.getElementById(i);
const calls=new Map(),later=new Set();let inCall=false,muted=false,stream=null,since=0,follow=null,lastV='',lastS='',lastC=-1,busy=false,rang='';
const say=t=>{const e=$('toast');e.textContent=t;e.hidden=false;clearTimeout(say.t);say.t=setTimeout(()=>e.hidden=true,6000)};
function hang(id){const k=calls.get(id);if(!k)return;calls.delete(id);k.au?.remove();try{k.m.close()}catch{}}
const watch=m=>{
  const k={m,at:Date.now(),ok:false};calls.set(m.peer,k);const end=()=>{if(calls.get(m.peer)===k){hang(m.peer);fire()}};
  m.on('stream',s=>{if(k.au)return;k.ok=true;since||=Date.now();const a=k.au=document.createElement('audio');a.autoplay=true;a.setAttribute('playsinline','');a.srcObject=s;document.body.append(a);a.play().catch(()=>{say('اضغط أي مكان في الصفحة لتسمع الصوت.');addEventListener('click',()=>a.play().catch(()=>{}),{once:true})});fire()});
  m.on('close',end);m.on('error',end);m.on('iceStateChanged',s=>{if(s==='failed'||s==='closed')end()});
};
const num=c=>+c.peer.split('-').pop();
const others=()=>{const o=new Map();for(const c of conns.values())if(c.open&&c.m&&c.m.id!==uid){const x=o.get(c.m.id);if(!x||c.m.c&&!x.m.c)o.set(c.m.id,c)}return[...o.values()]};
const wa=()=>'https://wa.me/?text='+encodeURIComponent('أنا في المكالمة، ادخل نتعلم سوا: '+link());
const nm=c=>live.get(c.m.id)?.name||'زميلك';
function sync(){
  for(const [id,k] of [...calls]){const c=conns.get(id);if(!inCall||!c?.m?.c)hang(id);else if(!k.ok&&Date.now()-k.at>20000){stuck++;hang(id)}else if(k.ok)stuck=0}
  if(inCall&&peer?.open)for(const c of conns.values())if(c.open&&c.m?.c&&c.m.id!==uid&&!calls.has(c.peer)&&slot>num(c)){const m=peer.call(c.peer,stream);if(m)watch(m)}
  if(follow){const c=others().find(c=>c.m.id===follow);if(c)goto(c.m.p.L)}
  bar();
}
const goto=L=>{
  if(!L)return;const v=/^[a-z-]{3,24}$/.test(L.v)?L.v:'',s=typeof L.s==='string'?L.s:'';
  if(v&&v!==lastV){lastV=v;lastS='';lastC=-1;if((location.hash.slice(1)||'home')!==v)location.hash=v}
  if(/-class$/.test(v)&&Number.isInteger(L.cs)&&L.cs!==lastC){lastC=L.cs;setTimeout(()=>dispatchEvent(new CustomEvent('cls-step',{detail:L.cs})),350)}
  if(s!==lastS){lastS=s;if(s)setTimeout(()=>{const h=[...document.querySelectorAll('#view h2')].find(x=>x.firstChild.textContent.trim()===s);h?.scrollIntoView({behavior:'smooth',block:'start'})},120)}
};
const enter=async()=>{
  if(inCall||busy)return;if(!navigator.mediaDevices?.getUserMedia)return say('هذا المتصفح لا يدعم المكالمات. افتح الرابط من كروم أو سفاري مباشرة، وليس من داخل واتساب.');
  busy=true;bar();
  try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});inCall=true;muted=false;since=0;later.clear();
    stream.getAudioTracks()[0].onended=()=>{if(inCall){leave();say('انقطع المايكروفون وانتهت المكالمة. اتصل من جديد.')}}}
  catch(e){say(e.name==='NotAllowedError'?'المايكروفون ممنوع. اسمح به لهذا الموقع من إعدادات المتصفح، ثم جرّب مرة ثانية.':e.name==='NotFoundError'?'ما لقينا مايكروفون في جهازك.':'تعذّر تشغيل المايكروفون. أغلق أي مكالمة ثانية وجرّب من جديد.')}
  busy=false;cast();sync();
};
function leave(){inCall=false;follow=null;for(const id of [...calls.keys()])hang(id);stream?.getTracks().forEach(t=>{t.onended=null;t.stop()});stream=null;since=0;for(const c of others())if(c.m.c)later.add(c.m.id);for(const c of conns.values())if(c.open)try{c.send(msg())}catch{}bar()}
const ring=()=>{try{const a=ring.a||=new AudioContext();if(a.state!=='running')return;[0,.25,.9,1.15].forEach(t=>{const o=a.createOscillator(),g=a.createGain();o.frequency.value=660;g.gain.value=.08;o.connect(g).connect(a.destination);o.start(a.currentTime+t);o.stop(a.currentTime+t+.16)})}catch{}};
addEventListener('click',()=>{try{(ring.a||=new AudioContext()).resume()}catch{}},{once:true});
const clock=()=>{if(!since)return'';const s=(Date.now()-since)/1000|0;return`${String(s/60|0).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`};
function bar(){
  const el=$('cbar');if(!el)return;const o=others(),on=o.filter(c=>c.m.c);for(const i of [...later])if(!on.some(c=>c.m.id===i))later.delete(i);
  const inc=!inCall&&on.find(c=>!later.has(c.m.id));rang=inc?inc.m.id:'';
  let h='';
  if(busy)h='<p>اسمح باستخدام المايكروفون…</p>';
  else if(inCall){const ok=on.filter(c=>calls.get(c.peer)?.ok),t=ok[0]||o.find(c=>c.m.id===follow);
    h=`<p><b>${ok.length?'مكالمة مع '+ok.map(c=>esc(nm(c))+(c.m.c===2?' (كاتم)':'')).join('، '):on.length?'جاري الاتصال…':o.length?'ننتظر '+esc(nm(o[0]))+' يرد…':'المكالمة مفتوحة، ننتظر أصحابك'}</b> <span id="ctime" dir="ltr">${clock()}</span></p><div class="row"><button class="chip" data-c="mute" aria-pressed="${muted}">${muted?'صوتك مكتوم':'كتم صوتي'}</button>${t?`<button class="chip" data-c="follow" data-i="${esc(t.m.id)}" aria-pressed="${!!follow}">${follow?'أنت تتبع '+esc(nm(t)):'امشِ مع '+esc(nm(t))}</button>`:''}${o.length?'':`<a class="btn" target="_blank" rel="noopener" href="${wa()}">نادهم واتساب</a>`}<button class="btn end" data-c="end">إنهاء</button></div>${o.some(c=>c.m.f)?`<p>${esc(nm(o.find(c=>c.m.f)))} يتبع صفحتك الآن.</p>`:''}`}
  else if(inc)h=`<p><b>${esc(nm(inc))} يتصل بك</b></p><div class="row"><button class="btn gogo" data-c="join">رد</button><button class="chip" data-c="later" data-i="${esc(inc.m.id)}">لاحقًا</button></div>`;
  else if(on.length)h=`<div class="row"><p>${esc(nm(on[0]))} في المكالمة</p><button class="btn gogo" data-c="join">انضم</button></div>`;
  else if(o.length)h=`<button class="btn gogo" data-c="join">اتصل بـ ${o.length>1?'المجموعة':esc(nm(o[0]))}</button>`;
  else h='<button class="btn gogo" data-c="join">ابدأ مكالمة</button>';
  const why=joined&&!peer?.open&&Date.now()-joinedAt>9000?(netErr==='browser-incompatible'?'هذا المتصفح لا يدعم الاتصال المباشر. افتح الرابط من كروم أو سفاري.':`ما قدرنا نوصل لخدمة الربط${netErr?' ('+esc(netErr)+')':''}. بدّل الشبكة أو أوقف VPN ومانع الإعلانات، ثم حدّث الصفحة.`):stuck&&inCall&&!on.some(c=>calls.get(c.peer)?.ok)?'صاحبك موجود، لكن شبكة أحدكم تمنع الصوت المباشر. خلّوا واحدًا منكم يبدّل بين الواي فاي وبيانات الجوال.':'';
  if(why)h+=`<p class="why2">${why}</p>`;
  const cb=$('callb');if(cb)cb.textContent=inCall?'متصل':inc?'رد':'مكالمة';
  el.className=inCall||inc||busy||on.length||why?'card2':'';el.hidden=!h;
  const key=h.replace(/(<span id="ctime"[^>]*>)[^<]*/,'$1');if(el._h===key)return;el._h=key;const f=el.contains(document.activeElement)&&document.activeElement.dataset.c;el.innerHTML=h;if(f)el.querySelector(`[data-c="${f}"]`)?.focus({preventScroll:true});
}
setInterval(()=>{const t=$('ctime');if(t)t.textContent=clock()},1000);
setInterval(()=>{if(rang)ring()},2500);
const press=e=>{const b=e.target.closest('[data-c]');if(!b)return;const k=b.dataset.c;
  if(k==='join')enter();else if(k==='end')leave();else if(k==='later'){later.add(b.dataset.i);bar()}
  else if(k==='mute'){muted=!muted;stream?.getAudioTracks().forEach(t=>t.enabled=!muted);cast();bar()}
  else if(k==='follow'){if(follow)follow=null;else{const c=others().find(c=>c.m.id===b.dataset.i);if(c?.m.f)return say(`${nm(c)} يتبع صفحتك الآن. خله يوقف المتابعة أولًا.`);follow=b.dataset.i;lastV=lastS='';lastC=-1}cast();sync()}};

/* الواجهة */
let want=false;
const ask=()=>{
  let d=$('gdlg');if(!d){d=document.createElement('dialog');d.id='gdlg';document.body.append(d)}
  d.innerHTML=`<form><h2>${joined?'غيّر اسمك':code?'انضم للمجموعة':'تعلّم مع أصحابك'}</h2><p>${joined?'الاسم يظهر لمن معك في المجموعة.':'من معه رابط المجموعة يشوف أسئلتك وإجاباتك ونتائجك، وأنت تشوف تفاعله. تقدر تخفي نشاطك في أي وقت.'}</p><label for="gname">اسمك</label><input class="find" id="gname" maxlength="24" required autocomplete="nickname" value="${esc(name)}"><div class="row"><button class="btn">${joined?'حفظ':code?'ادخل':'أنشئ المجموعة'}</button><button type="button" class="chip" id="gno">${joined?'إلغاء':'أتعلم لوحدي الآن'}</button></div></form>`;
  d.querySelector('form').onsubmit=e=>{e.preventDefault();const v=$('gname').value.trim();if(!v)return;name=v.slice(0,24);LS.set('warsha-name',name);const mk=!code;if(mk)code=rnd(16);d.close();join();if(want){want=false;enter()}else if(mk)setTimeout(()=>$('pill')?.click(),300)};
  $('gno').onclick=()=>d.close();d.onclose=()=>{want=false};d.showModal();
};
window.GROUP={
  panel:()=>`<div class="row"><button class="btn" data-g="copy">انسخ رابط المجموعة</button><a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent('تعال نتعلم القواعد سوا: '+link())}">أرسله واتساب</a><button class="chip" data-g="name">غيّر اسمي</button><button class="chip" data-g="new">مجموعة جديدة</button></div><p>إذا وصل الرابط لأحد ما تعرفه، أنشئ مجموعة جديدة وأرسل رابطها لأصحابك فقط. الرابط القديم يوقف عن الوصول لك.</p>`,
  click(k,toast){if(k==='name')ask();else if(k==='new'){if(!confirm('ننشئ مجموعة جديدة برابط جديد؟ أصحابك يحتاجون الرابط الجديد عشان يشوفونك.'))return;if(inCall)leave();try{peer?.destroy()}catch{}const c=rnd(16);LS.set('warsha-room',c);location.replace(location.pathname+'?g='+c+location.hash)}else navigator.clipboard.writeText(link()).then(()=>toast('تم نسخ الرابط. أرسله لصاحبك.'),()=>toast(link()))}
};
addEventListener('DOMContentLoaded',()=>{
  const cb=document.createElement('div');cb.id='cbar';cb.hidden=true;cb.onclick=press;$('pill').before(cb);
  $('callb').onclick=()=>{if(!joined){want=true;ask()}else if(!inCall)enter();else say('أنت في المكالمة الآن. أزرار الكتم والإنهاء تحت.')};
  if(code&&name)return join();
  const b=document.createElement('button');b.id='gstart';b.className='btn';b.textContent=code?'انضم للمجموعة':'تعلّم مع أصحابك';b.onclick=ask;document.body.append(b);
  if(code)ask();
});
}
