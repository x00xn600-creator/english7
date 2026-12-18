{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const R=a=>a[Math.random()*a.length|0],shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const plain=s=>s.replace(/\*/g,''),mk=s=>esc(s).replace(/\*(.+?)\*/g,'<mark>$1</mark>'),en=s=>`<bdi lang="en" dir="ltr">${mk(s)}</bdi>`;
const cap=s=>s[0].toUpperCase()+s.slice(1);
const spk=s=>`<button class="spk" data-say="${esc(plain(s))}" aria-label="اسمع: ${esc(plain(s))}"><svg aria-hidden="true"><use href="#spk"/></svg></button>`;

/* ---------- حفظ ---------- */
let S={best:{},miss:[],slow:false};
try{S=Object.assign(S,JSON.parse(localStorage.getItem('warsha-v1')||'{}'))}catch{}
const save=()=>{try{localStorage.setItem('warsha-v1',JSON.stringify(S))}catch{}};

/* ---------- نشاطي المباشر: يُعبّأ من الصفحة ويُرسل لمن معي ---------- */
const ME={v:'home',s:'',q:null,x:'',log:[],b:S.best};let send=()=>{},keep=()=>{};
const pub=o=>{Object.assign(ME,o);ME.b=S.best;send()};
const logit=(x,y)=>{ME.log=[{t:Date.now(),x:x.slice(0,110),y},...ME.log].slice(0,30);pub({});keep()};

/* ---------- الصوت ---------- */
let tts=null,run=0;
try{window.claude?.use?.('tts').then(t=>{tts=t},()=>{})}catch{}
let tt;const toast=m=>{const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,3500)};
const local=(list,id)=>new Promise((ok,no)=>{
  const sy=window.speechSynthesis;if(!sy||!window.SpeechSynthesisUtterance)return no();
  sy.cancel();const v=sy.getVoices().find(v=>/^en[-_](US|GB)/i.test(v.lang))||sy.getVoices().find(v=>/^en/i.test(v.lang));
  let begun=false;const guard=setTimeout(()=>{if(!begun){sy.cancel();no()}},4000);
  list.forEach((x,i)=>{const u=new SpeechSynthesisUtterance(x);u.lang=v?v.lang:'en-US';if(v)u.voice=v;u.rate=S.slow?.6:.92;
    u.onstart=()=>{begun=true;clearTimeout(guard)};u.onend=()=>{if(i===list.length-1)ok()};u.onerror=e=>{clearTimeout(guard);/cancel|interrupt/.test(e.error)?ok():no()};sy.speak(u)});
});
const say=async(x,btn)=>{
  const list=[].concat(x),id=++run;$$('.on').forEach(b=>b.classList.remove('on'));btn?.classList.add('on');
  try{
    if(tts){try{await tts.speak(list.map(text=>({text,language:'en'})),{rate:S.slow?.7:.95})}catch(e){if(id!==run)return;if(/stop|replac|abort|cancel/i.test(e?.code||''))return;await local(list,id)}}
    else await local(list,id);
  }catch{if(id===run)toast('الصوت غير متاح في هذا المتصفح. جرّب كروم أو سفاري.')}
  finally{btn?.classList.remove('on')}
};
const hush=()=>{run++;try{tts?.stop()}catch{}try{speechSynthesis.cancel()}catch{}};
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-say]');if(b){pub({x:'يسمع: '+b.dataset.say});return say(b.dataset.say,b)}
  const a=e.target.closest('[data-all]');if(a){if(a.classList.contains('on')){hush();a.classList.remove('on');return}say($$('[data-say]',a.closest('.sec')).map(x=>x.dataset.say),a)}
});
const th=$('#theme'),dk=()=>document.documentElement.dataset.theme?document.documentElement.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches,tl=()=>th.setAttribute('aria-label',dk()?'العرض الأبيض':'العرض الأسود');tl();th.onclick=()=>{const t=dk()?'light':'dark';document.documentElement.dataset.theme=t;try{localStorage.setItem('warsha-theme',t)}catch{}tl();toast(t==='dark'?'العرض الأسود':'العرض الأبيض')};
const slow=$('#slow'),ps=()=>slow.setAttribute('aria-pressed',S.slow);ps();slow.onclick=()=>{S.slow=!S.slow;save();ps()};

/* ---------- قواعد الإملاء ---------- */
const DBL=new Set('stop plan shop swim run sit get cut put begin win forget hit'.split(' '));
const V='aeiou',cy=v=>v.endsWith('y')&&!V.includes(v.at(-2));
const sF=v=>v==='have'?'has':cy(v)?v.slice(0,-1)+'ies':/(s|sh|ch|x|z|o)$/.test(v)?v+'es':v+'s';
const ing=v=>DBL.has(v)?v+v.at(-1)+'ing':/ie$/.test(v)?v.slice(0,-2)+'ying':/[^eoy]e$/.test(v)?v.slice(0,-1)+'ing':v+'ing';
const ed=v=>DBL.has(v)?v+v.at(-1)+'ed':v.endsWith('e')?v+'d':cy(v)?v.slice(0,-1)+'ied':v+'ed';
const sWhy=v=>v==='have'?'have شاذ: تصير has.':cy(v)?'ينتهي بحرف ساكن + y، فتتحول y إلى ies.':/(s|sh|ch|x|z|o)$/.test(v)?'ينتهي بـ s أو sh أو ch أو x أو o، فنضيف es.':'نضيف s فقط.';
const ingWhy=v=>DBL.has(v)?'آخره حرف علة ثم حرف ساكن مع نبرة على آخر مقطع، فنضاعف الحرف الأخير.':/ie$/.test(v)?'تتحول ie إلى y قبل ing.':/[^eoy]e$/.test(v)?'نحذف e الصامتة قبل ing.':'نضيف ing مباشرة.';
const edWhy=v=>DBL.has(v)?'نضاعف الحرف الأخير ثم نضيف ed.':v.endsWith('e')?'ينتهي بـ e، فنضيف d فقط.':cy(v)?'حرف ساكن + y: تتحول y إلى ied.':'نضيف ed.';

