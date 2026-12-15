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
const fire=()=>{clearTimeout(ft);ft=setTimeout(()=>subs.forEach(f=>f({peers:all(),joined:[],left:[],updated:[]})),30)};
const msg=()=>({id:uid,n:name,p:mine});
const cast=()=>{clearTimeout(pt);pt=setTimeout(()=>{for(const c of conns.values())if(c.open)try{c.send(msg())}catch{}},80)};
const room={peers:all,presence:async p=>{mine={...mine,...p};for(const k in mine)if(mine[k]===null)delete mine[k];cast();fire()},onPeers:f=>{subs.push(f);fire();return()=>{}}};
const drop=c=>{if(conns.get(c.peer)===c){conns.delete(c.peer);fire()}};
const attach=c=>{
  const old=conns.get(c.peer);if(old&&old!==c)try{old.close()}catch{}
  conns.set(c.peer,c);c.at=Date.now();
  c.on('open',()=>{c.at=Date.now();c.send(msg())});
  c.on('data',d=>{
    if(!d||typeof d!=='object'||typeof d.id!=='string'||!/^[a-z0-9]{8,30}$/.test(d.id)||JSON.stringify(d).length>9000)return;
    const p=d.p&&typeof d.p==='object'&&!Array.isArray(d.p)?d.p:{},L=p.L&&typeof p.L==='object'?p.L:null;
    c.at=Date.now();c.m={id:d.id,p};const n=String(d.n||'').slice(0,24);live.set(d.id,{name:n});
    if(d.id!==uid){if(L)friends[d.id]={name:n,b:L.b||{},log:Array.isArray(L.log)&&L.log.length?L.log:friends[d.id]?.log||[],t:Date.now()};else if(!L&&friends[d.id])delete friends[d.id];keepFriends()}
    fire()});
  c.on('close',()=>drop(c));c.on('error',()=>drop(c));
};
const pid=s=>PRE+code+'-'+s;
const mesh=()=>{
  if(!peer||peer.destroyed)return;if(peer.disconnected){try{peer.reconnect()}catch{}return}if(!peer.open)return;
  for(const c of [...conns.values()])if(Date.now()-c.at>(c.open?80000:15000)){try{c.close()}catch{}drop(c)}
  for(let s=1;s<slot;s++)if(!conns.has(pid(s)))attach(peer.connect(pid(s),{reliable:true,serialization:'json'}));
  cast();
};
const claim=s=>{
  if(s>SLOTS)return setTimeout(()=>claim(1),15000);
  slot=s;const p=peer=new Peer(pid(s),window.PEER_OPTS||{});let again=false;
  const retry=(n,ms)=>{if(again)return;again=true;try{p.destroy()}catch{}setTimeout(()=>claim(n),ms)};
  p.on('open',mesh);p.on('connection',c=>{if([...Array(SLOTS)].some((_,i)=>c.peer===pid(i+1)))attach(c);else c.close()});
  p.on('error',e=>{if(e.type==='unavailable-id')retry(s+1,50);else if(e.type==='peer-unavailable'){for(const c of [...conns.values()])if(!c.open&&e.message.includes(c.peer))drop(c)}else if(e.type==='browser-incompatible')again=true;else if(!p.open)retry(s,6000)});
};
addEventListener('pagehide',()=>{try{peer?.destroy()}catch{}});
addEventListener('pageshow',e=>{if(e.persisted&&joined){conns.clear();claim(1)}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)mesh()});
let joined=false,go;const ready=new Promise(r=>go=r);
const join=()=>{if(joined){cast();return}joined=true;LS.set('warsha-room',code);LS.set('warsha-name',name);history.replaceState(null,'','?g='+code+location.hash);$('gstart')?.remove();go();claim(1);setInterval(mesh,5000)};
window.claude={use:n=>n==='room'?ready.then(()=>room):n==='user'?ready.then(()=>user):n==='db'?ready.then(()=>db):Promise.resolve(null)};

/* الواجهة */
const $=i=>document.getElementById(i);
const ask=()=>{
  let d=$('gdlg');if(!d){d=document.createElement('dialog');d.id='gdlg';document.body.append(d)}
  d.innerHTML=`<form><h2>${joined?'غيّر اسمك':code?'انضم للمجموعة':'تعلّم مع أصحابك'}</h2><p>${joined?'الاسم يظهر لمن معك في المجموعة.':'من معه رابط المجموعة يشوف أسئلتك وإجاباتك ونتائجك، وأنت تشوف تفاعله. تقدر تخفي نشاطك في أي وقت.'}</p><label for="gname">اسمك</label><input class="find" id="gname" maxlength="24" required autocomplete="nickname" value="${esc(name)}"><div class="row"><button class="btn">${joined?'حفظ':code?'ادخل':'أنشئ المجموعة'}</button><button type="button" class="chip" id="gno">${joined?'إلغاء':'أتعلم لوحدي الآن'}</button></div></form>`;
  d.querySelector('form').onsubmit=e=>{e.preventDefault();const v=$('gname').value.trim();if(!v)return;name=v.slice(0,24);LS.set('warsha-name',name);const mk=!code;if(mk)code=rnd(16);d.close();join();if(mk)setTimeout(()=>$('pill')?.click(),300)};
  $('gno').onclick=()=>d.close();d.showModal();
};
window.GROUP={
  panel:()=>`<div class="row"><button class="btn" data-g="copy">انسخ رابط المجموعة</button><a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent('تعال نتعلم القواعد سوا: '+link())}">أرسله واتساب</a><button class="chip" data-g="name">غيّر اسمي</button></div>`,
  click(k,toast){if(k==='name')ask();else navigator.clipboard.writeText(link()).then(()=>toast('تم نسخ الرابط. أرسله لصاحبك.'),()=>toast(link()))}
};
addEventListener('DOMContentLoaded',()=>{
  if(code&&name)return join();
  const b=document.createElement('button');b.id='gstart';b.className='btn';b.textContent=code?'انضم للمجموعة':'تعلّم مع أصحابك';b.onclick=ask;document.body.append(b);
  if(code)ask();
});
}