/* ---------- البيانات ---------- */
const P=s=>s.trim().split('\n').map(l=>l.split('|').map(x=>x.trim()));
const NOUN=[
 {k:'Common',ar:'الاسم العام',d:'اسم مشترك لكل أفراد النوع الواحد، ولا يبدأ بحرف كبير إلا في أول الجملة.',w:P(`boy|ولد
girl|بنت
river|نهر
city|مدينة
teacher|معلم
book|كتاب
car|سيارة
dog|كلب
country|دولة
doctor|طبيب`),s:P(`The *boy* is reading a *book*.|الولد يقرأ كتابًا.
This *river* is very long.|هذا النهر طويل جدًا.
My *teacher* lives in a small *city*.|معلمي يسكن في مدينة صغيرة.`)},
 {k:'Proper',ar:'الاسم العلم',d:'اسم شخص أو مكان أو شيء بعينه، ويبدأ دائمًا بحرف كبير.',w:P(`Egypt|مصر
Sudan|السودان
Rome|روما
Riyadh|الرياض
Ahmed|أحمد
Sara|سارة
Friday|الجمعة
Ramadan|رمضان
Africa|أفريقيا
Arabic|اللغة العربية`),s:P(`*Rome* is a beautiful historic city.|روما مدينة تاريخية جميلة.
*Ahmed* lives in *Riyadh*.|أحمد يسكن في الرياض.
We don't work on *Friday*.|نحن لا نعمل يوم الجمعة.`)},
 {k:'Collective',ar:'الاسم الجمعي',d:'كلمة واحدة تدل على مجموعة كاملة.',w:P(`team|فريق
family|عائلة
police|شرطة
class|صف من الطلاب
army|جيش
crowd|حشد
audience|جمهور
committee|لجنة
herd|قطيع
staff|طاقم الموظفين`),s:P(`My *family* is big.|عائلتي كبيرة.
Our *team* plays well.|فريقنا يلعب جيدًا.
The *police* are here.|الشرطة هنا. (police تأخذ are دائمًا)`)},
 {k:'Compound',ar:'الاسم المركب',d:'كلمتان أو أكثر تكوّنان معنى واحدًا. قد تُكتب متصلة أو منفصلة، وليست دائمًا اسمين.',w:P(`school bus|حافلة مدرسية
police station|مركز شرطة
football|كرة قدم
post office|مكتب بريد
team manager|مدير الفريق
toothbrush|فرشاة أسنان
classroom|فصل دراسي
bedroom|غرفة نوم
swimming pool|مسبح
blackboard|سبورة`),s:P(`The *school bus* is late.|الحافلة المدرسية متأخرة.
The *post office* is near the *police station*.|مكتب البريد قريب من مركز الشرطة.
I need a new *toothbrush*.|أحتاج فرشاة أسنان جديدة.`)},
 {k:'Abstract',ar:'الاسم المعنوي',d:'شيء لا يُرى ولا يُلمس، بل نشعر به أو نفكر فيه.',w:P(`happiness|سعادة
sorrow|حزن
sickness|مرض
poverty|فقر
richness|غنى
love|حب
courage|شجاعة
freedom|حرية
honesty|صدق
friendship|صداقة`),s:P(`*Honesty* is important.|الصدق مهم.
Money can't buy *happiness*.|المال لا يشتري السعادة.
Their *friendship* is strong.|صداقتهم قوية.`)},
 {k:'Material',ar:'اسم المادة',d:'المادة الخام التي تُصنع منها الأشياء. المكتب desk ليس اسم مادة، أما الخشب wood فهو اسم مادة.',w:P(`wood|خشب
iron|حديد
glass|زجاج
gold|ذهب
silver|فضة
cotton|قطن
plastic|بلاستيك
leather|جلد
paper|ورق
wool|صوف`),s:P(`The desk is made of *wood*.|المكتب مصنوع من الخشب.
Nails are made of *iron*.|المسامير مصنوعة من الحديد.
The windows are made of *glass*.|النوافذ مصنوعة من الزجاج.`)}
];
const PRO=[
 ['Subject','ضمائر الفاعل','تأتي قبل الفعل.','I, you, he, she, it, we, they',P(`*She* works in a bank.|هي تعمل في بنك.
*They* are my friends.|هم أصدقائي.
*It* is raining.|إنها تمطر.`)],
 ['Object','ضمائر المفعول','تأتي بعد الفعل أو بعد حرف الجر.','me, you, him, her, it, us, them',P(`I know *him*.|أنا أعرفه.
Please help *us*.|من فضلك ساعدنا.
This gift is for *her*.|هذه الهدية لها.`)],
 ['Possessive','ضمائر الملكية','تحل محل الاسم، فلا يأتي بعدها اسم.','mine, yours, his, hers, ours, theirs',P(`This book is *mine*.|هذا الكتاب لي.
Is this car *yours*?|هل هذه السيارة لك؟
The big house is *theirs*.|البيت الكبير لهم.`)],
 ['Demonstrative','ضمائر الإشارة','this وthese للقريب، وthat وthose للبعيد.','this, these, that, those',P(`*This* is my phone.|هذا هاتفي. (مفرد قريب)
*These* are my keys.|هذه مفاتيحي. (جمع قريب)
*That* is our school.|تلك مدرستنا. (مفرد بعيد)
*Those* are their cars.|تلك سياراتهم. (جمع بعيد)`)],
 ['Interrogative','ضمائر الاستفهام','نسأل بها عن الأشخاص والأشياء.','who, whom, whose, what, which',P(`*Who* is that man?|من ذلك الرجل؟
*What* do you want?|ماذا تريد؟
*Whose* is this bag?|لمن هذه الحقيبة؟
*Which* is better?|أيهما أفضل؟`)],
 ['Reflexive','الضمائر الانعكاسية','الفاعل والمفعول شخص واحد.','myself, yourself, himself, herself, itself, ourselves, yourselves, themselves',P(`I cut *myself*.|جرحت نفسي.
She made it *herself*.|صنعته بنفسها.
They enjoyed *themselves*.|استمتعوا بوقتهم.`)]
];
const PER=[['I','me','my','mine','myself','أنا'],['you','you','your','yours','yourself','أنت'],['he','him','his','his','himself','هو'],['she','her','her','hers','herself','هي'],['we','us','our','ours','ourselves','نحن'],['they','them','their','theirs','themselves','هم']];
const PROQ=P(`___ am a student.|I|me,my,mine|فاعل قبل الفعل am.
Sara is my sister. ___ is a doctor.|She|Her,Hers,He|Sara فاعل مؤنث.
Ahmed is kind. I like ___.|him|he,his,himself|مفعول به بعد الفعل like.
Can you help ___? We are lost.|us|we,our,ours|مفعول به بعد help.
This is ___ book.|my|mine,me,I|بعده اسم (book)، فنستخدم صفة ملكية.
This book is ___.|mine|my,me,I|لا يأتي بعده اسم، فنستخدم ضمير ملكية.
That car is ___, not yours.|hers|her,she,herself|لا يوجد اسم بعده، فنستخدم hers.
___ car is new.|Their|Theirs,Them,They|بعده اسم (car).
The house is ___.|ours|our,us,we|لا يأتي بعده اسم.
___ are my shoes here.|These|This,That,It|جمع قريب.
___ is my car over there.|That|This,Those,These|مفرد بعيد.
___ mountains over there are high.|Those|That,This,These|جمع بعيد.
___ is my friend, Omar. He is next to me.|This|These,Those,They|مفرد قريب.
___ is your name?|What|Who,Whose,Whom|نسأل عن شيء.
___ is that woman?|Who|Whose,Whom,These|نسأل عن شخص.
___ phone is this?|Whose|Who,Whom,Who's|نسأل عن المالك.
I made this cake ___.|myself|me,mine,my|الفاعل I يقابله myself.
He hurt ___ at the gym.|himself|hisself,herself,his|الفاعل He يقابله himself.
They taught ___ English.|themselves|theirselves,themself,they|الفاعل They يقابله themselves.
The cat washes ___.|itself|it,its,it's|الفاعل The cat يقابله itself.
The dog is eating ___ food.|its|it's,it,itself|its للملكية، أما it's فهي it is.
Give the keys to ___.|them|they,their,theirs|بعد حرف الجر to نستخدم ضمير المفعول.
My brother and I are here. ___ are ready.|We|Us,They,Our|أخي وأنا = نحن.
We enjoyed ___ at the party.|ourselves|ourself,us,ours|الفاعل We يقابله ourselves.`);
const ADJ=P(`tall|taller|tallest|طويل|Ahmed is taller than Omar.|أحمد أطول من عمر.
short|shorter|shortest|قصير|February is shorter than March.|فبراير أقصر من مارس.
big|bigger|biggest|كبير|An elephant is bigger than a horse.|الفيل أكبر من الحصان.
small|smaller|smallest|صغير|A cat is smaller than a lion.|القطة أصغر من الأسد.
good|better|best|جيد|Your idea is better than mine.|فكرتك أفضل من فكرتي.
bad|worse|worst|سيئ|The traffic is worse than yesterday.|الزحام أسوأ من أمس.
new|newer|newest|جديد|My phone is newer than yours.|هاتفي أحدث من هاتفك.
old|older|oldest|قديم / كبير السن|My father is older than my uncle.|أبي أكبر من عمي.
young|younger|youngest|صغير السن|She is younger than her brother.|هي أصغر من أخيها.
heavy|heavier|heaviest|ثقيل|Iron is heavier than cotton.|الحديد أثقل من القطن.
light|lighter|lightest|خفيف|This bag is lighter than that one.|هذه الحقيبة أخف من تلك.
long|longer|longest|طويل (مسافة أو وقت)|The Nile is longer than the Thames.|النيل أطول من نهر التايمز.
near|nearer|nearest|قريب|The market is nearer than the school.|السوق أقرب من المدرسة.
cheap|cheaper|cheapest|رخيص|Tea is cheaper than coffee here.|الشاي أرخص من القهوة هنا.
expensive|more expensive|most expensive|غالي|Gold is more expensive than silver.|الذهب أغلى من الفضة.
fast|faster|fastest|سريع|A plane is faster than a car.|الطائرة أسرع من السيارة.
slow|slower|slowest|بطيء|A turtle is slower than a rabbit.|السلحفاة أبطأ من الأرنب.
hot|hotter|hottest|حار|Summer is hotter than spring.|الصيف أحر من الربيع.
cold|colder|coldest|بارد|Winter is colder than autumn.|الشتاء أبرد من الخريف.
easy|easier|easiest|سهل|This exam is easier than the last one.|هذا الاختبار أسهل من السابق.
happy|happier|happiest|سعيد|He looks happier than before.|يبدو أسعد من قبل.
busy|busier|busiest|مشغول|Today is busier than Monday.|اليوم أكثر انشغالًا من الاثنين.
large|larger|largest|واسع / كبير|Africa is larger than Europe.|أفريقيا أكبر من أوروبا.
nice|nicer|nicest|لطيف|The new park is nicer than the old one.|الحديقة الجديدة ألطف من القديمة.
thin|thinner|thinnest|نحيف|This book is thinner than that one.|هذا الكتاب أنحف من ذاك.
beautiful|more beautiful|most beautiful|جميل|The beach is more beautiful than the city.|الشاطئ أجمل من المدينة.
difficult|more difficult|most difficult|صعب|Math is more difficult than art for me.|الرياضيات أصعب من الرسم بالنسبة لي.
important|more important|most important|مهم|Health is more important than money.|الصحة أهم من المال.
interesting|more interesting|most interesting|ممتع|The book is more interesting than the film.|الكتاب أمتع من الفيلم.
far|farther|farthest|بعيد|The airport is farther than the station.|المطار أبعد من المحطة.`);
const adjWhy=a=>/^(good|bad|far)$/.test(a[0])?'صفة شاذة تُحفظ كما هي.':a[1].startsWith('more')?'صفة طويلة: نستخدم more وmost ولا نضيف er أو est.':a[0].endsWith('y')?'تنتهي بـ y، فتتحول إلى ier وiest.':a[0].endsWith('e')?'تنتهي بـ e، فنضيف r وst فقط.':a[1].length===a[0].length+3?'حرف علة ثم حرف ساكن: نضاعف الحرف الأخير.':'صفة قصيرة: نضيف er وest.';
const FRQ=[['always','دائمًا',100,'He is always on time.','هو دائمًا في الموعد.'],['usually','عادةً',85,'They usually study in the library.','هم عادةً يدرسون في المكتبة.'],['frequently','كثيرًا',75,'They frequently visit their grandparents.','هم كثيرًا ما يزورون أجدادهم.'],['often','غالبًا',70,'We often walk after dinner.','غالبًا نمشي بعد العشاء.'],['sometimes','أحيانًا',50,'I sometimes drink coffee in the evening.','أحيانًا أشرب القهوة مساءً.'],['occasionally','من حين لآخر',30,'We occasionally eat out on weekends.','نأكل خارج البيت من حين لآخر في العطلة.'],['rarely','نادرًا',10,'He rarely watches TV.','نادرًا ما يشاهد التلفاز.'],['never','أبدًا',0,'She never arrives late.','هي لا تصل متأخرة أبدًا.']];
const REG=P(`move|يتحرك
clean|ينظف
open|يفتح
close|يغلق
kill|يقتل
watch|يشاهد
listen|يستمع
work|يعمل
walk|يمشي
try|يحاول
call|يتصل
visit|يزور
attend|يحضر (درسًا أو مناسبة)
play|يلعب
help|يساعد
cook|يطبخ
wash|يغسل
start|يبدأ
finish|ينهي
like|يحب
want|يريد
need|يحتاج
live|يسكن
use|يستخدم
ask|يسأل
answer|يجيب
talk|يتكلم
stop|يتوقف
plan|يخطط
carry|يحمل
stay|يبقى
wait|ينتظر`).map(([b,ar])=>({b,ar,i:ing(b),p:ed(b),pp:ed(b),r:1}));
const IRR=P(`go|went|gone|يذهب
eat|ate|eaten|يأكل
give|gave|given|يعطي
write|wrote|written|يكتب
speak|spoke|spoken|يتحدث
take|took|taken|يأخذ
drive|drove|driven|يقود
see|saw|seen|يرى
fly|flew|flown|يطير
draw|drew|drawn|يرسم
do|did|done|يفعل
beat|beat|beaten|يضرب / يهزم
bite|bit|bitten|يعض
break|broke|broken|يكسر
come|came|come|يأتي
drink|drank|drunk|يشرب
sing|sang|sung|يغني
swim|swam|swum|يسبح
run|ran|run|يركض
begin|began|begun|يبدأ
know|knew|known|يعرف
make|made|made|يصنع
buy|bought|bought|يشتري
bring|brought|brought|يجلب
think|thought|thought|يفكر
teach|taught|taught|يعلّم
catch|caught|caught|يمسك
find|found|found|يجد
have|had|had|يملك
say|said|said|يقول
tell|told|told|يخبر
sell|sold|sold|يبيع
sleep|slept|slept|ينام
leave|left|left|يغادر
meet|met|met|يقابل
pay|paid|paid|يدفع
sit|sat|sat|يجلس
win|won|won|يفوز
read|read|read|يقرأ
cut|cut|cut|يقطع
put|put|put|يضع
wear|wore|worn|يرتدي`).map(([b,p,pp,ar])=>({b,ar,i:ing(b),p,pp,r:0}));
const VB=[...IRR,...REG];
const SIM={aff:P(`I *go* to school every morning.|أنا أذهب إلى المدرسة كل صباح.
You *learn* English quickly.|أنت تتعلم الإنجليزية بسرعة.
We *eat* fresh mangoes.|نحن نأكل المانجو الطازجة.
They *drink* warm milk.|هم يشربون الحليب الدافئ.
He *speaks* French fluently.|هو يتحدث الفرنسية بطلاقة.
She *writes* Arabic stories.|هي تكتب قصصًا بالعربية.
The dog *plays* with the ball.|الكلب يلعب بالكرة.
I *drink* coffee every morning.|أنا أشرب القهوة كل صباح.
The sun *rises* in the east.|تشرق الشمس من الشرق.
He *plays* football.|هو يلعب كرة القدم.
My mother *teaches* math.|أمي تدرّس الرياضيات.
Water *boils* at 100 degrees.|يغلي الماء عند 100 درجة.
The bank *opens* at nine.|يفتح البنك الساعة التاسعة.
My brother *studies* at night.|أخي يدرس ليلًا.`),
neg:P(`I *don't go* to school every morning.|أنا لا أذهب إلى المدرسة كل صباح.
You *don't learn* English quickly.|أنت لا تتعلم الإنجليزية بسرعة.
We *don't eat* meat.|نحن لا نأكل اللحم.
They *don't drink* warm milk.|هم لا يشربون الحليب الدافئ.
He *doesn't speak* French fluently.|هو لا يتحدث الفرنسية بطلاقة.
She *doesn't write* Arabic stories.|هي لا تكتب قصصًا بالعربية.
The dog *doesn't play* with the ball.|الكلب لا يلعب بالكرة.
She *doesn't eat* meat.|هي لا تأكل اللحم.
They *don't like* cold weather.|هم لا يحبون الطقس البارد.
My car *doesn't work*.|سيارتي لا تعمل.`),
q:P(`*Do* I *go* to school every morning?|هل أذهب إلى المدرسة كل صباح؟
*Do* you *speak* English?|هل تتحدث الإنجليزية؟
*Do* we *eat* fresh mangoes?|هل نأكل المانجو الطازجة؟
*Do* they *play* football on weekends?|هل يلعبون كرة القدم في عطلة نهاية الأسبوع؟
*Does* he *like* milk?|هل يحب الحليب؟
*Does* she *speak* French?|هل هي تتحدث الفرنسية؟
*Does* the dog *play* with the ball?|هل الكلب يلعب بالكرة؟
Where *do* you *live*?|أين تسكن؟
What time *does* she *wake* up?|متى تستيقظ؟
Why *do* they *study* English?|لماذا يدرسون الإنجليزية؟`)};
const CON={aff:P(`I *am studying* English right now.|أنا أدرس الإنجليزية الآن.
He *is playing* football with his friends.|هو يلعب كرة القدم مع أصدقائه.
She *is cooking* dinner for the family.|هي تطبخ العشاء للعائلة.
It *is raining* heavily outside.|إنها تمطر بغزارة في الخارج.
We *are watching* a movie together.|نحن نشاهد فيلمًا معًا.
They *are working* on their project at school.|هم يعملون على مشروعهم في المدرسة.
The baby *is sleeping*.|الطفل نائم.
Look! The bus *is coming*.|انظر! الحافلة قادمة.
I *am writing* an email.|أنا أكتب بريدًا إلكترونيًا.
The children *are swimming* in the pool.|الأطفال يسبحون في المسبح.`),
neg:P(`I *am not listening* to music at the moment.|أنا لا أستمع إلى الموسيقى في هذه اللحظة.
He *is not sleeping* in his bed.|هو لا ينام في سريره.
She *is not driving* her car today.|هي لا تقود سيارتها اليوم.
It *is not snowing* right now.|إنها لا تثلج الآن.
We *are not eating* fast food this week.|نحن لا نأكل وجبات سريعة هذا الأسبوع.
They *are not listening* to the lesson in class.|هم لا يستمعون إلى الدرس في الفصل.
He *isn't answering* the phone.|هو لا يرد على الهاتف.
We *aren't using* this room.|نحن لا نستخدم هذه الغرفة.`),
q:P(`*Am* I *doing* this task correctly?|هل أؤدي هذه المهمة بشكل صحيح؟
*Is* he *reading* a storybook now?|هل يقرأ كتاب قصص الآن؟
*Is* she *cleaning* the room today?|هل تنظف الغرفة اليوم؟
*Is* it *working* properly?|هل يعمل بشكل صحيح؟
*Are* they *studying* for their exam right now?|هل يدرسون لامتحانهم الآن؟
*Are* you *listening* to me?|هل تستمع إليّ؟
What *are* you *doing*?|ماذا تفعل؟
Where *is* he *going*?|إلى أين هو ذاهب؟`)};

const FUT={aff:P(`I *will see* you.|سأراك.
They *will come* here.|سيأتون إلى هنا.
He *will sleep* here.|سينام هنا.
She *will try* to run.|ستحاول الركض.
You *will call* me.|ستتصل بي.
We *will find* money.|سنجد مالًا.
It *will be* a good day.|سيكون يومًا جيدًا.
I *will travel* to Egypt next month.|سأسافر إلى مصر الشهر القادم.
My brother *will help* us tomorrow.|أخي سيساعدنا غدًا.
The shop *will open* at nine.|سيفتح المتجر الساعة التاسعة.
We *will visit* our grandparents next week.|سنزور أجدادنا الأسبوع القادم.
I think it *will rain* tonight.|أعتقد أنها ستمطر الليلة.`),
q:P(`*Will* I *see* you?|هل سأراك؟
*Will* they *come* here?|هل سيأتون إلى هنا؟
*Will* he *sleep* here?|هل سينام هنا؟
*Will* she *try* to run?|هل ستحاول الركض؟
*Will* you *call* me?|هل ستتصل بي؟
*Will* we *find* money?|هل سنجد مالًا؟
*Will* it *be* a good day?|هل سيكون يومًا جيدًا؟
When *will* you *arrive*?|متى ستصل؟
Where *will* they *live*?|أين سيسكنون؟
What *will* she *do* tomorrow?|ماذا ستفعل غدًا؟`),
neg:P(`I *will not see* you.|لن أراك.
They *will not come* here.|لن يأتوا إلى هنا.
He *will not sleep* here.|لن ينام هنا.
She *will not try* to run.|لن تحاول الركض.
You *will not call* me.|لن تتصل بي.
We *will not find* money.|لن نجد مالًا.
It *will not be* a good day.|لن يكون يومًا جيدًا.
I *won't forget* you.|لن أنساك.
She *won't go* to work tomorrow.|لن تذهب إلى العمل غدًا.
They *won't buy* a new car.|لن يشتروا سيارة جديدة.`)};

/* ---------- آلة الجمل ---------- */
const MS=[['I','أنا','أ',''],['You','أنت','ت',''],['He','هو','ي',''],['She','هي','ت',''],['It','هو (لغير العاقل)','ي',''],['We','نحن','ن',''],['They','هم','ي','ون']];
const MV=[['write','stories','كتب','قصصًا'],['drink','coffee','شرب','القهوة'],['play','football','لعب','كرة القدم'],['study','English','درس','الإنجليزية'],['watch','TV','شاهد','التلفاز'],['cook','dinner','طبخ','العشاء'],['drive','a car','قود','سيارة'],['wash','the dishes','غسل','الصحون'],['carry','a bag','حمل','حقيبة'],['clean','the room','نظف','الغرفة'],['drink','milk','شرب','الحليب',1],['sleep','in the garden','نام','في الحديقة',1],['play','with the ball','لعب','بالكرة',1]];
const be=s=>s==='I'?'am':/^(He|She|It)$/.test(s)?'is':'are',third=s=>/^(He|She|It)$/.test(s);
const low=s=>s==='I'?s:s.toLowerCase();
const build=(si,vi,T,F)=>{
  const [s,ars,pre,suf]=MS[si],[v,o,st,aro]=MV[vi],h3=third(s),k=[];let why;
  if(T==='s'){
    if(F==='a'){const f=h3?sF(v):v;k.push([s,'s'],[f,'v',h3?(cy(v)?f.slice(0,-3)+'<u>ies</u>':v+`<u>${f.slice(v.length)}</u>`):v]);why=h3?`مع ${s}: ${sWhy(v)}`:`مع ${s} يبقى الفعل كما هو بدون إضافة.`}
    if(F==='n'){k.push([s,'s'],[h3?"doesn't":"don't",'h'],[v,'v']);why=h3?`مع ${s} نستخدم doesn't ويرجع الفعل لأصله بدون s.`:`مع ${s} نستخدم don't قبل الفعل.`}
    if(F==='q'){k.push([h3?'Does':'Do','h'],[low(s),'s'],[v,'v']);why=h3?`مع ${s} نبدأ بـ Does ويرجع الفعل لأصله بدون s.`:`مع ${s} نبدأ السؤال بـ Do.`}
  }else if(T==='f'){
    why=`will لا تتغيّر مع ${s}، والفعل بعدها في أصله بدون s أو ing.`;
    if(F==='a')k.push([s,'s'],['will','h'],[v,'v']);
    if(F==='n'){k.push([s,'s'],['will not','h'],[v,'v']);why="للنفي نضع not بعد will، والاختصار won't. ويبقى الفعل في أصله."}
    if(F==='q'){k.push(['Will','h'],[low(s),'s'],[v,'v']);why=`للسؤال نقدّم Will على الفاعل، ويبقى الفعل في أصله.`}
  }else{
    const b=be(s),g=ing(v),gh=g.slice(0,-3)+'<u>ing</u>';why=`مع ${s} نستخدم ${b}. `+ingWhy(v);
    if(F==='a')k.push([s,'s'],[b,'h'],[g,'v',gh]);
    if(F==='n'){k.push([s,'s'],[b+' not','h'],[g,'v',gh]);why=`للنفي نضع not بعد ${b}.`}
    if(F==='q'){k.push([cap(b),'h'],[low(s),'s'],[g,'v',gh]);why=`للسؤال نقدّم ${cap(b)} على الفاعل.`}
  }
  k.push([o,'o'],[{s:'every day',c:'now',f:'tomorrow'}[T],'t']);
  const arv=pre+st+suf,A=ars.replace(/ \(.*/,'');
  return{k,why,txt:k.map(x=>x[0]).join(' ')+(F==='q'?'?':'.'),ar:(F==='q'?'هل ':'')+A+' '+(T==='f'?(F==='n'?'لن '+arv.replace(/ون$/,'وا'):'س'+arv):(F==='n'?'لا ':'')+arv)+' '+aro+' '+{s:'كل يوم',c:'الآن',f:'غدًا'}[T]+(F==='q'?'؟':'.')};
};
const ROLE={s:'الفاعل',h:'فعل مساعد',v:'الفعل',o:'تكملة الجملة',t:'الوقت'};
const sym=(r,c='var(--k)')=>`<svg viewBox="0 0 34 30" aria-hidden="true">${({s:`<path d="M17 1 33 29H1z" fill="${c}"/>`,o:`<path d="M17 1 33 29H1z" fill="${c}"/>`,v:`<circle cx="17" cy="15" r="14" fill="${c}"/>`,h:`<circle cx="17" cy="19" r="9" fill="${c}"/>`,t:`<circle cx="17" cy="15" r="11" fill="none" stroke="${c}" stroke-width="5"/>`})[r]}</svg>`;
const machine=(el,lock)=>{
  let st={s:3,v:0,T:lock||'s',F:'a'};
  const chips=(lab,key,arr)=>`<div class="row"><em>${lab}</em>${arr.map(([v,t])=>`<button class="chip" data-k="${key}" data-v="${v}" aria-pressed="${String(st[key])===String(v)}">${t}</button>`).join('')}</div>`;
  const draw=()=>{
    const it=st.s===4;if(!!MV[st.v][4]!==it&&(it||!MV[st.v][4]))st.v=MV.findIndex(x=>x[4]);
    const b=build(st.s,st.v,st.T,st.F);
    el.innerHTML=`<div class="tiles">${b.k.map(([t,r,h])=>`<div class="tile r-${r}">${sym(r)}<span lang="en">${h||esc(t)}</span><small>${ROLE[r]}</small></div>`).join('')}</div>
    <div class="say">${spk(b.txt)}<p>${b.ar}</p><button class="chip" data-r>جملة عشوائية</button><p class="why">${b.why}</p></div>
    <div class="ctl">${chips('الفاعل','s',MS.map((x,i)=>[i,x[0]]))}${chips('الفعل','v',MV.map((x,i)=>[i,x[0]+' '+x[1],x[4]]).filter(x=>!it||x[2]))}${lock?'':chips('الزمن','T',[['s','مضارع بسيط'],['c','مضارع مستمر'],['f','مستقبل بسيط']])}${chips('النوع','F',[['a','إثبات'],['n','نفي'],['q','سؤال']])}</div>`;
  };
  el.addEventListener('click',e=>{const c=e.target.closest('[data-k],[data-r]');if(!c)return;let f;
    if(c.dataset.k){const {k,v}=c.dataset;st[k]=k==='s'||k==='v'?+v:v;f=`[data-k="${k}"][data-v="${v}"]`}
    else{st.s=Math.random()*7|0;st.v=st.s===4?10+(Math.random()*3|0):Math.random()*13|0;st.F=R(['a','n','q']);if(!lock)st.T=R(['s','c','f']);f='[data-r]'}
    draw();pub({x:'يركّب: '+build(st.s,st.v,st.T,st.F).txt});$(f,el)?.focus({preventScroll:true})});
  draw();
};

/* ---------- مولّدات الأسئلة ---------- */
const pick=(p,q,a,wrong,ex,say,ar)=>({k:'pick',p,q,a,o:shuf([a,...shuf([...new Set(wrong)].filter(x=>x!==a)).slice(0,3)]),ex,say,ar});
const type=(p,q,a,ex,say,ar)=>({k:'type',p,q,a,ex,say:say||a,ar});
const order=([e,ar])=>{const t=plain(e).split(' ');return{k:'order',p:'رتّب الكلمات لتكوّن الجملة',a:t.join(' '),w:shuf(t),ar,ex:'الترتيب الصحيح يظهر أعلاه.',say:t.join(' ')}};
const HR=a=>R(a.filter(x=>!/\d|nine|Nile/.test(x[0])));
const hear=([e,ar])=>({k:'hear',p:'اسمع واكتب ما سمعت',a:plain(e),say:plain(e),ar,ex:ar});
const hearP=(e,pool)=>pick('اسمع واختر الجملة التي سمعتها','',plain(e[0]),pool.map(x=>plain(x[0])),e[1],plain(e[0]));
const HP=(e,pool)=>({...hearP(e,pool),h:1});
const fill=(q,a)=>q.replace('___',a);
const SUB=[['I','I'],['You','You'],['He','He'],['She','She'],['We','We'],['They','They'],['My brother','He'],['My sister','She'],['Sara','She'],['Ahmed','He'],['My friends','They'],['The students','They'],['Sara and Ali','They']];
const VP=P(`write|stories
drink|coffee
play|football
watch|TV
study|English
go|to school
eat|breakfast
read|books
clean|the room
help|people
cook|dinner
wash|the car
carry|the bags
teach|math
do|homework
use|a computer
swim|in the pool
run|in the park`);
const mid=s=>/^(Sara|Ahmed|I$)/.test(s)?s:s[0].toLowerCase()+s.slice(1);
const exSub=s=>s==='I'||s==='You'||s==='We'||s==='They'||s==='He'||s==='She';
const rd=x=>x==='read'?'red':x;
const G={
 nouns:[
  ()=>{const t=R(NOUN),w=R(t.w),bad=NOUN.filter(x=>x!==t&&(x.k!=='Common'||t.k==='Proper')&&!(t.k==='Common'&&/Comp|Mat/.test(x.k))).map(x=>x.ar);return pick('ما نوع هذا الاسم؟',w[0],t.ar,bad,`${w[0]} تعني «${w[1]}». ${t.d}`,w[0])},
  ()=>{const t=R(NOUN.filter(x=>x.k!=='Common')),w=R(t.w),o=NOUN.filter(x=>x!==t&&!(x.k==='Common'));return pick(`أي كلمة هي مثال على «${t.ar}»؟`,'',w[0],shuf(o).slice(0,3).map(x=>R(x.w)[0]),t.d,w[0])},
  ()=>{const t=R(NOUN),w=R(t.w);return pick('ما معنى هذه الكلمة؟',w[0],w[1],shuf(NOUN.flatMap(x=>x.w)).slice(0,5).map(x=>x[1]),`${w[0]} = ${w[1]}`,w[0])},
  ()=>{const t=R(NOUN);return hear(R(t.w))},
  ()=>order(R(R(NOUN).s.map(x=>[x[0],x[1].replace(/ \(.*/,'')]))),
  ()=>{const x=R(P(`I live in riyadh.|I live in Riyadh.
My friend sara is here.|My friend Sara is here.
We visited egypt.|We visited Egypt.
She speaks arabic.|She speaks Arabic.
See you on friday.|See you on Friday.`));return pick('أي جملة مكتوبة بشكل صحيح؟','',x[1],[x[0]],'اسم العلم يبدأ دائمًا بحرف كبير.',x[1])}],
 pronouns:[
  ...Array(5).fill(()=>{const [q,a,w,ex]=R(PROQ);return pick('اختر الكلمة المناسبة',q,a,w.split(','),ex,fill(q,a))}),
  ()=>{const p=R(PER),i=R([1,3,4]),n={1:'ضمير المفعول',3:'ضمير الملكية',4:'الضمير الانعكاسي'}[i];return type(`اكتب ${n} المقابل لـ`,p[0]+(p[0]==='you'&&i===4?' (مفرد)':''),p[i],`${p[0]} ← ${p.slice(1,5).join(', ')}`)},
  ()=>hear(R(R(PRO)[4].map(x=>[x[0],x[1].replace(/ \(.*/,'')]))),
  ()=>order(R(PRO.flatMap(x=>x[4]).filter(x=>x[0].split(' ').length>3).map(x=>[x[0],x[1].replace(/ \(.*/,'')])))],
 adjectives:[
  ()=>{const a=R(ADJ.filter(x=>x[0]!=='far'));return type(`اكتب صيغة المقارنة (${a[3]})`,`${a[0]} ← ___ than`.replace('←','→'),a[1],adjWhy(a),a[1]+' than')},
  ()=>{const a=R(ADJ.filter(x=>x[0]!=='far'));return type(`اكتب صيغة التفضيل (${a[3]})`,`${a[0]} → the ___`,a[2],adjWhy(a),'the '+a[2])},
  ()=>{const a=R(ADJ),q=a[4].replace(a[1],'___'),n=a[1].startsWith('more');return pick('اختر الصيغة الصحيحة',q,a[1],n?[a[0],a[2],a[0]+'er']:[a[0],a[2],'more '+a[1]],adjWhy(a),a[4],a[5])},
  ()=>{const a=R(ADJ);return pick('ما معنى هذه الصفة؟',a[0],a[3],shuf(ADJ).slice(0,5).map(x=>x[3]).filter(m=>!(/كبير/.test(m)&&/كبير/.test(a[3]))&&!(/طويل/.test(m)&&/طويل/.test(a[3]))&&!(/صغير/.test(m)&&/صغير/.test(a[3]))),`${a[0]} = ${a[3]}`,a[0])},
  ()=>{const f=R(FRQ);return pick('اختر ظرف التكرار المناسب للمعنى',f[3].replace(f[0],'___'),f[0],FRQ.filter(x=>Math.abs(x[2]-f[2])>20).map(x=>x[0]),`${f[0]} = ${f[1]}. يأتي قبل الفعل الأساسي وبعد am / is / are.`,f[3],f[4])},
  ()=>order(R([...FRQ.map(f=>[f[3],f[4]]),...ADJ.map(a=>[a[4],a[5]])])),
  ()=>{const x=R(P(`He is always late.|He always is late.
She never eats meat.|She eats never meat.
They usually walk to work.|They walk usually to work.
This car is more expensive.|This car is expensiver.
I have a new car.|I have a car new.
He is the best player.|He is the most good player.`));return pick('أي جملة صحيحة؟','',x[0],[x[1]],/new|best|expens/.test(x[0])?'الصفة تسبق الاسم، وللمقارنة صيغ محددة لكل صفة.':'ظرف التكرار يأتي بعد am / is / are وقبل الأفعال الأخرى.',x[0])},
  ()=>hear(HR(ADJ.map(a=>[a[4],a[5]])))],
 verbs:[
  ()=>{const v=R(IRR);return type(`اكتب الماضي البسيط (${v.ar})`,v.b,v.p,`${v.b} → ${v.p} → ${v.pp}${v.b==='read'?'. نفس الكتابة، لكن الماضي يُنطق red':''}`,rd(v.p))},
  ()=>{const v=R(IRR);return pick('اختر الماضي الصحيح',`${v.b} (yesterday)`,v.p,[ed(v.b),v.pp,v.i],`فعل شاذ: ${v.b} → ${v.p} → ${v.pp}`,rd(v.p))},
  ()=>{const v=R(IRR.filter(v=>v.b!=='have'));return pick('اختر التصريف الثالث',`have + ${v.b} → have ___`,v.pp,[v.p,ed(v.b),v.i],`${v.b} → ${v.p} → ${v.pp}. التصريف الثالث يأتي بعد have / has / had.`,'have '+rd(v.pp))},
  ()=>{const v=R(REG);return type(`اكتب الماضي البسيط (${v.ar})`,v.b,v.p,edWhy(v.b))},
  ()=>{const v=R(VB);return type('أضف ing',v.b,v.i,ingWhy(v.b))},
  ()=>{const v=R(VB);return type('اكتب الفعل مع He / She',v.b,sF(v.b),sWhy(v.b))},
  ()=>{const v=R(VB);return pick('فعل منتظم أم شاذ؟',v.b,v.r?'منتظم':'شاذ',['منتظم','شاذ'],`${v.b} → ${v.p}`,v.b)},
  ()=>{const v=R(VB);return pick('ما معنى هذا الفعل؟',v.b,v.ar,shuf(VB).filter(x=>!(/يتحدث|يتكلم/.test(x.ar)&&/يتحدث|يتكلم/.test(v.ar))).slice(0,5).map(x=>x.ar),`${v.b} = ${v.ar}`,v.b)},
  ()=>{const v=R(IRR.filter(v=>v.b!=='read'));return hear([v.p,`ماضي ${v.b}: ${v.ar}`])}],
 'present-simple':[
  ()=>{const [s,p]=R(SUB),[v,o]=R(VP),a=third(p)?sF(v):v;return pick('اختر الفعل الصحيح',`${s} ___ ${o} every day.`,a,[v,sF(v),ing(v)],third(p)?`${exSub(s)?'الفاعل '+s:s+' = '+p}، مفرد غائب. ${sWhy(v)}`:`${exSub(s)?'الفاعل '+s:s+' = '+p}، فيبقى الفعل كما هو.`,`${s} ${a} ${o} every day.`)},
  ()=>{const [s,p]=R(SUB),[v,o]=R(VP),a=third(p)?"doesn't":"don't";return pick('اختر أداة النفي',`${s} ___ ${v} ${o}.`,a,["don't","doesn't","isn't"],`${exSub(s)?'الفاعل '+s:s+' = '+p}، فنستخدم ${a} ثم الفعل في أصله.`,`${s} ${a} ${v} ${o}.`)},
  ()=>{const [s,p]=R(SUB),[v,o]=R(VP),a=third(p)?'Does':'Do';return pick('ابدأ السؤال',`___ ${mid(s)} ${v} ${o}?`,a,['Do','Does','Is'],`${exSub(s)?'الفاعل '+s:s+' = '+p}، فنبدأ بـ ${a}.`,`${a} ${mid(s)} ${v} ${o}?`)},
  ()=>{const [s,p]=R(SUB),[v,o]=R(VP),h=third(p);return type('حوّل الجملة إلى نفي',`${s} ${h?sF(v):v} ${o}.`,`${s} ${h?"doesn't":"don't"} ${v} ${o}.`,h?"نستخدم doesn't ونحذف s من الفعل.":"نضع don't قبل الفعل.")},
  ()=>{const [s,p]=R(SUB.filter(x=>!/^(I|We|You)$/.test(x[0]))),[v,o]=R(VP),h=third(p);return type('حوّل الجملة إلى سؤال',`${s} ${h?sF(v):v} ${o}.`,`${h?'Does':'Do'} ${mid(s)} ${v} ${o}?`,h?'نبدأ بـ Does ونحذف s من الفعل.':'نبدأ بـ Do.')},
  ()=>{const [s,p]=R(SUB.filter(x=>third(x[1]))),[v,o]=R(VP),a=`${s} doesn't ${v} ${o}.`;return pick('أي جملة صحيحة؟','',a,[`${s} doesn't ${sF(v)} ${o}.`,`${s} don't ${v} ${o}.`],"بعد doesn't يرجع الفعل لأصله بدون s.",a)},
  ()=>{const t=R(['aff','neg','q']);return HP(R(SIM[t]),SIM[t])},()=>hear(HR([...SIM.aff,...SIM.neg,...SIM.q])),()=>order(R([...SIM.aff,...SIM.neg,...SIM.q]))],
 'present-continuous':[
  ()=>{const [s,p]=R(SUB),[v,o]=R(VP),a=be(p);return pick('اختر الكلمة المناسبة',`${s} ___ ${ing(v)} ${o} now.`,a,['am','is','are','do'],`${exSub(s)?'الفاعل '+s:s+' = '+p}، فنستخدم ${a}.`,`${s} ${a} ${ing(v)} ${o} now.`)},
  ()=>{const [s,p]=R(SUB),[v,o]=R(VP);return type(`اكتب الفعل (${v}) بالصيغة الصحيحة`,`${s} ${be(p)} ___ ${o} now.`,ing(v),ingWhy(v),`${s} ${be(p)} ${ing(v)} ${o} now.`)},
  ()=>{const [s,p]=R(SUB),[v,o]=R(VP);return type('حوّل الجملة إلى نفي',`${s} ${be(p)} ${ing(v)} ${o}.`,`${s} ${be(p)} not ${ing(v)} ${o}.`,`نضع not بعد ${be(p)}.`)},
  ()=>{const [s,p]=R(SUB.filter(x=>!/^(I|We|You)$/.test(x[0]))),[v,o]=R(VP);return type('حوّل الجملة إلى سؤال',`${s} ${be(p)} ${ing(v)} ${o}.`,`${cap(be(p))} ${mid(s)} ${ing(v)} ${o}?`,`نقدّم ${cap(be(p))} على الفاعل.`)},
  ...Array(2).fill(()=>{const [s,p]=R(SUB),[v,o]=R(VP),now=Math.random()<.5,t=now?R(['now','right now','at the moment']):R(['every day','every week','on Fridays']),si=third(p)?sF(v):v,co=be(p)+' '+ing(v),a=now?co:si;return pick('بسيط أم مستمر؟ انتبه لكلمة الوقت',`${s} ___ ${o} ${t}.`,a,[si,co],now?`${t} تدل على حدث يقع الآن، فنستخدم المضارع المستمر.`:`${t} تدل على عادة، فنستخدم المضارع البسيط.`,`${s} ${a} ${o} ${t}.`)}),
  ()=>{const x=R(P(`I ___ the answer now.|know|am knowing
She ___ a new car now.|wants|is wanting
We ___ help now.|need|are needing
He ___ this song.|likes|is liking
I ___ you.|believe|am believing`));return pick('اختر الصيغة الصحيحة',x[0],x[1],[x[2]],'أفعال الشعور والمعرفة مثل know وwant وneed وlike لا تأتي عادةً في المستمر.',fill(x[0],x[1]))},
  ()=>{const t=R(['aff','neg','q']);return HP(R(CON[t]),CON[t])},()=>hear(R([...CON.aff,...CON.neg,...CON.q])),()=>order(R([...CON.aff,...CON.neg,...CON.q]))],
 'future-simple':[
  ()=>{const [s]=R(SUB),[v,o]=R(VP),a='will '+v;return pick('اختر الصيغة الصحيحة',`${s} ___ ${o} tomorrow.`,a,['will '+sF(v),'will '+ing(v),'will to '+v],'بعد will يأتي الفعل في أصله مع كل الضمائر.',`${s} ${a} ${o} tomorrow.`)},
  ()=>{const [s]=R(SUB),[v,o]=R(VP);return type('حوّل الجملة إلى نفي',`${s} will ${v} ${o}.`,`${s} will not ${v} ${o}.`,"نضع not بعد will. ونقبل منك won't أيضًا.")},
  ()=>{const [s]=R(SUB.filter(x=>!/^(I|We|You)$/.test(x[0]))),[v,o]=R(VP);return type('حوّل الجملة إلى سؤال',`${s} will ${v} ${o}.`,`Will ${mid(s)} ${v} ${o}?`,'نقدّم Will على الفاعل ويبقى الفعل كما هو.')},
  ()=>{const [s,p]=R(SUB),[v,o]=R(VP),si=third(p)?sF(v):v;return type('حوّل الجملة إلى المستقبل باستخدام will',`${s} ${si} ${o}.`,`${s} will ${v} ${o}.`,third(p)?'نضيف will ونحذف s من الفعل.':'نضيف will قبل الفعل.')},
  ...Array(2).fill(()=>{const [s,p]=R(SUB),[v,o]=R(VP),f=Math.random()<.5,t=f?R(['tomorrow','next week','next Friday']):R(['every day','every week','on Fridays']),si=third(p)?sF(v):v,w='will '+v,a=f?w:si;return pick('مستقبل أم مضارع بسيط؟ انتبه لكلمة الوقت',`${s} ___ ${o} ${t}.`,a,[w,si],f?`${t} تدل على المستقبل، فنستخدم will.`:`${t} تدل على عادة، فنستخدم المضارع البسيط.`,`${s} ${a} ${o} ${t}.`)}),
  ()=>{const x=R(P(`She will go home.|She will goes home.|She wills go home.|بعد will يأتي الفعل بدون s، وwill نفسها لا تأخذ s.
He will not come.|He will not comes.|He doesn't will come.|النفي: will not ثم الفعل في أصله.
Will they play?|Do they will play?|Will they playing?|السؤال يبدأ بـ Will ثم الفاعل ثم الفعل في أصله.
It will be cold.|It will is cold.|It will cold.|مع الصفة نستخدم will be.
We won't be late.|We willn't be late.|We don't will be late.|اختصار will not هو won't.`));return pick('أي جملة صحيحة؟','',x[0],[x[1],x[2]],x[3],x[0])},
  ()=>{const t=R(['aff','neg','q']);return HP(R(FUT[t]),FUT[t])},()=>hear(HR([...FUT.aff,...FUT.neg,...FUT.q])),()=>order(R([...FUT.aff,...FUT.neg,...FUT.q].filter(x=>x[0].split(' ').length>3)))]
};

/* ---------- الوحدات ---------- */
const list=(a,c='')=>`<div class="ex ${c}">${a.map(([e,r])=>`<div>${spk(e)}<p>${en(e)}<span>${esc(r)}</span></p></div>`).join('')}</div>`;
const all='<button class="chip" data-all><svg aria-hidden="true"><use href="#spk"/></svg>اسمع الكل</button>';
const sec=(t,e,b,a=1)=>`<section class="sec"><div class="hd"><h2>${t}${e?` <bdi dir="ltr">${e}</bdi>`:''}</h2>${a?all:''}</div>${b}</section>`;
const U=[
 {id:'nouns',en:'Nouns',ar:'الأسماء',r:'o',d:'الاسم كلمة تسمّي شخصًا أو مكانًا أو شيئًا أو فكرة.',cnt:'6 أنواع و60 كلمة',
  h:()=>sec('جرّب: صنّف الكلمة','',`<div class="lab" id="lab"></div>`,0)+NOUN.map(n=>sec(n.ar,n.k+' noun',`<p>${n.d}</p>${list(n.w,'w')}${list(n.s)}`)).join('')+`<section class="sec"><p class="note">الكلمة الواحدة قد تنتمي لأكثر من نوع. مثلًا football اسم عام ومركب في نفس الوقت.</p></section>`,
  m:()=>{let ok=0,n=0,t,w;const el=$('#lab');const nx=()=>{const o=w;do{t=R(NOUN);w=R(t.w)}while(w===o);el.innerHTML=`<div class="big" lang="en">${w[0]}</div><div class="opts">${NOUN.map(x=>`<button class="opt" data-t="${x.k}">${x.ar}</button>`).join('')}</div><div class="hd"><p id="lm" role="status">اختر أدق نوع لهذه الكلمة. صح: ${ok} من ${n}</p>${spk(w[0])}</div>`};
   el.onclick=e=>{const b=e.target.closest('[data-t]');if(!b||b.disabled)return;n++;const y=b.dataset.t===t.k;ok+=y;b.classList.add(y?'y':'n');$$('[data-t]',el).forEach(x=>{x.disabled=true;if(x.dataset.t===t.k)x.classList.add('y')});logit(`تصنيف ${w[0]}: ${b.textContent}`,y);$('#lm').textContent=`${y?'صحيح!':'الجواب: '+t.ar+'.'} معناها ${w[1]}. صح: ${ok} من ${n}`;say(w[0]);const b2=document.createElement('button');b2.className='btn';b2.textContent='كلمة ثانية';b2.onclick=ev=>{ev.stopPropagation();nx()};$('.hd',el).append(b2);b2.focus({preventScroll:true})};nx()}},
 {id:'pronouns',en:'Pronouns',ar:'الضمائر',r:'s',d:'الضمير كلمة نستخدمها بدل الاسم حتى لا نكرره.',cnt:'6 أنواع مع صفات الملكية',
  h:()=>sec('جرّب: غيّر الشخص وشوف الضمائر','',`<div class="lab" id="lab"></div>`,0)+
   sec('جدول الضمائر كامل','',`<div class="scroll"><table><thead><tr><th>فاعل</th><th>مفعول</th><th>صفة ملكية</th><th>ضمير ملكية</th><th>انعكاسي</th></tr></thead><tbody>${[...PER.slice(0,4),['it','it','its','—','itself'],...PER.slice(4)].map(p=>`<tr>${p.slice(0,5).map(x=>`<td><bdi dir="ltr">${x}</bdi></td>`).join('')}</tr>`).join('')}</tbody></table></div><p>عندما تخاطب أكثر من شخص تصير yourself ← yourselves.</p>`,0)+
   PRO.map(p=>sec(p[1],p[0],`<p>${p[2]}</p><div class="form">${p[3]}</div>${list(p[4])}`)).join('')+
   sec('صفات الملكية','Possessive adjectives',`<p>ليست ضمائر، لكنها تُدرس معها. يأتي بعدها اسم دائمًا.</p><div class="form">my, your, his, her, its, our, their</div>${list(P(`This is *my* book.|هذا كتابي.
*Her* name is Sara.|اسمها سارة.
The cat is in *its* box.|القطة في صندوقها.
*Our* school is big.|مدرستنا كبيرة.`))}`)+
   `<section class="sec"><p class="note">how وwhen وwhere وwhy أدوات سؤال أيضًا، لكنها ظروف استفهام وليست ضمائر، لأنها لا تحل محل اسم.</p></section>`,
  m:()=>{const el=$('#lab'),AR=[['أنا أحب القهوة.','سارة تعرفني.','هذا كتابي.','الكتاب لي.'],['أنت تحب القهوة.','سارة تعرفك.','هذا كتابك.','الكتاب لك.'],['هو يحب القهوة.','سارة تعرفه.','هذا كتابه.','الكتاب له.'],['هي تحب القهوة.','سارة تعرفها.','هذا كتابها.','الكتاب لها.'],['نحن نحب القهوة.','سارة تعرفنا.','هذا كتابنا.','الكتاب لنا.'],['هم يحبون القهوة.','سارة تعرفهم.','هذا كتابهم.','الكتاب لهم.']];
   const d=i=>{const p=PER[i],t=third(cap(p[0])),a=[`*${cap(p[0])}* ${t?'likes':'like'} coffee.`,`Sara knows *${p[1]}*.`,`This is *${p[2]}* book.`,`The book is *${p[3]}*.`];el.innerHTML=`<div class="row">${PER.map((x,j)=>`<button class="chip" data-i="${j}" aria-pressed="${i===j}">${x[0]} · ${x[5]}</button>`).join('')}</div>${list(a.map((s,j)=>[s,AR[i][j]]))}`};
   el.onclick=e=>{const b=e.target.closest('[data-i]');if(b){d(+b.dataset.i);$(`[data-i="${b.dataset.i}"]`,el).focus({preventScroll:true})}};d(0)}},
 {id:'adjectives',en:'Adjectives',ar:'الصفات',r:'s',d:'الصفة كلمة تصف الاسم، وتأتي قبله بعكس العربي: a new car.',cnt:'30 صفة بدرجات المقارنة',
  h:()=>sec('جرّب: قارن بين الصفات','',`<div class="lab" id="lab"></div>`,0)+
   sec('صفات النوع','Quality',`<p>تصف شكل الاسم أو طبيعته أو حالته.</p>${list(P(`She is a *smart* girl.|هي بنت ذكية.
He lives in a *beautiful* house.|هو يسكن في بيت جميل.
It is a *cold* day.|إنه يوم بارد.
The *tall* man is my uncle.|الرجل الطويل عمي.`))}`)+
   sec('صفات الكمية والعدد','Quantity',`<p>تجيب عن السؤالين How many? للمعدود وHow much? لغير المعدود.</p>${list(P(`I have *three* brothers.|عندي ثلاثة إخوة.
She has *many* friends.|عندها أصدقاء كثيرون.
There is *some* milk.|يوجد بعض الحليب.
He has *few* books.|عنده كتب قليلة.
We have *little* time.|عندنا وقت قليل.
They don't have *much* money.|ليس عندهم مال كثير.`))}`)+
   sec('قواعد المقارنة','Comparison',`<ul><li>صفة قصيرة: نضيف er وest، مثل tall, taller, tallest.</li><li>تنتهي بـ e: نضيف r وst، مثل large, larger, largest.</li><li>حرف علة ثم ساكن: نضاعف الأخير، مثل big, bigger, biggest.</li><li>تنتهي بـ y: تصير ier وiest، مثل heavy, heavier, heaviest.</li><li>صفة طويلة: more وmost، مثل expensive, more expensive, most expensive.</li><li>شاذة: good, better, best / bad, worse, worst.</li></ul>${list(ADJ.map(a=>[a[4].replace(a[1],`*${a[1]}*`),a[5]]))}`)+
   sec('التفضيل','Superlative',`<p>نقارن واحدًا بمجموعة، ونضع the قبل الصفة.</p>${list(P(`He is *the tallest* boy in the class.|هو أطول ولد في الفصل.
This is *the best* restaurant in the city.|هذا أفضل مطعم في المدينة.
It was *the worst* day of my life.|كان أسوأ يوم في حياتي.
She is *the youngest* of all.|هي الأصغر بين الجميع.
This is *the most expensive* phone.|هذا أغلى هاتف.
Russia is *the largest* country in the world.|روسيا أكبر دولة في العالم.`))}`)+
   sec('ظروف التكرار','Adverbs of frequency',`<p>تبيّن كم مرة يحدث الفعل. هي ظروف وليست صفات، لأنها تصف الفعل. النسب تقريبية.</p><div class="freq">${FRQ.map(f=>`<div>${spk(f[0])}<b><bdi dir="ltr">${f[0]}</bdi><small>${f[1]}</small></b><i style="width:${Math.max(f[2],1)}%"></i><b>${f[2]}%</b></div>`).join('')}</div><p class="note">مكانها قبل الفعل الأساسي (She never arrives) وبعد am / is / are (He is always).</p>${list([...FRQ.map(f=>[f[3].replace(f[0],`*${f[0]}*`),f[4]]),['Do you *ever* go swimming?','هل تسبح أحيانًا؟ (ever تأتي في السؤال)']])}`),
  m:()=>{const el=$('#lab'),d=i=>{const a=ADJ[i];el.innerHTML=`<div class="cmp"><button data-say="${a[0]}">${a[0]}<small>${a[3].split(' (')[0]}</small></button><button data-say="${a[1]} than">${a[1]} than<small>مقارنة بين اثنين</small></button><button data-say="the ${a[2]}">the ${a[2]}<small>الأول على الكل</small></button></div><p>${adjWhy(a)} اضغط أي عمود لتسمعه.</p>${list([[a[4].replace(a[1],`*${a[1]}*`),a[5]]])}<div class="row">${ADJ.map((x,j)=>`<button class="chip" data-i="${j}" aria-pressed="${i===j}" lang="en">${x[0]}</button>`).join('')}</div>`};
   el.onclick=e=>{const b=e.target.closest('[data-i]');if(b){d(+b.dataset.i);$(`[data-i="${b.dataset.i}"]`,el).focus({preventScroll:true})}};d(2)}},
 {id:'verbs',en:'Verbs',ar:'الأفعال',r:'v',d:'الفعل هو قلب الجملة. المنتظم ماضيه بإضافة ed، والشاذ يُحفظ.',cnt:VB.length+' فعل بتصريفاتها',
  h:()=>sec('جدول الأفعال','',`<div class="row"><input class="find" id="vf" type="search" placeholder="ابحث بالإنجليزي أو العربي" aria-label="ابحث عن فعل"><button class="chip" data-f="all" aria-pressed="true">الكل</button><button class="chip" data-f="1" aria-pressed="false">منتظمة</button><button class="chip" data-f="0" aria-pressed="false">شاذة</button><button class="chip" id="vh" aria-pressed="false">أخفِ التصريفات</button></div><p id="vm">اضغط أي تصريف لتسمعه.</p><div id="vt"></div>`,0)+
   sec('إضافة s أو es','He / She / It',`<ul><li>أغلب الأفعال: s، مثل work, works.</li><li>بعد s, sh, ch, x, o: es، مثل watch, watches وgo, goes.</li><li>حرف ساكن + y: ies، مثل study, studies. أما play فتصير plays.</li><li>have تصير has.</li></ul>${list(P(`He *watches* the news.|هو يشاهد الأخبار.
She *goes* to work early.|هي تذهب إلى العمل مبكرًا.
The baby *cries* at night.|الطفل يبكي ليلًا.
He *has* two cars.|عنده سيارتان.`))}`)+
   sec('إضافة ing','-ing',`<p>تنطبق على كل الأفعال، المنتظمة والشاذة.</p><ul><li>أغلب الأفعال: ing مباشرة، مثل clean, cleaning.</li><li>تنتهي بـ e صامتة: نحذفها، مثل write, writing.</li><li>فعل قصير آخره علة ثم ساكن: نضاعف، مثل swim, swimming.</li></ul>`,0)+
   sec('إضافة ed للمنتظمة','-ed',`<ul><li>أغلب الأفعال: ed، مثل walk, walked.</li><li>تنتهي بـ e: نضيف d، مثل move, moved.</li><li>حرف ساكن + y: ied، مثل try, tried.</li><li>نضاعف في stop, stopped وplan, planned.</li></ul>${list(P(`I *cleaned* my room yesterday.|نظفت غرفتي أمس.
She *tried* again.|حاولت مرة أخرى.
The bus *stopped* here.|توقفت الحافلة هنا.
We *visited* our grandparents last week.|زرنا أجدادنا الأسبوع الماضي.`))}`)+
   sec('الماضي البسيط والتصريف الثالث','Past simple / Past participle',`<p>الماضي البسيط لحدث انتهى في وقت محدد. التصريف الثالث لا يأتي وحده: يأتي بعد have / has / had أو في المبني للمجهول.</p>${list(P(`I *wrote* a letter yesterday.|كتبت رسالة أمس.
I have *written* a letter.|لقد كتبت رسالة.
She *went* to Egypt last year.|ذهبت إلى مصر العام الماضي.
She has *gone* home.|لقد ذهبت إلى البيت.
He *broke* the window.|كسر النافذة.
The window was *broken*.|كُسرت النافذة.
We *saw* that film.|شاهدنا ذلك الفيلم.
We have *seen* that film.|لقد شاهدنا ذلك الفيلم.`))}`),
  m:()=>{let f='all',q='',hide=false;const b=(x)=>`<td class="f"><button data-w="${x}">${x}</button></td>`;
   const d=()=>{const a=VB.filter(v=>(f==='all'||v.r==f)&&(!q||v.ar.includes(q)||[v.b,v.i,v.p,v.pp].some(x=>x.startsWith(q))));$('#vt').innerHTML=a.length?`<table class="${hide?'hide':''}"><thead><tr><th>الفعل</th><th>مستمر</th><th>ماضي</th><th>تصريف ثالث</th></tr></thead><tbody>${a.map(v=>`<tr><td class="b"><button data-w="${v.b}"><bdi dir="ltr">${v.b}</bdi></button><small>${v.ar}</small></td>${b(v.i)}${b(v.p)}${b(v.pp)}</tr>`).join('')}</tbody></table>`:'<p class="note">ما لقينا فعلًا بهذا البحث. جرّب كلمة ثانية.</p>'};
   $('#vf').oninput=e=>{q=e.target.value.trim().toLowerCase();d()};$$('[data-f]').forEach(x=>x.onclick=()=>{f=x.dataset.f;$$('[data-f]').forEach(y=>y.setAttribute('aria-pressed',x===y));d()});
   $('#vh').onclick=e=>{hide=!hide;e.target.setAttribute('aria-pressed',hide);$('#vm').textContent=hide?'تذكّر التصريف، ثم اضغط المربع لتكشفه وتسمعه.':'اضغط أي تصريف لتسمعه.';d()};
   $('#vt').onclick=e=>{const x=e.target.closest('[data-w]');if(!x)return;x.classList.add('sh');const tr=x.closest('tr'),v=x.dataset.w;pub({x:'يسمع: '+v});say(v==='read'&&x.parentNode.cellIndex>1?'red':v,x)};d()}},
 {id:'present-simple',en:'Present simple',ar:'المضارع البسيط',r:'h',d:'نستخدمه للعادات والروتين والحقائق الثابتة.',cnt:SIM.aff.length+SIM.neg.length+SIM.q.length+' جملة',
  h:()=>sec('جرّب: آلة الجمل','',`<div class="mach" style="background:var(--soft)" id="lab"></div>`,0)+
   sec('متى نستخدمه؟','',`<ul><li>العادات اليومية: I drink coffee every morning.</li><li>الحقائق الثابتة: The sun rises in the east.</li><li>الجداول والمواعيد: The bank opens at nine.</li></ul><p>كلمات تدل عليه: always, usually, often, sometimes, never, every day.</p><p class="note">every day كلمتان تعني «كل يوم». أما everyday كلمة واحدة فهي صفة تعني «يومي».</p>`,0)+
   sec('الإثبات','Affirmative',`<div class="form">Subject + Verb (+ s / es) + Object</div><p>مع I / You / We / They يبقى الفعل كما هو، ومع He / She / It نضيف s أو es. والمفعول به ليس شرطًا في كل جملة.</p>${list(SIM.aff)}`)+
   sec('النفي','Negative',`<div class="form">Subject + don't / doesn't + Verb + Object</div><p>don't مع I / You / We / They، وdoesn't مع He / She / It. بعدها يرجع الفعل لأصله.</p>${list(SIM.neg)}`)+
   sec('السؤال','Question',`<div class="form">Do / Does + Subject + Verb + Object?</div><p>Do مع I / You / We / They، وDoes مع He / She / It. أدوات السؤال مثل Where وWhy تأتي قبلها.</p>${list(SIM.q)}`),m:()=>machine($('#lab'),'s')},
 {id:'present-continuous',en:'Present continuous',ar:'المضارع المستمر',r:'t',d:'نستخدمه لحدث يقع الآن، أو مؤقت، أو مخطط له قريبًا.',cnt:CON.aff.length+CON.neg.length+CON.q.length+' جملة',
  h:()=>sec('جرّب: آلة الجمل','',`<div class="mach" style="background:var(--soft)" id="lab"></div>`,0)+
   sec('متى نستخدمه؟','',`${list(P(`I *am studying* right now.|الآن: أنا أدرس في هذه اللحظة.
We *are not eating* fast food this week.|مؤقت: لا نأكل وجبات سريعة هذا الأسبوع.
*Are* we *going* to the park this afternoon?|خطة قريبة: هل سنذهب إلى الحديقة عصر اليوم؟
I *am meeting* Ahmed tomorrow.|خطة قريبة: سأقابل أحمد غدًا.`))}<p>كلمات تدل عليه: now, right now, at the moment, today, this week, Look!, Listen!</p>`)+
   sec('الإثبات','Affirmative',`<div class="form">Subject + am / is / are + Verb-ing + Object</div><p>am مع I، وis مع He / She / It، وare مع You / We / They.</p>${list(CON.aff)}`)+
   sec('النفي','Negative',`<div class="form">Subject + am / is / are + not + Verb-ing</div><p>الاختصار: isn't وaren't. ومع I نقول I'm not.</p>${list(CON.neg)}`)+
   sec('السؤال','Question',`<div class="form">Am / Is / Are + Subject + Verb-ing?</div>${list(CON.q)}`)+
   sec('بسيط أم مستمر؟','',`<p>نفس الفعل، والوقت هو الذي يحدد.</p>${list(P(`She *cooks* every day.|عادة: هي تطبخ كل يوم.
She *is cooking* now.|الآن: هي تطبخ الآن.
He *works* in a bank.|دائم: هو يعمل في بنك.
He *is working* from home this week.|مؤقت: يعمل من البيت هذا الأسبوع.
I *know* the answer.|know لا تأتي في المستمر: أعرف الجواب.
She *wants* some water.|want لا تأتي في المستمر: تريد بعض الماء.`))}<p class="note">أفعال الشعور والمعرفة مثل know, want, need, like, believe تبقى عادةً في البسيط حتى لو كان المعنى الآن.</p>`),m:()=>machine($('#lab'),'c')},
 {id:'future-simple',en:'Simple future',ar:'المستقبل البسيط',r:'h',d:'نستخدمه لحدث سيقع في المستقبل، مثل غدًا.',cnt:FUT.aff.length+FUT.neg.length+FUT.q.length+' جملة',
  h:()=>sec('جرّب: آلة الجمل','',`<div class="mach" style="background:var(--soft)" id="lab"></div>`,0)+
   sec('متى نستخدمه؟','',`<ul><li>حدث سيقع في المستقبل: They will come here tomorrow.</li><li>توقّع: I think it will rain tonight.</li><li>وعد: I won't forget you.</li><li>قرار في نفس اللحظة: I will open the door.</li></ul><p>كلمات تدل عليه: tomorrow, tonight, soon, next week, next month, in 2030.</p>`,0)+
   sec('will أم shall؟','',`<p>will تأتي مع كل الضمائر ولا تتغيّر أبدًا. أما shall فتُستخدم رسميًا مع I وwe فقط، وأشهر استخدام لها اليوم هو الاقتراح في السؤال.</p>${list(P(`We *shall* begin the meeting now.|سنبدأ الاجتماع الآن. (رسمي)
*Shall* we *start*?|هل نبدأ؟ (اقتراح)
*Shall* I *help* you?|هل أساعدك؟ (عرض)`))}`)+
   sec('الإثبات','Affirmative',`<div class="form">Subject + will / shall + base verb + object</div><p>الفعل بعد will في أصله دائمًا، بدون s أو ing أو to. والاختصار: I'll, you'll, he'll, she'll, we'll, they'll.</p>${list(FUT.aff)}`)+
   sec('السؤال','Interrogative',`<div class="form">Will / Shall + subject + base verb + object?</div><p>أدوات السؤال مثل When وWhere تأتي قبل will.</p>${list(FUT.q)}`)+
   sec('النفي','Negative',`<div class="form">Subject + will / shall + not + base verb + object</div><p>اختصار will not هو won't.</p>${list(FUT.neg)}`)+
   sec('قارن بين الأزمنة الثلاثة','',`<p>نفس الفعل، والوقت هو الذي يحدد.</p>${list(P(`She *cooks* every day.|مضارع بسيط: هي تطبخ كل يوم.
She *is cooking* now.|مضارع مستمر: هي تطبخ الآن.
She *will cook* tomorrow.|مستقبل بسيط: هي ستطبخ غدًا.`))}`),m:()=>machine($('#lab'),'f')}
];

/* ---------- الاختبار ---------- */
const norm=s=>s.toLowerCase().replace(/\bsarah\b/g,'sara').replace(/\bahmad\b/g,'ahmed').replace(/[’‘`]/g,"'").replace(/[.,?!]/g,'').replace(/\bdon't\b/g,'do not').replace(/\bdoesn't\b/g,'does not').replace(/\bisn't\b/g,'is not').replace(/\baren't\b/g,'are not').replace(/\bcan't\b/g,'cannot').replace(/\bwon't\b/g,'will not').replace(/\b(i|you|he|she|it|we|they)'ll\b/g,'$1 will').replace(/\bi'm\b/g,'i am').replace(/\b(he|she|it|that|what|who)'s\b/g,'$1 is').replace(/\b(you|we|they)'re\b/g,'$1 are').replace(/\s+/g,' ').trim();
const key=q=>[q.p,q.q,q.a].join('|');
const make=(ids,n)=>{const out=[],seen=new Set();let i=0,g=0,bags={};while(out.length<n&&g++<400){const u=ids[i%ids.length];const bag=bags[u]?.length?bags[u]:bags[u]=shuf(G[u]);const q=bag.pop()();if(seen.has(key(q)))continue;seen.add(key(q));q.u=u;out.push(q);i++}return out};
const quiz=(el,id,get)=>{
  let Q,i,ok,bad,done,first;
  const start=()=>{Q=get();i=ok=0;bad=[];first=true;Q.length?ask():el.innerHTML='<div class="card"><h3>ما عندك أخطاء للمراجعة</h3><p>أي سؤال تخطئ فيه يُحفظ هنا، ويختفي لما تجاوبه صح.</p><a class="btn" style="width:fit-content" href="#exam">ابدأ الاختبار الشامل</a></div>'};
  const live=e=>{const q=Q[i];if(q)pub({x:'',q:{p:q.p,q:q.q||'',k:q.k,o:q.o||null,i:i+1,n:Q.length,ok,...e}})};
  const ask=()=>{
    const q=Q[i];done=false;const snd=q.k==='hear'||q.h;let body='';
    if(q.k==='pick')body=`<div class="opts">${q.o.map((o,j)=>`<button class="opt" data-o="${j}" dir="auto">${esc(o)}</button>`).join('')}</div>`;
    if(q.k==='order')body=`<div class="slots" aria-label="جملتك"></div><div class="pool">${q.w.map((w,j)=>`<button class="wd" data-w="${j}">${esc(w)}</button>`).join('')}</div><button class="btn" data-ck style="justify-self:center">تحقّق</button>`;
    if(q.k==='type'||q.k==='hear')body=`<form><input class="ans" id="ans" lang="en" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="إجابتك" placeholder="اكتب بالإنجليزي"><button class="btn" style="margin:14px auto 0;display:flex">تحقّق</button></form>`;
    el.innerHTML=`<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${Q.length}" aria-valuenow="${i}"><i style="width:${i/Q.length*100}%"></i></div><div class="card"><div class="hd"><h3>${esc(q.p)}</h3><span>${i+1} من ${Q.length}</span></div>${snd?`<button class="btn" data-say="${esc(q.say)}" style="justify-self:center"><svg width="22" height="22" aria-hidden="true"><use href="#spk"/></svg>اسمع</button><button data-sk style="justify-self:center;text-decoration:underline;padding-inline:14px">ما أقدر أسمع الآن، تخطَّ السؤال</button>`:''}${q.q?`<p class="ask" lang="en">${esc(q.q)}</p>`:''}${q.ar&&(!snd||q.k==='hear'&&!q.a.includes(' '))?`<p style="margin:auto;color:var(--mute);text-align:center">${esc(q.ar)}</p>`:''}${body}<div class="fb" role="status" hidden></div></div>`;
    if(!first)live();
    if(!first){if(snd)say(q.say,$('[data-say]',el));($('#ans',el)||$('[data-o],[data-w]',el))?.focus({preventScroll:true})}
    first=false;
    const an=$('#ans',el);if(an)an.oninput=()=>live({w:an.value.slice(0,120)});
    const f=$('form',el);if(f)f.onsubmit=e=>{e.preventDefault();const v=$('#ans',el).value;if(!done&&v.trim())judge(norm(v)===norm(q.a),v)};
  };
  const judge=(y,v)=>{
    const q=Q[i];done=true;y?ok++:bad.push(q);
    S.miss=S.miss.filter(m=>key(m)!==key(q));if(!y){S.miss.unshift(q);S.miss.length=Math.min(S.miss.length,60)}save();
    live({w:String(v).slice(0,120),a:q.a,y:!!y});logit(`${q.q||q.p} ← ${v}`,!!y);
    $('[data-sk]',el)?.remove();$$('[data-o],[data-w],[data-ck],form button,#ans',el).forEach(b=>b.disabled=true);
    const fb=$('.fb',el);fb.hidden=false;
    fb.innerHTML=`<strong class="${y?'y':'n'}">${y?R(['صحيح!','ممتاز!','إجابة صحيحة!']):'مو صحيح'}</strong>${y?'':`<p>الجواب: <bdi dir="auto"><b>${esc(q.a)}</b></bdi></p>`}${q.k==='order'?'':`<p>${esc(q.ex||'')}</p>`}<div class="row" style="margin-top:8px"><button class="btn" data-nx>${i+1<Q.length?'التالي':'النتيجة'}</button>${q.say?spk(q.say):''}</div>`;
    $('[data-nx]',el).focus({preventScroll:true});fb.scrollIntoView({block:'nearest'});
    if(q.say)say(q.say,$('.fb .spk',el));
  };
  const end=()=>{
    const pc=Math.round(ok/Q.length*100);if(id!=='mistakes')S.best[id]=Math.max(S.best[id]||0,pc);save();pub({q:null});logit(`أنهى ${id==='mistakes'?'مراجعة الأخطاء':id==='exam'?'الاختبار الشامل':'تمارين '+U.find(u=>u.id===id).ar}: ${ok} من ${Q.length}`,null);
    const ix=U.findIndex(u=>u.id===id),nx=U[ix+1];
    el.innerHTML=`<div class="card"><div class="score">${ok} / ${Q.length}</div><h3 style="text-align:center">${pc>=90?'أتقنت هذا الجزء':pc>=70?'مستواك جيد، راجع الأخطاء التالية':'ارجع للشرح ثم أعد المحاولة'}</h3>${bad.length?`<div class="wr">${bad.map(q=>`<div>${spk(q.say||q.a)}<p>${esc(q.p)}${q.q?': '+`<bdi dir="ltr">${esc(q.q)}</bdi>`:''}<br><b><bdi dir="auto">${esc(q.a)}</bdi></b></p></div>`).join('')}</div>`:''}<div class="row" style="justify-content:center"><button class="btn" data-re>${id==='mistakes'?'كمّل المراجعة':'أسئلة جديدة'}</button>${ix>=0?`<a class="btn ghost" href="#${nx?nx.id:'exam'}">${nx?'الوحدة التالية: '+nx.ar:'الاختبار الشامل'}</a>`:'<a class="btn ghost" href="#home">الرئيسية</a>'}</div></div>`;
  };
  el.addEventListener('click',e=>{
    const t=e.target.closest('button');if(!t)return;const q=Q[i];
    if('re' in t.dataset)return start();
    if('nx' in t.dataset){hush();i++;return i<Q.length?ask():end()}
    if(done)return;
    if('sk' in t.dataset){hush();Q.splice(i,1);return i<Q.length?ask():Q.length?end():start()}
    if(t.dataset.o){const v=q.o[t.dataset.o],y=v===q.a;$$('[data-o]',el).forEach(b=>{if(q.o[b.dataset.o]===q.a)b.classList.add('y')});if(!y)t.classList.add('n');judge(y,v)}
    else if(t.dataset.w){const b=document.createElement('button');b.className='wd';b.dataset.b=t.dataset.w;b.textContent=t.textContent;t.disabled=true;$('.slots',el).append(b);live({w:$$('.slots .wd',el).map(b=>b.textContent).join(' ')})}
    else if(t.dataset.b){$(`[data-w="${t.dataset.b}"]`,el).disabled=false;t.remove();live({w:$$('.slots .wd',el).map(b=>b.textContent).join(' ')})}
    else if('ck' in t.dataset){const v=$$('.slots .wd',el).map(b=>b.textContent).join(' ');if(v.split(' ').length<q.w.length)return toast('استخدم كل الكلمات أولًا.');judge(v===q.a,v)}
  });
  start();
};

/* ---------- التنقل ---------- */
const icon=(u,c)=>u.id==='adjectives'?`<svg viewBox="0 0 34 30" aria-hidden="true"><path d="M17 1 33 29H1z" fill="none" stroke="${c}" stroke-width="4" stroke-linejoin="round" transform="translate(2 2) scale(.88)"/></svg>`:u.id==='future-simple'?`<svg viewBox="0 0 34 30" aria-hidden="true"><path d="M3 15h26M18 4l11 11-11 11" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`:sym(u.r,c);
const draw=()=>{
  $('#units').innerHTML=U.map(u=>`<a class="${u.id}" href="#${u.id}">${icon(u,'var(--t)')}<h2><bdi dir="ltr">${u.en}</bdi>${u.ar}</h2><p>${u.d}</p><p>${u.cnt}. ${S.best[u.id]!=null?`أفضل نتيجة ${S.best[u.id]}%`:'لم تختبرها بعد'}</p><div class="bar"><i style="width:${S.best[u.id]||0}%"></i></div></a>`).join('');
  const n=U.filter(u=>(S.best[u.id]||0)>=70).length;
  $('#sum').textContent=`أنجزت ${n} من ${U.length} وحدات بنتيجة 70% أو أعلى. ${S.miss.length?`وعندك ${S.miss.length} من الأسئلة تحتاج مراجعة.`:'أسئلة الاختبار تتغيّر كل مرة.'}`;
};
const go=()=>{
  hush();const id=location.hash.slice(1),u=U.find(x=>x.id===id),ok=u||id==='exam'||id==='mistakes',v=$('#view');
  $('#nav').innerHTML=[...U.map(x=>[x.id,x.ar]),['exam','الاختبار الشامل'],['mistakes','أخطائي']].map(([i,t])=>`<a class="${i}" href="#${i}" ${i===id?'aria-current="page"':''}>${t}</a>`).join('');
  const cur=$('#nav [aria-current]');if(cur){const n=$('#nav'),a=cur.getBoundingClientRect(),b=n.getBoundingClientRect();n.scrollLeft+=a.left+a.width/2-b.left-b.width/2}
  pub({v:ok?id:'home',s:'',q:null,x:''});
  $('#home').hidden=!!ok;v.hidden=!ok;v.innerHTML='';
  if(!ok){draw();scrollTo(0,0);return}
  v.className=id;
  if(u){
    v.innerHTML=`<div class="lead band"><div class="in"><div><h1 tabindex="-1"><bdi dir="ltr">${u.en}</bdi>${u.ar}</h1><p>${u.d}</p><button class="btn l" id="jump">اذهب للتمارين</button></div>${icon(u,'#fff')}</div></div><div class="band" style="padding-block:8px"><div class="in">${u.h()}</div></div><div class="q band" id="quiz"><div class="in"><h2 style="text-align:center">تمارين ${u.ar}</h2><div id="qz"></div></div></div>`;
    u.m();$('#jump').onclick=()=>$('#quiz').scrollIntoView();quiz($('#qz'),id,()=>make([id],10));
  }else{
    const ex=id==='exam';
    v.innerHTML=`<div class="q band" style="min-height:70vh"><div class="in"><h1 style="text-align:center" tabindex="-1">${ex?'الاختبار الشامل':'أخطائي'}</h1><p style="text-align:center;margin:auto">${ex?'20 سؤال من كل الوحدات، وتتغيّر كل مرة.':'كل سؤال تجاوبه صح يخرج من القائمة.'}</p><div id="qz"></div></div></div>`;
    quiz($('#qz'),id,ex?()=>shuf(make(U.map(x=>x.id),20)):()=>shuf(S.miss).slice(0,15).map(q=>({...q,o:q.o&&shuf(q.o)})));
  }
  scrollTo(0,0);
};
machine($('#m0'));
addEventListener('hashchange',go);go();
let sct;addEventListener('scroll',()=>{if(sct)return;sct=setTimeout(()=>{sct=0;const h=$$('#view:not([hidden]) h2').filter(x=>x.getBoundingClientRect().top<innerHeight*.5).pop(),t=h?h.firstChild.textContent.trim():'';if(t!==ME.s)pub({s:t})},300)},{passive:true});

/* ---------- نتعلم سوا ---------- */
const cl=window.claude;
if(cl?.use){
  const get=n=>Promise.resolve(cl.use(n)).catch(()=>null);
  let room=null,user=null,me=null,mine=null,docs={},names={},sel=null,picked=false,open=false,ready=false,writable=true,busy=false,dirty=false,kt,raf,known=null;
  const str=(x,n=140)=>typeof x==='string'?x.slice(0,n):'',num=x=>Number.isFinite(x)?Math.max(0,Math.min(1e15,x)):0;
  const vn=v=>v==='exam'?'الاختبار الشامل':v==='mistakes'?'أخطائي':U.find(u=>u.id===v)?.ar||'الرئيسية';
  const ago=t=>{const m=Math.round((Date.now()-num(t))/6e4);return m<1?'الآن':m<60?`قبل ${m} د`:m<1440?`قبل ${Math.round(m/60)} س`:`قبل ${Math.round(m/1440)} يوم`};
  const bytes=o=>new TextEncoder().encode(JSON.stringify(o)).length;
  send=()=>{if(!room)return;if(S.hide)return void room.presence({L:null}).catch(()=>{});const L={...ME,u:me,log:ME.log.slice(0,8)};while(bytes(L)>3600&&L.log.length)L.log=L.log.slice(0,-1);room.presence({L}).catch(()=>{})};
  const store=async()=>{if(!mine||!ready||S.hide||!writable)return;if(busy){dirty=true;return}busy=true;
    try{await mine.set({b:{...S.best},log:ME.log.slice(0,30),t:Date.now()})}catch(e){if(e?.code==='invalid_argument'){writable=false;paint()}}
    busy=false;if(dirty){dirty=false;store()}};
  keep=()=>{clearTimeout(kt);kt=setTimeout(store,1500)};
  const folk=()=>{const m={};
    for(const [id,d] of Object.entries(docs))m[id]={id,d};
    for(const p of room?.peers()||[]){if(p.kind!=='viewer')continue;const L=p.presence?.L,id=p.isMe?(me||p.by||'me'):(p.by||str(L?.u,200)||p.peer),o=m[id]||={id};if(p.isMe)o.me=1;if(!o.on||p.sameTab||(!o.same&&p.updatedAt>o.at)){o.on=1;o.same=p.sameTab;o.at=p.updatedAt;o.L=L&&typeof L==='object'?L:null}}
    return Object.values(m).map(o=>({...o,me:o.me||o.id===me,nm:o.me||o.id===me?'أنت':names[o.id]||'زميلك'})).sort((a,b)=>(!!a.me-!!b.me)||(!!b.on-!!a.on)||num(b.d?.t)-num(a.d?.t))};
  const doing=o=>{const L=o.L;if(!o.on)return`غير متصل، آخر نشاط ${ago(o.d?.t)}`;if(!L)return'متصل، ولا يشارك نشاطه';const q=L.q;
    if(q&&typeof q==='object')return`${vn(L.v)}: السؤال ${num(q.i)} من ${num(q.n)}`;return vn(L.v)+(str(L.s)?`، ${str(L.s,60)}`:'')};
  const paint=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{
    const all=folk(),oth=all.filter(o=>!o.me),on=oth.filter(o=>o.on);
    const want=all.map(o=>o.id).filter(i=>!(i in names)&&i!==me);if(user&&want.length){want.forEach(i=>names[i]='');user.profiles(want).then(ps=>{for(const i of want)names[i]=str(ps?.[i]?.name,40);paint()},()=>{})}
    $('#dock').hidden=!(room||oth.length);
    $('#pill .dot').classList.toggle('l',!!on.length);
    $('#pill span').textContent=on.length?`${on[0].nm} معك الآن · ${doing(on[0])}${on.length>1?` (+${on.length-1})`:''}`:'نتعلم سوا: ما فيه أحد معك الآن';
    if(!open)return;
    if(!picked||!all.some(o=>o.id===sel))sel=(oth[0]||all[0])?.id;const o=all.find(x=>x.id===sel);
    let h=`<div class="hd"><h3>نتعلم سوا</h3><button class="chip" data-x>إغلاق</button></div>`;
    if(!oth.length)h+='<p>ما دخل أحد غيرك إلى الآن. أول ما يفتح صاحبك الصفحة يظهر هنا مع سؤاله وإجاباته.</p>';
    h+=window.GROUP?GROUP.panel():'';
    h+=`<div class="row">${all.map(a=>`<button class="chip" data-p="${esc(a.id)}" aria-pressed="${a.id===sel}"><i class="dot ${a.on?'l':''}"></i>${esc(a.nm)}</button>`).join('')}</div>`;
    if(o){const L=o.L||{},q=o.on&&L.q&&typeof L.q==='object'?L.q:null,B=(o.L?.b&&typeof o.L.b==='object'?o.L.b:o.d?.b)||{},lg=[].concat(o.L?.log||o.d?.log||[]).filter(x=>x&&typeof x==='object').slice(0,8);
      h+=`<div class="now"><p><b>${esc(doing(o))}</b></p>`;
      if(q){const dn=typeof q.y==='boolean',w=str(q.w),a=str(q.a);h+=`<p>${esc(str(q.p))}</p>${str(q.q)?`<p class="lq">${esc(str(q.q))}</p>`:''}`;
        if(Array.isArray(q.o))h+=`<div class="lo">${q.o.slice(0,6).map(x=>str(x)).map(x=>`<span dir="auto" class="${dn&&x===a?'y':dn&&x===w?'n':''}">${esc(x)}</span>`).join('')}</div>`;
        else h+=`<p>${dn?'كتب':'يكتب الآن'}: <bdi dir="ltr"><b>${esc(w)||'…'}</b></bdi></p>`;
        h+=dn?`<p style="color:var(${q.y?'--ok':'--no'})"><b>${q.y?'جاوب صح':`أخطأ، الجواب: <bdi dir="auto">${esc(a)}</bdi>`}</b></p>`:'<p>يفكر في الإجابة…</p>';h+=`<p>صح إلى الآن: ${num(q.ok)}</p>`}
      else if(o.on&&str(L.x))h+=`<p><bdi>${esc(str(L.x))}</bdi></p>`;
      if(!o.me&&o.on&&o.L&&L.v!==ME.v&&(L.v==='home'||U.some(u=>u.id===L.v)||L.v==='exam'))h+=`<a class="btn" style="width:fit-content" href="#${L.v}">روح لصفحته</a>`;
      h+=`</div><div class="sc">${U.map(u=>`<div class="${u.id}"><span>${u.ar}</span><em><i style="width:${Math.min(100,num(B[u.id]))}%"></i></em><span>${B[u.id]!=null?Math.min(100,num(B[u.id]))+'%':'—'}</span></div>`).join('')}</div>`;
      if(lg.length)h+=`<ul class="lg">${lg.map(x=>`<li>${typeof x.y==='boolean'?`<b class="${x.y?'y':'n'}">${x.y?'صح':'خطأ'}</b> `:''}<bdi dir="auto">${esc(str(x.x))}</bdi> <small>${ago(x.t)}</small></li>`).join('')}</ul>`}
    h+=`${writable?'':'<p>صلاحيتك في هذه الصفحة مشاهدة فقط، فنشاطك يظهر لصاحبك وأنت متصل ولا يُحفظ بعد خروجك.</p>'}<button class="chip" data-h aria-pressed="${!!S.hide}">${S.hide?'نشاطك مخفي. اضغط لإظهاره':'أخفِ نشاطي عن الآخرين'}</button>`;
    const pn=$('#panel');if(pn._h===h)return;const f=document.activeElement,fs=pn.contains(f)?(f.dataset.p!=null?`[data-p="${CSS.escape(f.dataset.p)}"]`:'x' in f.dataset?'[data-x]':'h' in f.dataset?'[data-h]':f.dataset.g?`[data-g="${f.dataset.g}"]`:'a'):'',y=pn.scrollTop;pn._h=h;pn.innerHTML=h;pn.scrollTop=y;if(fs)$(fs,pn)?.focus({preventScroll:true})})};
  const toggle=v=>{open=v;$('#panel').hidden=!v;$('#pill').setAttribute('aria-expanded',v);$('#panel')._h='';paint()};
  $('#pill').onclick=()=>toggle(!open);
  $('#panel').onclick=async e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.g)GROUP.click(b.dataset.g,toast);else if('x' in b.dataset){toggle(false);$('#pill').focus()}else if(b.dataset.p!=null){sel=b.dataset.p;picked=true;paint()}
    else if('h' in b.dataset){S.hide=!S.hide;save();send();if(S.hide){clearTimeout(kt);try{await mine?.delete()}catch{}}else keep();paint()}};
  setInterval(()=>{if(!document.hidden&&open)paint()},30000);
  (async()=>{
    get('room').then(r=>{if(!r)return;room=r;send();
      r.onPeers(c=>{const ids=new Set(c.peers.filter(p=>!p.isMe&&p.kind==='viewer').map(p=>p.by||p.peer));if(known&&[...ids].some(i=>!known.has(i)))toast('دخل صاحبك الصفحة. تقدر تتابع تفاعله من الزر تحت.');known=ids;paint()},()=>{room=null;paint()});
      $('#priv').textContent='من يفتح هذه الصفحة معك يشوف أسئلتك وإجاباتك ونتائجك. تقدر تخفيها من لوحة «نتعلم سوا».'});
    user=await get('user');me=user?await user.id().catch(()=>null):null;send();paint();
    const db=await get('db');if(!db)return;
    if(me)mine=db.doc('learners/'+me);
    db.collection('learners').onSnapshot(sn=>{docs={};for(const d of sn.docs)docs[d.id]=d.data()||{};
      if(!sn.metadata.fromCache&&!ready){ready=true;const d=me&&docs[me];if(d&&!S.hide){for(const u of [...U.map(u=>u.id),'exam'])if(num(d.b?.[u])>(S.best[u]||0))S.best[u]=num(d.b[u]);save();ME.log=[...ME.log,...(Array.isArray(d.log)?d.log:[])].slice(0,30);if(ME.v==='home')draw();send()}if(ME.log.length||Object.keys(S.best).length)keep()}
      paint()},()=>{});
  })();
}
}
