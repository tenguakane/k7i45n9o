"use strict";
/* ============ constants ============ */
const CATS=[
  {k:"dir",n:"Режиссура",s:"Реж",ic:"🎬",c:"var(--tx2)"},
  {k:"script",n:"Сценарий",s:"Сцен",ic:"📜",c:"var(--tx2)"},
  {k:"actors",n:"Актёры",s:"Акт",ic:"🎭",c:"var(--tx2)"},
  {k:"visual",n:"Визуал",s:"Виз",ic:"🎨",c:"var(--tx2)"},
  {k:"sound",n:"Звук",s:"Звук",ic:"🎧",c:"var(--tx2)"}];
const SERIES_TYPES=["Сериал","Мультсериал","Аниме","Дорама"];
const FR={MCU:"MCU",CLASSIC:"Классика",XMEN:"Люди Икс",DC:"DC"};
const MARVEL=["MCU","CLASSIC","XMEN"];
const PHASES=[
  {id:1,n:"Фаза 1",c:"#ff5d5d",f:x=>x<=6},
  {id:2,n:"Фаза 2",c:"#ff9f43",f:x=>x>6&&x<=14},
  {id:3,n:"Фаза 3",c:"#feca57",f:x=>x>14&&x<=36},
  {id:4,n:"Фаза 4",c:"#1dd1a1",f:x=>x>36&&x<=50},
  {id:5,n:"Фаза 5",c:"#54a0ff",f:x=>x>50&&x<=60},
  {id:6,n:"Фаза 6",c:"#a29bfe",f:x=>x>60}];
const BUCKETS=[
  {k:"5",n:"5",f:v=>v>=5},
  {k:"45",n:"4–5",f:v=>v>=4&&v<5},
  {k:"34",n:"3–4",f:v=>v>=3&&v<4},
  {k:"23",n:"2–3",f:v=>v>=2&&v<3},
  {k:"02",n:"0–2",f:v=>v<2}];
const TABS=[   /* g — с этого пункта в меню начинается новая группа; more — на телефоне лежит в «Ещё» */
  {id:"watched",n:"Просмотрено",s:"Список",ic:"🎞"},
  {id:"plan",n:"Планы",s:"Планы",ic:"🗓"},
  {id:"analytics",n:"Аналитика",s:"Аналитика",ic:"📊",more:1},
  {id:"catalog",n:"Каталог",s:"Каталог",ic:"🔥",g:1},
  {id:"box",n:"Кассовые сборы",s:"Сборы",ic:"💵",more:1},
  {id:"actors",n:"Люди",s:"Люди",ic:"🎭",more:1},
  {id:"quiz",n:"Викторина",s:"Викторина",ic:"🎲",g:1},
  {id:"comics",n:"Кинокомиксы",s:"Комиксы",ic:"💥",more:1},
  {id:"guide",n:"Как оценивать",s:"Гайд",ic:"📖",more:1},
  {id:"data",n:"Данные",s:"Данные",ic:"⚙",more:1,g:1}];
const TABALIAS={stats:"stats",taste:"taste",world:"world"}; // старые ссылки #stats/#taste/#world ведут в «Аналитику»
/* ============ журнал ошибок: ничего не теряется молча ============ */
const ERRK="kinoteka.errlog.v1";
const ERRLOG=(()=>{try{const a=JSON.parse(localStorage.getItem(ERRK)||"[]");return Array.isArray(a)?a:[]}catch(e){return[]}})();
function errSeenAt(){try{return+localStorage.getItem(ERRK+".seen")||0}catch(e){return 0}}
const errUnseen=()=>ERRLOG.filter(e=>!e.s&&e.t>errSeenAt()).length;
/* soft=true — мелочь (кэш, настройки): попадает в журнал, но значок не зажигает */
function logErr(ctx,e,soft){
  const m=String((e&&e.message)||e||"ошибка").slice(0,240);
  try{console.warn("["+ctx+"]",e)}catch(_){}
  const last=ERRLOG[ERRLOG.length-1];
  if(last&&last.c===ctx&&last.m===m&&Date.now()-last.t<5000)return;
  ERRLOG.push({t:Date.now(),c:ctx,m,s:soft?1:0});while(ERRLOG.length>60)ERRLOG.shift();
  try{localStorage.setItem(ERRK,JSON.stringify(ERRLOG))}catch(_){}
  if(!soft)try{if(DB)renderTabs()}catch(_){}
}
function errMarkSeen(){try{localStorage.setItem(ERRK+".seen",String(Date.now()))}catch(e){}}
window.addEventListener("error",e=>logErr("Скрипт",e.error||e.message));
window.addEventListener("unhandledrejection",e=>logErr("Запрос или сохранение",e.reason));
function errPanel(){
  errMarkSeen();
  const L=ERRLOG.slice().reverse(),hard=L.filter(e=>!e.s).length;
  return `<div class="panel" id="errPanel"><h3>Журнал ошибок</h3>
   <p class="dim" style="font-size:12.5px;margin:4px 0 10px">${hard?`Были сбои, из-за которых что-то могло не сохраниться или не загрузиться: ${hard}.`:"Серьёзных сбоев не было."} Мелкие замечания (кэш, настройки) тоже попадают сюда. Хранятся последние 60 записей.</p>
   ${L.length?`<div class="errlist">${L.slice(0,30).map(e=>`<div class="erri ${e.s?"soft":"hard"}"><span class="et">${esc(new Date(e.t).toLocaleString("ru-RU",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}))}</span><b>${esc(e.c)}</b><span class="em">${esc(e.m)}</span></div>`).join("")}</div>
   <div class="row" style="margin-top:10px;gap:8px"><button class="btn sm" id="errCopy">Скопировать для отладки</button><button class="btn sm" id="errClear">Очистить журнал</button></div>`:`<div class="empty" style="padding:14px">Журнал пуст.</div>`}</div>`;
}

const SEED=JSON.parse(document.getElementById("seed").textContent);
const GUIDE=JSON.parse(document.getElementById("guide").textContent);
const WORLD=(()=>{try{return JSON.parse(document.getElementById("world").textContent)}catch(e){return{}}})();

/* ============ One Piece: арки вместо сезонов ============ */
const OP_ARCS=[
 ["Ромэнс Дон",1,3],["Оранж Таун",4,8],["Деревня Сироп",9,18],["Барати",19,30],["Арлонг Парк",31,44],["Логтаун",45,53],
 ["Остров военного корабля",54,61,1],["Реверс Маунтин",62,63],["Виски Пик",64,67],["Коби и Хельмеппо",68,69,1],["Литл Гарден",70,77],
 ["Остров Драм",78,91],["Алабаста",92,130],["После Алабасты",131,135,1],["Остров Козла",136,138,1],["Остров Рулука",139,143,1],
 ["Джая",144,152],["Скайпия",153,195],["G-8",196,206,1],["Лонг Ринг Лонг Лэнд",207,219],["Океанская мечта",220,224,1],
 ["Возвращение Фокси",225,228,1],["Water 7",229,263],["Эниес Лобби",264,312],["После Эниес Лобби",313,325],["Ледяные охотники",326,336,1],
 ["Триллер Барк",337,381],["Остров-спа",382,384,1],["Архипелаг Сабаоди",385,405],["Исторический спецвыпуск",406,407,1],["Амазон Лили",408,421],
 ["Импел Даун",422,456],["Маринфорд",457,489],["После войны",490,516],["Возвращение на Сабаоди",517,522],["Остров рыболюдей",523,574],
 ["Амбиции Зеда",575,578,1],["Панк Хазард",579,625],["Похищение Цезаря",626,628,1],["Дрессроза",629,746],["Серебряный рудник",747,750,1],
 ["Зоу",751,779],["Новобранцы дозора",780,782,1],["Остров Пирожных",783,877],["Ревери",878,889],["Страна Вано",890,1085],
 ["Эггхед",1086,1155],["Эльбаф",1156,null]
].map(([name,a,b,f],i)=>({n:i+1,name,from:a,to:b,filler:!!f}));
function onePieceItem(){return{id:"op1",title:"Ван Пис",type:"Аниме",kind:"series",status:"watching",year:1999,tmdb:{type:"tv",id:37854},
  genres:["Аниме","Приключения","Боевик","Комедия","Фэнтези"],tags:[],
  synopsis:"Монки Д. Луффи, парень с резиновым телом, собирает команду Пиратов Соломенной Шляпы и отправляется на поиски легендарного сокровища «Ван Пис», чтобы стать Королём пиратов. Вместо сезонов — арки: каждую можно оценить отдельно.",
  poster:"",duration:null,ratings:{},order:null,watchedAt:null,addedAt:Date.now(),
  arcs:clone(OP_ARCS),seasons:[],seasonsTotal:OP_ARCS.length,episodes:null,episodeDuration:24,totalDuration:null,
  seasonEpisodes:OP_ARCS.map(a=>a.to?a.to-a.from+1:null),progress:{season:1,episode:0},progressAt:Date.now()}}
/* сегменты: сезон или арка */
const isArc=it=>Array.isArray(it&&it.arcs)&&it.arcs.length>0;
const arcOf=(it,n)=>isArc(it)?it.arcs.find(a=>a.n===n):null;
function segName(it,n){if(isArc(it)){const a=arcOf(it,n);return a?a.name:"Арка "+n}return n+" сезон"}
function segShort(it,n){return isArc(it)?String(n):"S"+n}
function segTip(it,n){if(!isArc(it))return"Сезон "+n;const a=arcOf(it,n);return a?`${a.name}${a.filler?" (филлер)":""} · эп. ${a.from}–${a.to||"…"}`:"Арка "+n}
function segTitle(it,n){return isArc(it)?`${it.title} — ${segName(it,n)}`:`${it.title} — ${n} сезон`}
function segW(it,form){const a=isArc(it);return {one:a?"арка":"сезон",One:a?"Арка":"Сезон",acc:a?"арку":"сезон",gen:a?"арок":"сезонов",done:a?"Арка досмотрена":"Сезон досмотрен"}[form]}
function segCount(it,n){return isArc(it)?n+" "+plural(n,"арка","арки","арок"):n+" "+plural(n,"сезон","сезона","сезонов")}

/* ============ helpers ============ */
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const clone=o=>JSON.parse(JSON.stringify(o));
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const isNum=v=>typeof v==="number"&&isFinite(v);
const avg=a=>{a=a.filter(isNum);return a.length?a.reduce((x,y)=>x+y,0)/a.length:null};
const f1=v=>isNum(v)?(Math.round(v*10)/10).toFixed(1).replace(/\.0$/,""):"—";
const f2=v=>isNum(v)?(Math.round(v*100)/100).toFixed(2):"—";
const cmpRu=(a,b)=>String(a).localeCompare(String(b),"ru");
function plural(n,a,b,c){n=Math.abs(n)%100;const m=n%10;if(n>10&&n<20)return c;if(m>1&&m<5)return b;if(m===1)return a;return c}
function fmtDur(min){if(!isNum(min)||min<=0)return"";min=Math.round(min);const h=Math.floor(min/60),m=min%60;if(!h)return m+" мин";if(min>=60*48){return Math.round(min/60)+" ч"}return h+" ч"+(m?" "+m+" мин":"")}
function hoursStr(min){if(!min)return"0 ч";const h=min/60;return (h>=100?Math.round(h):Math.round(h*10)/10).toString().replace(".",",")+" ч"}
function scoreColor(v){if(!isNum(v))return"";
  /* шкала: красный → янтарь → лайм → зелёный; без мутного жёлто-зелёного посередине */
  const S=[[1,[5,72,60]],[2,[16,82,60]],[3,[38,88,58]],[4,[88,52,54]],[5,[148,50,50]]];
  v=Math.max(1,Math.min(5,v));let k=0;while(k<S.length-2&&v>S[k+1][0])k++;
  const a=S[k],b=S[k+1],t=(v-a[0])/(b[0]-a[0]);
  const m=i=>a[1][i]+(b[1][i]-a[1][i])*t;
  const l=dark()?m(2):m(2)-4;
  return`hsl(${Math.round(m(0))} ${Math.round(m(1))}% ${Math.round(l)}%)`}
function dark(){return document.documentElement.dataset.theme!=="light"}
function scBadge(v,cls=""){if(!isNum(v))return`<span class="sc na ${cls}">—</span>`;const c=scoreColor(v);return`<span class="sc ${cls}" style="--c:${c};--v:${Math.round(v*100)/100}">${f1(v)}</span>`}
/* оценки 0–5 полосками: у каждого человека своя, все начинаются от нуля; порядок как в DB.raters */
const duoVals=per=>DB.raters.map((n,i)=>({n,i,v:per[n]})).filter(x=>isNum(x.v));
const P_COL=["var(--p0)","var(--p1)","#8fc46b","#e58bb4"];
const duoBar=(v,i)=>`<i style="--v:${isNum(v)?(Math.max(0,Math.min(5,v))*20).toFixed(1):0}%;--bc:${P_COL[i%4]}"></i>`;
function duoHTML(per){
  const tip=duoVals(per).map(p=>`${p.n} ${f1(p.v)}`).join(", ");
  return`<span class="duo"${tip?` role="img" aria-label="${esc(tip)}" title="${esc(tip)}"`:""}>${DB.raters.map((n,i)=>duoBar(per[n],i)).join("")}</span>`;
}
/* то же, но с именем слева и цифрой справа */
function duoRows(per,fmt=f1,L=DB.raters){
  return`<div class="duor">${L.map(n=>[n,DB.raters.indexOf(n)]).map(([n,i])=>`<span class="dnm">${esc(n)}</span><span class="duo">${duoBar(per[n],i)}</span><b class="wc${i%4}">${isNum(per[n])?fmt(per[n]):"—"}</b>`).join("")}</div>`;
}
/* итоговая цифра: цветной сдвиг растёт вместе с расхождением первых двух оценок */
function duoNum(v,per,k=1){
  const a=per[DB.raters[0]],b=per[DB.raters[1]],d=isNum(a)&&isNum(b)?Math.max(-3,Math.min(3,(a-b)*1.4))*k:0;
  return`<b class="dn" style="--d:${d.toFixed(2)}">${f1(v)}</b>`;
}
function hashStr(s){let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))|0;return Math.abs(h)}
function initials(t){const w=String(t).replace(/[«»"„“:.,!?()]/g," ").split(/\s+/).filter(Boolean);return ((w[0]||"?")[0]+(w[1]?w[1][0]:"")).toUpperCase()}
function posterHTML(it,big){
  if(it.poster)return`<img src="${esc(it.poster)}" alt="" loading="lazy" onerror="this.remove()">`;
  const h=hashStr(it.title),h1=h%360,h2=(h1+40+(h>>8)%80)%360;
  return`<div class="ph" style="background:linear-gradient(150deg,hsl(${h1} 55% 38%),hsl(${h2} 60% 18%))"><div class="ini">${esc(initials(it.title))}</div>${big===false?"":`<div class="pt">${esc(it.title)}</div>`}</div>`;
}
function toast(m){const t=$("#toast");clearTimeout(toast.t);clearTimeout(toast.p);
  const over=!!document.querySelector("dialog[open]")&&!!t.showPopover;   /* поверх открытого окна видно только верхний слой */
  if(over){if(t.hasAttribute("popover")&&t.matches(":popover-open"))t.hidePopover();t.setAttribute("popover","manual");t.showPopover()}
  else if(t.hasAttribute("popover"))t.removeAttribute("popover");
  t.textContent=m;t.classList.add("on");toast.t=setTimeout(()=>{t.classList.remove("on");toast.p=setTimeout(()=>t.removeAttribute("popover"),350)},2200)}
/* плашка «Вернуть» после удаления: живёт 8 секунд, под курсором или в фокусе не исчезает */
function toastUndo(m,back){
  const u=$("#undo"),b=$("button",u);clearTimeout(toastUndo.t);$("#toast").classList.remove("on");
  const hide=()=>{clearTimeout(toastUndo.t);u.hidden=true;document.body.classList.remove("has-undo")};
  const arm=()=>{clearTimeout(toastUndo.t);toastUndo.t=setTimeout(()=>u.matches(":hover")&&matchMedia("(hover:hover)").matches||u.contains(document.activeElement)?arm():hide(),8000)};
  $("span",u).textContent=m;u.hidden=false;document.body.classList.add("has-undo");
  b.onclick=()=>{b.blur();hide();back();commit();toast("Вернули")};arm();
}
/* удаление записи вместе со связями в каталоге кинокомиксов */
function removeItem(it,msg){
  const at=DB.items.indexOf(it),links=DB.catalog.filter(c=>c.link?.itemId===it.id).map(c=>[c.id,clone(c.link)]);
  DB.items=DB.items.filter(x=>x!==it);links.forEach(([id])=>{DB.catalog.find(c=>c.id===id).link=null});
  closeDlg();commit();
  toastUndo(msg,()=>{if(DB.items.some(x=>x.id===it.id))return;DB.items.splice(Math.max(0,Math.min(at,DB.items.length)),0,it);
    links.forEach(([id,l])=>{const c=DB.catalog.find(x=>x.id===id);if(c&&!c.link)c.link=l})});
}
/* очистка оценки: возвращаем только то, что за это время не поставили заново */
function removeRating(it,season,msg){
  const id=it.id,old=season==null?clone(it.ratings||{}):clone(it.seasons.find(s=>s.n===season)||null);
  if(season==null)it.ratings={};else if(epSums(it)[season]){const s=it.seasons.find(s=>s.n===season);if(s)s.ratings={}}else it.seasons=it.seasons.filter(s=>s.n!==season);
  RET.at=null;closeDlg();commit();
  toastUndo(msg,()=>{const x=DB.items.find(i=>i.id===id);if(!x||!old)return;
    if(season==null){x.ratings=Object.assign({},old,x.ratings);return}
    const cur=(x.seasons=x.seasons||[]).find(s=>s.n===season);
    if(cur)cur.ratings=Object.assign({},old.ratings,cur.ratings);else{x.seasons.push(old);x.seasons.sort((a,b)=>a.n-b.n)}});
}
function parseDurAvg(s){if(isNum(s))return s;if(!s)return null;const m=String(s).match(/\d+(?:[.,]\d+)?/g);if(!m)return null;return avg(m.map(x=>parseFloat(x.replace(",","."))))}

/* ============ storage ============ */
let DB=null;
const IDB={
  _h:null,_p:null,
  /* одно соединение на вкладку; если браузер его закрыл — откроем заново */
  open(){if(this._p)return this._p;
    return this._p=new Promise((res,rej)=>{const r=indexedDB.open("kinoteka",1);r.onupgradeneeded=()=>r.result.createObjectStore("kv");
      r.onsuccess=()=>{const d=r.result;this._h=d;const off=()=>{if(this._h===d){this._h=null;this._p=null}};d.onclose=off;d.onversionchange=()=>{d.close();off()};res(d)};
      r.onerror=()=>{this._p=null;rej(r.error)}})},
  drop(){try{this._h&&this._h.close()}catch(e){}this._h=null;this._p=null},
  /* read — для важных данных: сбой чтения не выдаём за «пусто», иначе поверх базы запишется исходный список */
  async read(k){let err;for(let i=0;i<4;i++){try{const d=await this.open();return await new Promise((res,rej)=>{const q=d.transaction("kv").objectStore("kv").get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})}
      catch(e){err=e;this.drop();await new Promise(r=>setTimeout(r,150*(i+1)))}}throw err},
  async get(k){try{return await this.read(k)}catch(e){logErr("Чтение из браузера",e,1);return undefined}},
  async write(o){const run=async()=>{const d=await this.open();await new Promise((res,rej)=>{const tx=d.transaction("kv","readwrite");const st=tx.objectStore("kv");for(const k in o)st.put(o[k],k);tx.oncomplete=res;tx.onerror=tx.onabort=()=>rej(tx.error)})};
    try{await run()}catch(e){this.drop();await run()}},
  async setMany(o){try{await this.write(o);return true}catch(e){logErr("Сохранение в браузере",e);toast("Не удалось сохранить: "+((e&&e.message)||e));return false}},
  set(k,v){return this.setMany({[k]:v})}
};
let saveT=null;
/* ---- запись и согласование вкладок: у каждой записи базы есть метка TAB.rev; если её сменила другая вкладка — сначала сливаем её правки, потом пишем свои ---- */
const TAB={rev:undefined,base:{},busy:null,bc:null,dirty:false};
function savePayload(){TAB.rev=rid(12);TAB.base=localDocs();
  const o={db:DB,"db.rev":TAB.rev};if(CLOUD&&CLOUD.room)o.cloud={room:CLOUD.room,base:SY.base};return o}
function save(){TAB.dirty=true;clearTimeout(saveT);saveT=setTimeout(saveRun,250);cloudPush()}
async function saveRun(){saveT=null;
  if(TAB.busy){await TAB.busy;if(saveT)return}
  TAB.busy=(async()=>{try{await tabPull()}catch(e){logErr("Согласование вкладок",e,1)}
    if(await IDB.setMany(savePayload())){if(!saveT)TAB.dirty=false;TAB.bc&&TAB.bc.postMessage(TAB.rev)}})();
  try{await TAB.busy}finally{TAB.busy=null}}
/* вкладку закрывают или сворачивают — дописываем сразу, не дожидаясь таймера */
function saveFlush(){if(DB&&DLGE.flush)DLGE.flush();if(!TAB.dirty||!DB||!IDB._h)return;clearTimeout(saveT);saveT=null;TAB.dirty=false;
  try{const tx=IDB._h.transaction("kv","readwrite"),st=tx.objectStore("kv"),o=savePayload();for(const k in o)st.put(o[k],k);if(tx.commit)tx.commit();TAB.bc&&TAB.bc.postMessage(TAB.rev)}catch(e){logErr("Сохранение при закрытии",e)}}
async function tabPull(){
  if(!DB)return;const rev=await IDB.read("db.rev");if(rev===undefined||rev===TAB.rev)return;
  const st=await IDB.read("db");if(!st||!Array.isArray(st.items))return;
  const R=docsOf(st),L=localDocs(),B=TAB.base;let ch=0;
  for(const id of new Set([...Object.keys(R),...Object.keys(L)])){const r=R[id],l=L[id],b=B[id];
    if(r===l||r===b)continue;
    if(l!==b&&r===undefined)continue;
    applyDoc(id,l===b||l===undefined?r:sj(merge3(b!==undefined?JSON.parse(b):undefined,JSON.parse(l),JSON.parse(r))));ch++}
  const have=new Set(DB.log.map(lkey));for(const e of st.log||[]){const k=lkey(e);if(!have.has(k)){have.add(k);DB.log.push(e);ch++}}
  TAB.base=R;TAB.rev=rev;
  if(ch){DB.log.sort((a,b)=>a.t<b.t?-1:1);rerenderSoft()}
}
const tabSync=()=>{if(TAB.busy){TAB.busy.finally(()=>setTimeout(tabSync,0));return}if(DB&&!saveT)tabPull().catch(e=>logErr("Согласование вкладок",e,1))};
try{TAB.bc=new BroadcastChannel("kinoteka");TAB.bc.onmessage=tabSync}catch(e){}
addEventListener("pagehide",()=>saveFlush());
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")saveFlush();else tabSync()});
function commit(){save();render()}
const UIK="kinoteka.ui.v1";
let UI={cGroup:"phase",qzSub:"play",qzWho:"turn",qzLen:"10",qzProj:"asked",sub:"stats",hiddenTabs:["comics"],catCat:"movie",catSort:"popular",catGenre:"",catYear:"",catHide:true,catQ:"",planView:"list",planSeen:"all",planUni:"",tab:"watched",type:"all",comics:"all",bucket:null,rater:"all",sort:"order",dir:-1,mode:"whole",view:"cards",q:"",genre:"",uni:"marvel",cOrder:"num",planType:"all",planSort:"added",theme:"dark",tag:"",tA:"",tB:"",wSrc:"all",wWho:"all",wSort:"rel",omdbKey:"",gridSize:178,hideScores:false,group:"none",gColl:{},compact:false,stPer:"month"};
try{Object.assign(UI,JSON.parse(localStorage.getItem(UIK)||"{}"))}catch(e){logErr("Настройки интерфейса",e,1)}
/* новые типы вопросов викторины включаем тем, кто раньше сохранял свой выбор */
if(Array.isArray(UI.qzTypes)&&UI.qzTypesV!==4){for(const k of["cast","role","actorfilm","actorbio","common","odd","favact","money","award"])if(!UI.qzTypes.includes(k))UI.qzTypes.push(k);UI.qzTypesV=4}
if(!UI.catStatusShown){UI.catHide=false;UI.catStatusShown=1}  /* в каталоге по умолчанию видны статусы (смотрели / в планах / на согласовании) */
if(!UI.planSortV){if(!UI.planSort||UI.planSort==="added")UI.planSort="want";UI.planSortV=1}   /* новый порядок планов по умолчанию */
UI.reorder=false;
function tabHidden(id){return id!=="data"&&Array.isArray(UI.hiddenTabs)&&UI.hiddenTabs.includes(id)}
if(TABALIAS[UI.tab]){UI.sub=TABALIAS[UI.tab];UI.tab="analytics"}
if(!TABS.some(t=>t.id===UI.tab)||tabHidden(UI.tab))UI.tab="watched";
function saveUI(){try{localStorage.setItem(UIK,JSON.stringify(UI))}catch(e){logErr("Сохранение настроек",e,0)}}

/* ============ ☁ облако: Firebase Realtime Database (REST + SSE, без SDK) ============
   В облаке лежит каждая запись отдельным документом /rooms/<комната>/d/<id> = {j:JSON, t, by, who},
   общие настройки — /d/meta, журнал оценок — /log/<ключ>. Встроенные постеры TMDB в облако
   не уходят (ставится метка @tmdb:<id>), так что база весит сотни килобайт.
   Одновременные правки сливаются по полям (трёхстороннее слияние), оценки двух людей не затирают друг друга. */
const CLK="kinoteka.cloud.v1";
function rid(n){const A="ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";const b=crypto.getRandomValues(new Uint8Array(n));return [...b].map(x=>A[x%A.length]).join("")}
const DEV=(()=>{try{let d=localStorage.getItem("kinoteka.dev");if(!d){d=rid(10);localStorage.setItem("kinoteka.dev",d)}return d}catch(e){return rid(10)}})();
let CLOUD=null;try{CLOUD=JSON.parse(localStorage.getItem(CLK)||"null")}catch(e){logErr("Настройки облака",e,1)}
function saveCloudCfg(){try{CLOUD?localStorage.setItem(CLK,JSON.stringify(CLOUD)):localStorage.removeItem(CLK)}catch(e){logErr("Сохранение настроек облака",e,0)}}
function normDbUrl(s){s=String(s||"").trim();if(!s)return"";if(!/^https?:\/\//i.test(s))s="https://"+s;try{return new URL(s).origin}catch(e){return""}}
const isFbHost=u=>/\.(firebaseio\.com|firebasedatabase\.app)$/i.test((()=>{try{return new URL(u).hostname}catch(e){return""}})());
/* стабильный JSON: ключи по алфавиту — чтобы одинаковые данные давали одинаковую строку */
function sj(v){if(v===undefined)return undefined;if(v===null||typeof v!=="object")return JSON.stringify(v);
  if(Array.isArray(v))return"["+v.map(x=>x===undefined?"null":sj(x)).join(",")+"]";
  return"{"+Object.keys(v).filter(k=>v[k]!==undefined&&typeof v[k]!=="function").sort().map(k=>JSON.stringify(k)+":"+sj(v[k])).join(",")+"}"}
const fbKey=s=>String(s).replace(/[.#$\[\]\/%]/g,c=>"%"+c.charCodeAt(0).toString(16));
function h53(s){let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}
  a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);
  return(4294967296*(2097151&b)+(a>>>0)).toString(36)}
const lkey=e=>"l"+h53(e.t+"|"+e.id+"|"+e.s+"|"+e.r);
const META_SKIP=new Set(["items","log","quizLog"]);
/* ответы викторины лежат в облаке отдельными документами по дням (z_20261222): после ответа уходит один день, а не весь журнал */
const qzDay=t=>{const d=new Date(+t);return isNaN(d)?"0":d.toISOString().slice(0,10).replace(/-/g,"")};
const qzOrd=(a,b)=>a.t-b.t||(a.id<b.id?-1:a.id>b.id?1:0);
function qzDocs(db){const m={};for(const e of(db.quizLog||[]))if(e&&e.id)(m[qzDay(e.t)]=m[qzDay(e.t)]||[]).push(e);
  const o={};for(const d in m)o["z_"+d]=sj({id:d,e:m[d].sort(qzOrd)});return o}
/* из меты прежних версий: добавляем только те ответы, которых у нас нет */
function qzImport(L){if(!Array.isArray(L)||!L.length)return;const h=new Set((DB.quizLog||[]).map(e=>e.id)),n=L.filter(e=>isObj(e)&&e.id&&!h.has(e.id));if(n.length)DB.quizLog=(DB.quizLog||[]).concat(n).sort(qzOrd)}
let _pm=null;
function posterSid(p){if(!p||typeof p!=="string"||!p.startsWith("data:"))return null;
  if(!_pm){_pm=new Map();for(const[k,d]of Object.entries(TMDB))if(d&&d.poster)_pm.set(d.poster,k)}return _pm.get(p)||null}
function itemOut(it){const o={...it};const s=posterSid(o.poster);if(s)o.poster="@tmdb:"+s;return o}
function itemIn(o){if(typeof o.poster==="string"&&o.poster.startsWith("@tmdb:")){const d=TMDB[o.poster.slice(6)];if(d&&d.poster)o.poster=d.poster}return o}
const docOf=it=>"i_"+fbKey(it.id);
function docsOf(db){const m={},meta={};for(const k in db)if(!META_SKIP.has(k))meta[k]=db[k];m.meta=sj(meta);
  for(const it of db.items)m[docOf(it)]=sj(itemOut(it));return Object.assign(m,qzDocs(db))}
const localDocs=()=>docsOf(DB);
/* битые и опасные документы из облака пропускаем, а не роняем на них всю синхронизацию */
const BAD_ID=/[<>"'&`\s]/;
function docOk(id,j){
  try{const o=JSON.parse(j);if(!isObj(o))throw new Error("не объект");if(id.startsWith("z_")){if("z_"+o.id!==id||!Array.isArray(o.e)||!o.e.every(x=>isObj(x)&&x.id&&isNum(x.t)))throw new Error("неверный журнал викторины");return true}if(id!=="meta"&&(typeof o.id!=="string"||BAD_ID.test(o.id)||docOf(o)!==id))throw new Error("неверный id");return true}
  catch(e){if(!docOk.seen.has(id)){docOk.seen.add(id);logErr("Облако: запись "+String(id).slice(0,40)+" повреждена и пропущена",e)}return false}}
docOk.seen=new Set();
/* трёхстороннее слияние: b — общая основа, l — наше, r — пришедшее. Где поменял только один — берём его; конфликт поля — побеждает наше */
const isObj=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const keyOfArr=a=>Array.isArray(a)&&a.length&&a.every(x=>isObj(x)&&(x.id!=null||x.n!=null))?(a[0].id!=null?"id":"n"):null;
function merge3(b,l,r){
  const sl=sj(l),sr=sj(r);if(sl===sr)return l;const sb=sj(b);if(sl===sb)return r;if(sr===sb)return l;
  if(isObj(l)&&isObj(r)){const bo=isObj(b)?b:{},o={};for(const k of new Set([...Object.keys(l),...Object.keys(r)])){const v=merge3(bo[k],l[k],r[k]);if(v!==undefined)o[k]=v}return o}
  const kl=keyOfArr(l),kr=keyOfArr(r);
  if(kl&&kl===kr){const toM=a=>{const m={};(Array.isArray(a)?a:[]).forEach(x=>{if(isObj(x)&&x[kl]!=null)m[x[kl]]=x});return m};
    const M=merge3(toM(b),toM(l),toM(r));const ord=[...r.map(x=>String(x[kl])),...l.map(x=>String(x[kl]))];
    const out=[],seen=new Set();for(const k of ord)if(!seen.has(k)&&M[k]!==undefined){seen.add(k);out.push(M[k])}
    if(kl==="n")out.sort((a,b)=>a.n-b.n);return out}
  return l;
}
const SY={st:"off",msg:"",es:null,rm:{d:{},log:{}},base:{},sent:{},lsent:new Set(),ready:false,pushT:null,retryT:null,busy:false,again:false};
const roomUrl=p=>`${CLOUD.url}/rooms/${encodeURIComponent(CLOUD.room)}${p}.json`;
function setSt(st,msg){SY.st=st;SY.msg=msg||{off:"Облако выключено",conn:"Подключение…",sync:"Синхронизация…",ok:"Всё синхронизировано",err:"Ошибка связи"}[st];
  const b=$("#cloudBtn");if(b){b.dataset.st=st;b.title="☁ "+SY.msg}
  const s=$("#cloudSt");if(s){s.dataset.st=st;s.textContent=SY.msg}}
function cloudClose(){clearTimeout(SY.retryT);clearTimeout(SY.pushT);if(SY.es){SY.es.close();SY.es=null}SY.ready=false}
async function cloudConnect(){
  cloudClose();
  if(!CLOUD||!CLOUD.url||!CLOUD.room){setSt("off");return}
  let saved;try{saved=await IDB.read("cloud")}catch(e){logErr("Облако: чтение основы",e);setSt("err","Не читается хранилище браузера — повторю");SY.retryT=setTimeout(cloudConnect,15000);return}
  SY.base=saved&&saved.room===CLOUD.room&&saved.base?saved.base:{};
  SY.sent={};SY.lsent=new Set();SY.rm={d:{},log:{}};
  setSt("conn");
  let es;try{es=new EventSource(roomUrl(""))}catch(e){setSt("err","Неверный адрес базы");return}
  SY.es=es;
  es.addEventListener("put",e=>onCloudEv(e,false));
  es.addEventListener("patch",e=>onCloudEv(e,true));
  const deny=()=>{cloudClose();setSt("err","Нет доступа к базе — проверьте правила (Rules)")};
  es.addEventListener("cancel",deny);es.addEventListener("auth_revoked",deny);
  es.onerror=()=>{if(SY.es!==es)return;SY.ready=false;
    if(es.readyState===2){setSt("err",navigator.onLine===false?"Нет интернета — переподключусь":"Не удаётся подключиться — переподключусь");clearTimeout(SY.retryT);SY.retryT=setTimeout(cloudConnect,15000)}
    else setSt("conn","Переподключение…")};
}
function setPath(root,segs,val){let o=root;for(let i=0;i<segs.length-1;i++){if(!isObj(o[segs[i]])){if(val===null)return;o[segs[i]]={}}o=o[segs[i]]}
  const k=segs[segs.length-1];if(val===null)delete o[k];else o[k]=val}
function onCloudEv(e,patch){
  let m;try{m=JSON.parse(e.data)}catch(x){return}if(!m)return;
  const segs=String(m.path||"/").split("/").filter(Boolean);
  if(!segs.length&&!patch){const d=isObj(m.data)?m.data:{};SY.rm={d:isObj(d.d)?d.d:{},log:isObj(d.log)?d.log:{}};cloudSnapshot();return}
  const subs=patch?Object.keys(m.data||{}).map(k=>segs.concat(k.split("/").filter(Boolean))):[segs];
  if(patch){for(const k in m.data||{})setPath(SY.rm,segs.concat(k.split("/").filter(Boolean)),m.data[k])}else setPath(SY.rm,segs,m.data);
  if(!isObj(SY.rm.d))SY.rm.d={};if(!isObj(SY.rm.log))SY.rm.log={};
  if(!SY.ready)return;
  let ids=new Set(),all=false,lg=false;
  for(const s of subs){if(!s.length||(s[0]==="d"&&!s[1]))all=true;else if(s[0]==="d")ids.add(s[1]);else if(s[0]==="log")lg=true}
  cloudReconcile(all?null:ids,lg);
}
function applyDoc(id,j){
  if(id.startsWith("z_")){const d=id.slice(2),e=j===undefined?[]:JSON.parse(j).e;DB.quizLog=(DB.quizLog||[]).filter(x=>qzDay(x.t)!==d).concat(e).sort(qzOrd);return}
  if(id==="meta"){if(j===undefined)return;const o=JSON.parse(j);qzImport(o.quizLog);for(const k of Object.keys(DB))if(!META_SKIP.has(k)&&!(k in o))delete DB[k];for(const k in o)if(!META_SKIP.has(k))DB[k]=o[k];return}
  const idx=DB.items.findIndex(it=>docOf(it)===id);
  if(j===undefined){if(idx>=0)DB.items.splice(idx,1);return}
  const o=itemIn(JSON.parse(j));
  if(idx>=0){const it=DB.items[idx];for(const k of Object.keys(it))delete it[k];Object.assign(it,o)}else DB.items.push(o);
}
function reconLog(replace){
  if(replace)DB.log=[];
  const have=new Set(DB.log.map(lkey));let add=0;
  for(const[k,v]of Object.entries(SY.rm.log||{})){if(!v||typeof v.j!=="string"||have.has(k))continue;try{DB.log.push(JSON.parse(v.j));have.add(k);add++}catch(e){logErr("Облако: запись журнала",e,1)}}
  if(add)DB.log.sort((a,b)=>a.t<b.t?-1:1);return add;
}
function cloudReconcile(ids,lg){
  {const r=SY.rm.d.meta;if(r&&typeof r.j==="string"&&r.j!==SY.base.meta&&r.j.includes('"quizLog"')&&docOk("meta",r.j))qzImport(JSON.parse(r.j).quizLog)}
  const L=localDocs(),R={},bad=new Set();for(const k in SY.rm.d){const r=SY.rm.d[k];if(!r||typeof r.j!=="string")continue;if(r.j===L[k]||r.j===SY.base[k]||docOk(k,r.j))R[k]=r;else bad.add(k)}
  const all=ids||new Set([...Object.keys(L),...Object.keys(R),...Object.keys(SY.base)]);
  /* копия сайта до 22.12.2026 не знает документов z_ и убирает их из облака, а ответы кладёт в мету: это не удаление, оставляем свои и возвращаем в облако */
  const oldMeta=String(SY.rm.d.meta&&SY.rm.d.meta.j||"").includes('"quizLog"');let zBack=0;
  let ch=0;const who=new Set(),names=[];
  for(const id of all){
    if(bad.has(id)){delete SY.base[id];continue}
    const r=R[id],rj=r?r.j:undefined,l=L[id],b=SY.base[id];
    if(id in SY.sent){ // ждём эха своей записи
      if(r&&r.by===DEV){if(rj===SY.sent[id]){SY.base[id]=rj;delete SY.sent[id]}continue}
      if(!r&&SY.sent[id]===null){delete SY.base[id];delete SY.sent[id];continue}
    }
    if(rj===l){if(rj===undefined)delete SY.base[id];else SY.base[id]=rj;continue}
    if(oldMeta&&rj===undefined&&id.startsWith("z_")){delete SY.base[id];zBack++;continue}
    let nj;
    if(l===b)nj=rj;                                   // у нас не менялось — берём облачное
    else if(rj===undefined){delete SY.base[id];continue}  // в облаке нет/удалили, а у нас правки — оставляем наше
    else if(l===undefined)nj=rj===b?undefined:rj;       // мы удалили; если там правили — возвращаем
    else nj=sj(merge3(b!==undefined?JSON.parse(b):undefined,JSON.parse(l),JSON.parse(rj)));
    if(nj===undefined&&l===undefined){SY.base[id]=rj;continue}
    applyDoc(id,nj);if(rj===undefined)delete SY.base[id];else SY.base[id]=rj;ch++;
    if(id.startsWith("z_"))continue;
    if(r&&r.by!==DEV){who.add(r.who||"");if(id!=="meta"){try{names.push(JSON.parse(rj).title)}catch(e){logErr("Облако: чтение названия",e,1)}}}
    else if(!r&&b!==undefined&&id!=="meta")who.add("");
  }
  const la=lg||!ids?reconLog():0;
  if(ch||la)cloudApplied(who,names);else save();
  if(zBack)cloudPush();
}
function cloudApplied(who,names){
  save();rerenderSoft();
  if(who.size&&SY.toastOk!==false){const w=[...who].filter(Boolean);const n=names.filter(Boolean);
    toast(`☁ ${w.length?w.join(", "):"Обновление"}: ${n.length?`«${n[0]}»${n.length>1?` и ещё ${n.length-1}`:""}`:"данные обновлены"}`)}
}
function rerenderSoft(){const a=document.activeElement;if(a&&a.matches&&a.matches("#view input,#view textarea,#view select")){clearTimeout(rerenderSoft.t);rerenderSoft.t=setTimeout(rerenderSoft,1500);return}render()}
function cloudSnapshot(){
  SY.sent={};SY.lsent=new Set();
  const remote=Object.keys(SY.rm.d).length>0,fresh=!Object.keys(SY.base).length;
  if(fresh&&remote){ // первое подключение к существующей базе — берём облачную версию целиком
    IDB.set("db.beforeCloud",DB);
    const R={};for(const k in SY.rm.d){const r=SY.rm.d[k];if(r&&typeof r.j==="string"&&docOk(k,r.j))R[k]=r}
    DB.quizLog=[];if(R.meta&&typeof R.meta.j==="string")applyDoc("meta",R.meta.j);
    DB.items=[];for(const k in R){if(k==="meta"||!R[k]||typeof R[k].j!=="string")continue;applyDoc(k,R[k].j)}
    for(const k in R)if(R[k]&&typeof R[k].j==="string")SY.base[k]=R[k].j;
    reconLog(true);DB=normalize(DB);
    SY.ready=true;setSt("ok");save();render();toast("☁ Подключено: загружены общие оценки");return;
  }
  SY.ready=true;setSt("ok");
  SY.toastOk=!fresh;cloudReconcile(null,true);SY.toastOk=true;
  cloudPush();
}
function cloudPush(){if(!SY.ready)return;clearTimeout(SY.pushT);SY.pushT=setTimeout(doCloudPush,400)}
async function cloudReq(method,p,body){
  const r=await fetch(roomUrl(p),{method,body:body===undefined?undefined:JSON.stringify(body)});
  if(!r.ok){let t="";try{t=(await r.json()).error||""}catch(e){logErr("Облако: текст ошибки",e,1)}throw new Error(r.status===401||/permission/i.test(t)?"нет доступа (правила базы)":`HTTP ${r.status} ${t}`)}
  return r.json();
}
async function doCloudPush(){
  if(!SY.ready||!CLOUD)return;if(SY.busy){SY.again=true;return}
  const L=localDocs(),upd={},now=Date.now();let n=0;
  for(const id in L)if(L[id]!==SY.base[id]&&L[id]!==SY.sent[id]){upd[id]={j:L[id],t:now,by:DEV,who:CLOUD.who||""};n++}
  for(const id in SY.base)if(!(id in L)&&SY.sent[id]!==null){upd[id]=null;n++}
  const lu={};for(const e of DB.log){const k=lkey(e);if(!SY.rm.log[k]&&!SY.lsent.has(k))lu[k]={j:sj(e)}}
  const ln=Object.keys(lu).length;
  if(!n&&!ln){if(SY.st!=="ok")setSt("ok");return}
  SY.busy=true;setSt("sync");
  for(const id in upd)SY.sent[id]=upd[id]?upd[id].j:null;
  Object.keys(lu).forEach(k=>SY.lsent.add(k));
  try{
    if(n)await cloudReq("PATCH","/d",upd);
    if(ln)await cloudReq("PATCH","/log",lu);
    setSt("ok");
  }catch(e){
    for(const id in upd)if(SY.sent[id]===(upd[id]?upd[id].j:null))delete SY.sent[id];
    Object.keys(lu).forEach(k=>SY.lsent.delete(k));
    logErr("Облако: отправка",e);setSt("err","Не отправилось ("+e.message+") — повторю");clearTimeout(SY.retryT);SY.retryT=setTimeout(()=>{if(SY.es&&SY.ready)doCloudPush()},10000);
  }finally{SY.busy=false;if(SY.again){SY.again=false;cloudPush()}}
}
/* ключ комнаты стоит после # — эта часть адреса не уходит на сервер и не попадает в логи хостинга; старые ссылки ?db=…&room=… тоже работают */
function inviteLink(){const u=new URL(location.href);u.search="";u.hash="join?"+new URLSearchParams({db:CLOUD.url.replace(/^https:\/\//,""),room:CLOUD.room});return u.toString()}
function parseInvite(s){try{const u=new URL(s,location.href);const P=u.hash.startsWith("#join?")?new URLSearchParams(u.hash.slice(6)):u.searchParams;const db=P.get("db"),room=P.get("room");if(!db||!room)return null;const url=normDbUrl(db);return url&&room.length>=16?{url,room}:null}catch(e){return null}}
function joinCloud(inv,ask){
  if(CLOUD&&CLOUD.url===inv.url&&CLOUD.room===inv.room){toast("☁ Уже подключено к этой базе");return false}
  if(ask&&!confirm("Подключиться к общим «Лисьим оценкам»?\n\nОценки будут синхронизироваться через облако. Данные в этом браузере заменятся общими (резервная копия останется внутри браузера)."))return false;
  CLOUD={url:inv.url,room:inv.room,who:(CLOUD&&CLOUD.who)||UI.me||""};saveCloudCfg();SY.base={};cloudConnect();return true;
}
async function createCloud(rawUrl){
  const url=normDbUrl(rawUrl);if(!url){toast("Вставьте адрес базы Firebase");return}
  if(!isFbHost(url)&&!confirm("Адрес не похож на Firebase Realtime Database (…firebasedatabase.app или …firebaseio.com). Всё равно попробовать?"))return;
  const room=rid(24);
  try{const r=await fetch(`${url}/rooms/${room}.json`);if(r.status===401||r.status===403)throw new Error("доступ запрещён — вставьте правила из инструкции");if(!r.ok)throw new Error("HTTP "+r.status)}
  catch(e){toast("☁ Не получилось: "+(e.message==="Failed to fetch"?"база недоступна, проверьте адрес":e.message));return}
  CLOUD={url,room,who:(CLOUD&&CLOUD.who)||UI.me||""};saveCloudCfg();SY.base={};
  await cloudConnect();render();toast("☁ База создана — теперь отправьте ссылку");
}
/* ============ приложение (PWA) ============ */
const PWA={deferred:null,
  standalone:()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true,
  ios:/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1),
  web:/^https?:$/.test(location.protocol)};
if(PWA.web){
  if(!document.querySelector('link[rel="manifest"]')){const l=document.createElement("link");l.rel="manifest";l.href="manifest.webmanifest";document.head.appendChild(l)}
  if("serviceWorker" in navigator)addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(e=>logErr("Офлайн-режим (sw.js)",e,1)));
}
addEventListener("beforeinstallprompt",e=>{e.preventDefault();PWA.deferred=e;if(UI.tab==="data")render()});
addEventListener("appinstalled",()=>{PWA.deferred=null;toast("Приложение «Лисьи Оценки» установлено 🦊");if(UI.tab==="data")render()});
async function pwaInstall(){
  if(PWA.deferred){PWA.deferred.prompt();try{await PWA.deferred.userChoice}catch(e){logErr("Установка приложения",e,1)}PWA.deferred=null;if(UI.tab==="data")render();return}
  if(PWA.ios)toast("В Safari: «Поделиться» ⬆ → «На экран „Домой“»");
}
function pwaPanel(){
  let body;
  if(PWA.standalone())body=`<p>Сайт открыт как приложение ✓</p>`;
  else if(PWA.deferred)body=`<p>Иконка с лисой появится на главном экране, сайт будет открываться без адресной строки.</p><div class="row"><button class="btn pri" id="pwaInstall">📲 Установить</button></div>`;
  else if(PWA.ios&&PWA.web)body=`<p>В Safari нажмите «Поделиться» ⬆, затем «На экран „Домой“» — появится иконка с лисой.</p>`;
  else if(PWA.web)body=`<p>Откройте сайт в Chrome, Edge или Samsung Internet и выберите в меню браузера «Установить приложение» или «Добавить на главный экран».</p>`;
  else body=`<p>Установка доступна, когда сайт открыт по адресу http(s)://, а рядом с ним лежат файлы manifest.webmanifest, sw.js и папка icons.</p>`;
  return `<div class="panel" id="pwaP"><h3>Приложение</h3>${body}</div>`;
}
function cloudPanel(){
  const RULES=`{
  "rules": {
    "rooms": {
      "$room": {
        ".read": "$room.length >= 20",
        ".write": "$room.length >= 20"
      }
    }
  }
}`;
  const guide=`<details class="cdet"><summary>Как завести бесплатную базу (≈5 минут, один раз)</summary><ol>
    <li>Откройте <a href="https://console.firebase.google.com/" target="_blank" rel="noopener">console.firebase.google.com</a> → <b>Create a project</b> (Analytics можно выключить).</li>
    <li>Слева <b>Build → Realtime Database → Create Database</b>, регион <b>europe-west1</b>, режим <b>locked</b>.</li>
    <li>Вкладка <b>Rules</b> → замените всё на текст ниже → <b>Publish</b>.</li>
    <li>Скопируйте адрес базы со вкладки <b>Data</b> (вида <code>https://…firebasedatabase.app</code>) и вставьте сюда.</li></ol>
    <div class="cpre"><pre>${esc(RULES)}</pre><button class="btn sm" id="cloudRules">Копировать правила</button></div>
    <p class="dim" style="font-size:12.5px">Чужие не увидят базу без ссылки: в ней длинный случайный ключ комнаты. Но всякий, у кого есть ссылка, может менять оценки — не публикуйте её.</p></details>`;
  if(!CLOUD||!CLOUD.room)return `<div class="panel cloudp" id="cloudP"><h3>☁ Облачные оценки</h3>
    <p>Общая база на двоих: вы отправляете ссылку, второй человек открывает её и ставит оценки — у вас они появляются сразу, без экспорта файлов. Синхронизируются записи, оценки (и по сезонам), планы, теги, каталог и журнал оценок. Встроенные постеры остаются в файле.</p>
    ${guide}
    <div class="row" style="margin-top:10px"><input class="inp" id="cloudUrl" placeholder="https://….firebasedatabase.app" style="flex:1;min-width:200px"><button class="btn pri" id="cloudCreate">Создать общую базу</button></div>
    <div class="row" style="margin-top:8px"><input class="inp" id="cloudLink" placeholder="…или вставьте ссылку-приглашение" style="flex:1;min-width:200px"><button class="btn" id="cloudJoin">Подключиться</button></div></div>`;
  let host="";try{host=new URL(CLOUD.url).host}catch(e){logErr("Облако: адрес базы",e,1)}
  return `<div class="panel cloudp" id="cloudP"><h3>☁ Облачные оценки</h3>
    <div class="cstat"><span class="cst" id="cloudSt" data-st="${SY.st}">${esc(SY.msg)}</span><span class="dim">${esc(host)} · комната ${esc(CLOUD.room.slice(0,4))}…</span></div>
    <p>Отправьте ссылку второму человеку — откроет, подтвердит, и вы будете видеть оценки друг друга сразу.</p>
    <div class="row"><button class="btn pri" id="cloudCopy">📋 Скопировать ссылку</button><button class="btn" id="cloudNow">⟳ Переподключить</button><button class="btn ghost" id="cloudOff">Отключить</button></div>
    <div class="row" style="margin-top:10px"><span class="dim" style="font-size:13px">Я в этой базе —</span>
      <select class="inp" id="cloudWho" style="flex:0 1 auto;min-width:120px"><option value="">не указано</option>${DB.raters.map(r=>`<option${CLOUD.who===r?" selected":""}>${esc(r)}</option>`).join("")}</select>
      <span class="dim" style="font-size:12.5px">имя видно второму в уведомлениях</span></div></div>`;
}
function bindCloud(v){
  $("#cloudCreate",v)?.addEventListener("click",()=>createCloud($("#cloudUrl",v).value));
  $("#cloudJoin",v)?.addEventListener("click",()=>{const inv=parseInvite($("#cloudLink",v).value.trim());if(!inv){toast("Это не похоже на ссылку-приглашение");return}if(joinCloud(inv,true))render()});
  $("#cloudRules",v)?.addEventListener("click",()=>copyText($(".cpre pre",v).textContent,"Правила скопированы"));
  $("#cloudCopy",v)?.addEventListener("click",()=>copyText(inviteLink(),"Ссылка скопирована — отправьте её"));
  $("#cloudNow",v)?.addEventListener("click",()=>{cloudConnect()});
  $("#cloudOff",v)?.addEventListener("click",()=>{if(!confirm("Отключить облако в этом браузере? Данные останутся здесь, облачная копия тоже не пострадает."))return;cloudClose();CLOUD=null;saveCloudCfg();setSt("off");render()});
  $("#cloudWho",v)?.addEventListener("change",e=>{setMe(e.target.value);toast("Сохранено")});
}
async function copyText(t,ok){try{await navigator.clipboard.writeText(t);toast(ok)}catch(e){prompt("Скопируйте:",t)}}

/* ============ версия базы и миграции ============
   db.schema — номер версии. Каждая миграция приводит базу от версии N к N+1.
   Новая миграция = новая функция в конце списка; SCHEMA считается сам. */
const POSTER_SIG=s=>String(s).length+":"+hashStr(s);   /* отпечаток картинки: узнаём «родной» постер без хранения самой картинки */
const MIGRATIONS=[
  /* 0→1: поля, появившиеся позже, приводим к одному виду */
  db=>{const ST=["watched","planned","watching","proposed"];
    for(const i of db.items){
      if(!ST.includes(i.status))i.status="watched";
      for(const f of["seenBy","noSeen"]){if(i[f]&&typeof i[f]==="object"&&!Array.isArray(i[f])){if(!Object.keys(i[f]).length)delete i[f]}else delete i[f]}
    }},
  /* 1→2: постеры-картинки внутри записей заменяем ссылками на файлы (база и облако становятся легче) */
  db=>{if(!TMDB_OK)throw new Error("нет данных TMDB, повторим при следующем запуске");
    for(const i of db.items){
      const t=TMDB[i.id];
      if(t&&typeof t.poster==="string"&&/^posters\//.test(t.poster)&&typeof i.poster==="string"&&i.poster.startsWith("data:")&&t.posterSig&&POSTER_SIG(i.poster)===t.posterSig)i.poster=t.poster;
    }},
  /* 2→3: типы, которые создаёт каталог, должны быть в списке типов */
  db=>{for(const t of["Аниме","Дорама"])if(!db.types.includes(t))db.types.push(t)},
];
const SCHEMA=MIGRATIONS.length;
function migrate(db){
  let v=+db.schema||0;if(v>=SCHEMA){return 0}
  const from=v;
  for(;v<SCHEMA;v++){
    try{MIGRATIONS[v](db)}catch(e){logErr("Миграция базы "+v+"→"+(v+1),e);break}
  }
  db.schema=v;
  if(v>from)logErr("Миграция базы "+from+"→"+v,"база обновлена до версии "+v,1);
  return v-from;
}
function normalize(db){
  db.raters=db.raters&&db.raters.length?db.raters:["Дима","Женя"];
  db.types=db.types&&db.types.length?db.types:clone(SEED.types);
  db.items=(db.items||[]).map(i=>{
    i.id=i.id||uid("i");i.genres=i.genres||[];i.tags=i.tags||[];i.ratings=i.ratings||{};i.status=i.status||"watched";
    i.kind=i.kind||(SERIES_TYPES.includes(i.type)?"series":"movie");
    if(i.kind==="series")i.seasons=(i.seasons||[]).map(s=>({n:+s.n,ratings:s.ratings||{},order:s.order??null,watchedAt:s.watchedAt||null})).sort((a,b)=>a.n-b.n);
    return i});
  for(const i of db.items){
    if(i.notes!==undefined){const o={};if(isObj(i.notes))for(const n in i.notes){const x=i.notes[n];if(x&&typeof x.t==="string"&&x.t.trim())o[n]={t:x.t.slice(0,2000),at:typeof x.at==="string"?x.at:null}}if(Object.keys(o).length)i.notes=o;else delete i.notes}
    if(i.er!==undefined){const o={};if(isObj(i.er))for(const n in i.er){if(!isObj(i.er[n]))continue;const q={};for(const k in i.er[n])if(/^(a\d+|\d+:\d+)$/.test(k)&&isNum(i.er[n][k])&&i.er[n][k]>=0&&i.er[n][k]<=5)q[k]=i.er[n][k];if(Object.keys(q).length)o[n]=q}if(Object.keys(o).length)i.er=o;else delete i.er}
    if(i.sm!==undefined&&i.sm!=="avg")delete i.sm;
    if(i.sp!==undefined){const o={};if(isObj(i.sp))for(const k in i.sp)if(/^a?\d{1,3}$/.test(k)&&typeof i.sp[k]==="string"&&/^(https?:|data:image\/|posters\/)/.test(i.sp[k]))o[k]=i.sp[k];if(Object.keys(o).length)i.sp=o;else delete i.sp}
    if(i.want!==undefined&&(!isObj(i.want)||!Object.keys(i.want).length))delete i.want}
  db.catalog=db.catalog||[];
  { /* id попадают в разметку: из чужого файла туда мог бы попасть код */
    const fx=v=>String(v).replace(/[<>"'&`\s]/g,"_"),nz=(o,ks)=>{for(const k of ks)if(typeof o[k]==="string"&&/[<>"'&`]/.test(o[k]))o[k]=null};
    for(const i of db.items){if(typeof i.id!=="string"||BAD_ID.test(i.id))i.id=fx(i.id);nz(i,["year","order","seasonsTotal","episodes","totalDuration"])}
    for(const c of db.catalog){if(typeof c.id!=="string"||BAD_ID.test(c.id))c.id=fx(c.id);nz(c,["num","year"]);if(c.link&&c.link.itemId!=null&&(typeof c.link.itemId!=="string"||BAD_ID.test(c.link.itemId)))c.link.itemId=fx(c.link.itemId)}
  }
  db.favActors=Array.isArray(db.favActors)?db.favActors.filter(f=>f&&isNum(+f.id)).map(f=>{const o={id:+f.id,n:String(f.n||""),p:String(f.p||"")};if(f.d==="d"||f.d==="w")o.d=f.d;if(Array.isArray(f.by)){const by=db.raters.filter(r=>f.by.includes(r));if(by.length)o.by=by}return o}):[];if(!db.favActors.length)delete db.favActors;
  db.collections=db.collections||[];
  db.log=Array.isArray(db.log)?db.log:[];
  if(db.boxBets!==undefined){db.boxBets=(Array.isArray(db.boxBets)?db.boxBets:[]).filter(b=>b&&/^rl\d+$/.test(b.id)&&isObj(b.by));if(!db.boxBets.length)delete db.boxBets}
  if(!db.opAdded){if(!db.items.some(i=>i.id==="op1"||normT(i.title)===normT("Ван Пис")))db.items.push(onePieceItem());db.opAdded=1}
  {const op=db.items.find(i=>i.id==="op1");if(op&&!op.tmdb)op.tmdb={type:"tv",id:37854}}
  db.version=1;
  if(migrate(db))setTimeout(()=>{try{save()}catch(e){}},400);
  return db;
}

/* ============ scoring ============ */
/* ---- оценка вслепую: чужая оценка скрыта, пока человек за этим устройством не поставил свою ----
   HID — объекты чужих оценок, которые сейчас прятать; сами данные при этом не меняются. */
let HID=new WeakSet();const REVEAL=new Set();
const blindOn=()=>UI.blind!==false&&DB.raters.length>1&&!!propMe();
const vis=r=>r&&HID.has(r)?undefined:r;
function blindScan(){
  HID=new WeakSet();if(!DB||!blindOn())return;const me=propMe();
  for(const it of DB.items){if(REVEAL.has(it.id)||!watchedByHas(it,me))continue;
    const mine=it.er&&it.er[me]?new Set(Object.keys(it.er[me]).map(k=>epSegOf(it,k))):null;
    for(const [sn,rs] of[[null,it.ratings],...(it.seasons||[]).map(s=>[s.n,s.ratings])]){if(!rs||isNum(rawScore(rs[me]))||mine&&sn!=null&&mine.has(sn))continue;for(const n of DB.raters)if(n!==me&&isNum(rawScore(rs[n])))HID.add(rs[n])}}
}
/* чьи оценки сейчас скрыты: season — номер, null — целиком, undefined — где угодно */
function hidWho(it,season){
  const S=season===undefined?[it.ratings,...(it.seasons||[]).map(s=>s.ratings)]:[season==null?it.ratings:((it.seasons||[]).find(s=>s.n===season)||{}).ratings];
  return DB.raters.filter(n=>S.some(rs=>rs&&rs[n]&&HID.has(rs[n])));
}
const LOCK='<i class="ico ico-lock"></i>';
const lockTip=w=>`${w.join(" и ")} — оценка уже есть. Откроется, когда поставите свою`;
/* значок оценки для карточки: замок, если показать нечего только из-за «вслепую» */
function scCard(e,v,cls=""){if(isNum(v))return scBadge(v,cls);const w=hidWho(e.it,e.season==null?undefined:e.season);return w.length?`<span class="sc lk ${cls}" title="${esc(lockTip(w))}">${LOCK}</span>`:scBadge(v,cls)}
function rawScore(r){if(!r)return null;const a=avg(CATS.map(c=>r[c.k]));return a!=null?a:(isNum(r.ov)?r.ov:null)}
function personScore(r){return r&&HID.has(r)?null:rawScore(r)}
function overallOf(ratings){if(!ratings)return null;return avg(DB.raters.map(n=>personScore(ratings[n])))}
function hasRatings(r){return r&&DB.raters.some(n=>isNum(rawScore(r[n])))}
function hasVisible(r){return !!r&&DB.raters.some(n=>isNum(personScore(r[n])))}
/* ---- оценки по сериям ----
   it.er={имя:{"сезон:серия"|"aСКВОЗНОЙ_НОМЕР":балл}}. У арок ключ — сквозной номер: он не сдвинется, если границы арок поправят.
   Сезон без своей оценки берёт среднее по сериям; итог — среднее по сезонам либо своя оценка (it.sm==="avg" — всегда среднее). */
const epKey=(it,n,x)=>isArc(it)?"a"+x.abs:n+":"+x.k;
const epSegOf=(it,k)=>{if(k[0]!=="a")return parseInt(k,10);const e=+k.slice(1),a=(it.arcs||[]).find(a=>e>=a.from&&(!a.to||e<=a.to));return a?a.n:null};
/* чужая оценка серии скрыта, пока своей нет */
const epLocked=(it,k,n)=>{const me=blindOn()&&!REVEAL.has(it.id)?propMe():null;return !!me&&n!==me&&watchedByHas(it,me)&&isNum(it.er&&it.er[n]&&it.er[n][k])&&!isNum(it.er[me]&&it.er[me][k])};
const epVal=(it,k,n)=>{const v=it.er&&it.er[n]&&it.er[n][k];return isNum(v)&&!epLocked(it,k,n)?v:null};
/* {сезон:{имя:{a — среднее, c — сколько серий}}} */
function epSums(it){
  const o={};if(!it.er)return o;
  for(const n of DB.raters)for(const k in it.er[n]||{}){const v=epVal(it,k,n);if(v==null)continue;const s=epSegOf(it,k);if(s==null)continue;const q=(o[s]=o[s]||{}),z=(q[n]=q[n]||{t:0,c:0});z.t+=v;z.c++;z.a=z.t/z.c}
  return o;
}
/* сезоны и арки с действующими оценками: своя, а где её нет — среднее по сериям */
function effSegs(it){
  const own=(it.seasons||[]).filter(s=>hasRatings(s.ratings));if(!it.er)return own;
  const E=epSums(it),S=new Map((it.seasons||[]).map(s=>[s.n,s]));
  return[...new Set([...own.map(s=>s.n),...Object.keys(E).map(Number)])].sort((a,b)=>a-b).map(n=>{
    const s=S.get(n),r={...(s&&s.ratings)};
    for(const p of DB.raters)if(!isNum(rawScore(r[p]))&&E[n]&&E[n][p])r[p]={ov:E[n][p].a,auto:E[n][p].c};
    return{...(s||{n,order:null,watchedAt:null}),ratings:r,real:!!s};
  });
}
function seasonsRated(it){return it.er?effSegs(it).filter(s=>s.real):(it.seasons||[]).filter(s=>hasRatings(s.ratings))}
const useAvg=it=>it.kind==="series"&&(!hasVisible(it.ratings)||it.sm==="avg"&&effSegs(it).length>0);
/* итог: своя оценка «целиком» или среднее по сезонам и аркам */
function itemScore(it,rater){
  if(useAvg(it)){
    const ss=effSegs(it);if(!ss.length)return null;
    return avg(ss.map(s=>rater?personScore(s.ratings[rater]):overallOf(s.ratings)));
  }
  return rater?personScore(it.ratings[rater]):overallOf(it.ratings);
}
function itemCats(it,rater){ // average per category
  let srcs=[];
  if(useAvg(it))srcs=effSegs(it).map(s=>s.ratings);else srcs=[it.ratings];
  const o={};for(const c of CATS){o[c.k]=avg(srcs.flatMap(r=>(rater?[rater]:DB.raters).map(n=>vis(r[n])?.[c.k])))}return o;
}
function totalMinutes(it){
  if(it.kind!=="series")return isNum(it.duration)?it.duration:parseDurAvg(it.duration);
  if(isNum(it.totalDuration))return it.totalDuration;
  const ed=parseDurAvg(it.episodeDuration);if(ed&&isNum(it.episodes))return ed*it.episodes;return null;
}
function watchedMinutes(it){
  if(it.status==="watching"){const ed=parseDurAvg(it.episodeDuration),dn=epsDone(it);return ed&&dn?ed*dn:0}
  if(it.status!=="watched")return 0;
  const t=totalMinutes(it);if(!t)return 0;
  if(it.kind==="series"&&it.seasonsTotal&&it.seasons?.length&&!hasRatings(it.ratings)){return t*Math.min(1,seasonsRated(it).length/it.seasonsTotal)}
  return t;
}
/* ---- прогресс просмотра ---- */
function seasonEps(it,n){const a=it.seasonEpisodes;if(Array.isArray(a)&&a.length)return isNum(a[n-1])&&a[n-1]>0?a[n-1]:null;if(isNum(it.episodes)&&isNum(it.seasonsTotal)&&it.seasonsTotal>0)return Math.round(it.episodes/it.seasonsTotal);return null}
function totalEps(it){if(isNum(it.episodes))return it.episodes;const a=it.seasonEpisodes;if(Array.isArray(a)&&a.length&&(a.every(isNum)||isArc(it)))return a.filter(isNum).reduce((x,y)=>x+y,0);return null}
function absEp(it){const p=it.progress;if(!p||p.season==null)return p?p.episode||0:null;const a=arcOf(it,p.season);return a?a.from-1+(p.episode||0):null}
function epsDone(it){const p=it.progress;if(!p)return null;if(p.season==null)return p.episode||0;let n=0;for(let k=1;k<p.season;k++){const e=seasonEps(it,k);if(e==null)return null;n+=e}return n+(p.episode||0)}
function progPct(it){const d=epsDone(it),t=totalEps(it);if(d==null||!t)return null;return Math.max(0,Math.min(1,d/t))}
function progLabel(it,short){const p=it.progress;if(!p)return"";
  if(p.season==null){const t=totalEps(it),e=p.episode||0;return short?`${e}${t?"/"+t:""} сер.`:`${e}${t?" из "+t:""} ${plural(t||e,"серия","серии","серий")}`}
  const e=seasonEps(it,p.season);
  if(isArc(it)){const ab=absEp(it);return short?`${segName(it,p.season)} · эп. ${ab||0}`:`Арка «${segName(it,p.season)}» · серия ${p.episode||0}${e?" из "+e:""} · эпизод ${ab||0}`}
  return short?`S${p.season} · E${p.episode||0}${e?"/"+e:""}`:`Сезон ${p.season} · серия ${p.episode||0}${e?" из "+e:""}`}
function contList(withFrozen){
  const out=[];
  for(const it of DB.items){
    if(it.kind!=="series")continue;
    if(it.frozen&&!withFrozen)continue;
    if(it.status==="watching")out.push({it,kind:"w"});
    else if(it.status==="watched"&&it.seasonsTotal){const mx=Math.max(0,...(it.seasons||[]).map(s=>s.n));if(mx&&mx<it.seasonsTotal)out.push({it,kind:"n",next:mx+1})}
  }
  return out.sort((a,b)=>(a.kind===b.kind?0:a.kind==="w"?-1:1)||(b.it.progressAt||0)-(a.it.progressAt||0));
}
function frozenList(){return contList(true).filter(x=>x.it.frozen).sort((a,b)=>(b.it.frozenAt||0)-(a.it.frozenAt||0))}
function canFreeze(it){return contList(true).some(x=>x.it===it)}
function frozenHTML(F){
  if(!F.length)return"";
  return `<details class="frz"${UI.frzOpen?" open":""}><summary title="Эти сериалы не показываются в «Продолжить просмотр»"><i class="ico ico-snow frz-ic"></i> Заморожено <span class="frz-n">${F.length}</span></summary>
    <div class="frz-row">${F.map(({it,kind,next})=>`<div class="frz-c" data-open="${it.id}"><div class="mini">${posterHTML(segIt(it,kind==="n"?next:segNow(it)),false)}</div><div class="frz-t"><b>${esc(it.title)}</b><small>${kind==="w"?esc(progLabel(it,true)||"в процессе"):isArc(it)?"следующая арка не начата":`ждёт сезона ${next}`}${it.frozenAt?` · с ${fmtAt(new Date(it.frozenAt).toISOString(),false)}`:""}</small></div><button class="btn sm" data-unfreeze="${it.id}" title="Вернуть в «Продолжить просмотр»">Разморозить</button></div>`).join("")}</div>
  </details>`;
}
function contHTML(){
  const L=contList(),F=frozenList();if(!L.length&&!F.length)return"";
  if(!L.length)return `<section class="cont">${frozenHTML(F)}</section>`;
  return `<section class="cont"><div class="cont-h"><h3>Продолжить просмотр</h3><span class="nb">${L.length}</span></div><div class="cont-row">${L.map(({it,kind,next},i)=>{
    const pc=kind==="w"?progPct(it):null;
    return `<div class="ccard ${kind==="n"?"nx":""}" data-open="${it.id}"><div class="mini">${posterHTML(segIt(it,kind==="n"?next:segNow(it)),false)}</div><div class="cb">
      <div class="ch"><div class="ct" title="${esc(it.title)}">${esc(it.title)}</div><div class="ctools">${kind==="w"?`<button class="ctool" data-prog="${it.id}" title="Изменить прогресс" aria-label="Изменить прогресс"><i class="ico ico-edit"></i></button><button class="ctool" data-finish="${it.id}" title="Досмотрели полностью" aria-label="Досмотрели полностью"><i class="ico ico-check"></i></button>`:""}<button class="ctool" data-freeze="${it.id}" title="Заморозить: пока не продолжаем, убрать из списка" aria-label="Заморозить"><i class="ico ico-snow"></i></button></div></div>
      <div class="cm">${kind==="w"?esc(progLabel(it)):isArc(it)?`Арка «${esc(segName(it,next))}» ещё не начата`:`Сезон ${next} ещё не начат · всего ${it.seasonsTotal}`}</div>${epNextHTML(it)}${epsHint(it)}
      ${kind==="w"?`<div class="prog"><i style="width:${pc!=null?(pc*100).toFixed(1):0}%"></i></div><div class="cm2">${pc!=null?`Просмотрено ${Math.round(pc*100)}%`:"Укажите число серий, чтобы видеть процент"}</div>`:`<div class="prog"><i style="width:${((next-1)/it.seasonsTotal*100).toFixed(1)}%"></i></div>`}
      <div class="cact">${kind==="w"?`<button class="btn sm pri" data-ep="${it.id}">＋1 серия</button>${it.progress?.season!=null?`<button class="btn sm" data-sdone="${it.id}">${segW(it,"done")}</button>`:""}`:`<button class="btn sm pri" data-start="${it.id}" data-sn="${next}">▶ ${isArc(it)?"Начать арку":"Начать сезон "+next}</button>`}</div>
    </div></div>`}).join("")}</div>${frozenHTML(F)}</section>`;
}
function setFrozen(id,on,inDlg){
  const it=itemById(id);if(!it)return;
  if(on){it.frozen=true;it.frozenAt=Date.now()}else{delete it.frozen;delete it.frozenAt}
  commit();
  if(inDlg)openDetail(id,null);
  toast(on?`Заморожено: «${it.title}»`:`Разморожено: «${it.title}»`);
}
function bumpEp(id){
  const it=itemById(id);if(!it)return;delete it.frozen;delete it.frozenAt;
  const p=it.progress||(it.progress={season:it.seasonsTotal?1:null,episode:0});
  p.episode=(p.episode||0)+1;it.progressAt=Date.now();
  if(p.season!=null){const e=seasonEps(it,p.season);if(e&&p.episode>=e){p.episode=e;wlog(it,"e",p.season,e);commit();toast(isArc(it)?`Арка «${segName(it,p.season)}» досмотрена — оцените её`:`Сезон ${p.season} досмотрен — оцените его`);seasonDone(id);return}}
  else{const t=totalEps(it);if(t&&p.episode>=t){p.episode=t;wlog(it,"e",null,t);commit();toast("Все серии просмотрены — поставьте оценку");openRate(id,{finish:true,season:null});return}}
  wlog(it,"e",p.season,p.episode);
  EPL.undo=null;commit();eplSync(it);toast(`${it.title}: ${progLabel(it)}`);
}
function seasonDone(id){
  const it=itemById(id);if(!it)return;const S=it.progress?.season||1;
  openRate(id,{season:S,onSaved:()=>{
    wlog(it,"s",S);
    if(it.seasonsTotal&&S>=it.seasonsTotal){wlog(it,"f");it.status="watched";delete it.progress;it.order=it.order||nextOrder();it.watchedAt=it.watchedAt||todayStr();toast("Сериал досмотрен полностью 🦊")}
    else{it.progress={season:S+1,episode:0};it.progressAt=Date.now()}
  }});
}
function startWatching(id,season){
  const it=itemById(id);if(!it)return;delete it.frozen;delete it.frozenAt;
  it.status="watching";it.progress={season:season!=null?season:(it.seasonsTotal?1:null),episode:0};it.progressAt=Date.now();
  commit();toast("Добавлено в «Продолжить просмотр»");
}
function openProgress(id){
  const it=itemById(id);if(!it)return;dlgKeep();
  const p=it.progress||{season:it.seasonsTotal?1:null,episode:0};
  let bySeason=p.season!=null;
  const html=`<div class="dh"><h2>Прогресс: ${esc(it.title)}</h2><button class="btn icon ghost" data-close>✕</button></div>
  <div class="db">
    <div class="row" style="margin-bottom:14px"><div class="seg" id="pMode"><button data-v="s" class="${bySeason?"on":""}">${isArc(it)?"Арка":"Сезон"} и серия</button><button data-v="e" class="${bySeason?"":"on"}">Только серии</button></div></div>
    <div class="form">
      <div class="f s3" id="pSW"><label>${isArc(it)?"Арка №":"Сезон"}</label><div class="stepper"><button class="btn icon sm" data-st="pS:-1">−</button><input class="inp" id="pS" type="number" min="1" value="${p.season||1}"><button class="btn icon sm" data-st="pS:1">＋</button></div></div>
      <div class="f s3"><label id="pEL">Просмотрено серий</label><div class="stepper"><button class="btn icon sm" data-st="pE:-1">−</button><input class="inp" id="pE" type="number" min="0" value="${p.episode||0}"><button class="btn icon sm" data-st="pE:1">＋</button></div></div>
    </div>
    <p class="dim" id="pInfo" style="font-size:13px;margin:14px 0 0"></p>
  </div>
  <div class="df"><button class="btn danger ghost" id="pStop">Убрать из «Продолжить»</button><div class="sp"></div><button class="btn" data-close>Отмена</button><button class="btn pri" id="pSave">Сохранить</button></div>`;
  const d=showDlg(html);
  const info=()=>{$("#pSW",d).style.display=bySeason?"":"none";$("#pEL",d).textContent=bySeason?"Просмотрено серий в сезоне":"Просмотрено серий всего";
    const tmp={...it,progress:{season:bySeason?(+$("#pS",d).value||1):null,episode:+$("#pE",d).value||0}};
    const e=bySeason?seasonEps(it,tmp.progress.season):totalEps(it),pc=progPct(tmp);
    $("#pInfo",d).textContent=[bySeason&&isArc(it)?`Арка «${segName(it,tmp.progress.season)}» (${segTip(it,tmp.progress.season).split(" · ")[1]||""}).`:"",e?`${bySeason?(isArc(it)?"В арке":"В сезоне"):"Всего"} ${e} ${plural(e,"серия","серии","серий")}.`:"Число серий не указано — его можно добавить в карточке («Серий всего» или «Серий по сезонам»).",pc!=null?`Прогресс: ${Math.round(pc*100)}%.`:""].join(" ")};
  info();
  $("#pMode",d).onclick=e=>{const b=e.target.closest("[data-v]");if(!b)return;bySeason=b.dataset.v==="s";$$("#pMode button",d).forEach(x=>x.classList.toggle("on",x===b));info()};
  d.querySelectorAll("[data-st]").forEach(b=>b.onclick=()=>{const[f,dl]=b.dataset.st.split(":");const inp=$("#"+f,d);inp.value=Math.max(f==="pS"?1:0,(+inp.value||0)+ +dl);info()});
  ["#pS","#pE"].forEach(q=>$(q,d).addEventListener("input",info));
  $("#pSave",d).onclick=()=>{const old=it.progress||{season:null,episode:0};it.status="watching";it.progress={season:bySeason?(+$("#pS",d).value||1):null,episode:Math.max(0,+$("#pE",d).value||0)};it.progressAt=Date.now();
    if((old.season??null)===(it.progress.season??null)&&it.progress.episode>(old.episode||0))for(let e=(old.episode||0)+1;e<=it.progress.episode&&e<=(old.episode||0)+40;e++)wlog(it,"e",it.progress.season,e);closeDlg();commit();toast("Прогресс сохранён")};
  $("#pStop",d).onclick=()=>{delete it.progress;it.status=hasRatings(it.ratings)||seasonsRated(it).length?"watched":"planned";closeDlg();commit();toast(it.status==="watched"?"Перенесено в просмотренное":"Возвращено в планы")};
}
function comicsMap(){const m={};for(const c of DB.catalog){if(c.link?.itemId){(m[c.link.itemId]=m[c.link.itemId]||[]).push(c)}}return m}
/* проекты из каталога, которых нет в базе: для них тоже можно показать состав (блок «Актёры» в предпросмотре) */
const CATIT=new Map();
function itemById(id){return DB.items.find(i=>i.id===id)||CATIT.get(id)}
function catAsItem(x){
  const id="cat:"+x.k;let it=CATIT.get(id);
  if(!it){it={id,title:x.title,kind:x.t==="tv"?"series":"film",type:catType(x),year:+x.y||0,tmdb:{type:x.t,id:x.id}};CATIT.set(id,it)}
  return it;
}
function nextOrder(){return Math.max(0,...DB.items.map(i=>i.order||0))+1}
function durLine(it){
  const p=[];
  if(it.kind==="series"){
    if(it.seasonsTotal)p.push(segCount(it,it.seasonsTotal));
    const te=it.episodes||(isArc(it)?totalEps(it):null);if(te)p.push((isArc(it)&&!it.episodes?"≥ ":"")+te+" "+plural(te,"серия","серии","серий"));
    if(it.episodeDuration)p.push(String(it.episodeDuration).replace("-","–")+" мин/серия");
    const t=totalMinutes(it);if(t)p.push("всего ≈ "+fmtDur(t));
  }else if(it.duration){p.push(isNum(it.duration)?fmtDur(it.duration):it.duration+" мин")}
  return p.join(" · ");
}

/* ============ entries for watched tab ============ */
function buildEntries(mode){
  const out=[];const cm=comicsMap();
  for(const it of DB.items){
    if(it.status==="planned"||it.status===PROP)continue;
    if(it.status==="watching"&&!hasRatings(it.ratings)&&!seasonsRated(it).length)continue;
    const cs=cm[it.id]||[];
    if(mode==="seasons"&&it.kind==="series"&&seasonsRated(it).length){
      for(const s of seasonsRated(it)){
        const per={};for(const n of DB.raters)per[n]=personScore(s.ratings[n]);
        const cats={};for(const c of CATS)cats[c.k]=avg(DB.raters.map(n=>vis(s.ratings[n])?.[c.k]));
        const ccs=cs.filter(c=>c.link.season==null||c.link.season===s.n);
        out.push({it,season:s.n,title:segTitle(it,s.n),score:overallOf(s.ratings),per,cats,comics:ccs,order:(it.order||0)+(s.n/1000)});
      }
      continue;
    }
    const per={};for(const n of DB.raters)per[n]=itemScore(it,n);
    const sr=it.kind==="series"?seasonsRated(it).length:0;
    out.push({it,season:null,title:it.title,score:itemScore(it),per,cats:itemCats(it),comics:cs,order:it.order||0,sub:sr?segCount(it,sr):""});
  }
  return out;
}
function comicsMatch(e,f){
  if(f==="all")return true;
  const fr=e.comics.map(c=>c.franchise);
  if(f==="none")return !fr.length;
  if(f==="any")return fr.length>0;
  if(f==="marvel")return fr.some(x=>MARVEL.includes(x));
  return fr.includes(f);
}
function mcuNum(e){const c=e.comics.find(c=>c.franchise==="MCU");return c?c.num:9999}

/* ============ router / shell ============ */
function renderTabs(){
  const nav=$("#tabs");
  const vis=TABS.filter(t=>!tabHidden(t.id)),moreOn=vis.some(t=>t.more&&UI.tab===t.id);
  const html=vis.map(t=>`<a href="#${t.id}" class="${UI.tab===t.id?"on":""}${t.more?" mo":""}${t.g?" ng":""}" draggable="false"><span class="ic"><i class="ico ico-${t.id}"></i></span><span class="ln">${t.n}</span><span class="sn">${t.s}</span>${t.id==="data"&&errUnseen()?`<span class="nb err" title="Были сбои — откройте журнал ошибок на вкладке «Данные»">!</span>`:""}${t.id==="watched"&&DB&&contList().length?`<span class="nb" title="Продолжить просмотр">${contList().length}</span>`:""}</a>`).join("")+`<a href="#more" class="moreb${moreOn?" on":""}" id="moreBtn" draggable="false" aria-haspopup="true" aria-expanded="false"><span class="ic"><i class="ico ico-more"></i></span><span class="ln">Ещё</span><span class="sn">Ещё</span></a>`;
  if(html===renderTabs.html)return;   /* меню то же самое — не трогаем страницу */
  const x=nav.scrollLeft;renderTabs.html=html;nav.innerHTML=html;nav.scrollLeft=x;tabsArrows();
  if(renderTabs.last!==UI.tab){renderTabs.last=UI.tab;const a=$("a.on",nav);if(a){const l=a.offsetLeft-nav.offsetLeft,r=l+a.offsetWidth;if(l<nav.scrollLeft+30||r>nav.scrollLeft+nav.clientWidth-30)nav.scrollTo({left:l-nav.clientWidth/2+a.offsetWidth/2,behavior:"smooth"})}}
}
/* прокрутка вкладок мышью: стрелки, колесо, перетаскивание */
function tabsArrows(){const n=$("#tabs"),w=$("#tabsW");if(!n||!w)return;const max=n.scrollWidth-n.clientWidth;
  w.classList.toggle("tcl",n.scrollLeft>2);w.classList.toggle("tcr",n.scrollLeft<max-2)}
(function(){
  const n=$("#tabs");
  n.addEventListener("scroll",tabsArrows,{passive:true});window.addEventListener("resize",tabsArrows);
  n.addEventListener("wheel",e=>{if(n.scrollWidth<=n.clientWidth)return;const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;if(!d)return;e.preventDefault();n.scrollLeft+=d},{passive:false});
  $$(".tarr").forEach(b=>b.addEventListener("click",()=>n.scrollBy({left:(b.dataset.d==="l"?-1:1)*Math.max(160,n.clientWidth*.6),behavior:"smooth"})));
  let drag=null;
  n.addEventListener("pointerdown",e=>{if(e.pointerType!=="mouse"||e.button!==0)return;drag={x:e.clientX,s:n.scrollLeft,moved:false}});
  window.addEventListener("pointermove",e=>{if(!drag)return;const dx=e.clientX-drag.x;if(Math.abs(dx)>5){drag.moved=true;n.classList.add("drag")}if(drag.moved)n.scrollLeft=drag.s-dx});
  window.addEventListener("pointerup",()=>{if(!drag)return;const m=drag.moved;drag=null;n.classList.remove("drag");if(m){const block=e=>{e.preventDefault();e.stopPropagation()};n.addEventListener("click",block,{capture:true,once:true});setTimeout(()=>n.removeEventListener("click",block,{capture:true}),50)}});
})();
let dataKeep=false;   /* раздел «Данных» уже выбран кнопкой или ссылкой */
function route(){let h=location.hash.slice(1);
  if(h.startsWith("join?")){const inv=parseInvite(location.href);history.replaceState(null,"","#"+UI.tab);if(!DB)return;if(!inv)toast("Ссылка-приглашение повреждена");else if(joinCloud(inv,true))render();return}
  if(TABALIAS[h]){UI.sub=TABALIAS[h];h="analytics"}
  if(TABS.some(t=>t.id===h)&&!tabHidden(h))UI.tab=h;
  if(UI.tab==="data"&&errUnseen()&&!dataKeep)UI.dataSub="copies";dataKeep=false;   /* были сбои — открываем журнал */
  if(location.hash.slice(1)!==UI.tab)history.replaceState(null,"","#"+UI.tab);
  saveUI();render(true)}
window.addEventListener("hashchange",route);
/* Порядок важен для скорости: 1) читаем положение прокрутки, 2) меняем страницу, 3) снова читаем размеры.
   Если перемешать, браузер пересчитывает разметку всей страницы по нескольку раз за одну отрисовку. */
const HKEEP=".cont-row,.wtypes .chips,.plbar .chips,.catcats,.geo-w";   /* ряды, где палец уже мог что-то пролистать */
function render(top){
  const v=$("#view"),y=window.scrollY,switched=render.lastTab!==UI.tab;render.lastTab=UI.tab;render.lazyKeep=!switched&&!top;
  const keep=switched?[]:$$(HKEEP,v).map(e=>e.scrollLeft);
  blindScan();
  renderTabs();document.body.dataset.tab=UI.tab;
  document.body.classList.toggle("nofab",UI.tab==="watched"?!!(UI.fopen||UI.vopen):UI.tab==="plan"&&(!!UI.planFiltOpen||(UI.planList||"plan")!=="plan"));
  const f={watched:vWatched,plan:vPlan,comics:vComics,analytics:vAnalytics,catalog:vCatalog,box:vBox,actors:vPeople,quiz:vQuiz,guide:vGuide,data:vData}[UI.tab]||vWatched;
  v.innerHTML=premBarHTML()+f();
  if(!render.pe&&DB){render.pe=1;setTimeout(planEnsure,1200)}
  /* два одинаковых класса по очереди: анимация вкладки начинается заново без принудительной разметки */
  if(switched){render.odd=!render.odd;v.classList.remove("tab-in","tab-in2");v.classList.add("tab-in",...(render.odd?["tab-in2"]:[]))}
  const g=wPhone.matches&&$(".geo-svg",v);if(g){const w=document.createElement("div");w.className="geo-w";g.replaceWith(w);w.append(g)}
  bindView();skeletonBind(v);bindReorder(v);emoFlush();
  /* ниже — только то, чему нужны размеры */
  if(top)window.scrollTo(0,0);else window.scrollTo(0,y);
  hscrollFix(v);
  const rows=$$(HKEEP,v);
  if(keep.length===rows.length)rows.forEach((e,i)=>{if(keep[i])e.scrollLeft=keep[i]});
  else{const w=$(".geo-w",v);if(w)w.scrollLeft=230}   /* карта открывается на Европе */
  lazyObserve(v);timeDraw(v);
  if(UI.tab==="comics"&&UI.cView==="grid")cpoLoad();
  if(UI.tab==="catalog"){recoEnsure();catEnsure()}
  if(UI.tab==="plan")planEnsure();
}
function setUI(k,v){UI[k]=v;saveUI();render()}
/* ряды с горизонтальной прокруткой на телефоне: выбранный пункт всегда виден */
function hscrollFix(v){if(!wPhone.matches)return;
  const L=[];
  for(const r of $$(".subnav .seg,.plsw .seg,.catcats,.wtypes .chips,.plbar .chips,[data-ui=propF]",v)){const a=$(".on",r);if(!a)continue;
    const w=r.clientWidth,x=a.offsetLeft-r.offsetLeft,aw=a.offsetWidth;if(r.scrollWidth>w&&x+aw>w)L.push([r,x-(w-aw)/2])}
  for(const[r,x]of L)r.scrollLeft=x}

/* ---- клавиатура: всё, что открывается по клику, берёт фокус и открывается Enter / пробелом ---- */
const A11Y_SEL='[data-open]:not(a):not(button):not(input):not(select),.cp[data-cprev],[data-ucopen]:not(a):not(button),[data-bxp]:not(a):not(button)';
function a11yLabel(el){
  const c=el.closest(".card,.cc,.uc,.r,tr,.geo-it,.frz-c,.now-r,.pod,.usr,.kpi")||el;
  const t=c.querySelector(".t,.cbody b,.ttl,td:nth-child(2),h3,b")||c;
  return "Открыть: "+String(t.textContent||"").replace(/\s+/g," ").trim().slice(0,80);
}
function a11yPass(root){
  for(const el of(root||document).querySelectorAll("input[placeholder]:not([aria-label])"))if(!el.labels||!el.labels.length)el.setAttribute("aria-label",el.closest(".f")?.querySelector("label")?.textContent.trim()||el.placeholder);
  for(const el of(root||document).querySelectorAll(A11Y_SEL)){
    if(el.hasAttribute("tabindex"))continue;
    el.tabIndex=0;el.setAttribute("role","button");el.setAttribute("aria-label",a11yLabel(el));
  }
}
(function(){
  let t=0;const run=()=>{t=0;a11yPass()};
  new MutationObserver(()=>{if(!t)t=requestAnimationFrame(run)}).observe(document.body,{childList:true,subtree:true});
  document.addEventListener("keydown",e=>{
    if(e.key!=="Enter"&&e.key!==" ")return;
    const el=e.target;if(!el||!el.matches||!el.matches(A11Y_SEL)||e.target!==e.currentTarget&&el.closest("button,a,input,select,textarea")!==null&&!el.matches(A11Y_SEL))return;
    e.preventDefault();el.click();
  });
})();

/* ============ VIEW: watched ============ */
const GROUPS=[["none","Без группировки"],["type","По типу"],["year","По году выхода"],["decade","По десятилетию"],["genre","По жанру"],["score","По оценке"],["month","По месяцу просмотра"]];
const MONTHS=["Январь","Февраль","Март","Апрель","Май","Июнь","Июль","Август","Сентябрь","Октябрь","Ноябрь","Декабрь"];
function wScoreFn(){const r=UI.rater==="all"?null:UI.rater;return e=>r?e.per[r]:e.score}
function wMatch(e,sc,skipBucket){
  if(UI.type!=="all"&&e.it.type!==UI.type)return false;
  if(!comicsMatch(e,UI.comics))return false;
  if(UI.genre&&!e.it.genres.includes(UI.genre))return false;
  if(UI.aw&&!awFilterOk(e.it,UI.aw))return false;
  if(UI.tag&&!(e.it.tags||[]).includes(UI.tag))return false;
  if(UI.wby&&UI.wby!=="all"){const so=isSolo(e.it);if(UI.wby==="tog"?so:!(so&&watchedBy(e.it)[0]===UI.wby.slice(2)))return false}
  if(UI.rater!=="all"){const has=isNum(e.per[UI.rater]);if(UI.unr==="only"?has:!has)return false}
  if(UI.q&&!e.title.toLowerCase().includes(UI.q.toLowerCase()))return false;
  if(!skipBucket&&UI.bucket){const b=BUCKETS.find(b=>b.k===UI.bucket);const v=sc(e);if(!isNum(v)||!b.f(v))return false}
  return true;
}
function wRanks(list,sc){
  const sorted=list.filter(e=>isNum(sc(e))).sort((a,b)=>sc(b)-sc(a));
  const rk=new Map();let r=0,prev=null;for(const e of sorted){const v=Math.round(sc(e)*100);if(v!==prev){r++;prev=v}rk.set(e,r)}
  return rk;
}
function wSort(list,sc){
  const d=UI.dir,R=DB.raters;
  const S={
    order:(a,b)=>(a.order-b.order)*d,
    score:(a,b)=>((sc(a)??-1)-(sc(b)??-1))*d||cmpRu(a.title,b.title),
    title:(a,b)=>cmpRu(a.title,b.title)*d,
    year:(a,b)=>((a.it.year||0)-(b.it.year||0))*d||cmpRu(a.title,b.title),
    mcu:(a,b)=>(mcuNum(a)-mcuNum(b))*d||a.order-b.order,
    diff:(a,b)=>(Math.abs((a.per[R[0]]??0)-(a.per[R[1]]??0))-Math.abs((b.per[R[0]]??0)-(b.per[R[1]]??0)))*d,
    world:(a,b)=>{const g=e=>{const w=worldScore(e.it),v=sc(e);return isNum(w)&&isNum(v)?v-w:-99};return (g(a)-g(b))*d||cmpRu(a.title,b.title)},
    budget:(a,b)=>((finV(a.it,"b")??-1)-(finV(b.it,"b")??-1))*d||cmpRu(a.title,b.title),
    revenue:(a,b)=>((finV(a.it,"r")??-1)-(finV(b.it,"r")??-1))*d||cmpRu(a.title,b.title),
    awards:(a,b)=>((awScore(a.it)??-1)-(awScore(b.it)??-1))*d||cmpRu(a.title,b.title),
  };
  return list.sort(S[UI.sort]||S.order);
}
function watchedState(){
  const all=buildEntries(UI.mode),sc=wScoreFn(),rater=UI.rater==="all"?null:UI.rater;
  const list=wSort(all.filter(e=>wMatch(e,sc)),sc);
  return {all,list,sc,rater,rk:wRanks(list,sc)};
}
function wActiveFilters(){return [UI.type!=="all",UI.bucket,UI.comics!=="all",UI.genre,UI.aw,UI.rater!=="all",UI.rater!=="all"&&UI.unr==="only",UI.wby&&UI.wby!=="all"].filter(Boolean).length}
function wHasFilters(){return (UI.wby&&UI.wby!=="all")||(UI.rater!=="all"&&UI.unr==="only")||UI.type!=="all"||UI.bucket||UI.comics!=="all"||UI.genre||UI.aw||UI.tag||UI.q||UI.rater!=="all"}

/* --- components --- */
function segHTML(key,opts,cur){return `<div class="seg" data-ui="${key}">${opts.map(([v,n,t])=>`<button data-v="${esc(v)}" class="${cur===v?"on":""}"${t?` title="${t}"`:""}>${n}</button>`).join("")}</div>`}
function selectHTML(key,opts,cur){return `<select class="inp" data-uis="${key}">${opts.map(([v,n])=>`<option value="${esc(v)}" ${cur===v?"selected":""}>${n}</option>`).join("")}</select>`}
function chipHTML(v,label,on,count){return `<button class="chip ${on?"on":""}" data-v="${esc(v)}">${label}${count!=null?` <small>${count}</small>`:""}</button>`}
function fltHTML(label,inner,style){return `<div class="flt"${style?` style="${style}"`:""}><label>${label}</label>${inner}</div>`}

const wPhone=matchMedia("(max-width:820px)");
wPhone.addEventListener("change",()=>{if(DB&&(UI.tab==="watched"||UI.tab==="plan"))render()});
/* кнопки шапки списка: на компьютере стоят в заголовке, на телефоне — в панели «Вид» */
function wViewBtns(){return `<button class="hide-sc-btn${UI.hideScores?" on":""}" id="hideScBtn" title="${UI.hideScores?"Показать оценки":"Скрыть оценки"}" aria-label="${UI.hideScores?"Показать оценки":"Скрыть оценки"}"><i class="ico ico-${UI.hideScores?"eyeoff":"eye"}"></i></button>
      ${UI.view!=="list"||wPhone.matches?`<button class="hide-sc-btn${UI.reorder?" on":""}" id="reorderBtn" title="${UI.reorder?"Готово":"Переставить карточки"}" aria-label="${UI.reorder?"Готово":"Переставить карточки"}"><i class="ico ico-move"></i></button>`:""}`}
const wModeSeg=()=>segHTML("mode",[["whole","Сериалы целиком"],["seasons","По сезонам"]],UI.mode);
const wViewSeg=()=>segHTML("view",[["cards","Карточки","С постерами"],["posters","Постеры","Только постеры"],["list","Список","Таблица"]],UI.view);
/* сводка по тому, что сейчас показано */
function wStatText(st){
  const mins=st.list.filter(e=>e.season==null).reduce((s,e)=>s+watchedMinutes(e.it),0);
  return `средняя <b>${f2(avg(st.list.map(st.sc).filter(isNum)))}</b> ${DB.raters.map(n=>`· ${esc(n)} <b>${f2(avg(st.list.map(e=>e.per[n])))}</b>`).join(" ")}${mins?` · ≈ ${hoursStr(mins)}`:""}`;
}
function wHeaderHTML(st){
  const n=st.all.length,shown=st.list.length,mins=st.list.filter(e=>e.season==null).reduce((s,e)=>s+watchedMinutes(e.it),0);
  const per={};DB.raters.forEach(r=>{per[r]=avg(st.list.map(e=>e.per[r]))});
  const all=avg(st.list.map(st.sc).filter(isNum));
  return `<div class="ptitle whead"><div><h1>Просмотрено</h1><p class="wsum">${shown===n?`${n} ${plural(n,"запись","записи","записей")}`:`Показано ${shown} из ${n}`}${mins?`, ≈ ${hoursStr(mins)}`:""}</p></div>
    ${isNum(all)&&!UI.hideScores?`<div class="dhead" title="Средние оценки из 5 по тому, что сейчас показано"><b class="dn">${f2(all)}</b>${duoRows(per,f2)}</div>`:""}
    ${wPhone.matches?"":`<button class="btn pri" id="wAdd">＋ Добавить</button>`}</div>`;
}
function wTypeChips(st){
  const tp={};st.all.forEach(e=>tp[e.it.type]=(tp[e.it.type]||0)+1);
  return `<div class="chips" data-ui="type">${chipHTML("all","Все",UI.type==="all",st.all.length)}${DB.types.filter(t=>tp[t]).map(t=>chipHTML(t,esc(t),UI.type===t,tp[t])).join("")}</div>`;
}
function wFiltersHTML(st){
  if(UI.aw)finKick("awards");
  const sc=st.sc;
  const genres=[...new Set(DB.items.flatMap(i=>i.genres))].sort(cmpRu);
  const bc={};BUCKETS.forEach(b=>bc[b.k]=st.all.filter(e=>{if(UI.type!=="all"&&e.it.type!==UI.type)return false;if(!comicsMatch(e,UI.comics))return false;const v=sc(e);return isNum(v)&&b.f(v)}).length);
  UI.bucket=null;const tags=allTags();
  return `<div class="panel fpanel ${UI.fopen?"open":""}" id="fPanel">
    ${fltHTML("Кинокомиксы",selectHTML("comics",[["all","Все"],["any","Только кинокомиксы"],["marvel","Marvel (все)"],["MCU","Marvel · MCU"],["CLASSIC","Marvel · Классика"],["XMEN","Marvel · Люди Икс"],["DC","DC"],["none","Без кинокомиксов"]],UI.comics))}
    ${DB.raters.length>1?fltHTML("Кто смотрел",segHTML("wby",[["all","Все"],["tog","Вместе"],...DB.raters.map(r=>["o:"+r,"Только "+esc(r)])],UI.wby||"all")):""}
    ${fltHTML("Чей топ",segHTML("rater",[["all","Общий"],...DB.raters.map(r=>[r,esc(r)])],UI.rater))}
    ${UI.rater!=="all"?fltHTML("Без оценки",segHTML("unr",[["hide","Скрыть"],["only","Только без оценки "+esc(UI.rater)]],UI.unr==="only"?"only":"hide")):""}
    ${fltHTML("Жанр",selectHTML("genre",[["","Любой"],...genres.map(g=>[g,esc(g)])],UI.genre))}
    ${fltHTML("Оскар",selectHTML("aw",[["","Любые"],["win","Лауреаты (есть Оскар)"],["nom","Номинанты (в т.ч. лауреаты)"],["none","Без Оскара"]],UI.aw||""))}
    ${UI.aw?finBannerHTML("awards"):""}
    ${tags.length?fltHTML("Тег",selectHTML("tag",[["","Любой"],...tags.map(([t,c])=>[t,`#${esc(t)} (${c})`])],UI.tag)):""}
    ${fDone(st.list.length)}
  </div>`;
}
const fDone=n=>wPhone.matches?`<button type="button" class="btn pri fdone" data-fdone>Показать ${n} ${plural(n,"запись","записи","записей")}</button>`:"";
function wToolbarHTML(st){
  finKick(UI.sort);
  const sortOpts=[["order","По порядку просмотра"],["score",st.rater?"По оценке: "+esc(st.rater):"По итоговой оценке"],["title","По названию"],["year","По году выхода"],["mcu","Хронология Marvel"],["diff","По расхождению оценок"],["world","Мы выше мира ↔ ниже"],["budget","💰 По бюджету"],["revenue","💵 По кассовым сборам"],["awards","🏆 По наградам (Оскар)"]];
  const search=`<div class="search"><input class="inp" id="q" placeholder="Поиск по названию" value="${esc(UI.q)}"></div>`,
    sort=`${selectHTML("sort",sortOpts,UI.sort)}
    <button class="btn icon" id="dirBtn" title="Направление сортировки" aria-label="Направление сортировки">${UI.dir>0?"↑":"↓"}</button>`,
    group=selectHTML("group",GROUPS,UI.group||"none"),
    shot=`<button class="btn sm" data-shot="#wlist" data-shot-title="Просмотрено${st.rater?" · топ "+esc(st.rater):""}${UI.type!=="all"?" · "+esc(UI.type):""}${UI.tag?" · #"+esc(UI.tag):""}" title="Скопировать список картинкой"><i class="ico ico-cam"></i> Картинкой</button>`,
    stat=`<span class="muted" style="font-size:13.5px">Показано <b>${st.list.length}</b> · ${wStatText(st)}</span>`;
  const vBtn=c=>`<button class="btn${c}${UI.vopen?" on":""}" id="vBtn" aria-expanded="${!!UI.vopen}" aria-controls="vPanel">Вид</button>`,ph=wPhone.matches;
  const vPanel=UI.vopen?`<div class="panel fpanel open" id="vPanel">
      ${ph?fltHTML("Сортировка",`<div class="row wsort">${sort}</div>`):""}
      ${fltHTML("Как показывать",wViewSeg())}
      ${fltHTML("Сериалы",wModeSeg())}
      ${fltHTML("Группировка",group)}
      ${UI.view!=="list"?fltHTML("Размер карточек",gridSizerHTML()):""}
      <div class="row wtools">${wViewBtns()}${shot}</div>${fDone(st.list.length)}</div>`:"";
  if(ph){const n=wActiveFilters()-(UI.type!=="all"?1:0)+(UI.tag?1:0);
    return `<div class="wbar">${search}<button class="btn wb${UI.fopen?" on":""}" id="fBtn" aria-expanded="${!!UI.fopen}" aria-controls="fPanel">Фильтры${n?` <span class="nb">${n}</span>`:""}</button>${vBtn(" wb")}</div>
    <div class="wtypes">${wTypeChips(st)}</div>
    ${UI.fopen?wFiltersHTML(st):""}${vPanel}
    <div class="wstat">${stat}${wHasFilters()?`<button class="btn ghost sm" id="resetF">✕ Сбросить фильтры</button>`:""}</div>`}
  const n=wActiveFilters()-(UI.type!=="all"?1:0)+(UI.tag?1:0);
  return `<div class="toolbar wtb">
    ${search}
    ${wTypeChips(st)}
    ${wHasFilters()?`<button class="btn icon ghost" id="resetF" title="Сбросить фильтры" aria-label="Сбросить фильтры">✕</button>`:""}
    ${sort}
    <button class="btn${UI.fopen?" on":""}" id="fBtn" aria-expanded="${!!UI.fopen}" aria-controls="fPanel">Фильтры${n?` <span class="nb">${n}</span>`:""}</button>
    ${vBtn("")}
  </div>
  ${UI.fopen?wFiltersHTML(st):""}${vPanel}`;
}
function vWatched(){
  if(UI.compact){UI.compact=false;if(wPhone.matches&&UI.view==="cards")UI.view="list"}   /* «компактные карточки» теперь и есть «Список» на телефоне */
  const st=watchedState();
  let body;
  if(!st.list.length)body=`<div class="empty">Ничего не найдено. Попробуйте сбросить фильтры.</div>`;
  else if(UI.reorder&&(UI.view!=="list"||wPhone.matches))body=gridHTML(st.list,st.rk,st.sc,UI.view==="posters","all",true);
  else body=groupedHTML(st);
  return `${wHeaderHTML(st)}
  ${UI.reorder?"":meBar()}
  ${UI.reorder?`<div class="reorder-bar"><span>Перетащите карточку на новое место${matchMedia("(pointer:coarse)").matches?", взявшись за значок ⠿":""}. Порядок сохраняется сразу после отпускания.</span><button class="btn sm pri" id="reorderDone">Готово</button></div>`:`${contHTML()}`}
  ${wToolbarHTML(st)}
  ${finBannerHTML(UI.sort)}
  <div id="wlist">${body}</div>`;
}

/* --- grouping --- */
function groupKey(e,sc,g){
  const it=e.it;
  switch(g){
    case "type":return [it.type,it.type,DB.types.indexOf(it.type)];
    case "year":return it.year?[String(it.year),String(it.year),-it.year]:["—","Год не указан",1e9];
    case "decade":{if(!it.year)return["—","Год не указан",1e9];const d=Math.floor(it.year/10)*10;return [String(d),d+"-е",-d]}
    case "genre":{const g0=it.genres[0];return g0?[g0,g0,0]:["—","Без жанра",1e9]}
    case "score":{const v=sc(e);if(!isNum(v))return["na","Без оценки",99];const i=BUCKETS.findIndex(b=>b.f(v));return [BUCKETS[i].k,"Оценка "+BUCKETS[i].n,i]}
    case "month":{const w=it.watchedAt?String(it.watchedAt).slice(0,7):"";if(!/^\d{4}-\d\d$/.test(w))return["—","Дата не указана",1e12];const[y,m]=w.split("-");return [w,MONTHS[+m-1]+" "+y,-(+y*12+ +m)]}
  }
  return ["all","",0];
}
function groupEntries(list,sc,g){
  const m=new Map();
  for(const e of list){const[k,label,ord]=groupKey(e,sc,g);if(!m.has(k))m.set(k,{k,label,ord,items:[]});m.get(k).items.push(e)}
  const out=[...m.values()];
  out.sort((a,b)=>g==="genre"?(a.ord-b.ord)||(b.items.length-a.items.length)||cmpRu(a.label,b.label):(a.ord-b.ord)||cmpRu(a.label,b.label));
  return out;
}
function groupedHTML(st){
  const g=UI.group||"none",posters=UI.view==="posters";
  const inner=(items,key)=>UI.view==="list"&&!wPhone.matches?tableHTML(items,st.rk,st.sc,key):gridHTML(items,st.rk,st.sc,posters,key);
  if(g==="none")return inner(st.list,"all");
  const coll=UI.gColl||{};
  return groupEntries(st.list,st.sc,g).map(G=>{
    const ck=g+":"+G.k,closed=!!coll[ck],a=avg(G.items.map(st.sc));
    return `<section class="grp${closed?" closed":""}">
      <button class="grp-h" data-gtoggle="${esc(ck)}" aria-expanded="${!closed}"><span class="grp-ar">▾</span><b>${esc(G.label)}</b><small>${G.items.length} ${plural(G.items.length,"запись","записи","записей")}${isNum(a)?` · средняя ${f2(a)}`:""}</small></button>
      ${closed?"":`<div class="grp-b">${inner(G.items,ck)}</div>`}
    </section>`}).join("");
}

/* --- cards & rows --- */
function entryKey(e){return e.it.id+(e.season!=null?":"+e.season:"")}
function cardHTML(e,i,rk,sc,reorder){
  const it=e.it,r=rk.get(e),P=segIt(it,e.season);
  return `<div class="card du${P.poster?" sk":""}" ${reorder?`data-id="${esc(it.id)}"`:`data-open="${entryKey(e)}"`}>
      <div class="poster">${posterHTML(P)}${r&&UI.sort==="score"?`<span class="rk" title="Место в вашем рейтинге">${r}</span>`:""}<span class="sct">${scCard(e,sc(e),"big")}</span>${it.status==="watching"&&e.season==null?`<span class="now">Смотрим</span>`:""}${reorder||wPhone.matches?"":`<span class="qa" data-noshot aria-hidden="true"><button type="button" tabindex="-1" data-rate="${it.id}" data-season="${e.season==null?"whole":e.season}" title="Оценить"><i class="ico ico-x-star"></i>Оценить</button><button type="button" tabindex="-1" data-edit="${it.id}" title="Изменить"><i class="ico ico-edit"></i></button></span>`}${reorder?`<span class="drag-h" aria-hidden="true">⠿</span>`:""}</div>
      <div class="body">
        <div class="dsr">${isNum(sc(e))?duoNum(sc(e),e.per):scCard(e,sc(e))}${duoHTML(e.per)}</div>
        <div class="t">${esc(e.title)}</div>
        <div class="m m1"><span class="ty">${esc(it.type)}</span>${it.year?`<span class="yr">${it.year}</span>`:""}${finChip(e)||extChip(it)}</div>
        ${tagChips(it)}
        ${isSolo(e.it)?`<div class="solo"><span class="sv1" title="Остальные это не смотрели — можно посмотреть вместе">👤 только ${esc(soloTxt(e.it))}</span></div>`:""}
      </div>
    </div>`;
}
function rowHTML(e,rk,sc){
  const it=e.it,w=e.season==null?worldScore(it):null,P=segIt(it,e.season);
  return `<tr data-open="${entryKey(e)}">
      <td class="num">${rk.get(e)||""}</td>
      <td><div class="tt"><div class="mini${P.poster?" sk":""}">${posterHTML(P,false)}</div><div><b>${esc(e.title)}</b>${it.genres.length?`<div class="gen">${it.genres.map(esc).join(", ")}</div>`:""}</div></div></td>
      <td><span class="tag">${esc(it.type)}</span></td><td class="c dim">${it.year||""}</td>
      ${CATS.map(c=>`<td class="c cv">${f1(e.cats[c.k])}</td>`).join("")}
      ${DB.raters.map(n=>`<td class="c">${isSolo(e.it)&&!watchedByHas(e.it,n)?`<span class="dim" title="Не смотрел(а)">✕</span>`:hidWho(it,e.season==null?undefined:e.season).includes(n)&&!isNum(e.per[n])?`<span class="dim" title="${esc(lockTip([n]))}">${LOCK}</span>`:scBadge(e.per[n],"sm")}</td>`).join("")}
      <td class="c">${scCard(e,sc(e))}</td><td class="c">${isNum(w)?`<span class="wsc" title="${esc(extLine(it))}">${f1(w)}</span>`:`<span class="dim">—</span>`}</td></tr>`;
}
function gridHTML(list,rk,sc,postersOnly,key="all",reorder=false){
  const cls=`grid${postersOnly?" posters-only":""}${UI.hideScores?" hide-scores":""}${wPhone.matches&&UI.view==="list"?" compact":""}${reorder?" reorder":""}`;
  const html=reorder?list.map((e,i)=>cardHTML(e,i,rk,sc,true)).join(""):lazyHTML("g:"+key,list,(e,i)=>cardHTML(e,i,rk,sc),"div");
  return `<div class="${cls}">${html}</div>`;
}
function tableHTML(list,rk,sc,key="all"){
  return `<div class="tbl-wrap"><table class="t${UI.hideScores?" hide-scores":""}"><thead><tr>
    <th class="num">#</th><th>Название</th><th>Тип</th><th class="c">Год</th>
    ${CATS.map(c=>`<th class="c" title="${c.n} (среднее по оценщикам)">${c.s}</th>`).join("")}
    ${DB.raters.map(n=>`<th class="c">${esc(n)}</th>`).join("")}<th class="c">Итог</th><th class="c" title="Сводная мировая оценка (IMDb, Rotten Tomatoes, Metacritic, MAL), приведённая к шкале 0–5">Мир</th></tr></thead><tbody>
    ${lazyHTML("t:"+key,list,e=>rowHTML(e,rk,sc),"tr")}
  </tbody></table></div>`;
}

/* --- lazy rendering: first batch now, the rest as the user scrolls --- */
const LAZY_BATCH=36,LAZY={};let lazyIO=null;
function lazyHTML(key,items,fn,tag){
  const n=Math.min(Math.max(LAZY_BATCH,render.lazyKeep&&LAZY[key]?LAZY[key].n:0),items.length);   /* уже показанное не прячем: иначе отбросит к началу */
  LAZY[key]={items,fn,n,tag};
  const head=items.slice(0,n).map(fn).join("");
  return head+(items.length>n?lazySentinel(key,tag):"");
}
function lazySentinel(key,tag){return tag==="tr"?`<tr class="lazy-s" data-lazy="${esc(key)}"><td colspan="99"></td></tr>`:`<div class="lazy-s" data-lazy="${esc(key)}"></div>`}
function lazyMore(s,all){
  const L=LAZY[s.dataset.lazy];if(!L){s.remove();return}
  const end=all?L.items.length:Math.min(L.n+LAZY_BATCH,L.items.length);
  s.insertAdjacentHTML("beforebegin",L.items.slice(L.n,end).map((x,j)=>L.fn(x,L.n+j)).join(""));
  L.n=end;
  if(L.n>=L.items.length){lazyIO&&lazyIO.unobserve(s);s.remove()}
  skeletonBind(s.parentNode||document);
}
function lazyObserve(root){
  if(lazyIO)lazyIO.disconnect();
  const ss=$$("[data-lazy]",root);if(!ss.length)return;
  if(!("IntersectionObserver" in window)){ss.forEach(s=>lazyMore(s,true));return}
  lazyIO=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting)lazyMore(en.target)}),{rootMargin:"800px 0px"});
  ss.forEach(s=>lazyIO.observe(s));
}
function lazyFlush(root){$$("[data-lazy]",root||document).forEach(s=>lazyMore(s,true))}

/* --- skeleton shimmer until the poster image is loaded --- */
function skeletonBind(root){
  $$(".sk",root).forEach(box=>{
    const img=$("img",box),done=()=>box.classList.remove("sk");
    if(!img||img.complete){done();return}
    img.addEventListener("load",done,{once:true});img.addEventListener("error",done,{once:true});
  });
}

/* --- drag-and-drop reordering (pointer events: mouse, pen and touch) --- */
function bindReorder(v){
  const g=$("#wlist .grid.reorder",v);if(!g)return;
  let d=null;
  const autoScroll=y=>{const edge=70;if(y<edge)window.scrollBy(0,-14);else if(y>innerHeight-edge)window.scrollBy(0,14)};
  g.addEventListener("pointerdown",e=>{
    const c=e.target.closest(".card");if(!c||e.button>0)return;
    if(e.pointerType==="touch"&&!e.target.closest(".drag-h"))return;
    e.preventDefault();const r=c.getBoundingClientRect();
    d={c,sx:e.clientX,sy:e.clientY,ox:e.clientX-r.left,oy:e.clientY-r.top,w:r.width,h:r.height,on:false,ghost:null};
    c.setPointerCapture(e.pointerId);
  });
  g.addEventListener("pointermove",e=>{
    if(!d)return;
    if(!d.on){if(Math.hypot(e.clientX-d.sx,e.clientY-d.sy)<6)return;d.on=true;
      d.ghost=d.c.cloneNode(true);d.ghost.className+=" drag-ghost";Object.assign(d.ghost.style,{width:d.w+"px",height:d.h+"px",animation:"none"});
      document.body.appendChild(d.ghost);d.c.classList.add("drag-src");g.classList.add("dragging")}
    d.ghost.style.transform=`translate(${e.clientX-d.ox}px,${e.clientY-d.oy}px)`;
    autoScroll(e.clientY);
    const el=document.elementFromPoint(e.clientX,e.clientY),t=el&&el.closest(".grid.reorder .card");
    if(!t||t===d.c)return;
    const r=t.getBoundingClientRect(),after=e.clientX>r.left+r.width/2;
    g.insertBefore(d.c,after?t.nextSibling:t);
  });
  const end=()=>{
    if(!d)return;const was=d.on;
    if(d.ghost)d.ghost.remove();d.c.classList.remove("drag-src");g.classList.remove("dragging");d=null;
    if(was)reorderCommit(g);
  };
  g.addEventListener("pointerup",end);g.addEventListener("pointercancel",end);
}
function reorderCommit(g){
  const items=$$(".card",g).map(c=>itemById(c.dataset.id)).filter(Boolean);
  let pool=[...new Set(items.map(i=>i.order).filter(isNum))];let nx=nextOrder();
  while(pool.length<items.length)pool.push(nx++);
  pool.sort((a,b)=>a-b);
  const seq=UI.dir>0?pool:pool.reverse();
  let changed=false;items.forEach((it,k)=>{if(it.order!==seq[k]){it.order=seq[k];changed=true}});
  if(changed){save();toast("Порядок сохранён")}
}


/* ползунок размера карточек — общий для «Просмотрено», «Планы», «Каталог» */
function gridSizerHTML(){return `<div class="gridbar"><div class="grid-sizer" title="Размер карточек"><span class="gs-label"><i class="ico ico-gsmall"></i></span><input type="range" class="gridSlider" min="110" max="280" step="10" value="${UI.gridSize||178}" aria-label="Размер карточек"><span class="gs-label"><i class="ico ico-glarge"></i></span></div></div>`}
document.addEventListener("input",e=>{const t=e.target;if(!t.classList||!t.classList.contains("gridSlider"))return;
  UI.gridSize=+t.value;saveUI();document.documentElement.style.setProperty("--gridMin",UI.gridSize+"px");
  document.querySelectorAll(".gridSlider").forEach(x=>{if(x!==t)x.value=t.value})});

/* ============ планы: «уже видели», «ещё не вышло», вселенные ============ */
const todayStr=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
function isUpcoming(it){
  if(!it||it.status!=="planned")return false;
  if(it.relDate)return it.relDate>todayStr();
  if(it.unreleased)return true;
  return isNum(it.year)&&it.year>new Date().getFullYear();
}
function relLabel(it){
  if(it.relDate){
    const d=new Date(it.relDate+"T00:00:00");if(isNaN(d))return"";
    const days=Math.round((d-new Date(todayStr()+"T00:00:00"))/864e5);
    const txt=d.toLocaleDateString("ru-RU",{day:"numeric",month:"long",year:"numeric"}).replace(/\s*г\.$/,"");
    const tail=days>0?(days<=45?` · через ${days} дн.`:days<=500?` · через ${Math.round(days/30)} мес.`:""):"";
    return"📅 "+txt+tail;
  }
  return isNum(it.year)?"📅 "+it.year+" год · дата не объявлена":"📅 дата не объявлена";
}
/* кто уже видел (пересматривает) */
const seenList=it=>DB.raters.filter(n=>it.seenBy&&it.seenBy[n]);
/* кто смотрел: it.by — список имён, если смотрел не каждый; пусто/нет поля = смотрели все */
const watchedBy=it=>{const b=Array.isArray(it.by)?DB.raters.filter(n=>it.by.includes(n)):[];return b.length&&b.length<DB.raters.length?b:DB.raters.slice()};
const isSolo=it=>!!it&&it.status!=="planned"&&it.status!==PROP&&watchedBy(it).length<DB.raters.length;
const watchedByHas=(it,n)=>watchedBy(it).includes(n);
const soloTxt=it=>watchedBy(it).join(" и ");
function seenRow(it,compact){
  return `<div class="seenrow${compact?" cpt":""}">${compact?"":"<span>Видели:</span>"}${DB.raters.map(n=>{const on=!!(it.seenBy&&it.seenBy[n]);
    return `<button type="button" class="sb${on?" on":""}" data-seen="${it.id}" data-who="${esc(n)}" title="${compact?"Видел(а) — ":""}${esc(n)}: ${on?"уже видел(а) — для этого человека это пересмотр. Нажмите, чтобы снять":"отметить, что уже видел(а) — будет пересмотр"}">${on?"✓ ":""}${compact?esc(n.trim().charAt(0).toUpperCase()):esc(n)}</button>`}).join("")}</div>`;
}
function toggleSeen(id,who,inDlg){
  const it=itemById(id);if(!it)return;
  const s=Object.assign({},it.seenBy);if(s[who])delete s[who];else s[who]=1;
  if(Object.keys(s).length)it.seenBy=s;else delete it.seenBy;
  if(s[who]&&it.noSeen){const nb=Object.assign({},it.noSeen);delete nb[who];if(Object.keys(nb).length)it.noSeen=nb;else delete it.noSeen}
  commit();
  if(inDlg&&document.getElementById("dlg").open&&document.getElementById("dlg").querySelector(`[data-seen="${id}"]`))openDetail(id);
}
/* ---- «На согласовании»: проекты, про которые сначала узнаём, смотрел(а) ли их каждый из вас ---- */
const PROP="proposed";
const isProp=it=>!!it&&it.status===PROP;
/* ответ конкретного человека: "seen" — смотрел(а), "new" — не смотрел(а), "" — ответа ещё нет */
function replyOf(it,w){if(it.seenBy&&it.seenBy[w])return"seen";if(it.noSeen&&it.noSeen[w])return"new";return""}
/* общая картина: wait — кто-то ещё не ответил; seen — ответили все и кто-то уже смотрел; new — ответили все и никто не смотрел */
function propState(it){
  const rs=DB.raters.map(n=>replyOf(it,n));
  if(rs.some(r=>!r))return"wait";
  return rs.some(r=>r==="seen")?"seen":"new";
}
/* кто сейчас за этим устройством (выбирается в настройках облака) — нужен только для фильтра «Мне ответить» */
const propMe=()=>{const w=(CLOUD&&CLOUD.who)||UI.me;return w&&DB.raters.includes(w)?w:null};
function setMe(n){UI.me=n||"";UI.meAsk=1;UI.blindSeen=1;if(CLOUD){CLOUD.who=n||"";saveCloudCfg()}saveUI();render()}
/* один раз спрашиваем, чьё это устройство: от этого зависят «вслепую», заметки и «очень хочу» */
function meBar(){
  if(DB.raters.length<2)return"";const me=propMe();
  if(!me)return UI.meAsk?"":`<div class="mebar"><div><b>Чьё это устройство?</b><span>Тогда чужая оценка будет скрыта, пока вы не поставите свою.</span></div><div class="row">${DB.raters.map(n=>`<button class="btn" data-setme="${esc(n)}">${esc(n)}</button>`).join("")}<button class="btn ghost" data-setme="">Общее</button></div></div>`;
  return UI.blindSeen||UI.blind===false?"":`<div class="mebar"><div><b>Включена оценка вслепую</b><span>Вы — ${esc(me)}. Чужая оценка и заметка откроются после вашей. Настройка: «Данные» → «Оценщики и теги».</span></div><div class="row"><button class="btn" data-blind="ok">Понятно</button><button class="btn ghost" data-blind="off">Выключить</button></div></div>`;
}
function mePanel(){
  if(DB.raters.length<2)return"";const me=propMe();
  return `<div class="panel" id="meP"><h3>Это устройство</h3><p>Чьё оно — нужно для оценки вслепую, заметок и «очень хочу».</p>
    <select class="inp" id="meSel" aria-label="Чьё это устройство" style="width:100%"><option value="">Общее, на двоих</option>${DB.raters.map(n=>`<option${n===me?" selected":""}>${esc(n)}</option>`).join("")}</select>
    <label class="chk" style="margin-top:10px"><input type="checkbox" id="blindChk" ${UI.blind!==false?"checked":""} ${me?"":"disabled"}> Скрывать чужую оценку, пока не поставлена своя</label></div>`;
}
function setReply(id,w,val){
  const it=itemById(id);if(!it||!DB.raters.includes(w))return;
  const sb=Object.assign({},it.seenBy),nb=Object.assign({},it.noSeen);delete sb[w];delete nb[w];
  if(val==="seen")sb[w]=1;else if(val==="new")nb[w]=1;
  if(Object.keys(sb).length)it.seenBy=sb;else delete it.seenBy;
  if(Object.keys(nb).length)it.noSeen=nb;else delete it.noSeen;
  commit();
  const dg=document.getElementById("dlg");if(dg&&dg.open&&dg.querySelector(`[data-reply="${id}"]`))openDetail(id);
}
const REPLY_TXT={"":"ждём ответа",seen:"смотрел(а)",new:"не смотрел(а)"};
/* по строке на каждого: свой ответ отмечает каждый из вас */
function askRow(it){
  const st=propState(it);
  return `<div class="pask ${st}">${DB.raters.map(n=>{const r=replyOf(it,n);
    return `<div class="prr"><div class="pq"><b>${esc(n)}</b> · ${REPLY_TXT[r]}</div><div class="pbt">
    <button type="button" data-reply="${it.id}" data-who="${esc(n)}" data-v="seen" class="${r==="seen"?"on":""}" title="${esc(n)} уже смотрел(а) этот проект" aria-label="${esc(n)}: смотрел(а)" aria-pressed="${r==="seen"}"><i class="ico ico-eye"></i></button>
    <button type="button" data-reply="${it.id}" data-who="${esc(n)}" data-v="new" class="${r==="new"?"on":""}" title="${esc(n)} ещё не смотрел(а) — можно смотреть вместе" aria-label="${esc(n)}: не смотрел(а)" aria-pressed="${r==="new"}"><i class="ico ico-eyeoff"></i></button></div></div>`}).join("")}</div>`;
}
function propCard(it){
  const sn=seenList(it);
  return `<div class="card prop" data-open="${it.id}">
     <div class="poster">${posterHTML(it)}<div class="pb">${sn.length?`<span class="pbq">👁 ${esc(sn.join(", "))} ${sn.length>1?"смотрели":"смотрел(а)"}</span>`:""}</div></div>
     <div class="body"><div class="t">${esc(it.title)}</div>
       <div class="m"><span class="tag">${esc(it.type)}</span>${it.year?`<span>${it.year}</span>`:""}</div>
       ${it.genres.length?`<div class="gen">${it.genres.map(esc).join(", ")}</div>`:""}
       ${durLine(it)?`<div class="gen">⏱ ${esc(durLine(it))}</div>`:""}
       <div class="pfav" data-pfav="${it.id}"></div>
       ${askRow(it)}
       <div class="act"><button class="btn sm pri" data-toplan="${it.id}" title="Решили смотреть — перенести в планы (отметки «смотрел(а)» сохранятся)">В планы</button><button class="btn sm icon" data-finish="${it.id}" title="Уже смотрели вместе — оценить" aria-label="Смотрели вместе — оценить">✓</button><button class="btn sm icon" data-edit="${it.id}" title="Изменить" aria-label="Изменить"><i class="ico ico-edit"></i></button><button class="btn sm icon" data-propdel="${it.id}" title="Убрать из списка" aria-label="Убрать из списка">✕</button></div>
     </div></div>`;
}
/* у проектов на согласовании показываем, кто из любимых актёров в них снимается */
async function propFavFill(){
  if(!favList().length||!apiKey("tmdb"))return;
  const slots=[...document.querySelectorAll(".pfav[data-pfav]")];
  for(const el of slots){
    const it=itemById(el.dataset.pfav);if(!it||!castRef(it))continue;
    let L;try{L=await castGet(it,0)}catch(_){continue}
    if(!el.isConnected||!L)continue;
    const hit=favList().map(f=>({f,c:L.find(c=>c.i===f.id&&c.k)})).filter(x=>x.c);
    if(!hit.length)continue;
    const multi=DB.raters.length>1;
    el.innerHTML=hit.slice(0,4).map(({f})=>`<span class="pfc" title="${esc(f.n)}${multi?" — любит: "+(favBoth(f)?"оба":esc(favBy(f).join(", "))):""}">⭐ ${esc(f.n)}${multi?` <em>${esc(favInit(f))}</em>`:""}</span>`).join("")+(hit.length>4?`<span class="pfc">+${hit.length-4}</span>`:"");
  }
}
/* ============ календарь выхода серий: сериалы из «Продолжить просмотр» ============
   TMDB знает дату следующей серии (next_episode_to_air), последнюю вышедшую и число серий в сезонах.
   Сравниваем с нашим прогрессом и показываем, что уже можно смотреть и что выйдет и когда. */
const EPS={data:new Map(),run:false,done:0,total:0,tried:false,prem:null,premErr:false};
async function premGet(force){
  const key="prem:v1";
  if(!force){const c=await cacheGet(key,6*3600e3);if(c)return c.list}
  const t=todayStr(),to=new Date();to.setDate(to.getDate()+150);
  const lte=to.getFullYear()+"-"+String(to.getMonth()+1).padStart(2,"0")+"-"+String(to.getDate()).padStart(2,"0");
  const base={language:"ru-RU",include_adult:"false",sort_by:"popularity.desc","primary_release_date.gte":t,"primary_release_date.lte":lte,with_release_type:"2|3"};
  const R=await Promise.allSettled([1,2].map(page=>tmdbGet("/discover/movie",{...base,page})));
  if(R.every(r=>r.status==="rejected"))throw R[0].reason;
  const seen=new Set(),list=[];
  for(const r of R){if(r.status!=="fulfilled")continue;for(const x of r.value.results||[]){
    const o=catNorm(x,"movie");if(!o.p||!o.rd||o.rd<t||seen.has(o.k))continue;seen.add(o.k);o.pop=x.popularity||0;o.ov=String(o.ov||"").slice(0,220);list.push(o)}}
  list.sort((a,b)=>b.pop-a.pop);
  const top=list.slice(0,30);cachePut(key,{list:top});return top;
}
async function tvAirGet(ref){
  const key="air:"+ref.id,c=await cacheGet(key,6*3600e3);if(c&&c.v===2)return c;
  const d=await tmdbGet(`/tv/${ref.id}`,{language:"ru-RU"});
  const ep=x=>x&&x.air_date?{d:x.air_date,s:x.season_number,e:x.episode_number,n:String(x.name||"").slice(0,80)}:null;
  const o={v:2,ol:d.original_language||"",on:d.original_name||"",st:d.status||"",prod:!!d.in_production,next:ep(d.next_episode_to_air),last:ep(d.last_episode_to_air),
    S:(d.seasons||[]).filter(x=>x.season_number>0).map(x=>({n:x.season_number,c:x.episode_count||0,a:x.air_date||""}))};
  cachePut(key,o);return o;
}
/* сколько серий вышло и сколько мы посмотрели (по сезонам TMDB); null — если посчитать нельзя */
function epsCount(it,a,kind,next){
  if(isArc(it)||!a||!a.S.length)return null;
  const lastS=a.last?a.last.s:0,lastE=a.last?a.last.e:0;
  let aired=0;for(const s of a.S){if(s.n<lastS)aired+=s.c;else if(s.n===lastS)aired+=Math.min(lastE||s.c,s.c)}
  let seen=0;
  if(kind==="w"){const S=it.progress&&it.progress.season,E=(it.progress&&it.progress.episode)||0;if(S==null)return null;for(const s of a.S)if(s.n<S)seen+=s.c;seen+=E}
  else{for(const s of a.S)if(s.n<next)seen+=s.c}
  return{aired,seen,behind:Math.max(0,aired-seen)};
}
function epsEntries(){
  const out=[];
  for(const {it,kind,next} of contList()){
    const r=castRef(it);if(!r||r.type!=="tv")continue;
    const a=EPS.data.get(it.id);if(!a)continue;
    out.push({it,kind,a,cnt:epsCount(it,a,kind,next)});
  }
  return out;
}
const epsDays=d=>Math.round((new Date(d+"T00:00:00")-new Date(todayStr()+"T00:00:00"))/864e5);
const epsWhen=n=>n<=0?"сегодня":n===1?"завтра":n<7?`через ${n} ${plural(n,"день","дня","дней")}`:`через ${n} ${plural(n,"день","дня","дней")}`;
const epsDate=d=>new Date(d+"T00:00:00").toLocaleDateString("ru-RU",{weekday:"short",day:"numeric",month:"long"});
const epsTag=e=>e?`S${e.s}E${e.e}`:"";
function epsHint(it){
  const E=epsEntries().find(x=>x.it===it);if(!E)return"";
  const b=E.cnt&&E.cnt.behind,n=E.a.next;
  if(b>0)return `<div class="cm2 epn" data-epsh="${it.id}">Вышло ещё ${b} ${plural(b,"серия","серии","серий")}</div>`;
  if(n&&epsDays(n.d)>=0)return `<div class="cm2 epn soon" data-epsh="${it.id}">${epsTag(n)} · ${epsWhen(epsDays(n.d))}</div>`;
  return"";
}
function epsPatch(){
  document.querySelectorAll(".ccard[data-open]").forEach(c=>{
    const it=itemById(c.dataset.open);if(!it||c.querySelector("[data-epsh]"))return;
    const h=epsHint(it);if(h){const m=c.querySelector(".cm");if(m)m.insertAdjacentHTML("afterend",h)}
  });
  const sw=document.querySelector('.plsw [data-v="eps"] small');if(sw)sw.textContent=epsBadge();
}
/* что «связано с планами»: свои планы, а также премьеры и сериалы из той же вселенной или серии, что и проект в планах */
function epsRelSet(){
  const cm=comicsMap(),set=new Set();
  for(const it of DB.items){
    if(it.status!=="planned")continue;
    const u=uniRaw(it,cm);if(u)set.add("u:"+u);
    const b=uniBase(it.title);if(b)set.add("b:"+normT(b));
    const e=it.ext&&it.ext.en,eb=e&&uniBase(e);if(eb)set.add("b:"+normT(eb));
  }
  return set;
}
function epsRel(set,title,en){
  const u=uniRaw({id:"",title,ext:{en:en||""}},{});if(u&&set.has("u:"+u))return true;
  const b=uniBase(title);if(b&&set.has("b:"+normT(b)))return true;
  const eb=en&&uniBase(en);return!!(eb&&set.has("b:"+normT(eb)));
}
const epsBadge=()=>{
  const n=epsEntries().filter(x=>(x.cnt&&x.cnt.behind>0)||(x.a.next&&epsDays(x.a.next.d)<=7&&epsDays(x.a.next.d)>=0)).length+epsFilms().filter(f=>epsDays(f.d)<=7).length;
  return n?String(n):"";
};
async function epsLoad(force){
  if(EPS.run||!apiKey("tmdb"))return;
  const L=contList().filter(x=>{const r=castRef(x.it);return r&&r.type==="tv"&&(force||!EPS.data.has(x.it.id))});
  const needPrem=force||!EPS.prem;
  if(!L.length&&!needPrem){epsPatch();epsPaint();return}
  Object.assign(EPS,{run:true,done:0,total:L.length});epsPaint();
  let i=0;
  const work=async()=>{while(i<L.length){const {it}=L[i++];try{EPS.data.set(it.id,await tvAirGet(castRef(it)))}catch(_){}EPS.done++;epsPaint()}};
  const pj=needPrem?premGet(force).then(l=>{EPS.prem=l;EPS.premErr=false}).catch(()=>{EPS.prem=[];EPS.premErr=true}).then(epsPaint):null;
  await Promise.all([work(),work(),work(),pj]);
  EPS.run=false;epsPaint();epsPatch();eplWarm();
}
function epsKick(){if(EPS.tried||!apiKey("tmdb"))return;EPS.tried=true;setTimeout(()=>epsLoad(false),1800)}
/* фильмы календаря: свои записи из «Скоро» с известной датой + громкие премьеры из TMDB (без дублей) */
function epsFilms(){
  const t=todayStr(),out=[],used=new Set(),ix=catIndex();
  for(const it of DB.items){
    if(it.status!=="planned"||!it.relDate||it.relDate<t)continue;
    out.push({k:"mine",it,d:it.relDate});const r=castRef(it);if(r)used.add(refKey(r));
  }
  for(const x of EPS.prem||[]){
    if(used.has(x.k)||x.rd<t)continue;
    const st=catState(x,ix);
    if(st){if(st.status!=="planned"||st.relDate)continue;out.push({k:"mine",it:st,d:x.rd})}
    else out.push({k:"film",x,d:x.rd});
  }
  return out;
}
function epsFilmRow(f){
  const dd=epsDays(f.d),date=`<div class="epd">${esc(epsDate(f.d))}<small class="dim">${epsWhen(dd)}</small></div>`;
  if(f.k==="mine"){const it=f.it;return `<div class="epr" data-open="${it.id}"><div class="mini">${posterHTML(it,false)}</div><div class="eb"><b>${esc(it.title)}</b><span class="dim">${esc(it.type||"Фильм")} · <span class="epb">в ваших планах</span></span></div>${date}</div>`}
  const x=f.x;XREG.set(x.k,x);
  const g=[...new Set((x.g||[]).flatMap(i=>TG[i]||[]))].slice(0,2).join(", ");
  return `<div class="epr" data-cprev="${x.k}"><div class="mini">${x.p?`<img loading="lazy" src="${tmdbImg(x.p,"w92")}" alt="">`:`<span class="ph0">${esc(initials(x.title))}</span>`}</div><div class="eb"><b>${esc(x.title)}</b><span class="dim">Премьера фильма${g?" · "+esc(g):""}</span></div>${date}<button class="btn sm" data-cadd="${x.k}">＋ В планы</button></div>`;
}
function epsRow(E,mode){
  const {it,a,cnt}=E,n=a.next,l=a.last;
  const poster=`<div class="mini">${posterHTML(segIt(it,isArc(it)||mode==="ready"||!n?segNow(it):n.s),false)}</div>`;
  if(mode==="ready")return `<div class="epr" data-open="${it.id}">${poster}<div class="eb"><b>${esc(it.title)}</b><span class="dim">Вышло ещё ${cnt.behind} ${plural(cnt.behind,"серия","серии","серий")}${l?` · последняя ${epsTag(l)}`:""}</span></div><button class="btn sm pri" data-ep="${it.id}">＋1 серия</button></div>`;
  if(mode==="soon"){const dd=epsDays(n.d);return `<div class="epr" data-open="${it.id}">${poster}<div class="eb"><b>${esc(it.title)}</b><span class="dim">${epsTag(n)}${n.n?` «${esc(n.n)}»`:""}</span></div><div class="epd">${esc(epsDate(n.d))}<small class="dim">${epsWhen(dd)}</small></div></div>`}
  const why=/ended|canceled/i.test(a.st)?(/canceled/i.test(a.st)?"Сериал закрыт":"Сериал завершён"):"Дата следующей серии пока не объявлена";
  return `<div class="epr" data-open="${it.id}">${poster}<div class="eb"><b>${esc(it.title)}</b><span class="dim">${why}${l?` · последняя ${epsTag(l)}`:""}</span></div></div>`;
}
function epsIcs(){
  const z=d=>d.replace(/-/g,""),nx=d=>{const t=new Date(d+"T00:00:00");t.setDate(t.getDate()+1);return t.getFullYear()+String(t.getMonth()+1).padStart(2,"0")+String(t.getDate()).padStart(2,"0")};
  const esc2=t=>String(t).replace(/[\\;,]/g,m=>"\\"+m).replace(/\n/g," ");
  const L=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Лисьи оценки//Календарь//RU","CALSCALE:GREGORIAN"];
  const ev=(uid,d,sum)=>L.push("BEGIN:VEVENT",`UID:${uid}@lisi-ocenki`,`DTSTAMP:${new Date().toISOString().replace(/[-:]/g,"").slice(0,15)}Z`,`DTSTART;VALUE=DATE:${z(d)}`,`DTEND;VALUE=DATE:${nx(d)}`,`SUMMARY:${esc2(sum)}`,"END:VEVENT");
  for(const {it,a} of epsEntries()){const n=a.next;if(n&&epsDays(n.d)>=0)ev(`eps-${it.id}-${n.s}-${n.e}`,n.d,it.title+" · "+epsTag(n)+(n.n?" «"+n.n+"»":""))}
  for(const f of epsFilms()){const t=f.k==="mine"?f.it.title:f.x.title;ev(`film-${f.k==="mine"?f.it.id:f.x.k.replace(":","-")}`,f.d,t+" · премьера")}
  L.push("END:VCALENDAR");
  return L.join("\r\n");
}
function epsPaint(){
  const box=document.getElementById("epsBody");if(!box)return;
  if(!apiKey("tmdb")){box.innerHTML=`<div class="panel"><h3>Нужен ключ TMDB</h3><p class="muted" style="margin:6px 0 0">Даты выхода серий и премьер берутся из TMDB. Ключ добавляется во вкладке <a href="#data">«Данные»</a>.</p></div>`;return}
  const F=["tv","movie","plans"].includes(UI.epsF)?UI.epsF:"all";
  const all=contList(),tv=all.filter(x=>{const r=castRef(x.it);return r&&r.type==="tv"}),noRef=all.length-tv.length;
  const RS=F==="plans"?epsRelSet():null;
  const E=F==="movie"?[]:epsEntries().filter(x=>!RS||epsRel(RS,x.it.title,x.it.ext&&x.it.ext.en)),films=(F==="tv"?[]:epsFilms()).filter(f=>!RS||f.k==="mine"&&f.it.status==="planned"||epsRel(RS,f.k==="mine"?f.it.title:f.x.title,f.k==="mine"?(f.it.ext&&f.it.ext.en):f.x.orig));
  const ready=E.filter(x=>x.cnt&&x.cnt.behind>0).sort((a,b)=>b.cnt.behind-a.cnt.behind||cmpRu(a.it.title,b.it.title));
  const ev=[...E.filter(x=>x.a.next&&epsDays(x.a.next.d)>=0).map(e=>({d:e.a.next.d,t:e.it.title,html:epsRow(e,"soon")})),
            ...films.map(f=>({d:f.d,t:f.k==="mine"?f.it.title:f.x.title,html:epsFilmRow(f)}))].sort((a,b)=>a.d.localeCompare(b.d)||cmpRu(a.t,b.t));
  const rest=E.filter(x=>!ready.includes(x)&&!(x.a.next&&epsDays(x.a.next.d)>=0)).sort((a,b)=>cmpRu(a.it.title,b.it.title));
  const grp=[["Сегодня и завтра",d=>d<=1],["На этой неделе",d=>d>1&&d<7],["В ближайший месяц",d=>d>=7&&d<31],["Позже",d=>d>=31]];
  const prog=EPS.run?`<p class="dim" style="margin:0 0 10px">⏳ Загружаю даты${EPS.total?`: ${EPS.done} из ${EPS.total}`:""}…</p>`:"";
  const sec=(h,rows)=>rows.length?`<section class="eps-s"><h3>${h} <span class="nb">${rows.length}</span></h3><div class="eps-l">${rows.join("")}</div></section>`:"";
  const empty=!EPS.run&&!ready.length&&!ev.length&&!rest.length;
  box.innerHTML=prog+
    sec("Уже вышло — можно смотреть",ready.map(r=>epsRow(r,"ready")))+
    grp.map(([h,f])=>sec(h,ev.filter(x=>f(epsDays(x.d))).map(x=>x.html))).join("")+
    (rest.length?`<details class="eps-s eps-rest"><summary>Сериалы без новых серий <span class="nb">${rest.length}</span></summary><div class="eps-l">${rest.map(r=>epsRow(r,"rest")).join("")}</div></details>`:"")+
    (empty?`<div class="empty">${F==="plans"?"Из ваших планов и связанных с ними проектов ничего не выходит. Добавьте фильм с будущей датой выхода или проект из вселенной, которую ждёте.":F==="movie"?"Громких премьер не нашлось.":F==="tv"?(all.length?"Нет серий с известной датой выхода.":"Здесь появятся сериалы из «Продолжить просмотр»."):"Пока нечего показать: нет сериалов в просмотре и ожидаемых фильмов."}${EPS.premErr?" Премьеры не загрузились — нажмите «Обновить».":""}</div>`:"")+
    (EPS.premErr&&!empty&&F!=="tv"?`<p class="rnote" style="margin:0 0 10px">⚠ Громкие премьеры не загрузились (нет связи с TMDB). Нажмите «↻ Обновить».</p>`:"")+
    (noRef&&F!=="movie"?`<p class="dim" style="font-size:12.5px;margin:14px 0 0">${noRef} ${plural(noRef,"сериал","сериала","сериалов")} без привязки к TMDB — для них даты неизвестны. Откройте «✎ Изменить» и выберите проект через поиск.</p>`:"");
}
function vEps(){
  setTimeout(()=>{epsLoad(false);epsPaint()},0);
  const F=["tv","movie","plans"].includes(UI.epsF)?UI.epsF:"all";
  return `<div class="ptitle"><div><h1>Планы</h1><p>Новые серии ваших сериалов и громкие премьеры фильмов</p></div></div>
  ${planSwitch()}
  <div class="toolbar"><div class="chips" data-ui="epsF"><button class="chip ${F==="all"?"on":""}" data-v="all">Всё</button><button class="chip ${F==="tv"?"on":""}" data-v="tv">Серии</button><button class="chip ${F==="movie"?"on":""}" data-v="movie">Фильмы</button><button class="chip ${F==="plans"?"on":""}" data-v="plans" title="Только проекты из ваших планов и то, что с ними связано: части одной серии или вселенной">В планах</button></div><div class="sp"></div><button class="btn sm" id="epsRefresh" title="Загрузить данные заново">↻ Обновить</button><button class="btn sm" id="epsIcs" title="Скачать серии и премьеры в календарь (.ics)">📆 В календарь</button></div>
  <div id="epsBody"></div>`;
}
document.addEventListener("click",e=>{
  const r=e.target.closest&&e.target.closest("#epsRefresh,#epsIcs");if(!r)return;
  e.stopPropagation();e.preventDefault();
  if(r.id==="epsRefresh"){EPS.data.clear();EPS.prem=null;epsLoad(true);return}
  const txt=epsIcs();if(!/BEGIN:VEVENT/.test(txt)){toast("Пока нет серий и премьер с известной датой");return}
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([txt],{type:"text/calendar;charset=utf-8"}));a.download="vyhod-serij.ics";document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);
  toast("Календарь скачан — откройте файл, чтобы добавить серии и премьеры в календарь телефона");
},true);
/* ---- журнал просмотров: it.wl=[{d,k,s,e}] — k: "e" серия, "s" сезон/арка досмотрены, "f" фильм или сериал досмотрены.
   Хранится прямо в записи, поэтому синхронизируется с облаком вместе с ней. Старые записи подтягиваются из дат просмотра. ---- */
function wlog(it,k,s,e,d){
  if(!it||!Array.isArray(DB.items)||!DB.items.includes(it))return;
  d=String(d||todayStr()).slice(0,10);const L=it.wl||(it.wl=[]);
  if(L.some(x=>x.d===d&&x.k===k&&(x.s??null)===(s??null)&&(x.e??null)===(e??null)))return;
  const o={d,k};if(s!=null)o.s=s;if(e!=null)o.e=e;L.push(o);
}
const HIST_RE=/^\d{4}-\d\d-\d\d/;
function histEvents(){
  const out=[];let undated=0;
  for(const it of DB.items){
    if(isProp(it)||it.past)continue;
    const wl=Array.isArray(it.wl)?it.wl:[];
    const sd=new Map((it.seasons||[]).filter(x=>HIST_RE.test(x.watchedAt||"")).map(x=>[x.n,String(x.watchedAt).slice(0,10)]));
    const wd=it.status==="watched"&&HIST_RE.test(it.watchedAt||"")?String(it.watchedAt).slice(0,10):null;
    for(const x of wl){
      if(!x||!HIST_RE.test(x.d||""))continue;
      if(x.k==="s"&&sd.has(x.s))continue;
      if(x.k==="f"&&(wd||it.status!=="watched"))continue;
      out.push({d:x.d,it,k:x.k,s:x.s??null,e:x.e??null});
    }
    for(const[n,d]of sd)out.push({d,it,k:"s",s:n,e:null});
    if(wd)out.push({d:wd,it,k:"f",s:null,e:null});
    else if(it.status==="watched"&&!wl.some(x=>x.k==="f")){const dt=itemDate(it);if(dt&&!isNaN(dt))out.push({d:dt.getFullYear()+"-"+String(dt.getMonth()+1).padStart(2,"0")+"-"+String(dt.getDate()).padStart(2,"0"),it,k:"f",s:null,e:null});else if(hasRatings(it.ratings)||seasonsRated(it).length)undated++}
  }
  out.undated=undated;return out;
}
function histRanges(a){a=[...new Set(a)].sort((x,y)=>x-y);const r=[];let i=0;while(i<a.length){let j=i;while(j+1<a.length&&a[j+1]===a[j]+1)j++;r.push(j>i?`${a[i]}–${a[j]}`:String(a[i]));i=j+1}return r}
function histLines(it,evs){
  const L=[],seg=n=>isArc(it)?`Арка «${segName(it,n)}»`:`Сезон ${n}`;
  const eps=new Map();
  for(const x of evs)if(x.k==="e"){const key=x.s==null?0:x.s;(eps.get(key)||eps.set(key,[]).get(key)).push(x.e)}
  for(const[sn,list]of [...eps].sort((a,b)=>a[0]-b[0])){const r=histRanges(list),n=new Set(list).size;L.push({k:"e",t:`${sn?seg(sn)+" · ":""}${n===1?"серия":"серии"} ${r.join(", ")}`})}
  for(const x of evs.filter(x=>x.k==="s").sort((a,b)=>a.s-b.s))L.push({k:"s",t:isArc(it)?`${seg(x.s)} досмотрена`:`${seg(x.s)} досмотрен`});
  for(const x of evs.filter(x=>x.k==="r"))L.push({k:"f",t:x.s!=null?`${seg(x.s)}: пересмотрели`:"Пересмотрели"});
  if(evs.some(x=>x.k==="f"))L.push({k:"f",t:it.kind==="series"?"Сериал досмотрен":"Фильм посмотрели"});
  return L;
}
function histMonthOf(d){return String(d).slice(0,7)}
function vHist(){
  const F=UI.histF==="tv"||UI.histF==="movie"?UI.histF:"all";
  const HE=histEvents(),undated=HE.undated||0,all=HE.filter(x=>F==="all"||(F==="tv"?x.it.kind==="series":x.it.kind!=="series"));
  const today=todayStr(),byDay=new Map();
  for(const x of all)(byDay.get(x.d)||byDay.set(x.d,[]).get(x.d)).push(x);
  let M=/^\d{4}-\d\d$/.test(UI.histM||"")?UI.histM:"";
  if(!M){const ds=[...byDay.keys()].sort();M=histMonthOf(ds.length?ds[ds.length-1]:today)}
  const [Y,Mo]=M.split("-").map(Number),first=new Date(Y,Mo-1,1),dim=new Date(Y,Mo,0).getDate(),lead=(first.getDay()+6)%7;
  const mv=n=>{const d=new Date(Y,Mo-1+n,1);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")};
  const inM=[...byDay.keys()].filter(d=>histMonthOf(d)===M).sort();
  let sel=UI.histD&&histMonthOf(UI.histD)===M&&byDay.has(UI.histD)?UI.histD:"";
  if(!sel)sel=byDay.has(today)&&histMonthOf(today)===M?today:(inM.length?inM[inM.length-1]:"");
  const cells=[];for(let i=0;i<lead;i++)cells.push(`<i class="hc hc0"></i>`);
  for(let d=1;d<=dim;d++){
    const ds=M+"-"+String(d).padStart(2,"0"),ev=byDay.get(ds)||[],cls=["hc"];
    if(ds===today)cls.push("td");if(ds===sel)cls.push("sel");if(ev.length)cls.push("has");
    const kinds=["f","s","e"].filter(k=>ev.some(x=>x.k===k||k==="f"&&x.k==="r")),n=new Set(ev.map(x=>x.it.id)).size;
    cells.push(ev.length?`<button class="${cls.join(" ")}" data-v="${ds}" title="${n} ${plural(n,"проект","проекта","проектов")}"><b>${d}</b><span class="hd">${kinds.map(k=>`<i class="hk-${k}"></i>`).join("")}</span><small>${n}</small></button>`:`<span class="${cls.join(" ")}"><b>${d}</b></span>`);
  }
  const mon=inM.flatMap(d=>byDay.get(d)),mi=new Set(mon.map(x=>x.it.id)),films=new Set(mon.filter(x=>x.k==="f"&&x.it.kind!=="series").map(x=>x.it.id)).size,eps=mon.filter(x=>x.k==="e").length,sn=mon.filter(x=>x.k==="s").length;
  const sum=mon.length?[mi.size?`${mi.size} ${plural(mi.size,"проект","проекта","проектов")}`:"",films?`${films} ${plural(films,"фильм","фильма","фильмов")}`:"",eps?`${eps} ${plural(eps,"серия","серии","серий")}`:"",sn?`${sn} ${plural(sn,"сезон","сезона","сезонов")}`:""].filter(Boolean).join(" · "):"В этом месяце ничего не отмечено";
  let day="";
  if(sel){
    const ev=byDay.get(sel)||[],g=new Map();for(const x of ev)(g.get(x.it.id)||g.set(x.it.id,[]).get(x.it.id)).push(x);
    const dt=new Date(sel+"T00:00:00"),WD=["воскресенье","понедельник","вторник","среда","четверг","пятница","суббота"],MG=["января","февраля","марта","апреля","мая","июня","июля","августа","сентября","октября","ноября","декабря"];
    day=`<section class="eps-s"><h3>${dt.getDate()} ${MG[dt.getMonth()]}, ${WD[dt.getDay()]} <span class="nb">${g.size}</span></h3><div class="eps-l">${[...g.values()].map(evs=>{const it=evs[0].it,L=histLines(it,evs),sg=new Set(evs.map(x=>x.s));return `<div class="epr" data-open="${it.id}"><div class="mini">${posterHTML(segIt(it,sg.size===1?[...sg][0]:null),false)}</div><div class="eb"><b>${esc(it.title)}</b>${L.map(l=>`<span class="hl hl-${l.k}">${esc(l.t)}</span>`).join("")}</div></div>`}).join("")}</div></section>`;
  }else day=`<div class="empty">${all.length?"Выберите день с отметкой в календаре.":"Здесь появятся фильмы и серии, которые вы отметите просмотренными: «＋1 серия», «Смотрели — оценить» и т. п."}</div>`;
  return `<div class="ptitle"><div><h1>Планы</h1><p>Что и когда вы уже посмотрели</p></div></div>
  ${planSwitch()}
  <div class="toolbar"><div class="chips" data-ui="histF"><button class="chip ${F==="all"?"on":""}" data-v="all">Всё</button><button class="chip ${F==="tv"?"on":""}" data-v="tv">Серии</button><button class="chip ${F==="movie"?"on":""}" data-v="movie">Фильмы</button></div><div class="sp"></div>
    <div class="hnav" data-ui="histM"><button class="btn sm icon" data-v="${mv(-1)}" title="Предыдущий месяц" id="hPrev">‹</button><b class="hmn">${MONTHS[Mo-1]} ${Y}</b><button class="btn sm icon" data-v="${mv(1)}" title="Следующий месяц" id="hNext">›</button></div>
    ${M!==histMonthOf(today)?`<div class="chips" data-ui="histM"><button class="chip" data-v="${histMonthOf(today)}" id="hToday">Сегодня</button></div>`:""}</div>
  <p class="dim" style="margin:0 0 10px">${esc(sum)}</p>
  <div class="hgrid"><div class="hwd">${["Пн","Вт","Ср","Чт","Пт","Сб","Вс"].map(w=>`<span>${w}</span>`).join("")}</div><div class="hdays" data-ui="histD" id="hDays">${cells.join("")}</div></div>
  <p class="hleg"><span><i class="hk-f"></i>досмотрели</span><span><i class="hk-s"></i>сезон</span><span><i class="hk-e"></i>серии</span></p>
  ${day}
  ${undated?`<p class="dim" style="font-size:12.5px;margin:14px 0 0">${undated} ${plural(undated,"просмотренный проект","просмотренных проекта","просмотренных проектов")} без даты — укажите её в «✎ Изменить», и они появятся в календаре.</p>`:""}`;
}
/* ---- «Ещё» на телефоне: всплывающий список редких вкладок ---- */
function moreClose(){const m=document.getElementById("morePop");if(m)m.remove();const b=document.getElementById("moreBtn");if(b)b.setAttribute("aria-expanded","false")}
function moreOpen(){
  if(document.getElementById("morePop")){moreClose();return}
  const L=TABS.filter(t=>t.more&&!tabHidden(t.id));
  const m=document.createElement("div");m.id="morePop";m.className="morepop";m.setAttribute("role","menu");
  m.innerHTML=L.map(t=>`<a href="#${t.id}" role="menuitem" class="${UI.tab===t.id?"on":""}"><span class="ic"><i class="ico ico-${t.id}"></i></span>${esc(t.n)}</a>`).join("")||`<p class="dim" style="margin:8px 12px">Все вкладки скрыты в настройках.</p>`;
  document.body.appendChild(m);
  const b=document.getElementById("moreBtn");if(b)b.setAttribute("aria-expanded","true");
}
document.addEventListener("click",e=>{
  const b=e.target.closest&&e.target.closest("#moreBtn");
  if(b){e.preventDefault();e.stopPropagation();moreOpen();return}
  if(document.getElementById("morePop")&&!(e.target.closest&&e.target.closest("#morePop")&&!e.target.closest("#morePop a")))moreClose();
},true);
window.addEventListener("hashchange",moreClose);
document.addEventListener("keydown",e=>{if(e.key==="Escape")moreClose()});

/* ============ Кассовые сборы: фильмы TMDB с фильтрами (жанр, годы, язык, сортировка) ============ */
const BOX={key:"",list:[],page:0,pages:1,tot:0,run:false,err:""};
const BOX_SORTS=[["revenue.desc","По сборам"],["vote_average.desc","По рейтингу TMDB"],["popularity.desc","По популярности"],["primary_release_date.desc","Сначала новые"]];
const BOX_LANGS=[["","Любой язык"],["en","Английский"],["ru","Русский"],["uk","Украинский"],["ja","Японский"],["ko","Корейский"],["zh","Китайский"],["fr","Французский"],["de","Немецкий"],["es","Испанский"],["it","Итальянский"],["hi","Хинди"]];
function boxParams(){
  const sort=BOX_SORTS.some(x=>x[0]===UI.boxSort)?UI.boxSort:"revenue.desc";
  const P={language:"ru-RU",include_adult:"false",sort_by:sort};
  if(UI.boxGenre)P.with_genres=String(UI.boxGenre);
  let a=+UI.boxFrom||0,b=+UI.boxTo||0;if(a&&b&&a>b)[a,b]=[b,a];
  if(a)P["primary_release_date.gte"]=a+"-01-01";
  if(b)P["primary_release_date.lte"]=b+"-12-31";
  else if(sort==="primary_release_date.desc")P["primary_release_date.lte"]=todayStr();
  if(UI.boxLang)P.with_original_language=UI.boxLang;
  if(sort==="vote_average.desc")P["vote_count.gte"]="1000";
  if(sort==="primary_release_date.desc")P["vote_count.gte"]="50";
  return P;
}
async function boxMoney(){
  const need=BOX.list.filter(o=>!MET.has(o.k));let i=0;
  const work=async()=>{while(i<need.length){const o=need[i++];try{await metaGet({type:"movie",id:o.id})}catch(_){MET.set(o.k,{b:null,r:null,wd:"",imdb:"",err:1})}boxPaint()}};
  await Promise.all([work(),work(),work(),work()]);
}
async function boxLoad(more){
  if(!apiKey("tmdb")){boxPaint();return}
  if(BOX.run)return;
  const P=boxParams(),key=JSON.stringify(P);
  if(!more&&BOX.key===key&&BOX.page>0){boxPaint();boxMoney();return}
  if(BOX.key!==key||!more)Object.assign(BOX,{key,list:[],page:0,pages:1,tot:0,err:""});
  if(BOX.page>=BOX.pages)return;
  BOX.run=true;boxPaint();
  try{
    const page=BOX.page+1,ck="box:"+key+":"+page;
    let r=await cacheGet(ck,12*3600e3);
    if(!r){const d=await tmdbGet("/discover/movie",{...P,page});r={res:(d.results||[]).filter(x=>x.poster_path).map(x=>{const o=catNorm(x,"movie");o.ov=String(o.ov||"").slice(0,220);return o}),pages:Math.min(d.total_pages||1,25),tot:d.total_results||0};cachePut(ck,r)}
    if(BOX.key!==key)return;
    BOX.page=page;BOX.pages=r.pages;BOX.tot=r.tot;
    for(const o of r.res)if(!BOX.list.some(x=>x.k===o.k))BOX.list.push(o);
  }catch(e){if(BOX.key===key)BOX.err=e.message==="Failed to fetch"?"нет связи с TMDB":e.message}
  finally{BOX.run=false}
  boxPaint();boxMoney();
}
function boxRow(o,n,ix){
  XREG.set(o.k,o);
  const m=MET.get(o.k),st=catState(o,ix),g=[...new Set((o.g||[]).flatMap(i=>TG[i]||[]))].slice(0,3).join(", ");
  const roi=m&&isNum(m.b)&&isNum(m.r)?m.r/m.b:null;
  const money=!m?`<span class="dim">⏳</span>`:isNum(m.r)?`<b>${fmtMoney(m.r)}</b>`:`<span class="dim">нет данных</span>`;
  const sub=m&&isNum(m.b)?`бюджет ${fmtMoney(m.b)}${roi?` · ×${roi>=10?Math.round(roi):roi.toFixed(1).replace(".",",")}`:""}`:"";
  const stt=st?`<span class="epb">${st.status==="watched"?(isSolo(st)?"только "+esc(soloTxt(st)):"смотрели"):st.status==="watching"?"смотрим":"в планах"}</span>`:"";
  return `<div class="epr bxr" data-cprev="${o.k}"><span class="bxn">${n}</span><div class="mini">${o.p?`<img loading="lazy" src="${tmdbImg(o.p,"w92")}" alt="">`:`<span class="ph0">${esc(initials(o.title))}</span>`}</div><div class="eb"><b>${esc(o.title)}</b><span class="dim">${o.y||"—"}${g?" · "+esc(g):""}${isNum(o.v)&&o.vc>=50?` · ★ ${o.v.toFixed(1)}`:""} ${stt}</span></div><div class="epd">${money}<small class="dim">${esc(sub)}</small></div></div>`;
}
function boxPaint(){
  const box=document.getElementById("boxBody");if(!box)return;
  if(!apiKey("tmdb")){box.innerHTML=`<div class="panel"><h3>Нужен ключ TMDB</h3><p class="muted" style="margin:6px 0 0">Сборы и бюджеты берутся из TMDB. Ключ добавляется во вкладке <a href="#data">«Данные»</a>.</p></div>`;return}
  const ix=catIndex(),my=UI.boxMy==="mine"||UI.boxMy==="new"?UI.boxMy:"all";
  const L=BOX.list.filter(o=>{if(my==="all")return true;const st=catState(o,ix),w=st&&st.status==="watched"&&!isSolo(st);return my==="mine"?w:!w});
  const err=BOX.err?`<p class="rnote">⚠ ${esc(BOX.err)} <button class="btn sm" id="boxRetry">Повторить</button></p>`:"";
  const more=BOX.page<BOX.pages&&BOX.page>0?`<p style="margin:12px 0 0"><button class="btn" id="boxMore" ${BOX.run?"disabled":""}>${BOX.run?"⏳ Загружаю…":"Показать ещё"}</button></p>`:"";
  box.innerHTML=err+(BOX.run&&!BOX.list.length?`<p class="dim">⏳ Загружаю…</p>`:L.length?`<p class="dim" style="margin:0 0 10px">${BOX.tot?`Найдено ${BOX.tot.toLocaleString("ru-RU")} ${plural(BOX.tot,"фильм","фильма","фильмов")} · показано ${BOX.list.length}`:`Показано ${BOX.list.length}`}${my!=="all"?` · по фильтру: ${L.length}`:""}</p><div class="eps-l">${L.map(o=>boxRow(o,BOX.list.indexOf(o)+1,ix)).join("")}</div>${more}`:(BOX.err?"":`<div class="empty">${BOX.list.length?"По этому фильтру среди загруженных фильмов ничего нет — попробуйте «Показать ещё» или другой фильтр.":"Ничего не нашлось. Попробуйте другие годы или жанр."}</div>${more}`));
}
function vBox(){
  const bv=boxViewCur();if(bv==="an")return vBoxAn();if(bv==="now")return vBoxNow();if(bv==="yr")return vBoxYr();
  if(UI.boxSrc!=="world")return vBoxUs();
  setTimeout(()=>{boxLoad(false)},0);
  const yr=new Date().getFullYear(),years=[];for(let y=yr;y>=1920;y--)years.push(y);
  const sel=(key,opts,cur,title)=>`<select class="inp" data-uis="${key}" title="${title}">${opts.map(([v,n])=>`<option value="${esc(String(v))}" ${String(cur||"")===String(v)?"selected":""}>${esc(n)}</option>`).join("")}</select>`;
  const my=UI.boxMy==="mine"||UI.boxMy==="new"?UI.boxMy:"all";
  const sort=BOX_SORTS.some(x=>x[0]===UI.boxSort)?UI.boxSort:"revenue.desc";
  const active=!!(UI.boxGenre||UI.boxFrom||UI.boxTo||UI.boxLang||sort!=="revenue.desc"||my!=="all");
  return `<div class="ptitle"><div><h1>Кассовые сборы</h1><p>Фильмы мира по сборам, рейтингу и популярности — с фильтрами по жанру, годам и языку</p></div></div>
  ${boxSwitch()}${boxSrcSeg()}
  <div class="toolbar bxf">
    ${sel("boxGenre",[["","Все жанры"],...CG_MOVIE],UI.boxGenre,"Жанр")}
    ${sel("boxFrom",[["","Год от"],...years.map(y=>[y,y])],UI.boxFrom,"Год выхода: с")}
    ${sel("boxTo",[["","Год до"],...years.map(y=>[y,y])],UI.boxTo,"Год выхода: по")}
    ${sel("boxLang",BOX_LANGS,UI.boxLang,"Язык оригинала")}
    ${sel("boxSort",BOX_SORTS,sort,"Сортировка")}
    ${active?`<button class="btn sm ghost" id="boxReset">Сбросить</button>`:""}
  </div>
  <div class="toolbar"><div class="chips" data-ui="boxMy"><button class="chip ${my==="all"?"on":""}" data-v="all">Все</button><button class="chip ${my==="new"?"on":""}" data-v="new">Мы не смотрели</button><button class="chip ${my==="mine"?"on":""}" data-v="mine">Мы смотрели</button></div></div>
  <div id="boxBody"></div>`;
}
document.addEventListener("click",e=>{
  const r=e.target.closest&&e.target.closest("#boxMore,#boxRetry,#boxReset");if(!r)return;
  e.stopPropagation();e.preventDefault();
  if(r.id==="boxReset"){for(const k of["boxGenre","boxFrom","boxTo","boxLang","boxSort","boxMy"])delete UI[k];saveUI();render();return}
  if(r.id==="boxRetry"){BOX.err="";boxLoad(true);return}
  boxLoad(true);
},true);

/* ============ Кассовые сборы → Аналитика: сборы по дням (прокат США, Box Office Mojo) ============
   Файл boxoffice.json лежит рядом с сайтом; его раз в день обновляет сборщик tools/boxoffice.py
   (GitHub Actions). Суммы в файле — в тысячах долларов. */
const BXA={db:null,run:false,err:"",byI:null,st:new Map(),ru:new Map(),ruQ:new Set(),q:"",res:null,qRun:false,dbTried:false};
const BXA_MAX=6;
window.addEventListener("resize",()=>{const b=document.getElementById("bxaBody");if(b&&BXA.db&&Math.abs(b.clientWidth-(BXA.cw||0))>12){clearTimeout(BXA.rt);BXA.rt=setTimeout(bxaPaint,150)}});
async function bxaLoad(){
  if(BXA.db||BXA.run)return;
  BXA.run=true;BXA.err="";
  try{
    const r=await fetch("boxoffice.json?d="+todayStr(),{cache:"no-cache"});
    if(!r.ok)throw new Error(r.status===404?"nofile":"сайт ответил "+r.status);
    const j=await r.json();if(!j||!j.films)throw new Error("файл повреждён");
    BXA.db=j;BXA.byI=new Map();
    for(const f of Object.values(j.films)){f.t=String(f.t||"").replace(/\s+\(\d{4}\)\s*$/,"");f.o=String(f.o||"")}
    BXA.pool=null;BXA.rk=null;BXA.imK="";
    for(const[rl,f]of Object.entries(j.films)){if(!f.i)continue;const o=BXA.byI.get(f.i);if(!o||bxaStat(o).tot<bxaStat(rl).tot)BXA.byI.set(f.i,rl)}
  }catch(e){BXA.err=e.message==="Failed to fetch"||/file:|URL scheme/i.test(e.message)?"nofile":e.message}
  finally{BXA.run=false}
  bxaPaint();
}
const bxaF=rl=>BXA.db&&BXA.db.films[rl];
function bxaDate(o,i){const d=new Date(o+"T00:00:00");d.setDate(d.getDate()+i);return d}
/* статистика фильма: суммы в долларах */
function bxaStat(rl){
  if(BXA.st.has(rl))return BXA.st.get(rl);
  const f=bxaF(rl);if(!f)return null;
  const d=f.d.map(v=>v==null?null:v*1000),cum=[];let s=0,best=0,bestI=0;
  d.forEach((v,i)=>{s+=v||0;cum.push(s);if((v||0)>best){best=v;bestI=i}});
  const tot=s+(f.r||0)*1000;
  const hit=m=>{const i=cum.findIndex(c=>c>=m);return i<0?null:i+1};
  /* уикенды: пятница–воскресенье, первый — с первой пятницы не раньше премьеры */
  const wk=[];const o=new Date(f.o+"T00:00:00"),fri=(5-o.getDay()+7)%7;
  for(let st=fri;st<d.length&&wk.length<6;st+=7){let w=0,any=false;for(let k=st;k<st+3&&k<d.length;k++)if(d[k]!=null){w+=d[k];any=true}if(any)wk.push(w)}
  const o3=d.slice(0,3).reduce((a,v)=>a+(v||0),0);
  const r={tot,best,bestI,cum,d,w1:wk[0]||o3,w2:wk[1]??null,drop2:wk[0]&&wk[1]!=null?wk[1]/wk[0]-1:null,o3,
    m100:hit(1e8),m250:hit(2.5e8),m500:hit(5e8),m1b:hit(1e9),days:d.length,legs:(wk[0]||o3)>0?tot/(wk[0]||o3):null};
  BXA.st.set(rl,r);return r;
}
/* русское название и постер — через TMDB по IMDb-номеру */
async function bxaRuGet(rl){
  const f=bxaF(rl);if(!f||BXA.ru.has(rl)||BXA.ruQ.has(rl)||!apiKey("tmdb"))return;
  BXA.ruQ.add(rl);
  /* нет номера IMDb — ищем по названию и году премьеры */
  const key=f.i?"find:"+f.i:"find:"+normT(f.t)+f.o.slice(0,4);
  try{
    let c=await cacheGet(key,60*864e5);
    if(!c){let m=null;
      if(f.i)m=((await tmdbGet(`/find/${f.i}`,{external_source:"imdb_id",language:"ru-RU"})).movie_results||[])[0];
      else{const r=await tmdbGet("/search/movie",{query:f.t,language:"ru-RU",region:"US"}),q=normT(f.t),y=+f.o.slice(0,4);
        m=(r.results||[]).filter(x=>normT(x.original_title)===q||normT(x.title)===q).map(x=>[Math.abs((+String(x.release_date||"").slice(0,4)||0)-y),x]).filter(x=>x[0]<=1).sort((a,b)=>a[0]-b[0]||(b[1].popularity||0)-(a[1].popularity||0)).map(x=>x[1])[0]||null}
      c={m:m?{id:m.id,title:m.title,original_title:m.original_title,release_date:m.release_date,poster_path:m.poster_path,vote_average:m.vote_average,vote_count:m.vote_count,genre_ids:m.genre_ids,overview:m.overview}:null};cachePut(key,c)}
    BXA.ru.set(rl,c.m?catNorm(c.m,"movie"):null);
  }catch(_){BXA.ru.set(rl,null)}
  bxaSoon();
}
let bxaT=0;const bxaSoon=()=>{clearTimeout(bxaT);bxaT=setTimeout(bxaPaint,250)};
const bxaName=rl=>{const x=BXA.ru.get(rl),f=bxaF(rl);if(x&&x.title)return x.title;const it=bxaItem(rl);return it?it.title:f?f.t:rl};
const bxaYear=rl=>{const f=bxaF(rl);return f?f.o.slice(0,4):""};
function bxaSel(){
  if(!Array.isArray(UI.bxaSel)){UI.bxaSel=bxaRunning().slice(0,3);UI.bxaCol={}}
  UI.bxaSel=UI.bxaSel.filter(rl=>bxaF(rl)).slice(0,BXA_MAX);
  const C=UI.bxaCol&&typeof UI.bxaCol==="object"?UI.bxaCol:(UI.bxaCol={});
  for(const k of Object.keys(C))if(!UI.bxaSel.includes(k))delete C[k];
  for(const rl of UI.bxaSel)if(!C[rl]){const used=new Set(Object.values(C));for(let i=1;i<=BXA_MAX;i++)if(!used.has(i)){C[rl]=i;break}}
  return UI.bxaSel;
}
function bxaAdd(rl){const S=bxaSel();if(S.includes(rl))return;if(S.length>=BXA_MAX){toast(`Сравнивать можно до ${BXA_MAX} фильмов — уберите один`);return}S.push(rl);bxaSel();saveUI();bxaPaint()}
function bxaRm(rl){UI.bxaSel=bxaSel().filter(x=>x!==rl);bxaSel();saveUI();bxaPaint()}
/* что сейчас в прокате: последние данные не старше 5 дней от даты обновления, по сборам за последнюю неделю */
function bxaRunning(){
  if(!BXA.db)return[];const up=new Date((BXA.db.upd||todayStr())+"T00:00:00");
  return Object.entries(BXA.db.films).filter(([,f])=>f.last&&(up-new Date(f.last+"T00:00:00"))/864e5<=5)
    .map(([rl,f])=>[rl,f.d.slice(-7).reduce((a,v)=>a+(v||0),0)]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
}
/* наши фильмы из базы, которые есть в файле: по IMDb-номеру, а без него — по английскому названию и году */
function bxaMap(){
  if(!BXA.byI)return new Map();const k=DB.items.length+"|"+MET.size;if(BXA.imK===k)return BXA.im;
  const T=new Map();for(const[rl,f]of Object.entries(BXA.db.films)){const q=normT(f.t)+"|"+f.o.slice(0,4),p=T.get(q);if(!p||bxaStat(p).tot<bxaStat(rl).tot)T.set(q,rl)}
  const m=new Map();
  for(const it of DB.items){if(it.kind==="series")continue;const r=castRef(it),mt=r&&r.type==="movie"?MET.get(refKey(r)):null;
    let rl=(mt&&mt.imdb&&BXA.byI.get(mt.imdb))||(it.ext&&it.ext.imdbId&&BXA.byI.get(it.ext.imdbId))||null;
    if(!rl&&it.ext&&it.ext.en&&it.year)for(const y of[it.year,it.year+1,it.year-1]){rl=T.get(normT(it.ext.en)+"|"+y);if(rl)break}
    if(rl&&!m.has(rl))m.set(rl,it.id)}
  BXA.imK=k;BXA.im=m;return m;
}
function bxaItem(rl){const id=bxaMap().get(rl);return id?DB.items.find(i=>i.id===id)||null:null}
function bxaMine(){const out=[];for(const rl of bxaMap().keys()){const it=bxaItem(rl);if(it)out.push({it,rl})}return out}
async function bxaMineLoad(){
  if(BXA.dbTried||!apiKey("tmdb"))return;BXA.dbTried=true;
  const need=finRefs("money").filter(it=>!MET.has(refKey(castRef(it)))).slice(0,80);let i=0;
  const work=async()=>{while(i<need.length){const it=need[i++];try{await metaGet(castRef(it))}catch(_){}}};
  await Promise.all([work(),work(),work()]);bxaSoon();
}
async function bxaSearch(q){
  q=String(q||"").trim();BXA.q=q;if(!q){BXA.res=null;bxaPaint();return}
  const n=normT(q),loc=[];
  for(const[rl,f]of Object.entries(BXA.db.films)){const x=BXA.ru.get(rl);if(normT(f.t).includes(n)||(x&&normT(x.title).includes(n)))loc.push(rl)}
  loc.sort((a,b)=>bxaStat(b).tot-bxaStat(a).tot);
  BXA.res=loc.slice(0,8);BXA.qRun=!!apiKey("tmdb");bxaPaint();
  if(!apiKey("tmdb"))return;
  try{
    const r=await tmdbGet("/search/movie",{query:q,language:"ru-RU",include_adult:"false"});
    const L=(r.results||[]).slice(0,8);
    await Promise.all(L.map(async x=>{try{const m=await metaGet({type:"movie",id:x.id});if(m.imdb&&BXA.byI.has(m.imdb)){const rl=BXA.byI.get(m.imdb);if(!BXA.ru.get(rl))BXA.ru.set(rl,catNorm(x,"movie"));if(BXA.q===q&&!BXA.res.includes(rl))BXA.res.push(rl)}}catch(_){}}));
  }catch(_){}
  if(BXA.q===q){BXA.qRun=false;BXA.res.sort((a,b)=>bxaStat(b).tot-bxaStat(a).tot);bxaPaint()}
}
const bxaM=v=>v==null?"—":fmtMoney(v);
const bxaPct=v=>v==null?"—":(v>0?"+":v<0?"−":"")+Math.abs(Math.round(v*100))+"%";
const bxaX=v=>v==null?"—":"×"+(v>=10?String(Math.round(v)):v.toFixed(1).replace(".",","));
const bxaDays=v=>v==null?"—":v+" "+plural(v,"день","дня","дней");
/* график: несколько фильмов, ось X — день проката, одна ось Y */
function bxaChart(S){
  const metric=["cum","day","wk"].includes(UI.bxaMet)?UI.bxaMet:"cum",R=UI.bxaR==="10"||UI.bxaR==="30"||UI.bxaR==="60"?+UI.bxaR:0;
  const ser=S.map(rl=>{const s=bxaStat(rl);let v;
    if(metric==="cum")v=s.cum.map((c,i)=>s.d.slice(0,i+1).some(x=>x!=null)?c:null);
    else if(metric==="day")v=s.d.slice();
    else v=s.d.map((x,i)=>i>=7&&x!=null&&s.d[i-7]?x/s.d[i-7]-1:null);
    return{rl,c:UI.bxaCol[rl],v}});
  const N=R||Math.max(...ser.map(s=>s.v.length));
  ser.forEach(s=>s.v=s.v.slice(0,N));
  const vals=ser.flatMap(s=>s.v).filter(v=>v!=null);
  if(!vals.length)return `<p class="dim">Для выбранного показателя нет данных.</p>`;
  let lo=metric==="wk"?Math.max(-1,Math.min(...vals)):0,hi=metric==="wk"?Math.min(1.5,Math.max(0,...vals)):Math.max(...vals);
  if(hi<=lo)hi=lo+1;
  const nice=x=>{const p=Math.pow(10,Math.floor(Math.log10(x))),m=x/p;return(m<=1?1:m<=2?2:m<=2.5?2.5:m<=5?5:10)*p};
  const step=nice((hi-lo)/4);lo=Math.floor(lo/step)*step;hi=Math.ceil(hi/step)*step;
  const bw=(document.getElementById("bxaBody")||{}).clientWidth||760,W=Math.max(300,Math.round(bw-14)),H=window.innerWidth<=820?240:300,L=bw<520?62:74,Rr=68,T=12,B=30,pw=W-L-Rr,ph=H-T-B;BXA.cw=bw;
  const x=i=>L+(N<=1?pw/2:i/(N-1)*pw),y=v=>T+ph-(Math.max(lo,Math.min(hi,v))-lo)/(hi-lo)*ph;
  const fy=v=>metric==="wk"?bxaPct(v).replace("+0%","0%"):v===0?"0":fmtMoney(v);
  let g="";for(let v=lo;v<=hi+step/2;v+=step){const yy=y(v).toFixed(1);g+=`<line x1="${L}" x2="${W-Rr}" y1="${yy}" y2="${yy}" class="bxa-gl${Math.abs(v)<1e-9?" z":""}"/><text x="${L-8}" y="${yy}" class="bxa-yt">${esc(fy(v))}</text>`}
  const xs=[];const xstep=N<=12?1:N<=35?7:N<=75?14:30;for(let i=0;i<N;i+=xstep)xs.push(i);
  g+=xs.map(i=>`<text x="${x(i).toFixed(1)}" y="${H-8}" class="bxa-xt">${i+1}</text>`).join("");
  const lines=ser.map(s=>{let p="",on=false;s.v.forEach((v,i)=>{if(v==null){on=false;return}p+=(on?"L":"M")+x(i).toFixed(1)+" "+y(v).toFixed(1);on=true});return `<path d="${p}" class="bxa-ln" style="stroke:var(--bx${s.c})"/>`}).join("");
  const segs=s=>{const out=[];let cur=[];s.v.forEach((v,i)=>{if(v==null){if(cur.length)out.push(cur);cur=[];return}cur.push([x(i),y(v)])});if(cur.length)out.push(cur);return out};
  const base=y(Math.max(lo,Math.min(hi,0)));
  const defs=metric==="wk"?"":`<defs>${ser.map(s=>`<linearGradient id="bxg${s.c}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--bx${s.c})" stop-opacity=".16"/><stop offset="1" stop-color="var(--bx${s.c})" stop-opacity="0"/></linearGradient>`).join("")}</defs>`;
  const areas=metric==="wk"?"":ser.map(s=>segs(s).filter(q=>q.length>1).map(q=>`<path d="M${q[0][0].toFixed(1)} ${base.toFixed(1)}${q.map(p=>`L${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("")}L${q[q.length-1][0].toFixed(1)} ${base.toFixed(1)}Z" fill="url(#bxg${s.c})"/>`).join("")).join("");
  const ends=ser.map(s=>{let i=-1;for(let k=s.v.length-1;k>=0;k--)if(s.v[k]!=null){i=k;break}return i<0?null:{c:s.c,x:x(i),y:y(s.v[i]),t:metric==="wk"?bxaPct(s.v[i]):fmtMoney(s.v[i])}}).filter(Boolean);
  const lab=ends.map(e=>({...e,ly:e.y})).sort((a,b)=>a.ly-b.ly);for(let k=1;k<lab.length;k++)if(lab[k].ly-lab[k-1].ly<13)lab[k].ly=lab[k-1].ly+13;
  const endsSvg=ends.map(e=>`<circle cx="${e.x.toFixed(1)}" cy="${e.y.toFixed(1)}" r="3.6" class="bxa-ed" style="fill:var(--bx${e.c})"/>`).join("")+lab.map(e=>`<text x="${(e.x+8).toFixed(1)}" y="${e.ly.toFixed(1)}" class="bxa-el">${esc(e.t)}</text>`).join("");
  BXA.chart={ser,N,metric};
  return `<div class="bxa-ch" id="bxaCh"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="График сборов по дням проката">${defs}${g}${areas}${lines}${endsSvg}<line id="bxaCx" class="bxa-cx" x1="0" x2="0" y1="${T}" y2="${T+ph}" visibility="hidden"/><rect x="${L}" y="${T}" width="${pw}" height="${ph}" fill="transparent" id="bxaHit" data-l="${L}" data-pw="${pw}" data-w="${W}"/></svg><div class="bxa-tip" id="bxaTip" hidden></div></div>
  <p class="bxa-cap">День проката · 1 — день премьеры в США</p>`;
}
document.addEventListener("pointermove",e=>{
  const h=e.target&&e.target.id==="bxaHit"?e.target:null,tip=document.getElementById("bxaTip"),cx=document.getElementById("bxaCx");
  if(!tip||!cx||!BXA.chart)return;
  if(!h){tip.hidden=true;cx.setAttribute("visibility","hidden");return}
  const svg=h.ownerSVGElement,bb=svg.getBoundingClientRect(),W=+h.dataset.w,L=+h.dataset.l,pw=+h.dataset.pw;
  const sx=(e.clientX-bb.left)/bb.width*W,{ser,N,metric}=BXA.chart;
  const i=Math.max(0,Math.min(N-1,Math.round((sx-L)/pw*(N-1))));
  const xx=L+(N<=1?pw/2:i/(N-1)*pw);cx.setAttribute("x1",xx);cx.setAttribute("x2",xx);cx.setAttribute("visibility","visible");
  const rows=ser.map(s=>({s,v:s.v[i]})).sort((a,b)=>(b.v??-1e18)-(a.v??-1e18));
  tip.innerHTML=`<div class="bxa-th">День ${i+1}</div>`+rows.map(({s,v})=>{const f=bxaF(s.rl),dd=bxaDate(f.o,i);return `<div class="bxa-tr"><i style="background:var(--bx${s.c})"></i><span>${esc(bxaName(s.rl))}</span><b>${v==null?"—":metric==="wk"?bxaPct(v):fmtMoney(v)}</b><small>${dd.toLocaleDateString("ru-RU",{day:"numeric",month:"short"})}</small></div>`}).join("");
  tip.hidden=false;
  const cb=document.getElementById("bxaCh").getBoundingClientRect(),px=xx/W*bb.width+bb.left-cb.left;
  tip.style.left=Math.min(cb.width-tip.offsetWidth-4,Math.max(4,px+14))+"px";
  if(px+14+tip.offsetWidth>cb.width)tip.style.left=Math.max(4,px-14-tip.offsetWidth)+"px";
},{passive:true});
function bxaFilmBtn(rl,cls){const on=bxaSel().includes(rl);return `<button type="button" class="chip sm ${cls||""}${on?" on":""}" data-bxa-${on?"rm":"add"}="${rl}" title="${on?"Убрать из сравнения":"Добавить в сравнение"}">${on?"✓ ":"＋ "}${esc(bxaName(rl))} <small>${bxaYear(rl)}</small></button>`}
function bxaPaint(){
  const box=document.getElementById("bxaBody");if(!box)return;
  if(BXA.run&&!BXA.db){box.innerHTML=`<p class="dim">⏳ Загружаю сборы по дням…</p>`;return}
  if(!BXA.db){box.innerHTML=BXA.err==="nofile"?`<div class="panel"><h3>Сборов по дням пока нет</h3><p class="muted" style="margin:6px 0 0">Файл <code>boxoffice.json</code> создаёт сборщик на GitHub (<code>tools/boxoffice.py</code>) — он запускается раз в день. Если сайт открыт как файл с компьютера, а не по адресу GitHub Pages, загрузить его не получится.</p></div>`:`<p class="rnote">⚠ ${esc(BXA.err||"не удалось загрузить")} <button class="btn sm" data-bxa-retry="1">Повторить</button></p>`;return}
  const bv=boxViewCur();if(bv==="now")return nowPaint(box);if(bv==="yr")return yrPaint(box);if(bv==="top")return usPaint(box);
  const S=bxaSel(),met=["cum","day","wk"].includes(UI.bxaMet)?UI.bxaMet:"cum",R=["10","30","60"].includes(UI.bxaR)?UI.bxaR:"all";
  S.forEach(bxaRuGet);
  const nF=Object.keys(BXA.db.films).length,up=BXA.db.upd?new Date(BXA.db.upd+"T00:00:00").toLocaleDateString("ru-RU",{day:"numeric",month:"long"}):"";
  const seg=(k,cur,opts)=>`<div class="seg">${opts.map(([v,n])=>`<button type="button" data-bxu="${k}:${v}" class="${cur===v?"on":""}">${n}</button>`).join("")}</div>`;
  const run=bxaRunning().slice(0,8),mine=bxaMine().filter(x=>!S.includes(x.rl)).slice(0,12);
  run.forEach(bxaRuGet);
  const chips=S.map(rl=>`<span class="bxa-sel"><i style="background:var(--bx${UI.bxaCol[rl]})"></i><a href="#" data-bxp="${rl}">${esc(bxaName(rl))}</a> <small>${bxaYear(rl)}</small><button type="button" data-bxa-rm="${rl}" aria-label="Убрать">✕</button></span>`).join("");
  const stats=S.map(rl=>({rl,s:bxaStat(rl)}));
  const cards=stats.length?`<div class="bxa-cards">${stats.map(({rl,s})=>`<article class="bxa-card" style="--c:var(--bx${UI.bxaCol[rl]})"><div class="bxa-cn"><a href="#" data-bxp="${rl}">${esc(bxaName(rl))}</a> <small>${bxaYear(rl)}</small></div><div class="bxa-big">${bxaM(s.tot)}<small>итог в США</small></div><dl><div title="Сборы первого уикенда (пт–вс)"><dt>Старт</dt><dd>${bxaM(s.w1)}</dd></div><div><dt>Лучший день</dt><dd>${bxaM(s.best)}<small> · ${s.bestI+1}-й</small></dd></div><div title="Изменение сборов второго уикенда к первому"><dt>2-й уикенд</dt><dd class="${s.drop2!=null&&s.drop2<-.6?"bxa-bad":""}">${bxaPct(s.drop2)}</dd></div><div title="За сколько дней фильм собрал $100 млн в США"><dt>До $100 млн</dt><dd>${bxaDays(s.m100)}</dd></div><div title="Итог, делённый на первый уикенд: чем больше, тем дольше фильм держался"><dt>Запас хода</dt><dd>${s.days>9?bxaX(s.legs):"—"}</dd></div></dl></article>`).join("")}</div>`:"";
  const hl=[];
  if(stats.length>1){
    const by=(f,dir=1)=>stats.filter(x=>f(x.s)!=null).sort((a,b)=>dir*(f(b.s)-f(a.s)))[0];
    const a=by(s=>s.m100?-s.m100:null);if(a)hl.push(["Быстрее всех до $100 млн",a.rl,bxaDays(a.s.m100)]);
    const b=by(s=>s.drop2!=null?-s.drop2:null);if(b&&b.s.drop2<0)hl.push(["Сильнее всех просел на втором уикенде",b.rl,bxaPct(b.s.drop2)]);
    const c=by(s=>s.legs);if(c)hl.push(["Дольше всех держался",c.rl,"итог в "+bxaX(c.s.legs).slice(1)+" раза больше первого уикенда"]);
    const d=by(s=>s.w1);if(d)hl.push(["Лучший старт",d.rl,bxaM(d.s.w1)+" за первый уикенд"]);
  }
  const res=BXA.res,open=UI.bxaPick==="1"||!S.length||!!BXA.q;
  box.innerHTML=`<p class="bxa-note">Прокат в США по данным Box Office Mojo · ${nF} ${plural(nF,"фильм","фильма","фильмов")}${up?` · обновлено ${up}`:""}. Мировых сборов по дням в открытом доступе нет.</p>
  <div class="chips bxq"><span class="dim">Быстрый набор:</span>${[["run","Лидеры проката"],["sim","Лидер и похожие на него"],["start","Рекордные старты"],["year","Топ этого года"]].map(([k,n])=>`<button type="button" class="chip" data-bxset="${k}">${n}</button>`).join("")}</div>
  <section class="bxa-hero">
    <div class="bxa-top"><div class="bxa-sels">${chips||`<span class="dim">Выберите до ${BXA_MAX} фильмов для сравнения</span>`}</div><button type="button" class="chip sm bxa-addb${open?" on":""}" data-bxu="bxaPick:${open&&S.length&&!BXA.q?0:1}">＋ Фильм</button></div>
    ${open?`<div class="bxa-pick"><input class="inp" id="bxaQ" value="${esc(BXA.q)}" placeholder="Найти фильм по названию" autocomplete="off">
      ${res?`<div class="bxa-res">${res.length?res.map(rl=>bxaFilmBtn(rl)).join(""):BXA.qRun?"":`<span class="dim">В файле сборов такого фильма нет. Его можно добавить в <code>tools/box-extra.txt</code> (IMDb-номер).</span>`}${BXA.qRun?`<span class="dim">⏳ ищу…</span>`:""}</div>`:""}
      ${run.length?`<div class="bxa-q"><span class="dim">Сейчас в прокате</span><div class="bxa-row">${run.map(rl=>bxaFilmBtn(rl)).join("")}</div></div>`:""}
      ${mine.length?`<div class="bxa-q"><span class="dim">Из вашей базы</span><div class="bxa-row">${mine.map(x=>bxaFilmBtn(x.rl)).join("")}</div></div>`:""}</div>`:""}
  </section>
  ${S.length?`<div class="bxa-ctl">${seg("bxaMet",met,[["cum","Накопленные"],["day","По дням"],["wk","Неделя к неделе"]])}${seg("bxaR",R,[["10","10 дней"],["30","30"],["60","60"],["all","Весь прокат"]])}</div>
  ${bxaChart(S)}${met==="wk"?`<p class="bxa-cap" style="margin-top:2px">Сколько фильм собрал в этот день по сравнению с тем же днём неделей раньше: −50% значит, что сборы упали вдвое.</p>`:""}
  ${hl.length?`<div class="bxa-ins">${hl.map(([t,rl,v])=>`<div style="--c:var(--bx${UI.bxaCol[rl]})"><span>${t}</span><b>${esc(bxaName(rl))}</b><em>${v}</em></div>`).join("")}</div>`:""}${cards}`:""}`;
  const q=document.getElementById("bxaQ");
  if(q){if(BXA.focus){q.focus();q.setSelectionRange(q.value.length,q.value.length);BXA.focus=false}
    q.addEventListener("input",()=>{clearTimeout(q.t);q.t=setTimeout(()=>{BXA.focus=true;bxaSearch(q.value)},350)})}
  if(!BXA.dbTried)bxaMineLoad();
}
document.addEventListener("click",e=>{
  const t=e.target.closest&&e.target.closest("[data-bxa-add],[data-bxa-rm],[data-bxu],[data-bxa-retry],[data-bxa-open]");if(!t)return;
  e.preventDefault();e.stopPropagation();
  if(t.dataset.bxaAdd)return bxaAdd(t.dataset.bxaAdd);
  if(t.dataset.bxaRm)return bxaRm(t.dataset.bxaRm);
  if(t.dataset.bxaRetry){BXA.err="";bxaLoad();return}
  if(t.dataset.bxaOpen){const x=BXA.ru.get(t.dataset.bxaOpen);if(x){XREG.set(x.k,x);catPreview(x.k)}return}
  const[k,v]=t.dataset.bxu.split(":");UI[k]=v;saveUI();bxaPaint();
},true);
/* ============ Кассовые сборы → «Сейчас в прокате» ============
   Те же данные boxoffice.json (прокат США по дням). Для каждого фильма, который идёт сейчас:
   день проката, сумма, последние 7 дней против предыдущих 7, последний уикенд (пт–вс) против предыдущего,
   «вердикт» об удержании, грубый прогноз итога и столбики последних 4 недель. */
const boxViewCur=()=>["top","an","now","yr"].includes(UI.boxView)?UI.boxView:"now";
const NOW_SORTS=[["wk","По сборам за неделю"],["tot","По сумме"],["new","Сначала новые"],["hold","Лучше держатся"]];
const NOW_TOP=20;
const nowIso=dt=>dt.getFullYear()+"-"+String(dt.getMonth()+1).padStart(2,"0")+"-"+String(dt.getDate()).padStart(2,"0");
const nowDiff=(a,b)=>Math.round((new Date(b+"T00:00:00")-new Date(a+"T00:00:00"))/864e5);
const nowAdd=(a,n)=>{const d=new Date(a+"T00:00:00");d.setDate(d.getDate()+n);return nowIso(d)};
const nowDM=s=>new Date(s+"T00:00:00").toLocaleDateString("ru-RU",{day:"numeric",month:"short"}).replace(".","");
const nowWD=["вс","пн","вт","ср","чт","пт","сб"];
const NOW_CACHE=new Map();
function nowStat(rl){
  const f=bxaF(rl),s=bxaStat(rl);if(!f||!s)return null;
  const ck=rl+"|"+(BXA.db.upd||"");if(NOW_CACHE.has(ck))return NOW_CACHE.get(ck);
  const d=s.d,n=d.length;let li=n-1;while(li>=0&&d[li]==null)li--;
  if(li<0){NOW_CACHE.set(ck,null);return null}
  const sum=(a,b)=>{let t=0,c=0;for(let i=Math.max(0,a);i<=Math.min(b,li);i++)if(d[i]!=null){t+=d[i];c++}return c?t:null};
  const w7=sum(li-6,li),p7=li>=13?sum(li-13,li-7):null;
  const wow=w7!=null&&p7?w7/p7-1:null;
  /* последний завершённый уикенд: воскресенье не позже последнего дня данных */
  let e=-1;for(let i=li;i>=Math.max(0,li-6);i--)if(bxaDate(f.o,i).getDay()===0){e=i;break}
  const wkE=e>=2?sum(e-2,e):null,pk=e>=9?sum(e-9,e-7):null,wkd=wkE!=null&&pk?wkE/pk-1:null;
  const lastDate=nowIso(bxaDate(f.o,li)),days=nowDiff(f.o,todayStr())+1;
  const first=e>=2&&e-2<7&&pk==null;           /* это первый уикенд фильма */
  const hv=wkd!=null?wkd:(days>=9?wow:null);   /* главное число «удержания» */
  let verdict=null;
  if(hv==null)verdict=["new","Новинка"];
  else if(hv>=-.30)verdict=["great","Отлично держится"];
  else if(hv>=-.45)verdict=["good","Держится хорошо"];
  else if(hv>=-.60)verdict=["avg","Обычное падение"];
  else verdict=["bad","Резко просел"];
  if(days<=4)verdict=["new","Новинка"];
  const long=days>21&&(hv==null||d.length>=150);
  if(long)verdict=["long","Долгий прокат"];
  const fc=d.length>=150?null:bxFc(rl),proj=fc&&fc.m>s.tot*1.01?fc.m:null;
  const bars=[];for(let i=Math.max(0,li-27);i<=li;i++){const dt=bxaDate(f.o,i),g=dt.getDay();bars.push({v:d[i],date:nowIso(dt),wk:g===5||g===6||g===0,g})}
  const r={rl,f,tot:s.tot,li,lastDate,days,w7,p7,wow,wkE,pk,wkd,first,hv,verdict,proj,fc,long,bars,
    wkDates:e>=2?nowDM(nowIso(bxaDate(f.o,e-2)))+"–"+nowDM(nowIso(bxaDate(f.o,e))):""};
  NOW_CACHE.set(ck,r);return r;
}
/* ---- прогноз итога по похожим прокатам ----
   Берём 25 фильмов, у которых старт, падение от уикенда к уикенду, сезон и годы ближе всего,
   и смотрим, во сколько раз вырос их итог после этого же дня. Проверено на 845 фильмах с 2015 года:
   медианная ошибка ≈15% после первого уикенда, 6% на 10-й день, 4% на 17-й. */
const bxFri=o=>(5-new Date(o+"T00:00:00").getDay()+7)%7;
const bxDone=rl=>{const f=bxaF(rl);return !!f&&(f.d.length>=150||nowDiff(f.last||f.o,BXA.db.upd||todayStr())>=21)};
function bxRun(rl){
  const f=bxaF(rl),s=bxaStat(rl);if(!f||!s)return null;const wk=[];
  for(let st=bxFri(f.o);st+2<s.d.length&&wk.length<20;st+=7)wk.push({e:st+2,v:(s.d[st]||0)+(s.d[st+1]||0)+(s.d[st+2]||0)});
  return{rl,f,s,wk,mo:+f.o.slice(5,7),y:+f.o.slice(0,4)};
}
function bxPool(){return BXA.pool||(BXA.pool=Object.keys(BXA.db.films).filter(bxDone).map(bxRun).filter(x=>x&&x.wk[0]&&x.wk[0].v>=3e6&&x.wk[0].e<9))}
function bxFc(rl){
  const x=bxRun(rl);if(!x||!x.wk[0]||x.wk[0].e>8||!(x.wk[0].v>0))return null;
  let n=x.s.d.length;while(n&&x.s.d[n-1]==null)n--;const W=x.wk.filter(w=>w.e<n),c=x.s.cum[n-1];if(!W.length||!c)return null;
  const L=[];
  for(const y of bxPool()){if(y.rl===rl||y.wk.length<W.length||y.s.cum.length<Math.min(n,20))continue;
    let d=Math.abs(Math.log(W[0].v/y.wk[0].v))*.35;
    for(let i=1;i<W.length&&i<8;i++){const a=W[i].v/W[i-1].v,b=y.wk[i].v/y.wk[i-1].v;if(!(a>0)||!(b>0)){d=NaN;break}d+=Math.abs(Math.log(a/b))*(i===W.length-1?1.6:.8)}
    if(!(d>=0))continue;
    d+=Math.min((x.mo-y.mo+12)%12,(y.mo-x.mo+12)%12)*.05+Math.abs(x.y-y.y)*.008;L.push([d,y])}
  L.sort((a,b)=>a[0]-b[0]);
  const T=L.slice(0,25).map(([,y])=>({rl:y.rl,v:c*y.s.tot/y.s.cum[Math.min(n,y.s.cum.length)-1]})).filter(t=>isFinite(t.v));if(T.length<8)return null;
  const V=T.map(t=>t.v).sort((a,b)=>a-b),q=p=>V[Math.min(V.length-1,Math.floor(p*V.length))];
  return{m:Math.max(c,q(.5)),lo:Math.max(c,q(.15)),hi:q(.85),sim:T.slice(0,5).map(t=>t.rl),n};
}
const nowDelta=v=>v==null?"":v>=1.5?`<span class="now-up">▲ в ${(v+1).toFixed(v<9?1:0).replace(".",",")} раза больше</span>`:`<span class="${v>=0?"now-up":"now-dn"}">${v>=0?"▲":"▼"} ${bxaPct(v).replace("+","")}</span>`;
const nowDeltaW=nowDelta;
function nowSpark(x){
  const B=x.bars,mx=Math.max(1,...B.map(b=>b.v||0)),W=118,H=36,bw=W/Math.max(14,B.length),gap=Math.min(1.2,bw*.2);
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMinYMax meet" aria-label="Сборы по дням, последние ${B.length} дн.">${B.map((b,i)=>{
    const h=b.v==null?0:Math.max(1,b.v/mx*(H-2));
    return `<rect class="${b.wk?"bk":"bw"}" x="${(i*bw).toFixed(1)}" y="${(H-h).toFixed(1)}" width="${Math.max(1,bw-gap).toFixed(1)}" height="${h.toFixed(1)}" rx="1"><title>${nowWD[b.g]} ${nowDM(b.date)} — ${b.v==null?"нет данных":fmtMoney(b.v)}</title></rect>`}).join("")}</svg><small>${B.length} дн. · уикенды ярче</small>`;
}
const nowSt=(rl,ix)=>{const o=BXA.ru.get(rl);return bxaItem(rl)||(o&&catState(o,ix))||null};
function nowPic(rl,w="w92"){const o=BXA.ru.get(rl),it=bxaItem(rl);return o&&o.p?`<img loading="lazy" src="${tmdbImg(o.p,w)}" alt="">`:it&&it.poster?posterHTML(it,false):`<span class="ph0" style="background:linear-gradient(150deg,hsl(${hashStr(bxaF(rl).t)%360} 38% 34%),hsl(${(hashStr(bxaF(rl).t)+50)%360} 42% 17%))">${esc(initials(bxaName(rl)))}</span>`}
function nowStatusOf(x,ix){
  const st=nowSt(x.rl,ix);
  if(!st)return"";
  const t=st.status===PROP?"🤝 на согласовании":st.status==="watched"?(isSolo(st)?"👤 только "+esc(soloTxt(st)):"✓ смотрели"):st.status==="watching"?"▶ смотрим":"🗓 в планах";
  return `<span class="now-v mine">${t}</span>`;
}
/* бюджет и окупаемость: порог ≈ ×2,5 бюджета (кинотеатры забирают около половины, плюс маркетинг) */
function nowBud(x){
  const o=BXA.ru.get(x.rl),m=o&&MET.get(o.k),f=bxaF(x.rl),b=m&&isNum(m.b)&&m.b>0?m.b:f&&f.b?f.b*1000:0;
  if(!b)return null;
  const wm=Math.max(m&&isNum(m.r)?m.r:0,f&&f.ww?f.ww*1000:0),wr=wm>x.tot*1.001,gross=wr?wm:x.tot,be=b*2.5,mult=gross/b;
  return{b,wr,gross,be,mult,pr:Math.min(1,gross/be),ok:gross>=be,hit:mult>=4};
}
const nowX=v=>"×"+(v>=10?String(Math.round(v)):v.toFixed(1).replace(".",","));
async function nowMeta(rl){
  if(!apiKey("tmdb")||NOWQ.has(rl))return;const o=BXA.ru.get(rl);if(!o||MET.has(o.k))return;
  NOWQ.add(rl);
  try{await metaGet({type:"movie",id:o.id})}catch(_){MET.set(o.k,{b:null,r:null,wd:"",imdb:"",err:1})}
  bxaSoon();
}
const NOWQ=new Set();
function nowRow(x,n,ix){
  return `<article class="now-r" data-bxp="${x.rl}"><i class="now-n">${n}</i><div class="mini">${nowPic(x.rl)}</div>
    <div class="now-t1"><b>${esc(bxaName(x.rl))}</b><div class="now-tg"><span class="now-v ${x.verdict[0]}" title="${x.hv==null?"Мало данных для сравнения":"Падение сборов: "+(x.wkd!=null?"уикенд к уикенду":"неделя к неделе")+" "+bxaPct(x.hv)}">${x.verdict[1]}</span>${nowStatusOf(x,ix)}<span class="now-day">${x.days}-й день</span></div></div>
    <div class="now-g">
    <div class="now-m"><span>Всего в США</span><b>${bxaM(x.tot)}</b><small>${x.proj?`≈ ${bxaM(x.proj)} к финалу`:x.long?"основные сборы собраны":""}</small></div>
    <div class="now-m"><span>7 дней</span><b>${x.long&&x.f.d.length>=150?"—":bxaM(x.w7)}</b><small>${x.wow!=null?nowDelta(x.wow):""}</small></div>
    <div class="now-m"><span>${x.first?"Первый уикенд":"Уикенд"}</span><b>${x.long&&x.f.d.length>=150?"—":bxaM(x.wkE)}</b><small>${x.wkd!=null?nowDeltaW(x.wkd):x.first?"дебют":""}</small></div></div>
    <div class="now-sp">${x.f.d.length>=150?"":nowSpark(x)}</div></article>`;
}
function nowPod(x,n,ix){
  const u=nowBud(x);
  return `<article class="pod" data-bxp="${x.rl}"><div class="pod-p">${nowPic(x.rl,"w342")}<i>${n}</i></div><div class="pod-b">
    <h3>${esc(bxaName(x.rl))}</h3><div class="now-tg"><span class="now-v ${x.verdict[0]}">${x.verdict[1]}</span>${nowStatusOf(x,ix)}</div>
    <div class="pod-m"><b>${bxaM(x.tot)}</b><span>за ${x.days} ${plural(x.days,"день","дня","дней")} в США</span></div>
    ${x.proj?`<div class="pod-f"><span>Прогноз итога</span><b>≈ ${bxaM(x.proj)}</b><small>${bxaM(x.fc.lo)} – ${bxaM(x.fc.hi)}</small></div>`:""}
    <div class="now-sp">${nowSpark(x)}</div>
    ${u?`<div class="now-bd${u.ok?" ok":""}" title="Порог окупаемости ≈ ×2,5 бюджета. ${u.wr?"Считаются мировые сборы":"Считаются только сборы в США"}"><i class="bar"><i style="width:${(u.pr*100).toFixed(0)}%"></i></i><span>бюджет ${fmtMoney(u.b)} · ${u.ok?"окупился":nowX(u.mult)+(u.wr?"":" только США")}</span></div>`:""}</div></article>`;
}
function nowTable(L,ix){
  const th=(a)=>`<th>${a}</th>`;
  return `<div class="now-tw"><table class="now-tb"><thead><tr>${th("№")}<th>Фильм</th>${th("Дней в кино")}${th("Всего")}${th("7 дней")}${th("к пред. неделе")}${th("Уикенд")}${th("к пред. уикенду")}${th("Прогноз итога")}${th("Бюджет")}${th("Окупаемость")}${th("Удержание")}</tr></thead><tbody>
  ${L.map((x,i)=>`<tr><td>${i+1}</td><td><a href="#" data-bxp="${x.rl}" style="color:var(--tx);text-decoration:none">${esc(bxaName(x.rl))}</a></td><td><b>${x.days}</b></td><td>${bxaM(x.tot)}</td><td>${bxaM(x.w7)}</td><td>${nowDelta(x.wow)||"—"}</td><td>${bxaM(x.wkE)}</td><td>${nowDeltaW(x.wkd)||"—"}</td><td>${x.proj?"≈ "+bxaM(x.proj):"—"}</td><td>${(u=>u?bxaM(u.b):"—")(nowBud(x))}</td><td>${(u=>u?nowX(u.mult)+(u.hit?" 🔥":u.ok?" ✓":" · "+Math.round(u.pr*100)+"%"):"—")(nowBud(x))}</td><td><span class="now-v ${x.verdict[0]}">${x.verdict[1]}</span></td></tr>`).join("")}</tbody></table></div>`;
}
/* суммарные сборы всех идущих фильмов по дням: стопка «топ-5 + остальные» */
/* график проката: столбик — день, части — фильмы. Три лидера недели и четвёртый, у кого больше всего сборов за период, остальное — серым */
function nowMarket(all){
  const bw=(document.getElementById("bxaBody")||{}).clientWidth||760;BXA.cw=bw;
  const asOf=all.reduce((m,x)=>x.lastDate>m?x.lastDate:m,"");if(!asOf)return"";
  const N=bw<520?14:21,dates=Array.from({length:N},(_,k)=>nowAdd(asOf,k-(N-1)));
  const val=(x,dt)=>{const i=nowDiff(x.f.o,dt);const v=i>=0&&i<x.f.d.length?x.f.d[i]:null;return v==null?0:v*1000};
  const full=x=>dates.reduce((a,dt)=>a+val(x,dt),0),wk=all.slice().sort((a,b)=>(b.w7||0)-(a.w7||0)),top=wk.slice(0,3);
  const four=wk.slice(3).map(x=>[full(x),x]).sort((a,b)=>b[0]-a[0])[0];if(four&&four[0]>0)top.push(four[1]);
  const topSet=new Set(top.map(x=>x.rl));
  const cols=dates.map(dt=>{const seg=top.map(x=>val(x,dt)),rest=all.filter(x=>!topSet.has(x.rl)).reduce((a,x)=>a+val(x,dt),0),wd=new Date(dt+"T00:00:00").getDay();return{dt,wd,seg,rest,tot:seg.reduce((a,v)=>a+v,0)+rest}});
  const mx=Math.max(1,...cols.map(c=>c.tot));
  const nice=x=>{const p=Math.pow(10,Math.floor(Math.log10(x))),m=x/p;return(m<=1?1:m<=2?2:m<=2.5?2.5:m<=5?5:10)*p};
  const step=nice(mx/4),hi=Math.ceil(mx/step)*step;
  const nar=bw<760,pad=nar?28:44,W=Math.max(280,Math.round(bw-pad)),H=nar?250:300,L=nar?38:40,T=26,B=nar?42:34,pw=W-L,ph=H-T-B,cw=pw/N,bwid=Math.max(6,Math.min(44,cw*.6)),R=Math.min(5,bwid/3),GAP=2;
  const y=v=>T+ph-v/hi*ph,n1=v=>v.toFixed(1);
  let g="";for(let v=0;v<=hi+step/2;v+=step){const yy=n1(Math.round(y(v))+.5);g+=`<line x1="${L}" x2="${W}" y1="${yy}" y2="${yy}" class="nm-gl"/><text x="${L-10}" y="${yy}" class="nm-yt">${String(Math.round(v/1e5)/10).replace(".",",")}</text>`}
  /* части столбика снизу вверх; тоньше 4 пикселей — сливаем с серым, иначе зазоры съедят их целиком (в подсказке они есть) */
  const parts=c=>{
    const out=[];let small=c.rest;
    c.seg.forEach((v,i)=>{if(v<=0)return;if(v/hi*ph<4&&v<c.tot)small+=v;else out.push([v,i+1])});
    if(small>0)out.push([small,0]);
    if(out.length>1&&out[out.length-1][0]/hi*ph<3){const q=out.pop();out[out.length-1][0]+=q[0]}
    if(c.tot/hi*ph<8&&(out.length>1||small>0))return[[c.tot,0]];   /* делить нечего — один серый столбик */
    return out;
  };
  const seen=new Set(cols.flatMap(c=>parts(c).map(p=>p[1])));   /* в подписи — только то, что видно на графике */
  const col=(c,k)=>{
    const x=L+k*cw+(cw-bwid)/2,P=parts(c),mid=n1(L+k*cw+cw/2),d=new Date(c.dt+"T00:00:00").getDate(),we=c.wd===5||c.wd===6||c.wd===0;let acc=0,b="";
    P.forEach(([v,i],j)=>{
      const last=j===P.length-1,y0=y(acc)-(j?GAP:0),h=Math.max(1.5,y0-y(acc+v)),y1=y0-h,r=last?Math.min(R,h):0;acc+=v;
      b+=`<path class="nm-s${i}" d="M${n1(x)} ${n1(y0)}V${n1(y1+r)}${r?`q0 ${n1(-r)} ${n1(r)} ${n1(-r)}`:""}H${n1(x+bwid-r)}${r?`q${n1(r)} 0 ${n1(r)} ${n1(r)}`:""}V${n1(y0)}z"/>`});
    const tip=[`${nowWD[c.wd]} ${nowDM(c.dt)}|${fmtMoney(c.tot)}`,...top.map((x,i)=>[c.seg[i],`${bxaName(x.rl)}|${fmtMoney(c.seg[i])}`]).filter(q=>q[0]>0).sort((a,b)=>b[0]-a[0]).map(q=>q[1]),...(c.rest>0?[`Остальные|${fmtMoney(c.rest)}`]:[])].join("\n");
    const lab=nar?`<text x="${mid}" y="${H-22}" class="nm-xt">${d}</text><text x="${mid}" y="${H-6}" class="nm-xt wd">${nowWD[c.wd]}</text>`:`<text x="${mid}" y="${H-8}" class="nm-xt">${cw>=42?nowWD[c.wd]+" ":""}${d}</text>`;
    /* крайние подписи суммы прижимаем к краям, чтобы не обрезались */
    const an=k===0?"start":k===N-1?"end":"middle",ax=k===0?n1(L+2):k===N-1?n1(W):mid;
    return `<g class="nm-c${we?" we":""}${k===N-1?" on":""}">${b}<text x="${ax}" y="${n1(Math.max(14,y(c.tot)-9))}" class="nm-v" text-anchor="${an}">${esc(fmtMoney(c.tot))}</text>${lab}<rect x="${n1(L+k*cw)}" y="0" width="${n1(cw)}" height="${H}" fill="transparent" data-tip="${esc(tip)}"/></g>`;
  };
  const lg=[...top.map((x,i)=>[i+1,bxaName(x.rl)]),[0,"Остальные"]].filter(q=>seen.has(q[0])).map(([i,t])=>`<span><i class="nm-s${i}"></i>${esc(t)}</span>`).join("");
  const last7=cols.slice(-7).reduce((a,c)=>a+c.tot,0),prev7=cols.slice(-14,-7).reduce((a,c)=>a+c.tot,0);
  return `<section class="now-ch nm"><div class="nm-h"><h3>Весь прокат по дням</h3><p>США, млн $, последние ${N} дней${N>=14&&prev7?`. За неделю ${nowDelta(last7/prev7-1)}`:""}</p></div>
    <div class="now-lg">${lg}</div>
    <svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Суммарные сборы в США по дням, последние ${N} дней. За последние семь дней ${esc(fmtMoney(last7))}">${g}${cols.map(col).join("")}</svg></section>`;
}
/* нажали на день — его сумма остаётся над столбиком (на телефоне наведения нет) */
document.addEventListener("click",e=>{
  const c=e.target.closest&&e.target.closest(".nm-c");if(!c)return;
  c.parentNode.querySelectorAll(".nm-c.on").forEach(x=>x.classList.remove("on"));c.classList.add("on");
});
function nowPaint(box){
  const sort=NOW_SORTS.some(x=>x[0]===UI.nowSort)?UI.nowSort:"wk",vw=UI.nowV==="tbl"?"tbl":"cards";
  const ix=catIndex();
  const all=bxaRunning().map(nowStat).filter(Boolean);
  all.forEach(x=>bxaRuGet(x.rl));
  const fl=["new","plan","mine"].includes(UI.nowF)?UI.nowF:"all";
  const stOf=x=>nowSt(x.rl,ix),F={all:()=>true,new:x=>x.days<=14,plan:x=>{const s=stOf(x);return s&&(s.status==="planned"||s.status===PROP)},mine:x=>{const s=stOf(x);return s&&(s.status==="watched"||s.status==="watching")}};
  let L=all.filter(F[fl]);
  const ord={wk:(a,b)=>(b.w7||0)-(a.w7||0),tot:(a,b)=>b.tot-a.tot,new:(a,b)=>a.days-b.days,hold:(a,b)=>(b.hv??-9)-(a.hv??-9)};
  if(sort==="hold")L=L.filter(x=>x.hv!=null&&!x.long&&x.w7>=1e6);
  L.sort(ord[sort]);
  const pod=fl==="all"&&sort==="wk"&&vw==="cards"&&L.length>4?3:0;
  const showAll=UI.nowAll==="1",shown=showAll?L:L.slice(0,NOW_TOP);
  shown.forEach(x=>{bxaRuGet(x.rl);nowMeta(x.rl)});
  const up=BXA.db.upd,age=up?nowDiff(up,todayStr()):0,asOf=all.reduce((m,x)=>x.lastDate>m?x.lastDate:m,"");
  const seg=(k,cur,opts)=>`<div class="seg">${opts.map(([v,n])=>`<button type="button" data-bxu="${k}:${v}" class="${cur===v?"on":""}">${n}</button>`).join("")}</div>`;
  /* сводка */
  const live=all.filter(x=>x.f.d.length<150),sum=(k)=>live.reduce((a,x)=>a+(x[k]||0),0),tot7=sum("w7"),prev7=sum("p7"),wkS=sum("wkE"),wkP=sum("pk"),wkD=(live.slice().sort(ord.wk)[0]||{}).wkDates||"";
  const hold=live.filter(x=>x.hv!=null&&x.w7>=5e5&&x.days>=9&&x.hv>-.45).sort(ord.hold),best=hold[0];
  const k=(t,v,s)=>`<div class="kpi"><span>${t}</span><b>${v}</b><small>${s}</small></div>`;
  const kp=`<div class="kpis bxk">${k("Последний уикенд",bxaM(wkS),`${wkD}${wkP?" · "+nowDelta(wkS/wkP-1):""}`)}${k("За 7 дней",bxaM(tot7),prev7?nowDelta(tot7/prev7-1)+(tot7/prev7>=2.5?", чем неделей раньше":" к прошлой неделе"):"")}${k("Сейчас в кино",all.length,`новинок за две недели: ${all.filter(F.new).length}`)}${best?`<div class="kpi" data-bxp="${best.rl}"><span>Лучше всех держится</span><b class="sm">${esc(bxaName(best.rl))}</b><small>${nowDelta(best.hv)} ${best.wkd!=null?"уикенд к уикенду":"за неделю"}</small></div>`:""}</div>`;
  const stale=age>=3?`<p class="rnote" style="margin:0 0 10px">⚠ Файл сборов не обновлялся ${age} ${plural(age,"день","дня","дней")} — сборщик на GitHub, похоже, стоит. «Дней в кино» считаются по сегодняшней дате, а суммы — по последним данным.</p>`:"";
  const cnt=v=>all.filter(F[v]).length;
  box.innerHTML=`${stale}${kp}
  ${pod?`<div class="pods">${shown.slice(0,3).map((x,i)=>nowPod(x,i+1,ix)).join("")}</div>`:""}
  ${betsPanel(live)}
  ${fl==="all"&&all.length?nowMarket(live):""}
  <div class="toolbar bxt"><div class="chips">${[["all","Все"],["new","Новинки"],["plan","В наших планах"],["mine","Мы смотрели"]].map(([v,n])=>`<button type="button" class="chip${fl===v?" on":""}" data-bxu="nowF:${v}">${n} <small>${v==="all"?all.length:cnt(v)}</small></button>`).join("")}</div><div class="sp"></div><select class="inp" data-bxs="nowSort" aria-label="Сортировка">${NOW_SORTS.map(([v,n])=>`<option value="${v}"${v===sort?" selected":""}>${n}</option>`).join("")}</select>${seg("nowV",vw,[["cards","Карточки"],["tbl","Таблица"]])}</div>
  ${shown.length?(vw==="tbl"?nowTable(shown,ix):`<div class="now-l">${shown.slice(pod).map((x,i)=>nowRow(x,i+1+pod,ix)).join("")}</div>`):`<div class="empty">${fl==="plan"?"Из ваших планов сейчас ничего не идёт.":fl==="mine"?"Из просмотренного вами сейчас ничего не идёт.":sort==="hold"?"Пока нет фильмов с достаточными сборами для сравнения.":"Ничего не нашлось."}</div>`}
  ${L.length>NOW_TOP?`<p style="margin:12px 0 0"><button type="button" class="btn" data-bxu="nowAll:${showAll?0:1}">${showAll?`Свернуть до ${NOW_TOP}`:`Показать все ${L.length}`}</button></p>`:""}
  <details class="bxh"><summary>О данных и как читать</summary><p>Прокат в США, Box Office Mojo${asOf?` · суммы по ${nowDM(asOf)}`:""}${up?` · файл обновлён ${nowDM(up)}`:""}. Мировых сборов по дням в открытом доступе нет.</p><p><b>Удержание</b> — сборы уикенда к прошлому уикенду. −30% и лучше — отлично, −45…−60% — обычно, хуже — резкое падение.</p><p><b>Прогноз итога</b> строится по 25 прокатам, похожим на этот по старту, темпу падения и сезону. На прошлых фильмах он обычно ошибался на 15% после первого уикенда, на 6% к 10-му дню и на 4% к 17-му. Вилка рядом — где итог окажется примерно в семи случаях из десяти.</p><p><b>Окупаемость</b> считается от порога ×2,5 бюджета: часть денег остаётся кинотеатрам, ещё есть реклама. Если мировых сборов нет, учитываются только США.</p></details>`;
  if(!BXA.dbTried)bxaMineLoad();
}
function vBoxNow(){
  setTimeout(()=>{if(BXA.db)bxaPaint();else bxaLoad()},0);
  return `<div class="ptitle"><div><h1>Кассовые сборы</h1><p>Что сейчас идёт в кино: сколько дней в прокате, сколько собрали и как держатся</p></div></div>
  ${boxSwitch()}<div id="bxaBody"><p class="dim">⏳ Загружаю…</p></div>`;
}
function vBoxAn(){
  setTimeout(()=>{if(BXA.db)bxaPaint();else bxaLoad()},0);
  return `<div class="ptitle"><div><h1>Кассовые сборы</h1><p>До шести прокатов на одном графике: кто быстрее рос и кто раньше просел</p></div></div>
  ${boxSwitch()}<div id="bxaBody"><p class="dim">⏳ Загружаю…</p></div>`;
}
const BOX_TABS=[["now","В прокате"],["top","Рейтинг"],["yr","Годы и студии"],["an","Сравнение"]];
const boxSwitch=()=>{const v=boxViewCur();return `<div class="plsw"><div class="seg lg" data-ui="boxView">${BOX_TABS.map(([k,n])=>`<button data-v="${k}" class="${v===k?"on":""}">${n}</button>`).join("")}</div></div>`};

/* ============ Кассовые сборы: рейтинг США, годы и студии, паспорт фильма, прогнозы пары ============ */
const STUDIOS=[["Disney",/walt disney|buena vista/i],["Warner Bros.",/warner|new line/i],["Universal",/^universal/i],["Sony",/sony|columbia|tristar|screen gems|revolution/i],["Paramount",/paramount/i],["20th Century",/20th century/i],["Lionsgate",/lionsgate|summit/i],["DreamWorks",/dreamworks/i],["Amazon MGM",/mgm|metro-goldwyn|united artists/i],["Focus",/focus/i],["Searchlight",/searchlight/i],["Miramax",/miramax|dimension/i],["A24",/^a24/i]];
const bxStudio=rl=>{const d=(bxaF(rl)||{}).dist;if(!d)return"";const s=STUDIOS.find(x=>x[1].test(d));return s?s[0]:d};
const bxThr=rl=>{const f=bxaF(rl),s=bxaStat(rl);return f.w>=300&&s.w1?s.w1/f.w:null};
const bxDate=(o,opt)=>new Date(o+"T00:00:00").toLocaleDateString("ru-RU",opt||{day:"numeric",month:"long",year:"numeric"}).replace(/ г\.$/,"");
/* показатели рейтинга: ключ, название, значение, вид, условие */
const US_M=[["tot","Всего в США",rl=>bxaStat(rl).tot,bxaM],["ww","Во всём мире",rl=>{const f=bxaF(rl);return f.ww?Math.max(f.ww*1000,bxaStat(rl).tot):null},bxaM,"Мировые сборы дозаполняются автоматически, порциями раз в день."],["w1","Лучший старт",rl=>bxaStat(rl).w1,bxaM],["best","Лучший день",rl=>bxaStat(rl).best,bxaM],
  ["legs","Дольше держались",rl=>{const s=bxaStat(rl);return s.w1>=1e7&&bxDone(rl)?s.legs:null},bxaX,"Итог, делённый на первый уикенд. Только завершённые прокаты со стартом от $10 млн."],
  ["fall","Сильнее просели",rl=>{const s=bxaStat(rl);return s.w1>=2e7&&s.drop2!=null&&s.drop2<0?-s.drop2:null},v=>bxaPct(-v),"Второй уикенд к первому. Только фильмы со стартом от $20 млн."],
  ["m100","Быстрее до $100 млн",rl=>{const s=bxaStat(rl);return s.m100?-s.m100:null},v=>bxaDays(-v)],
  ["roi","Сборы к бюджету",rl=>{const f=bxaF(rl);return f.b>=1000?Math.max(bxaStat(rl).tot,(f.ww||0)*1000)/(f.b*1000):null},bxaX,"Бюджет от $1 млн. Где мировые сборы ещё не загружены, считаются только США."],
  ["thr","На один кинотеатр",bxThr,bxaM,"Первый уикенд на кинотеатр. Считается от самого широкого показа, поэтому при постепенном выходе число занижено."]];
const boxSrcSeg=()=>`<div class="bxsrc"><div class="seg"><button type="button" data-bxsrc="us" class="${UI.boxSrc!=="world"?"on":""}">США, подробно</button><button type="button" data-bxsrc="world" class="${UI.boxSrc==="world"?"on":""}">Весь мир</button></div></div>`;
const US={n:50,q:""};
function vBoxUs(){
  setTimeout(()=>{if(BXA.db)bxaPaint();else bxaLoad()},0);
  return `<div class="ptitle"><div><h1>Кассовые сборы</h1><p>Рекорды проката США с 2000 года</p></div></div>
  ${boxSwitch()}${boxSrcSeg()}<div id="bxaBody"><p class="dim">⏳ Загружаю…</p></div>`;
}
function usPaint(box){
  const all=Object.keys(BXA.db.films),hasW=all.filter(r=>bxaF(r).ww).length>=30,MM=US_M.filter(m=>m[0]!=="ww"||hasW),M=MM.find(m=>m[0]===UI.usM)||MM[0],ys=[...new Set(all.map(bxaYear))].sort().reverse();
  const y=ys.includes(UI.usY)?UI.usY:"",st=UI.usS||"",mo=+UI.usMo||0,my=["mine","new"].includes(UI.usMy)?UI.usMy:"all",q=normT(US.q||"");
  const cS={};all.forEach(rl=>{const s=bxStudio(rl);if(s)cS[s]=(cS[s]||0)+1});
  const map=bxaMap(),seen=rl=>{const it=map.has(rl)&&bxaItem(rl);return !!it&&(it.status==="watched"||it.status==="watching")};
  let L=all.filter(rl=>(!y||bxaYear(rl)===y)&&(!st||bxStudio(rl)===st)&&(!mo||+bxaF(rl).o.slice(5,7)===mo)&&(my==="all"||(my==="mine")===seen(rl)))
    .map(rl=>({rl,v:M[2](rl)})).filter(x=>x.v!=null&&isFinite(x.v)).sort((a,b)=>b.v-a.v);
  L.forEach((x,i)=>x.n=i+1);const mx=L.length?L[0].v:1,mn=L.length?L[L.length-1].v:0,tot=L.length;
  if(q)L=L.filter(x=>normT(bxaF(x.rl).t).includes(q)||normT(bxaName(x.rl)).includes(q));
  const S=L.slice(0,US.n);S.slice(0,60).forEach(x=>bxaRuGet(x.rl));
  const w=v=>mn<0?14+86*(v-mn)/((mx-mn)||1):Math.max(2,v/mx*100),ix=catIndex(),act=y||st||mo||my!=="all"||US.q;
  const sel=(k,o,c,t)=>`<select class="inp" data-bxs="${k}" aria-label="${t}">${o.map(([v,n])=>`<option value="${esc(String(v))}"${String(c||"")===String(v)?" selected":""}>${esc(n)}</option>`).join("")}</select>`;
  box.innerHTML=`<div class="chips bxm">${MM.map(m=>`<button type="button" class="chip${m===M?" on":""}" data-bxu="usM:${m[0]}">${m[1]}</button>`).join("")}</div>
  <div class="toolbar wtb bxt"><div class="search"><input class="inp" id="usQ" placeholder="Название фильма" value="${esc(US.q)}" autocomplete="off"></div>
    ${sel("usY",[["","Все годы"],...ys.map(v=>[v,v])],y,"Год")}${sel("usMo",[["","Любой месяц"],...MONTHS.map((n,i)=>[i+1,n])],mo||"","Месяц премьеры")}${sel("usS",[["","Все студии"],...Object.entries(cS).filter(e=>e[1]>=5).sort((a,b)=>b[1]-a[1]).map(([s,n])=>[s,`${s} (${n})`])],st,"Студия")}${sel("usMy",[["all","Все фильмы"],["mine","Мы смотрели"],["new","Мы не смотрели"]],my,"Наши фильмы")}
    ${act?`<button type="button" class="btn icon ghost" data-bxclear title="Сбросить фильтры" aria-label="Сбросить фильтры">✕</button>`:""}</div>
  <p class="bxa-note">${tot.toLocaleString("ru-RU")} ${plural(tot,"фильм","фильма","фильмов")}${q?` · найдено ${L.length}`:""}${M[4]?` · ${M[4]}`:""}</p>
  ${S.length?`<div class="usl">${S.map(x=>{const f=bxaF(x.rl);return `<div class="usr" data-bxp="${x.rl}" style="--p:${w(x.v).toFixed(1)}%"><i>${x.n}</i><div class="mini">${nowPic(x.rl)}</div><div class="us-t"><b>${esc(bxaName(x.rl))}</b><small>${f.o.slice(0,4)}${bxStudio(x.rl)?" · "+esc(bxStudio(x.rl)):""} ${nowStatusOf(x,ix)}</small></div><b class="us-v">${M[3](x.v)}</b></div>`}).join("")}</div>`:`<div class="empty">Под эти условия ничего не подошло.</div>`}
  ${L.length>US.n?`<p style="margin:14px 0 0"><button type="button" class="btn" data-bxmore>Показать ещё 50</button></p>`:""}`;
  const inp=$("#usQ");if(US.f){inp.focus();inp.setSelectionRange(inp.value.length,inp.value.length);US.f=false}
  inp.addEventListener("input",()=>{US.q=inp.value;US.n=50;clearTimeout(US.t);US.t=setTimeout(()=>{US.f=true;bxaPaint()},250)});
  if(!BXA.dbTried)bxaMineLoad();
}
/* ---- годы и студии: чтобы годы были сопоставимы, берём 90 самых кассовых фильмов каждого ---- */
function vBoxYr(){
  setTimeout(()=>{if(BXA.db)bxaPaint();else bxaLoad()},0);
  return `<div class="ptitle"><div><h1>Кассовые сборы</h1><p>Как менялся прокат США: годы, студии, сезоны</p></div></div>
  ${boxSwitch()}<div id="bxaBody"><p class="dim">⏳ Загружаю…</p></div>`;
}
function yrData(){
  if(BXA.yr&&BXA.yrK===BXA.db)return BXA.yr;const Y={};
  for(const rl of Object.keys(BXA.db.films))(Y[bxaYear(rl)]=Y[bxaYear(rl)]||[]).push(rl);
  const o={};for(const y in Y)if(Y[y].length>=40){const L=Y[y].sort((a,b)=>bxaStat(b).tot-bxaStat(a).tot).slice(0,90);o[y]={L,tot:L.reduce((s,rl)=>s+bxaStat(rl).tot,0)}}
  BXA.yrK=BXA.db;return BXA.yr=o;
}
function yrPaint(box){
  const D=yrData(),ys=Object.keys(D).sort(),y=ys.includes(UI.yrY)?UI.yrY:ys[ys.length-1],mx=Math.max(...ys.map(k=>D[k].tot)),d=D[y],pv=D[+y-1],cur=y===todayStr().slice(0,4);
  const bars=(E,cls,at)=>{const m=Math.max(1,...E.map(e=>e.v));return `<div class="yb ${cls||""}">${E.map(e=>`<${at?"button type=\"button\"":"div"} class="yb-r" ${at?at(e):""}><span>${esc(e.n)}</span><i><i style="width:${(e.v/m*100).toFixed(1)}%"></i></i><b>${bxaM(e.v)}</b><small>${e.s||""}</small></${at?"button":"div"}>`).join("")}</div>`};
  const st={},ms=Array.from({length:12},(_,i)=>({n:MONTHS[i],v:0,c:0}));
  d.L.forEach(rl=>{const s=bxStudio(rl)||"?",v=bxaStat(rl).tot,m=ms[+bxaF(rl).o.slice(5,7)-1];(st[s]=st[s]||{n:s,v:0,c:0}).v+=v;st[s].c++;m.v+=v;m.c++});
  const unk=st["?"];delete st["?"];const SS=Object.values(st).sort((a,b)=>b.v-a.v),big=SS.slice(0,8);big.forEach(s=>s.s=`${Math.round(s.v/d.tot*100)}% · ${s.c} ${plural(s.c,"фильм","фильма","фильмов")}`);
  const mm=Math.max(1,...ms.map(m=>m.v)),bestM=ms.slice().sort((a,b)=>b.v-a.v)[0],top=d.L.slice(0,10),h100=d.L.filter(rl=>bxaStat(rl).tot>=1e8).length,op=d.L.slice().sort((a,b)=>bxaStat(b).w1-bxaStat(a).w1)[0],ix=catIndex();
  top.forEach(bxaRuGet);bxaRuGet(op);
  const dl=pv&&!cur?` · ${nowDelta(d.tot/pv.tot-1)} к ${+y-1} году`:"";
  box.innerHTML=`<div class="panel yr-ch"><h3>Прокат по годам <small class="dim">нажмите на год</small></h3><div class="yrs">${ys.map(k=>`<button type="button" class="yrb${k===y?" on":""}" data-bxu="yrY:${k}" title="${k}: ${bxaM(D[k].tot)}" aria-label="${k} год: ${bxaM(D[k].tot)}" aria-pressed="${k===y}"><i style="height:${(D[k].tot/mx*100).toFixed(1)}%"></i><span>${k.slice(2)}</span></button>`).join("")}</div></div>
  <div class="kpis bxk"><div class="kpi"><span>${y} год</span><b>${bxaM(d.tot)}</b><small>90 самых кассовых фильмов${cur?" · год ещё идёт":dl}</small></div><div class="kpi" data-bxp="${d.L[0]}"><span>Победитель года</span><b class="sm">${esc(bxaName(d.L[0]))}</b><small>${bxaM(bxaStat(d.L[0]).tot)}</small></div><div class="kpi" data-bxp="${op}"><span>Лучший старт</span><b class="sm">${esc(bxaName(op))}</b><small>${bxaM(bxaStat(op).w1)} за первый уикенд</small></div><div class="kpi"><span>Собрали $100 млн</span><b>${h100}</b><small>${plural(h100,"фильм","фильма","фильмов")}</small></div></div>
  <div class="yr-g"><div class="panel"><h3>Студии <small class="dim">доля сборов</small></h3>${unk&&unk.v>d.tot*.02?`<p class="bxa-note" style="margin:0 0 8px">Ещё не знаем студию у ${unk.c} ${plural(unk.c,"фильма","фильмов","фильмов")} на ${bxaM(unk.v)} — доли занижены до следующего обновления файла.</p>`:""}${bars(big,"",e=>`data-bxst="${esc(e.n)}" title="Все фильмы студии за ${y}"`)}${SS.length>8?`<p class="bxa-cap" style="text-align:left">Ещё ${SS.length-8} ${plural(SS.length-8,"студия","студии","студий")}: ${bxaM(SS.slice(8).reduce((a,s)=>a+s.v,0))}</p>`:""}</div>
  <div class="panel"><h3>Месяцы <small class="dim">сборы фильмов по месяцу премьеры</small></h3><div class="mos">${ms.map((m,i)=>`<button type="button" class="mth${m===bestM?" on":""}" data-bxmo="${i+1}" title="${m.n}: ${bxaM(m.v)}, фильмов ${m.c}"><i style="height:${(m.v/mm*100).toFixed(1)}%"></i><span>${m.n.slice(0,3).toLowerCase()}</span></button>`).join("")}</div><p class="bxa-cap" style="text-align:left">Самый кассовый месяц — ${bestM.n.toLowerCase()}: ${bxaM(bestM.v)}, фильмов ${bestM.c}.</p></div></div>
  <div class="panel"><div class="row" style="justify-content:space-between"><h3>Десятка ${y} года</h3><button type="button" class="btn sm" data-bxy="${y}">Весь рейтинг года</button></div><div class="usl" style="margin-top:10px">${top.map((rl,i)=>`<div class="usr" data-bxp="${rl}" style="--p:${(bxaStat(rl).tot/bxaStat(top[0]).tot*100).toFixed(1)}%"><i>${i+1}</i><div class="mini">${nowPic(rl)}</div><div class="us-t"><b>${esc(bxaName(rl))}</b><small>${esc(bxStudio(rl))} ${nowStatusOf({rl},ix)}</small></div><b class="us-v">${bxaM(bxaStat(rl).tot)}</b></div>`).join("")}</div></div>`;
}
/* ---- паспорт фильма ---- */
function bxRank(rl,k){
  const R=BXA.rk||(BXA.rk={}),g=(id,F)=>R[id]||(R[id]=Object.keys(BXA.db.films).filter(F).map(r=>[r,bxaStat(r)[k]||0]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]));
  const y=bxaYear(rl),mo=bxaF(rl).o.slice(5,7);
  return{all:g(k,()=>true).indexOf(rl)+1,y:g(k+y,r=>bxaYear(r)===y).indexOf(rl)+1,m:g(k+"m"+mo,r=>bxaF(r).o.slice(5,7)===mo).indexOf(rl)+1};
}
function bxDaily(rl){
  const s=bxaStat(rl),f=bxaF(rl);let n=s.d.length;while(n&&s.d[n-1]==null)n--;n=Math.min(n,91);
  const W=wPhone.matches?340:860,H=wPhone.matches?170:210,L=58,T=8,B=24,pw=W-L-6,ph=H-T-B,mx=Math.max(1,...s.d.slice(0,n).map(v=>v||0)),cw=pw/Math.max(n,14);let g="";
  for(const p of[0,.5,1]){const y=T+ph-ph*p;g+=`<line x1="${L}" x2="${W-6}" y1="${y}" y2="${y}" class="bxa-gl${p?"":" z"}"/><text x="${L-7}" y="${y}" class="bxa-yt">${p?esc(fmtMoney(mx*p)):"0"}</text>`}
  for(let i=0;i<n;i++){const v=s.d[i]||0,dt=bxaDate(f.o,i),wd=dt.getDay(),h=v/mx*ph;
    g+=`<rect x="${(L+i*cw+cw*.12).toFixed(1)}" y="${(T+ph-h).toFixed(1)}" width="${(cw*.76).toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(2,cw*.2).toFixed(1)}" class="${wd===5||wd===6||wd===0?"bk":"bw"}"/><rect x="${(L+i*cw).toFixed(1)}" y="${T}" width="${cw.toFixed(1)}" height="${ph}" fill="transparent" data-tip="${esc(`День ${i+1} · ${nowWD[wd]} ${dt.getDate()} ${MONTHS[dt.getMonth()].slice(0,3).toLowerCase()}|${s.d[i]==null?"нет данных":fmtMoney(v)}\nВсего к этому дню|${fmtMoney(s.cum[i])}`)}"/>`;
    if(i%(n>45?(W<500?28:14):7)===0)g+=`<text x="${(L+i*cw+cw/2).toFixed(1)}" y="${H-6}" class="bxa-xt">${i+1}</text>`}
  return `<svg class="bxp-ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="Сборы по дням проката">${g}</svg>`;
}
function openBox(rl){
  const f=bxaF(rl),s=bxaStat(rl);if(!f||!s)return;bxaRuGet(rl);nowMeta(rl);
  const x=nowStat(rl)||{rl,tot:s.tot},run=!bxDone(rl),it=bxaItem(rl),o=BXA.ru.get(rl),ix=catIndex(),nm=bxaName(rl),u=nowBud({rl,tot:s.tot}),th=bxThr(rl),rT=bxRank(rl,"tot"),rW=bxRank(rl,"w1");
  const pl=r=>r.all<=100?`№${r.all} с 2000 года`:r.y<=50?`№${r.y} в ${bxaYear(rl)}-м`:"";
  const R=bxRun(rl),wk=R.wk.slice(0,12),fc=run&&s.d.length<150?bxFc(rl):null,cmp=fc||bxFc0(rl);
  const ms=[[5e7,"$50 млн"],[1e8,"$100 млн"],[2.5e8,"$250 млн"],[5e8,"$500 млн"],[7.5e8,"$750 млн"]].map(([v,n])=>{const i=s.cum.findIndex(c=>c>=v);return i<0?null:`<span><b>${n}</b> ${i+1}-й день</span>`}).filter(Boolean);
  const k=(t,v,m)=>v&&v!=="—"?`<div class="kpi"><span>${t}</span><b>${v}</b><small>${m||""}</small></div>`:"";
  const d=showDlg(`<div class="dh"><h2 class="dsub">Паспорт проката · США</h2><button class="btn icon ghost" data-close aria-label="Закрыть">✕</button></div>
  <div class="db bxp" id="bxpShot"><div class="bxp-h"><div class="poster">${nowPic(rl,"w342")}</div><div><h1 class="dtitle">${esc(nm)}</h1>
      <p class="muted">${nm!==f.t?esc(f.t)+" · ":""}премьера ${bxDate(f.o)}${bxStudio(rl)?` · ${esc(bxStudio(rl))}`:""}${f.w?` · до ${f.w.toLocaleString("ru-RU")} ${plural(f.w,"кинотеатра","кинотеатров","кинотеатров")}`:""}</p>
      <div class="now-tg">${run?`<span class="now-v ${x.verdict?x.verdict[0]:"new"}">${x.verdict?x.verdict[1]:"В прокате"}</span><span class="now-day">${x.days||1}-й день</span>`:`<span class="now-v">Прокат завершён</span>`}${nowStatusOf({rl},ix)}</div>
      ${ms.length?`<div class="bxp-ms">${ms.join("")}</div>`:""}</div></div>
    <div class="kpis bxk">${k("Всего в США",bxaM(s.tot),pl(rT))}${f.ww*1000>s.tot*1.001?k("Во всём мире",bxaM(f.ww*1000),`США — ${Math.round(s.tot/f.ww/10)}%`):""}${k("Первый уикенд",bxaM(s.w1),pl(rW)||(rW.m<=10?`№${rW.m} среди премьер месяца`:""))}${k("Лучший день",bxaM(s.best),`${s.bestI+1}-й день`)}${k("Второй уикенд",bxaPct(s.drop2),"к первому")}${bxDone(rl)?k("Запас хода",bxaX(s.legs),"итог к первому уикенду"):""}${th?k("На кинотеатр",bxaM(th),"первый уикенд"):""}${u?k("Бюджет",bxaM(u.b),u.ok?`окупился, ${nowX(u.mult)}`:`${nowX(u.mult)} · ${u.wr?"мировые сборы":"только США"}`):""}</div>
    ${fc?`<div class="bxp-fc"><div><span>Прогноз итога</span><b>≈ ${bxaM(fc.m)}</b><small>вероятнее всего от ${bxaM(fc.lo)} до ${bxaM(fc.hi)}</small></div><div class="bxp-fb"><i style="width:${(s.tot/fc.hi*100).toFixed(1)}%"></i><u style="left:${(fc.lo/fc.hi*100).toFixed(1)}%"></u><em style="left:${(fc.m/fc.hi*100).toFixed(1)}%"></em></div><small class="dim">Собрано ${Math.round(s.tot/fc.m*100)}% от прогноза</small></div>`:""}
    ${betBox(rl)}
    <h4>По дням <small class="dim">уикенды ярче</small></h4>${bxDaily(rl)}
    <div class="bxp-2">${wk.length?`<div><h4>По уикендам</h4><div class="tbl-wrap"><table class="now-tb bxp-w"><thead><tr><th>№</th><th>Даты</th><th>Сборы</th><th>К прошлому</th><th>Всего</th></tr></thead><tbody>${wk.map((w,i)=>`<tr><td>${i+1}</td><td>${nowDM(nowIso(bxaDate(f.o,w.e-2)))}</td><td>${bxaM(w.v)}</td><td>${i&&wk[i-1].v?nowDelta(w.v/wk[i-1].v-1):"—"}</td><td>${bxaM(s.cum[w.e])}</td></tr>`).join("")}</tbody></table></div></div>`:""}
    ${cmp&&cmp.sim.length?`<div data-noshot><h4>Похожие прокаты</h4><div class="usl">${cmp.sim.map(r=>`<div class="usr" data-bxp="${r}" style="--p:0%"><div class="mini">${nowPic(r)}</div><div class="us-t"><b>${esc(bxaName(r))}</b><small>${bxaYear(r)} · старт ${bxaM(bxaStat(r).w1)}</small></div><b class="us-v">${bxaM(bxaStat(r).tot)}</b></div>`).join("")}</div></div>`:""}</div>
  </div><div class="df">${it||o?`<button class="btn" data-bxcard="${rl}">${it?"Открыть проект":"О фильме"}</button>`:""}<button class="btn icon" data-shot="#bxpShot" data-shot-title="${esc(nm)} · сборы" title="Скопировать картинкой" aria-label="Скопировать картинкой"><i class="ico ico-cam"></i></button><div class="sp"></div>${cmp&&cmp.sim.length?`<button class="btn" data-bxcmp="${rl}">Сравнить с похожими</button>`:""}<button class="btn pri" data-bxadd="${rl}">${bxaSel().includes(rl)?"Открыть сравнение":"В сравнение"}</button></div>`);
  d.dataset.bx=rl;
}
/* похожие для завершённого проката — по первым четырём неделям */
function bxFc0(rl){
  const x=bxRun(rl);if(!x||!x.wk[0]||!(x.wk[0].v>0))return null;const W=x.wk.slice(0,4),L=[];
  for(const y of bxPool()){if(y.rl===rl||y.wk.length<W.length)continue;let d=Math.abs(Math.log(W[0].v/y.wk[0].v))*.6;for(let i=1;i<W.length;i++){const a=W[i].v/W[i-1].v,b=y.wk[i].v/y.wk[i-1].v;if(!(a>0)||!(b>0)){d=NaN;break}d+=Math.abs(Math.log(a/b))}if(d>=0)L.push([d,y.rl])}
  return{sim:L.sort((a,b)=>a[0]-b[0]).slice(0,5).map(q=>q[1])};
}
/* ---- прогнозы пары: DB.boxBets = [{id, by:{имя:{v, d, at}}}] ---- */
const BET_DAYS=10,betOf=rl=>(DB.boxBets||[]).find(b=>b.id===rl);
const betDay=rl=>nowDiff(bxaF(rl).o,todayStr())+1;
const betAll=b=>DB.raters.every(n=>b.by[n]);
function betRes(b){
  const s=bxaStat(b.id);if(!s||!bxDone(b.id))return null;
  const E=DB.raters.filter(n=>b.by[n]).map(n=>({n,e:Math.abs(Math.log(b.by[n].v/s.tot))})).sort((a,c)=>a.e-c.e);
  return{tot:s.tot,win:E.length>1?(Math.abs(E[0].e-E[1].e)<1e-9?"=":E[0].n):null};
}
function betBox(rl){
  if(DB.raters.length<2)return"";const b=betOf(rl),day=betDay(rl),open=!bxDone(rl)&&day<=BET_DAYS,me=propMe();
  if(!b&&!open)return"";const res=b&&betRes(b),both=b&&betAll(b);
  return `<div class="bet"><h4>Наш прогноз <small class="dim">сколько соберёт в США к концу проката</small></h4><div class="bet-r">${DB.raters.map(n=>{const x=b&&b.by[n],mine=!me||n===me,hide=x&&!mine&&!b.by[me]&&open;
    if(x&&hide)return `<div class="bet-p"><span>${esc(n)}</span><b>${LOCK}</b><small>откроется после вашего</small></div>`;
    if(open&&!both&&mine)return `<div class="bet-p"><label><span>${esc(n)}, $ млн</span><input class="inp" inputmode="decimal" data-betv="${esc(n)}" value="${x?String(Math.round(x.v/1e5)/10).replace(".",","):""}" placeholder="например, 250"></label><button type="button" class="btn sm" data-bet="${rl}" data-n="${esc(n)}">${x?"Изменить":"Поставить"}</button></div>`;
    if(x)return `<div class="bet-p${res&&res.win===n?" win":""}"><span>${esc(n)}</span><b>${bxaM(x.v)}</b><small>${res?(res.win===n?"победа · ":"")+"мимо на "+Math.round(Math.abs(x.v/res.tot-1)*100)+"%":`на ${x.d}-й день`}</small></div>`;
    return `<div class="bet-p"><span>${esc(n)}</span><b class="dim">—</b><small>${open?"ещё думает":"не участвует"}</small></div>`}).join("")}</div>${open?`<p class="dim">Принимаются первые ${BET_DAYS} дней проката: сегодня ${day}-й. Когда поставят все, менять нельзя.</p>`:res?`<p class="dim">Итог проката — ${bxaM(res.tot)}.</p>`:`<p class="dim">Ждём конца проката.</p>`}</div>`;
}
function betsPanel(live){
  if(DB.raters.length<2)return"";const B=(DB.boxBets||[]).filter(b=>bxaF(b.id)),me=propMe(),W={};let done=0;
  B.forEach(b=>{const r=betRes(b);if(r&&r.win){done++;if(r.win!=="=")W[r.win]=(W[r.win]||0)+1}});
  const act=B.filter(b=>!bxDone(b.id)),can=live.filter(x=>betDay(x.rl)<=BET_DAYS&&x.tot>=3e6&&!(betOf(x.rl)&&(me?betOf(x.rl).by[me]:betAll(betOf(x.rl))))).sort((a,b)=>b.tot-a.tot).slice(0,4);
  if(!B.length&&!can.length)return"";
  return `<div class="panel bets"><div><h3>Наши прогнозы${done?` <span class="bets-s">${DB.raters.map(n=>`${esc(n)} ${W[n]||0}`).join(" : ")}</span>`:""}</h3><p>${act.length?`Ждут финала: ${act.length}.`:"Кто точнее угадает, сколько фильм соберёт к концу проката?"}</p></div>
    <div class="chips">${act.slice(0,4).map(b=>`<button type="button" class="chip on" data-bxp="${b.id}">${esc(bxaName(b.id))} <small>${betAll(b)?"оба поставили":"ждём второго"}</small></button>`).join("")}${can.filter(x=>!act.slice(0,4).some(b=>b.id===x.rl)).map(x=>`<button type="button" class="chip" data-bxp="${x.rl}">＋ ${esc(bxaName(x.rl))}</button>`).join("")}</div></div>`;
}
function betSet(rl,n,raw){
  const v=parseFloat(String(raw).replace(/\s/g,"").replace(",","."))*1e6;if(!(v>=1e5&&v<=5e9)){toast("Введите сумму в миллионах долларов, например 250");return false}
  const b0=betOf(rl);if(b0&&betAll(b0)){toast("Прогнозы уже закрыты");return false}
  if(bxDone(rl)||betDay(rl)>BET_DAYS){toast("Прогнозы уже не принимаются");return false}
  if(!Array.isArray(DB.boxBets))DB.boxBets=[];let b=b0;if(!b){b={id:rl,by:{}};DB.boxBets.push(b)}
  b.by=Object.assign({},b.by,{[n]:{v:Math.round(v),d:betDay(rl),at:new Date().toISOString()}});save();toast(betAll(b)?"Прогнозы приняты — теперь видно оба":"Прогноз принят");return true;
}
/* ---- общие обработчики раздела ---- */
document.addEventListener("click",e=>{
  const T=e.target.closest?e.target:null;if(!T)return;
  const q=s=>T.closest(s);let t;
  const go=(v,o)=>{Object.assign(UI,{boxView:v},o);saveUI();closeDlg();if(UI.tab==="box")render(true);else location.hash="box"};
  const stop=()=>{e.preventDefault();e.stopPropagation()};
  if(t=q("[data-bxsrc]")){stop();UI.boxSrc=t.dataset.bxsrc;saveUI();render();return}
  if(t=q("[data-bxmore]")){stop();US.n+=50;bxaPaint();return}
  if(t=q("[data-bxclear]")){stop();US.q="";US.n=50;for(const k of["usY","usMo","usS","usMy"])delete UI[k];saveUI();bxaPaint();return}
  if(t=q("[data-bxst]")){stop();US.q="";go("top",{boxSrc:"us",usY:UI.yrY||"",usS:t.dataset.bxst,usMo:"",usM:"tot"});if(!UI.usY){UI.usY=Object.keys(yrData()).sort().pop();saveUI();bxaPaint()}return}
  if(t=q("[data-bxmo]")){stop();US.q="";go("top",{boxSrc:"us",usY:UI.yrY||Object.keys(yrData()).sort().pop(),usMo:t.dataset.bxmo,usS:"",usM:"tot"});return}
  if(t=q("[data-bxy]")){stop();US.q="";go("top",{boxSrc:"us",usY:t.dataset.bxy,usMo:"",usS:"",usM:"tot"});return}
  if(t=q("[data-bxset]")){stop();const run=bxaRunning(),all=Object.keys(BXA.db.films),by=(L,k)=>L.slice().sort((a,b)=>bxaStat(b)[k]-bxaStat(a)[k]);
    const m={run:()=>run.slice(0,4),sim:()=>{const x=run[0],c=x&&(bxFc(x)||bxFc0(x));return x?[x,...(c?c.sim:[]).slice(0,4)]:[]},start:()=>by(all,"w1").slice(0,5),year:()=>by(all.filter(r=>bxaYear(r)===(BXA.db.upd||todayStr()).slice(0,4)),"tot").slice(0,5)}[t.dataset.bxset]();
    UI.bxaSel=m;UI.bxaCol={};bxaSel();saveUI();bxaPaint();return}
  if(t=q("[data-bxcard]")){stop();const rl=t.dataset.bxcard,it=bxaItem(rl),o=BXA.ru.get(rl);closeDlg();if(it)openDetail(it.id,null);else if(o){XREG.set(o.k,o);catPreview(o.k)}return}
  if(t=q("[data-bxcmp]")){stop();const rl=t.dataset.bxcmp,c=(!bxDone(rl)&&bxFc(rl))||bxFc0(rl);UI.bxaSel=[rl,...c.sim.slice(0,4)];UI.bxaCol={};bxaSel();go("an",{});return}
  if(t=q("[data-bxadd]")){stop();const rl=t.dataset.bxadd,S=bxaSel();if(!S.includes(rl)){if(S.length>=BXA_MAX)S.shift();UI.bxaSel=[...S,rl];bxaSel()}go("an",{});return}
  if(t=q("[data-bet]")){stop();const i=t.closest(".bet").querySelector(`[data-betv="${CSS.escape(t.dataset.n)}"]`);if(betSet(t.dataset.bet,t.dataset.n,i.value)){openBox(t.dataset.bet);bxaPaint()}return}
  if(t=q("[data-bxp]")){const c=q("button,a,input,select,label");if(c&&c!==t&&t.contains(c))return;stop();openBox(t.dataset.bxp)}
},true);
document.addEventListener("change",e=>{const t=e.target;if(!t.dataset||!t.dataset.bxs)return;UI[t.dataset.bxs]=t.value;US.n=50;saveUI();bxaPaint()});
document.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.dataset&&e.target.dataset.betv){e.preventDefault();e.target.closest(".bet-p").querySelector("[data-bet]").click()}});
/* подсказка у столбиков: строки «название|значение», работает и по касанию */
{let tip=null;const hide=()=>{if(tip)tip.hidden=true};
  const show=e=>{const t=e.target&&e.target.dataset?e.target.dataset.tip:null;if(!t){hide();return}
    const host=e.target.closest("dialog")||document.body;if(!tip){tip=document.createElement("div");tip.className="bxtip"}if(tip.parentNode!==host)host.appendChild(tip);
    tip.innerHTML=t.split("\n").map((l,i)=>{const[a,b]=l.split("|");return `<div class="${i?"":"h"}"><span>${esc(a)}</span><b>${esc(b||"")}</b></div>`}).join("");tip.hidden=false;
    const w=tip.offsetWidth,h=tip.offsetHeight,hb=host===document.body?{left:0,top:0}:host.getBoundingClientRect(),ox=host===document.body?0:-hb.left,oy=host===document.body?0:-hb.top+host.scrollTop;
    tip.style.position=host===document.body?"fixed":"absolute";
    tip.style.left=Math.max(6,Math.min(innerWidth-w-6,e.clientX+14+w>innerWidth?e.clientX-w-14:e.clientX+14))+ox+"px";tip.style.top=Math.max(6,e.clientY-h-12)+oy+"px"};
  document.addEventListener("pointermove",show,{passive:true});document.addEventListener("pointerdown",show,{passive:true});addEventListener("scroll",hide,{passive:true,capture:true})}

/* ============ Вкладка «Люди»: актёры, режиссёры и сценаристы — популярные, ваши, любимые, поиск ============ */
const PPL={top:{page:0,pages:1,run:false,done:0,total:0,by:new Map(),err:""},pop:[],page:0,pages:1,run:false,err:"",found:null,q:"",crew:new Map(),crewRun:false,crewDone:0,crewTotal:0,crewTried:false};
const PPL_ROLES=[["act","Актёры","Acting","a"],["dir","Режиссёры","Directing","d"],["wri","Сценаристы","Writing","w"]];
const pplRole=()=>PPL_ROLES.find(r=>r[0]===UI.pplRole)||PPL_ROLES[0];
const pplMode=()=>{const r=pplRole()[0];let m=UI.pplMode;if(r==="act"&&(m==="ours"||m==="top"))m="pop";if(r!=="act"&&m==="pop")m="top";if(m!=="pop"&&m!=="fav"&&m!=="ours"&&m!=="top")m=r==="act"?"pop":"top";return m};
const pplNorm=x=>({i:x.id,n:x.name||"?",p:x.profile_path||"",c:(x.known_for||[]).map(k=>k.title||k.name).filter(Boolean).slice(0,2).join(", "),g:x.gender||0,d:x.known_for_department||"",e:0});
async function pplPopular(more){
  if(PPL.run||!apiKey("tmdb"))return;
  const role=pplRole(),pages=role[0]==="act"?1:5;
  if(PPL.page>0&&!more){pplPaint();return}
  if(PPL.page>=PPL.pages)return;
  PPL.run=true;PPL.err="";pplPaint();
  try{
    for(let k=0;k<pages&&PPL.page<PPL.pages;k++){
      const page=PPL.page+1,ck="ppl:pop:"+page;let r=await cacheGet(ck,12*3600e3);
      if(!r){const d=await tmdbGet("/person/popular",{language:"ru-RU",page});r={res:(d.results||[]).map(pplNorm),pages:Math.min(d.total_pages||1,25)};cachePut(ck,r)}
      PPL.page=page;PPL.pages=r.pages;for(const a of r.res)if(!PPL.pop.some(x=>x.i===a.i))PPL.pop.push(a);
    }
  }catch(e){PPL.err=e.message==="Failed to fetch"?"нет связи с TMDB":e.message}
  finally{PPL.run=false}
  pplPaint();
}
async function pplSearch(q){
  q=String(q||"").trim();PPL.q=q;PPL.found=null;PPL.err="";
  if(!q||!apiKey("tmdb")){pplPaint();return}
  PPL.run=true;pplPaint();
  try{const d=await tmdbGet("/search/person",{query:q,language:"ru-RU",include_adult:"false"});if(PPL.q===q)PPL.found=(d.results||[]).map(pplNorm)}
  catch(e){PPL.err=e.message==="Failed to fetch"?"нет связи с TMDB":e.message}
  finally{PPL.run=false}
  pplPaint();
}
/* режиссёры и сценаристы из ваших проектов: составы берём из кэша/TMDB */
async function pplCrewLoad(){
  if(PPL.crewRun||PPL.crewTried||!apiKey("tmdb"))return;
  const L=acItems().filter(it=>!PPL.crew.has(it.id));PPL.crewTried=true;
  if(!L.length){pplPaint();return}
  Object.assign(PPL,{crewRun:true,crewDone:0,crewTotal:L.length});pplPaint();
  let i=0;
  const work=async()=>{while(i<L.length){const it=L[i++];try{const c=await crewGet(it);PPL.crew.set(it.id,c||[])}catch(_){PPL.crew.set(it.id,[])}PPL.crewDone++;if(PPL.crewDone%8===0)pplPaint()}};
  await Promise.all([work(),work(),work(),work()]);
  PPL.crewRun=false;pplPaint();
}
/* известные режиссёры и сценаристы: берём самые оценённые зрителями фильмы TMDB и смотрим, кто их снял и написал */
async function pplTopLoad(more){
  const T=PPL.top;if(T.run||!apiKey("tmdb"))return;
  if(T.page>0&&!more){pplPaint();return}
  if(T.page>=T.pages)return;
  const pages=T.page===0?2:1;T.run=true;T.err="";pplPaint();
  try{
    for(let k=0;k<pages&&T.page<T.pages;k++){
      const page=T.page+1,ck="ppl:top:"+page;let r=await cacheGet(ck,24*3600e3);
      if(!r){const d=await tmdbGet("/discover/movie",{language:"ru-RU",include_adult:"false",sort_by:"vote_count.desc",page});r={res:(d.results||[]).map(x=>({id:x.id,v:x.vote_average||0})),pages:Math.min(d.total_pages||1,25)};cachePut(ck,r)}
      T.pages=r.pages;T.total+=r.res.length;paintSoon();
      let i=0;
      const work=async()=>{while(i<r.res.length){const m=r.res[i++];try{const c=await crewGet({tmdb:{type:"movie",id:m.id}});T.by.set(m.id,{v:m.v,list:c||[]})}catch(_){T.by.set(m.id,{v:m.v,list:[]})}T.done++;if(T.done%6===0)paintSoon()}};
      await Promise.all([work(),work(),work(),work()]);
      T.page=page;
    }
  }catch(e){T.err=e.message==="Failed to fetch"?"нет связи с TMDB":e.message}
  finally{T.run=false}
  pplPaint();
}
let pplT=0;const paintSoon=()=>{clearTimeout(pplT);pplT=setTimeout(pplPaint,200)};
function pplTop(role){
  const names=role==="dir"?["Режиссёр"]:["Сценарист","Создатель"],M=new Map();
  for(const {v,list} of PPL.top.by.values())for(const x of list){
    if(!x.r.some(r=>names.includes(r)))continue;
    let o=M.get(x.i);if(!o){o={i:x.i,n:x.n,p:x.p,g:0,d:"",e:0,k:0,sv:0};M.set(x.i,o)}
    o.k++;o.sv+=v;
  }
  return[...M.values()].sort((a,b)=>b.k-a.k||b.sv-a.sv||cmpRu(a.n,b.n)).map(o=>Object.assign(o,{c:`${o.k} ${plural(o.k,"фильм","фильма","фильмов")} из самых оценённых`}));
}
function pplOurs(role){
  const names=role==="dir"?["Режиссёр"]:["Сценарист","Создатель"],M=new Map();
  for(const it of acItems()){
    const L=PPL.crew.get(it.id);if(!L)continue;
    for(const x of L){if(!x.r.some(r=>names.includes(r)))continue;
      let o=M.get(x.i);if(!o){o={i:x.i,n:x.n,p:x.p,g:0,d:"",e:0,its:[]};M.set(x.i,o)}
      o.its.push(it)}
  }
  return[...M.values()].map(o=>{const sc=o.its.map(itemScore).filter(isNum),n=o.its.length;
    return Object.assign(o,{c:`${n} ${plural(n,"проект","проекта","проектов")}${sc.length?" · ★ "+f1(avg(sc)):""}`,avg:sc.length?avg(sc):0})})
    .sort((a,b)=>b.its.length-a.its.length||b.avg-a.avg||cmpRu(a.n,b.n));
}
function pplPaint(){
  const box=document.getElementById("pplBody");if(!box)return;
  if(!apiKey("tmdb")){box.innerHTML=`<div class="panel"><h3>Нужен ключ TMDB</h3><p class="muted" style="margin:6px 0 0">Список людей берётся из TMDB. Ключ добавляется во вкладке <a href="#data">«Данные»</a>.</p></div>`;return}
  const [rk,,dept,dk]=pplRole(),mode=pplMode(),G=UI.pplG==="f"||UI.pplG==="m"?UI.pplG:"all";
  const gf=a=>G==="all"||!a.g||(G==="f"?a.g===1:a.g===2);
  let L,empty="",note="";
  if(PPL.found){
    L=PPL.found.filter(a=>(a.d||"Acting")===dept&&gf(a));
    if(!L.length){L=PPL.found.filter(gf);if(L.length)note=`<p class="dim" style="font-size:12.5px;margin:0 0 10px">В разделе «${esc(pplRole()[1])}» по этому запросу никого нет — показаны все найденные.</p>`}
    empty="По этому запросу никого не нашлось.";
  }else if(mode==="fav"){
    L=favShown().filter(f=>favDep(f)===dk).map(f=>({i:f.id,n:f.n||"Человек",p:f.p||"",c:DB.raters.length>1?favInit(f):"",g:0,e:0}));
    empty=`Любимых ${rk==="act"?"актёров":rk==="dir"?"режиссёров":"сценаристов"} пока нет. Отметьте ☆ в составе проекта, в статье или в списках «Известные» и «У вас».`;
  }else if(mode==="ours"){
    L=pplOurs(rk);empty=PPL.crewRun?"":"Среди оценённых проектов с данными TMDB таких людей пока не нашлось.";
    note=PPL.crewRun?`<p class="dim" style="font-size:12.5px;margin:0 0 10px">⏳ Загружаю съёмочные группы: ${PPL.crewDone} из ${PPL.crewTotal}…</p>`:"";
  }else if(mode==="top"){
    const T=PPL.top;L=pplTop(rk);empty=T.run?"":"Пока никого.";
    note=T.run?`<p class="dim" style="font-size:12.5px;margin:0 0 10px">⏳ Разбираю самые оценённые фильмы: ${T.done} из ${T.total}…</p>`:L.length?`<p class="dim" style="font-size:12.5px;margin:0 0 10px">Рейтинг по числу фильмов среди самых оценённых зрителями фильмов TMDB (проанализировано ${T.by.size}). «Показать ещё» добавляет следующие 20 фильмов и новых людей.</p>`:"";
  }else{
    L=PPL.pop.filter(a=>(a.d||"Acting")===dept&&gf(a));empty=PPL.run?"":"Пока никого.";
  }
  for(const a of L)FAVD.set(a.i,dk);
  const err=(PPL.err||(mode==="top"&&PPL.top.err)?`<p class="rnote">⚠ ${esc(PPL.err||PPL.top.err)}</p>`:"");
  const busy=mode==="top"?PPL.top.run:PPL.run;
  const more=!PPL.found&&((mode==="pop"&&PPL.page>0&&PPL.page<PPL.pages)||(mode==="top"&&PPL.top.page>0&&PPL.top.page<PPL.top.pages))?`<p style="margin:12px 0 0"><button class="btn" id="pplMore" ${busy?"disabled":""}>${busy?"⏳ Загружаю…":"Показать ещё"}</button></p>`:"";
  box.innerHTML=err+note+(busy&&!L.length?`<p class="dim">⏳ Загружаю…</p>`:L.length?`<div class="actgrid">${L.map(a=>actCard(a,null)).join("")}</div>${more}`:`<div class="empty">${esc(empty)}</div>${more}`);
}
function vPeople(){
  const mode=pplMode(),[rk]=pplRole();
  setTimeout(()=>{if(mode==="pop"&&!PPL.found)pplPopular(false);else if(mode==="top"&&!PPL.found)pplTopLoad(false);else if(mode==="ours"&&!PPL.found)pplCrewLoad();pplPaint()},0);
  const G=UI.pplG==="f"||UI.pplG==="m"?UI.pplG:"all",nf=d=>favList().filter(f=>favDep(f)===d).length;
  return `<div class="ptitle"><div><h1>Люди</h1><p>Актёры, режиссёры и сценаристы: популярные, из ваших проектов, любимые и поиск по имени</p></div></div>
  <form class="toolbar" id="pplForm"><input class="inp" id="pplQ" value="${esc(PPL.q)}" placeholder="Найти человека по имени" style="flex:1;min-width:200px" autocomplete="off"><button class="btn" type="submit">Найти</button>${PPL.found?`<button class="btn ghost" type="button" id="pplClr">Сбросить поиск</button>`:""}</form>
  <div class="toolbar"><div class="seg" data-ui="pplRole">${PPL_ROLES.map(r=>`<button data-v="${r[0]}" class="${rk===r[0]?"on":""}">${r[1]}${mode==="fav"?` <small>${nf(r[3])}</small>`:""}</button>`).join("")}</div>
    <div class="seg" data-ui="pplMode">${rk==="act"?`<button data-v="pop" class="${mode==="pop"?"on":""}">Популярные</button>`:`<button data-v="top" class="${mode==="top"?"on":""}" title="Те, кто снял или написал самые оценённые зрителями фильмы">Известные</button>`}${rk!=="act"?`<button data-v="ours" class="${mode==="ours"?"on":""}" title="Те, кто снимал или писал ваши проекты">У вас</button>`:""}<button data-v="fav" class="${mode==="fav"?"on":""}">Любимые <small>${favList().length}</small></button></div>
    ${mode==="pop"||mode==="fav"||PPL.found?`<div class="chips" data-ui="pplG"><button class="chip ${G==="all"?"on":""}" data-v="all">Все</button><button class="chip ${G==="f"?"on":""}" data-v="f">Женщины</button><button class="chip ${G==="m"?"on":""}" data-v="m">Мужчины</button></div>`:""}
    ${mode==="fav"&&DB.raters.length>1&&!PPL.found?`<div class="seg" data-ui="favWho"><button data-v="all" class="${favWhoCur()==="all"?"on":""}">Все</button><button data-v="&" class="${favWhoCur()==="&"?"on":""}">Оба</button>${DB.raters.map(r=>`<button data-v="${esc(r)}" class="${favWhoCur()===r?"on":""}">${esc(r)}</button>`).join("")}</div>`:""}</div>
  <div id="pplBody"></div>`;
}
/* смена роли: у режиссёров и сценаристов сразу открывается «У вас», у актёров — «Популярные» (раздел «Любимые» остаётся) */
document.addEventListener("click",e=>{
  const b=e.target.closest&&e.target.closest('[data-ui="pplRole"] [data-v]');if(!b)return;
  if(UI.pplMode!=="fav")UI.pplMode=b.dataset.v==="act"?"pop":"top";
},true);
document.addEventListener("submit",e=>{
  if(!e.target||e.target.id!=="pplForm")return;e.preventDefault();pplSearch(document.getElementById("pplQ").value);
},true);
document.addEventListener("click",e=>{
  const r=e.target.closest&&e.target.closest("#pplMore,#pplClr");if(!r)return;
  e.stopPropagation();e.preventDefault();
  if(r.id==="pplClr"){PPL.found=null;PPL.q="";render();return}
  if(pplMode()==="top")pplTopLoad(true);else pplPopular(true);
},true);
function planSwitch(){
  const pl=DB.items.filter(i=>i.status==="planned"),nS=pl.filter(isUpcoming).length,nQ=DB.items.filter(isProp).length,cur=UI.planList==="prop"?"prop":UI.planList==="eps"?"eps":UI.planList==="hist"?"hist":"plan",on=cur==="prop";
  return `<div class="plsw"><div class="seg lg" data-ui="planList"><button data-v="plan" class="${cur==="plan"?"on":""}">В планах <small>${pl.length}</small></button><button data-v="eps" class="${cur==="eps"?"on":""}">📅 Календарь <small>${epsBadge()}</small></button><button data-v="hist" class="${cur==="hist"?"on":""}">🕘 История</button><button data-v="prop" class="${on?"on":""}">🤝 На согласовании <small>${nQ}</small></button></div></div>`;
}
function vProp(){
  setTimeout(propFavFill,0);
  const all=DB.items.filter(isProp),me=propMe();
  const cnt={wait:0,seen:0,new:0,me:0};
  for(const i of all){cnt[propState(i)]++;if(me&&!replyOf(i,me))cnt.me++}
  const f=["all","wait","seen","new"].includes(UI.propF)||(UI.propF==="me"&&me)?UI.propF:"all";
  const list=all.filter(i=>f==="all"||(f==="me"?!replyOf(i,me):propState(i)===f)).sort((a,b)=>(b.addedAt||0)-(a.addedAt||0));
  const body=list.length?gridSizerHTML()+`<div class="grid plan">${list.map(propCard).join("")}</div>`:
    `<div class="empty">${all.length?"По этому фильтру ничего нет.":`Здесь проекты, про которые вы сначала хотите узнать, смотрел(а) ли их каждый из вас. В планы они не попадают, пока вы не решите. Нажмите «＋ На согласование», а дальше каждый отмечает про себя: «Смотрел(а)» или «Не смотрел(а)».`}</div>`;
  return `<div class="ptitle"><div><h1>Планы</h1><p>${all.length?`${cnt.wait} ждут ответа · ${cnt.seen} уже кто-то смотрел · ${cnt.new} никто не смотрел`:"Сначала узнайте, кто из вас уже смотрел проект, и только потом добавляйте в планы"}</p></div><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn pri" id="addProp">＋ На согласование</button></div></div>
  ${planSwitch()}
  <div class="toolbar">
    <div class="chips" data-ui="propF"><button class="chip ${f==="all"?"on":""}" data-v="all">Все <small>${all.length}</small></button>${me?`<button class="chip ${f==="me"?"on":""}" data-v="me" title="Проекты, где ${esc(me)} ещё не отметил(а) ответ">Мне ответить <small>${cnt.me}</small></button>`:""}<button class="chip ${f==="wait"?"on":""}" data-v="wait" title="Кто-то из вас ещё не ответил">Ждём ответа <small>${cnt.wait}</small></button><button class="chip ${f==="seen"?"on":""}" data-v="seen" title="Ответили все, и хотя бы один уже смотрел(а)">👁 Кто-то смотрел <small>${cnt.seen}</small></button><button class="chip ${f==="new"?"on":""}" data-v="new" title="Ответили все, и никто ещё не смотрел — можно смотреть вместе">Никто не смотрел <small>${cnt.new}</small></button></div>
    <div class="sp"></div>
    <button class="btn sm" data-shot="#plist" data-shot-title="На согласовании" title="Скопировать список картинкой"><i class="ico ico-cam"></i></button>
  </div>
  <div id="plist">${body}</div>`;
}
/* ---- вселенные и серии ---- */
const MCU_NAME="Киновселенная Marvel (MCU)";
const UNI_FR={MCU:MCU_NAME,CLASSIC:"Marvel: классика",XMEN:"Люди Икс",DC:"DC"};
/* ключ для проверки: |название|english| — «\|» якорит начало названия */
const UNI_RULES=[
 ["Монстрвёрс",/годзилл|godzilla|конг|kong/,/кинг[\s-]?конг|king kong|минус один|minus one/],
 ["Джон Уик",/джон уик|john wick|\|балерина\||ballerina/],
 ["Смертельная битва",/смертельн\S* битв|mortal kombat/],
 ["Паучья вселенная (Spider-Verse)",/через вселенные|паутина вселенных|в паучью вселенную|spider-verse|spider verse|across the spider|beyond the spider/],
 ["Матрица",/матриц|matrix/],
 ["Дюна",/\|дюна|dune/],
 ["Звёздные войны",/звезд\S* войн|star wars|мандалор|mandalorian|\|андор\||\|andor\||асока|ahsoka|оби-ван|obi-wan|изгой-один|rogue one|книга бобы фетта/],
 ["Средиземье",/властелин колец|lord of the rings|хоббит|hobbit|кольца власти|rings of power/],
 ["Волшебный мир Гарри Поттера",/гарри поттер|harry potter|фантастические твари|fantastic beasts/],
 ["Форсаж",/форсаж|fast (&|and) furious|fast x\||fast five/],
 ["Чужой и Хищник",/\|чужой|\|чужие|\|aliens?[\s:|]|хищник|predator|прометей|prometheus/],
 ["Терминатор",/терминатор|terminator/],
 ["Миссия невыполнима",/миссия невыполнима|mission[:\s]+impossible/],
 ["Пираты Карибского моря",/пираты карибского|pirates of the caribbean/],
 ["Планета обезьян",/планета обезьян|planet of the apes/],
 ["Индиана Джонс",/индиана джонс|indiana jones/],
 ["Джеймс Бонд",/джеймс бонд|james bond|казино рояль|casino royale|скайфолл|skyfall|не время умирать|no time to die/],
 ["Мир Юрского периода",/юрск\S* период|jurassic/],
 ["Рокки и Крид",/\|рокки|\|rocky|\|крид|\|creed/],
 ["Шрек",/\|шрек|\|shrek/],
 ["Как приручить дракона",/как приручить дракона|how to train your dragon/],
 ["История игрушек",/история игрушек|toy story/],
 ["Кунг-фу Панда",/кунг-фу панда|kung fu panda/],
 ["Вестерос (Игра престолов)",/игра престолов|game of thrones|дом дракона|house of the dragon|рыцарь семи королевств|knight of the seven/],
 ["Во все тяжкие",/во все тяжкие|breaking bad|el camino|лучше звоните солу|better call saul/],
 ["DC",/бэтмен|batman|супермен|superman|чудо-женщина|wonder woman|аквамен|aquaman|отряд самоубийц|suicide squad|лига справедливости|justice league|тёмный рыцарь|темный рыцарь|dark knight|\|джокер|\|joker|\|флэш\||\|the flash/]
].map(([n,re,ex])=>({n,re:new RegExp(re.source,"iu"),ex:ex?new RegExp(ex.source,"iu"):null}));
const MARVEL_RE=new RegExp("мстител|avengers|железн\\S* человек|iron man|человек[\\s-]паук|spider-man|стражи галактики|guardians of the galaxy|чёрная пантера|черная пантера|black panther|доктор стрэндж|doctor strange|капитан америка|captain america|\\|тор[:\\s|]|\\|thor|человек-муравей|ant-man|сорвиголова|daredevil|шан-чи|shang-chi|\\|локи|\\|loki|вандавижн|wandavision|фантастическая четвёрка|фантастическая четверка|fantastic four|громовержцы|thunderbolts|дэдпул|deadpool|росомаха|wolverine|люди икс|x-men|блэйд|\\|blade|капитан марвел|captain marvel|вечные|eternals|джессика джонс|jessica jones|защитники|defenders|каратель|punisher|люк кейдж|luke cage|железный кулак|iron fist|мисс марвел|ms\\. marvel","iu");
const cleanColl=s=>String(s||"").replace(/\s*[\(\-–—]?\s*(коллекция|collection|серия)\)?\s*$/i,"").trim();
function uniBase(t){
  let s=String(t||"").replace(/[«»„“”"*]/g,"").trim();
  s=s.split(/\s*[:：—–]\s*/)[0];
  s=s.replace(/\.\s*часть.*$/i,"").replace(/\s+(?:часть\s+)?(?:\d+|[ivx]+)\s*$/i,"").trim();
  return s.length>=3?s:"";
}
function uniRaw(it,cm){
  if(it.uni)return it.uni;
  const key="|"+String(it.title||"").toLowerCase().replace(/ё/g,"е")+"|"+String(it.ext&&it.ext.en||"").toLowerCase().replace(/ё/g,"е")+"|";
  const key2="|"+String(it.title||"").toLowerCase()+"|"+String(it.ext&&it.ext.en||"").toLowerCase()+"|";
  for(const r of UNI_RULES)if((r.re.test(key)||r.re.test(key2))&&!(r.ex&&(r.ex.test(key)||r.ex.test(key2))))return r.n;
  const c=cm[it.id];if(c&&c.length)return UNI_FR[c[0].franchise]||FR[c[0].franchise];
  if(MARVEL_RE.test(key)||MARVEL_RE.test(key2))return MCU_NAME;
  if(it.coll&&it.coll.name)return cleanColl(it.coll.name)||null;
  return null;
}
/* of: id→название вселенной/серии; groups: название→записи (по году) */
function buildUni(){
  const cm=comicsMap(),of=new Map(),groups=new Map(),base=new Map();
  for(const it of DB.items){
    const u=uniRaw(it,cm);
    if(u){of.set(it.id,u);continue}
    const b=uniBase(it.title);if(!b)continue;
    const k=normT(b);let g=base.get(k);if(!g){g={name:b,items:[]};base.set(k,g)}g.items.push(it);
  }
  for(const g of base.values())if(g.items.length>=2)for(const it of g.items)of.set(it.id,g.name);
  for(const it of DB.items){const u=of.get(it.id);if(!u)continue;let a=groups.get(u);if(!a){a=[];groups.set(u,a)}a.push(it)}
  const mcuN=it=>{const c=(cm[it.id]||[]).find(c=>c.franchise==="MCU");return c&&isNum(c.num)?c.num:0};
  for(const a of groups.values())a.sort((x,y)=>(x.year||9999)-(y.year||9999)||mcuN(x)-mcuN(y)||cmpRu(x.title,y.title));
  return{of,groups};
}
function universeNames(){return[...buildUni().groups.keys()].sort(cmpRu)}
/* недостающие части: по коллекциям TMDB */
const UNIX={};
function rerenderPlan(){if(UI.tab==="plan")rerenderSoft()}
async function uniFind(name){
  const U=buildUni(),items=U.groups.get(name)||[];
  UNIX[name]="loading";rerenderPlan();
  try{
    const cids=new Set();
    for(const it of items){
      if(!(it.tmdb&&it.tmdb.type==="movie"))continue;
      if(it.coll&&it.coll.id){cids.add(it.coll.id);continue}
      const d=await tmdbGet("/movie/"+it.tmdb.id,{language:"ru-RU"});
      if(d.belongs_to_collection){it.coll={id:d.belongs_to_collection.id,name:d.belongs_to_collection.name};cids.add(it.coll.id)}
    }
    const have=recoHave(),out=[],seen=new Set();
    for(const cid of cids){
      const c=await tmdbGet("/collection/"+cid,{language:"ru-RU"});
      for(const p of c.parts||[]){const k="movie:"+p.id;if(seen.has(k)||have.h.has(k)||have.t.has(normT(p.title)))continue;
        seen.add(k);out.push({k,id:p.id,title:p.title,y:String(p.release_date||"").slice(0,4),rd:p.release_date||"",p:p.poster_path})}
    }
    out.sort((a,b)=>(a.rd||"9").localeCompare(b.rd||"9"));
    UNIX[name]=out;save();
  }catch(e){delete UNIX[name];toast("⚠ "+(e.message==="Failed to fetch"?"нет связи с TMDB":e.message))}
  rerenderPlan();
}
async function uniAdd(k,name){
  const [t,id]=k.split(":");toast("Добавляю…");
  try{const it=await tmdbNewItem(t,id,"planned");DB.items.push(it);
    if(Array.isArray(UNIX[name]))UNIX[name]=UNIX[name].filter(x=>x.k!==k);
    commit();toast("✓ «"+it.title+"» — в планах")}
  catch(e){toast("⚠ "+(e.message==="Failed to fetch"?"нет связи с TMDB":e.message))}
}
/* досчитываем даты выхода и коллекции через TMDB (тихо, в фоне) */
const PLD={busy:false,fail:0};
async function planEnsure(){
  if(PLD.busy||PLD.fail>2||!DB||!apiKey("tmdb"))return;
  const now=Date.now();
  const need=DB.items.filter(i=>i.tmdb&&i.tmdb.id&&(i.tmdb.type==="movie"||i.status==="planned")&&(!i.relChk||(i.status==="planned"&&isUpcoming(i)&&now-i.relChk>3*864e5))).slice(0,80);
  if(!need.length)return;
  PLD.busy=true;let changed=0,done=0,ix=0;
  const work=async()=>{
    while(ix<need.length){
      const it=need[ix++];
      try{
        const d=await tmdbGet(`/${it.tmdb.type}/${it.tmdb.id}`,{language:"ru-RU"});
        const rd=d.release_date||d.first_air_date||"";
        const c=d.belongs_to_collection?{id:d.belongs_to_collection.id,name:d.belongs_to_collection.name}:null;
        if(rd&&it.relDate!==rd){it.relDate=rd;changed++}
        if(c&&(!it.coll||it.coll.id!==c.id)){it.coll=c;changed++}
        if(it.status==="planned"&&!rd&&it.tmdb.type==="tv"&&["Planned","In Production"].includes(d.status)&&!it.unreleased){it.unreleased=true;changed++}
        it.relChk=now;done++;
      }catch(e){PLD.fail=/ключ|401/.test(e.message||"")?9:PLD.fail+1;return}
    }
  };
  try{await Promise.all([work(),work(),work()])}finally{PLD.busy=false}
  if(done){save();if(changed)rerenderSoft()}
}

/* ============ VIEW: plan ============ */
function planCard(it,U){
  const upc=isUpcoming(it),x=extChip(it),ser=it.kind==="series",
    /* главное при выборе — сколько это займёт: фильм — длительность, сериал — число сезонов */
    len=upc?relLabel(it).replace(/^[^\p{L}\p{N}]+/u,"").split(" · ")[0]:ser&&it.seasonsTotal?segCount(it,it.seasonsTotal):isNum(totalMinutes(it))?fmtDur(totalMinutes(it)):"";
  /* действия: на компьютере — на постере под мышью, на телефоне — внизу окна проекта */
  const qa=wPhone.matches?"":`<span class="qa" data-noshot aria-hidden="true">${upc?`<button type="button" tabindex="-1" data-relnow="${it.id}" title="Уже вышло — перенести в основной список"><i class="ico ico-check"></i>Уже вышло</button>`:`${ser?`<button type="button" tabindex="-1" data-start="${it.id}" title="Начать смотреть"><i class="ico ico-play"></i>Начать</button>`:""}<button type="button" tabindex="-1" data-finish="${it.id}" title="Отметить просмотренным и оценить"><i class="ico ico-check"></i>Просмотрено</button>`}<button type="button" tabindex="-1" data-edit="${it.id}" title="Изменить"><i class="ico ico-edit"></i></button></span>`;
  return `<div class="card pl${upc?" upc":""}" data-open="${it.id}">
     <div class="poster">${posterHTML(it)}${qa}</div>
     <div class="body"><div class="plr"><b class="pln${upc?" rel":""}"${upc?` title="${esc(relLabel(it))}"`:""}>${len?esc(len):"—"}</b><span class="wnts" data-noshot>${wantBtns(it)}</span></div>
       <div class="t">${esc(it.title)}</div>
       <div class="m m1"><span class="ty">${esc(it.type)}</span>${it.year?`<span class="yr">${it.year}</span>`:""}${x}</div>
       ${UI.planShowSeen?seenRow(it,true):""}
     </div></div>`;
}
/* при сортировке «очень хочу» желанное стоит отдельно: сначала то, что хотите оба */
function planGrid(L,U){
  const g=(l,k="p")=>`<div class="grid plan">${lazyHTML("plan:"+k,l,it=>planCard(it,U),"div")}</div>`,N=DB.raters.length;
  if((UI.planSort||"want")!=="want"||N<2||!L.some(wantN))return g(L);
  const w=L.filter(wantN),all=w.every(i=>wantN(i)===N),parts=[[all?"Хотите оба":"Очень хотите",w],["Остальное",L.filter(i=>!wantN(i))]];
  return parts.filter(p=>p[1].length).map(([h,l],i)=>`<section class="plg"><h3 class="plsoon">${h} <small>${l.length}</small></h3>${g(l,i)}</section>`).join("");
}
function ucPoster(i){return i.poster?`<img src="${esc(i.poster)}" alt="" loading="lazy" onerror="this.remove()">`:posterHTML(i,false)}
function planUniHTML(U,list){
  const keep=new Set(list.map(i=>i.id));
  let names=[...U.groups.keys()].filter(n=>U.groups.get(n).some(i=>keep.has(i.id)));
  if(UI.planUni)names=names.filter(n=>n===UI.planUni);
  names.sort((a,b)=>U.groups.get(b).filter(i=>i.status==="planned").length-U.groups.get(a).filter(i=>i.status==="planned").length||cmpRu(a,b));
  if(!names.length)return `<div class="empty">Вселенных и серий среди планов пока не нашлось. Они определяются по названиям (Marvel, Джон Уик, Дюна…), по коллекциям TMDB и по общему началу названия («Матрица 2», «Матрица 3»). Можно задать вручную в поле «Вселенная / серия» при редактировании записи.</div>`;
  return names.map(n=>{
    const items=U.groups.get(n),done=items.filter(i=>i.status==="watched"),pl=items.filter(i=>i.status==="planned"),up=pl.filter(isUpcoming);
    const sc=avg(done.map(i=>itemScore(i)).filter(isNum)),miss=UNIX[n];
    const canFind=apiKey("tmdb")&&items.some(i=>i.tmdb&&i.tmdb.type==="movie");
    const cards=items.map(i=>{
      const v=i.status==="watched"?itemScore(i):null,upc=isUpcoming(i);
      const st=i.status==="watched"?`<span class="us w"${isNum(v)?` style="background:${scoreColor(v)}"`:""}>${isNum(v)?f1(v):"✓"}</span>`:i.status==="watching"?`<span class="us c">▶ смотрим</span>`:upc?`<span class="us u">скоро</span>`:`<span class="us p">в планах</span>`;
      return `<div class="uc ${i.status}${upc?" upc":""}" data-open="${i.id}" title="${esc(i.title)}"><div class="rp">${ucPoster(i)}${st}</div><div class="rb"><b>${esc(i.title)}</b><span class="dim">${i.year||"—"}${i.status==="planned"&&seenList(i).length?` · 👁 ${esc(seenList(i).join(", "))}`:""}</span></div></div>`}).join("");
    const missCards=Array.isArray(miss)?miss.map(m=>`<div class="uc miss"><div class="rp">${m.p?`<img src="${tmdbImg(m.p,"w342")}" alt="" loading="lazy">`:`<span class="ph0">${esc(initials(m.title))}</span>`}<span class="us m">нет в списке</span></div><div class="rb"><b>${esc(m.title)}</b><span class="dim">${m.y||"—"}</span><button class="btn sm" data-unifadd="${m.k}">＋ В планы</button></div></div>`).join(""):"";
    return `<section class="panel unp" data-uni="${esc(n)}">
      <div class="uhead"><h3>${esc(n)}</h3><span class="dim">${items.length} ${plural(items.length,"часть","части","частей")} · просмотрено ${done.length} · в планах ${pl.length-up.length}${up.length?` · скоро ${up.length}`:""}</span><div class="sp"></div>${isNum(sc)?`<span class="dim" style="font-size:12.5px">средняя оценка</span>${scBadge(sc)}`:""}</div>
      <div class="uprog" title="Просмотрено ${done.length} из ${items.length}"><i style="width:${(done.length/items.length*100).toFixed(1)}%"></i></div>
      <div class="urow">${cards}${missCards}</div>
      ${canFind?`<div class="ufoot">${miss==="loading"?`<span class="dim">⏳ Ищу недостающие части в коллекциях TMDB…</span>`:Array.isArray(miss)?`<span class="dim">${miss.length?`Не хватает по коллекциям TMDB: ${miss.length}`:"По коллекциям TMDB все части уже у вас"}</span><button class="btn sm ghost" data-unifind="${esc(n)}">↻</button>`:`<button class="btn sm" data-unifind="${esc(n)}">🔎 Найти недостающие части</button>`}</div>`:""}
    </section>`}).join("");
}
function vPlan(){
  if(UI.planList==="soon")UI.planList="plan";
  if(UI.planList==="prop")return vProp();
  if(UI.planList==="eps")return vEps();
  if(UI.planList==="hist")return vHist();
  const U=buildUni();
  const all=DB.items.filter(i=>i.status==="planned");
  const tp={};all.forEach(i=>tp[i.type]=(tp[i.type]||0)+1);
  const nSeen=all.filter(i=>seenList(i).length).length;
  const gCnt={};all.forEach(i=>(i.genres||[]).forEach(g=>gCnt[g]=(gCnt[g]||0)+1));
  if(UI.planGenre&&!gCnt[UI.planGenre])UI.planGenre="";
  let list=all.slice();
  if(UI.planType!=="all")list=list.filter(i=>i.type===UI.planType);
  if(UI.planAw){finKick("awards");list=list.filter(i=>awFilterOk(i,UI.planAw))}
  if(UI.planSeen==="new")list=list.filter(i=>!seenList(i).length);
  else if(UI.planSeen==="seen")list=list.filter(i=>seenList(i).length);
  const uniNames=[...U.groups].filter(([n,a])=>a.some(i=>i.status==="planned")).map(([n])=>n).sort(cmpRu);
  if(UI.planUni&&!uniNames.includes(UI.planUni))UI.planUni="";
  const uni=UI.planView==="uni";
  const nAct=(UI.planSeen!=="all"?1:0)+(UI.planUni?1:0)+(uni?1:0)+(wPhone.matches&&(UI.planSort||"want")!=="want"?1:0)+(UI.planAw?1:0)+(UI.planGenre?1:0)+(UI.planDur&&UI.planDur!=="all"?1:0);
  if(UI.planUni&&!uni)list=list.filter(i=>U.of.get(i.id)===UI.planUni);
  if(UI.planGenre)list=list.filter(i=>(i.genres||[]).includes(UI.planGenre));
  const DURB=[["a","до 90 мин",m=>m<=90],["b","90–120",m=>m>90&&m<=120],["c","120–150",m=>m>120&&m<=150],["d","от 150 мин",m=>m>150]];
  const durOf=i=>{const m=totalMinutes(i);return isNum(m)&&m>0?m:null};
  const dCnt={};DURB.forEach(([k,,f])=>dCnt[k]=list.filter(i=>{const m=durOf(i);return m!=null&&f(m)}).length);
  const noDur=list.filter(i=>durOf(i)==null).length,pd=DURB.find(b=>b[0]===UI.planDur);
  if(pd)list=list.filter(i=>{const m=durOf(i);return m!=null&&pd[2](m)});
  const S={want:(a,b)=>wantN(b)-wantN(a)||S.added(a,b),added:(a,b)=>(a.addedAt||0)-(b.addedAt||0)||(a.id>b.id?1:-1),title:(a,b)=>cmpRu(a.title,b.title),dur:(a,b)=>(totalMinutes(a)||0)-(totalMinutes(b)||0),year:(a,b)=>(a.year||0)-(b.year||0),budget:(a,b)=>(finV(b,"b")??-1)-(finV(a,"b")??-1)||cmpRu(a.title,b.title),revenue:(a,b)=>(finV(b,"r")??-1)-(finV(a,"r")??-1)||cmpRu(a.title,b.title),awards:(a,b)=>(awScore(b)??-1)-(awScore(a)??-1)||cmpRu(a.title,b.title)};
  finKick(UI.planSort);
  list.sort(S[UI.planSort]||S.want);
  const up=list.filter(isUpcoming).sort((a,b)=>String(a.relDate||"9999").localeCompare(String(b.relDate||"9999"))||(a.year||9999)-(b.year||9999)||cmpRu(a.title,b.title));
  const rel=list.filter(i=>!isUpcoming(i));
  const tot=rel.reduce((s,i)=>s+(totalMinutes(i)||0),0);
  const body=uni?planUniHTML(U,list):
    (rel.length?planGrid(rel,U):(up.length?"":`<div class="empty">${all.length?"По этим фильтрам ничего нет.":"План пуст. Добавьте что-нибудь посмотреть — или загляните в «Каталог»!"}</div>`))+
    (up.length?`<h3 class="plsoon">Ещё не вышли <small>${up.length}</small></h3><div class="grid plan">${up.map(it=>planCard(it,U)).join("")}</div>`:"");
  const sortSel=`<select class="inp" aria-label="Сортировка" data-uis="planSort">${[["want","Сначала «очень хочу»"],["added","По дате добавления"],["title","По названию"],["dur","По длительности"],["year","По году"],["budget","💰 По бюджету"],["revenue","💵 По сборам"],["awards","🏆 По наградам (Оскар)"]].map(([k,n])=>`<option value="${k}" ${UI.planSort===k?"selected":""}>${n}</option>`).join("")}</select>`;
  return `<div class="ptitle"><div><h1>Планы</h1><p>${rel.length} на выбор${tot?`, ≈ ${hoursStr(tot).replace(/ /g," ")}`:""}${up.length?`. Ещё не вышли: ${up.length}`:""}</p></div><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" data-rl="open" title="Выбрать, что смотреть сегодня">🎰 Рулетка</button><button class="btn pri" id="addPlan">＋ В планы</button></div></div>
  ${planSwitch()}
  <div class="toolbar plbar wtb">
    <div data-ui="planFiltOpen" style="display:contents"><button class="btn pfbtn ${nAct?"on":""}" data-v="${UI.planFiltOpen?"":"1"}" aria-expanded="${UI.planFiltOpen?"true":"false"}">Фильтры${nAct?` <span class="nb">${nAct}</span>`:""}</button></div>
    <div class="chips" data-ui="planType"><button class="chip ${UI.planType==="all"?"on":""}" data-v="all">Все</button>${Object.keys(tp).map(t=>`<button class="chip ${UI.planType===t?"on":""}" data-v="${esc(t)}">${esc(t)} <small>${tp[t]}</small></button>`).join("")}</div>
    <div class="sp"></div>
    ${uni||wPhone.matches?"":sortSel}
    <button class="btn icon" data-shot="#plist" data-shot-title="Планы" title="Скопировать планы картинкой" aria-label="Скопировать планы картинкой"><i class="ico ico-cam"></i></button>
  </div>
  ${uni||wPhone.matches?"":finBannerHTML(UI.planSort)}
  ${UI.planFiltOpen?`<div class="toolbar pfpanel">
    <div class="seg" data-ui="planView"><button data-v="list" class="${uni?"":"on"}">Список</button><button data-v="uni" class="${uni?"on":""}">🌐 Вселенные</button></div>
    <div class="chips" data-ui="planSeen"><button class="chip ${UI.planSeen==="all"?"on":""}" data-v="all">Любые</button><button class="chip ${UI.planSeen==="new"?"on":""}" data-v="new">Новое для обоих <small>${all.length-nSeen}</small></button><button class="chip ${UI.planSeen==="seen"?"on":""}" data-v="seen">👁 Пересмотр <small>${nSeen}</small></button></div>
    ${Object.keys(gCnt).length?selectHTML("planGenre",[["","Жанр: любой"],...Object.keys(gCnt).sort(cmpRu).map(g=>[g,`${esc(g)} (${gCnt[g]})`])],UI.planGenre||""):""}
    <div class="chips" data-ui="planDur" title="Для сериалов учитывается общая длительность всех серий"><button class="chip ${pd?"":"on"}" data-v="all">Любая длительность</button>${DURB.map(([k,n])=>`<button class="chip ${UI.planDur===k?"on":""}" data-v="${k}">${n} <small>${dCnt[k]}</small></button>`).join("")}</div>
    ${pd&&noDur?`<span class="dim" style="font-size:12px">без длительности скрыто: ${noDur}</span>`:""}
    <div class="sp"></div>
    ${uniNames.length?`<select class="inp" data-uis="planUni" title="Фильтр по вселенной или серии"><option value="">Все вселенные и серии</option>${uniNames.map(n=>`<option value="${esc(n)}" ${UI.planUni===n?"selected":""}>${esc(n)}</option>`).join("")}</select>`:""}
    ${selectHTML("planAw",[["","Оскар: любые"],["win","Лауреаты Оскара"],["nom","Номинанты Оскара"],["none","Без Оскара"]],UI.planAw||"")}${UI.planAw?finBannerHTML("awards"):""}
    ${uni||!wPhone.matches?"":sortSel+finBannerHTML(UI.planSort)}
    ${uni?"":`<label class="chk"><input type="checkbox" id="planSeenChk" ${UI.planShowSeen?"checked":""}> Показывать, кто уже смотрел</label>`}
    ${uni?"":gridSizerHTML()}
    ${fDone(rel.length+up.length)}
  </div>`:""}
  <div id="plist">${body}</div>`;
}

/* ============ аналитика: Статистика + Вкусы + Мы и мир ============ */
/* ============ Напоминания о премьерах ============ */
function premAlerts(){
  if(!DB)return[];const t=todayStr(),T0=new Date(t+"T00:00:00"),out=[];
  for(const it of DB.items){
    if(it.status!=="planned"||!it.relDate)continue;
    const days=Math.round((new Date(it.relDate+"T00:00:00")-T0)/864e5);
    if(isNaN(days))continue;
    if(days>=0&&days<=7)out.push({it,days,k:"soon"});
    else if(days<0&&days>=-4)out.push({it,days,k:"out"});
  }
  return out.sort((a,b)=>a.days-b.days);
}
function premWhen(a){const d=a.days;return a.k==="out"?(d===-1?"вышел вчера — можно смотреть":"вышел "+(-d)+" "+plural(-d,"день","дня","дней")+" назад — можно смотреть"):d===0?"сегодня":d===1?"завтра":"через "+d+" "+plural(d,"день","дня","дней")}
function premBarHTML(){
  if(!["watched","plan","catalog"].includes(UI.tab))return"";
  const L=premAlerts();if(!L.length)return"";
  const key=todayStr()+":"+L.map(a=>a.it.id).join(",");
  if(UI.premOff===key)return"";
  const today=L.filter(a=>a.days===0);
  if(today.length&&UI.premToast!==todayStr()){UI.premToast=todayStr();saveUI();setTimeout(()=>toast("🔔 Сегодня выходит: "+today.map(a=>a.it.title).join(", ")),900)}
  return `<div class="prem" role="status" data-premkey="${esc(key)}"><b>🔔 Премьеры из ваших планов</b>${L.map(a=>`<a class="pi${a.days===0||a.k==="out"?" now":""}" data-open="${a.it.id}" role="button" tabindex="0">${esc(a.it.title)} <small>${premWhen(a)}</small></a>`).join("")}<button class="px" type="button" data-premx="1" title="Скрыть до завтра" aria-label="Скрыть">✕</button></div>`;
}
document.addEventListener("click",e=>{
  const b=e.target.closest&&e.target.closest("[data-premx]");if(!b)return;
  e.preventDefault();e.stopPropagation();
  const bar=b.closest(".prem");UI.premOff=bar?bar.dataset.premkey:"";saveUI();if(bar)bar.remove();
},true);

/* ============ Аналитика → «Вместе и порознь» ============ */
function vSplit(){
  const R=DB.raters;
  const W=DB.items.filter(i=>i.status==="watched"||(i.status==="watching"&&(hasRatings(i.ratings)||seasonsRated(i).length)));
  const G=new Map();
  for(const it of W){const b=watchedBy(it),k=b.length===R.length?"_all":b.join("|");
    if(!G.has(k))G.set(k,{k,names:b,label:k==="_all"?"Вместе":"Только "+b.join(" и "),items:[]});G.get(k).items.push(it)}
  const groups=[...G.values()].sort((a,b)=>(a.k==="_all"?-1:b.k==="_all"?1:0)||b.items.length-a.items.length);
  groups.forEach((g,i)=>{g.c=g.k==="_all"?"var(--ui)":g.names.length===1?P_COL[R.indexOf(g.names[0])%4]||"var(--ui2)":"var(--ui2)";g.mins=g.items.reduce((a,x)=>a+watchedMinutes(x),0);
    g.per=R.map(n=>avg(g.items.map(x=>itemScore(x,n))));g.avg=avg(g.items.map(x=>itemScore(x)))});
  const totN=W.length,totM=groups.reduce((a,g)=>a+g.mins,0);
  const solo=groups.filter(g=>g.k!=="_all");
  if(!totN)return `<div class="ptitle"><div><h1>Вместе и порознь</h1><p>Пока нет просмотренного</p></div></div>`;
  const cards=`<div class="spl-g">${groups.map(g=>`<div class="spl-c" style="--c:${g.c}"><h4>${esc(g.label)}</h4><div class="big">${g.items.length}</div><small>${plural(g.items.length,"запись","записи","записей")} · ${hoursStr(g.mins)}${isNum(g.avg)?` · средняя ${f1(g.avg)}`:""}</small></div>`).join("")}</div>`;
  const bar=totM>0?`<div class="spl-bar" role="img" aria-label="Доли времени просмотра">${groups.filter(g=>g.mins>0).map(g=>`<i style="width:${(g.mins/totM*100).toFixed(2)}%;background:${g.c}" title="${esc(g.label)}: ${hoursStr(g.mins)}">${g.mins/totM>.09?Math.round(g.mins/totM*100)+"%":""}</i>`).join("")}</div>
    <div class="spl-lg">${groups.map(g=>`<span><i style="background:${g.c}"></i>${esc(g.label)} · ${hoursStr(g.mins)}</span>`).join("")}</div>`:"";
  const table=`<table class="spl-t"><thead><tr><th>Кто смотрел</th><th>Записей</th><th>Время</th>${R.map(n=>`<th>Ср. ${esc(n)}</th>`).join("")}<th>Общая</th></tr></thead><tbody>${groups.map(g=>`<tr><td><span class="bxa-dot" style="background:${g.c};display:inline-block;margin-right:7px"></span>${esc(g.label)}</td><td>${g.items.length}</td><td>${hoursStr(g.mins)}</td>${g.per.map(v=>`<td>${isNum(v)?scBadge(v,"sm"):"—"}</td>`).join("")}<td>${scBadge(g.avg,"sm")}</td></tr>`).join("")}</tbody></table>`;
  /* по годам */
  const yr=new Map();let nodate=0;
  for(const g of groups)for(const it of g.items){const d=itemDate(it);if(!d){nodate++;continue}const y=d.getFullYear();if(!yr.has(y))yr.set(y,{});const o=yr.get(y);o[g.k]=(o[g.k]||0)+1}
  const ys=[...yr.keys()].sort((a,b)=>a-b);
  let chart="";
  if(ys.length&&solo.length){
    const W2=700,H=230,L=34,Rr=8,T=10,B=26,pw=W2-L-Rr,ph=H-T-B,cw=pw/ys.length,bw=Math.min(54,cw*.66);
    const tots=ys.map(y=>Object.values(yr.get(y)).reduce((a,v)=>a+v,0)),mx=Math.max(...tots);
    const nice=x=>x<=5?5:x<=10?10:Math.ceil(x/10)*10,hi=nice(mx),step=hi<=10?(hi<=5?1:2):Math.ceil(hi/5/5)*5||5;
    const y=v=>T+ph-v/hi*ph;
    let g="";for(let v=0;v<=hi;v+=step){g+=`<line x1="${L}" x2="${W2-Rr}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" class="bxa-gl${v===0?" z":""}"/><text x="${L-6}" y="${y(v).toFixed(1)}" class="bxa-yt">${v}</text>`}
    const bars=ys.map((yy,i)=>{let acc=0;const x0=L+i*cw+(cw-bw)/2;const segs=groups.map(gp=>{const v=yr.get(yy)[gp.k]||0;if(!v)return"";const y1=y(acc+v),h=y(acc)-y1;acc+=v;return `<rect x="${x0.toFixed(1)}" y="${y1.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(0,h-.8).toFixed(1)}" fill="${gp.c}"><title>${yy} · ${esc(gp.label)}: ${v}</title></rect>`}).join("");
      return segs+`<text x="${(L+i*cw+cw/2).toFixed(1)}" y="${H-8}" class="bxa-xt">${yy}</text>`}).join("");
    chart=`<div class="bxa-ch" style="margin-top:6px"><svg viewBox="0 0 ${W2} ${H}" role="img" aria-label="Записи по годам: вместе и порознь">${g}${bars}</svg></div><div class="spl-lg" style="padding:0 4px">${groups.map(gp=>`<span><i style="background:${gp.c}"></i>${esc(gp.label)}</span>`).join("")}</div>${nodate?`<p class="bxa-cap" style="text-align:left">У ${nodate} ${plural(nodate,"записи","записей","записей")} нет даты просмотра — их на графике нет.</p>`:""}`;
  }
  /* списки «смотрел(а) один(а)» */
  const lists=solo.map(g=>{
    const L=g.items.slice().sort((a,b)=>(itemScore(b)??-1)-(itemScore(a)??-1)).slice(0,12);
    const others=R.filter(n=>!g.names.includes(n));
    return `<section class="spl-s"><h3>${esc(g.label)} <span class="nb">${g.items.length}</span></h3><p>${esc(others.join(" и "))} ${others.length>1?"этого не видели":"этого не видел(а)"} — лучшее по оценке, чтобы было что посоветовать или посмотреть вместе.</p>
      <div class="spl-l">${L.map(it=>`<div class="epr" data-open="${it.id}"><div class="mini">${posterHTML(it,false)}</div><div class="eb"><b>${esc(it.title)}</b><span class="dim">${esc(it.type||"")}${it.year?" · "+it.year:""}</span></div>${scBadge(itemScore(it),"sm")}</div>`).join("")}</div></section>`}).join("");
  const empty=solo.length?"":`<div class="panel" style="margin-top:14px"><h3>Всё смотрели вместе</h3><p class="muted" style="margin:6px 0 0">Если что-то смотрел(а) только один из вас, в окне оценки или в редактировании записи снимите галочку у второго в строке «Кто смотрел» — здесь появятся раздельные цифры.</p></div>`;
  return `<div class="ptitle"><div><h1>Вместе и порознь</h1><p>${totN} ${plural(totN,"запись","записи","записей")} · ${hoursStr(totM)} в сумме${solo.length?` · порознь ${solo.reduce((a,g)=>a+g.items.length,0)}`:""}</p></div></div>
  ${cards}${bar}${solo.length?`<h3 style="margin:20px 0 8px">Сводка</h3>${table}${chart?`<h3 style="margin:22px 0 4px">Записи по годам</h3>${chart}`:`<p class="bxa-cap" style="text-align:left;margin-top:10px">График по годам появится, когда у записей будет дата просмотра.</p>`}`:""}${lists}${empty}`;
}
const SUBTABS=[["stats","📊 Статистика"],["taste","🤝 Вкусы"],["world","🌍 Мы и мир"],["wrapped","🦊 Лисий год"],["geo","🗺 География"],["actors","🎭 Актёры"],["oscar","🏆 Оскар"],["split","Вместе и порознь"]];
function vAnalytics(){
  const sub=SUBTABS.some(s=>s[0]===UI.sub)?UI.sub:"stats";
  const body=({stats:vStats,taste:vTaste,world:vWorld,wrapped:vWrapped,geo:vGeo,actors:vActors,oscar:vOscar,split:vSplit}[sub])();
  /* название раздела видно на вкладке, поэтому внутри оставляем его только для программ чтения с экрана */
  return `<div class="ptitle"><div><h1>Аналитика</h1><p>Статистика, вкусы и сравнения по вашим оценкам</p></div></div>`+`<div class="subnav"><div class="seg lg" data-ui="sub" role="tablist">${SUBTABS.map(([k,n])=>`<button role="tab" data-v="${k}" class="${sub===k?"on":""}" aria-selected="${sub===k}">${n}</button>`).join("")}</div></div>`+`<div class="anv">${body.replace(/<h1>([\s\S]*?)<\/h1>/,'<h2 class="vh">$1</h2>')}</div>`;
}
function tabsPanel(){
  return `<div class="panel" id="tabsP"><h3>Вкладки</h3><p>Какие вкладки показывать в меню (на этом устройстве). Скрытое можно вернуть здесь в любой момент.</p>
    <div class="tabvis">${TABS.filter(t=>t.id!=="data").map(t=>`<label class="chk"><input type="checkbox" data-tabvis="${t.id}" ${tabHidden(t.id)?"":"checked"}><span class="ic"><i class="ico ico-${t.id}"></i></span>${esc(t.n)}</label>`).join("")}</div></div>`;
}

/* ============ быстрые действия (перехватываем клик раньше общих обработчиков) ============ */
document.addEventListener("click",e=>{
  const t=e.target.closest("[data-seen],[data-planuni],[data-unifind],[data-unifadd],[data-relnow],[data-cadd],[data-cwatch],[data-chide],[data-cprev],[data-cretry],[data-ckey],[data-cunhide],[data-csimi],[data-csimk],[data-csimx],[data-ppick],[data-spms],[data-reply],[data-toplan],[data-propdel],[data-cprop],[data-ccprop]");
  if(!t)return;
  e.stopPropagation();e.preventDefault();
  const d=t.dataset;
  if(d.csimi){const it=itemById(d.csimi);if(it)catSimilarFor(it);return}
  if(d.csimk){const x=catFind(d.csimk);if(x)catSimilar(x.t,x.id,x.title);return}
  if(d.csimx!==undefined){UI.catSim=null;saveUI();render(true);return}
  if(d.spms){segManager(d.spms);return}
  if(d.ppick&&d.pn){const id=d.ppick,n=+d.pn;segPick(id,n,()=>{closeDlg("dlg2");commit();openDetail(id,n)});return}
  if(d.ppick){const it=itemById(d.ppick);if(it)openPosterPicker(it.tmdb,it.title,it.year,u=>{it.poster=u;commit();openDetail(it.id)});return}
  if(d.seen){toggleSeen(d.seen,d.who,!!t.closest("dialog"));return}
  if(d.reply){const it=itemById(d.reply);if(it&&d.who)setReply(d.reply,d.who,replyOf(it,d.who)===d.v?"":d.v);return}
  if(d.toplan){const it=itemById(d.toplan);if(it){it.status="planned";it.addedAt=Date.now();if(t.closest("#dlg2")&&!t.closest("#actView"))closeDlg("dlg2");if(t.closest("#dlg"))closeDlg();commit();actRepaint();{const sn=seenList(it);toast("✓ «"+it.title+"» — в планах"+(sn.length?" · "+sn.join(", ")+(sn.length>1?" смотрели":" смотрел(а)"):""))}}return}
  if(d.propdel){const it=itemById(d.propdel);if(it&&confirm("Убрать «"+it.title+"» из списка «На согласовании»?"))removeItem(it,`Убрано: «${it.title}»`);return}
  if(d.cprop){if(t.closest("#dlg2")&&!t.closest("#actView"))closeDlg("dlg2");catAdd(d.cprop,"prop");return}
  if(d.ccprop){const c=DB.catalog.find(x=>x.id===d.ccprop);if(c){const it={id:uid("i"),title:c.title,type:"Фильм",kind:"movie",status:PROP,year:c.year||null,genres:["Кинокомикс"],synopsis:"",poster:"",duration:null,ratings:{},order:null,watchedAt:null,addedAt:Date.now()};DB.items.push(it);c.link={itemId:it.id,season:null};commit();toast("🤝 На согласовании: "+c.title)}return}
  if(d.planuni!==undefined){UI.planUni=d.planuni;UI.planView="uni";saveUI();if(t.closest("dialog"))closeDlg();if(UI.tab!=="plan")location.hash="plan";else render(true);return}
  if(d.unifind){uniFind(d.unifind);return}
  if(d.unifadd){const s=t.closest("[data-uni]");t.disabled=true;uniAdd(d.unifadd,s?s.dataset.uni:"");return}
  if(d.relnow){const it=itemById(d.relnow);if(it){it.relDate=todayStr();delete it.unreleased;commit();toast("«"+it.title+"» — теперь можно смотреть")}return}
  if(d.cadd){if(t.closest("#dlg2")&&!t.closest("#actView"))closeDlg("dlg2");catAdd(d.cadd,"plan");return}
  if(d.cwatch){catAdd(d.cwatch,"watch");return}
  if(d.chide){DB.recoHide=[...new Set([...(DB.recoHide||[]),d.chide])];save();if(t.closest("#dlg2"))closeDlg("dlg2");catPaint();return}
  if(d.cprev){ACT.back=t.closest("#actView")&&ACT.cur?ACT.cur.id:0;catPreview(d.cprev);return}
  if(d.cretry!==undefined){CAT.err="";catMore();return}
  if(d.cunhide!==undefined){DB.recoHide=[];save();catPaint();return}
  if(d.ckey!==undefined){const k=($("#catKeyIn")||{}).value;if(k&&k.trim()){setApiKey("tmdb",k);toast("Ключ сохранён");render()}else toast("Вставьте ключ TMDB");return}
},true);

/* блок в карточке записи (диалог): дата выхода, вселенная, «уже видели» */
function detPlanBlock(it){
  const u=buildUni().of.get(it.id);
  return `<div class="dplan">${isUpcoming(it)?`<p class="rel" style="margin:0 0 8px;font-weight:700">🚧 Ещё не вышло · ${esc(relLabel(it))}</p>`:""}${u?`<p style="margin:0 0 8px"><button type="button" class="uchip" data-planuni="${esc(u)}">🌐 ${esc(u)}</button></p>`:""}<div class="wants"><span>Очень хочу:</span>${wantBtns(it,true)}</div>${seenRow(it)}</div>`;
}

/* ============ создание записи из TMDB (общая для «Может понравиться», каталога и вселенных) ============ */
async function tmdbNewItem(t,id,status="planned"){
  const o=await tmdbDetails(t,+id);
  const om=await omdbById(o.imdbId).catch(()=>null);
  const it={id:uid("i"),title:o.title,type:o.type,kind:o.series?"series":"movie",status,year:o.year,genres:o.genres,tags:[],synopsis:o.synopsis,poster:o.poster,
    ratings:{},order:null,watchedAt:null,seasons:[],addedAt:Date.now(),tmdb:o.tmdb,duration:o.series?null:o.duration};
  if(o.series)Object.assign(it,{seasonsTotal:o.seasonsTotal,episodes:o.episodes,episodeDuration:o.episodeDuration,seasonEpisodes:o.seasonEpisodes,totalDuration:null});
  if(o.relDate)it.relDate=o.relDate;
  if(o.coll)it.coll=o.coll;
  if(o.geo)it.geo=o.geo;
  it.relChk=Date.now();
  const ext={};if(o.en)ext.en=o.en;if(o.imdbId)ext.imdbId=o.imdbId;
  if(om){for(const s of ["imdb","rt","mc"])if(isNum(om[s]))ext[s]=om[s];ext.at=new Date().toISOString();ext.src="OMDb (авто)"}
  if(Object.keys(ext).length)it.ext=ext;
  return it;
}

/* ============ VIEW: каталог (что сейчас популярно на TMDB) ============ */
/* какой тип должен быть у карточки в каждой вкладке каталога */
const CAT_TYPE={movie:"Фильм",tv:"Сериал",anime:"Аниме",animem:"Аниме",dorama:"Дорама",cartoon:"Мультфильм",cartoontv:"Мультсериал"};
const CAT_CATS=[
  {k:"movie",n:"🎬 Фильмы",kind:"movie",p:{without_genres:"16"}},
  {k:"tv",n:"📺 Сериалы",kind:"tv",p:{without_genres:"16"}},
  {k:"anime",n:"🌸 Аниме",kind:"tv",p:{with_genres:"16",with_original_language:"ja"}},
  {k:"animem",n:"🌸 Аниме-фильмы",kind:"movie",p:{with_genres:"16",with_original_language:"ja"}},
  {k:"dorama",n:"🍜 Дорамы",kind:"tv",p:{with_origin_country:"KR|JP|CN|TW|TH|HK",without_genres:"16"}},
  {k:"cartoon",n:"🧸 Мультфильмы",kind:"movie",p:{with_genres:"16"},not:"ja"},
  {k:"cartoontv",n:"🧸 Мультсериалы",kind:"tv",p:{with_genres:"16"},not:"ja"}];
const CAT_SORTS=[["popular","Популярное сейчас"],["top","Лучшие по рейтингу"],["new","Свежие новинки"],["soon","Скоро выйдут · по дате"],["soonpop","Скоро выйдут · по популярности"],["revenue","Кассовые сборы (фильмы)"]];
const CG_MOVIE=[[28,"Боевик"],[12,"Приключения"],[35,"Комедия"],[80,"Криминал"],[99,"Документальный"],[18,"Драма"],[10751,"Семейный"],[14,"Фэнтези"],[36,"История"],[27,"Ужасы"],[9648,"Детектив"],[10749,"Мелодрама"],[878,"Фантастика"],[53,"Триллер"],[10752,"Военный"],[37,"Вестерн"]];
const CG_TV=[[10759,"Боевик и приключения"],[35,"Комедия"],[80,"Криминал"],[99,"Документальный"],[18,"Драма"],[10751,"Семейный"],[9648,"Детектив"],[10765,"Фантастика и фэнтези"],[10768,"Война и политика"],[10764,"Реалити"]];
const CAT={key:"",tok:0,loading:false,items:[],seen:new Set(),page:0,total:1,totalRes:0,err:""};
const CATB=new Set();
const catCur=()=>CAT_CATS.find(c=>c.k===UI.catCat)||CAT_CATS[0];
const catGenres=()=>catCur().kind==="tv"?CG_TV:CG_MOVIE;
function catReq(page){
  const c=catCur(),q=(UI.catQ||"").trim();
  if(UI.catSim&&UI.catSim.id)return{path:`/${UI.catSim.t}/${UI.catSim.id}/${CAT.simPath||"recommendations"}`,params:{language:"ru-RU",page}};
  if(q)return{path:"/search/multi",params:{query:q,language:"ru-RU",include_adult:"false",page}};
  const tv=c.kind==="tv",dk=tv?"first_air_date":"primary_release_date";
  const p=Object.assign({language:"ru-RU",include_adult:"false",page},c.p);
  if(UI.catGenre)p.with_genres=(p.with_genres?p.with_genres+",":"")+UI.catGenre;
  if(UI.catYear)p[tv?"first_air_date_year":"primary_release_year"]=UI.catYear;
  const today=todayStr();
  if(UI.catSort==="top"){p.sort_by="vote_average.desc";p["vote_count.gte"]=tv?150:400}
  else if(UI.catSort==="new"){p.sort_by=dk+".desc";p[dk+".lte"]=today;p["vote_count.gte"]=8}
  else if(UI.catSort==="soon"){p.sort_by=dk+".asc";p[dk+".gte"]=today}
  else if(UI.catSort==="soonpop"){p.sort_by="popularity.desc";p[dk+".gte"]=today}
  else if(UI.catSort==="revenue"&&!tv){p.sort_by="revenue.desc";p["vote_count.gte"]=300}
  else p.sort_by="popularity.desc";
  return{path:"/discover/"+c.kind,params:p};
}
const catNorm=(x,t)=>({k:t+":"+x.id,t,id:x.id,title:x.title||x.name||x.original_title||x.original_name||"?",orig:x.original_title||x.original_name||"",
  y:String(x.release_date||x.first_air_date||"").slice(0,4),rd:x.release_date||x.first_air_date||"",p:x.poster_path,v:x.vote_average,vc:x.vote_count||0,
  g:x.genre_ids||[],lang:x.original_language,oc:x.origin_country||[],ov:x.overview||""});
const catType=x=>tmdbType(x.t,{genre_ids:x.g,origin_country:x.oc,original_language:x.lang});
function catSync(){
  const key=JSON.stringify([!!apiKey("tmdb"),UI.catCat,UI.catSort,UI.catGenre,UI.catYear,(UI.catQ||"").trim(),UI.catSim&&UI.catSim.t+UI.catSim.id,catActorOn()?String(UI.catActor)+(UI.catActor==="*"?"|"+favShown().map(f=>f.id).join(","):""):""]);
  if(CAT.key!==key){Object.assign(CAT,{simPath:"",key,tok:CAT.tok+1,loading:false,items:[],seen:new Set(),page:0,total:1,totalRes:0,err:""})}
}
/* подходит ли запись под выбранную категорию каталога, жанр и год — для поиска по тексту и режима «любимые актёры»,
   где TMDB сам не умеет фильтровать */
const catPass=(x,c)=>x.t===c.kind
  &&tmdbRawType(x.t,{genre_ids:x.g,origin_country:x.oc,original_language:x.lang})===CAT_TYPE[c.k]
  &&(!c.not||x.lang!==c.not)
  &&(!UI.catGenre||(x.g||[]).includes(+UI.catGenre))
  &&(!UI.catYear||String(x.y)===String(UI.catYear));
async function catMore(){
  if(CAT.loading||CAT.page>=CAT.total)return;
  if(!apiKey("tmdb")){catPaint();return}
  if(catActorOn())return catActorMore();
  const tok=CAT.tok;CAT.loading=true;CAT.err="";catPaint();
  try{
    const {path,params}=catReq(CAT.page+1);
    let r=await tmdbGet(path,params);
    if(CAT.tok!==tok)return;
    if(UI.catSim&&!(r.results||[]).length&&!CAT.page&&!CAT.simPath){CAT.simPath="similar";const q2=catReq(1);r=await tmdbGet(q2.path,q2.params);if(CAT.tok!==tok)return}
    const c=catCur();let res=r.results||[];
    if(UI.catSim)res=res.map(x=>catNorm(x,UI.catSim.t));
    else if(path==="/search/multi")res=res.filter(x=>x.media_type==="movie"||x.media_type==="tv").map(x=>catNorm(x,x.media_type)).filter(x=>catPass(x,c));
    else{res=res.map(x=>catNorm(x,c.kind));if(c.not)res=res.filter(x=>x.lang!==c.not);res=res.filter(x=>tmdbRawType(x.t,{genre_ids:x.g,origin_country:x.oc,original_language:x.lang})===CAT_TYPE[c.k]);if(UI.catSort==="soon"||UI.catSort==="soonpop")res=res.filter(x=>x.p)}
    for(const x of res)if(!CAT.seen.has(x.k)){CAT.seen.add(x.k);CAT.items.push(x)}
    CAT.page=r.page||CAT.page+1;CAT.total=Math.min(r.total_pages||1,500);CAT.totalRes=r.total_results||0;
  }catch(e){if(CAT.tok===tok)CAT.err=e.message==="Failed to fetch"?"нет связи с TMDB":(e.message||"ошибка")}
  finally{if(CAT.tok===tok){CAT.loading=false;catPaint();setTimeout(catAuto,30)}}
}
function catAuto(){
  if(UI.tab!=="catalog"||CAT.loading||CAT.err||!CAT.page||CAT.page>=CAT.total)return;
  const s=$("#catSentinel");if(!s)return;
  if(s.getBoundingClientRect().top<innerHeight+600)catMore();
}
window.addEventListener("scroll",()=>{if(UI.tab==="catalog"){clearTimeout(catAuto.t);catAuto.t=setTimeout(catAuto,60)}},{passive:true});
window.addEventListener("resize",()=>{if(UI.tab==="catalog")catAuto()});
function catEnsure(){
  catSync();
  if(!CAT.page&&!CAT.loading&&!CAT.err&&apiKey("tmdb"))catMore();else catAuto();
}
function catIndex(){
  const bk=new Map(),bt=new Map();
  for(const i of DB.items){if(i.tmdb&&i.tmdb.id)bk.set(i.tmdb.type+":"+i.tmdb.id,i);bt.set(normT(i.title),i);if(i.ext&&i.ext.en)bt.set(normT(i.ext.en),i)}
  return{bk,bt};
}
function catState(x,ix){
  const a=ix.bk.get(x.k);if(a)return a;
  const b=ix.bt.get(normT(x.title))||(x.orig&&ix.bt.get(normT(x.orig)));
  if(b&&(!b.year||!x.y||Math.abs(b.year-(+x.y))<=1))return b;
  return null;
}
/* метка статуса в каталоге: смотрели / смотрим / на согласовании / в планах + кто уже видел */
function catBadge(st){
  const sn=st.status==="watched"?[]:seenList(st);
  const main=st.status==="watched"?(isSolo(st)?`<span class="ccb w" title="Остальные это не смотрели">👤 Только ${esc(soloTxt(st))}</span>`:`<span class="ccb w" title="Просмотрено${isNum(itemScore(st))?", ваша оценка "+f1(itemScore(st)):""}">✓${isNum(itemScore(st))?" "+f1(itemScore(st)):""}</span>`):st.status==="watching"?`<span class="ccb c">▶ Смотрим</span>`:st.status===PROP?`<span class="ccb q" title="На согласовании">🤝 Согласуем</span>`:`<span class="ccb p">В планах</span>`;
  const eye=sn.length?`<span class="ccb sub">${sn.length===DB.raters.length&&sn.length>1?"↻ Оба видели":"👁 "+esc(sn.join(", "))+" видел(а)"}</span>`:"";
  return main+eye;
}
function catCard(x,st,opts){
  const upc=x.rd&&x.rd>todayStr();
  const badge=st?catBadge(st):(opts&&opts.noHide?"":`<button class="cx" data-chide="${x.k}" title="Не интересно — скрыть" aria-label="Скрыть">✕</button>`);
  const acts=(!st?`<button data-cadd="${x.k}">＋ В планы</button><button class="alt" data-cprop="${x.k}">🤝 На согласование</button><button class="alt" data-cwatch="${x.k}">✓ Смотрели — оценить</button>`:st.status==="planned"?`<button class="alt" data-cwatch="${x.k}">✓ Смотрели — оценить</button>`:st.status==="proposed"?`<button class="alt" data-toplan="${st.id}">＋ В планы</button><button class="alt" data-cwatch="${x.k}">✓ Смотрели — оценить</button>`:"")+`<button class="alt" data-csimk="${x.k}">≈ Похожие</button>`;
  return `<div class="cc${st?" in":""}">
    <div class="cp" data-cprev="${x.k}" title="${esc(x.ov||x.title)}">${x.p?`<img loading="lazy" src="${tmdbImg(x.p,"w342")}" alt="">`:`<span class="ph0">${esc(initials(x.title))}</span>`}
      ${isNum(x.v)&&x.v>0&&x.vc>=5?`<span class="cr">★ ${x.v.toFixed(1)}</span>`:""}${badge}${x.who&&x.who.length?`<span class="cwho" title="${esc(x.who.join(", "))}">⭐ ${esc(x.who.length>1?x.who.length+" любимых":x.who[0])}</span>`:""}${upc?`<span class="cs">📅 ${new Date(x.rd+"T00:00:00").toLocaleDateString("ru-RU",{day:"numeric",month:"short",year:"numeric"}).replace(/\s*г\.$/,"")}</span>`:""}
      ${acts?`<div class="ccact">${acts}</div>`:""}</div>
    <div class="cbody" data-cprev="${x.k}"><b>${esc(x.title)}</b><span>${x.y||"—"} · ${esc(catType(x))}</span>${x.ch?`<span class="cch">${esc(x.ch)}${x.crew&&x.ep>1?" · "+x.ep+" эп.":""}</span>`:""}</div></div>`;
}
function catBodyHTML(){
  if(!apiKey("tmdb"))return `<div class="panel"><h3>Нужен бесплатный ключ TMDB</h3>
    <p class="muted" style="margin:6px 0 12px">Каталог берёт популярное с TMDB: тысячи фильмов, сериалов, аниме и дорам, листайте сколько хочется. Ключ — на themoviedb.org → Настройки → API (бесплатно, пара минут). Вставьте его сюда — он сохранится и во вкладке «Данные».</p>
    <div class="row"><input class="inp" id="catKeyIn" placeholder="Ключ TMDB (API Key или токен)" style="flex:1;min-width:200px" autocomplete="off"><button class="btn pri" data-ckey>Подключить</button></div></div>`;
  const ix=catIndex(),hid=new Set(DB.recoHide||[]),q=(UI.catQ||"").trim();
  let hiddenN=0;const vis=[];
  const actor=catActorOn(),AF=UI.catActF||"new",hotCut=new Date(Date.now()-365*864e5).toISOString().slice(0,10);
  for(const x of CAT.items){const st=catState(x,ix);
    if(actor){const hide=AF==="all"?false:AF==="fresh"?!!st:AF==="hot"?(!x.rd||x.rd<hotCut||(!!st&&st.status==="watched")):!!st&&st.status==="watched";if(hide){hiddenN++;continue}vis.push([x,st]);continue}
    if(!q&&!UI.catSim&&(hid.has(x.k)||(UI.catHide&&st&&!isSolo(st)))){hiddenN++;continue}vis.push([x,st])}
  if(actor&&AF==="hot")vis.sort((a,b)=>String(b[0].rd||"").localeCompare(String(a[0].rd||"")));
  const sk=CAT.loading?Array.from({length:CAT.page?6:18},()=>`<div class="cc sk"><div class="cp"></div><div class="cbody"><i></i><i></i></div></div>`).join(""):"";
  let note="";
  if(CAT.err)note=`<p class="rnote">⚠ ${esc(CAT.err)} <button class="btn sm" data-cretry>Повторить</button></p>`;
  else if(actor&&!CAT.loading&&CAT.page>=CAT.total&&!vis.length)note=`<div class="empty">${AF==="all"?"У этого актёра в TMDB пока нет работ.":AF==="hot"?"За последний год и в анонсах у этих актёров ничего нового, чего вы ещё не смотрели.":"Всё, что снимали эти актёры, вы уже смотрели 🎉 Переключите фильтр на «Все работы», если хотите увидеть список."}</div>`;
  else if(!CAT.loading&&CAT.page>=CAT.total&&!vis.length)note=`<div class="empty">Ничего не нашлось. Попробуйте другой жанр, год или запрос.</div>`;
  else if(!CAT.loading&&CAT.page&&CAT.page>=CAT.total)note=`<p class="rnote" style="text-align:center">Это всё, что есть в этой подборке</p>`;
  const nh=(DB.recoHide||[]).length;
  const stat=actor?(CAT.items.length?`<p class="rnote" style="margin:0 0 10px">Работ в TMDB: ${CAT.items.length}${hiddenN?` · скрыто ${hiddenN} по фильтру`:""}${CAT.items.some(x=>x.who&&x.who.length>1)?" · сверху — те, где снимались сразу несколько любимых":""}</p>`:""):CAT.items.length||CAT.loading?`<p class="rnote" style="margin:0 0 10px">Загружено ${CAT.items.length}${CAT.totalRes&&!(UI.catQ||"").trim()?` из ~${CAT.totalRes.toLocaleString("ru-RU")}`:""}${hiddenN?` · скрыто ${hiddenN} (уже в списке или «не интересно»)`:""}${nh?` · <button class="lnk2" data-cunhide>вернуть скрытые «не интересно» (${nh})</button>`:""}</p>`:"";
  return stat+`<div class="ccgrid">${vis.map(([x,st])=>catCard(x,st,{noHide:actor})).join("")}${sk}</div>${note}<div id="catSentinel" style="height:1px"></div>`;
}
function catPaint(){const el=$("#catBody");if(el)el.innerHTML=catBodyHTML()}
function vCatalog(){
  catSync();setTimeout(()=>{favBdayPaint();if(favList().length&&!FAVBD.size)favBdayCheck().catch(()=>{})},0);
  const gl=catGenres();if(UI.catGenre&&!gl.some(g=>String(g[0])===String(UI.catGenre)))UI.catGenre="";
  const sim=UI.catSim&&UI.catSim.id,actor=catActorOn(),y0=new Date().getFullYear();
  const years=Array.from({length:y0-1989},(_,i)=>y0+1-i);
  return `<div class="ptitle"><div><h1>Каталог</h1><p>Что сейчас смотрят: популярное из TMDB — фильмы, сериалы, аниме, дорамы. Нажмите на постер — подробности, планы и оценка.</p></div></div>
  ${sim?`<div class="simbar"><span>≈ Похожие на <b>${esc(UI.catSim.title)}</b></span><button class="btn sm" data-csimx>✕ Вернуться к каталогу</button></div>`:""}
  ${favBarHTML()}${actBarHTML()}
  ${actor?"":recoHTML()}
  ${actor?"":`<div class="chips catcats" data-ui="catCat">${CAT_CATS.map(c=>`<button class="chip ${UI.catCat===c.k?"on":""}" data-v="${c.k}">${c.n}</button>`).join("")}<i class="cat-sep"></i><button class="chip ${UI.catSort==="soon"||UI.catSort==="soonpop"?"on":""}" id="catSoon" ${(UI.catQ||"").trim()||sim||actor?"disabled":""} title="Фильмы и сериалы, которые ещё не вышли">📅 Скоро выйдут</button></div>`}
  ${(UI.catSort==="soon"||UI.catSort==="soonpop")&&!(UI.catQ||"").trim()&&!sim&&!actor?`<div class="toolbar catbar soonbar"><div class="seg" data-ui="catSort"><button data-v="soon" class="${UI.catSort==="soon"?"on":""}">По дате</button><button data-v="soonpop" class="${UI.catSort==="soonpop"?"on":""}">По популярности</button></div><span class="dim" style="font-size:12.5px">только с постером · ближайшие сверху, если «по дате»</span></div>`:""}
  <div class="toolbar catbar">
    <input class="inp" id="catQ" type="search" placeholder="🔎 Фильм или сериал в TMDB…" value="${esc(UI.catQ||"")}" style="min-width:220px;flex:1 1 220px;max-width:360px" autocomplete="off">
    <select class="inp" data-uis="catSort" ${(UI.catQ||"").trim()||sim||actor?"disabled":""}>${CAT_SORTS.map(([k,n])=>`<option value="${k}" ${UI.catSort===k?"selected":""}>${n}</option>`).join("")}</select>
    <select class="inp" data-uis="catGenre" ${(UI.catQ||"").trim()||sim||actor?"disabled":""}><option value="">${wPhone.matches?"Жанр":"Все жанры"}</option>${gl.map(([id,n])=>`<option value="${id}" ${String(UI.catGenre)===String(id)?"selected":""}>${n}</option>`).join("")}</select>
    <select class="inp" data-uis="catYear" ${(UI.catQ||"").trim()||sim||actor?"disabled":""}><option value="">${wPhone.matches?"Год":"Любой год"}</option>${years.map(y=>`<option value="${y}" ${String(UI.catYear)===String(y)?"selected":""}>${y}</option>`).join("")}</select>
    ${actor?"":`<label class="chk" style="font-size:13.5px"><input type="checkbox" id="catHide" ${UI.catHide?"checked":""}> ${wPhone.matches?"Скрыть то, что в списке":"Скрывать то, что уже в списке"}</label>`}
  </div>
  ${gridSizerHTML()}
  <div id="catBody">${catBodyHTML()}</div>`;
}
async function catAdd(k,mode){
  if(CATB.has(k))return;CATB.add(k);
  const [t,id]=k.split(":");
  try{
    const ex=DB.items.find(i=>i.tmdb&&i.tmdb.type===t&&String(i.tmdb.id)===id);
    let it=ex;
    if(!it){toast("Добавляю…");it=await tmdbNewItem(t,id,mode==="prop"?PROP:"planned");DB.items.push(it)}
    if(mode==="plan"||mode==="prop"){save();catPaint();actRepaint();toast(mode==="prop"?"🤝 «"+it.title+"» — на согласовании":"✓ «"+it.title+"» — в планах")}
    else{
      if(document.getElementById("dlg2").open)closeDlg("dlg2");
      const created=!ex;
      openRate(it.id,{finish:true});
      const d=document.getElementById("dlg");
      const onClose=()=>{d.removeEventListener("close",onClose);if(created&&it.status!=="watched")DB.items=DB.items.filter(x=>x!==it);if(UI.tab==="catalog")catPaint()};
      d.addEventListener("close",onClose);
    }
  }catch(e){toast("⚠ "+(e.message==="Failed to fetch"?"нет связи с TMDB":e.message))}
  finally{CATB.delete(k)}
}
/* ============ трейлеры: TMDB (videos) → встроенный плеер YouTube ============ */
async function trailersGet(ref){
  const key="vid:"+refKey(ref),c=await cacheGet(key,14*864e5);
  if(c&&(c.list.length||Date.now()-(c.at||0)<2*864e5))return c.list;   /* пустой ответ перепроверяем через 2 дня: трейлер мог появиться */
  const r=await tmdbGet(`/${ref.type}/${ref.id}/videos`,{language:"ru-RU",include_video_language:"ru,en,null"});
  const rank=v=>(v.type==="Trailer"?0:3)+(v.official?0:1)+(v.iso_639_1==="ru"?0:v.iso_639_1==="en"?.5:1);
  const list=(r.results||[]).filter(v=>v.site==="YouTube"&&v.key&&(v.type==="Trailer"||v.type==="Teaser"))
    .sort((a,b)=>rank(a)-rank(b)||String(b.published_at||"").localeCompare(String(a.published_at||"")))
    .slice(0,6).map(v=>({k:v.key,t:v.type,l:v.iso_639_1||"",y:String(v.published_at||"").slice(0,4)}));
  cachePut(key,{list,at:Date.now()});return list;
}
const trlBtnHTML=(ref,title)=>ref&&ref.id?`<button class="btn" data-trl="${ref.type}:${ref.id}" data-trln="${esc(title)}" title="Смотреть трейлер здесь же">▶ Трейлер</button>`:"";
const trlBoxHTML=it=>castRef(it)?`<div class="dsec trl" id="trlBox" data-noshot hidden></div>`:"";
function trlPaint(box,i){
  const T=box._trl;if(!T)return;const v=T.list[i];
  const lab=x=>(x.t==="Trailer"?"Трейлер":"Тизер")+(x.l?" · "+x.l.toUpperCase():"")+(x.y?" · "+x.y:"");
  box.hidden=false;
  box.innerHTML=`<div class="trl-h"><h4>Трейлер · ${esc(T.title)}</h4><button type="button" class="btn sm ghost" data-trlclose>Закрыть</button></div>
    <div class="trl-fr"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.k)}?autoplay=1&rel=0" title="${esc(T.title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
    <div class="chips" style="margin-top:8px">${T.list.length>1?T.list.map((x,j)=>`<button type="button" class="chip ${j===i?"on":""}" data-trlpick="${j}">${esc(lab(x))}</button>`).join(""):""}<a class="btn sm" href="https://www.youtube.com/watch?v=${encodeURIComponent(v.k)}" target="_blank" rel="noopener">Открыть на YouTube ↗</a></div>`;
  box.scrollIntoView({block:"nearest",behavior:"smooth"});
}
document.addEventListener("click",async e=>{
  const t=e.target.closest&&e.target.closest("[data-trl],[data-trlpick],[data-trlclose]");if(!t)return;
  const dlg=t.closest("dialog"),box=dlg&&dlg.querySelector("#trlBox");if(!box)return;
  e.stopPropagation();e.preventDefault();
  if(t.dataset.trlclose!==undefined){box.querySelectorAll("iframe").forEach(f=>f.remove());box.hidden=true;box.innerHTML="";return}
  if(t.dataset.trlpick!==undefined){trlPaint(box,+t.dataset.trlpick);return}
  if(!apiKey("tmdb")){toast("Для трейлеров нужен ключ TMDB (вкладка «Данные» или «Каталог»)");return}
  const [type,id]=t.dataset.trl.split(":"),title=t.dataset.trln||"";
  box.hidden=false;box.innerHTML=`<p class="dim" style="margin:0">⏳ Ищу трейлер…</p>`;
  let list;try{list=await trailersGet({type,id:+id})}catch(err){box.innerHTML=`<p class="rnote">⚠ ${esc(err.message==="Failed to fetch"?"нет связи с TMDB":err.message)}</p>`;return}
  if(!box.isConnected)return;
  if(!list.length){box.innerHTML=`<p class="dim" style="margin:0">В TMDB для этого проекта трейлера пока нет. <a class="lnk2" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(title+" трейлер")}">Поискать на YouTube ↗</a></p>`;return}
  box._trl={list,title};trlPaint(box,0);
},true);

/* мировые оценки проекта из каталога: IMDb, Rotten Tomatoes, Metacritic (OMDb, нужен ключ) и MyAnimeList (аниме, без ключа).
   Кэш на неделю — бесплатный лимит OMDb небольшой. */
async function worldGet(ref,type,title){
  const key="wr:"+refKey(ref),hasKey=!!apiKey("omdb");
  const c=await cacheGet(key,7*864e5);
  if(c&&(c.om||!hasKey))return c;
  const m=await metaGet(ref);
  const [om,mal]=await Promise.all([hasKey&&m.imdb?omdbById(m.imdb).catch(()=>null):null,c&&c.mal!==undefined?c.mal:(type==="Аниме"?malScore(title):null)]);
  const o={om:hasKey,imdb:om&&isNum(om.imdb)?om.imdb:null,rt:om&&isNum(om.rt)?om.rt:null,mc:om&&isNum(om.mc)?om.mc:null,mal:isNum(mal)?mal:null};
  cachePut(key,o);return o;
}
async function catWorldFill(x,st){
  const slot=()=>{const e=document.getElementById("catWorld");return e&&e.dataset.k===x.k?e:null};
  if(!slot()||!apiKey("tmdb"))return;
  let o=null;try{o=await worldGet({type:x.t,id:x.id},catType(x),x.orig||x.title)}catch(e){}
  const el=slot();if(!el)return;
  const ext=Object.assign({},(st&&st.ext)||{});
  if(o)for(const kk of["imdb","rt","mc","mal"])if(isNum(o[kk]))ext[kk]=o[kk];
  const P=worldParts({ext}),w=P.length?avg(P.map(q=>q.v)):null;
  const tm=isNum(x.v)&&x.vc>=5?`<div class="wpill" style="--wc:#01b4e4"><span>TMDB</span><b>${x.v.toFixed(1)}</b></div>`:"";
  const hint=!apiKey("omdb")?`<p class="dim" style="font-size:12.5px;margin:6px 0 0">IMDb, Rotten Tomatoes и Metacritic подтягиваются с бесплатным ключом OMDb — добавьте его во вкладке <a href="#data" data-close>«Данные»</a>.</p>`:"";
  if(!P.length&&!tm){el.innerHTML=hint?`<h4>Мировые оценки</h4>${hint}`:"";return}
  el.innerHTML=`<h4>Мировые оценки</h4><div class="wrow">${tm}${P.map(q=>`<div class="wpill" style="--wc:${q.c}"><span>${q.s||q.n}</span><b>${q.fmt(q.raw)}</b></div>`).join("")}${isNum(w)?`<div class="wpill tot"><span>Мир (0–5)</span><b>${f1(w)}</b></div>`:""}</div>${P.length?`<p class="dim" style="font-size:12px;margin:6px 0 0">«Мир» — среднее мировых оценок без TMDB, приведённых к шкале 0–5.${x.t==="tv"&&(isNum(ext.rt)||isNum(ext.mc))?" RT и Metacritic у сериалов — по 1 сезону.":""}</p>`:`<p class="dim" style="font-size:12.5px;margin:6px 0 0">Других оценок для этого проекта нет.</p>`}${hint}`;
}
function catPreview(k){
  const x=catFind(k);if(!x)return;
  const st=catState(x,catIndex()),g=[...new Set(x.g.flatMap(i=>TG[i]||[]))];
  const html=`<div class="dh"><h2>${esc(x.title)}</h2><button class="btn icon ghost" data-close>✕</button></div>
  <div class="db"><div class="det"><div><div class="poster">${x.p?`<img src="${tmdbImg(x.p,"w500")}" alt="">`:posterHTML({title:x.title})}</div></div>
    <div><div class="meta"><span class="tag">${esc(catType(x))}</span>${x.y?`<span>${x.y}</span>`:""}${isNum(x.v)&&x.vc>=5?`<span class="tag ext">TMDB ★ ${x.v.toFixed(1)}</span>`:""}${st?`<span class="stt ${st.status==="watched"?"w":st.status==="watching"?"c":"p"}">${st.status==="watched"?"Просмотрено":st.status==="watching"?"Смотрим":"В планах"}</span>`:""}</div>
      ${x.orig&&x.orig!==x.title?`<p class="dim" style="margin:0 0 10px">${esc(x.orig)}</p>`:""}
      ${g.length?`<div class="chips" style="margin-bottom:12px">${g.map(t=>`<span class="tag am">${esc(t)}</span>`).join("")}</div>`:""}
      ${x.rd&&x.rd>todayStr()?`<p class="muted" style="margin:0 0 10px">📅 Выходит ${esc(new Date(x.rd+"T00:00:00").toLocaleDateString("ru-RU",{day:"numeric",month:"long",year:"numeric"}).replace(/\s*г\.$/,""))}</p>`:""}
      <p class="syn${x.ov?"":" dim"}">${x.ov?esc(x.ov):"Описания на русском пока нет."}</p>
      <div class="dsec" id="catWorld" data-k="${esc(x.k)}" data-noshot style="margin-top:14px"></div></div></div>
    <div class="dsec trl" id="trlBox" data-noshot hidden></div>${finBoxHTML(catAsItem(x))}${document.querySelector("#dlg[open] #castBox")?"":castBoxHTML()}</div>
  <div class="df">${ACT.back?`<button class="btn ghost" data-actor="${ACT.back}">← К актёру</button>`:""}${trlBtnHTML({type:x.t,id:x.id},x.title)}<a class="btn" href="https://www.themoviedb.org/${x.t}/${x.id}?language=ru-RU" target="_blank" rel="noopener">TMDB ↗</a>${st||ACT.back?"":`<button class="btn ghost" data-chide="${x.k}">Не интересно</button>`}<button class="btn" data-csimk="${x.k}">≈ Похожие</button><div class="sp"></div>${st?(st.status===PROP?`<button class="btn" data-toplan="${st.id}">＋ В планы</button>`:""):`<button class="btn" data-cadd="${x.k}">＋ В планы</button><button class="btn" data-cprop="${x.k}">🤝 На согласование</button>`}${!st||st.status==="planned"||st.status===PROP?`<button class="btn pri" data-cwatch="${x.k}">✓ Смотрели — оценить</button>`:""}</div>`;
  showDlg(html,"dlg2");
  catWorldFill(x,st);
  finOpened(catAsItem(x));
  if(document.querySelector("#dlg2 #castBox"))castOpened(catAsItem(x));
}

/* ---- у каждого сезона свой постер: it.sp={"2":ссылка}, у арок ключ "a2". Нет своего — показываем общий ---- */
const spKey=(it,n)=>(isArc(it)?"a":"")+n;
const segPoster=(it,n)=>n!=null&&it.sp&&it.sp[spKey(it,n)]||"";
const segIt=(it,n)=>{const p=segPoster(it,n);return p?{id:it.id,title:it.title,poster:p}:it};
const segNow=it=>it.status==="watching"&&it.progress?it.progress.season:null;
const segCnt=it=>it.kind!=="series"?0:isArc(it)?it.arcs.length:siteSeasonN(it);
const spName=(it,n)=>isArc(it)?`Арка «${segName(it,n)}»`:`${n} сезон`;
function setSegPoster(it,n,u){const o={...it.sp},k=spKey(it,n);if(u)o[k]=u;else delete o[k];if(Object.keys(o).length)it.sp=o;else delete it.sp}
/* загруженные фото в копии без картинок не кладём, а при восстановлении возвращаем те, что есть сейчас */
function picsOff(i){if(typeof i.poster==="string"&&i.poster.startsWith("data:"))i.poster="";
  if(i.sp){for(const k in i.sp)if(String(i.sp[k]).startsWith("data:"))delete i.sp[k];if(!Object.keys(i.sp).length)delete i.sp}}
function picsBack(i,cur){if(!cur)return;if(!i.poster&&cur.poster)i.poster=cur.poster;
  for(const k in cur.sp||{})if(!(i.sp&&i.sp[k])&&String(cur.sp[k]).startsWith("data:"))i.sp={...i.sp,[k]:cur.sp[k]}}
/* сначала русские, потом без текста, потом английские */
const sortPosters=a=>{const r=l=>l==="ru"?0:!l?1:l==="en"?2:3;return(a||[]).slice().sort((a,b)=>r(a.iso_639_1)-r(b.iso_639_1)||(b.vote_average||0)-(a.vote_average||0))};
/* готовые постеры сезонов: TMDB по номеру; если TMDB склеил сезоны аниме — обложки частей из AniList */
async function segAuto(it,pools){
  const ref=castRef(it),N=segCnt(it),out={src:"tmdb",m:{},tn:{}};if(!N||!ref||ref.type!=="tv")return out;
  const ck="sgp:"+ref.id;let c=await cacheGet(ck,3*864e5);
  if(!c){const d=await tmdbGet("/tv/"+ref.id,{language:"ru-RU"});c={S:(d.seasons||[]).filter(s=>s.season_number>0).map(s=>[s.season_number,s.poster_path||""])};cachePut(ck,c)}
  if(isArc(it)){
    /* арка → сезон TMDB, в который попадает её середина. Если в сезон входит несколько арок, раздаём им разные постеры этого сезона */
    const post=new Map(c.S),by=new Map();let k=0;
    const R=(await tvAirGet(ref)).S.slice().sort((a,b)=>a.n-b.n).map(s=>({n:s.n,f:k+1,t:k+=s.c}));
    for(const a of it.arcs){const e=a.to?Math.floor((a.from+a.to)/2):a.from,r=R.find(r=>e>=r.f&&e<=r.t);if(!r)continue;out.tn[a.n]=r.n;(by.get(r.n)||by.set(r.n,[]).get(r.n)).push(a.n)}
    const Q=[...by],work=async()=>{for(let q;(q=Q.shift());){const[n,A]=q;let P=[post.get(n)].filter(Boolean);
      if(pools&&(A.length>1||!P.length))P=[...new Set([...P,...sortPosters((await tmdbGet(`/tv/${ref.id}/season/${n}/images`,{include_image_language:"ru,en,null"}).catch(()=>({}))).posters).map(p=>p.file_path)])];
      if(P.length)A.forEach((a,i)=>{out.m[a]=tmdbImg(P[i%P.length])})}};
    await Promise.all([work(),work(),work()]);
    return out;
  }
  if(it.type==="Аниме"&&c.S.length<N){
    try{
      const G=await alGroups(it,await tvAirGet(ref)),ids=G.map(g=>g.p&&g.p[0]&&g.p[0].mal||0);
      if(G.length>=N&&ids.some(Boolean)){
        const r=await alQuery("query($i:[Int]){Page(perPage:50){media(idMal_in:$i,type:ANIME){idMal coverImage{extraLarge large}}}}",{i:ids.filter(Boolean)});
        const by=new Map((r&&r.Page&&r.Page.media||[]).map(m=>[m.idMal,m.coverImage&&(m.coverImage.extraLarge||m.coverImage.large)||""]));
        out.src="al";for(let n=1;n<=N;n++){const u=by.get(ids[n-1]);if(u)out.m[n]=u}
        return out;
      }
    }catch(e){logErr("AniList: обложки сезонов",e,1)}
    return out;   /* номера не совпадают: чужой постер хуже общего */
  }
  for(const[n,p]of c.S)if(p&&n<=N){out.m[n]=tmdbImg(p);out.tn[n]=n}
  return out;
}
/* заполняем только пустые: выбранное руками не трогаем */
async function segFill(it){const a=await segAuto(it,true),cur=itemById(it.id);let k=0;if(cur)for(const n in a.m)if(!segPoster(cur,+n)){setSegPoster(cur,+n,a.m[n]);k++}return k}
const SEGP={busy:false};
function segManager(id,msg){
  const it=itemById(id);if(!it)return;const N=segCnt(it),arc=isArc(it),L=Array.from({length:N},(_,i)=>i+1),own=L.filter(n=>segPoster(it,n)).length,ref=castRef(it),key=!!apiKey("tmdb"),can=key&&ref&&ref.type==="tv",
    why=own>=N||can?"":!key?`Чтобы подставлять постеры автоматически, нужен ключ TMDB в этом браузере. <button type="button" class="lnk2" data-spm="key">Добавить ключ</button>`:`Чтобы подставлять постеры автоматически, свяжите запись с сериалом в TMDB: в окне правки нажмите «найти данные». <button type="button" class="lnk2" data-spm="edit">Открыть правку</button>`;
  const d=showDlg(`<div class="dh"><h2>Постеры ${arc?"арок":"сезонов"}</h2><button class="btn icon ghost" data-close aria-label="Закрыть">✕</button></div>
    <div class="db"><p class="muted spm-p">«${esc(it.title)}». Нажмите на ${arc?"арку":"сезон"}, чтобы выбрать постер. Где своего нет, стоит общий.</p>
    ${msg?`<p class="spm-m" role="status">${esc(msg)}</p>`:""}${why?`<p class="muted spm-p">${why}</p>`:""}${can||own?`<div class="row spm-b">${can&&own<N?`<button type="button" class="btn pri" data-spm="fill">Подставить ${own?"недостающие":"все"} автоматически</button>`:""}${own?`<button type="button" class="btn" data-spm="clear">Вернуть всем общий</button>`:""}</div>`:""}
    <div class="ppgrid">${L.map(n=>`<button type="button" class="ppi${segPoster(it,n)?"":" gen"}" data-spm="pick" data-n="${n}">${posterHTML(segIt(it,n),false)}<span>${esc(arc?`${n}. ${segName(it,n)}`:spName(it,n))}${segPoster(it,n)?"":"<small>общий</small>"}</span></button>`).join("")}</div>
    ${can?`<p class="dim spm-a" id="spmAll"><button type="button" class="lnk2" data-spm="all">Подставить сезонам и аркам всех сериалов</button></p>`:""}</div>`,"dlg2");
  const det=document.getElementById("dlg"),back=m=>{commit();segManager(id,m);if(det.open&&det.dataset.pid===id)detPosterPaint(id)};
  d.onclick=async e=>{
    const b=e.target.closest("[data-spm]");if(!b)return;const v=b.dataset.spm;
    if(v==="key"){RET.at=null;closeDlg("dlg2");closeDlg();UI.dataSub="keys";saveUI();if(UI.tab==="data")render(true);else{dataKeep=true;location.hash="data"}return}
    if(v==="edit"){closeDlg("dlg2");openEdit(id);return}
    if(v==="pick"){segPick(id,+b.dataset.n,()=>back(),()=>segManager(id));return}
    if(v==="clear"){if(confirm(`Вернуть всем ${arc?"аркам":"сезонам"} общий постер?`)){delete itemById(id).sp;back("У всех снова общий постер.")}return}
    if(SEGP.busy)return;SEGP.busy=true;b.disabled=true;let say="";
    try{
      if(v==="fill"){b.textContent="Ищу постеры…";const n=await segFill(it);if(n)commit();
        say=n?`Подставлено: ${n} ${plural(n,"постер","постера","постеров")}.`:`Отдельных постеров для ${arc?"арок":"сезонов"} в TMDB не нашлось, выберите вручную.`}
      else say=await segFillAll(b);
    }catch(x){say=x.message==="Failed to fetch"?"Нет связи с TMDB, попробуйте ещё раз.":"Не получилось: "+x.message}
    finally{SEGP.busy=false}
    if(d.open&&d.contains(b)){segManager(id,say);if(det.open&&det.dataset.pid===id)detPosterPaint(id)}
  };
}
async function segFillAll(b){
  const L=DB.items.filter(i=>segCnt(i)>1&&castRef(i)&&castRef(i).type==="tv").map(i=>i.id);
  if(!confirm(`Подставить постеры сезонов всем сериалам (${L.length})?\n\nПостеры, которые вы уже выбрали сезонам, не изменятся.`))return "";
  const was=new Map(L.map(i=>[i,itemById(i).sp]));let n=0,s=0,k=0,bad=0;const Q=L.slice();
  const work=async()=>{for(let i;bad<4&&(i=Q.shift());){try{const c=itemById(i),q=c?await segFill(c):0;if(q){n+=q;s++}}catch(e){bad++;if(/ключ/.test(e.message))bad=9}k++;b.textContent=`Ищу постеры: ${k} из ${L.length}`}};
  await Promise.all([work(),work(),work()]);
  if(n)commit();
  const m=n?`Подставлено ${n} ${plural(n,"постер","постера","постеров")} у ${s} ${plural(s,"сериала","сериалов","сериалов")}`:"Новых постеров не нашлось";
  if(!n)return bad?"Не получилось загрузить постеры, попробуйте позже.":m+".";
  closeDlg("dlg2");closeDlg();
  toastUndo(m+(bad?". Часть не загрузилась, попробуйте ещё раз":""),()=>{for(const[i,o]of was){const c=itemById(i);if(c){if(o)c.sp=o;else delete c.sp}}});
  return "";
}
function segPick(id,n,done,back){
  const it=itemById(id);if(!it)return;
  openPosterPicker(it.tmdb,it.title,it.year,u=>{const c=itemById(id);if(!c)return;setSegPoster(c,n,u);done()},{it,n,back});
}
/* окно под нами открыто: меняем в нём только постер */
function detPosterPaint(id){
  const d=document.getElementById("dlg"),it=itemById(id),p=d.querySelector("#detShot>div:first-child>.poster");if(!it||!p)return;
  const P=segIt(it,d.dataset.season?+d.dataset.season:null);p.innerHTML=posterHTML(P);posterBgApply(d,P);
}
/* ============ смена постера через TMDB ============ */
function openPosterPicker(ref,title,year,onPick,sg){
  const sIt=sg&&sg.it,sN=sg&&sg.n;
  if(!sg&&!apiKey("tmdb")){toast("Для выбора постера нужен ключ TMDB (вкладка «Данные» или «Каталог»)");return}
  const d=showDlg(`<div class="dh"><h2>${sg?esc(spName(sIt,sN))+": постер":"Постер из TMDB"}</h2><button class="btn icon ghost" data-close aria-label="Закрыть">✕</button></div>
    <div class="db">${sg?`<div class="row spm-b"><div class="seg" id="ppSrc"><button type="button" data-v="s" class="on">${isArc(sIt)?"Арка":"Сезон"}</button><button type="button" data-v="t">Весь сериал</button></div><button type="button" class="btn" id="ppFile">Своя картинка</button>${segPoster(sIt,sN)?`<button type="button" class="btn" id="ppOff">Вернуть общий</button>`:""}<input type="file" id="ppF" accept="image/*" hidden>${sg.back?`<button type="button" class="btn ghost" id="ppBack">← Все ${isArc(sIt)?"арки":"сезоны"}</button>`:""}</div>`:""}<div class="row" style="margin-bottom:12px"><input class="inp" id="ppQ" value="${esc(title||"")}" placeholder="Название для поиска" style="flex:1;min-width:180px" autocomplete="off"><button class="btn" id="ppGo">🔎 Найти</button></div><div id="ppBody"></div></div>`,"dlg2");
  const body=()=>d.querySelector("#ppBody");let turn=0;const say=(h,t)=>{if((t==null||t===turn)&&body())body().innerHTML=h};
  const NOKEY=`<p class="muted">Чтобы выбрать постер из TMDB, подключите ключ во вкладке «Данные». Свою картинку можно загрузить и без него.</p>`;
  const cell=(u,sm,lb,tt)=>`<button type="button" class="ppi" data-pp="${esc(u)}" title="${esc(tt||"")}"><img loading="lazy" src="${esc(sm)}" alt=""><span>${esc(lb)}</span></button>`;
  /* постеры именно этого сезона; если их нет — говорим об этом и показываем общие */
  const loadSeg=async()=>{
    const T=++turn;if(!apiKey("tmdb")){say(NOKEY);return}
    say(`<p class="muted">⏳ Загружаю постеры…</p>`);
    try{
      const a=await segAuto(sIt).catch(()=>({src:"tmdb",m:{},tn:{}})),u=a.m[sN];let ps=[];
      if(a.src==="tmdb"&&a.tn[sN]&&ref)ps=sortPosters((await tmdbGet(`/tv/${ref.id}/season/${a.tn[sN]}/images`,{include_image_language:"ru,en,null"}).catch(()=>({}))).posters);
      const f=u&&u.split("/").pop(),L=ps.map(p=>cell(tmdbImg(p.file_path),tmdbImg(p.file_path,"w342"),p.iso_639_1?p.iso_639_1.toUpperCase():"без текста",p.width+"×"+p.height));
      if(u&&!ps.some(p=>p.file_path==="/"+f))L.unshift(cell(u,u,a.src==="al"?"AniList":"TMDB"));
      if(T!==turn)return;
      if(L.length)say(`${isArc(sIt)?`<p class="muted" style="margin:0 0 10px">Постеры ${a.tn[sN]} сезона TMDB, в который входит эта арка.</p>`:""}<div class="ppgrid">${L.join("")}</div>`,T);
      else await loadImages(ref&&ref.type,ref&&ref.id,"",`Отдельных постеров у ${isArc(sIt)?"арки":"этого сезона"} нет. Ниже постеры всего сериала.`);
    }catch(e){say(`<p class="rnote">⚠ ${esc(e.message==="Failed to fetch"?"нет связи с TMDB":e.message)}</p>`,T)}
  };
  const loadImages=async(t,id,name,note)=>{
    const T=++turn;if(!apiKey("tmdb")){say(NOKEY);return}
    if(!id){search(title);return}
    say(`<p class="muted">⏳ Загружаю постеры…</p>`);
    try{
      const r=await tmdbGet(`/${t}/${id}/images`,{include_image_language:"ru,en,null"});
      const ps=sortPosters(r.posters);if(T!==turn)return;
      say((note?`<p class="muted" style="margin:0 0 10px">${esc(note)}</p>`:"")+(ps.length?`${name?`<p class="muted" style="margin:0 0 10px">${esc(name)} · постеров: ${ps.length}. Нажмите на понравившийся.</p>`:""}<div class="ppgrid">${ps.map(p=>cell(tmdbImg(p.file_path,"w500"),tmdbImg(p.file_path,"w342"),p.iso_639_1?p.iso_639_1.toUpperCase():"без текста",p.width+"×"+p.height)).join("")}</div>`:`<div class="empty">У этой записи в TMDB нет постеров.</div>`),T);
    }catch(e){say(`<p class="rnote">⚠ ${esc(e.message==="Failed to fetch"?"нет связи с TMDB":e.message)}</p>`,T)}
  };
  const search=async q=>{
    const T=++turn;if(!apiKey("tmdb")){say(NOKEY);return}
    q=(q||"").trim();if(!q){say(`<p class="muted">Введите название.</p>`);return}
    say(`<p class="muted">⏳ Ищу…</p>`);
    try{
      const r=await tmdbGet("/search/multi",{query:q,language:"ru-RU",include_adult:"false"});
      const res=(r.results||[]).filter(x=>x.media_type==="movie"||x.media_type==="tv").slice(0,12);
      say(res.length?`<p class="muted" style="margin:0 0 10px">Выберите, какой именно проект:</p><div class="ppgrid sm">${res.map(x=>`<button type="button" class="ppi" data-ppt="${x.media_type}:${x.id}" data-ppn="${esc(x.title||x.name)}">${x.poster_path?`<img loading="lazy" src="${tmdbImg(x.poster_path,"w185")}" alt="">`:`<i class="ph0">?</i>`}<span>${esc((x.title||x.name)+" · "+String(x.release_date||x.first_air_date||"").slice(0,4))}</span></button>`).join("")}</div>`:`<div class="empty">Ничего не нашлось.</div>`,T);
    }catch(e){say(`<p class="rnote">⚠ ${esc(e.message==="Failed to fetch"?"нет связи с TMDB":e.message)}</p>`,T)}
  };
  if(sg){
    $("#ppFile",d).onclick=()=>$("#ppF",d).click();
    $("#ppF",d).onchange=async e=>{const f=e.target.files[0];if(!f)return;try{onPick(await resizeImage(f))}catch(x){toast("Не удалось прочитать изображение")}};
    const bk=$("#ppBack",d);if(bk)bk.onclick=sg.back;const off=$("#ppOff",d);if(off)off.onclick=()=>onPick("");
  }
  d.onclick=e=>{
    const sb=e.target.closest("#ppSrc [data-v]");if(sb){$$("#ppSrc button",d).forEach(x=>x.classList.toggle("on",x===sb));if(sb.dataset.v==="s")loadSeg();else loadImages(ref&&ref.type,ref&&ref.id);return}
    const a=e.target.closest("[data-pp]");if(a){onPick(a.dataset.pp);if(!sg)closeDlg("dlg2");return}
    const b=e.target.closest("[data-ppt]");if(b){const[t,id]=b.dataset.ppt.split(":");loadImages(t,id,b.dataset.ppn);return}
    if(e.target.closest("#ppGo"))search(d.querySelector("#ppQ").value);
  };
  d.querySelector("#ppQ").addEventListener("keydown",e=>{if(e.key==="Enter")search(e.target.value)});
  if(sg)loadSeg();else if(ref&&ref.id)loadImages(ref.type,ref.id,title);else search(title);
}

function catSimilar(t,id,title){
  UI.catSim={t,id:+id,title:title||""};UI.catQ="";UI.catActor="";saveUI();
  closeDlg("dlg2");closeDlg("dlg");
  if(UI.tab!=="catalog")location.hash="catalog";else render(true);
  window.scrollTo(0,0);
}
async function catSimilarFor(it){
  if(it.tmdb&&it.tmdb.id){catSimilar(it.tmdb.type,it.tmdb.id,it.title);return}
  if(!apiKey("tmdb")){toast("Нужен ключ TMDB (вкладка «Каталог» или «Данные»)");return}
  try{
    const r=await tmdbGet("/search/multi",{query:it.title,language:"ru-RU",include_adult:"false"});
    const m=(r.results||[]).filter(x=>x.media_type==="movie"||x.media_type==="tv");
    const best=m.find(x=>it.year&&String(x.release_date||x.first_air_date||"").slice(0,4)==String(it.year))||m[0];
    if(!best){toast("В TMDB не нашлось «"+it.title+"»");return}
    catSimilar(best.media_type,best.id,it.title);
  }catch(e){toast("⚠ "+(e.message==="Failed to fetch"?"нет связи с TMDB":e.message))}
}

/* ============ АКТЁРЫ: состав проекта, статьи об актёрах, любимые ============
   Данные берём из TMDB и кладём в кэш браузера (IndexedDB), а не в общую базу — она синхронизируется
   через облако и не должна пухнуть. Любимых актёров (несколько) храним в базе: DB.favActors. */
const CAST_TTL=45*864e5,PERS_TTL=20*864e5;
const CMEM=new Map(),INFL=new Map(),XREG=new Map();
const ACT={cur:null,back:0};
const once=(k,fn)=>{if(INFL.has(k))return INFL.get(k);const p=fn().finally(()=>INFL.delete(k));INFL.set(k,p);return p};
async function cacheGet(k,ttl){
  let v=CMEM.get(k);
  if(v===undefined){v=await IDB.get("c:"+k);if(v)CMEM.set(k,v)}
  return v&&v.at&&Date.now()-v.at<ttl?v:null;
}
function cachePut(k,v){
  v.at=Date.now();CMEM.set(k,v);
  (async()=>{try{const d=await IDB.open();await new Promise((res,rej)=>{const tx=d.transaction("kv","readwrite");tx.objectStore("kv").put(v,"c:"+k);tx.oncomplete=res;tx.onerror=()=>rej(tx.error)})}catch(e){}})();
}
const catFind=k=>CAT.items.find(r=>r.k===k)||XREG.get(k)||null;
const SELF_RE=/(^|[\s/(])(self|himself|herself|themselves)([\s)/,]|$)|^(он|она|они)\s+сам/i;

/* --- состав проекта --- */
const castKey=(t,id,s)=>`cast:${t}:${id}${s?":s"+s:""}`;
const castRef=it=>it&&it.tmdb&&it.tmdb.id?it.tmdb:null;
function castNorm(a){
  return(a||[]).filter(p=>p&&p.id&&p.name).map(p=>{
    const roles=Array.isArray(p.roles)?p.roles.slice().sort((x,y)=>(y.episode_count||0)-(x.episode_count||0)):null;
    const ch=roles?(roles[0]&&roles[0].character)||"":(p.character||"");
    return{i:p.id,n:p.name,c:String(ch||"").split(" / ")[0].slice(0,60),p:p.profile_path||"",o:isNum(p.order)?p.order:999,e:p.total_episode_count||p.episode_count||0,
      k:!p.known_for_department||p.known_for_department==="Acting"?1:0,g:p.gender||0};
  }).sort((a,b)=>a.o-b.o).slice(0,80);
}
/* состав фильма / всего сериала / отдельного сезона (season > 0) */
function castGet(it,season){
  const ref=castRef(it);if(!ref)return Promise.resolve(null);
  const s=ref.type==="tv"&&season&&!isArc(it)?+season:0,key=castKey(ref.type,ref.id,s);
  return once(key,async()=>{
    const c=await cacheGet(key,CAST_TTL);if(c)return c.list;
    let r;
    if(ref.type==="movie")r=await tmdbGet(`/movie/${ref.id}/credits`,{language:"ru-RU"});
    else if(s)r=await tmdbGet(`/tv/${ref.id}/season/${s}/credits`,{language:"ru-RU"});
    else{
      r=await tmdbGet(`/tv/${ref.id}/aggregate_credits`,{language:"ru-RU"});
      /* у части мультсериалов сводного состава нет — пробуем обычный и общий список без языка */
      if(!(r.cast||[]).length)try{r=await tmdbGet(`/tv/${ref.id}/credits`,{language:"ru-RU"})}catch(_){}
      if(!(r.cast||[]).length)try{r=await tmdbGet(`/tv/${ref.id}/aggregate_credits`)}catch(_){}
    }
    const list=castNorm(r.cast);if(list.length)cachePut(key,{list});return list;
  });
}

/* --- режиссёры и сценаристы проекта --- */
const CREW_JOBS={Director:"Режиссёр",Writer:"Сценарист",Screenplay:"Сценарист",Story:"Сценарист",Novel:"Автор книги"};
function crewGet(it){
  const ref=castRef(it);if(!ref)return Promise.resolve(null);
  const key=`crew:${ref.type}:${ref.id}`;
  return once(key,async()=>{
    const c=await cacheGet(key,CAST_TTL);if(c)return c.list;
    const out=[];
    const add=(x,role)=>{if(!x||!x.id||!x.name)return;const e=out.find(o=>o.i===x.id);if(e){if(!e.r.includes(role))e.r.push(role)}else out.push({i:x.id,n:x.name,p:x.profile_path||"",r:[role],w:x.__w||0})};
    if(ref.type==="movie"){
      const r=await tmdbGet(`/movie/${ref.id}/credits`,{language:"ru-RU"});
      for(const x of r.crew||[]){const role=CREW_JOBS[x.job];if(role)add(x,role)}
    }else{
      const d=await tmdbGet(`/tv/${ref.id}`,{language:"ru-RU"});
      for(const x of d.created_by||[])add(x,"Создатель");
      const r=await tmdbGet(`/tv/${ref.id}/aggregate_credits`,{language:"ru-RU"});
      const per=new Map();
      for(const x of r.crew||[])for(const j of x.jobs||[]){const role=CREW_JOBS[j.job];if(!role)continue;const k=role+x.id;per.set(k,{x:Object.assign({},x,{__w:j.episode_count||0}),role,w:j.episode_count||0})}
      for(const role of["Режиссёр","Сценарист","Автор книги"])
        [...per.values()].filter(e=>e.role===role).sort((a,b)=>b.w-a.w).slice(0,3).forEach(e=>add(e.x,role));
    }
    const list=out.slice(0,12);cachePut(key,{list});return list;
  });
}
const CREW_ICON={"Режиссёр":"🎬","Сценарист":"✍","Создатель":"💡","Автор книги":"📖"};
async function crewFill(it,box){
  const slot=box.querySelector(".crewrow");if(!slot)return;
  let L;try{L=await crewGet(it)}catch(_){return}
  if(!L||!L.length||!slot.isConnected)return;
  const groups=["Создатель","Режиссёр","Сценарист","Автор книги"].map(r=>[r,L.filter(x=>x.r.includes(r))]).filter(g=>g[1].length);
  slot.innerHTML=groups.map(([r,a])=>`<span class="crw"><span class="dim">${CREW_ICON[r]} ${r}${a.length>1&&r!=="Режиссёр"?"":""}:</span> ${a.slice(0,4).map(x=>`<button type="button" class="chip sm" data-actor="${x.i}" data-an="${esc(x.n)}" title="Статья: ${esc(x.n)}">${esc(x.n)}</button>`).join("")}</span>`).join("");
}

/* --- статья об актёре: биография + вся фильмография --- */
/* «прославила ли роль актёра»: известность проекта × вес роли.
   Сериал — по числу серий (роль в 1–2 сериях почти ничего не весит), фильм — по месту в титрах,
   камео и роли без указания в титрах режутся ещё сильнее. Сортировка «Известные» идёт по этому числу. */
function roleFame(o,x){
  const base=(o.vc||0)+20*(x.popularity||0);
  let w;
  if(o.crew)w=.7;
  else if(o.t==="tv"){const e=x.episode_count||0;w=e>=40?1:e>=20?.9:e>=10?.7:e>=5?.45:e>=3?.25:e>=1?.08:.5}
  else{const r=x.order;w=r==null?.6:r<=2?1:r<=4?.8:r<=7?.55:r<=11?.35:r<=19?.2:.1}
  if(/uncredited|cameo|камео|без указания/i.test(x.character||""))w*=.25;
  return Math.round(base*w);
}
function personGet(id){
  id=+id;
  return once("person:"+id,async()=>{
    const c=await cacheGet("person:"+id,PERS_TTL);if(c&&c.v===4)return c;
    const d=await tmdbGet(`/person/${id}`,{language:"ru-RU",append_to_response:"combined_credits,external_ids"});
    let bio=d.biography||"",bioLang="ru";
    if(!bio){try{const e=await tmdbGet(`/person/${id}`,{language:"en-US"});bio=e.biography||"";bioLang="en"}catch(_){}}
    const cr=[],seen=new Set();
    for(const x of(d.combined_credits&&d.combined_credits.cast)||[]){
      if(x.media_type!=="movie"&&x.media_type!=="tv")continue;
      const ids=x.genre_ids||[];
      if(ids.includes(10767)||ids.includes(10763)||ids.includes(10764))continue;   /* ток-шоу, новости, реалити */
      if(SELF_RE.test(x.character||""))continue;
      const o=catNorm(x,x.media_type);
      if(seen.has(o.k)||!o.title||o.title==="?")continue;seen.add(o.k);
      o.ov=String(o.ov||"").slice(0,220);o.ch=String(x.character||"").split(" / ")[0].slice(0,60);o.ep=x.episode_count||0;o.pop=x.popularity||0;
      o.fame=roleFame(o,x);
      cr.push(o);
    }
    /* работы за камерой: режиссёр, сценарист, создатель — в той же фильмографии, роль подписана */
    const JOBS={Director:"Режиссёр",Writer:"Сценарист",Screenplay:"Сценарист",Story:"Сценарист",Creator:"Создатель"};
    for(const x of(d.combined_credits&&d.combined_credits.crew)||[]){
      const role=JOBS[x.job];if(!role||(x.media_type!=="movie"&&x.media_type!=="tv"))continue;
      const ids=x.genre_ids||[];if(ids.includes(10767)||ids.includes(10763)||ids.includes(10764))continue;
      const o=catNorm(x,x.media_type);
      if(!o.title||o.title==="?")continue;
      const ex=cr.find(c=>c.k===o.k);
      if(ex){if(!ex.ch)ex.ch=role;else if(!ex.ch.includes(role))ex.ch+=" · "+role;continue}
      o.ov=String(o.ov||"").slice(0,220);o.ch=role;o.ep=x.episode_count||0;o.pop=x.popularity||0;o.crew=1;o.fame=roleFame(o,x);
      cr.push(o);
    }
    cr.sort((a,b)=>(b.fame-a.fame)||(b.pop-a.pop));
    const o={v:4,wd:(d.external_ids&&d.external_ids.wikidata_id)||"",g:d.gender||0,dep:d.known_for_department||"",id,n:d.name||"",p:d.profile_path||"",bd:d.birthday||"",dd:d.deathday||"",pob:d.place_of_birth||"",bio,bioLang,imdb:d.imdb_id||"",cr:cr.slice(0,150)};
    cachePut("person:"+id,o);return o;
  });
}
function actAge(P){
  if(!P.bd)return null;const b=new Date(P.bd+"T00:00:00");if(isNaN(b))return null;
  const e=P.dd?new Date(P.dd+"T00:00:00"):new Date();let a=e.getFullYear()-b.getFullYear();
  const m=e.getMonth()-b.getMonth();if(m<0||(m===0&&e.getDate()<b.getDate()))a--;return a;
}
const fmtD=iso=>{const d=new Date(iso+"T00:00:00");return isNaN(d)?"":d.toLocaleDateString("ru-RU",{day:"numeric",month:"long",year:"numeric"}).replace(/\s*г\.$/,"")};

/* --- любимые актёры --- */
const favList=()=>Array.isArray(DB.favActors)?DB.favActors:[];
/* кто это: «a» — актёр, «d» — режиссёр, «w» — сценарист. Подсказка запоминается при отметке ★ (из статьи или вкладки «Люди») */
const FAVD=new Map(),depKey=s=>s==='Directing'?'d':s==='Writing'?'w':'a',favDep=f=>f.d==='d'||f.d==='w'?f.d:'a';
/* кто отметил актёра: поле by (список оценщиков); у старых записей его нет — тогда считаем, что любим оба */
const favBy=f=>Array.isArray(f.by)&&f.by.length?DB.raters.filter(r=>f.by.includes(r)):DB.raters.slice();
const favOf=(f,w)=>favBy(f).includes(w);
const favFind=id=>favList().find(f=>f.id===+id);
const favBoth=f=>favBy(f).length===DB.raters.length;
const favWhoCur=()=>{const w=UI.favWho;return DB.raters.length>1&&(w==="&"||DB.raters.includes(w))?w:"all"};
const favShown=()=>{const w=favWhoCur(),a=favList();return w==="all"?a:w==="&"?a.filter(favBoth):a.filter(f=>favOf(f,w))};
const favInit=f=>favBoth(f)&&DB.raters.length>1?"❤":favBy(f).map(r=>r.charAt(0).toUpperCase()).join("");
/* состояние звёздочки: у «меня» (если известно, кто я), иначе — отмечен кем угодно */
function isFav(id){const f=favFind(id);if(!f)return false;const me=propMe();return me&&DB.raters.length>1?favOf(f,me):true}
const favTitle=id=>{const f=favFind(id);if(!f)return"В любимые";const by=favBy(f);return"Любимый: "+(by.length===DB.raters.length&&by.length>1?"оба":by.join(", "))+(isFav(id)?" · нажмите, чтобы убрать":" · нажмите, чтобы изменить")};
const favBtn=(id,n,p,cls="afav")=>`<button type="button" class="${cls}${isFav(id)?" on":""}" data-fav="${id}" data-fn="${esc(n)}" data-fp="${esc(p||"")}" title="${favTitle(id)}" aria-label="Любимый" aria-pressed="${isFav(id)}">${isFav(id)?"★":"☆"}</button>`;
/* отметки по людям в статье об актёре: «☆ Дима  ☆ Женя» */
function favPersonsHTML(id,n,p){
  if(DB.raters.length<2)return favBtn(id,n,p,"afav big");
  const f=favFind(id);
  return `<span class="favp" data-favp="${id}">${DB.raters.map(r=>{const on=!!f&&favOf(f,r);return `<button type="button" class="chip fav sm${on?" on":""}" data-fav="${id}" data-fn="${esc(n)}" data-fp="${esc(p||"")}" data-who="${esc(r)}" aria-pressed="${on}" title="${on?"Убрать из любимых у: ":"В любимые у: "}${esc(r)}">${on?"★":"☆"} ${esc(r)}</button>`}).join("")}</span>`;
}
/* w — имя оценщика или "*" (оба); on — включить/выключить */
function favSet(id,n,p,w,on){
  id=+id;const R=DB.raters,ws=w==="*"?R.slice():[w],a=favList().map(f=>Object.assign({},f)),i=a.findIndex(f=>f.id===id);
  if(i<0){if(!on)return;a.push({id,n:n||"",p:p||"",by:ws.filter(x=>R.includes(x))})}
  else{
    const by=on?R.filter(x=>favBy(a[i]).includes(x)||ws.includes(x)):favBy(a[i]).filter(x=>!ws.includes(x));
    if(!by.length)a.splice(i,1);else{a[i].by=by;if(n&&!a[i].n)a[i].n=n;if(p&&!a[i].p)a[i].p=p}
  }
  {const dh=FAVD.get(id),cur=a.find(x=>x.id===id);if(cur&&dh&&dh!=="a"&&!cur.d)cur.d=dh}
  if(a.length)DB.favActors=a;else delete DB.favActors;
  save();favRefresh(id);
  const f=a.find(x=>x.id===id),who=w==="*"?"у обоих":"у "+w;
  toast(f&&(on||favOf(f,w))?"⭐ "+(n||"Человек")+" — в любимых "+who:"Убрано из любимых "+who);
}
function favRefresh(id){
  for(const b of document.querySelectorAll(`button.afav[data-fav="${id}"]`)){
    const on=isFav(id);b.classList.toggle("on",on);b.textContent=on?"★":"☆";b.setAttribute("aria-pressed",String(on));b.title=favTitle(id);
    const w=b.closest(".actw");if(w)w.classList.toggle("fav",on);
  }
  for(const w of document.querySelectorAll(`.favp[data-favp="${id}"]`)){const b=w.querySelector("[data-fav]");if(b)w.outerHTML=favPersonsHTML(id,b.dataset.fn,b.dataset.fp)}
  const fb=document.getElementById("favBar");if(fb){fb.outerHTML=favBarHTML();favBdayPaint()}
  const pk=document.getElementById("favPick");if(pk)pk.remove();
  if(UI.tab==="analytics"&&UI.sub==="actors"&&document.getElementById("acList"))acPaint();
}
/* общий клик по звёздочке: если известно, кто я — меняем только мои; иначе спрашиваем */
function favToggle(id,n,p,who,btn){
  id=+id;const R=DB.raters,f=favFind(id);
  if(who){
    if(who==="*"){favSet(id,n,p,"*",!(f&&favBoth(f)));return}
    favSet(id,n,p,who,!(f&&favOf(f,who)));return;
  }
  const me=propMe();
  if(R.length<2){favSet(id,n,p,R[0]||"*",!f);return}
  if(me){favSet(id,n,p,me,!(f&&favOf(f,me)));return}
  favPick(id,n,p,btn);
}
function favPick(id,n,p,btn){
  const old=document.getElementById("favPick");if(old)old.remove();
  const f=favFind(id),box=document.createElement("div");box.id="favPick";box.setAttribute("role","menu");
  const row=(w,lab,on)=>`<button type="button" role="menuitem" data-fav="${id}" data-fn="${esc(n)}" data-fp="${esc(p||"")}" data-who="${esc(w)}">${on?"★":"☆"} ${esc(lab)}</button>`;
  box.innerHTML=`<div class="fpt">Чей любимый?</div>${DB.raters.map(r=>row(r,r,!!f&&favOf(f,r))).join("")}${row("*","Оба",!!f&&favBoth(f))}`;
  document.body.appendChild(box);
  const r=btn?btn.getBoundingClientRect():{left:20,bottom:20,top:20},w=box.offsetWidth,h=box.offsetHeight;
  let x=Math.min(Math.max(8,r.left),innerWidth-w-8),y=r.bottom+6;if(y+h>innerHeight-8)y=Math.max(8,r.top-h-6);
  box.style.left=x+"px";box.style.top=y+"px";
  const first=box.querySelector("button");if(first)first.focus();
}
document.addEventListener("click",e=>{if(!e.target.closest("#favPick,button[data-fav]:not(.chip)"))document.getElementById("favPick")?.remove()},true);
document.addEventListener("keydown",e=>{if(e.key==="Escape")document.getElementById("favPick")?.remove()});
/* дни рождения любимых актёров: берём из статьи (кэш 20 дней), раз в день напоминаем */
const FAVBD=new Set();
async function favBdayCheck(){
  if(!apiKey("tmdb")||!DB||!favList().length)return;
  const d=new Date(),md=String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"),names=[];
  FAVBD.clear();
  for(const f of favList()){
    let P;try{P=await personGet(f.id)}catch(_){continue}
    if(P&&P.bd&&!P.dd&&P.bd.slice(5)===md){FAVBD.add(f.id);names.push(P.n||f.n)}
  }
  favBdayPaint();
  const today=todayStr();
  if(names.length&&UI.favBdToast!==today){UI.favBdToast=today;saveUI();toast("🎂 Сегодня день рождения: "+names.join(", ")+" — загляните в «Каталог» → любимые актёры")}
}
function favBdayPaint(){
  for(const b of document.querySelectorAll("#favBar [data-actsel]")){
    const id=+b.dataset.actsel;if(!id||b.querySelector(".bd")||!FAVBD.has(id))continue;
    b.insertAdjacentHTML("beforeend",' <span class="bd" title="Сегодня день рождения">🎂</span>');
  }
}
setTimeout(()=>favBdayCheck().catch(()=>{}),6000);
const catActorOn=()=>!!UI.catActor&&(UI.catActor!=="*"||favShown().length>0);
function favBarHTML(){
  const F=favShown(),all=favList(),R=DB.raters,multi=R.length>1;
  const W=favWhoCur(),cnt=w=>w==="all"?all.length:w==="&"?all.filter(favBoth).length:all.filter(f=>favOf(f,w)).length;
  if(!all.length)return `<div class="favbar" id="favBar"><span class="dim" style="font-size:13px">⭐ Любимые актёры: отмечайте ☆ в карточке проекта или в статье об актёре — здесь появится всё, что они снимали и что вы ещё не смотрели.</span></div>`;
  const whoChips=multi?`<span class="chips" data-ui="favWho" style="gap:6px"><button class="chip sm ${W==="all"?"on":""}" data-v="all">Все <small>${cnt("all")}</small></button>${R.map(r=>`<button class="chip sm ${W===r?"on":""}" data-v="${esc(r)}">${esc(r)} <small>${cnt(r)}</small></button>`).join("")}<button class="chip sm ${W==="&"?"on":""}" data-v="&" title="Актёры, которых любите вы оба">Общие <small>${cnt("&")}</small></button></span>`:"";
  const cur=String(UI.catActor||"");
  const empty=!F.length?`<span class="dim" style="font-size:13px">${W==="&"?"Общих любимых актёров пока нет.":"У "+esc(W)+" пока нет любимых актёров."}</span>`:"";
  return `<div class="favbar" id="favBar"><span class="fl">⭐ Любимые актёры</span>${whoChips}${F.length>1?`<button class="chip ${cur==="*"?"on":""}" data-actsel="*" title="Что ещё не смотрели у любого из показанных">Все сразу</button>`:""}${F.map(f=>`<button class="chip fav ${cur===String(f.id)?"on":""}" data-actsel="${f.id}" data-an="${esc(f.n)}" title="Что ещё не смотрели у ${esc(f.n)}${multi?" · любит: "+(favBoth(f)?"оба":esc(favBy(f).join(", "))):""}">${f.p?`<img src="${tmdbImg(f.p,"w92")}" alt="">`:""}${esc(f.n)}${multi?` <span class="fi">${esc(favInit(f))}</span>`:""}</button>`).join("")}${empty}</div>`;
}
function actBarHTML(){
  if(!catActorOn())return"";
  const all=UI.catActor==="*",f=favList().find(x=>String(x.id)===String(UI.catActor)),F=UI.catActF||"new",W=favWhoCur();
  const name=all?(W==="all"?"все любимые актёры":W==="&"?"общие любимые актёры":"любимые актёры: "+W):(f?f.n:(UI.catActorName||"актёр"));
  return `<div class="simbar"><span>⭐ Что ещё не смотрели: <b>${esc(name)}</b></span>
    <div class="chips" data-ui="catActF"><button class="chip ${F==="new"?"on":""}" data-v="new" title="Всё, что вы ещё не оценили (в планах тоже видно)">Не смотрели</button><button class="chip ${F==="fresh"?"on":""}" data-v="fresh" title="Только то, чего ещё нет в вашем списке">Совсем новое</button><button class="chip ${F==="hot"?"on":""}" data-v="hot" title="Вышло за последний год или ещё готовится, и вы ещё не смотрели — сверху самое свежее">🆕 Новинки</button><button class="chip ${F==="all"?"on":""}" data-v="all">Все работы</button></div>
    ${all?"":`<button class="btn sm" data-actor="${UI.catActor}">Статья об актёре</button>`}<button class="btn sm" data-actx>✕ Назад к каталогу</button></div>`;
}
async function catActorMore(){
  const tok=CAT.tok;CAT.loading=true;CAT.err="";catPaint();
  try{
    const ids=UI.catActor==="*"?favShown().map(f=>f.id):[+UI.catActor];
    const R=await Promise.allSettled(ids.map(personGet));
    if(CAT.tok!==tok)return;
    const Ps=R.filter(r=>r.status==="fulfilled").map(r=>r.value);
    if(!Ps.length)throw R[0]&&R[0].reason||new Error("нет данных");
    const map=new Map();
    for(const P of Ps)for(const x of P.cr){let e=map.get(x.k);if(!e){e=Object.assign({},x,{who:[]});map.set(x.k,e)}if(!e.who.includes(P.n))e.who.push(P.n)}
    const c=catCur(),list=[...map.values()].filter(x=>catPass(x,c)).sort((a,b)=>b.who.length-a.who.length||(b.fame||b.pop||0)-(a.fame||a.pop||0));
    for(const x of list)XREG.set(x.k,x);
    CAT.items=list;CAT.seen=new Set(list.map(x=>x.k));CAT.page=1;CAT.total=1;CAT.totalRes=list.length;
  }catch(e){if(CAT.tok===tok)CAT.err=e.message==="Failed to fetch"?"нет связи с TMDB":(e.message||"ошибка")}
  finally{if(CAT.tok===tok){CAT.loading=false;catPaint()}}
}

/* --- блок «Актёры» в карточке проекта --- */
const CASTUI={id:null,season:0,all:false};
const castVoice=it=>["Аниме","Мультфильм","Мультсериал"].includes(it.type);
function castSeasonN(it){
  if(it.kind!=="series"||isArc(it))return 0;
  return Math.min(40,Math.max(+it.seasonsTotal||0,(it.seasonEpisodes||[]).length,...(it.seasons||[]).map(s=>s.n),0));
}
/* до какого сезона дошли: по составу следующих видно, кто из героев до них дожил */
function castReached(it){
  const n=castSeasonN(it),rated=Math.max(0,...seasonsRated(it).map(s=>s.n)),p=it.progress;
  if(it.status==="watched"){const S=(it.seasons||[]).map(s=>s.n);return S.length?Math.min(n,Math.max(...S)):n}   /* как на полке «Продолжить»: оценка «целиком» не значит, что досмотрели */
  if(seenList(it).length===DB.raters.length)return n;
  const now=it.status==="watching"&&p&&p.season!=null?(p.episode>0?p.season:p.season-1):0;
  return Math.min(n,Math.max(rated,now));
}
function castChipsHTML(it){
  const all=castSeasonN(it);if(all<2)return"";
  const cur=CASTUI.season||0,n=castReached(it),note=n<all?`<p class="dim castnote">${n?"Остальные сезоны откроются, когда вы до них дойдёте.":"Состав по сезонам откроется, когда начнёте смотреть."}</p>`:"";
  if(!n)return note;
  if(n>10)return `<div style="margin:0 0 10px"><select class="inp" data-castsel style="max-width:220px"><option value="0">Весь сериал</option>${Array.from({length:n},(_,i)=>`<option value="${i+1}" ${cur===i+1?"selected":""}>Сезон ${i+1}</option>`).join("")}</select></div>${note}`;
  return `<div class="chips" style="margin:0 0 10px"><button class="chip ${cur?"":"on"}" data-castseason="0">Весь сериал</button>${Array.from({length:n},(_,i)=>`<button class="chip ${cur===i+1?"on":""}" data-castseason="${i+1}">Сезон ${i+1}</button>`).join("")}</div>${note}`;
}
const awBadge=id=>{
  const o=AWP.get(+id);if(!o)return"";
  const S=awSum(o),a=S.oscar,rest=Object.entries(S).reduce((t,[,v])=>t+v.w,0);
  if(a&&a.w)return `<em class="aab win" title="Оскар: ${a.w} ${plural(a.w,"победа","победы","побед")}${a.n>a.w?", номинаций: "+(a.n-a.w):""}">${troSvg("oscar")}${a.w}</em>`;
  if(a&&a.n)return `<em class="aab nom" title="Номинаций на Оскар: ${a.n}, побед нет">${troSvg("oscar")}${a.n}</em>`;
  return rest?`<em class="aab win" title="Побед в других премиях: ${rest}">${troSvg("other")}${rest}</em>`:"";
};
async function castAwLoad(it,box){
  const ids=[...new Set([...box.querySelectorAll("[data-aab]")].map(x=>+x.dataset.aab))].filter(i=>!AWP.has(i));
  let k=0;const W=[];
  const paint=id=>{const el=box.querySelector(`[data-aab="${id}"]`);if(el)el.innerHTML=awBadge(id)};
  const work=async()=>{
    while(k<ids.length){
      const id=ids[k++];
      if(!box.isConnected||CASTUI.id!==it.id||!UI.castAw)return;
      try{const P=await personGet(id);if(!P.wd)AWP.set(id,{list:[]});else W.push(awForPerson(P).then(()=>paint(id),()=>{}))}catch(_){}
    }
  };
  await Promise.all([work(),work(),work(),work()]);await Promise.all(W);
}
/* число серий у ролей не показываем: по нему видно, кто из героев скоро исчезнет */
const actCard=(a,K)=>{const kn=K&&K.get(a.i);return `<div class="actw${isFav(a.i)?" fav":""}"><button type="button" class="actc" data-actor="${a.i}" data-an="${esc(a.n)}" title="Статья об актёре: ${esc(a.n)}"><span class="ap">${a.p?`<img loading="lazy" src="${tmdbImg(a.p,"w185")}" alt="">`:`<i>${esc(initials(a.n))}</i>`}</span><b>${esc(a.n)}</b><small>${esc(a.c||"")}</small>${kn?`<em class="akn" title="${esc("Мы уже видели: "+kn.map(x=>x.it.title).slice(0,6).join(", "))}">👁 ${kn.length} ${plural(kn.length,"проект","проекта","проектов")} · ${f1(avg(kn.map(x=>x.s)))}</em>`:""}</button>${favBtn(a.i,a.n,a.p)}<span class="aabw" data-aab="${a.i}">${awBadge(a.i)}</span></div>`};
/* где ещё мы видели актёров этого проекта — по составам, которые уже посчитаны или лежат в кэше (без запросов в сеть) */
async function acWarm(){
  for(const it of acItems()){
    if(ACS.casts.has(it.id))continue;const ref=castRef(it);if(!ref)continue;
    const c=await cacheGet(castKey(ref.type,ref.id,0),CAST_TTL);if(c&&c.list)ACS.casts.set(it.id,c.list);
  }
}
function acKnown(self){
  const m=new Map();
  for(const it of acItems()){
    if(self&&it.id===self.id)continue;const L=ACS.casts.get(it.id);if(!L)continue;
    const sc=itemScore(it);
    for(const c of L){if(!c.k)continue;let a=m.get(c.i);if(!a){a=[];m.set(c.i,a)}a.push({it,s:sc})}
  }
  return m;
}
function castBoxHTML(){return `<div class="dsec" id="castBox" data-noshot><h4>Актёры</h4></div>`}
async function castFind(it,box){
  box.innerHTML=`<h4>Актёры</h4><p class="dim" style="font-size:13px;margin:0">⏳ Ищу «${esc(it.title)}» в TMDB…</p>`;
  try{
    let R=await tmdbSearch(it.title);
    if(!R.length&&it.ext&&it.ext.en)R=await tmdbSearch(it.ext.en);
    const want=it.kind==="series"?"tv":"movie";
    R=R.filter(x=>x.media_type===want).concat(R.filter(x=>x.media_type!==want));
    if(!box.isConnected)return;
    const b=R[0],by=b?+String(b.release_date||b.first_air_date||"").slice(0,4):0;
    if(b&&b.media_type===want&&normT(b.title||b.name)===normT(it.title)&&(!it.year||!by||Math.abs(by-it.year)<=1)){
      it.tmdb={type:b.media_type,id:b.id};save();castPaint(it);return;
    }
    if(!R.length){box.innerHTML=`<h4>Актёры</h4><p class="dim" style="font-size:13px;margin:0">В TMDB этот проект не нашёлся. Откройте «✎ Изменить» и выберите его через поиск — тогда подтянется состав.</p>`;return}
    box.innerHTML=`<h4>Актёры</h4><p class="dim" style="font-size:13px;margin:0 0 8px">Выберите, какой это проект в TMDB — после этого подтянется состав:</p><div class="castpick">${R.slice(0,5).map(x=>{const y=String(x.release_date||x.first_air_date||"").slice(0,4);
      return `<button type="button" data-castpick="${it.id}|${x.media_type}|${x.id}">${x.poster_path?`<img src="${tmdbImg(x.poster_path,"w92")}" alt="">`:""}<span><b>${esc(x.title||x.name)}</b>${y?` <span class="dim">${y}</span>`:""}<br><span class="dim">${x.media_type==="tv"?"сериал":"фильм"}</span></span></button>`}).join("")}</div>`;
  }catch(e){if(box.isConnected)box.innerHTML=`<h4>Актёры</h4><p class="rnote">⚠ ${esc(e.message==="Failed to fetch"?"нет связи с TMDB":e.message)} <button class="btn sm" data-castretry="${it.id}">Повторить</button></p>`}
}
async function castPaint(it){
  const box=document.getElementById("castBox");if(!box)return;
  if(!apiKey("tmdb")){box.innerHTML=`<h4>Актёры</h4><p class="dim" style="font-size:13px;margin:0">Чтобы подтягивался состав и статьи об актёрах, добавьте ключ TMDB (вкладка «Каталог» или «Данные»).</p>`;return}
  if(!castRef(it)){await castFind(it,box);return}
  if(CASTUI.id===it.id&&CASTUI.season>castReached(it))CASTUI.season=0;
  box.dataset.reached=castReached(it);
  const season=CASTUI.id===it.id?CASTUI.season:0,chips=castChipsHTML(it);
  box.innerHTML=`<h4>Актёры${season?` · сезон ${season}`:""}</h4>${chips}<p class="dim" style="font-size:13px;margin:0">⏳ Загружаю состав…</p>`;
  let list;
  try{list=await castGet(it,season)}
  catch(e){if(!box.isConnected)return;box.innerHTML=`<h4>Актёры</h4>${chips}<p class="rnote">⚠ ${esc(e.message==="Failed to fetch"?"нет связи с TMDB":/404/.test(e.message)?"TMDB не знает состав "+(season?"этого сезона":"этого проекта"):e.message)} <button class="btn sm" data-castretry="${it.id}">Повторить</button></p>`;return}
  if(!box.isConnected||CASTUI.id!==it.id||(CASTUI.season||0)!==season)return;
  if(!list||!list.length){box.innerHTML=`<h4>Актёры${season?` · сезон ${season}`:""}</h4>${chips}<p class="dim" style="font-size:13px;margin:0">Состав в TMDB не указан.</p>`;return}
  try{await acWarm()}catch(_){}
  if(!box.isConnected||CASTUI.id!==it.id||(CASTUI.season||0)!==season)return;
  const K=acKnown(it),shown=CASTUI.all?list:list.slice(0,14);
  box.innerHTML=`<h4>Актёры${season?` · сезон ${season}`:""} <span class="dim" style="font-weight:600;text-transform:none;letter-spacing:0">· ${list.length}${list.length>=80?"+":""}</span></h4>${chips}<div class="crewrow"></div>
    ${castVoice(it)?`<p class="dim" style="font-size:12.5px;margin:0 0 8px">Для озвучки TMDB указывает актёров, которые говорят голосами героев.</p>`:""}
    <p style="margin:0 0 10px"><button type="button" class="chip ${UI.castAw?"on":""}" data-castaw="1" aria-pressed="${!!UI.castAw}">🏆 Премии актёров</button>${UI.castAw?` <span class="dim awleg"><span class="aab win">${troSvg("oscar")}</span> Оскар <span class="aab nom">${troSvg("oscar")}</span> номинация на Оскар <span class="aab win">${troSvg("other")}</span> другие премии</span>`:""}</p>
    <div class="actgrid">${shown.map(a=>actCard(a,K)).join("")}</div>
    ${list.length>shown.length?`<p style="margin:10px 0 0"><button class="btn sm" data-castall="1">Показать всех (${list.length})</button></p>`:CASTUI.all&&list.length>14?`<p style="margin:10px 0 0"><button class="btn sm ghost" data-castall="0">Свернуть</button></p>`:""}
    <p class="dim" style="font-size:12px;margin:8px 0 0">Нажмите на актёра — откроется статья с его фильмографией. ☆ — в любимые.</p>`;
  crewFill(it,box);
  if(UI.castAw)castAwLoad(it,box);
}
function castOpened(it,season){
  if(CASTUI.id!==it.id)Object.assign(CASTUI,{id:it.id,season:0,all:false});
  if(season!=null&&season>0&&it.kind==="series"&&!isArc(it))CASTUI.season=season;
  castPaint(it);
}

/* ============ СПИСОК СЕРИЙ: названия, даты и короткое содержание ============
   Берём из TMDB и держим в кэше браузера (IndexedDB), а не в общей базе: она синхронизируется и не должна пухнуть.
   Язык: русский, если текста нет — украинский, затем английский (рядом стоит пометка).
   Наши сезоны и арки могут не совпадать с сезонами TMDB, поэтому серии сопоставляем по сквозному номеру. */
const EPL={id:null,seg:1,all:false,shown:new Set(),full:new Set(),data:new Map(),err:new Map(),undo:null,tr:new Map(),orig:new Set(),trErr:new Map(),busy:new Map(),all2:null};
const EPL_LANG=["ru-RU","uk-UA","en-US"],EPL_OL={ja:"ja-JP",ko:"ko-KR",zh:"zh-CN",tr:"tr-TR",es:"es-ES",fr:"fr-FR",de:"de-DE",it:"it-IT"},
  EPL_NOTE={uk:"на украинском",en:"на английском",ja:"на японском",ko:"на корейском",zh:"на китайском",tr:"на турецком",es:"на испанском",fr:"на французском",de:"на немецком",it:"на итальянском"};
const EPL_GENERIC=/^((эпизод|серия|епізод|серія|episode|episodio|épisode|folge)\s*№?\s*\d+|\d+\.?\s*(bölüm|folge)|第\s*\d+\s*[話话集回]|제?\s*\d+\s*[화회])$/i;
/* один сезон TMDB целиком */
function eplSeason(id,s,ol){
  const LG=EPL_OL[ol]?[...EPL_LANG,EPL_OL[ol]]:EPL_LANG,key=`epl2:${id}:${s}`,H=36e5;
  return once(key,async()=>{
    const old=await cacheGet(key,Infinity);
    if(old&&Date.now()-old.at<(old.live?12*H:60*24*H))return old;
    try{
      const L=new Map();let need=true;
      for(let i=0;i<LG.length&&need;i++){
        let r;try{r=await tmdbGet(`/tv/${id}/season/${s}`,{language:LG[i]})}catch(e){if(!i)throw e;break}
        for(const x of r.episodes||[]){
          const o=L.get(x.episode_number)||{e:x.episode_number,n:"",o:"",l:"",d:"",r:null};
          const nm=String(x.name||"").trim(),ov=String(x.overview||"").trim();
          if(nm&&!EPL_GENERIC.test(nm)&&!o.n)o.n=nm.slice(0,140);
          if(ov&&!o.o){o.o=ov.length>700?ov.slice(0,ov.lastIndexOf(" ",700))+"…":ov;o.l=i?LG[i].slice(0,2):""}
          o.d=o.d||x.air_date||"";o.r=o.r||x.runtime||null;L.set(o.e,o);
        }
        need=[...L.values()].some(o=>(!o.n||!o.o)&&(!o.d||o.d<=todayStr()));
      }
      const list=[...L.values()].sort((a,b)=>a.e-b.e),mon=new Date(Date.now()-30*864e5).toISOString().slice(0,10);
      const v={list,live:!list.length||list.some(o=>!o.d||o.d>mon)};
      cachePut(key,v);return v;
    }catch(e){if(old)return old;throw e}
  });
}
/* --- серии одного нашего сезона или арки n ---
   Возвращает [{k — номер внутри, abs — сквозной номер, n, o, l, d, r}].
   У аниме TMDB часто склеивает несколько сезонов в один, поэтому границы ищем по очереди:
   совпадающий сезон TMDB → наше «серий по сезонам» → даты начала сезонов из AniList → большие перерывы в эфире →
   список серий MyAnimeList → все серии подряд с пояснением (list.loose). */
async function eplLoad(it,n){
  const key=it.id+":"+n;
  return once("eplseg:"+key,async()=>{
    const ref=castRef(it);if(!ref||ref.type!=="tv")throw new Error("нет привязки к TMDB");
    let air;try{air=await tvAirGet(ref)}catch(e){air=await cacheGet("air:"+ref.id,Infinity);if(!air)throw e}
    const S=air.S.slice().sort((a,b)=>a.n-b.n);let c=0;for(const s of S){s.f=c+1;c+=s.c;s.t=c}
    const get=async need=>{
      const out=[],got=await Promise.all(need.map(s=>eplSeason(ref.id,s.n,air.ol)));
      need.forEach((s,i)=>{const L=got[i].list,own=s.n>1&&L.length&&L[0].e>1;   /* own — TMDB сам нумерует серии насквозь */
        L.forEach((x,j)=>out.push({...x,abs:own?x.e:s.f+j}))});
      return out;
    };
    const range=async(a,b)=>(await get(S.filter(s=>s.c&&s.f<=b&&s.t>=a))).filter(x=>x.abs>=a&&x.abs<=b);
    const arc=arcOf(it,n);let list=null;
    if(arc)list=await range(arc.from,arc.to||Infinity);
    else list=await eplMatch(it,n,air,S,get,range);
    list.forEach((x,j)=>{x.k=list.loose?0:arc?x.abs-arc.from+1:j+1;if(list.loose)x.z=1});
    const mal=await cacheGet("eplmal:"+key,Infinity);if(mal)for(const x of list){const m=mal.m[x.abs];if(!x.o&&m){x.o=m;x.l="en"}}
    if(!EPL.tr.has(key)){const t=await cacheGet("epltr:"+key,Infinity);EPL.tr.set(key,t&&t.m||{})}
    EPL.data.set(key,list);EPL.err.delete(key);return list;
  });
}
async function eplMatch(it,n,air,S,get,range){
  const T=S.find(s=>s.n===n&&s.c),N=+it.seasonsTotal||0,own=seasonEps(it,n),anime=it.type==="Аниме",list0=[];
  let ours=0,known=true;for(let k=1;k<n;k++){const e=seasonEps(it,k);if(e==null)known=false;else ours+=e}
  if(T&&(!N||N===S.length||known&&ours===T.f-1&&(own==null?S.length>=N:T.c===own||n===N)))return get([T]);
  let list=known&&own?await range(ours+1,ours+own):list0;
  if(list.length&&(!anime||list.length===own))return list;
  const byCount=list;
  if(anime){
    const G=await alGroups(it,air),g=G[n-1];
    if(g){
      const from=dayShift(g.d,-6),nx=G[n],to=nx?dayShift(nx.d,-6):"9999";
      const need=S.filter((s,i)=>s.c&&(!s.a||s.a<to)&&!(S[i+1]&&S[i+1].a&&S[i+1].a<=from));
      let last="";list=(await get(need)).filter(x=>{last=x.d||last;return last&&last>=from&&last<to});
      if(list.length)return list;
      if(g.d>todayStr())return Object.assign([],{soon:g.d.endsWith("-00")?"":g.d});
      list=await malList(g).catch(()=>[]);if(list.length)return list.map((x,i)=>({...x,abs:1e4*n+i+1}));
    }
  }
  if(byCount.length)return byCount;
  const all=await get(S.filter(s=>s.c)),B=[];
  for(const x of all){if(!x.d||x.d>todayStr())continue;const b=B[B.length-1];if(!b||Date.parse(x.d)-Date.parse(b[b.length-1].d)>45*864e5)B.push([x]);else b.push(x)}
  if(N>1&&B.length===N)return B[n-1];
  if(T&&S.length>=N)return get([T]);
  const rest=known&&ours<all.length?all.filter(x=>x.abs>ours):all;
  return Object.assign(rest,{loose:true});
}
const dayShift=(d,k)=>{const t=Date.parse(d.replace(/-00/g,"-01"));return isNaN(t)?d:new Date(t+k*864e5).toISOString().slice(0,10)};
/* сезоны аниме с датами начала по цепочке AniList; в общую базу ничего не пишем, только в кэш браузера */
function alGroups(it,air){
  const id0=it.al&&it.al.id||0,key=`algr:${it.id}:${id0}`;
  return once(key,async()=>{
    const old=await cacheGet(key,Infinity);if(old&&Date.now()-old.at<(old.g.length?7:2)*864e5)return alAs(it,old.g);
    try{
      const id=id0||await alPick(it,air);let g=[];
      if(id){
        const iso=m=>{const d=m.startDate||{},z=x=>String(x||0).padStart(2,"0");return d.year?`${d.year}-${z(d.month)}-${z(d.day)}`:"9998-01-01"};
        const nodes=await alFranchise(id),by=new Map(nodes.map(m=>[m.id,m]));
        /* части «Part 2» приклеены к сезону: восстанавливаем их по порядку дат */
        const heads=alSplit(nodes).seasons.filter(s=>s.s!=="CANCELLED").map(s=>by.get(s.id)).filter(Boolean);
        const tv=nodes.filter(m=>m.status!=="CANCELLED"&&(m.format==="TV"||m.format==="ONA"&&(m.episodes||0)>=6)).sort((a,b)=>alStamp(a)-alStamp(b));
        g=heads.map((h,i)=>({d:iso(h),p:tv.filter(m=>alStamp(m)>=alStamp(h)&&(!heads[i+1]||alStamp(m)<alStamp(heads[i+1]))).map(m=>({mal:m.idMal||0,e:m.episodes||0,d:iso(m)}))}));
      }
      cachePut(key,{g});return alAs(it,g);
    }catch(e){logErr("AniList: сезоны для списка серий",e,1);return old?alAs(it,old.g):[]}
  });
}
/* если у нас «Part 2» считается отдельным сезоном — разворачиваем части */
function alAs(it,g){
  const N=+it.seasonsTotal||0,flat=g.flatMap(x=>x.p.map(p=>({d:p.d,p:[p]})));
  return N>g.length&&flat.length>=N?flat:g;
}
/* запись AniList берём только при совпадении названия: угадывать здесь нельзя */
async function alPick(it,air){
  const qs=[...new Set([it.ext&&it.ext.en,air&&air.on,it.title].filter(Boolean))],want=qs.map(normT).filter(w=>w.length>1);
  for(const q of qs){
    const R=(await alSearch(q)).filter(m=>[m.title.english,m.title.romaji,m.title.native].filter(Boolean).map(normT).some(x=>want.some(w=>x===w||w.length>4&&x.startsWith(w))));
    R.sort((a,b)=>(b.format==="TV")-(a.format==="TV")||((a.startDate&&a.startDate.year)||9999)-((b.startDate&&b.startDate.year)||9999));
    if(R[0])return R[0].id;
  }
  return 0;
}
/* --- MyAnimeList (через Jikan, без ключа): названия и описания, которых нет в TMDB --- */
async function malGet(path){
  const key="mal:"+path,c=await cacheGet(key,30*864e5);if(c)return c.v;
  for(let i=0;;i++){
    const r=await fetch("https://api.jikan.moe/v4"+path,{signal:AbortSignal.timeout(12000)});
    if(r.status===429&&i<3){await sleep(1300*(i+1));continue}
    if(r.status===404){cachePut(key,{v:{}});return{}}
    if(!r.ok)throw new Error("MyAnimeList ответил "+r.status);
    const v=await r.json();cachePut(key,{v});return v;
  }
}
async function malList(g){
  const out=[];
  for(const p of g.p.filter(p=>p.mal))for(let pg=1;pg<=4;pg++){
    const j=await malGet(`/anime/${p.mal}/episodes?page=${pg}`);
    for(const x of j.data||[])out.push({e:x.mal_id,n:x.title&&!EPL_GENERIC.test(x.title)?String(x.title).slice(0,140):"",o:"",l:"",d:String(x.aired||"").slice(0,10),r:null,m:[p.mal,x.mal_id]});
    if(!(j.pagination&&j.pagination.has_next_page))break;
  }
  return out;
}
/* какая это серия в MyAnimeList: [аниме, номер]; считаем от начала той части, к которой она относится по дате */
function malRef(L,x,G){
  if(x.m)return x.m;if(!x.d||L.loose)return null;
  const P=G.flatMap(g=>g.p),part=d=>P.filter(p=>p.d<=dayShift(d,6)).pop(),p=part(x.d);if(!p||!p.mal)return null;
  const same=L.filter(y=>y.d&&part(y.d)===p);
  if(Math.abs(Date.parse(same[0].d)-Date.parse(dayShift(p.d,0)))>10*864e5)return null;
  const i=same.indexOf(x)+1;return p.e&&i>p.e?null:[p.mal,i];
}
/* названий в TMDB нет у половины серий и больше — берём английские из MyAnimeList */
async function eplNames(it,n){
  const key=it.id+":"+n,L=EPL.data.get(key),A=L&&L.filter(eplAired),no=A&&A.filter(x=>!x.n);
  if(it.type!=="Аниме"||isArc(it)||!no||!no.length||no.length<A.length/2)return;
  try{
    const G=await alGroups(it,CMEM.get("air:"+castRef(it).id)),got=new Map();
    for(const g of G)if(g.p.some(p=>no.some(x=>{const r=malRef(L,x,G);return r&&r[0]===p.mal})))for(const y of await malList(g))got.set(y.m.join(),y.n);
    let hit=0;for(const x of no){const r=malRef(L,x,G),t=r&&got.get(r.join());if(t){x.n=t;hit++}}
    if(hit&&EPL.id===it.id&&EPL.seg===n){eplPaint();epNextPatch()}
  }catch(e){logErr("MyAnimeList: названия серий",e,1)}
}
/* «Поискать описание»: одна серия по нажатию */
async function eplFind(x){
  const it=itemById(EPL.id),n=EPL.seg,key=EPL.id+":"+n,L=EPL.data.get(key),bk=key+":"+x.abs;if(!it||!L||EPL.busy.has(bk))return;
  const here=()=>EPL.id===it.id&&EPL.seg===n;x.no="";EPL.busy.set(bk,"Ищу описание…");eplPaint();
  try{
    const r=malRef(L,x,await alGroups(it,CMEM.get("air:"+castRef(it).id)));
    const j=r&&await malGet(`/anime/${r[0]}/episodes/${r[1]}`),t=String(j&&j.data&&j.data.synopsis||"").replace(/\s*[[(](Source|Written by)[^\])]*[\])]\s*$/i,"").replace(/\s+/g," ").trim();
    if(t){
      x.o=t.length>700?t.slice(0,t.lastIndexOf(" ",700))+"…":t;x.l="en";EPL.shown.add(x.abs);
      const c=await cacheGet("eplmal:"+key,Infinity);cachePut("eplmal:"+key,{m:{...(c&&c.m),[x.abs]:x.o}});
    }else x.no="Описания не нашлось ни в TMDB, ни в MyAnimeList";
  }catch(e){x.no="!"}
  EPL.busy.delete(bk);if(here())eplPaint();
}
const eplNoText=(it,x,key,num)=>{
  if(x.st)return"";const busy=EPL.busy.get(key+":"+x.abs);
  if(busy)return`<div class="ep-x" role="status">${esc(busy)}</div>`;
  if(x.no&&x.no!=="!"||it.type!=="Аниме"||isArc(it)||x.z)return`<span class="ep-m">${x.no&&x.no!=="!"?x.no:"Описания в TMDB нет"}</span>`;
  return`<div class="ep-x"><span>${x.no?"MyAnimeList сейчас не отвечает.":"Описания в TMDB нет"}</span><button type="button" class="lnk" data-eplfind="${x.abs}" aria-label="Поискать описание серии ${num} в MyAnimeList">${x.no?"Повторить":"Поискать описание"}</button></div>`;
};
/* --- перевод описаний, которых в TMDB нет на русском ---
   Сначала MyMemory (бесплатно, без ключа, 5000 знаков в день), затем переводчик, встроенный в Chrome и Edge на компьютере.
   Готовый перевод лежит в кэше браузера рядом с сериями; h — отпечаток исходного текста, чтобы перевод не пережил его замену. */
const EPL_FROM={uk:"украинского",en:"английского",ja:"японского",ko:"корейского",zh:"китайского",tr:"турецкого",es:"испанского",fr:"французского",de:"немецкого",it:"итальянского"},TR={off:0,built:new Map()};
const eplHash=x=>h53(x.n+"|"+x.o);
const eplTr=(key,x)=>{const t=(EPL.tr.get(key)||{})[x.abs];return t&&t.h===eplHash(x)?t:null};
const eplName=(key,x)=>{const t=eplTr(key,x);return t&&t.n&&!EPL.orig.has(x.abs)?t.n:x.n};
const trLang=(s,l)=>/[\u3040-\u30ff]/.test(s)?"ja":/[\uac00-\ud7af]/.test(s)?"ko":/[\u4e00-\u9fff]/.test(s)?(l==="zh"?"zh":"ja"):!/[а-яё]/i.test(s)&&/[a-z]/i.test(s)?"en":/[іїєґ]/i.test(s)?"uk":"";
/* режем по предложениям: за один запрос сервис берёт до 500 байт */
function trChunks(s,max=470){
  const size=t=>new TextEncoder().encode(t).length,out=[];let c="";
  const cut=q=>size(q)<=max?[q]:/\s/.test(q)?q.split(/(?<=\s)/):q.match(/.{1,120}/gsu);   /* в японском и китайском пробелов нет */
  for(const p of s.split(/(?<=[.!?…]\s+)|(?<=[。！？])/).flatMap(cut)){
    if(size(c+p)<=max)c+=p;else{if(c)out.push(c.trim());c=p}
  }
  if(c.trim())out.push(c.trim());return out;
}
const trPlain=s=>{const t=document.createElement("textarea");t.innerHTML=String(s||"");return t.value.trim()};
async function trMemory(s,from){
  const out=[];
  for(const q of trChunks(s)){
    let r=null;
    for(let i=0;i<2;i++){
      const h=await fetch("https://api.mymemory.translated.net/get?"+new URLSearchParams({q,langpair:(from==="zh"?"zh-CN":from)+"|ru"}),{signal:AbortSignal.timeout(15000)});
      r=await h.json().catch(()=>null);
      if(h.status!==429||i)break;await new Promise(f=>setTimeout(f,1500));r=null;
    }
    const raw=String(r&&r.responseData&&r.responseData.translatedText||"");
    if(!r||r.quotaFinished||+r.responseStatus===429||/^MYMEMORY WARNING/i.test(raw)){TR.off=Date.now();throw new Error("бесплатный перевод на сегодня закончился")}
    const m=(Array.isArray(r.matches)?r.matches:[]).find(x=>/^MT/.test(x["created-by"]||"")),t=trPlain(m&&m.translation||raw);
    if(+r.responseStatus!==200||!/[а-яё]/i.test(t))throw new Error("сервис не вернул перевод");
    out.push(t);
  }
  return out.join(" ");
}
async function trBuiltin(s,from,note){
  if(!("Translator" in self))return null;
  const o={sourceLanguage:from,targetLanguage:"ru"};
  if(!TR.built.has(from)){
    /* ждём, пока пакет качается; 15 секунд без движения (бывает, что молчит и сама проверка) — полчаса не пробуем снова */
    if(Date.now()-(TR.stuck||0)<18e5)return null;
    let end,no;const late=new Promise((_,f)=>{no=f}),tick=()=>{clearTimeout(end);end=setTimeout(()=>{TR.stuck=Date.now();no(new Error("языковой пакет не загрузился"))},15e3)};tick();
    try{
      if(await Promise.race([late,Translator.availability(o)])==="unavailable")return null;
      TR.built.set(from,await Promise.race([late,Translator.create({...o,monitor:m=>m.addEventListener("downloadprogress",e=>{tick();note(`Загружаю языковой пакет, ${Math.round(e.loaded*100)}%`)})})]));
    }finally{clearTimeout(end)}
  }
  return(await TR.built.get(from).translate(s)).trim();
}
async function trText(s,from,note){
  let err=null;
  if(Date.now()-TR.off>36e5){try{return await trMemory(s,from)}catch(e){err=e}}else err=new Error("бесплатный перевод на сегодня закончился");
  let t=null;try{t=await trBuiltin(s,from,note)}catch(e){logErr("Встроенный переводчик",e,1)}
  if(t)return t;
  throw/fetch|network|load failed|timed? ?out|abort/i.test(err.name+" "+err.message)?new Error("нет связи с переводчиком"):err;
}
/* перевести название и описание одной серии; true — получилось */
async function eplTranslate(id,n,x){
  const key=id+":"+n,bk=key+":"+x.abs;if(EPL.busy.has(bk)||eplTr(key,x))return true;
  const here=()=>EPL.id===id&&EPL.seg===n,note=m=>{if(EPL.busy.get(bk)===m)return;EPL.busy.set(bk,m);if(here())eplPaint()};
  EPL.trErr.delete(x.abs);EPL.orig.delete(x.abs);note("Перевожу…");let ok=true;
  try{
    const o=await trText(x.o,x.l,note),nl=x.n?trLang(x.n,x.l):"";let nm="";
    if(nl)try{nm=await trText(x.n,nl,note)}catch(e){}
    const m={...EPL.tr.get(key),[x.abs]:{h:eplHash(x),n:nm.replace(/[.]$/,""),o}};
    EPL.tr.set(key,m);cachePut("epltr:"+key,{m});
  }catch(e){ok=false;if(here())EPL.trErr.set(x.abs,e.message)}
  EPL.busy.delete(bk);if(here()){eplPaint();epNextPatch(true)}
  return ok;
}
/* видимые серии с открытым описанием, которым нужен перевод */
const eplNeed=(it,n,L)=>L.filter(x=>x.o&&x.l&&(eplDone(it,n,x)||UI.epSpoil||EPL.shown.has(x.abs))&&!eplTr(it.id+":"+n,x));
async function eplTranslateAll(){
  const it=itemById(EPL.id),n=EPL.seg,key=EPL.id+":"+n,L=EPL.data.get(key);if(!it||!L||EPL.all2)return;
  const Q=eplNeed(it,n,eplView(it,n,L).rows);EPL.all2={key,i:0,n:Q.length};
  for(const x of Q){
    if(EPL.id!==it.id||EPL.seg!==n||!document.getElementById("epl"))break;
    EPL.all2.i++;if(!await eplTranslate(it.id,n,x))break;
  }
  EPL.all2=null;eplPaint();
}
/* какие строки списка сейчас показаны */
function eplView(it,n,L){
  const first=L.findIndex(x=>!eplDone(it,n,x)),cur=it.status==="watching"&&!L.loose&&first>=0?first:-1,LIM=6;
  let a=0,b=L.length;if(!EPL.all&&L.length>LIM+2){a=Math.max(0,Math.min((cur<0?0:cur)-1,L.length-LIM));b=a+LIM}
  return{rows:L.slice(a,b),a,b,cur,LIM};
}
const eplAired=x=>!x.d||x.d<=todayStr();
/* смотрели ли мы эту серию */
function eplDone(it,n,x){
  if(x.z)return it.status==="watched"&&castReached(it)>=castSeasonN(it);   /* границы сезона неизвестны — считаем непросмотренным */
  if(it.status==="watching"){const p=it.progress;if(!p)return false;return p.season==null?x.abs<=(p.episode||0):n<p.season||(n===p.season&&x.k<=(p.episode||0))}
  if(it.status!=="watched")return false;
  const S=(it.seasons||[]).map(s=>s.n);return!S.length||n<=Math.max(...S);
}
const eplCanMark=it=>DB.items.includes(it)&&(it.status==="watching"||it.status==="planned");
function eplDefault(it){
  if(it.status==="watching"&&it.progress&&it.progress.season!=null)return it.progress.season;
  return 1;
}
function eplBox(it,season){
  if(it.kind!=="series")return"";
  if(EPL.id!==it.id||season!=null&&EPL.seg!==season){Object.assign(EPL,{id:it.id,seg:season!=null?season:eplDefault(it),all:false,undo:null,rate:null});EPL.shown.clear();EPL.full.clear();EPL.orig.clear();EPL.trErr.clear()}
  return `<section class="dsec epl" id="epl" data-noshot>${eplInner(it)}</section>`;
}
function eplInner(it){
  const n=EPL.seg,key=it.id+":"+n,L=EPL.data.get(key),err=EPL.err.get(key),arc=isArc(it),ref=castRef(it);
  const air=ref&&CMEM.get("air:"+ref.id),N=arc?it.arcs.length:Math.max(it.seasonsTotal||0,!it.seasonsTotal&&air?air.S.length:0,n);
  const pick=N>1?`<select class="inp" id="eplSeg" aria-label="${arc?"Арка":"Сезон"}">${Array.from({length:N},(_,i)=>i+1).map(k=>`<option value="${k}" ${k===n?"selected":""}>${arc?`${k}. ${esc(segName(it,k))}`:`${k} сезон`}</option>`).join("")}</select>`:"";
  const hidden=L&&L.some(x=>x.o&&!eplDone(it,n,x));
  let body,body0="";
  if(!ref||ref.type!=="tv")body=`<p class="epl-m">Сериал не привязан к TMDB, поэтому список серий взять неоткуда. Нажмите «Изменить», затем «найти данные».</p>`;
  else if(!L&&err)body=`<p class="epl-m">Не удалось загрузить серии: ${esc(err)}. <button type="button" class="lnk" data-eplre>Повторить</button></p>`;
  else if(!L&&!apiKey("tmdb"))body=`<p class="epl-m">Названия и описания серий приходят из TMDB. Добавьте бесплатный ключ во вкладке <a href="#data" data-eplgo>«Данные»</a>.</p>`;
  else if(!L)body=`<p class="epl-m" role="status">Загружаю серии…</p>`;
  else if(!L.length)body=`<p class="epl-m">${L.soon!=null?`Этот сезон ещё не вышел${L.soon?`, начало ${fmtD(L.soon)}`:""}.`:`В TMDB пока нет серий ${arc?"этой арки":"этого сезона"}.`}</p>`;
  /* без TMDB показываем просто номера: отмечать и оценивать серии можно и так */
  const busy=!L&&!err&&ref&&ref.type==="tv"&&apiKey("tmdb"),X=L&&L.length?L:busy?null:eplList(it,n);
  if(X&&X.length){
    const L=X,mark=eplCanMark(it)&&!L.loose,{rows,a,b,cur,LIM}=eplView(it,n,L),A=EPL.all2&&EPL.all2.key===key?EPL.all2:null,q=eplNeed(it,n,rows).length;
    if(A||q>1)body0=A?`<p class="epl-m" role="status">Перевожу описания: ${A.i} из ${A.n}</p>`:`<button type="button" class="btn sm epl-tr" data-epltrall>Перевести описания (${q})</button>`;
    if(L[0].st)body0=body;
    if(L.loose)body0=`<p class="epl-m">В TMDB этот сериал разбит на сезоны иначе, и найти границы ${n} сезона не удалось. Ниже все серии подряд. Чтобы разделить их точно, впишите «Серий по сезонам» в «Изменить».</p>`+body0;
    body=body0+`<ol class="eps">${rows.map((x,j)=>eplRow(it,n,x,a+j===cur,mark)).join("")}</ol>`+
      (b-a<L.length?`<button type="button" class="btn epl-all" data-eplall>Показать все ${L.length} ${plural(L.length,"серию","серии","серий")}</button>`:EPL.all&&L.length>LIM+2?`<button type="button" class="btn epl-all" data-eplall>Свернуть список</button>`:"");
  }
  const u=EPL.undo&&EPL.undo.id===it.id?`<p class="epl-u" role="status">${esc(EPL.undo.m)} <button type="button" class="lnk" data-eplundo>Вернуть как было</button></p>`:"";
  return `<div class="epl-h"><h4>Серии</h4>${pick}${hidden?`<label class="chk" title="Без галочки скрыты описания серий, которые вы ещё не смотрели"><input type="checkbox" id="eplSp" ${UI.epSpoil?"checked":""}> Все описания</label>`:""}</div>${eplAvgHTML(it,n)}${u}${body}`;
}
function eplRow(it,n,x,cur,mark){
  const done=eplDone(it,n,x),air=eplAired(x),num=isArc(it)||x.z?x.abs:x.k,key=it.id+":"+n,name=eplName(key,x)||`Серия ${num}`,tr=eplTr(key,x),ru=tr&&!EPL.orig.has(x.abs);
  const open=done||UI.epSpoil||EPL.shown.has(x.abs),meta=[x.d?(air?fmtD(x.d):"выйдет "+fmtD(x.d)):"",x.r?x.r+" мин":""].filter(Boolean).join(", ");
  return `<li class="ep${done?" done":""}${cur?" cur":""}${air?"":" fut"}"><span class="ep-n">${num}</span><div class="ep-b"><b class="ep-t">${esc(name)}</b>${meta?`<span class="ep-m">${meta}</span>`:""}${
    !x.o?(air?eplNoText(it,x,key,num):""):open?`<p class="ep-o${EPL.full.has(x.abs)?" full":""}" data-eplfull="${x.abs}"${x.l&&!ru?` lang="${x.l}"`:""}>${esc(ru?tr.o:x.o)}</p>${x.l?eplTrRow(x,key,num,tr,ru):""}`:`<div><button type="button" class="lnk" data-eplshow="${x.abs}" aria-label="Показать описание серии ${num}">Показать описание</button></div>`}${eplRateHTML(it,n,x,num)}</div>${
    mark&&air?`<button type="button" class="ep-c" data-eplset="${x.k}" aria-pressed="${done}" title="${done?"Просмотрено":"Отметить просмотренной эту и все серии до неё"}" aria-label="${done?`Серия ${num} просмотрена`:`Отметить просмотренной серию ${num} и все до неё`}"><i class="ico ico-check"></i></button>`:""}</li>`;
}
/* строка под описанием: на каком языке текст, перевести, вернуть оригинал */
function eplTrRow(x,key,num,tr,ru){
  const busy=EPL.busy.get(key+":"+x.abs),err=EPL.trErr.get(x.abs);
  if(busy)return`<div class="ep-x" role="status">${esc(busy)}</div>`;
  if(tr)return`<div class="ep-x"><span>${ru?"автоперевод с "+EPL_FROM[x.l]:EPL_NOTE[x.l]}</span><button type="button" class="lnk" data-eplorig="${x.abs}">${ru?"Показать оригинал":"Показать перевод"}</button></div>`;
  const g="https://translate.google.com/?"+new URLSearchParams({sl:x.l,tl:"ru",op:"translate",text:x.o});
  return`<div class="ep-x"><span>${err?"Не перевелось: "+esc(err)+".":EPL_NOTE[x.l]}</span><button type="button" class="lnk" data-epltr="${x.abs}" aria-label="${err?"Повторить перевод":"Перевести"} описания серии ${num}">${err?"Повторить":"Перевести"}</button>${err?`<a class="lnk" href="${esc(g)}" target="_blank" rel="noopener noreferrer">Открыть в Google Переводчике</a>`:""}</div>`;
}
function eplPaint(){
  const el=document.getElementById("epl"),it=el&&itemById(EPL.id);if(!it)return;
  const f=document.activeElement,q=f&&el.contains(f)&&(f.dataset.eplv?`[data-eplv="${f.dataset.eplv}"][data-eplp="${CSS.escape(f.dataset.eplp)}"]`:f.dataset.eplrate?`[data-eplrate="${f.dataset.eplrate}"]`:"");
  if(q){el.innerHTML=eplInner(it);const b=el.querySelector(q);if(b)(b.disabled?b.previousElementSibling:b).focus({preventScroll:true});return}
  const row=f&&el.contains(f)&&f.closest(".ep"),sel=row&&f.closest(".ep-x")?[...el.querySelectorAll(".ep")].indexOf(row):-1;
  el.innerHTML=eplInner(it);
  if(sel>=0){const r=el.querySelectorAll(".ep")[sel],b=r&&r.querySelector(".ep-x .lnk");if(b)b.focus({preventScroll:true});else if(r){const w=r.querySelector(".ep-x");if(w){w.tabIndex=-1;w.focus({preventScroll:true})}}}
}
/* окно открыли или сменили сезон: показываем, что есть, и догружаем остальное */
async function eplOpened(it){
  if(!it||it.kind!=="series"||!castRef(it)||castRef(it).type!=="tv"||!apiKey("tmdb"))return;
  const n=EPL.seg,key=it.id+":"+n;
  try{await eplLoad(it,n)}catch(e){EPL.err.set(key,e.message==="Failed to fetch"?"нет связи с TMDB":e.message)}
  if(EPL.id===it.id&&EPL.seg===n)eplPaint();
  epNextPatch();eplNames(it,n);
}
/* --- оценка серии прямо в списке --- */
/* список серий для показа и отметок; без TMDB — просто номера, если известно, сколько их */
function eplList(it,n){
  const L=EPL.data.get(it.id+":"+n);if(L&&(L.length||L.soon!=null))return L;
  const a=arcOf(it,n),c=a?(a.to?a.to-a.from+1:0):seasonEps(it,n);if(!c||c>400)return L||null;
  let f=1;if(a)f=a.from;else for(let k=1;k<n;k++)f+=seasonEps(it,k)||0;
  return Array.from({length:c},(_,i)=>({k:i+1,abs:f+i,n:"",o:"",l:"",d:"",r:null,st:1}));
}
const eplCanRate=(it,n,x)=>DB.items.includes(it)&&(it.status==="watching"||it.status==="watched")&&!x.z&&eplAired(x)&&eplDone(it,n,x);
function eplRateHTML(it,n,x,num){
  if(!eplCanRate(it,n,x))return"";
  const k=epKey(it,n,x),P=meFirst().filter(p=>watchedByHas(it,p)),open=EPL.rate===x.abs,any=P.some(p=>isNum(it.er&&it.er[p]&&it.er[p][k]));
  const val=p=>epLocked(it,k,p)?LOCK:f1(epVal(it,k,p));
  const btn=`<button type="button" class="ep-rb${any?" has":""}" data-eplrate="${x.abs}" aria-expanded="${open}" aria-label="Оценить серию ${num}">${any?P.map(p=>`<span class="wc${DB.raters.indexOf(p)%4}">${esc(p)} <b>${val(p)}</b></span>`).join(""):"Оценить серию"}</button>`;
  if(!open)return btn;
  return btn+`<div class="ep-rp">${P.map(p=>{const v=epVal(it,k,p),lk=epLocked(it,k,p);return`<div class="wc${DB.raters.indexOf(p)%4}"><span>${esc(p)}</span>${lk?`<em>${LOCK} Откроется, когда поставите свою</em>`:`<div class="ep-rs" role="group" aria-label="${esc(p)}: оценка серии ${num}">${[1,1.5,2,2.5,3,3.5,4,4.5,5].map(q=>`<button type="button" data-eplv="${q}" data-eplp="${esc(p)}" aria-pressed="${v===q}">${f1(q)}</button>`).join("")}<button type="button" data-eplv="0" data-eplp="${esc(p)}" ${v==null?"disabled":""} aria-label="Убрать оценку" title="Убрать оценку">✕</button></div>`}</div>`}).join("")}</div>`;
}
function eplRate(p,v){
  const it=itemById(EPL.id),n=EPL.seg,L=it&&eplList(it,n),x=L&&L.find(q=>q.abs===EPL.rate);if(!it||!x||!DB.raters.includes(p)||!eplCanRate(it,n,x))return;
  const k=epKey(it,n,x),er=clone(it.er||{}),was=er[p]&&er[p][k];
  if(v&&v!==was)(er[p]=er[p]||{})[k]=v;else if(er[p])delete er[p][k];   /* повторное нажатие снимает оценку */
  for(const q in er)if(!Object.keys(er[q]).length)delete er[q];
  if(Object.keys(er).length)it.er=er;else delete it.er;
  commit();detScorePaint(it);eplPaint();
}
/* среднее по сериям сезона для шапки списка */
function eplAvgHTML(it,n){
  const q=epSums(it)[n];if(!q)return"";
  return`<p class="epl-a">По сериям: ${DB.raters.filter(p=>q[p]).map(p=>`<span class="wc${DB.raters.indexOf(p)%4}">${esc(p)} <b>${f1(q[p].a)}</b></span> <span class="dim">(${q[p].c} ${plural(q[p].c,"серия","серии","серий")})</span>`).join(", ")}</p>`;
}
/* отметка «посмотрели до этой серии»; повторное нажатие на последнюю отмеченную снимает её */
function eplSet(k){
  const it=itemById(EPL.id),n=EPL.seg,L=it&&eplList(it,n),x=L&&L.find(q=>q.k===k);if(!it||!x||!eplCanMark(it))return;
  const F=["status","progress","progressAt","wl","frozen","frozenAt"],snap={};for(const f of F)if(it[f]!==undefined)snap[f]=clone(it[f]);
  const p0=it.status==="watching"&&it.progress||{season:n,episode:0},flat=p0.season==null,val=flat?x.abs:k;
  const last=(flat||p0.season===n)&&(p0.episode||0)===val,ep=last?val-1:val,s=flat?null:n,from=(flat||p0.season===n)?(p0.episode||0):0;
  it.status="watching";delete it.frozen;delete it.frozenAt;it.progress={season:s,episode:ep};it.progressAt=Date.now();
  if(ep>from)for(let e=Math.max(from+1,ep-39);e<=ep;e++)wlog(it,"e",s,e);
  else if(it.wl)it.wl=it.wl.filter(w=>!(w.k==="e"&&w.d===todayStr()&&(w.s??null)===s&&w.e>ep));
  EPL.undo={id:it.id,snap,F,m:last?`Серия ${isArc(it)?x.abs:k} больше не отмечена.`:snap.status==="planned"?`Начали смотреть. Отмечено до серии ${isArc(it)?x.abs:k}.`:`Отмечено до серии ${isArc(it)?x.abs:k}.`};
  const total=flat?totalEps(it):seasonEps(it,n);commit();
  if(!last&&total&&ep>=total){EPL.undo=null;if(flat)openRate(it.id,{finish:true,season:null});else seasonDone(it.id);return}
  eplSync(it);
}
function eplUndo(){
  const u=EPL.undo,it=u&&itemById(u.id);EPL.undo=null;if(!it)return;
  for(const f of u.F){if(f in u.snap)it[f]=u.snap[f];else delete it[f]}
  commit();eplSync(it);
}
/* прогресс изменился при открытом окне: обновляем только то, что от него зависит */
function eplSync(it){
  const d=document.getElementById("dlg");if(!d.open||!d.querySelector("#epl")||EPL.id!==it.id)return;
  const pg=d.querySelector(".pgbox"),h=pgHTML(it);
  if(pg)pg.outerHTML=h;else if(h)d.querySelector("#epl").insertAdjacentHTML("beforebegin",h);
  if(pg&&!h)d.querySelector(".pgbox")?.remove();
  const cb=d.querySelector("#castBox[data-reached]");if(cb&&CASTUI.id===it.id&&+cb.dataset.reached!==castReached(it))castPaint(it);
  const st=d.querySelector(".meta .stt");if(st){st.className="stt "+(it.status==="watching"?"c":"p");st.textContent=it.status==="watching"?"Смотрим · "+progLabel(it,true):"В планах"}
  detScorePaint(it);eplPaint();
}
const pgHTML=it=>it.status==="watching"?`<div class="pgbox"><div class="row"><b>${esc(progLabel(it))}</b><span class="dim">${progPct(it)!=null?Math.round(progPct(it)*100)+"%":""}</span></div><div class="prog"><i style="width:${((progPct(it)||0)*100).toFixed(1)}%"></i></div><div class="row" style="justify-content:flex-start;gap:6px"><button class="btn sm pri" data-ep="${it.id}">＋1 серия</button>${it.progress?.season!=null?`<button class="btn sm" data-sdone="${it.id}">${segW(it,"done")}</button>`:""}<button class="btn sm ghost" data-prog="${it.id}">✎ Прогресс</button></div></div>`:"";
/* полка «Продолжить просмотр»: как называется следующая серия */
function epNextHTML(it){
  const p=it.progress;if(it.status!=="watching"||!p||p.season==null)return"";
  const L=EPL.data.get(it.id+":"+p.season),x=L&&L.find(q=>q.k===(p.episode||0)+1);
  if(!x||!x.n||!eplAired(x))return"";const t=eplTr(it.id+":"+p.season,x),nm=t&&t.n||x.n;
  return `<div class="cm2 epnx" data-epnx title="${esc(nm)}">Дальше: «${esc(nm)}»</div>`;
}
function epNextPatch(again){
  document.querySelectorAll(".ccard[data-open]").forEach(c=>{const it=itemById(c.dataset.open),o=c.querySelector("[data-epnx]");if(!it||o&&!again)return;if(o)o.remove();const h=epNextHTML(it);if(h)c.querySelector(".cm")?.insertAdjacentHTML("afterend",h)});
}
async function eplWarm(){
  if(!apiKey("tmdb"))return;
  for(const {it,kind} of contList()){
    const s=kind==="w"&&it.progress&&it.progress.season,key=it.id+":"+s;if(!s||!castRef(it)||castRef(it).type!=="tv"||EPL.data.has(key)||EPL.err.has(key))continue;
    try{await eplLoad(it,s)}catch(e){EPL.err.set(key,e.message==="Failed to fetch"?"нет связи с TMDB":e.message)}
  }
  epNextPatch();
}
/* источник итога и длинный список арок */
document.addEventListener("click",e=>{
  const t=e.target.closest&&e.target.closest("#dScore [data-osrc],#dScore [data-segall]");if(!t)return;
  const it=itemById(document.getElementById("dScore").dataset.id);if(!it)return;
  if(t.dataset.segall){SEGALL.has(it.id)?SEGALL.delete(it.id):SEGALL.add(it.id);detScorePaint(it);document.querySelector("#dScore [data-segall]")?.focus({preventScroll:true});return}
  const v=t.dataset.osrc;
  if(v==="own"&&!hasRatings(it.ratings)){openRate(it.id,{season:null});return}
  if(v==="avg")it.sm="avg";else delete it.sm;
  commit();detScorePaint(it);document.querySelector(`#dScore [data-osrc="${v}"]`)?.focus({preventScroll:true});
});
document.addEventListener("click",e=>{
  const t=e.target.closest&&e.target.closest("#epl [data-eplset],#epl [data-eplshow],#epl [data-eplfull],#epl [data-eplall],#epl [data-eplre],#epl [data-eplundo],#epl [data-eplgo],#epl [data-epltr],#epl [data-eplfind],#epl [data-eplrate],#epl [data-eplv],#epl [data-eplorig],#epl [data-epltrall]");if(!t)return;const D=t.dataset;
  if(D.eplgo!==undefined){closeDlg();return}
  if(D.eplset){const k=+D.eplset;eplSet(k);document.querySelector(`#epl [data-eplset="${k}"]`)?.focus({preventScroll:true});return}
  if(D.eplfull){const a=+D.eplfull;if(String(getSelection()))return;EPL.full.has(a)?EPL.full.delete(a):EPL.full.add(a);t.classList.toggle("full");return}
  if(D.eplv){eplRate(D.eplp,+D.eplv);return}
  if(D.eplrate){EPL.rate=EPL.rate===+D.eplrate?null:+D.eplrate;eplPaint();return}
  if(D.eplfind){const L=EPL.data.get(EPL.id+":"+EPL.seg),x=L&&L.find(q=>q.abs===+D.eplfind);if(x)eplFind(x);return}
  if(D.epltr){const L=EPL.data.get(EPL.id+":"+EPL.seg),x=L&&L.find(q=>q.abs===+D.epltr);if(x)eplTranslate(EPL.id,EPL.seg,x);return}
  if(D.epltrall!==undefined){eplTranslateAll();return}
  if(D.eplorig){const a=+D.eplorig;EPL.orig.has(a)?EPL.orig.delete(a):EPL.orig.add(a);eplPaint();return}
  if(D.eplundo!==undefined){eplUndo();return}
  if(D.eplre!==undefined){EPL.err.delete(EPL.id+":"+EPL.seg);eplPaint();eplOpened(itemById(EPL.id));return}
  if(D.eplshow)EPL.shown.add(+D.eplshow);
  if(D.eplall!==undefined){EPL.all=!EPL.all;eplPaint();if(!EPL.all)document.getElementById("epl").scrollIntoView({block:"nearest"});return}
  eplPaint();
});
document.addEventListener("change",e=>{
  if(e.target.id==="eplSp"){UI.epSpoil=e.target.checked;saveUI();eplPaint();document.getElementById("eplSp")?.focus()}
  if(e.target.id==="eplSeg"){EPL.seg=+e.target.value;EPL.all=false;EPL.rate=null;EPL.shown.clear();EPL.full.clear();EPL.orig.clear();EPL.trErr.clear();eplPaint();document.getElementById("eplSeg")?.focus();eplOpened(itemById(EPL.id))}
});

/* --- окно «статья об актёре» --- */
function actRepaint(){if(ACT.cur&&document.getElementById("actView")&&document.getElementById("dlg2").open)actPaint()}
async function openActor(id,hint){
  id=+id;
  if(!apiKey("tmdb")){toast("Нужен ключ TMDB (вкладка «Каталог» или «Данные»)");return}
  showDlg(`<div class="dh"><h2>${esc(hint||"Актёр")}</h2><button class="btn icon ghost" data-close aria-label="Закрыть">✕</button></div><div class="db" id="actView"><p class="dim">⏳ Загружаю статью…</p></div>`,"dlg2");
  try{
    const P=await personGet(id);
    ACT.cur={id,P,f:"new",sort:"pop",lim:24,bio:false};FAVD.set(id,depKey(P.dep));
    for(const x of P.cr)XREG.set(x.k,x);
    actPaint(true);
  }catch(e){
    const d=document.getElementById("actView");if(d)d.innerHTML=`<p class="rnote">⚠ ${esc(e.message==="Failed to fetch"?"нет связи с TMDB":e.message)}</p>`;
  }
}
function actScoreLine(rows){
  const W=rows.map(r=>r[1]).filter(st=>st&&st.status==="watched"&&isNum(itemScore(st)));
  if(!W.length)return"";
  const per=DB.raters.length>1?DB.raters.map(n=>{const v=avg(W.map(it=>itemScore(it,n)));return isNum(v)?` · ${esc(n)} ${scBadge(v,"sm")}`:""}).join(""):"";
  return `<p class="muted" style="margin:6px 0 0">Наша средняя оценка его работ: ${scBadge(avg(W.map(it=>itemScore(it))),"sm")}${per} <span class="dim">(по ${W.length} ${plural(W.length,"проекту","проектам","проектам")})</span></p>`;
}
function actPaint(full){
  const A=ACT.cur;if(!A)return;const P=A.P,d=document.getElementById("dlg2");
  const ix=catIndex(),isW=st=>!!st&&st.status==="watched";
  const rows=P.cr.map(x=>[x,catState(x,ix)]);
  const nW=rows.filter(([x,st])=>isW(st)).length,nIn=rows.filter(([x,st])=>st&&!isW(st)).length;
  let vis=rows.filter(([x,st])=>A.f==="all"||(A.f==="seen"?isW(st):!isW(st)));
  if(A.sort==="year")vis=vis.slice().sort((a,b)=>String(b[0].rd||"").localeCompare(String(a[0].rd||"")));
  const shown=vis.slice(0,A.lim),age=actAge(P);
  const facts=[P.bd?`🎂 ${esc(fmtD(P.bd))}${age!=null?` · ${age} ${plural(age,"год","года","лет")}`:""}`:"",P.dd?`✝ ${esc(fmtD(P.dd))}`:"",P.pob?`📍 ${esc(P.pob)}`:""].filter(Boolean);
  const bio=P.bio?`<p class="abio${A.bio?" open":""}">${esc(P.bio)}</p>${P.bio.length>420?`<button class="lnk2" data-actbio style="margin-top:4px">${A.bio?"Свернуть":"Читать полностью"}</button>`:""}${P.bioLang==="en"?`<p class="dim" style="font-size:12px;margin:6px 0 0">Биография только на английском — на русском в TMDB её нет.</p>`:""}`:`<p class="dim" style="margin:8px 0 0">Биографии в TMDB пока нет.</p>`;
  const html=`<div class="actbio"><div class="actph">${P.p?`<img src="${tmdbImg(P.p,"w342")}" alt="">`:`<i class="ph0">${esc(initials(P.n))}</i>`}</div>
    <div style="min-width:0;flex:1"><h1 class="dtitle" style="margin:0 0 8px">${esc(P.n)} ${favPersonsHTML(P.id,P.n,P.p)}</h1>
      ${P.dep&&P.dep!=="Acting"?`<div class="dim" style="margin:-2px 0 6px;font-size:13px">${esc({Directing:"Режиссёр",Writing:"Сценарист",Production:"Продюсер"}[P.dep]||P.dep)}</div>`:""}
      ${facts.length?`<div class="chips" style="margin-bottom:6px">${facts.map(f=>`<span class="tag">${f}</span>`).join("")}</div>`:""}
      <p class="muted" style="margin:8px 0 0">В нашем списке: смотрели <b>${nW}</b>${nIn?` · ещё в планах/на согласовании <b>${nIn}</b>`:""} · не смотрели <b>${rows.length-nW}</b> из ${rows.length} работ</p>
      ${actScoreLine(rows)}
      ${P.wd?`<div class="finbox" id="actAw"></div>`:""}
      ${bio}</div></div>
    <div class="toolbar" style="margin-top:6px"><div class="chips"><button class="chip ${A.f==="new"?"on":""}" data-actf="new">Ещё не смотрели <small>${rows.length-nW}</small></button><button class="chip ${A.f==="seen"?"on":""}" data-actf="seen">Смотрели <small>${nW}</small></button><button class="chip ${A.f==="all"?"on":""}" data-actf="all">Все <small>${rows.length}</small></button></div><div class="sp"></div>
      <div class="seg"><button data-actsort="pop" class="${A.sort==="pop"?"on":""}">Известные</button><button data-actsort="year" class="${A.sort==="year"?"on":""}">Новые</button></div></div>
    ${shown.length?`<div class="ccgrid">${shown.map(([x,st])=>catCard(x,st,{noHide:true})).join("")}</div>`:`<div class="empty">${A.f==="new"?"Всё, что снимал(а) этот актёр, вы уже смотрели 🎉":"Здесь пока ничего нет."}</div>`}
    ${vis.length>shown.length?`<p style="text-align:center;margin:14px 0 0"><button class="btn" data-actmore>Показать ещё (${vis.length-shown.length})</button></p>`:""}`;
  const foot=`<div class="df"><a class="btn" href="https://www.themoviedb.org/person/${P.id}?language=ru-RU" target="_blank" rel="noopener">TMDB ↗</a>${P.imdb?`<a class="btn" href="https://www.imdb.com/name/${esc(P.imdb)}/" target="_blank" rel="noopener">IMDb ↗</a>`:""}<div class="sp"></div><button class="btn pri" data-actcat="${P.id}" data-an="${esc(P.n)}" title="Открыть каталог только с работами этого актёра">🔥 В каталоге — что ещё не смотрели</button></div>`;
  const v=document.getElementById("actView");
  if(!full&&v&&d.open&&v.querySelector(".actbio")){v.innerHTML=html;actAwFill(P);return}
  showDlg(`<div class="dh"><h2>Актёр</h2><button class="btn icon ghost" data-close aria-label="Закрыть">✕</button></div><div class="db" id="actView">${html}</div>${foot}`,"dlg2");
  actAwFill(P);
}

/* ============ ПРОВЕРКА АНИМЕ: AniList (бесплатно, без ключа) — все ли сезоны добавлены на сайт ============
   TMDB (откуда мы берём данные) иногда путает сезоны аниме: клеит части в один сезон или режет один на два.
   AniList хранит аниме как цепочку «приквел → сиквел», по ней можно точно пересчитать сезоны. */
const AL_MEDIA="id idMal format status episodes seasonYear startDate{year month day} title{romaji english native} relations{edges{relationType(version:2) node{id type}}}";
async function alQuery(query,variables,retry=2){
  const r=await fetch("https://graphql.anilist.co",{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({query,variables})});
  if(r.status===429&&retry>0){const w=+r.headers.get("Retry-After")||15;await sleep(Math.min(w,40)*1000);return alQuery(query,variables,retry-1)}
  const j=await r.json().catch(()=>null);
  if(!r.ok||!j||j.errors){
    const m=j&&j.errors&&j.errors[0]&&j.errors[0].message;
    if(r.status===404||/not found/i.test(m||""))return null;
    throw new Error(m||("AniList ответил "+r.status));
  }
  return j.data;
}
async function alSearch(q){
  const d=await alQuery("query($q:String){Page(perPage:8){media(search:$q,type:ANIME,sort:SEARCH_MATCH){id idMal format status episodes seasonYear startDate{year} title{romaji english native}}}}",{q});
  return(d&&d.Page&&d.Page.media)||[];
}
const alMedia=async id=>{const d=await alQuery(`query($id:Int){Media(id:$id,type:ANIME){${AL_MEDIA}}}`,{id});return d&&d.Media};
const alName=m=>(m&&m.title&&(m.title.english||m.title.romaji||m.title.native))||"?";
/* подходящая запись AniList для нашего аниме: по английскому и обычному названию */
async function alFind(it){
  const qs=[...new Set([it.ext&&it.ext.en,it.title].filter(Boolean))];
  const want=qs.map(normT);let best=null,bs=-1;
  for(const q of qs){
    const R=await alSearch(q);
    for(const m of R){
      const names=[m.title.english,m.title.romaji,m.title.native].filter(Boolean).map(normT);
      let sc=0;
      if(names.some(n=>want.includes(n)))sc+=10;
      else if(names.some(n=>want.some(w=>w.length>3&&(n.startsWith(w)||w.startsWith(n)))))sc+=4;
      if(m.format==="TV")sc+=3;else if(m.format==="ONA")sc+=1;
      if(it.year&&m.startDate&&m.startDate.year&&Math.abs(m.startDate.year-it.year)<=1)sc+=2;
      if(sc>bs){bs=sc;best=m}
    }
    if(bs>=12)break;
  }
  return bs>=3?best:null;
}
/* вся цепочка сиквелов/приквелов, в которой стоит это аниме */
async function alFranchise(startId,onProgress){
  const nodes=new Map(),queued=new Set([startId]),queue=[startId];
  while(queue.length&&nodes.size<50){
    const batch=queue.splice(0,3);
    const res=await Promise.all(batch.map(alMedia));
    for(const m of res){
      if(!m)continue;nodes.set(m.id,m);
      for(const e of(m.relations&&m.relations.edges)||[]){
        if((e.relationType==="PREQUEL"||e.relationType==="SEQUEL")&&e.node&&e.node.type==="ANIME"&&!queued.has(e.node.id)){queued.add(e.node.id);queue.push(e.node.id)}
      }
    }
    if(onProgress)onProgress(nodes.size);
    if(queue.length)await sleep(400);
  }
  return[...nodes.values()];
}
const alStamp=m=>{const d=m.startDate||{};return(d.year||9999)*10000+(d.month||0)*100+(d.day||0)};
/* «Part 2», «Cour 2», «2nd Cour» — это продолжение того же сезона, а не новый сезон */
const AL_PART=/(\bpart\s*(2|3|4|ii|iii|iv|two|three)\b|\bcour\s*(2|3|4|ii|iii|iv|two)\b|\b(2nd|3rd|second|third)\s*(cour|part)\b|\bpart\s*2\b)/i;
function alSplit(nodes){
  const sorted=nodes.slice().sort((a,b)=>alStamp(a)-alStamp(b));
  const isSeason=m=>m.format==="TV"||(m.format==="ONA"&&(m.episodes||0)>=6);
  const seasons=[],other=[];
  for(const m of sorted){
    if(!isSeason(m)){other.push(m);continue}
    const nm=[m.title.english,m.title.romaji].filter(Boolean).join(" ");
    const prev=seasons[seasons.length-1];
    if(prev&&AL_PART.test(nm)){prev.e=(prev.e||0)+(m.episodes||0)||prev.e;prev.parts=(prev.parts||1)+1;if(m.status==="RELEASING")prev.s="RELEASING";else if(m.status==="NOT_YET_RELEASED"&&prev.s==="FINISHED")prev.s="RELEASING";continue}
    seasons.push({id:m.id,n:alName(m),y:(m.startDate&&m.startDate.year)||m.seasonYear||null,e:m.episodes||null,s:m.status,f:m.format,parts:1});
  }
  return{seasons,other:other.map(m=>({id:m.id,n:alName(m),y:(m.startDate&&m.startDate.year)||null,e:m.episodes||null,f:m.format}))};
}
/* полная проверка одного аниме; результат кладём в запись (it.al) */
async function alCheck(it,forceId,onProgress){
  let id=forceId||(it.al&&it.al.id);
  if(!id){const m=await alFind(it);if(!m)throw new Error("не нашлось в AniList");id=m.id}
  const nodes=await alFranchise(id,onProgress);
  if(!nodes.length)throw new Error("AniList не вернул данные");
  const sp=alSplit(nodes);
  const me=nodes.find(n=>n.id===id)||nodes[0];
  it.al={id,at:Date.now(),match:alName(me),seasons:sp.seasons,other:sp.other.slice(0,30)};
  return it.al;
}
/* сезоны, которые уже вышли или выходят (анонсы и отменённые не считаем) */
const alReleased=A=>(A.seasons||[]).filter(s=>s.s!=="NOT_YET_RELEASED"&&s.s!=="CANCELLED");
const siteSeasonN=it=>Math.max(+it.seasonsTotal||0,(it.seasonEpisodes||[]).length,...(it.seasons||[]).map(s=>s.n),0);
/* сравнение: что у нас на сайте и что известно AniList */
function alCompare(it){
  const A=it.al;if(!A||!Array.isArray(A.seasons))return null;
  const rel=alReleased(A),soon=(A.seasons||[]).filter(s=>s.s==="NOT_YET_RELEASED"),site=siteSeasonN(it);
  const rows=[];
  for(let k=1;k<=Math.max(site,rel.length);k++){
    const a=rel[k-1],se=Array.isArray(it.seasonEpisodes)&&isNum(it.seasonEpisodes[k-1])&&it.seasonEpisodes[k-1]>0?it.seasonEpisodes[k-1]:null;
    const onSite=k<=site;
    let st="ok";
    if(a&&!onSite)st="miss";else if(!a)st="extra";else if(isNum(a.e)&&isNum(se)&&a.e!==se)st="eps";
    rows.push({k,a,se,onSite,st});
  }
  const miss=rows.filter(r=>r.st==="miss").length;
  let verdict="ok";
  if(miss)verdict="miss";else if(site>rel.length)verdict="more";
  return{rel,soon,site,rows,miss,verdict,other:A.other||[]};
}
const AL_VERDICT={ok:["✓","al-ok","Все сезоны на месте"],miss:["⚠","al-warn","Не хватает сезонов"],more:["ℹ","al-info","На сайте сезонов больше"],none:["·","al-dim","Ещё не проверено"]};
const AL_FMT={TV:"ТВ",TV_SHORT:"ТВ-шорт",MOVIE:"Фильм",SPECIAL:"Спешл",OVA:"OVA",ONA:"ONA",MUSIC:"Клип"};
const AL_ST={FINISHED:"вышло",RELEASING:"выходит",NOT_YET_RELEASED:"анонсировано",CANCELLED:"отменено",HIATUS:"перерыв"};

/* ============ проверка аниме: интерфейс ============ */
const AL_ERR={};let alBusy=false;
function alRowHTML(it){
  if(isArc(it))return `<tr><td>${esc(it.title)}</td><td class="c">—</td><td class="c">—</td><td><span class="al-dim">считаем по аркам, сверка не нужна</span></td><td></td></tr>`;
  const c=alCompare(it),v=c?AL_VERDICT[c.verdict]:AL_VERDICT.none;
  const txt=AL_ERR[it.id]?`<span class="al-warn" title="${esc(AL_ERR[it.id])}">⚠ ${esc(AL_ERR[it.id])}</span>`:`<span class="${v[1]}">${v[0]} ${c&&c.verdict==="miss"?`не хватает ${c.miss}`:c&&c.verdict==="more"?"на сайте больше":v[2].toLowerCase()}</span>`;
  return `<tr><td>${esc(it.title)}</td><td class="c">${siteSeasonN(it)||"—"}</td><td class="c">${c?c.rel.length+(c.soon.length?` <small class="dim">+${c.soon.length} анонс</small>`:""):"—"}</td><td>${txt}</td><td class="c"><button class="btn sm" data-alopen="${it.id}">Подробнее</button></td></tr>`;
}
function alPanelHTML(){
  const L=DB.items.filter(i=>i.type==="Аниме").sort((a,b)=>cmpRu(a.title,b.title));
  if(!L.length)return"";
  const chk=L.filter(i=>!isArc(i)),done=chk.filter(i=>i.al);
  const miss=done.filter(i=>{const c=alCompare(i);return c&&c.verdict==="miss"}).length,todo=chk.length-done.length;
  return `<div class="panel"><h3>🔎 Проверка аниме · AniList</h3><p>Все ли сезоны аниме добавлены на сайт. TMDB иногда склеивает или режет сезоны, поэтому цепочку «сезон → сиквел» перепроверяет AniList — бесплатно и без ключа. Проверено ${done.length} из ${chk.length}${miss?` · <b class="al-warn">не хватает сезонов у ${miss}</b>`:done.length?" · всё на месте":""}.</p>
    <div class="row" style="margin-bottom:10px;justify-content:flex-start;gap:8px"><button class="btn pri" id="alAll">🔎 Проверить все аниме</button>${todo&&done.length?`<button class="btn" id="alNew">Только непроверенные (${todo})</button>`:""}</div>
    <div class="tbl-wrap"><table class="t al-t"><thead><tr><th>Аниме</th><th>На сайте</th><th>AniList</th><th>Итог</th><th></th></tr></thead><tbody>${L.map(alRowHTML).join("")}</tbody></table></div>
    <p class="dim" style="font-size:12.5px;margin:8px 0 0">«На сайте» и «AniList» — число сезонов. Части вида «Part 2» / «Cour 2» AniList хранит отдельными записями — мы считаем их одним сезоном.</p></div>`;
}
function alBlockHTML(it){
  if(it.type!=="Аниме"||it.kind!=="series"||isArc(it))return"";
  return `<div class="dsec" id="alBox" data-noshot>${alBoxInner(it)}</div>`;
}
function alBoxInner(it){
  const head=`<h4>Сезоны: сверка с AniList</h4>`,err=AL_ERR[it.id]?`<p class="rnote">⚠ ${esc(AL_ERR[it.id])}</p>`:"";
  const c=alCompare(it);
  if(!c)return head+`<p class="dim" style="font-size:13px;margin:0 0 8px">Сверим, все ли сезоны этого аниме есть на сайте. AniList хранит аниме цепочкой «сезон → сиквел» — бесплатно и без ключа.</p>${err}<div class="row" style="justify-content:flex-start;gap:8px"><button class="btn sm" data-alchk="${it.id}">🔎 Проверить сезоны</button>${AL_ERR[it.id]?`<button class="btn sm ghost" data-alpick="${it.id}">Выбрать аниме вручную</button>`:""}</div>`;
  const v=AL_VERDICT[c.verdict],A=it.al;
  const rows=c.rows.map(r=>{
    const a=r.a;
    const st=r.st==="ok"?`<span class="al-ok">✓</span>`:r.st==="miss"?`<span class="al-warn">⚠ нет на сайте</span>`:r.st==="eps"?`<span class="al-info" title="Число серий на сайте и в AniList отличается">≠ серий</span>`:`<span class="al-dim" title="У AniList такого сезона нет — возможно, TMDB делит часть на отдельные сезоны">лишний?</span>`;
    return `<tr class="${r.st==="miss"?"al-row-miss":""}"><td class="n">${r.k}</td><td class="l">${a?`${esc(a.n)}${a.y?` <span class="dim">${a.y}</span>`:""}${a.parts>1?` <span class="dim" title="AniList хранит части отдельными записями — мы считаем их одним сезоном">· ${a.parts} части</span>`:""}${a.s==="RELEASING"?` <span class="tag">выходит</span>`:""}`:`<span class="dim">—</span>`}</td><td>${a&&a.e?a.e:"—"}</td><td>${r.onSite?(r.se||"—"):"—"}</td><td>${st}</td></tr>`}).join("");
  const msg=c.verdict==="miss"?`Не хватает на сайте: ${c.miss} ${plural(c.miss,"сезон","сезона","сезонов")}`:c.verdict==="more"?`На сайте сезонов больше (${c.site}), чем знает AniList (${c.rel.length})`:`Все сезоны на месте: ${c.rel.length}`;
  const needFix=c.verdict!=="ok"||c.rows.some(r=>r.st==="eps");
  return head+`<p class="${v[1]}" style="margin:0 0 8px;font-weight:700">${v[0]} ${msg}</p>
    <div class="smat svt"><table><thead><tr><th>№</th><th class="l">Сезон в AniList</th><th>Серий (AniList)</th><th>Серий на сайте</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
    ${c.verdict==="more"?`<p class="dim" style="font-size:12.5px;margin:8px 0 0">Так бывает, когда TMDB делит один сезон на несколько частей. Сверьтесь с таблицей и решите, нужно ли что-то менять.</p>`:""}
    ${c.soon.length?`<p class="dim" style="font-size:12.5px;margin:8px 0 0">Анонсировано ещё: ${c.soon.map(s=>esc(s.n)+(s.y?" ("+s.y+")":"")).join(", ")} — на сайт добавится, когда выйдет.</p>`:""}
    ${c.other.length?`<details class="al-oth"><summary>Фильмы, OVA и спешлы франшизы (${c.other.length})</summary><ul>${c.other.map(o=>`<li>${esc(o.n)}${o.y?` · ${o.y}`:""} · ${esc(AL_FMT[o.f]||o.f||"")}${o.e?` · ${o.e} эп.`:""}</li>`).join("")}</ul></details>`:""}
    <div class="row" style="justify-content:flex-start;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn sm" data-alchk="${it.id}">↻ Проверить заново</button>${needFix?`<button class="btn sm pri" data-alapply="${it.id}" title="Записать число сезонов и серий из AniList. Оценки не затрагиваются">✓ Применить сезоны и серии из AniList</button>`:""}<button class="btn sm ghost" data-alpick="${it.id}">Не то аниме?</button></div>
    <p class="dim" style="font-size:12px;margin:8px 0 0">Проверено ${esc(fmtAt(new Date(A.at).toISOString(),false))} · «${esc(A.match)}» · <a href="https://anilist.co/anime/${A.id}" target="_blank" rel="noopener">AniList ↗</a></p>`;
}
function alRefreshBox(it){
  const b=document.getElementById("alBox");if(b)b.innerHTML=alBoxInner(it);
  if(UI.tab==="data"&&!document.querySelector("dialog[open]"))render();
}
async function alRunOne(it,forceId){
  const box=document.getElementById("alBox");
  if(box)box.innerHTML=`<h4>Сезоны: сверка с AniList</h4><p class="dim" style="font-size:13px;margin:0" id="alProg">⏳ Ищу в AniList…</p>`;
  try{
    await alCheck(it,forceId,n=>{const p=document.getElementById("alProg");if(p)p.textContent=`⏳ Читаю цепочку сезонов… найдено записей: ${n}`});
    delete AL_ERR[it.id];save();
  }catch(e){AL_ERR[it.id]=e.message==="Failed to fetch"?"нет связи с AniList":e.message}
  alRefreshBox(it);
}
async function alRunAll(onlyNew){
  if(alBusy)return;
  const L=DB.items.filter(i=>i.type==="Аниме"&&!isArc(i)&&(!onlyNew||!i.al));
  if(!L.length){toast(onlyNew?"Все аниме уже проверены":"Аниме для проверки нет");return}
  alBusy=true;let ok=0;const fail=[];
  for(let k=0;k<L.length;k++){
    const it=L[k];toast(`AniList: ${k+1} из ${L.length} · ${it.title}`);
    try{await alCheck(it,it.al&&it.al.id);delete AL_ERR[it.id];ok++}
    catch(e){if(e.message==="Failed to fetch"){toast("Нет связи с AniList");break}AL_ERR[it.id]=e.message;fail.push(it.title)}
    await sleep(500);
  }
  alBusy=false;save();render();
  const miss=L.filter(i=>{const c=alCompare(i);return c&&c.verdict==="miss"}).length;
  toast(`AniList: проверено ${ok}${fail.length?` · не нашлось ${fail.length}`:""}${miss?` · не хватает сезонов у ${miss}`:ok?" · всё на месте":""}`);
}
function alApply(it){
  const c=alCompare(it);if(!c||!c.rel.length)return;
  const n=c.rel.length;
  if(!confirm(`Записать в «${it.title}» данные AniList?\n\nСезонов: ${siteSeasonN(it)||"—"} → ${n}\nСерий по сезонам: ${c.rel.map(s=>s.e||"?").join(", ")}\n\nОценки сезонов не затрагиваются.`))return;
  it.seasonsTotal=n;it.seasonEpisodes=c.rel.map(s=>s.e||0);
  if(c.rel.every(s=>s.e>0))it.episodes=c.rel.reduce((a,s)=>a+s.e,0);
  commit();
  const dg=document.getElementById("dlg");if(dg.open&&dg.querySelector("#alBox"))openDetail(it.id);
  toast("✓ Сезоны и серии обновлены");
}
function openAlPick(it){
  const d=showDlg(`<div class="dh"><h2>Какое это аниме в AniList?</h2><button class="btn icon ghost" data-close aria-label="Закрыть">✕</button></div><div class="db"><div class="row"><input class="inp" id="alQ" value="${esc((it.ext&&it.ext.en)||it.title)}" style="flex:1;min-width:160px"><button class="btn pri" id="alQgo">Найти</button></div><div id="alRes" class="castpick" style="margin-top:12px"><p class="dim">Нажмите «Найти»</p></div></div>`,"dlg2");
  const res=$("#alRes",d);
  const run=async()=>{
    const q=$("#alQ",d).value.trim();if(q.length<2)return;
    res.innerHTML=`<p class="dim">⏳ Ищу…</p>`;
    try{
      const R=await alSearch(q);
      res.innerHTML=R.length?R.map(m=>`<button type="button" data-alsel="${m.id}"><span><b>${esc(alName(m))}</b> <span class="dim">${(m.startDate&&m.startDate.year)||""}</span><br><span class="dim">${esc(AL_FMT[m.format]||m.format||"")}${m.episodes?" · "+m.episodes+" эп.":""} · ${esc(AL_ST[m.status]||m.status||"")}${m.title.romaji&&m.title.romaji!==alName(m)?" · "+esc(m.title.romaji):""}</span></span></button>`).join(""):`<p class="dim">Ничего не нашлось.</p>`;
    }catch(e){res.innerHTML=`<p class="rnote">⚠ ${esc(e.message==="Failed to fetch"?"нет связи с AniList":e.message)}</p>`}
  };
  $("#alQgo",d).addEventListener("click",run);
  $("#alQ",d).addEventListener("keydown",e=>{if(e.key==="Enter")run()});
  res.addEventListener("click",e=>{const b=e.target.closest("[data-alsel]");if(!b)return;closeDlg("dlg2");alRunOne(it,+b.dataset.alsel)});
  run();
}

/* ============ рейтинг актёров по нашим оценкам ============
   Состав каждого просмотренного проекта берём тем же castGet (кэш 45 дней), считаем среднюю оценку по главным ролям. */
const ACS={casts:new Map(),run:false,done:0,total:0,fail:0,err:""};
const AC_TOP=10;
const acItems=()=>DB.items.filter(it=>it.status!=="planned"&&it.status!=="proposed"&&castRef(it)&&isNum(itemScore(it)));
function acRows(){
  const R=DB.raters,who=UI.acWho&&R.includes(UI.acWho)?UI.acWho:"all",min=Math.max(1,+UI.acMin||2),m=new Map();
  for(const it of acItems()){
    const L=ACS.casts.get(it.id);if(!L)continue;
    const sc=who==="all"?itemScore(it):itemScore(it,who);if(!isNum(sc))continue;
    for(const c of L.filter(c=>c.k).slice(0,AC_TOP)){
      let e=m.get(c.i);if(!e){e={id:c.i,n:c.n,p:c.p,sc:[]};m.set(c.i,e)}
      if(!e.sc.some(x=>x.it===it))e.sc.push({it,s:sc,ch:c.c});
    }
  }
  const rows=[...m.values()].filter(e=>e.sc.length>=min).map(e=>{
    const per={};for(const n of R)per[n]=avg(e.sc.map(x=>itemScore(x.it,n)));
    return Object.assign(e,{cnt:e.sc.length,score:avg(e.sc.map(x=>x.s)),per});
  });
  const sort=UI.acSort==="cnt"?"cnt":"score";
  rows.sort((a,b)=>sort==="cnt"?b.cnt-a.cnt||b.score-a.score:b.score-a.score||b.cnt-a.cnt);
  return {rows,who,min,sort};
}
function acRowHTML(e,i,who){
  const best=e.sc.slice().sort((a,b)=>b.s-a.s).slice(0,3);
  const per=DB.raters.length>1&&who==="all"?`<span class="acper">${DB.raters.map(n=>`<span title="${esc(n)}">${esc(n.charAt(0))} ${scBadge(e.per[n],"sm")}</span>`).join("")}</span>`:"";
  return `<div class="acr" data-actor="${e.id}" data-an="${esc(e.n)}" role="button" tabindex="0" title="Открыть статью об актёре">
    <span class="acn">${i+1}</span>
    <span class="acph">${e.p?`<img src="${tmdbImg(e.p,"w92")}" alt="" loading="lazy">`:`<i class="ph0">${esc(initials(e.n))}</i>`}</span>
    <span class="acm"><b>${esc(e.n)}</b><small>${e.cnt} ${plural(e.cnt,"проект","проекта","проектов")} · ${best.map(x=>esc(x.it.title)+" "+f1(x.s)).join(" · ")}</small></span>
    ${per}<span class="acs">${scBadge(e.score)}</span>${favBtn(e.id,e.n,e.p)}</div>`;
}
function acListHTML(){
  const {rows,who,min}=acRows();
  if(!rows.length)return `<div class="empty">${min>1?"Нет актёров с таким числом проектов — попробуйте «от 1».":"Пока нечего показать."}</div>`;
  const lim=Math.min(rows.length,Math.max(30,+UI.acLim||30));
  return `<div class="aclist">${rows.slice(0,lim).map((e,i)=>acRowHTML(e,i,who)).join("")}</div>${rows.length>lim?`<p style="text-align:center;margin:12px 0 0"><button class="btn" data-acmore="${lim+30}">Показать ещё (${rows.length-lim})</button></p>`:""}`;
}
function acPaint(){const b=document.getElementById("acList");if(b)b.innerHTML=acListHTML()}
function acProg(){
  const t=document.getElementById("acProg");if(!t)return;
  t.querySelector("span").textContent=`${ACS.done} из ${ACS.total}`;
  const bar=t.querySelector("i");if(bar)bar.style.width=(ACS.total?Math.round(ACS.done/ACS.total*100):0)+"%";
}
async function acRun(){
  if(ACS.run)return;
  if(!apiKey("tmdb")){toast("Нужен ключ TMDB (вкладка «Каталог» или «Данные»)");return}
  const W=acItems().filter(it=>!ACS.casts.has(it.id));
  ACS.run=true;ACS.done=0;ACS.total=W.length;ACS.fail=0;ACS.err="";
  if(UI.tab==="analytics"&&UI.sub==="actors")render();
  let i=0,stop=false;
  const worker=async()=>{
    while(i<W.length&&!stop){
      const it=W[i++];
      try{const l=await castGet(it,0);ACS.casts.set(it.id,l||[])}
      catch(e){
        const m=String(e&&e.message||"");
        if(/404/.test(m))ACS.casts.set(it.id,[]);
        else{ACS.fail++;if(/401|api key/i.test(m)){ACS.err="TMDB не принял ключ";stop=true}else if(m==="Failed to fetch"&&ACS.fail>=3){ACS.err="нет связи с TMDB";stop=true}}
      }
      ACS.done++;acProg();
    }
  };
  await Promise.all([worker(),worker(),worker(),worker()]);
  ACS.run=false;
  if(UI.tab==="analytics"&&UI.sub==="actors")render();
}
function vActors(){
  const R=DB.raters,all=acItems(),have=all.filter(it=>ACS.casts.has(it.id)),left=all.length-have.length;
  const head=`<div class="ptitle"><div><h1>Актёры</h1><p>Кто чаще всего снимался в том, что вы смотрели, и как вы это оценили</p></div></div>`;
  if(!apiKey("tmdb"))return head+`<div class="empty">Для состава актёров нужен ключ TMDB — его можно ввести на вкладке «Каталог» или «Данные».</div>`;
  if(!all.length)return head+`<div class="empty">Пока нет оценённых проектов с данными TMDB.</div>`;
  if(ACS.run)return head+`<div class="panel acprog" id="acProg"><b>Загружаю составы…</b> <span>${ACS.done} из ${ACS.total}</span><div class="bar"><i style="width:${ACS.total?Math.round(ACS.done/ACS.total*100):0}%"></i></div><p class="dim" style="font-size:12.5px;margin:8px 0 0">Это делается один раз — составы кэшируются на 45 дней.</p></div>`;
  const W=R.includes(UI.acWho)?UI.acWho:"all",min=String(Math.max(1,+UI.acMin||2)),sort=UI.acSort==="cnt"?"cnt":"score";
  const note=ACS.err?`<p class="rnote">⚠ ${esc(ACS.err)}</p>`:ACS.fail?`<p class="rnote">⚠ Не удалось загрузить состав у ${ACS.fail} ${plural(ACS.fail,"проекта","проектов","проектов")}.</p>`:"";
  if(!have.length)return head+`${note}<div class="panel"><p style="margin:0 0 10px">Посчитаем рейтинг по ${all.length} ${plural(all.length,"оценённому проекту","оценённым проектам","оценённым проектам")}: для каждого загрузим состав и возьмём главные роли.</p><button class="btn pri" data-acrun>🎭 Посчитать рейтинг актёров</button></div>`;
  return head+note+`<div class="toolbar">
    ${R.length>1?`<div class="seg" data-ui="acWho"><button data-v="all" class="${W==="all"?"on":""}">Общий</button>${R.map(r=>`<button data-v="${esc(r)}" class="${W===r?"on":""}">${esc(r)}</button>`).join("")}</div>`:""}
    <div class="chips" data-ui="acMin"><span class="dim" style="font-size:13px;align-self:center">Проектов:</span>${["1","2","3","5"].map(v=>`<button class="chip ${min===v?"on":""}" data-v="${v}">от ${v}</button>`).join("")}</div>
    <div class="seg" data-ui="acSort"><button data-v="score" class="${sort==="score"?"on":""}">По оценке</button><button data-v="cnt" class="${sort==="cnt"?"on":""}">По числу проектов</button></div>
    <div class="sp"></div>${left?`<button class="btn sm" data-acrun title="Загрузить составы ещё не посчитанных проектов">Догрузить (${left})</button>`:""}</div>
    <div id="acList">${acListHTML()}</div>
    <p class="dim" style="font-size:12.5px;margin:12px 0 0">Считаются первые ${AC_TOP} актёров состава каждого проекта; у сериалов — оценка всего сериала. ☆ — в любимые.</p>`;
}

/* ============ клики: актёры, любимые, проверка аниме ============ */
document.addEventListener("click",e=>{
  const t=e.target.closest("[data-fav],[data-actor],[data-actsel],[data-actx],[data-actcat],[data-actf],[data-actsort],[data-actmore],[data-actbio],[data-castseason],[data-castall],[data-castaw],[data-castpick],[data-castretry],[data-alchk],[data-alapply],[data-alpick],[data-alopen],[data-acrun],[data-acmore],[data-finload]");
  if(!t)return;
  e.stopPropagation();e.preventDefault();
  const d=t.dataset;
  if(d.fav){favToggle(d.fav,d.fn,d.fp,d.who,t);return}
  if(d.acrun!==undefined){acRun();return}
  if(d.finload){finLoad(d.finload,true);return}
  if(d.acmore){UI.acLim=+d.acmore;saveUI();acPaint();return}
  if(d.actor){openActor(d.actor,d.an);return}
  if(d.actsel){
    if(String(UI.catActor||"")===d.actsel)UI.catActor="";
    else{UI.catActor=d.actsel==="*"?"*":+d.actsel;UI.catActorName=d.an||"";UI.catQ="";UI.catSim=null}
    saveUI();render(true);return;
  }
  if(d.actx!==undefined){UI.catActor="";saveUI();render(true);return}
  if(d.actcat){UI.catActor=+d.actcat;UI.catActorName=d.an||"";UI.catQ="";UI.catSim=null;saveUI();closeDlg("dlg2");closeDlg("dlg");if(UI.tab!=="catalog")location.hash="catalog";else render(true);window.scrollTo(0,0);return}
  if(d.actf&&ACT.cur){ACT.cur.f=d.actf;ACT.cur.lim=24;actPaint();return}
  if(d.actsort&&ACT.cur){ACT.cur.sort=d.actsort;ACT.cur.lim=24;actPaint();return}
  if(d.actmore!==undefined&&ACT.cur){ACT.cur.lim+=24;actPaint();return}
  if(d.actbio!==undefined&&ACT.cur){ACT.cur.bio=!ACT.cur.bio;actPaint();return}
  if(d.castseason!==undefined){CASTUI.season=+d.castseason;CASTUI.all=false;const it=itemById(CASTUI.id);if(it)castPaint(it);return}
  if(d.castaw!==undefined){UI.castAw=!UI.castAw;saveUI();const it=itemById(CASTUI.id);if(it)castPaint(it);return}
  if(d.castall!==undefined){CASTUI.all=d.castall==="1";const it=itemById(CASTUI.id);if(it)castPaint(it);return}
  if(d.castpick){const [iid,tp,id]=d.castpick.split("|"),it=itemById(iid);if(it){it.tmdb={type:tp,id:+id};save();castPaint(it)}return}
  if(d.castretry){const it=itemById(d.castretry);if(it)castPaint(it);return}
  if(d.alchk){const it=itemById(d.alchk);if(it)alRunOne(it,it.al&&it.al.id);return}
  if(d.alapply){const it=itemById(d.alapply);if(it)alApply(it);return}
  if(d.alpick){const it=itemById(d.alpick);if(it)openAlPick(it);return}
  if(d.alopen){const it=itemById(d.alopen);if(it)openDetail(it.id);return}
},true);
document.addEventListener("change",e=>{
  const s=e.target.closest&&e.target.closest("[data-castsel]");
  if(s){CASTUI.season=+s.value;CASTUI.all=false;const it=itemById(CASTUI.id);if(it)castPaint(it)}
});

/* ============ бюджет, сборы и премии ============
   Бюджет и сборы — из TMDB (только фильмы). Премии — из Wikidata (открытое API, без ключа): Оскар и другие,
   у проектов и у актёров. Всё кэшируется в IndexedDB, поэтому повторно в сеть не ходит. */
const META_TTL=30*864e5,AW_TTL=30*864e5,WDL_TTL=180*864e5;
const MET=new Map(),AWI=new Map(),AWP=new Map();      /* ref → {b,r,wd}; ref → награды проекта; id актёра → награды */
const FINS={run:false,done:0,total:0,kind:"",fail:0,err:""};
const refKey=r=>r.type+":"+r.id;
const FIN_SORTS=new Set(["budget","revenue","awards"]);
function fmtMoney(n){
  if(!isNum(n)||n<=0)return"—";
  if(n>=1e9)return"$"+(n/1e9).toFixed(n>=1e10?0:2).replace(".",",")+" млрд";
  if(n>=1e6){const v=n/1e6;return"$"+(v>=100?String(Math.round(v)):v.toFixed(1).replace(".0","").replace(".",","))+" млн"}
  if(n>=1e3)return"$"+Math.round(n/1e3)+" тыс.";
  return"$"+n;
}
function metaGet(ref){
  const key=`meta:${ref.type}:${ref.id}`;
  return once(key,async()=>{
    const c=await cacheGet(key,META_TTL);if(c){MET.set(refKey(ref),c);return c}
    const d=await tmdbGet(`/${ref.type}/${ref.id}`,{append_to_response:"external_ids"});
    const x=d.external_ids||{};
    const o={b:+d.budget>0?+d.budget:null,r:+d.revenue>0?+d.revenue:null,wd:x.wikidata_id||"",imdb:x.imdb_id||d.imdb_id||""};
    cachePut(key,o);MET.set(refKey(ref),o);return o;
  });
}
const finV=(it,k)=>{const r=castRef(it),m=r&&MET.get(refKey(r));return m&&isNum(m[k])?m[k]:null};

/* --- Wikidata --- */
/* одна очередь на весь сайт: не больше двух запросов сразу. Ответ 429 — «подождите»: вся очередь стоит столько,
   сколько просит сервер, и продолжает сама. hi — открыли окно, это важнее фоновой загрузки */
const WDQ={q:[],busy:0,until:0,t:0};
function wdFetch(params,hi){
  const u=new URL("https://www.wikidata.org/w/api.php");
  for(const k in params)u.searchParams.set(k,params[k]);
  u.searchParams.set("format","json");u.searchParams.set("origin","*");
  return new Promise((ok,no)=>{WDQ.q[hi?"unshift":"push"]({u,ok,no,n:0});wdRun()});
}
function wdRun(){
  const wait=WDQ.until-Date.now();
  document.querySelectorAll("[data-awwait]").forEach(e=>{e.textContent=wait>2500?`Премии: Wikidata просит подождать, продолжу через ${Math.ceil(wait/1000)} с`:"Загружаю премии…"});
  if(wait>0){clearTimeout(WDQ.t);WDQ.t=setTimeout(wdRun,Math.min(1000,wait+20));return}
  while(WDQ.busy<2&&WDQ.q.length){const x=WDQ.q.shift();WDQ.busy++;wdOne(x).finally(()=>{WDQ.busy--;wdRun()})}
}
async function wdOne(x){
  try{
    const r=await fetch(x.u);
    if((r.status===429||r.status===503)&&x.n++<6){
      const ra=+r.headers.get("Retry-After");WDQ.until=Math.max(WDQ.until,Date.now()+Math.min(65,ra>0?ra+x.n-1:4*x.n)*1000);WDQ.q.unshift(x);return;
    }
    if(!r.ok)throw new Error("Wikidata ответила "+r.status);
    const j=await r.json();if(j&&j.error)throw new Error("Wikidata: "+(j.error.info||j.error.code));x.ok(j);
  }catch(e){x.no(e)}
}
/* утверждения о проекте или человеке: всё, что попросили почти одновременно, уходит одним запросом (до 8 штук) */
const WDB=new Map();
function wdClaims(wd,hi){
  return new Promise((ok,no)=>{WDB.set(wd,{ok,no,hi});clearTimeout(wdClaims.t);wdClaims.t=setTimeout(wdFlush,[...WDB.values()].some(x=>x.hi)?20:250)});
}
function wdFlush(){
  const L=[...WDB].sort((a,b)=>(b[1].hi?1:0)-(a[1].hi?1:0));WDB.clear();
  const send=P=>wdFetch({action:"wbgetentities",ids:P.map(x=>x[0]).join("|"),props:"claims"},P[0][1].hi)
    .then(j=>P.forEach(([id,q])=>q.ok((j.entities||{})[id]||(P.length===1&&Object.values(j.entities||{})[0])||{})),e=>P.forEach(([,q])=>q.no(e)));
  const hi=L.filter(x=>x[1].hi),lo=L.filter(x=>!x[1].hi);if(hi.length)send(hi);
  for(let i=0;i<lo.length;i+=8)send(lo.slice(i,i+8));
}
const wdId=sn=>{const v=sn&&sn.datavalue&&sn.datavalue.value;return v&&v.id||""};
const wdYr=sn=>{const t=sn&&sn.datavalue&&sn.datavalue.value&&sn.datavalue.value.time,m=/^[+-]?(\d{4})/.exec(t||"");return m&&+m[1]>1850?+m[1]:null};
function wdParse(j,prop,kind){
  const out=[];
  for(const st of(j.claims&&j.claims[prop])||[]){
    if(st.rank==="deprecated")continue;
    const a=wdId(st.mainsnak);if(!a)continue;const q=st.qualifiers||{};
    out.push({k:kind,a,y:wdYr((q.P585||[])[0]),w:wdId((q.P1686||[])[0])});
  }
  return out;
}
async function wdLabels(ids,hi){
  const res={},need=[];
  for(const id of ids){const c=await cacheGet("wdl:"+id,WDL_TTL);if(c)res[id]=c;else need.push(id)}
  for(let i=0;i<need.length;i+=40){
    const part=need.slice(i,i+40),j=await wdFetch({action:"wbgetentities",ids:part.join("|"),props:"labels",languages:"ru|en"},hi);
    for(const id of part){
      const e=(j.entities&&j.entities[id])||{},l=e.labels||{};
      const o={ru:l.ru?l.ru.value:"",en:l.en?l.en.value:""};cachePut("wdl:"+id,o);res[id]=o;
    }
  }
  return res;
}
const AW_FAM=[
  ["oscar","Оскар",/^academy (honorary )?awards?\b|^oscar\b/i],
  ["globe","Золотой глобус",/golden globe/i],
  ["bafta","BAFTA",/bafta|british academy/i],
  ["emmy","Эмми",/emmy/i],
  ["sag","Гильдия киноактёров",/screen actors guild|sag award/i],
  ["critics","Critics' Choice",/critics'? choice/i],
  ["fest","Фестивали",/cannes|palme d.or|venice|golden lion|berlin|golden bear|sundance|locarno|san sebasti/i],
  ["razzie","Золотая малина",/razzie|golden raspberry/i]];
const awFam=en=>{for(const [k,n,re] of AW_FAM)if(re.test(en||""))return k;return"other"};
const awFamName=k=>(AW_FAM.find(f=>f[0]===k)||[0,"Другие премии"])[1];
function awBuild(raw,L){
  const by=new Map();
  for(const x of raw){
    const key=x.a+"|"+(x.w||"");let e=by.get(key);
    if(!e){const lb=L[x.a]||{};e={f:awFam(lb.en||lb.ru),l:lb.ru||lb.en||x.a,en:lb.en||"",y:x.y,w:x.w?((L[x.w]||{}).ru||(L[x.w]||{}).en||""):"",win:false};by.set(key,e)}
    if(x.k==="w"){e.win=true;if(x.y)e.y=x.y}else if(!e.y&&x.y)e.y=x.y;
  }
  return [...by.values()];
}
function awGetWd(wd,hi){
  if(!/^Q\d+$/.test(wd||""))return Promise.resolve({list:[],none:1});
  return once("aw:"+wd,async()=>{
    const c=await cacheGet("aw:"+wd,AW_TTL);if(c)return c;
    const j=await wdClaims(wd,hi),raw=[...wdParse(j,"P166","w"),...wdParse(j,"P1411","n")];
    const L=await wdLabels([...new Set(raw.flatMap(x=>[x.a,x.w].filter(Boolean)))],hi);
    const o={list:awBuild(raw,L)};cachePut("aw:"+wd,o);return o;
  });
}
async function awForItem(it,hi){
  const ref=castRef(it);if(!ref)return null;
  const k=refKey(ref);if(AWI.has(k))return AWI.get(k);
  const m=await metaGet(ref),o=await awGetWd(m.wd,hi);AWI.set(k,o);return o;
}
async function awForPerson(P,hi){
  if(AWP.has(P.id))return AWP.get(P.id);
  const o=await awGetWd(P.wd,hi);AWP.set(P.id,o);return o;
}
/* сводка: сколько побед и номинаций в каждой семье премий (номинации включают победы) */
function awSum(o){
  const S={};
  for(const e of(o&&o.list)||[]){const x=S[e.f]||(S[e.f]={w:0,n:0});x.n++;if(e.win)x.w++}
  return S;
}
const awScore=it=>{const r=castRef(it),o=r&&AWI.get(refKey(r));if(!o)return null;const S=awSum(o),a=S.oscar||{w:0,n:0},rest=Object.entries(S).filter(([k])=>k!=="oscar").reduce((t,[,v])=>t+v.w,0);return a.w*10000+a.n*100+Math.min(rest,99)};
/* «премия «Оскар» за лучшую мужскую роль» → «за лучшую мужскую роль»; английскую подпись сокращаем до самой категории */
const awShort=l=>{
  let t=String(l||"").trim();
  if(/^[A-Za-z]/.test(t))t=t.replace(/^(Primetime |Daytime )?(Academy|Golden Globe|BAFTA|Emmy|Screen Actors Guild|Critics'? Choice)[A-Za-z' ]*? Awards? (for|of) /i,"");
  else t=t.replace(/^(премия\s+)?[«"][^»"]+[»"]\s*/i,"").replace(/^премия\s+/i,"");
  return t?t.charAt(0).toLowerCase()===t.charAt(0)&&!/^за\s/.test(t)&&/^[а-яё]/i.test(t)?t.charAt(0).toUpperCase()+t.slice(1):t:String(l||"");
};
/* --- трофеи: рисунки свои, под каждую премию отдельный; настоящие статуэтки охраняются правами ---
   a — свет, b — основной тон, c — тень; цвета задаёт CSS */
const TRO_BASE='<path class="c" d="M13 58h22v4H13z"/><path class="b" d="M16 53h16v5H16z"/><path class="a" d="M16 53h8v5h-8z"/>';
const TRO_ART={
  /* звезда на колонне */
  oscar:'<path class="b" d="M21 30h6l2 23H19z"/><path class="a" d="M21 30h3v23h-5z"/><path class="b" d="M24 2l5.2 10.6 11.6 1.7-8.4 8.2 2 11.6L24 28.6z"/><path class="a" d="M24 2l-5.2 10.6-11.6 1.7 8.4 8.2-2 11.6L24 28.6z"/>',
  /* кубок с ручками */
  globe:'<path class="c" d="M11 9H4v6c0 8 5 12 11 13l-1-4c-4-1-6-4-6-9v-2h3zM37 9h7v6c0 8-5 12-11 13l1-4c4-1 6-4 6-9v-2h-3z"/><path class="b" d="M11 5h26v11c0 11-5 18-13 18S11 27 11 16z"/><path class="a" d="M11 5h13v29c-8 0-13-7-13-18z"/><path class="b" d="M21 33h6v13h5v7H16v-7h5z"/><path class="a" d="M21 33h3v20h-8v-7h5z"/>',
  /* щит */
  bafta:'<path class="b" d="M24 3l17 6v13c0 12-7 20-17 25z"/><path class="a" d="M24 3L7 9v13c0 12 7 20 17 25z"/><path class="c" d="M24 12l10 3.6V23c0 7-4 12-10 15.500z"/><path class="b" d="M24 12l-10 3.600V23c0 7 4 12 10 15.500z"/><path class="b" d="M20 45h8v8h-8z"/>',
  /* экран */
  emmy:'<path class="b" d="M5 8h38v27H5z"/><path class="a" d="M5 8h19v27H5z"/><path class="c" d="M9 12h30v19H9z"/><path class="a" d="M20 15.500l10 6-10 6z"/><path class="b" d="M21 35h6v18h-6z"/><path class="a" d="M21 35h3v18h-3z"/>',
  /* гранёный обелиск */
  sag:'<path class="b" d="M24 3l9 11-2 39h-7z"/><path class="a" d="M24 3l-9 11 2 39h7z"/><path class="c" d="M24 3l9 11-9 5z"/><path class="b" d="M24 3l-9 11 9 5z"/>',
  /* реплика критика */
  critics:'<path class="b" d="M24 5h13a5 5 0 015 5v17a5 5 0 01-5 5h-7l-6 8z"/><path class="a" d="M24 5H11a5 5 0 00-5 5v17a5 5 0 005 5h7l6 8z"/><path class="c" d="M14 13h20v3H14zM14 20h13v3H14z"/><path class="b" d="M22 38h4v15h-4z"/>',
  /* лавровый венок */
  fest:'<path class="a" d="M22 50C10 46 5 36 7 22l2 .2C8 34 13 43 23 47z"/><path class="b" d="M26 50c12-4 17-14 15-28l-2 .2C40 34 35 43 25 47z"/><path class="a" d="M8 24C3 21 2 16 4 11c4 3 6 8 4 13zM9 33c-5-1-8-5-8-10 5 1 8 5 8 10zM14 41c-5 1-9-2-11-6 5-1 9 1 11 6zM10 20c-1-5 1-9 5-12 1 5-1 10-5 12zM11 29c1-5 4-8 9-8-1 5-4 8-9 8zM16 38c1-5 4-7 8-7 0 4-3 7-8 7z"/><path class="b" d="M40 24c5-3 6-8 4-13-4 3-6 8-4 13zM39 33c5-1 8-5 8-10-5 1-8 5-8 10zM34 41c5 1 9-2 11-6-5-1-9 1-11 6zM38 20c1-5-1-9-5-12-1 5 1 10 5 12zM37 29c-1-5-4-8-9-8 1 5 4 8 9 8zM32 38c-1-5-4-7-8-7 0 4 3 7 8 7z"/><path class="c" d="M20 46h8v7h-8z"/>',
  /* треснувший кубок */
  razzie:'<path class="b" d="M26 7h12v10c0 10-5 17-12 18l3-9-5-5 4-6z"/><path class="a" d="M22 7H10v10c0 10 5 17 12 18l3-9-5-5 4-6z"/><path class="b" d="M21 34h6v12h4v7H17v-7h4z"/><path class="a" d="M21 34h3v19h-7v-7h4z"/>',
  /* медаль на ленте */
  other:'<path class="c" d="M12 4h9l7 20-7 4z"/><path class="b" d="M36 4h-9l-7 20 7 4z"/><circle class="b" cx="24" cy="38" r="14"/><path class="a" d="M24 24a14 14 0 000 28z"/><circle class="c" cx="24" cy="38" r="8.500"/><path class="a" d="M24 32l1.800 3.700 4 .6-2.900 2.800.7 4-3.600-1.900-3.600 1.900.7-4-2.900-2.800 4-.6z"/>'};
const troSvg=f=>`<svg class="tro t-${f}" viewBox="0 0 48 64" aria-hidden="true">${TRO_ART[f]||TRO_ART.other}${f==="other"||!TRO_ART[f]?"":TRO_BASE}</svg>`;
/* полка: победы ярко и с самим трофеем, номинации приглушённо */
function troShelf(L,person){
  const S=awSum({list:L}),order=[...AW_FAM.map(f=>f[0]).filter(k=>k!=="razzie"),"other","razzie"].filter(k=>S[k]);
  const card=k=>{
    const x=S[k],nom=x.n-x.w,wins=L.filter(e=>e.f===k&&e.win).sort((a,b)=>(b.y||0)-(a.y||0)),ys=[...new Set(wins.map(e=>e.y).filter(Boolean))].reverse();
    const cnt=x.w?`${x.w} ${plural(x.w,"победа","победы","побед")}`:`${nom} ${plural(nom,"номинация","номинации","номинаций")}`;
    const works=person?[...new Set(wins.map(e=>e.w).filter(Boolean))]:[],sub=[works.length===1?`«${works[0]}»`:"",ys.length>3?ys[0]+"–"+ys[ys.length-1]:ys.join(", ")].filter(Boolean).join(", ");
    return `<li class="troc${x.w?" win":""} f-${k}">${troSvg(k)}<div><b>${esc(awFamName(k))}</b><span>${cnt}</span>${x.w&&nom?`<span class="dim">и ${nom} ${plural(nom,"номинация","номинации","номинаций")}</span>`:""}${sub&&(person||k==="oscar")?`<span class="dim">${esc(sub)}</span>`:""}</div></li>`;
  };
  return `<ul class="troz">${[...order.filter(k=>S[k].w),...order.filter(k=>!S[k].w)].map(card).join("")}</ul>`;
}
/* имя премии уже стоит слева — в строке оставляем только категорию */
const awCat=l=>{const t=awShort(l),i=t.search(/(^|\s)за\s/i);return i>0?t.slice(i).trim():t.replace(/^(BAFTA|Оскар|Эмми)\s+(?=[«"])/i,"")};
function awHTML(o,person){
  const L=(o&&o.list)||[];
  if(!L.length)return"";
  const row=e=>`<li class="${e.win?"win":""}"><span class="awi${e.win?" win":""}">${troSvg(e.f)}</span><span class="awt">${e.f!=="other"?`<span class="dim">${esc(awFamName(e.f))}:</span> `:""}${esc(e.f==="other"?e.l:awCat(e.l))}${person&&e.w?` — «${esc(e.w)}»`:""}${e.win?"":` <span class="dim">(номинация)</span>`}</span>${e.y?`<span class="awy">${e.y}</span>`:""}</li>`;
  const sorted=L.slice().sort((a,b)=>(b.win-a.win)||((b.y||0)-(a.y||0)));
  return `<div class="awbox"><h4 class="awh">Премии</h4>${troShelf(L,person)}
    <details class="awmore"><summary>Все награды и номинации (${L.length})</summary><ul class="awlist">${sorted.map(row).join("")}</ul></details></div>`;
}
const awWait=`<p class="awst" role="status" data-awwait>Загружаю премии…</p>`;
const awFail=e=>`<p class="awst">Премии не загрузились: ${/429|503/.test(e.message)?"сервис Wikidata перегружен":e.message==="Failed to fetch"?"нет связи с Wikidata":esc(e.message)}. <button type="button" class="lnk2" data-awre>Повторить</button></p>`;
const finBoxHTML=it=>castRef(it)?`<div class="finbox" data-finbox="${it.id}"></div>`:"";
async function finOpened(it){
  const ref=castRef(it);if(!ref||!apiKey("tmdb"))return;
  const slot=()=>document.querySelector(`.finbox[data-finbox="${CSS.escape(String(it.id))}"]`);
  let m;try{m=await metaGet(ref)}catch(e){return}
  let el=slot();if(!el)return;
  const roi=isNum(m.b)&&isNum(m.r)?m.r/m.b:null;
  const money=(isNum(m.b)||isNum(m.r))?`<div class="finrow">${isNum(m.b)?`<span class="finc">💰 <span class="dim">Бюджет</span> <b>${fmtMoney(m.b)}</b></span>`:""}${isNum(m.r)?`<span class="finc">💵 <span class="dim">Сборы</span> <b>${fmtMoney(m.r)}</b></span>`:""}${roi?`<span class="finc ${roi>=1?"up":"down"}" title="Сборы ÷ бюджет">${roi>=1?"▲":"▼"} ×${roi.toFixed(roi>=10?0:1).replace(".",",")}</span>`:""}</div>`:"";
  const note=ref.type==="tv"&&!money?`<p class="dim" style="font-size:12.5px;margin:0 0 6px">Бюджет и сборы TMDB для сериалов не публикует — это не ошибка, данных об этом нет вообще.</p>`:"";
  el.innerHTML=money+note;
  if(!AWI.has(refKey(ref)))el.innerHTML=money+note+awWait;
  try{
    const o=await awForItem(it,true);el=slot();if(!el)return;
    el.innerHTML=money+note+awHTML(o,false);
  }catch(e){el=slot();if(el){el.innerHTML=money+note+awFail(e);el.querySelector("[data-awre]").onclick=()=>finOpened(it)}}
}
async function actAwFill(P){
  const slot=()=>document.getElementById("actAw");
  if(!slot()||!P.wd)return;
  if(!AWP.has(P.id))slot().innerHTML=awWait;
  try{
    const o=await awForPerson(P,true);const el=slot();if(!el||!ACT.cur||ACT.cur.P.id!==P.id)return;
    el.innerHTML=awHTML(o,true);
  }catch(e){const el=slot();if(el&&ACT.cur&&ACT.cur.P.id===P.id){el.innerHTML=awFail(e);el.querySelector("[data-awre]").onclick=()=>actAwFill(P)}}
}

/* --- массовая загрузка для сортировки --- */
const finRefs=kind=>{
  const seen=new Set(),out=[];
  for(const it of DB.items){
    const r=castRef(it);if(!r)continue;const k=refKey(r);
    if(kind==="money"&&r.type!=="movie")continue;
    if(seen.has(k))continue;seen.add(k);out.push(it);
  }
  return out;
};
const finNeed=kind=>finRefs(kind).filter(it=>kind==="money"?!MET.has(refKey(castRef(it))):!AWI.has(refKey(castRef(it))));
const finKindOf=sort=>sort==="awards"?"awards":"money";
async function finLoad(kind,manual){
  if(FINS.run)return;
  if(!apiKey("tmdb")){if(manual)toast("Нужен ключ TMDB (вкладка «Каталог» или «Данные»)");return}
  const W=finNeed(kind);if(!W.length){if(manual)toast("Все данные уже загружены");return}
  Object.assign(FINS,{run:true,done:0,total:W.length,kind,fail:0,err:""});finProg();
  let i=0,stop=false;
  const worker=async()=>{
    while(i<W.length&&!stop){
      const it=W[i++];
      try{if(kind==="money")await metaGet(castRef(it));else await awForItem(it)}
      catch(e){
        const m=String(e&&e.message||"");FINS.fail++;
        if(/ключ TMDB/.test(m)){FINS.err="TMDB не принял ключ";stop=true}
        else if(/429/.test(m)){FINS.err="Wikidata просит подождать — повторите через минуту";stop=true}
      }
      FINS.done++;finProg();
    }
  };
  await Promise.all([worker(),worker(),worker()]);
  FINS.run=false;
  if(FINS.err)toast("⚠ "+FINS.err);
  else if(manual)toast(kind==="money"?"Бюджеты и сборы загружены":"Премии загружены");
  render();
}
function finProg(){
  for(const t of document.querySelectorAll("[data-finprog]")){
    const sp=t.querySelector(".fp");if(sp)sp.textContent=`${FINS.done} из ${FINS.total}`;
    const bar=t.querySelector("i");if(bar)bar.style.width=(FINS.total?Math.round(FINS.done/FINS.total*100):0)+"%";
  }
}
/* при выборе сортировки по бюджету/сборам/наградам данные подтягиваются сами */
function finKick(sort){
  if(!FIN_SORTS.has(sort))return;
  const kind=finKindOf(sort);
  if(!FINS.run&&finNeed(kind).length&&apiKey("tmdb")&&!FINS["tried"+kind]){FINS["tried"+kind]=true;setTimeout(()=>finLoad(kind,false),0)}
}
function finBannerHTML(sort){
  if(!FIN_SORTS.has(sort))return"";
  if(!apiKey("tmdb"))return `<div class="finban">Для этой сортировки нужен ключ TMDB (вкладка «Данные»).</div>`;
  const kind=finKindOf(sort);
  if(FINS.run)return `<div class="finban" data-finprog>${kind==="money"?"Загружаю бюджеты и сборы":"Загружаю премии"}… <span class="fp">${FINS.done} из ${FINS.total}</span><div class="bar"><i style="width:${FINS.total?Math.round(FINS.done/FINS.total*100):0}%"></i></div></div>`;
  const miss=finNeed(kind).length,noRef=DB.items.filter(i=>!castRef(i)).length;
  const bits=[];
  if(miss)bits.push(`данных нет у ${miss} ${plural(miss,"проекта","проектов","проектов")} — <button class="lnk2" data-finload="${kind}">загрузить</button>`);
  if(kind==="money")bits.push("бюджет и сборы есть только у фильмов");
  if(noRef)bits.push(`${noRef} ${plural(noRef,"запись","записи","записей")} без привязки к TMDB остаются в конце`);
  return bits.length?`<div class="finban">${bits.join(" · ")}</div>`:"";
}
function finChip(e){
  const it=e.it;
  if(UI.sort==="budget"){const v=finV(it,"b");return v?`<span class="finv" title="Бюджет">💰 ${fmtMoney(v)}</span>`:""}
  if(UI.sort==="revenue"){const v=finV(it,"r");return v?`<span class="finv" title="Сборы">💵 ${fmtMoney(v)}</span>`:""}
  if(UI.sort==="awards"){const r=castRef(it),o=r&&AWI.get(refKey(r));if(!o)return"";const S=awSum(o),a=S.oscar;return a?`<span class="finv" title="Оскар: победы / номинации">🏆 ${a.w} / ${a.n}</span>`:""}
  return"";
}
function finPanelHTML(){
  const mv=finRefs("money").length,mHave=mv-finNeed("money").length,aAll=finRefs("awards").length,aHave=aAll-finNeed("awards").length;
  return `<div class="panel"><h3>💰🏆 Бюджеты, сборы и премии</h3><p>Бюджет и кассовые сборы берём из TMDB (только у фильмов), премии — из Wikidata: Оскар, Золотой глобус, BAFTA, Эмми и другие, у проектов и у актёров. Загрузка нужна один раз — данные кэшируются на месяц. Сортировка по этим пунктам есть в списках просмотренного и планов; при выборе она запускает загрузку сама.</p>
    <div class="row" style="justify-content:flex-start;gap:8px;flex-wrap:wrap"><button class="btn pri" id="finMoney" ${FINS.run?"disabled":""}>💰 Бюджеты и сборы</button><button class="btn pri" id="finAw" ${FINS.run?"disabled":""}>🏆 Премии</button>
    <span class="dim" style="font-size:13px">загружено: бюджеты ${mHave} из ${mv} · премии ${aHave} из ${aAll}</span></div>
    ${FINS.run?`<div class="finban" data-finprog style="margin-top:10px">${FINS.kind==="money"?"Загружаю бюджеты и сборы":"Загружаю премии"}… <span class="fp">${FINS.done} из ${FINS.total}</span><div class="bar"><i style="width:${FINS.total?Math.round(FINS.done/FINS.total*100):0}%"></i></div></div>`:""}</div>`;
}

const OSC_BP=[[1927,"Wings"],[1929,"The Broadway Melody"],[1930,"All Quiet on the Western Front"],[1931,"Cimarron"],[1932,"Grand Hotel"],[1933,"Cavalcade"],[1934,"It Happened One Night"],[1935,"Mutiny on the Bounty"],[1936,"The Great Ziegfeld"],[1937,"The Life of Emile Zola"],[1938,"You Can't Take It with You"],[1939,"Gone with the Wind"],[1940,"Rebecca"],[1941,"How Green Was My Valley"],[1942,"Mrs. Miniver"],[1943,"Casablanca"],[1944,"Going My Way"],[1945,"The Lost Weekend"],[1946,"The Best Years of Our Lives"],[1947,"Gentleman's Agreement"],[1948,"Hamlet"],[1949,"All the King's Men"],[1950,"All About Eve"],[1951,"An American in Paris"],[1952,"The Greatest Show on Earth"],[1953,"From Here to Eternity"],[1954,"On the Waterfront"],[1955,"Marty"],[1956,"Around the World in 80 Days"],[1957,"The Bridge on the River Kwai"],[1958,"Gigi"],[1959,"Ben-Hur"],[1960,"The Apartment"],[1961,"West Side Story"],[1962,"Lawrence of Arabia"],[1963,"Tom Jones"],[1964,"My Fair Lady"],[1965,"The Sound of Music"],[1966,"A Man for All Seasons"],[1967,"In the Heat of the Night"],[1968,"Oliver!"],[1969,"Midnight Cowboy"],[1970,"Patton"],[1971,"The French Connection"],[1972,"The Godfather"],[1973,"The Sting"],[1974,"The Godfather Part II"],[1975,"One Flew Over the Cuckoo's Nest"],[1976,"Rocky"],[1977,"Annie Hall"],[1978,"The Deer Hunter"],[1979,"Kramer vs. Kramer"],[1980,"Ordinary People"],[1981,"Chariots of Fire"],[1982,"Gandhi"],[1983,"Terms of Endearment"],[1984,"Amadeus"],[1985,"Out of Africa"],[1986,"Platoon"],[1987,"The Last Emperor"],[1988,"Rain Man"],[1989,"Driving Miss Daisy"],[1990,"Dances with Wolves"],[1991,"The Silence of the Lambs"],[1992,"Unforgiven"],[1993,"Schindler's List"],[1994,"Forrest Gump"],[1995,"Braveheart"],[1996,"The English Patient"],[1997,"Titanic"],[1998,"Shakespeare in Love"],[1999,"American Beauty"],[2000,"Gladiator"],[2001,"A Beautiful Mind"],[2002,"Chicago"],[2003,"The Lord of the Rings: The Return of the King"],[2004,"Million Dollar Baby"],[2005,"Crash"],[2006,"The Departed"],[2007,"No Country for Old Men"],[2008,"Slumdog Millionaire"],[2009,"The Hurt Locker"],[2010,"The King's Speech"],[2011,"The Artist"],[2012,"Argo"],[2013,"12 Years a Slave"],[2014,"Birdman"],[2015,"Spotlight"],[2016,"Moonlight"],[2017,"The Shape of Water"],[2018,"Green Book"],[2019,"Parasite"],[2020,"Nomadland"],[2021,"CODA"],[2022,"Everything Everywhere All at Once"],[2023,"Oppenheimer"],[2024,"Anora"],[2025,"One Battle After Another"]];
/* ============ Оскар: фильтры, чек-лист «Лучший фильм» и сравнение с Академией ============ */
function awFilterOk(it,mode){
  const r=castRef(it),o=r&&AWI.get(refKey(r));if(!o)return false;
  const S=awSum(o).oscar||{w:0,n:0};
  return mode==="win"?S.w>0:mode==="nom"?S.n>0:S.n===0;
}
const OSC={run:false,done:0,total:0,fail:0,items:new Map()};
async function oscResolve(){
  if(OSC.run||!apiKey("tmdb"))return;
  const W=OSC_BP.filter(([y])=>!OSC.items.has(y));if(!W.length)return;
  Object.assign(OSC,{run:true,done:0,total:W.length,fail:0});
  let i=0;
  const worker=async()=>{
    while(i<W.length){
      const [y,t]=W[i++];
      try{
        const key="osc:bp:"+y;let c=await cacheGet(key,365*864e5);
        if(c&&!c.x&&Date.now()-c.at>30*864e5)c=null;
        if(!c){
          const r=await tmdbGet("/search/movie",{query:t,year:y,language:"ru-RU",include_adult:"false"});
          const L=r.results||[],yy=x=>+String(x.release_date||"").slice(0,4),byVotes=(a,b)=>(b.vote_count||0)-(a.vote_count||0);
          const pick=L.filter(x=>yy(x)===y).sort(byVotes)[0]||L.filter(x=>Math.abs(yy(x)-y)<=1).sort(byVotes)[0]||null;
          c={x:pick?catNorm(pick,"movie"):null};cachePut(key,c);
        }
        OSC.items.set(y,c.x);if(c.x)XREG.set(c.x.k,c.x);
      }catch(e){OSC.fail++}
      OSC.done++;
      const t2=document.querySelector("[data-oscprog]");if(t2){const sp=t2.querySelector(".fp");if(sp)sp.textContent=`${OSC.done} из ${OSC.total}`;const b=t2.querySelector("i");if(b)b.style.width=Math.round(OSC.done/OSC.total*100)+"%"}
    }
  };
  await Promise.all([worker(),worker(),worker(),worker()]);
  OSC.run=false;
  if(UI.tab==="analytics"&&UI.sub==="oscar")render();
}
function oscStats(){
  const rated=DB.items.filter(i=>castRef(i)&&i.status!=="planned"&&i.status!==PROP&&isNum(itemScore(i)));
  const have=rated.filter(i=>AWI.has(refKey(castRef(i)))),g={win:[],nom:[],none:[]};
  for(const it of have){const o=awSum(AWI.get(refKey(castRef(it)))).oscar;(o&&o.w?g.win:o&&o.n?g.nom:g.none).push(it)}
  return{rated,have,g};
}
function oscStatsHTML(){
  const {rated,have,g}=oscStats(),R=DB.raters;
  const head=`<div class="panel"><h3>🏆 Мы и Академия</h3>`;
  if(!apiKey("tmdb"))return head+`<p class="dim">Нужен ключ TMDB (вкладка «Данные»).</p></div>`;
  if(!have.length)return head+`<p class="muted">Сравним ваши оценки с тем, что любит Академия. Для этого нужны данные о премиях: ${rated.length} ${plural(rated.length,"оценённый проект","оценённых проекта","оценённых проектов")}.</p>${FINS.run&&FINS.kind==="awards"?finBannerHTML("awards"):`<button class="btn pri" data-finload="awards">🏆 Загрузить премии</button>`}</div>`;
  const av=(a,n)=>avg(a.map(i=>itemScore(i,n)));
  const row=(lab,a)=>`<tr><td class="l">${lab}</td><td class="c">${a.length}</td><td class="c">${a.length?scBadge(av(a),"sm"):"—"}</td>${R.map(n=>`<td class="c">${a.length?scBadge(av(a,n),"sm"):"—"}</td>`).join("")}</tr>`;
  const all=have;
  const diff=n=>{if(g.win.length<3||g.none.length<3)return null;const a=av(g.win,n),b=av(g.none,n);return isNum(a)&&isNum(b)?a-b:null};
  const say=(who,d)=>{if(!isNum(d))return"";const t=d>0.3?"любите то, что любит Академия":d<-0.3?"идёте против Академии":"почти не зависите от мнения Академии";const ad=f1(Math.abs(d)).replace(".",","),z=Math.abs(d)<0.05,sg=z?"0":(d>=0?"+":"−")+ad;return `<li><b>${esc(who)}</b>: оскароносные фильмы оценены ${z?"так же, как":"на <b>"+sg+"</b> "+(d>0?"выше, чем":"ниже, чем")} фильмы без Оскара — ${esc(who==="Вместе"?"вы":who)} ${t}.</li>`};
  const lines=[say("Вместе",diff(undefined)),...R.map(n=>say(n,diff(n)))].filter(Boolean);
  const below=g.win.slice().sort((a,b)=>itemScore(a)-itemScore(b)).slice(0,3),above=g.none.slice().sort((a,b)=>itemScore(b)-itemScore(a)).slice(0,3);
  const chips=a=>a.map(i=>`<button type="button" class="chip sm" data-open="${esc(i.id)}">${esc(i.title)} ${scBadge(itemScore(i),"sm")}</button>`).join(" ");
  const miss=rated.length-have.length;
  return head+`<table class="ctbl"><thead><tr><th></th><th>Проектов</th><th>Вместе</th>${R.map(n=>`<th>${esc(n)}</th>`).join("")}</tr></thead><tbody>
    ${row("🏆 Оскароносные",g.win)}${row("🎖 Номинанты без побед",g.nom)}${row("Без Оскара",g.none)}${row("Все",all)}</tbody></table>
    ${lines.length?`<ul class="osclines">${lines.join("")}</ul>`:`<p class="dim" style="font-size:12.5px">Для выводов нужно хотя бы по 3 проекта с Оскаром и без него.</p>`}
    ${below.length?`<p style="margin:10px 0 4px"><span class="dim">Оскароносные, но вам не зашли:</span> ${chips(below)}</p>`:""}
    ${above.length?`<p style="margin:6px 0 0"><span class="dim">Без Оскара, но вы их любите:</span> ${chips(above)}</p>`:""}
    ${miss?`<p class="dim" style="font-size:12.5px;margin:10px 0 0">Данные о премиях есть у ${have.length} из ${rated.length}. ${FINS.run&&FINS.kind==="awards"?"":`<button class="lnk2" data-finload="awards">Догрузить</button>`}</p>${FINS.run&&FINS.kind==="awards"?finBannerHTML("awards"):""}`:""}</div>`;
}
function oscListHTML(){
  const head=`<div class="panel"><h3>📋 Лучший фильм: все победители</h3>`;
  if(!apiKey("tmdb"))return head+`<p class="dim">Нужен ключ TMDB (вкладка «Данные»).</p></div>`;
  if(OSC.run||OSC.items.size<OSC_BP.length&&!OSC.fail)return head+`<div class="finban" data-oscprog>Подбираю фильмы в TMDB… <span class="fp">${OSC.done} из ${OSC.total||OSC_BP.length}</span><div class="bar"><i style="width:${Math.round(OSC.done/(OSC.total||OSC_BP.length)*100)}%"></i></div></div></div>`;
  const ix=catIndex(),F=UI.oscF||"new",dir=UI.oscDir==="asc"?"asc":"desc";
  const all=OSC_BP.map(([y,t])=>({y,t,x:OSC.items.get(y)||null})).map(e=>Object.assign(e,{st:e.x?catState(e.x,ix):null}));
  const seen=all.filter(e=>e.st&&e.st.status==="watched"),found=all.filter(e=>e.x);
  let vis=found.filter(e=>F==="all"||(F==="seen"?e.st&&e.st.status==="watched":!(e.st&&e.st.status==="watched")));
  vis.sort((a,b)=>dir==="asc"?a.y-b.y:b.y-a.y);
  const lost=all.filter(e=>!e.x);
  const pct=Math.round(seen.length/OSC_BP.length*100);
  return head+`<p class="muted" style="margin:0 0 8px">Смотрели <b>${seen.length}</b> из ${OSC_BP.length} <span class="dim">(${pct}%)</span> · осталось <b>${OSC_BP.length-seen.length}</b></p>
    <div class="prog" style="margin:0 0 12px"><i style="width:${pct}%"></i></div>
    <div class="toolbar"><div class="chips" data-ui="oscF">${chipHTML("new","Ещё не смотрели",F==="new",found.length-seen.length)}${chipHTML("seen","Смотрели",F==="seen",seen.length)}${chipHTML("all","Все",F==="all",found.length)}</div>
      <div class="seg" data-ui="oscDir"><button data-v="desc" class="${dir==="desc"?"on":""}">Новые сверху</button><button data-v="asc" class="${dir==="asc"?"on":""}">Старые сверху</button></div></div>
    ${vis.length?`<div class="ccgrid">${vis.map(e=>{e.x.ch="Лучший фильм · "+e.y;return catCard(e.x,e.st,{noHide:true})}).join("")}</div>`:`<div class="empty">${F==="new"?"Все победители уже просмотрены 🎉":"Здесь пока пусто."}</div>`}
    ${lost.length?`<p class="dim" style="font-size:12.5px;margin:12px 0 0">Не нашлись в TMDB: ${lost.map(e=>esc(e.t)+" ("+e.y+")").join(", ")}.</p>`:""}
    ${OSC.fail?`<p class="rnote" style="margin-top:8px">⚠ Не удалось подобрать ${OSC.fail} ${plural(OSC.fail,"фильм","фильма","фильмов")} — откройте вкладку ещё раз.</p>`:""}</div>`;
}
function vOscar(){
  setTimeout(()=>{oscResolve();finKick("awards")},0);
  return `<div class="ptitle"><div><h1>Оскар</h1><p>Что из «Оскаров» вы уже смотрели и как ваши оценки соотносятся с Академией</p></div></div>${oscStatsHTML()}${oscListHTML()}`;
}

/* ============ VIEW: викторина ============ */
const QZ_KINDS=[["poster","🖼 По постеру","Угадай фильм по постеру"],["frame","🎞 По кадру","Угадай проект по кадру"],["plot","📝 По описанию","Угадай по описанию сюжета"],["year","📅 Год выхода","В каком году вышел проект?"],["genre","🏷 Жанр","Какой жанр у этого проекта?"],["duel","⚖️ Кто оценил выше","Кто из вас поставил оценку выше?"],["cast","🎭 Кто снимался","Кто из актёров снимался в проекте?"],["role","🎤 Кого играл","Кого играл(а) актёр в проекте?"],["actorfilm","🎬 Где ещё снимался","В каком проекте снимался(ась) актёр?"],["actorbio","🎂 Год рождения","В каком году родился(ась) актёр?"],["common","🤝 Кто общий","Кто снимался сразу в двух ваших проектах?"],["odd","🧩 Кто лишний","В каком из проектов актёр не снимался?"],["favact","🌟 Любимый актёр","Вопросы про одного из любимых актёров"],["money","💰 Деньги","Бюджет и кассовые сборы"],["award","🏆 Оскар","Кто и что получил «Оскар»"]];
const QZ_NEEDKEY=new Set(["frame","cast","role","actorfilm","actorbio","common","odd","favact","money","award"]);
/* особые режимы: блиц и «до ошибки» каждый проходит свой забег, «работа над ошибками» идёт по заранее собранному списку */
const QZ_RUNS=[["blitz","⏱ Блиц","60 секунд на человека, ошибка отнимает 3 секунды",["poster","year","genre","duel"]],["surv","🔥 До первой ошибки","Вопросы любого типа, пока отвечаете верно",QZ_KINDS.map(k=>k[0]).filter(k=>k!=="favact")],["miss","🧩 Работа над ошибками","Только то, на чём вы ошиблись и ещё не исправились",[]]];
const QZ_BLITZ=60000,QZ_HINTS=3,QZ_CUT=40,QZ_TIP=30;
/* готовые режимы стартового экрана */
const QZ_MODES=[["img","🖼 Картинки","Постер открывается постепенно, кадры из проектов",["poster","frame"]],["fact","📝 Сюжет и факты","Описание, год выхода, жанр",["plot","year","genre"]],["duel","⚖️ Чья оценка выше","Насколько вы знаете вкусы друг друга",["duel"]],["act","🎭 Актёры","Кто снимался, кого играл, кто лишний",["cast","role","actorfilm","actorbio","common","odd"]],["fav","🌟 Любимые актёры","Только про тех, кого вы отметили",["favact"]],["cash","💰 Деньги и «Оскар»","Бюджеты, сборы и награды",["money","award"]]];
/* постер в вопросе размыт и проясняется каждые 3 секунды: чем раньше ответ, тем больше очков */
const QZ_BLUR=[14,10,7.2,5.2,3.8],QZ_STEP=3000;
const qzIsRun=()=>QZ.preset==="blitz"||QZ.preset==="surv";
const qzMode=()=>QZ.preset?[...QZ_RUNS,...QZ_MODES].find(m=>m[0]===QZ.preset):null;
const qzStage=()=>QZ.preset==="blitz"?3:Math.min(QZ_BLUR.length-1,Math.floor(QZ.el/QZ_STEP));
/* время на ответ; на чтение описания даём на 10 секунд больше. 0 — без таймера */
const qzLim=()=>{const t=UI.qzTimer===undefined?30:+UI.qzTimer||0;return QZ.preset==="blitz"||!t?0:(t+(QZ.q&&QZ.q.text?10:0))*1000};
/* из чего складываются очки за верный ответ */
function qzCalc(){
  const q=QZ.q;if(!q)return{sum:0};const base=q.blur&&QZ.preset!=="blitz"?100-10*qzStage():100,cost=(QZ.cut?QZ_CUT:0)+(QZ.tip?QZ_TIP:0),lim=qzLim();
  const speed=lim&&!q.blur?Math.round(Math.max(0,1-QZ.el/lim)*10)*5:0,run=qzRun(qzPlayer())+1,streak=run>2?Math.min(50,(run-2)*10):0;
  return{sum:Math.max(20,base-cost)+speed+streak,speed,streak};
}
const qzPts=()=>qzCalc().sum;
/* часы викторины: стоят, пока вкладка скрыта, открыто окно или грузится картинка */
{let last=Date.now();setInterval(()=>{
  const now=Date.now(),dt=Math.min(500,now-last);last=now;
  if(UI.tab!=="quiz"||UI.qzSub==="stats"||QZ.state!=="q"||QZ.ans||document.hidden||document.querySelector("dialog[open]"))return;
  if(QZ.preset==="blitz"){QZ.left-=dt;if(QZ.left<=0){qzTurnEnd();return}}
  else if(QZ.q.img&&!QZ.ready){QZ.wait+=dt;if(QZ.wait<5000)return;QZ.ready=true}
  QZ.el+=dt;const lim=qzLim();if(lim&&QZ.el>=lim){qzAnswer(-1);return}
  qzLive()},200)}
function qzLive(){
  const b=document.querySelector(".qz-img.blur"),p=document.getElementById("qzPts"),t=document.querySelector(".qz-time");
  if(b)b.style.setProperty("--bl",QZ_BLUR[qzStage()]);if(p)p.textContent=qzPts();
  if(t){const[a,all]=qzClock();t.classList.toggle("low",a<=(all>30000?10000:5000));t.firstElementChild.style.transform=`scaleX(${Math.max(0,a/all).toFixed(3)})`;t.lastElementChild.textContent=Math.ceil(a/1000)}
}
/* сколько осталось и сколько было, мс */
const qzClock=()=>QZ.preset==="blitz"?[Math.max(0,QZ.left),QZ_BLITZ]:[Math.max(0,qzLim()-QZ.el),qzLim()];
/* неисправленные ошибки: последний ответ этого человека на этот вопрос был неверным */
const QZ_FORCE=["poster","frame","plot","year","genre","duel","cast","role","actorfilm","actorbio"];
function qzMistakes(n){
  const m=new Map();for(const e of(DB.quizLog||[]).slice().sort((a,b)=>a.t-b.t))if(e.w===n)m.set(e.i+"|"+e.k,e);
  return [...m.values()].filter(e=>{if(e.ok)return false;const it=itemById(e.i);return it&&it.status==="watched"}).reverse();
}
const qzPlayers=()=>DB.raters.includes(UI.qzWho)?[UI.qzWho]:DB.raters.slice();
/* рекорд забега: считаем по журналу, поэтому он сам синхронизируется; skip — текущий забег */
function qzRecord(n,m,skip){
  const c={};for(const e of DB.quizLog||[])if(e.w===n&&e.m===m&&e.r&&e.r!==skip&&e.ok)c[e.r]=(c[e.r]||0)+1;
  return Math.max(0,...Object.values(c));
}
const QZ={preset:null,el:0,left:0,wait:0,ready:false,tok:0,turn:[],pi:0,plan:[],runs:{},hints:{},cut:null,tip:false,force:null,state:"idle",q:null,res:[],used:new Set(),n:10,bd:{},kinds:[],err:""};
const qzShuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const qzPick=a=>a[Math.floor(Math.random()*a.length)];
/* категории контента: какие типы записей в какую группу попадают */
const QZ_CATS=[["film","🎬 Фильмы",["Фильм"]],["cartoon","🧸 Мультфильмы",["Мультфильм","Мультсериал"]],["anime","🌸 Аниме",["Аниме"]],["series","📺 Сериалы",["Сериал"]],["dorama","🍜 Дорамы",["Дорама"]],["game","🎮 Игры",["Игра"]],["other","📦 Прочее",[]]];
const qzCatOf=ty=>{const c=QZ_CATS.find(c=>c[2].includes(ty));return c?c[0]:"other"};
const qzAllWatched=()=>DB.items.filter(i=>i.status==="watched"&&i.title);
const qzCatsOn=()=>new Set(Array.isArray(UI.qzCats)?UI.qzCats:QZ_CATS.map(c=>c[0]).filter(k=>k!=="game"));
const qzPool=()=>{const on=qzCatsOn();return qzAllWatched().filter(i=>on.has(qzCatOf(i.type)))};
const qzHasImg=i=>typeof i.poster==="string"&&i.poster.length>8;
function qzPlayer(){
  const R=DB.raters;
  if(QZ.state!=="idle"&&qzIsRun()&&QZ.turn.length)return QZ.turn[Math.min(QZ.pi,QZ.turn.length-1)];
  if(QZ.state!=="idle"&&QZ.preset==="miss"&&QZ.plan.length)return QZ.plan[Math.min(QZ.res.length,QZ.plan.length-1)].w;
  if(UI.qzWho&&UI.qzWho!=="turn"&&R.includes(UI.qzWho))return UI.qzWho;
  return R[QZ.res.length%R.length];
}
function qzKinds(){
  const md=qzMode();
  if(md)return md[3].filter(qzKindOk);
  if(UI.qzActor&&favFind(UI.qzActor)&&apiKey("tmdb"))return["favact"];   /* раунд про одного актёра */
  const on=Array.isArray(UI.qzTypes)?UI.qzTypes:QZ_KINDS.map(k=>k[0]);
  return QZ_KINDS.map(k=>k[0]).filter(k=>on.includes(k)&&qzKindOk(k));
}
const qzKindOk=k=>(!QZ_NEEDKEY.has(k)||!!apiKey("tmdb"))&&(k!=="duel"||DB.raters.length>=2)&&(k!=="favact"||favList().length>0);
/* близкие жанры не ставим в один вопрос: «Боевик» и «Экшен», «Комедия» и «Чёрная комедия» */
const QZ_GSYN=[["боев","экше","экшн"],["коме","коми"],["анима","мульт"],["фанта","фэнте"],["ужас","хорро"],["детск","семей"],["крими","гангс","нуар"],["докум","биогр","истор"],["любов","роман","мелод"],["музык","мюзик"]];
const qzGStems=g=>{const s=new Set();for(const w of String(g).toLowerCase().replace(/ё/g,"е").replace(/траги(?=ком)/,"").split(/[^а-яa-z]+/)){if(w.length<4)continue;const k=QZ_GSYN.findIndex(L=>L.some(x=>w.startsWith(x)));s.add(k<0?w.slice(0,5):"#"+k)}return s};
const qzGNear=(a,b)=>{const B=qzGStems(b);return [...qzGStems(a)].some(x=>B.has(x))};
/* варианты ответа: похожие по типу записи в приоритете */
function qzOthers(it,pool,n){
  const used=new Set([normT(it.title)]),out=[];
  const cand=qzShuf(pool.filter(x=>x.id!==it.id&&x.type===it.type)).concat(qzShuf(pool.filter(x=>x.id!==it.id&&x.type!==it.type)));
  for(const x of cand){const k=normT(x.title);if(used.has(k))continue;used.add(k);out.push(x);if(out.length>=n)break}
  return out;
}
const qzTitleOpts=(it,pool)=>{const o=qzOthers(it,pool,3);if(o.length<3)return null;return qzShuf([it,...o]).map(x=>({label:x.title,ok:x.id===it.id}))};
function qzMask(it){
  let s=String(it.synopsis||"").replace(/\s+/g," ").trim();
  const names=[it.title,it.ext&&it.ext.en].filter(Boolean);
  for(const n of names){s=s.replace(new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"gi"),"▮▮▮")}
  if(s.length>340){s=s.slice(0,340);const i=Math.max(s.lastIndexOf(". "),s.lastIndexOf(" "));s=s.slice(0,i>200?i:340)+"…"}
  return s;
}
async function qzBackdrop(it){
  if(QZ.bd[it.id]!==undefined)return QZ.bd[it.id];
  let url=null;
  try{
    const r=await tmdbGet(`/${it.tmdb.type}/${it.tmdb.id}/images`,{include_image_language:"null"});
    const b=(r.backdrops||[]).filter(x=>!x.iso_639_1);
    if(b.length)url=tmdbImg(qzPick(b.slice(0,12)).file_path,"w780");
  }catch(e){logErr("Викторина: кадр",e,1)}
  QZ.bd[it.id]=url;return url;
}
/* ---- вопросы про актёров: общие помощники ---- */
const qzCastOf=async it=>{try{return(await castGet(it,0))||[]}catch(e){logErr("Викторина: состав",e,1);return[]}};
const qzKeyOf=i=>i.tmdb.type+":"+i.tmdb.id;
/* форма по полу из TMDB: 1 — женский, 2 — мужской, иначе пишем «(а)» */
const qzG=(g,f,m,b)=>g===1?f:g===2?m:b;
/* актёры «для обмана»: из составов других ваших проектов, не снимавшиеся в этом */
async function qzDecoyActors(it,pool,have,n){
  const same=qzShuf(pool.filter(x=>x.id!==it.id&&x.tmdb&&x.tmdb.id&&x.type===it.type)),other=qzShuf(pool.filter(x=>x.id!==it.id&&x.tmdb&&x.tmdb.id&&x.type!==it.type));
  const got=new Map();let net=0;
  for(const x of same.concat(other)){
    if(got.size>=n*3)break;
    let L=null;const c=await cacheGet(castKey(x.tmdb.type,x.tmdb.id,0),CAST_TTL);
    if(c)L=c.list;else if(net<3){net++;try{L=await castGet(x,0)}catch(e){L=null}}
    if(!L)continue;
    for(const a of L.filter(a=>a.o<10&&a.k!==0&&!have.has(a.i)))if(!got.has(a.i))got.set(a.i,a);
  }
  return qzShuf([...got.values()]).slice(0,n);
}
/* составы нескольких проектов из кэша (плюс немного из сети), чтобы строить вопросы «общий» и «лишний» */
async function qzWarmCasts(pool,net){
  try{await acWarm()}catch(_){}
  let n=0;
  for(const it of qzShuf(pool.filter(i=>i.tmdb&&i.tmdb.id&&!ACS.casts.has(i.id)))){
    if(n>=net)break;n++;
    try{const l=await castGet(it,0);ACS.casts.set(it.id,l||[])}catch(_){}
  }
}
const qzTop=(it,n)=>(ACS.casts.get(it.id)||[]).filter(a=>a.k&&a.o<n);
async function qzCommon(base,pool){
  await qzWarmCasts(pool,6);
  const P=pool.filter(i=>i.tmdb&&i.tmdb.id&&ACS.casts.has(i.id));if(P.length<2)return null;
  const by=new Map();
  for(const it of P)for(const a of qzTop(it,10)){let e=by.get(a.i);if(!e){e={a,its:[]};by.set(a.i,e)}e.its.push(it)}
  const c=qzShuf([...by.values()].filter(e=>e.its.length>=2));
  for(const e of c.slice(0,6)){
    const [A,B]=qzShuf(e.its).slice(0,2),ia=new Set((ACS.casts.get(A.id)||[]).map(a=>a.i)),ib=new Set((ACS.casts.get(B.id)||[]).map(a=>a.i));
    const dec=qzShuf([...qzTop(A,10).filter(a=>!ib.has(a.i)),...qzTop(B,10).filter(a=>!ia.has(a.i))]);
    const uniq=[];for(const a of dec)if(!uniq.some(u=>u.i===a.i))uniq.push(a);
    if(uniq.length<3)continue;
    const right=e.a;
    return{...base,it:A,prompt:`Кто из актёров снимался и в «${A.title}», и в «${B.title}»?`,img:qzHasImg(A)?A.poster:null,small:true,
      opts:qzShuf([right,...uniq.slice(0,3)]).map(a=>({label:a.n,ok:a.i===right.i})),
      revImg:right.p?tmdbImg(right.p,"w185"):null,revTitle:`${right.n} — в обоих проектах`,revSub:`«${A.title}» и «${B.title}»`};
  }
  return null;
}
async function qzOdd(base,pool){
  await qzWarmCasts(pool,6);
  const P=pool.filter(i=>i.tmdb&&i.tmdb.id&&ACS.casts.has(i.id));if(P.length<4)return null;
  const by=new Map();
  for(const it of P)for(const a of qzTop(it,12)){let e=by.get(a.i);if(!e){e={a,its:[]};by.set(a.i,e)}e.its.push(it)}
  for(const e of qzShuf([...by.values()].filter(e=>e.its.length>=3)).slice(0,6)){
    const three=qzShuf(e.its).slice(0,3),odd=qzShuf(P.filter(i=>!e.its.includes(i)&&!(ACS.casts.get(i.id)||[]).some(a=>a.i===e.a.i)&&!three.some(t=>normT(t.title)===normT(i.title))))[0];
    if(!odd)continue;
    const a=e.a;
    return{...base,it:odd,prompt:`В каком из этих проектов НЕ ${qzG(a.g,"снималась","снимался","снимался(ась)")} ${a.n}?`,img:a.p?tmdbImg(a.p,"w342"):null,small:true,
      opts:qzShuf([...three,odd]).map(x=>({label:x.title,ok:x===odd})),
      revImg:a.p?tmdbImg(a.p,"w185"):null,revTitle:`${a.n} — не в «${odd.title}»`,revSub:qzG(a.g,"Снималась в: ","Снимался в: ","Снимался(ась) в: ")+three.map(x=>x.title).join(", ")};
  }
  return null;
}
/* деньги: что собрало больше всех / сколько стоило */
const qzRoundBudget=n=>{const st=n>=1e8?5e6:n>=2e7?1e6:5e5;return Math.max(st,Math.round(n/st)*st)};
async function qzMoney(base,pool){
  const T=qzShuf(pool.filter(i=>i.tmdb&&i.tmdb.type==="movie"&&i.tmdb.id)).slice(0,10);
  if(T.length<4)return null;
  const R=await Promise.allSettled(T.map(i=>metaGet(castRef(i))));
  const M=T.map((it,k)=>({it,m:R[k].status==="fulfilled"?R[k].value:null})).filter(x=>x.m);
  for(const sub of qzShuf(["top","budget"])){
    if(sub==="top"){
      const L=M.filter(x=>x.m.r);if(L.length<4)continue;
      const four=L.slice(0,4).sort((a,b)=>b.m.r-a.m.r);
      if(four[0].m.r<four[1].m.r*1.15)continue;
      const w=four[0];
      return{...base,it:w.it,prompt:"Какой из этих проектов собрал в прокате больше всех?",
        opts:qzShuf(four).map(x=>({label:x.it.title,ok:x===w})),
        revImg:qzHasImg(w.it)?w.it.poster:null,revTitle:`«${w.it.title}» — ${fmtMoney(w.m.r)}`,
        revSub:four.filter(x=>x!==w).map(x=>`«${x.it.title}» ${fmtMoney(x.m.r)}`).join(" · ")};
    }
    const B=M.filter(x=>x.m.b&&x.m.b>=1e6);if(!B.length)continue;
    const x=qzPick(B),b=qzRoundBudget(x.m.b),seen=new Set([fmtMoney(b)]),vals=[{v:b,ok:true}];
    for(const f of qzShuf([.4,.55,.7,1.5,1.9,2.6,3.5])){
      const v=qzRoundBudget(b*f),l=fmtMoney(v);
      if(seen.has(l))continue;seen.add(l);vals.push({v,ok:false});
      if(vals.length>=4)break;
    }
    if(vals.length<4)continue;
    return{...base,it:x.it,prompt:`Сколько стоило снять «${x.it.title}»? Бюджет по данным TMDB`,img:qzHasImg(x.it)?x.it.poster:null,small:true,
      opts:vals.sort((p,q)=>p.v-q.v).map(o=>({label:fmtMoney(o.v),ok:o.ok})),
      revImg:qzHasImg(x.it)?x.it.poster:null,revTitle:`«${x.it.title}» — ${fmtMoney(b)}`,revSub:x.m.r?`Сборы: ${fmtMoney(x.m.r)}`:""};
  }
  return null;
}
/* «Оскар»: какой проект или какой актёр из состава получил статуэтку (данные Викиданных) */
const qzOscCats=o=>((o&&o.list)||[]).filter(e=>e.f==="oscar"&&e.win).slice(0,3).map(e=>awShort(e.l)+(e.y?` (${e.y})`:"")).join(" · ");
async function qzAward(base,pool){
  for(const sub of qzShuf(["film","actor"])){
    if(sub==="film"){
      const T=qzShuf(pool.filter(i=>i.tmdb&&i.tmdb.id)).slice(0,12),got=[];
      for(let k=0;k<T.length;k+=3){
        const R=await Promise.allSettled(T.slice(k,k+3).map(awForItem));
        R.forEach((r,j)=>{if(r.status==="fulfilled"&&r.value)got.push({it:T[k+j],S:awSum(r.value).oscar||{w:0,n:0},o:r.value})});
        if(got.some(x=>x.S.w>0)&&got.filter(x=>x.S.n===0).length>=3)break;
      }
      const win=got.filter(x=>x.S.w>0),none=got.filter(x=>x.S.n===0);
      if(!win.length||none.length<3)continue;
      const w=qzPick(win),wr=qzShuf(none).slice(0,3);
      return{...base,it:w.it,prompt:"Какой из ваших проектов получил «Оскар»?",
        opts:qzShuf([w,...wr]).map(x=>({label:x.it.title,ok:x===w})),
        revImg:qzHasImg(w.it)?w.it.poster:null,revTitle:`«${w.it.title}» — ${w.S.w} ${plural(w.S.w,"«Оскар»","«Оскара»","«Оскаров»")}`,revSub:qzOscCats(w.o)};
    }
    await qzWarmCasts(pool,6);
    for(const it of qzShuf(pool.filter(i=>i.tmdb&&i.tmdb.id&&ACS.casts.has(i.id))).slice(0,4)){
      const A=qzTop(it,8);if(A.length<4)continue;
      const got=[];
      for(let k=0;k<A.length;k+=3){
        const R=await Promise.allSettled(A.slice(k,k+3).map(async a=>{const P=await personGet(a.i);return P.wd?await awForPerson(P):{list:[]}}));
        R.forEach((r,j)=>{if(r.status==="fulfilled")got.push({a:A[k+j],S:awSum(r.value).oscar||{w:0,n:0},o:r.value})});
      }
      const win=got.filter(x=>x.S.w>0),none=got.filter(x=>x.S.n===0);
      if(!win.length||none.length<3)continue;
      const w=qzPick(win),wr=qzShuf(none).slice(0,3);
      return{...base,it,prompt:`Кто из актёров «${it.title}» является обладателем «Оскара»?`,img:qzHasImg(it)?it.poster:null,small:true,
        opts:qzShuf([w,...wr]).map(x=>({label:x.a.n,ok:x===w})),
        revImg:w.a.p?tmdbImg(w.a.p,"w185"):null,revTitle:`${w.a.n} — ${w.S.w} ${plural(w.S.w,"«Оскар»","«Оскара»","«Оскаров»")}`,revSub:qzOscCats(w.o)};
    }
  }
  return null;
}
/* раунд про любимого актёра: где снимался, кого играл, год рождения */
async function qzFavAct(base,pool){
  const fa=UI.qzActor&&favFind(UI.qzActor)?favFind(UI.qzActor):qzPick(favList());if(!fa)return null;
  let P;try{P=await personGet(fa.id)}catch(e){return null}
  const ks=new Set(P.cr.map(x=>x.k)),T=pool.filter(x=>x.tmdb&&x.tmdb.id);
  const mine=T.filter(x=>ks.has(qzKeyOf(x))),never=T.filter(x=>!ks.has(qzKeyOf(x)));
  const ph=P.p?tmdbImg(P.p,"w342"):null,g=P.g||0,sn=qzG(g,"снималась","снимался","снимался(ась)");
  const subs=qzShuf(["film","role","bio"]);
  for(const sub of subs){
    if(sub==="film"&&mine.length&&never.length>=3){
      const fr=mine.filter(x=>!QZ.used.has(x.id)),right=qzPick(fr.length?fr:mine);
      const wr=[],used=new Set([normT(right.title)]);
      for(const x of qzShuf(never)){const k=normT(x.title);if(used.has(k))continue;used.add(k);wr.push(x);if(wr.length>=3)break}
      if(wr.length<3)continue;
      return{...base,it:right,prompt:`В каком из ваших проектов ${sn} ${P.n}?`,img:ph,small:true,
        opts:qzShuf([right,...wr]).map(x=>({label:x.title,ok:x.id===right.id})),
        revImg:ph?tmdbImg(P.p,"w185"):null,revTitle:`${P.n} — «${right.title}»`,revSub:`Любимый актёр ${favInit(fa)==="❤"?"вас обоих":"("+favBy(fa).join(", ")+")"}`};
    }
    if(sub==="role"&&mine.length){
      for(const x of qzShuf(mine).slice(0,3)){
        const L=(await qzCastOf(x)).filter(a=>a.c&&a.k!==0&&!SELF_RE.test(a.c)),me=L.find(a=>a.i===fa.id);
        if(!me)continue;
        const others=[];for(const a of L)if(a.i!==fa.id&&!others.includes(a.c)&&normT(a.c)!==normT(me.c))others.push(a.c);
        if(others.length<3)continue;
        return{...base,it:x,prompt:`Кого ${qzG(g,"играла","играл","играл(а)")} ${P.n} в «${x.title}»?`,img:ph,small:true,
          opts:qzShuf([me.c,...qzShuf(others).slice(0,3)]).map(c=>({label:c,ok:c===me.c})),
          revImg:ph?tmdbImg(P.p,"w185"):null,revTitle:`${P.n} — ${me.c}`,revSub:`«${x.title}»${x.year?" · "+x.year:""}`};
      }
    }
    if(sub==="bio"){
      const y=+String(P.bd||"").slice(0,4),cy=new Date().getFullYear();if(!y||y<1900||P.dd)continue;
      const ys=new Set([y]);for(const dd of qzShuf([-12,-9,-7,-5,-4,-3,-2,2,3,4,5,7,9,12])){const v=y+dd;if(v>=1900&&v<=cy-5)ys.add(v);if(ys.size>=4)break}
      if(ys.size<4)continue;
      const it=qzPick(mine.length?mine:T);
      return{...base,it,prompt:`В каком году ${qzG(g,"родилась","родился","родился(ась)")} ${P.n}?`,img:ph,small:true,
        opts:[...ys].sort((p,q)=>p-q).map(v=>({label:String(v),ok:v===y})),
        revImg:ph?tmdbImg(P.p,"w185"):null,revTitle:`${P.n} — ${y} год`,revSub:[P.bd?fmtD(P.bd):"",P.pob].filter(Boolean).join(" · ")};
    }
  }
  return null;
}
async function qzMakeOne(kind,pool){
  const R=DB.raters;
  const fresh=a=>{if(QZ.force)return a.filter(i=>i.id===QZ.force);const f=a.filter(i=>!QZ.used.has(i.id));return f.length?f:a};
  const base={kind,reveal:null};
  if(kind==="poster"){
    const c=fresh(pool.filter(qzHasImg));if(!c.length)return null;const it=qzPick(c),opts=qzTitleOpts(it,pool);if(!opts)return null;
    return{...base,it,prompt:"Что это за проект?",img:it.poster,blur:true,opts};
  }
  if(kind==="frame"){
    const c=fresh(pool.filter(i=>i.tmdb&&i.tmdb.id));
    for(const it of qzShuf(c).slice(0,4)){const url=await qzBackdrop(it);if(!url)continue;const opts=qzTitleOpts(it,pool);if(!opts)continue;
      return{...base,it,prompt:"Угадайте проект по кадру",img:url,wide:true,opts}}
    return null;
  }
  if(kind==="plot"){
    const c=fresh(pool.filter(i=>String(i.synopsis||"").length>=80));if(!c.length)return null;const it=qzPick(c),opts=qzTitleOpts(it,pool);if(!opts)return null;
    return{...base,it,prompt:"Что за проект по описанию?",text:qzMask(it),opts};
  }
  if(kind==="year"){
    const c=fresh(pool.filter(i=>isNum(i.year)));if(!c.length)return null;const it=qzPick(c),cy=new Date().getFullYear()+1;
    const ys=new Set([it.year]);for(const d of qzShuf([-9,-7,-5,-4,-3,-2,-1,1,2,3,4,5,7,9])){const y=it.year+d;if(y>=1900&&y<=cy)ys.add(y);if(ys.size>=4)break}
    if(ys.size<4)return null;
    return{...base,it,prompt:`В каком году вышел «${it.title}»?`,img:qzHasImg(it)?it.poster:null,small:true,opts:[...ys].sort((a,b)=>a-b).map(y=>({label:String(y),ok:y===it.year}))};
  }
  if(kind==="genre"){
    const all=[...new Set(pool.flatMap(i=>i.genres||[]))];
    const c=fresh(pool.filter(i=>(i.genres||[]).length));if(!c.length)return null;const it=qzPick(c);
    const right=qzPick(it.genres),wrong=qzShuf(all.filter(g=>!it.genres.some(x=>x===g||qzGNear(x,g)))).slice(0,3);
    if(wrong.length<3)return null;
    return{...base,it,prompt:`Какой жанр есть у «${it.title}»?`,img:qzHasImg(it)?it.poster:null,small:true,opts:qzShuf([right,...wrong]).map(g=>({label:g,ok:g===right}))};
  }
  if(kind==="duel"){
    const [a,b]=R;
    const c=fresh(pool.filter(i=>{const x=itemScore(i,a),y=itemScore(i,b);return isNum(x)&&isNum(y)&&Math.abs(x-y)>=.3}));if(!c.length)return null;
    const it=qzPick(c),hi=itemScore(it,a)>itemScore(it,b)?a:b;
    return{...base,it,prompt:`Кто из вас поставил «${it.title}» выше?`,img:qzHasImg(it)?it.poster:null,small:true,opts:[a,b].map(n=>({label:n,ok:n===hi})),duel:true};
  }
  if(kind==="cast"){
    for(const it of qzShuf(fresh(pool.filter(i=>i.tmdb&&i.tmdb.id))).slice(0,4)){
      const L=await qzCastOf(it),main=L.filter(a=>a.o<12&&a.k!==0);
      if(!main.length)continue;
      const right=qzPick(main),seenN=new Set([normT(right.n)]);
      const wrong=(await qzDecoyActors(it,pool,new Set(L.map(a=>a.i)),6)).filter(a=>{const k=normT(a.n);if(seenN.has(k))return false;seenN.add(k);return true}).slice(0,3);   /* тёзки правильного ответа и дубли имён не годятся */
      if(wrong.length<3)continue;
      return{...base,it,prompt:`Кто из этих актёров снимался в «${it.title}»?`,img:qzHasImg(it)?it.poster:null,small:true,
        opts:qzShuf([right,...wrong]).map(a=>({label:a.n,ok:a.i===right.i})),
        revImg:right.p?tmdbImg(right.p,"w185"):null,revTitle:`${right.n} — в «${it.title}»`,revSub:right.c?`Роль: ${right.c}`:""};
    }
    return null;
  }
  if(kind==="role"){
    for(const it of qzShuf(fresh(pool.filter(i=>i.tmdb&&i.tmdb.id))).slice(0,4)){
      const L=(await qzCastOf(it)).filter(a=>a.c&&a.o<15&&a.k!==0&&!SELF_RE.test(a.c));
      const uniq=[];for(const a of L)if(!uniq.some(u=>normT(u.c)===normT(a.c)))uniq.push(a);
      if(uniq.length<4)continue;
      const right=qzPick(uniq.slice(0,10)),wrong=qzShuf(uniq.filter(a=>a.i!==right.i)).slice(0,3);
      if(wrong.length<3)continue;
      return{...base,it,prompt:`Кого ${qzG(right.g,"играла","играл","играл(а)")} ${right.n} в «${it.title}»?`,img:right.p?tmdbImg(right.p,"w342"):(qzHasImg(it)?it.poster:null),small:true,
        opts:qzShuf([right,...wrong]).map(a=>({label:a.c,ok:a.i===right.i})),
        revImg:right.p?tmdbImg(right.p,"w185"):null,revTitle:`${right.n} — ${right.c}`,revSub:`«${it.title}»${it.year?" · "+it.year:""}`};
    }
    return null;
  }
  if(kind==="actorfilm"){
    for(const it of qzShuf(fresh(pool.filter(i=>i.tmdb&&i.tmdb.id))).slice(0,4)){
      const L=(await qzCastOf(it)).filter(a=>a.o<8&&a.k!==0);
      for(const a of qzShuf(L).slice(0,2)){
        let P;try{P=await personGet(a.i)}catch(e){continue}
        const ks=new Set(P.cr.map(x=>x.k));
        const never=pool.filter(x=>x.id!==it.id&&x.tmdb&&x.tmdb.id&&!ks.has(qzKeyOf(x)));
        if(never.length<3)continue;
        const others=pool.filter(x=>x.id!==it.id&&x.tmdb&&x.tmdb.id&&ks.has(qzKeyOf(x)));
        const right=others.length?qzPick(others):it;
        const wr=[],used=new Set([normT(right.title)]);
        for(const x of qzShuf(never.filter(x=>x.type===right.type)).concat(qzShuf(never.filter(x=>x.type!==right.type)))){const k=normT(x.title);if(used.has(k))continue;used.add(k);wr.push(x);if(wr.length>=3)break}
        if(wr.length<3)continue;
        const more=P.cr.filter(x=>x.k!==qzKeyOf(it)).slice(0,4).map(x=>x.title);
        return{...base,it,prompt:others.length?`${a.n} ${qzG(a.g,"снималась","снимался","снимался(ась)")} в «${it.title}». В каком ещё из ваших проектов ${qzG(a.g,"она играла","он играл","он(а) играл(а)")}?`:`В каком из этих проектов ${qzG(a.g,"снималась","снимался","снимался(ась)")} ${a.n}?`,
          img:a.p?tmdbImg(a.p,"w342"):(qzHasImg(it)?it.poster:null),small:true,
          opts:qzShuf([right,...wr]).map(x=>({label:x.title,ok:x.id===right.id})),
          revImg:a.p?tmdbImg(a.p,"w185"):null,revTitle:`${a.n} — «${right.title}»`,revSub:more.length?qzG(a.g,"Ещё снималась: ","Ещё снимался: ","Ещё снимался(ась): ")+more.join(", "):""};
      }
    }
    return null;
  }
  if(kind==="common")return qzCommon(base,pool);
  if(kind==="odd")return qzOdd(base,pool);
  if(kind==="favact")return qzFavAct(base,pool);
  if(kind==="money")return qzMoney(base,pool);
  if(kind==="award")return qzAward(base,pool);
  if(kind==="actorbio"){
    const cy=new Date().getFullYear();
    for(const it of qzShuf(fresh(pool.filter(i=>i.tmdb&&i.tmdb.id))).slice(0,4)){
      const L=(await qzCastOf(it)).filter(a=>a.o<8&&a.k!==0);
      for(const a of qzShuf(L).slice(0,3)){
        let P;try{P=await personGet(a.i)}catch(e){continue}
        const y=+String(P.bd||"").slice(0,4);if(!y||y<1900||P.dd)continue;
        const ys=new Set([y]);
        for(const dd of qzShuf([-12,-9,-7,-5,-4,-3,-2,2,3,4,5,7,9,12])){const v=y+dd;if(v>=1900&&v<=cy-5)ys.add(v);if(ys.size>=4)break}
        if(ys.size<4)continue;
        return{...base,it,prompt:`В каком году ${qzG(a.g,"родилась","родился","родился(ась)")} ${a.n}? ${qzG(a.g,"Снималась","Снимался","Снимался(ась)")} в «${it.title}»`,img:a.p?tmdbImg(a.p,"w342"):(qzHasImg(it)?it.poster:null),small:true,
          opts:[...ys].sort((p,q)=>p-q).map(v=>({label:String(v),ok:v===y})),
          revImg:a.p?tmdbImg(a.p,"w185"):null,revTitle:`${a.n} — ${y} год`,revSub:[P.bd?fmtD(P.bd):"",P.pob].filter(Boolean).join(" · ")};
      }
    }
    return null;
  }
  return null;
}
async function qzNextQ(){
  const tok=++QZ.tok;QZ.state="loading";QZ.ans=null;qzPaint();
  let q=null;
  if(QZ.preset==="miss"){
    const pool=qzAllWatched();
    while(!q&&QZ.res.length<QZ.plan.length){
      const e=QZ.plan[QZ.res.length],ks=[...(QZ_FORCE.includes(e.k)&&qzKindOk(e.k)?[e.k]:[]),...qzShuf(["poster","plot","year","genre"])];
      QZ.force=e.i;try{for(const k of ks){q=await qzMakeOne(k,pool);if(q)break}}finally{QZ.force=null}
      if(tok!==QZ.tok)return;
      if(!q){QZ.plan.splice(QZ.res.length,1);QZ.n=QZ.plan.length}   /* про этот проект вопрос больше не составить */
    }
    if(!q){QZ.state=QZ.res.length?"done":"idle";if(!QZ.res.length){QZ.err="Не получилось составить вопросы по старым ошибкам.";QZ.preset=null}qzPaint();return}
  }else{
    const pool=qzPool(),kinds=qzKinds();
    for(let t=0;t<12&&!q;t++){q=await qzMakeOne(qzPick(kinds),pool);if(tok!==QZ.tok)return}
    if(!q)for(const k of kinds){q=await qzMakeOne(k,pool);if(tok!==QZ.tok)return;if(q)break}
    if(!q){QZ.state="idle";QZ.preset=null;QZ.err="Не получилось составить вопрос — отметьте больше типов вопросов или оцените больше проектов.";qzPaint();return}
  }
  QZ.used.add(q.it.id);Object.assign(QZ,{q,state:"q",ans:null,el:0,wait:0,ready:!q.img,cut:null,tip:false});qzPaint();
}
function qzStart(){
  const kinds=qzKinds(),W=qzPlayers();
  if(QZ.preset!=="miss"){
    if(!kinds.length){toast("Отметьте хотя бы один тип вопросов");return}
    if(qzPool().length<6){toast("В выбранных категориях нужно хотя бы 6 просмотренных проектов");return}
  }
  let n=+UI.qzLen||10,plan=[];
  if(QZ.preset==="miss"){
    const M=W.map(w=>qzMistakes(w));for(let k=0;plan.length<n&&M.some(l=>k<l.length);k++)M.forEach((l,i)=>{if(k<l.length&&plan.length<n)plan.push({w:W[i],i:l[k].i,k:l[k].k})});
    if(!plan.length){toast("Ошибок нет — разбирать нечего");QZ.preset=null;QZ.state="idle";qzPaint();return}n=plan.length}
  scrollTo(0,0);Object.assign(QZ,{state:"loading",q:null,ans:null,res:[],used:new Set(),n,plan,err:"",hints:{},turn:qzIsRun()?W:[],pi:0,runs:{}});
  if(qzIsRun()){QZ.tok++;QZ.state="pass";qzPaint();return}
  qzNextQ();
}
/* начать забег текущего игрока */
function qzGo(){QZ.left=QZ_BLITZ;QZ.used=new Set();QZ.runs[qzPlayer()]="r"+Date.now().toString(36);qzNextQ()}
/* забег закончен: ход следующему или итоги */
function qzTurnEnd(){
  QZ.tok++;QZ.ans=null;if(QZ.pi+1<QZ.turn.length){QZ.pi++;QZ.state="pass"}else QZ.state="done";qzPaint();
}
const qzHintsLeft=()=>QZ.preset==="blitz"?0:QZ_HINTS-(QZ.hints[qzPlayer()]||0);
/* подсказки: убрать два неверных варианта или сказать год и жанры; каждая уменьшает очки за вопрос */
const qzCanCut=()=>!QZ.cut&&QZ.q.opts.length===4;
const qzCanTip=()=>!QZ.tip&&["poster","frame","plot"].includes(QZ.q.kind)&&!!(QZ.q.it.year||(QZ.q.it.genres||[]).length);
function qzHint(k){
  if(QZ.state!=="q"||QZ.ans||qzHintsLeft()<1)return;
  if(k==="cut"){if(!qzCanCut())return;QZ.cut=qzShuf(QZ.q.opts.map((o,i)=>o.ok?-1:i).filter(i=>i>=0)).slice(0,2)}
  else{if(!qzCanTip())return;QZ.tip=true}
  const w=qzPlayer();QZ.hints[w]=(QZ.hints[w]||0)+1;qzPaint();
}
/* i = -1 — время вышло */
function qzAnswer(i){
  if(QZ.state!=="q"||QZ.ans)return;
  const q=QZ.q,o=i<0?{ok:false,label:"время вышло"}:q.opts[i];if(!o||QZ.cut&&QZ.cut.includes(i))return;
  const who=qzPlayer(),ok=!!o.ok,c=qzCalc(),pts=ok?c.sum:0,run=qzIsRun()?QZ.runs[who]:"";
  QZ.ans={i,ok,who,pts,late:i<0,add:ok?[c.streak?`серия +${c.streak}`:"",c.speed?`скорость +${c.speed}`:""].filter(Boolean).join(", "):""};
  QZ.res.push({who,ok,pts,kind:q.kind,id:q.it.id,n:q.it.title,p:q.prompt,right:(q.opts.find(x=>x.ok)||{}).label,mine:o.label});
  if(QZ.preset==="blitz"&&!ok)QZ.left-=3000;
  DB.quizLog=Array.isArray(DB.quizLog)?DB.quizLog:[];
  DB.quizLog.push({id:"q"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),t:Date.now(),w:who,k:q.kind,i:q.it.id,n:q.it.title,ok:ok?1:0,p:pts,g:(q.it.genres||[]).slice(0,3),ty:q.it.type,...(run?{m:QZ.preset,r:run}:{})});
  if(DB.quizLog.length>6000)DB.quizLog=DB.quizLog.slice(-6000);
  save();qzPaint();
  if(QZ.preset==="blitz"){const t=QZ.tok;setTimeout(()=>{if(QZ.tok===t&&QZ.state==="q"&&QZ.ans)QZ.left>0?qzNext():qzTurnEnd()},ok?450:1000)}
}
function qzNext(){
  if(QZ.preset==="surv"&&QZ.ans&&!QZ.ans.ok){qzTurnEnd();return}
  if(!qzIsRun()&&QZ.res.length>=QZ.n){QZ.state="done";qzPaint();return}
  qzNextQ();
}
const qzScore=()=>DB.raters.map(n=>{const r=QZ.res.filter(x=>x.who===n);return{n,ok:r.filter(x=>x.ok).length,all:r.length,pts:r.reduce((a,x)=>a+(x.pts||0),0)}});
/* серия верных ответов подряд */
const qzRun=n=>{let c=0;for(const x of QZ.res.filter(x=>x.who===n).reverse()){if(!x.ok)break;c++}return c};
function qzHTML(){
  if(QZ.state==="loading")return `<div class="qz-play">${qzHeadHTML()}<div class="qz-load"><i class="spin"></i> Готовлю вопрос…</div></div>`;
  if(QZ.state==="pass")return qzPassHTML();
  if(QZ.state==="q")return qzQuestionHTML();
  if(QZ.state==="done")return qzDoneHTML();
  return qzIdleHTML();
}
function qzCatChips(){
  const all=qzAllWatched(),on=qzCatsOn(),cnt={};
  for(const i of all){const k=qzCatOf(i.type);cnt[k]=(cnt[k]||0)+1}
  return QZ_CATS.filter(c=>cnt[c[0]]||on.has(c[0])&&c[0]!=="other"&&c[0]!=="game").map(([k,n])=>{const c=cnt[k]||0;return `<button class="chip ${on.has(k)&&c?"on":""}" data-qzc="${k}" ${c?"":"disabled"}>${n} <small>${c}</small></button>`}).join("")
    +`<button class="chip" data-qzc="*" title="Выбрать всё">Все</button>`;
}
function qzActorPickHTML(hasKey){
  const F=favList();if(!hasKey||!F.length)return"";
  const cur=UI.qzActor&&favFind(UI.qzActor)?String(UI.qzActor):"";
  return `<div class="flt" style="margin-top:14px"><label>Тема раунда</label><div class="chips" data-ui="qzActor"><button class="chip ${cur?"":"on"}" data-v="">🎲 Всё подряд</button>${F.map(f=>`<button class="chip fav ${cur===String(f.id)?"on":""}" data-v="${f.id}" title="Весь раунд — про ${esc(f.n)}">${f.p?`<img src="${tmdbImg(f.p,"w92")}" alt="">`:""}${esc(f.n)}</button>`).join("")}</div>${cur?`<p class="dim" style="font-size:12.5px;margin:6px 0 0">Раунд только про этого актёра: где снимался, кого играл, год рождения. Выбранные ниже типы вопросов не учитываются.</p>`:""}</div>`;
}
/* постеры для шапки: выбираем один раз за визит */
function qzFan(){
  if(!QZ.fan||!QZ.fan.every(id=>itemById(id)))QZ.fan=qzShuf(qzAllWatched().filter(qzHasImg)).slice(0,5).map(i=>i.id);
  return QZ.fan.map(id=>`<img src="${esc(itemById(id).poster)}" alt="" onerror="this.remove()">`).join("");
}
/* точность по режиму: «Дима 70% · Женя 60%» */
function qzModeAcc(kinds){
  const K=new Set(kinds),r=DB.raters.map(n=>{const L=(DB.quizLog||[]).filter(e=>e.w===n&&K.has(e.k));return L.length>=3?`${esc(n)} ${pc(L.filter(e=>e.ok).length,L.length)}%`:""}).filter(Boolean);
  return r.join(" · ");
}
function qzIdleHTML(){
  const pool=qzPool(),R=DB.raters,on=new Set(qzKinds()),hasKey=!!apiKey("tmdb"),need=pool.length<6,cur=UI.qzActor&&favFind(UI.qzActor);
  const own=on.size<QZ_KINDS.filter(k=>qzKindOk(k[0])).length;
  const W=qzPlayers(),runs=QZ_RUNS.map(([id,n,d,ks])=>{
    const cnt=id==="miss"?W.map(w=>[w,qzMistakes(w).length]).filter(x=>x[1]):W.map(w=>[w,qzRecord(w,id)]).filter(x=>x[1]),ok=id==="miss"?cnt.length>0:!need&&ks.some(qzKindOk);
    return `<button type="button" class="qz-mode run" data-qzstart="${id}" ${ok?"":"disabled"}><b>${n}</b><span>${d}</span><small>${cnt.length?(id==="miss"?"Осталось: ":"Рекорд: ")+cnt.map(([w,c])=>`${esc(w)} ${c}`).join(" · "):id==="miss"?"ошибок нет":"рекорда ещё нет"}</small></button>`}).join("");
  const modes=QZ_MODES.filter(m=>m[0]!=="duel"||R.length>1).filter(m=>m[0]!=="fav"||favList().length).map(([id,n,d,ks])=>{const ok=ks.some(qzKindOk),a=ok?qzModeAcc(ks):"";return `<button type="button" class="qz-mode" data-qzstart="${id}" ${ok&&!need?"":"disabled"}><b>${n}</b><span>${d}</span><small>${ok?a||"ещё не играли":"нужен ключ TMDB"}</small></button>`}).join("");
  return `<div class="qz-home"><div class="qz-l">
    ${QZ.err?`<p class="rnote">⚠ ${esc(QZ.err)}</p>`:""}
    <section class="qz-hero"><div class="qz-fan" aria-hidden="true">${qzFan()}</div><div class="qz-hb"><h2>${cur?`Раунд про актёра: ${esc(cur.n)}`:own?"Ваш набор вопросов":"Всё подряд"}</h2><p>${need?"Отметьте хотя бы 6 просмотренных проектов":`Вопросы по ${pool.length} просмотренным ${plural(pool.length,"проекту","проектам","проектам")}`}</p>
      <div class="qz-set2"><div><label>Кто играет</label>${segHTML("qzWho",[["turn","По очереди"],...R.map(n=>[n,esc(n)])],R.includes(UI.qzWho)?UI.qzWho:"turn")}</div><div><label>Вопросов</label>${segHTML("qzLen",[["5","5"],["10","10"],["20","20"]],String(UI.qzLen||"10"))}</div><div><label>Время на ответ</label>${segHTML("qzTimer",[["0","Нет"],["30","30 с"],["15","15 с"]],String(UI.qzTimer===undefined?30:UI.qzTimer))}</div></div>
      <button class="btn pri qz-go" data-qzstart="own" ${need?"disabled":""}>▶ Играть</button></div></section>
    <h3 class="qz-hd">Особые режимы</h3><div class="qz-modes runs">${runs}</div>
    <h3 class="qz-hd">Раунд на одну тему</h3><div class="qz-modes">${modes}</div>
    <details class="panel qz-more" data-qzmore ${UI.qzOpen?"open":""}><summary><b>Настроить свой набор</b><span>${cur?`только ${esc(cur.n)}`:`${on.size} ${plural(on.size,"тип","типа","типов")} вопросов · ${pool.length} ${plural(pool.length,"проект","проекта","проектов")}`}</span></summary>
      ${qzActorPickHTML(hasKey)}
      <div class="flt" style="margin-top:14px"><label>Что спрашивать</label><div class="chips">${qzCatChips()}</div></div>
      <div class="flt" style="margin-top:14px"><label>Типы вопросов</label><div class="chips">${QZ_KINDS.map(([k,n])=>`<button class="chip ${on.has(k)?"on":""}" data-qzt="${k}" ${qzKindOk(k)?"":`disabled title="${QZ_NEEDKEY.has(k)&&!hasKey?"нужен ключ TMDB":k==="duel"?"нужны два оценщика":"сначала отметьте любимых актёров"}"`}>${n}</button>`).join("")}</div></div></details>
  </div>${qzSideHTML()}</div>`;
}
document.addEventListener("toggle",e=>{if(e.target.dataset&&e.target.dataset.qzmore!==undefined&&!!UI.qzOpen!==e.target.open){UI.qzOpen=e.target.open;saveUI()}},true);
/* игра — ответы подряд без перерыва больше 20 минут */
function qzGames(){
  const L=(DB.quizLog||[]).slice().sort((a,b)=>a.t-b.t),G=[];
  for(const e of L){let g=G[G.length-1];if(!g||e.t-g.t1>12e5)G.push(g={t0:e.t,t1:e.t,all:0,by:{}});
    g.t1=e.t;g.all++;const o=g.by[e.w]||(g.by[e.w]={all:0,ok:0});o.all++;o.ok+=e.ok?1:0}
  return G.reverse();
}
/* правая колонка на компьютере: счёт, последние игры и ошибки */
function qzSideHTML(){
  const L=DB.quizLog||[],R=DB.raters;
  if(!L.length)return wPhone.matches?"":`<aside class="qz-side"><div class="panel"><h3>Счёт</h3><p class="dim" style="margin:6px 0 0">После первой игры здесь появятся счёт, последние игры и вопросы, на которых вы ошиблись.</p></div></aside>`;
  const S=qzStatsData(),pr=R.map(n=>S[n].all?S[n].ok/S[n].all:-1),mx=Math.max(...pr),lead=pr.filter(x=>x===mx).length===1?pr.indexOf(mx):-1;
  const miss=R.flatMap(n=>qzMistakes(n)).sort((a,b)=>b.t-a.t).slice(0,5);
  return `<aside class="qz-side">
    <div class="panel"><h3>Счёт</h3><div class="qs-row">${R.map((n,i)=>{const s=S[n],p=s.all?pc(s.ok,s.all):0;return `<div class="qs-p"><span class="c${i}">${esc(n)}${i===lead&&R.length>1?` <small>впереди</small>`:""}</span><b>${s.all?p+"%":"—"}</b><div class="qbar c${i}"><i style="width:${p}%"></i></div><small class="dim">${s.ok} из ${s.all} · лучшая серия ${s.best}</small></div>`}).join("")}</div></div>${wPhone.matches?"</aside>":`
    <div class="panel"><h3>Последние игры</h3><div class="qs-g">${qzGames().slice(0,5).map(g=>`<div><span class="dim">${esc(new Date(g.t0).toLocaleDateString("ru-RU",{day:"numeric",month:"short"}).replace(".",""))}</span><span>${g.all} ${plural(g.all,"вопрос","вопроса","вопросов")}</span><span>${R.filter(n=>g.by[n]).map(n=>`${esc(n)} <b>${g.by[n].ok}/${g.by[n].all}</b>`).join(" · ")}</span></div>`).join("")}</div></div>
    ${miss.length?`<div class="panel"><h3>Неисправленные ошибки</h3><div class="qs-m">${miss.map(e=>{const it=itemById(e.i),k=(QZ_KINDS.find(k=>k[0]===e.k)||[])[1]||"";return `<div${it?` data-open="${esc(it.id)}"`:""}><b>${esc(e.n)}</b><small class="dim">${esc(e.w)}${k?" · "+k:""}</small></div>`}).join("")}</div></div>`:""}
  </aside>`}`;
}
/* шапка игры: чей ход, очки, ход раунда */
function qzHeadHTML(){
  const R=DB.raters,sc=qzScore(),rm=qzIsRun(),two=qzPlayers().length>1,who=QZ.ans?QZ.ans.who:qzPlayer(),cur=QZ.res.length-(QZ.ans?1:0);
  return `<header class="qz-h"><div class="qz-ps">${sc.filter(s=>two||s.n===who).map(s=>{const i=R.indexOf(s.n),st=qzRun(s.n);return `<div class="qz-p c${i}${s.n===who?" on":""}"${s.n===who?' aria-current="true"':""}><i>${esc(s.n.slice(0,1))}</i><span><b>${esc(s.n)}</b><small>${st>1&&!rm?`серия ${st}`:s.n===who?(QZ.ans?"ответ":QZ.state==="pass"?"готовится":rm?"играет":"ходит"):rm?(s.all?"закончил ход":"ждёт"):`${s.ok} из ${s.all}`}</small></span><em>${rm?s.ok:s.pts}</em></div>`}).join("")}</div>
    <button class="btn icon ghost" data-qzend title="Закончить раунд" aria-label="Закончить раунд">✕</button></header>
    ${rm?"":`<div class="qz-segs" role="img" aria-label="Вопрос ${Math.min(cur+1,QZ.n)} из ${QZ.n}">${Array.from({length:QZ.n},(_,k)=>{const x=QZ.res[k];return `<i class="${x?(x.ok?"ok":"bad"):k===cur?"cur":""}"></i>`}).join("")}</div>`}${qzTimeHTML()}`;
}
function qzTimeHTML(){
  if(QZ.state!=="q")return"";const[a,all]=qzClock();if(!all)return"";
  return `<div class="qz-time${a<=(all>30000?10000:5000)?" low":""}" role="timer" aria-label="Осталось секунд"><i style="transform:scaleX(${(a/all).toFixed(3)})"></i><b>${Math.ceil(a/1000)}</b></div>`;
}
/* экран перед забегом */
function qzPassHTML(){
  const w=qzPlayer(),m=qzMode(),rec=qzRecord(w,m[0]),prev=QZ.pi?qzScore().find(s=>s.n===QZ.turn[QZ.pi-1]):null,bl=m[0]==="blitz";
  return `<div class="qz-play noimg">${qzHeadHTML()}<div class="qz-pass"><p>${m[1]}</p><h2>${QZ.turn.length>1?(QZ.pi?"Теперь ":"Начинает ")+esc(w):esc(w)+", готовы?"}</h2>
    <p>${bl?"60 секунд. Ошибка отнимает 3 секунды, следующий вопрос появляется сам.":"Играете до первой ошибки. Есть три подсказки на весь забег."}</p>
    <p class="dim">${[prev?`${esc(prev.n)}: ${prev.ok} верно`:"",rec?`рекорд — ${rec}`:""].filter(Boolean).join(" · ")}</p>
    <button class="btn pri qz-go" data-qzgo>▶ Поехали</button></div></div>`;
}
function qzQuestionHTML(){
  const q=QZ.q,a=QZ.ans,it=q.it,i=QZ.res.length-(a?1:0);
  const kindName=(QZ_KINDS.find(k=>k[0]===q.kind)||[])[1]||"";
  /* фон не должен подсказывать: пока нет ответа, берём только то, что уже есть в вопросе */
  const bg=q.wide||q.blur?q.img:a||q.prompt.includes(it.title)?it.poster:"";
  const blur=q.blur&&!a;
  const img=q.img?`<div class="qz-fig"><div class="qz-img${blur?" blur":q.blur?" opened":""}"${blur?` style="--bl:${QZ_BLUR[qzStage()]}"`:""}><img src="${esc(q.img)}" alt="" onload="QZ.ready=true;this.parentNode.style.aspectRatio=Math.max(.6,Math.min(1.9,this.naturalWidth/this.naturalHeight))" onerror="this.closest('.qz-fig').classList.add('bad')"></div></div>`:"";
  const sub=q.duel?DB.raters.map(n=>esc(n)+" — "+f1(itemScore(it,n))).join(" · "):esc(q.revSub!==undefined?q.revSub:[it.year,(it.genres||[]).slice(0,3).join(", ")].filter(Boolean).join(" · "));
  const thumb=q.revImg||(q.img===it.poster?"":it.poster);
  const foot=a?`<div class="qz-rev ${a.ok?"ok":"bad"}" role="status">${thumb?`<img src="${esc(thumb)}" alt="" onerror="this.remove()">`:""}<div><b>${a.ok?`Верно, +${a.pts}`:a.late?"Время вышло":"Не угадали"}</b>${a.add?`<em class="qz-keys">${a.add}</em>`:""}<span>${q.revTitle?esc(q.revTitle):`«${esc(it.title)}»`}</span><small>${sub}</small></div></div>
      ${QZ.preset==="blitz"?"":`<button class="btn pri" data-qznext>${QZ.preset==="surv"?(a.ok?"Дальше":"Закончить"):QZ.res.length>=QZ.n?"Итоги":"Дальше"} →</button>`}`
    :`<div class="qz-hints">${qzHintsLeft()>0?`${qzCanCut()?`<button type="button" class="btn sm" data-qzhint="cut" title="Убрать два неверных варианта">Убрать два <small>−${QZ_CUT}</small></button>`:""}${qzCanTip()?`<button type="button" class="btn sm" data-qzhint="tip" title="Показать год и жанры">Подсказка <small>−${QZ_TIP}</small></button>`:""}${qzCanCut()||qzCanTip()?`<span class="dim qz-keys">осталось ${qzHintsLeft()}</span>`:""}`:""}</div>
      <p class="dim">${QZ.preset==="blitz"?`<span class="qz-keys">Клавиши 1–${q.opts.length}</span>`:`<span class="qz-keys">Верный ответ: </span>+<b id="qzPts">${qzPts()}</b>`}</p>`;
  return `<div class="qz-play${q.wide?" wide":""}${q.img?"":" noimg"}">${bg?`<img class="qz-bg" src="${esc(bg)}" alt="" onerror="this.remove()">`:""}
    ${qzHeadHTML()}
    <div class="qz-st">${img}<div class="qz-main"><div class="qz-kind">${kindName}<span>${qzIsRun()?`вопрос ${QZ.res.filter(x=>x.who===qzPlayer()).length+(a?0:1)}`:`${i+1} из ${QZ.n}`}</span></div><h2>${esc(q.prompt)}</h2>${QZ.tip?`<p class="qz-tip">${esc([it.year,(it.genres||[]).slice(0,3).join(", ")].filter(Boolean).join(" · "))}</p>`:""}${q.text?`<blockquote class="qz-text">${esc(q.text)}</blockquote>`:""}
      <div class="qz-opts">${q.opts.map((o,k)=>{const cut=QZ.cut&&QZ.cut.includes(k),cls=!a?(cut?" cut":""):o.ok?" right":k===a.i?" wrong":" dim";return `<button class="qzo${cls}" data-qzopt="${k}" ${a||cut?"disabled":""}><kbd>${k+1}</kbd><span>${esc(o.label)}</span></button>`}).join("")}</div></div></div>
    <footer class="qz-f">${foot}</footer></div>`;
}
function qzDoneHTML(){
  const sc=qzScore().filter(s=>s.all),rm=qzIsRun(),val=s=>rm?s.ok:s.pts,top=Math.max(0,...sc.map(val)),win=sc.filter(s=>val(s)===top),R=DB.raters;
  const miss=QZ.res.filter(x=>!x.ok),total=QZ.res.length,okN=total-miss.length,best=n=>{let c=0,b=0;for(const x of QZ.res)if(x.who===n){c=x.ok?c+1:0;b=Math.max(b,c)}return b};
  const verdict=sc.length>1?(win.length===1?`🏆 Победа: ${esc(win[0].n)}`:"Ничья"):okN===total?"🏆 Без единой ошибки":rm?`${okN} ${plural(okN,"верный ответ","верных ответа","верных ответов")}`:`${okN} из ${total}`;
  const md=qzMode(),isRec=s=>rm&&s.ok>0&&s.ok>qzRecord(s.n,QZ.preset,QZ.runs[s.n]);
  return `<div class="qz-fin"><section class="qz-hero fin" id="qzShot"><div class="qz-hb"><p>${md?md[1]+" · ":""}${total} ${plural(total,"вопрос","вопроса","вопросов")}, верно ${okN}</p><h2>${verdict}</h2>
    <div class="qz-res">${sc.map(s=>`<div class="qz-rc c${R.indexOf(s.n)}${sc.length>1&&win.length===1&&win[0]===s?" win":""}"><span>${esc(s.n)}</span><b>${val(s)}</b><small>${rm?plural(s.ok,"верный","верных","верных"):plural(s.pts,"очко","очка","очков")}</small><div class="qbar"><i style="width:${s.all?s.ok/s.all*100:0}%"></i></div><small>${rm?`${isRec(s)?"новый рекорд!":`рекорд ${qzRecord(s.n,QZ.preset)}`} · ${s.pts} ${plural(s.pts,"очко","очка","очков")}`:`${s.ok} из ${s.all} верно · лучшая серия ${best(s.n)}`}</small></div>`).join("")}</div></div></section>
    <div class="qz-act"><button class="btn pri" data-qzstart>↻ Сыграть ещё</button><button class="btn" data-qzend>Другой режим</button><button class="btn" data-ui-go="stats">📊 Статистика</button><button class="btn icon" data-shot="#qzShot" data-shot-title="Викторина" title="Скопировать картинкой" aria-label="Скопировать картинкой"><i class="ico ico-cam"></i></button></div>
    ${miss.length?`<h3 class="qz-hd">Разбор ошибок <small class="dim">${miss.length}</small></h3><div class="qz-miss">${miss.map(m=>{const it=itemById(m.id);return `<div${it?` data-open="${esc(it.id)}"`:""}><div class="mini">${it?posterHTML(it,false):""}</div><div><small>${esc(m.p)}</small><b>${esc(m.right)}</b><span>${esc(m.who)}: <s>${esc(m.mine)}</s></span></div></div>`}).join("")}</div>`:""}</div>`;
}
function qzPaint(){const el=document.getElementById("qzBox");if(el)el.innerHTML=qzHTML()}

/* ---- статистика ---- */
function qzStatsData(){
  const L=DB.quizLog||[],R=DB.raters,S={};
  for(const n of R)S[n]={n,all:0,ok:0,kind:{},genre:{},proj:{},type:{},best:0,cur:0,seq:[]};
  for(const e of L.slice().sort((a,b)=>a.t-b.t)){
    const s=S[e.w];if(!s)continue;
    s.all++;s.ok+=e.ok;s.seq.push(e.ok);
    s.cur=e.ok?s.cur+1:0;if(s.cur>s.best)s.best=s.cur;
    const bump=(m,k,extra)=>{const o=m[k]||(m[k]=Object.assign({all:0,ok:0},extra));o.all++;o.ok+=e.ok};
    bump(s.kind,e.k);bump(s.type,e.ty||"—");
    for(const g of e.g||[])bump(s.genre,g);
    bump(s.proj,e.i,{n:e.n});
  }
  return S;
}
const pc=(a,b)=>b?Math.round(a/b*100):null;
function qzCell(o,i){
  if(!o||!o.all)return `<td class="c dim">—</td>`;
  const p=pc(o.ok,o.all);
  return `<td><div class="qcell"><span class="qbar c${i}"><i style="width:${p}%"></i></span><b>${p}%</b><small class="dim">${o.ok}/${o.all}</small></div></td>`;
}
function qzDyn(S){
  const R=DB.raters,W=600,H=150,P=24;
  const lines=R.map((n,i)=>{
    const seq=S[n].seq;if(seq.length<5)return null;
    const win=Math.min(15,seq.length),pts=[];
    for(let k=win-1;k<seq.length;k++){let s=0;for(let j=k-win+1;j<=k;j++)s+=seq[j];pts.push(s/win)}
    return{n,i,pts};
  }).filter(Boolean);
  if(!lines.length)return "";
  const mx=Math.max(...lines.map(l=>l.pts.length));
  const X=k=>P+(mx<=1?0:k/(mx-1))*(W-2*P),Y=v=>H-P-v*(H-2*P);
  return `<svg viewBox="0 0 ${W} ${H}" class="qz-dyn" role="img" aria-label="Динамика точности ответов">
    ${[0,.5,1].map(v=>`<line x1="${P}" x2="${W-P}" y1="${Y(v)}" y2="${Y(v)}" class="gl"/><text x="2" y="${Y(v)+4}" class="gt">${v*100}%</text>`).join("")}
    ${lines.map(l=>`<polyline class="ln c${l.i}" fill="none" points="${l.pts.map((v,k)=>X(k).toFixed(1)+","+Y(v).toFixed(1)).join(" ")}"/>`).join("")}
  </svg><div class="qz-leg">${lines.map(l=>`<span><i class="c${l.i}"></i>${esc(l.n)}</span>`).join("")}<span class="dim">скользящее среднее по 15 ответам</span></div>`;
}
function qzStatsHTML(){
  const L=DB.quizLog||[],R=DB.raters;
  if(!L.length)return `<div class="empty">Статистика появится после первого раунда. Сыграйте — и здесь будет видно, кто лучше знает фильмы, жанры и проекты.</div>`;
  const S=qzStatsData();
  const kpi=`<div class="qz-kpis">${R.map((n,i)=>{const s=S[n];return `<div class="panel qk"><h3 class="c${i}">${esc(n)}</h3><div class="big">${s.all?pc(s.ok,s.all)+"%":"—"}</div><div class="dim">${s.ok} верно из ${s.all}</div><div class="qbar c${i}"><i style="width:${s.all?pc(s.ok,s.all):0}%"></i></div><div class="dim" style="margin-top:8px">Лучшая серия: <b>${s.best}</b> подряд</div>${[["surv","До первой ошибки"],["blitz","Блиц"]].map(([m,t])=>[t,qzRecord(n,m)]).filter(x=>x[1]).map(([t,v])=>`<div class="dim">${t}: рекорд <b>${v}</b></div>`).join("")}</div>`}).join("")}</div>`;
  const kinds=QZ_KINDS.filter(k=>R.some(n=>S[n].kind[k[0]]));
  const kindT=`<div class="panel"><h3>По типам вопросов</h3><div class="tbl-wrap"><table class="t qz-t"><thead><tr><th>Тип</th>${R.map(n=>`<th>${esc(n)}</th>`).join("")}</tr></thead><tbody>${kinds.map(k=>`<tr><td>${k[1]}</td>${R.map((n,i)=>qzCell(S[n].kind[k[0]],i)).join("")}</tr>`).join("")}</tbody></table></div></div>`;
  const catAgg=(n,k)=>Object.entries(S[n].type).reduce((a,[ty,o])=>{if(qzCatOf(ty)===k){a.all+=o.all;a.ok+=o.ok}return a},{all:0,ok:0});
  const cats=QZ_CATS.filter(c=>R.some(n=>catAgg(n,c[0]).all));
  const catT=cats.length?`<div class="panel"><h3>По типам контента</h3><div class="tbl-wrap"><table class="t qz-t"><thead><tr><th>Контент</th>${R.map(n=>`<th>${esc(n)}</th>`).join("")}</tr></thead><tbody>${cats.map(c=>`<tr><td>${c[1]}</td>${R.map((n,i)=>qzCell(catAgg(n,c[0]),i)).join("")}</tr>`).join("")}</tbody></table></div></div>`:"";
  const gset=new Set();R.forEach(n=>Object.keys(S[n].genre).forEach(g=>gset.add(g)));
  const gs=[...gset].map(g=>({g,all:R.reduce((s,n)=>s+(S[n].genre[g]?S[n].genre[g].all:0),0)})).sort((a,b)=>b.all-a.all||cmpRu(a.g,b.g)).slice(0,14);
  const best=R.map(n=>{const a=Object.entries(S[n].genre).filter(([g,o])=>o.all>=3).map(([g,o])=>({g,p:o.ok/o.all})).sort((x,y)=>y.p-x.p);return{n,b:a[0],w:a.length>1?a[a.length-1]:null}});
  const genreT=`<div class="panel"><h3>По жанрам</h3>${best.some(x=>x.b)?`<div class="qz-hl">${best.map((x,i)=>x.b?`<span><b class="c${i}">${esc(x.n)}</b>: сильнее всего — ${esc(x.b.g)} (${Math.round(x.b.p*100)}%)${x.w?`, слабее — ${esc(x.w.g)} (${Math.round(x.w.p*100)}%)`:""}</span>`:"").join("")}</div>`:`<p class="dim" style="margin:0 0 8px">Лучшие и худшие жанры появятся после 3+ ответов на жанр.</p>`}
    <div class="tbl-wrap"><table class="t qz-t"><thead><tr><th>Жанр</th>${R.map(n=>`<th>${esc(n)}</th>`).join("")}</tr></thead><tbody>${gs.map(x=>`<tr><td>${esc(x.g)}</td>${R.map((n,i)=>qzCell(S[n].genre[x.g],i)).join("")}</tr>`).join("")}</tbody></table></div></div>`;
  const pset=new Map();R.forEach(n=>Object.entries(S[n].proj).forEach(([id,o])=>{if(!pset.has(id))pset.set(id,{id,n:o.n,all:0,ok:0});const p=pset.get(id);p.all+=o.all;p.ok+=o.ok}));
  const mode=UI.qzProj||"asked";
  const pl=[...pset.values()].filter(p=>mode==="asked"||p.all>=2).sort((a,b)=>mode==="asked"?b.all-a.all||cmpRu(a.n,b.n):mode==="hard"?(a.ok/a.all)-(b.ok/b.all)||b.all-a.all:(b.ok/b.all)-(a.ok/a.all)||b.all-a.all).slice(0,15);
  const projT=`<div class="panel"><div class="row" style="justify-content:space-between;margin-bottom:8px"><h3 style="margin:0">По проектам</h3>${segHTML("qzProj",[["asked","Чаще спрашивали"],["hard","Самые каверзные"],["easy","Самые лёгкие"]],mode)}</div>
    <div class="tbl-wrap"><table class="t qz-t"><thead><tr><th>Проект</th>${R.map(n=>`<th>${esc(n)}</th>`).join("")}<th>Итого</th></tr></thead><tbody>${pl.map(p=>`<tr><td>${esc(p.n)}</td>${R.map((n,i)=>qzCell(S[n].proj[p.id],i)).join("")}<td class="c"><b>${pc(p.ok,p.all)}%</b> <small class="dim">${p.ok}/${p.all}</small></td></tr>`).join("")}</tbody></table></div></div>`;
  const dyn=qzDyn(S);
  const recent=L.slice(-12).reverse();
  const recT=`<div class="panel"><h3>Последние ответы</h3><div class="qz-recent">${recent.map(e=>`<span class="qr ${e.ok?"ok":"bad"}" title="${esc((QZ_KINDS.find(k=>k[0]===e.k)||[])[1]||"")}">${e.ok?"✓":"✗"} ${esc(e.w)} · ${esc(e.n)}</span>`).join("")}</div></div>`;
  return `${kpi}${dyn?`<div class="panel"><h3>Динамика точности</h3>${dyn}</div>`:""}<div class="qz-grid2">${kindT}${catT}</div>${genreT}${projT}${recT}
    <p style="margin-top:16px"><button class="btn sm ghost danger" data-qzreset>Сбросить статистику викторины</button></p>`;
}
function vQuiz(){
  const sub=UI.qzSub==="stats"?"stats":"play";
  return `<div class="ptitle"><div><h1>Викторина</h1><p>Проверьте, как хорошо вы помните просмотренное</p></div>${segHTML("qzSub",[["play","🎲 Играть"],["stats","📊 Статистика"]],sub)}</div>
  ${sub==="stats"?qzStatsHTML():`<div id="qzBox">${qzHTML()}</div>`}`;
}
/* клавиатура: 1–4 — ответ, Enter — дальше */
document.addEventListener("keydown",e=>{
  if(UI.tab!=="quiz"||UI.qzSub==="stats"||e.ctrlKey||e.metaKey||e.altKey)return;
  if(/INPUT|TEXTAREA|SELECT/.test((e.target.tagName||"")))return;
  if(document.querySelector("dialog[open]"))return;
  if(QZ.state==="pass"&&e.key==="Enter"){qzGo();e.preventDefault();return}
  if(QZ.state==="q"&&!QZ.ans&&/^[1-6]$/.test(e.key)){qzAnswer(+e.key-1);e.preventDefault()}
  else if(QZ.state==="q"&&QZ.ans&&QZ.preset!=="blitz"&&(e.key==="Enter"||e.key==="ArrowRight")){qzNext();e.preventDefault()}
});
document.addEventListener("click",e=>{
  const t=e.target.closest("[data-qzgo],[data-qzhint],[data-qzstart],[data-qzopt],[data-qznext],[data-qzt],[data-qzc],[data-qzend],[data-qzreset],[data-ui-go]");
  if(!t)return;
  e.stopPropagation();e.preventDefault();
  const d=t.dataset;
  if(d.qzstart!==undefined){if(d.qzstart==="own")QZ.preset=null;else if(d.qzstart)QZ.preset=d.qzstart;qzStart();return}
  if(d.qzgo!==undefined){qzGo();return}
  if(d.qzhint){qzHint(d.qzhint);return}
  if(d.qzopt!==undefined){qzAnswer(+d.qzopt);return}
  if(d.qznext!==undefined){qzNext();return}
  if(d.qzc){const cur=qzCatsOn();if(d.qzc==="*"){QZ_CATS.forEach(c=>{if(qzAllWatched().some(i=>qzCatOf(i.type)===c[0]))cur.add(c[0])})}else if(cur.has(d.qzc)){if(cur.size>1)cur.delete(d.qzc)}else cur.add(d.qzc);UI.qzCats=[...cur];saveUI();render();return}
  if(d.qzt){const cur=new Set(Array.isArray(UI.qzTypes)?UI.qzTypes:QZ_KINDS.map(k=>k[0]));if(cur.has(d.qzt))cur.delete(d.qzt);else cur.add(d.qzt);UI.qzTypes=[...cur];saveUI();render();return}
  if(d.qzend!==undefined){QZ.tok++;if(["q","pass","loading"].includes(QZ.state)&&QZ.res.length)QZ.state="done";else{QZ.state="idle";QZ.preset=null}scrollTo(0,0);qzPaint();return}
  if(d.qzreset!==undefined){if(confirm("Удалить всю статистику викторины (у обоих)?")){DB.quizLog=[];save();render()}return}
  if(d.uiGo){UI.qzSub="stats";saveUI();render()}
},true);

/* ============ VIEW: comics ============ */
function catStatus(c){
  const it=c.link?.itemId&&itemById(c.link.itemId);
  if(!it)return{st:"n"};
  if(it.status==="planned")return{st:"p",it};
  if(it.status===PROP)return{st:"q",it};
  if(it.status==="watching"){const s=c.link.season!=null?seasonsRated(it).find(s=>s.n===c.link.season):null;
    if(!s||!hasRatings(s.ratings)){if(c.link.season==null&&(hasRatings(it.ratings)||seasonsRated(it).length)){}else return{st:"c",it}}}
  if(c.link.season!=null){const s=seasonsRated(it).find(s=>s.n===c.link.season);if(!s||!hasRatings(s.ratings))return{st:"p",it};
    const per={};DB.raters.forEach(n=>per[n]=personScore(s.ratings[n]));return{st:"w",it,score:overallOf(s.ratings),per}}
  const per={};DB.raters.forEach(n=>per[n]=itemScore(it,n));return{st:"w",it,score:itemScore(it),per};
}
function comicsSections(){
  if(UI.uni==="dc")return[{id:"DC",n:"DC",c:"#0476f2",fr:"DC",rows:DB.catalog.filter(c=>c.franchise==="DC")}];
  const mcu=DB.catalog.filter(c=>c.franchise==="MCU");
  return [...PHASES.map(p=>({id:"P"+p.id,n:p.n,c:p.c,fr:"MCU",phase:p,rows:mcu.filter(c=>p.f(c.num))})),
    {id:"CLASSIC",n:"Классика",c:"#c8a46b",fr:"CLASSIC",rows:DB.catalog.filter(c=>c.franchise==="CLASSIC")},
    {id:"XMEN",n:"Люди Икс",c:"#f6c445",fr:"XMEN",rows:DB.catalog.filter(c=>c.franchise==="XMEN")}];
}
/* --- постеры для позиций без записи в нашем списке ---
   Ищем в TMDB по названию и году, держим в кэше браузера (в общую базу не пишем). Не уверены — остаётся заглушка. */
const CPO={m:null,run:false};
const cpoKey=c=>normT(c.title)+"|"+(c.year||"");
const cpoGet=c=>{const x=CPO.m&&CPO.m[c.id];return x&&x.h===cpoKey(c)?x:null};
const comicPoster=(c,x)=>{const P=x.it&&segIt(x.it,c.link&&c.link.season),own=P&&P.poster,p=!own&&cpoGet(c);
  return own?posterHTML(P,false):posterHTML({title:c.title,poster:p&&p.p?tmdbImg(p.p,"w342"):""},false)};
async function cpoFind(c){
  const name=c.title.replace(/\s*\(\d+ сезон\)\s*$/i,""),later=name!==c.title,q=normT(name),y=+c.year||0;
  const r=await tmdbGet("/search/multi",{query:name,language:"ru-RU",include_adult:"false"});
  const L=(r.results||[]).filter(x=>x.poster_path&&(x.media_type==="movie"||x.media_type==="tv")).map(x=>({p:x.poster_path,t:normT(x.title||x.name),o:normT(x.original_title||x.original_name),y:+String(x.release_date||x.first_air_date||"").slice(0,4),tv:x.media_type==="tv",v:x.vote_count||0}));
  const near=x=>!y||(later?x.tv&&x.y<=y:Math.abs(x.y-y)<=1);
  const same=L.filter(x=>(x.t===q||x.o===q)&&near(x)).sort((a,b)=>b.v-a.v)[0];
  return(same||(!later&&y&&L[0]&&L[0].y===y?L[0]:null)||{p:""}).p;
}
async function cpoLoad(){
  if(CPO.run)return;CPO.run=true;
  try{
    if(!CPO.m){const o=await cacheGet("cpost",Infinity);CPO.m=o&&o.m||{};if(Object.keys(CPO.m).length)cpoPaint()}
    if(!apiKey("tmdb"))return;
    const Q=comicsSections().flatMap(s=>s.rows).filter(c=>{const it=c.link&&c.link.itemId&&itemById(c.link.itemId);if(it&&it.poster)return false;const x=cpoGet(c);return!x||!x.p&&Date.now()-x.at>14*864e5});
    let fail=0,n=0;
    const work=async()=>{for(let c;fail<3&&(c=Q.shift());){try{CPO.m[c.id]={h:cpoKey(c),p:await cpoFind(c),at:Date.now()};n++;cpoPaint(c.id)}catch(e){fail++}}};
    await Promise.all([work(),work(),work()]);
    if(n)cachePut("cpost",{m:CPO.m});
  }finally{CPO.run=false}
}
function cpoPaint(id){
  document.querySelectorAll(id?`[data-cpo="${CSS.escape(id)}"]`:"[data-cpo]").forEach(e=>{const c=DB.catalog.find(q=>q.id===e.dataset.cpo);if(c&&cpoGet(c)&&cpoGet(c).p&&!e.querySelector(".cpi img"))e.querySelector(".cpi").innerHTML=comicPoster(c,catStatus(c))});
}
/* карточка сетки: тот же вид, что в каталоге */
function comicCard(c,no,flat){
  const x=catStatus(c),it=x.it,sn=c.link&&c.link.season,w=x.st==="w",seen=it&&!w?seenList(it):[];
  const go=it?`data-open="${it.id}${sn!=null&&w?":"+sn:""}"`:`data-cedit="${c.id}"`;
  const badge=w?`<span class="ccb w" role="img" title="Просмотрено" aria-label="Просмотрено">✓</span>`:x.st==="p"?`<span class="ccb p">В планах</span>`:x.st==="q"?`<span class="ccb q" title="На согласовании">🤝 Согласуем</span>`:x.st==="c"?`<span class="ccb c">▶ Смотрим</span>`:"";
  const acts=(x.st==="n"?`<button data-cplan="${c.id}">＋ В планы</button><button class="alt" data-ccprop="${c.id}">🤝 На согласование</button>`:"")+(x.st==="q"?`<button data-toplan="${it.id}">＋ В планы</button>`:"")+
    (x.st==="p"||x.st==="q"?`<button class="alt" data-finish="${it.id}"${sn!=null?` data-fseason="${sn}"`:""}>✓ Просмотрено</button>`:"")+`<button class="alt cced" data-cedit="${c.id}" title="Изменить или связать с записью">Изменить</button>`;
  return `<div class="cc cmc ${x.st}"><div class="cp" ${go} data-cpo="${c.id}"><span class="cpi">${comicPoster(c,x)}</span><span class="cr" title="${flat?"Место в списке":"Номер по хронологии"}">${no}</span>${badge}${seen.length?`<span class="ccb sub">👁 ${esc(seen.join(", "))}</span>`:""}<div class="ccact" data-noshot>${acts}</div></div>
    <div class="cbody" ${go}>${w?`<div class="dsr">${duoNum(x.score,x.per)}${duoHTML(x.per)}</div>`:""}<b>${esc(c.title)}</b><span>${c.year||"—"}${sn!=null&&!/сезон/i.test(c.title)?`, ${sn} сезон`:""}</span></div></div>`;
}
function vComics(){
  const grid=UI.cView==="grid";
  const secs=comicsSections();
  const all=secs.flatMap(s=>s.rows);const stAll=all.map(catStatus);const w=stAll.filter(s=>s.st==="w");
  const ord=UI.cOrder==="year"?(a,b)=>(a.year||0)-(b.year||0)||a.num-b.num:(a,b)=>a.num-b.num;
  /* «Подряд»: одна лента без фаз. По году — вся вселенная вперемешку, по хронологии — раздел за разделом; номер — место в ленте */
  const flat=UI.cGroup==="none"&&secs.length>1;
  const show=flat?[{id:"ALL",n:"Все",flat:true,c:"var(--ui)",fr:secs[0].fr,rows:UI.cOrder==="year"?all.slice().sort((a,b)=>(a.year||9999)-(b.year||9999)):secs.flatMap(s=>[...s.rows].sort(ord))}]:secs;
  return `<div class="ptitle"><div><h1>Кинокомиксы</h1><p>Прогресс по вселенным, оценки подтягиваются из списка просмотренного</p></div>
    <div class="row cmsw">${secs.length>1?segHTML("cGroup",[["phase","По фазам"],["none","Подряд"]],flat?"none":"phase"):""}${segHTML("cOrder",[["num","По хронологии"],["year","По дате выхода"]],UI.cOrder)}${segHTML("cView",[["list","Список"],["grid","Сетка"]],grid?"grid":"list")}</div></div>
  <div class="uni" data-ui="uni"><button class="m ${UI.uni==="marvel"?"on":""}" data-v="marvel">MARVEL</button><button class="d ${UI.uni==="dc"?"on":""}" data-v="dc">DC</button></div>
  <div class="kpis">
    <div class="kpi"><span>Просмотрено</span><b>${w.length} <em>из ${all.length}</em></b><div class="prog" style="margin-top:8px"><i style="width:${all.length?w.length/all.length*100:0}%"></i></div></div>
    <div class="kpi"><span>Средняя оценка</span><b>${f2(avg(w.map(s=>s.score)))}</b></div>
    ${DB.raters.map(n=>`<div class="kpi"><span>${esc(n)}</span><b>${f2(avg(w.map(s=>s.per[n])))}</b></div>`).join("")}
    <div class="kpi"><span>В планах</span><b>${stAll.filter(s=>s.st==="p").length}</b></div>
  </div>
  ${flat?`<div class="row cmall" data-noshot><button class="btn sm" data-shot="#cmAll" data-shot-title="Кинокомиксы" title="Копировать картинкой"><i class="ico ico-cam"></i> Картинкой</button><button class="btn sm" data-cnew="${show[0].fr}">＋ Добавить</button></div>`:""}
  ${show.map((s,si)=>{const st=s.rows.map(catStatus);const ww=st.filter(x=>x.st==="w");const pct=s.rows.length?Math.round(ww.length/s.rows.length*100):0;
    const rows=s.flat?s.rows:[...s.rows].sort(ord),num=(c,i)=>s.flat?i+1:c.num;
    return `<div class="cphase"${s.flat?` id="cmAll"`:""} style="--pc:${s.c};animation-delay:${si*30}ms">${s.flat?"":`<div class="hd"><h3><i></i>${esc(s.n)}</h3>
      <div class="st"><span>${ww.length}/${s.rows.length}</span><div class="prog pbar"><i style="width:${pct}%;background:${s.c}"></i></div><span><b>${pct}%</b></span>
        <span>Сред ${scBadge(avg(ww.map(x=>x.score)),"sm")}</span>${DB.raters.map(n=>`<span>${esc(n)} ${scBadge(avg(ww.map(x=>x.per[n])),"sm")}</span>`).join("")}
        <button class="btn sm ghost" data-shot=".cphase" data-noshot title="Копировать картинкой"><i class="ico ico-cam"></i></button><button class="btn sm ghost" data-cnew="${s.fr}" data-phase="${s.phase?s.phase.id:""}" data-noshot>＋</button></div></div>`}
      ${grid&&s.rows.length?`<div class="ccgrid cmgrid">${rows.map((c,i)=>comicCard(c,num(c,i),s.flat)).join("")}</div></div>`:`<div class="crows">${rows.map((c,i)=>{const x=catStatus(c);return `<div class="crow ${x.st==="w"?"w":""}">
        <span class="n">${num(c,i)}</span>
        <span class="cpv" aria-hidden="true" ${x.it?`data-open="${x.it.id}${c.link.season!=null&&x.st==="w"?":"+c.link.season:""}"`:""}>${comicPoster(c,x)}</span>
        <span class="ttl" ${x.it?`data-open="${x.it.id}${c.link.season!=null&&x.st==="w"?":"+c.link.season:""}"`:`data-cedit="${c.id}"`}>${esc(c.title)}${c.link?.season!=null?` <span class="dim">· ${c.link.season} сезон</span>`:""}</span>
        <span class="yr">${c.year||""}</span>
        <span>${x.st==="w"?`<span class="stt w ok" role="img" title="Просмотрено" aria-label="Просмотрено">✓</span>`:x.st==="p"?`<span class="stt p">В планах</span>`:x.st==="q"?`<span class="stt q">🤝 На согласовании</span>`:x.st==="c"?`<span class="stt c">Смотрим</span>`:`<span class="stt n">Не отмечено</span>`}${x.it&&x.st!=="w"&&seenList(x.it).length?` <span class="stt s" title="Уже видел(а)">👁 ${esc(seenList(x.it).join(", "))}</span>`:""}</span>
        <span class="rs">${x.st==="w"?scBadge(x.score,"sm")+DB.raters.map(n=>`<span title="${esc(n)}">${scBadge(x.per[n],"sm")}</span>`).join(""):""}</span>
        <span class="acts">${x.st==="n"?`<button class="btn sm" data-cplan="${c.id}">В планы</button><button class="btn sm" data-ccprop="${c.id}" title="Сначала согласовать: смотрела ли Женя" aria-label="На согласование">🤝</button>`:""}${x.st==="q"?`<button class="btn sm" data-toplan="${x.it.id}" title="В планы">В планы</button>`:""}${x.st==="p"||x.st==="q"?`<button class="btn sm pri" data-finish="${x.it.id}" ${c.link.season!=null?`data-fseason="${c.link.season}"`:""}>✓</button>`:""}<button class="btn sm ghost" data-cedit="${c.id}" title="Изменить / связать" aria-label="Изменить / связать"><i class="ico ico-edit"></i></button></span>
      </div>`}).join("")||`<p class="dim" style="padding:10px 16px;margin:0">Пусто</p>`}</div></div>`}`}).join("")}`;
}

/* ============ VIEW: stats ============ */
function vStats(){
  const W=DB.items.filter(i=>i.status==="watched"||(i.status==="watching"&&(hasRatings(i.ratings)||seasonsRated(i).length)));
  const sc=W.map(i=>itemScore(i)).filter(isNum);
  const mins=W.reduce((s,i)=>s+watchedMinutes(i),0);
  const seasons=W.flatMap(i=>seasonsRated(i));
  const R=DB.raters;
  // by type
  const types=DB.types.filter(t=>W.some(i=>i.type===t));
  const byType=types.map(t=>{const l=W.filter(i=>i.type===t);return{t,n:l.length,avg:avg(l.map(i=>itemScore(i))),per:Object.fromEntries(R.map(r=>[r,avg(l.map(i=>itemScore(i,r)))])),mins:l.reduce((s,i)=>s+watchedMinutes(i),0)}});
  const maxN=Math.max(1,...byType.map(x=>x.n));
  // per rater categories
  const catAvg=(r,k)=>avg(W.map(i=>itemCats(i,r)[k]));
  const rc=P_COL;
  // distribution
  const dist=BUCKETS.map(b=>({n:b.n,v:sc.filter(b.f).length})).reverse();
  const maxD=Math.max(1,...dist.map(x=>x.v));
  // genres
  const gm={};W.forEach(i=>i.genres.forEach(g=>{(gm[g]=gm[g]||[]).push(itemScore(i))}));
  const gl=Object.entries(gm).map(([g,a])=>({g,n:a.length,avg:avg(a)})).sort((a,b)=>b.n-a.n||(b.avg||0)-(a.avg||0)).slice(0,12);
  const maxG=Math.max(1,...gl.map(x=>x.n));
  // disagreements
  const dis=R.length>=2?W.map(i=>({i,a:itemScore(i,R[0]),b:itemScore(i,R[1])})).filter(x=>isNum(x.a)&&isNum(x.b)).map(x=>({...x,d:x.a-x.b})).sort((x,y)=>Math.abs(y.d)-Math.abs(x.d)).slice(0,8):[];
  const agree=R.length>=2?W.filter(i=>isNum(itemScore(i,R[0]))&&isNum(itemScore(i,R[1]))&&Math.abs(itemScore(i,R[0])-itemScore(i,R[1]))<0.05).length:0;
  const ranked=W.filter(i=>isNum(itemScore(i))).sort((a,b)=>itemScore(b)-itemScore(a));
  const lrow=(i,extra)=>`<div class="r" data-open="${i.id}"><div class="mini" style="width:26px;height:38px">${posterHTML(i,false)}</div><span class="x">${esc(i.title)}</span>${extra}</div>`;
  // trend by watch order
  const tr=W.filter(i=>isNum(itemScore(i))&&i.order).sort((a,b)=>a.order-b.order);
  const svg=trendSVG(tr);
  return `<div class="ptitle"><div><h1>Статистика</h1><p>Сериалы учитываются целиком (оценка целиком или среднее по сезонам)</p></div><button class="btn sm" data-shot="#statsKpi" data-shot-title="Лисьи оценки — сводка"><i class="ico ico-cam"></i> Сводка</button></div>
  <div class="kpis" id="statsKpi">
    <div class="kpi"><span>Просмотрено</span><b>${W.length}</b><em>${seasons.length} сезонов оценено</em></div>
    <div class="kpi"><span>Средняя оценка</span><b>${f2(avg(sc))}</b><em>медиана ${f2(median(sc))}</em></div>
    ${R.map((r,ri)=>`<div class="kpi w${ri}"><span>${esc(r)} в среднем</span><b>${f2(avg(W.map(i=>itemScore(i,r))))}</b><em>${W.filter(i=>itemScore(i,r)>=5).length} пятёрок</em></div>`).join("")}
    <div class="kpi"><span>Время просмотра</span><b>${hoursStr(mins)}</b><em>≈ ${Math.round(mins/60/24*10)/10} сут.</em></div>
    <div class="kpi"><span>Смотрим сейчас</span><b>${DB.items.filter(i=>i.status==="watching").length}</b><em>${DB.items.filter(i=>i.status==="watching").map(i=>i.title).slice(0,2).map(esc).join(", ")||"—"}</em></div>
    <div class="kpi"><span>В планах</span><b>${DB.items.filter(i=>i.status==="planned").length}</b><em>≈ ${hoursStr(DB.items.filter(i=>i.status==="planned").reduce((s,i)=>s+(totalMinutes(i)||0),0))}</em></div>
  </div>
  <div class="sgrid">
    <div class="sbox"><button class="btn sm ghost shotbtn" data-shot=".sbox" data-noshot title="Копировать картинкой"><i class="ico ico-cam"></i></button><h3>По типу контента</h3>
      <div style="overflow:auto hidden"><table class="t" style="font-size:13.5px"><thead><tr><th>Тип</th><th class="c">Всего</th><th class="c">Средняя</th>${R.map(r=>`<th class="c">${esc(r)}</th>`).join("")}<th class="c">Время</th></tr></thead><tbody>
      ${byType.map(x=>`<tr style="cursor:default"><td><b>${esc(x.t)}</b><div class="prog" style="margin-top:5px;width:${Math.max(8,x.n/maxN*100)}%"><i style="width:100%"></i></div></td><td class="c">${x.n}</td><td class="c">${scBadge(x.avg,"sm")}</td>${R.map(r=>`<td class="c cv">${f2(x.per[r])}</td>`).join("")}<td class="c dim">${x.mins?hoursStr(x.mins):"—"}</td></tr>`).join("")}
      </tbody></table></div></div>
    <div class="sbox"><button class="btn sm ghost shotbtn" data-shot=".sbox" data-noshot title="Копировать картинкой"><i class="ico ico-cam"></i></button><h3>Категории <span class="lg">${R.map((r,i)=>`<span><i style="background:${rc[i%4]}"></i>${esc(r)}</span>`).join("")}</span></h3>
      ${CATS.map(c=>{const cp=Object.fromEntries(R.map(r=>[r,catAvg(r,c.k)]));return `<div class="dc"><span>${c.n}</span>${duoHTML(cp)}<span class="dv">${R.map((r,i)=>`<b class="wc${i%4}">${f2(cp[r])}</b>`).join("")}</span></div>`}).join("")}
    </div>
    <div class="sbox"><button class="btn sm ghost shotbtn" data-shot=".sbox" data-noshot title="Копировать картинкой"><i class="ico ico-cam"></i></button><h3>Распределение итоговых оценок</h3>
      ${dist.map(x=>`<div class="hb"><span>${x.n}</span><div class="tr"><i style="width:${x.v/maxD*100}%;background:${scoreColor(x.n==="5"?5:x.n==="0–2"?1.2:parseFloat(x.n)+.5)}"></i></div><b>${x.v}</b></div>`).join("")}
      <div class="dsec"><h4>Оценки в порядке просмотра</h4>${svg}</div>
    </div>
    <div class="sbox"><button class="btn sm ghost shotbtn" data-shot=".sbox" data-noshot title="Копировать картинкой"><i class="ico ico-cam"></i></button><h3>Жанры</h3>${gl.length?gl.map(x=>`<div class="hb"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(x.g)}</span><div class="tr"><i style="width:${x.n/maxG*100}%;background:color-mix(in srgb,var(--tx) 70%,transparent)"></i></div><b>${x.n}</b></div>`).join(""):`<p class="dim">Жанры пока не указаны у просмотренного. Их можно добавить в карточке.</p>`}</div>
    <div class="sbox"><button class="btn sm ghost shotbtn" data-shot=".sbox" data-noshot title="Копировать картинкой"><i class="ico ico-cam"></i></button><h3>Лучшее</h3><div class="lst">${ranked.slice(0,8).map(i=>lrow(i,scBadge(itemScore(i),"sm"))).join("")}</div></div>
    <div class="sbox"><button class="btn sm ghost shotbtn" data-shot=".sbox" data-noshot title="Копировать картинкой"><i class="ico ico-cam"></i></button><h3>Худшее</h3><div class="lst">${ranked.slice(-8).reverse().map(i=>lrow(i,scBadge(itemScore(i),"sm"))).join("")}</div></div>
    ${R.length>=2?`<div class="sbox"><button class="btn sm ghost shotbtn" data-shot=".sbox" data-noshot title="Копировать картинкой"><i class="ico ico-cam"></i></button><h3>Самые большие расхождения <span class="dim" style="font-size:12px;font-family:var(--font)">полное совпадение: ${agree}</span></h3><div class="lst">${dis.map(x=>lrow(x.i,`<span class="dim" style="font-size:12px">${esc(R[0])}</span>${scBadge(x.a,"sm")}<span class="dim" style="font-size:12px">${esc(R[1])}</span>${scBadge(x.b,"sm")}`)).join("")||`<p class="dim">Нет данных</p>`}</div></div>`:""}
    ${rewStats()}
    <div class="sbox"><button class="btn sm ghost shotbtn" data-shot=".sbox" data-noshot title="Копировать картинкой"><i class="ico ico-cam"></i></button><h3>Кто строже</h3>${R.map((r,i)=>{const others=R.filter(x=>x!==r);const higher=W.filter(it=>{const a=itemScore(it,r);return isNum(a)&&others.every(o=>{const b=itemScore(it,o);return isNum(b)&&a>b+0.04})}).length;return `<div class="hb"><span>${esc(r)}</span><div class="tr"><i style="width:${W.length?higher/W.length*100:0}%;background:${rc[i%4]}"></i></div><b>${higher}</b></div>`}).join("")}<p class="dim" style="font-size:12.5px;margin:10px 0 0">Сколько раз оценка была выше, чем у остальных</p></div>
    ${timeBox(W)}
    ${logBox()}
  </div>`;
}
/* --- statistics over time: count per period + average score per period (two charts, one axis each) --- */
function itemDate(it){
  if(it.watchedAt){const d=new Date(it.watchedAt);if(!isNaN(d))return d}
  let t=null;for(const e of DB.log||[])if(e.id===it.id&&(!t||e.t<t))t=e.t;
  return t?new Date(t):null;
}
function timeSeries(W,per){
  const pts=W.map(it=>({it,d:itemDate(it)})).filter(x=>x.d);
  if(!pts.length)return {pts,rows:[]};
  const key=d=>per==="year"?String(d.getFullYear()):d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");
  const lo=new Date(Math.min(...pts.map(x=>+x.d))),hi=new Date(Math.max(...pts.map(x=>+x.d)));
  const rows=[];
  if(per==="year"){for(let y=lo.getFullYear();y<=hi.getFullYear();y++)rows.push({k:String(y),l:String(y),full:String(y)})}
  else{let d=new Date(hi.getFullYear(),hi.getMonth()-23,1);if(d<lo)d=new Date(lo.getFullYear(),lo.getMonth(),1);
    for(;d<=hi;d=new Date(d.getFullYear(),d.getMonth()+1,1)){const m=d.getMonth();rows.push({k:key(d),l:MONTHS[m].slice(0,3).toLowerCase()+(m===0||!rows.length?" "+String(d.getFullYear()).slice(2):""),full:MONTHS[m]+" "+d.getFullYear()})}}
  const by=new Map(rows.map(r=>[r.k,Object.assign(r,{items:[]})]));
  pts.forEach(x=>{const r=by.get(key(x.d));if(r)r.items.push(x.it)});
  rows.forEach(r=>{r.n=r.items.length;r.avg=avg(r.items.map(i=>itemScore(i)))});
  return {pts,rows};
}
function timeChartSVG(rows,kind,cw){
  const W=Math.max(280,Math.round(cw||640)),H=kind==="n"?150:130,pl=30,pr=8,pt=10,pb=24,iw=W-pl-pr,ih=H-pt-pb,n=rows.length,step=iw/n;
  const maxN=Math.max(1,...rows.map(r=>r.n)),niceMax=maxN<=4?maxN:Math.ceil(maxN/4)*4;
  const yv=v=>kind==="n"?pt+ih-(v/niceMax)*ih:pt+ih-(v/5)*ih;
  const ticks=kind==="n"?[0,niceMax/2,niceMax].filter((v,i,a)=>a.indexOf(v)===i):[0,1,2,3,4,5];
  const every=Math.max(1,Math.ceil(n/Math.max(2,Math.floor(iw/58))));
  let g=ticks.map(v=>`<line x1="${pl}" x2="${W-pr}" y1="${yv(v)}" y2="${yv(v)}" class="tc-grid"/><text x="${pl-6}" y="${yv(v)+3.5}" class="tc-ax" text-anchor="end">${Number.isInteger(v)?v:v.toFixed(1)}</text>`).join("");
  g+=rows.map((r,i)=>i%every===0?`<text x="${pl+step*i+step/2}" y="${H-6}" class="tc-ax" text-anchor="middle">${esc(r.l)}</text>`:"").join("");
  if(kind==="n"){
    const bw=Math.max(3,Math.min(28,step-4));
    g+=rows.map((r,i)=>{const x=pl+step*i+(step-bw)/2,y=yv(r.n),h=pt+ih-y;
      return `<g class="tc-hit"><rect x="${pl+step*i}" y="${pt}" width="${step}" height="${ih}" fill="transparent"/>${r.n?`<path class="tc-bar" d="M${x},${pt+ih}V${y+Math.min(4,h)}a4,4 0 0 1 4,-4h${bw-8}a4,4 0 0 1 4,4V${pt+ih}Z"/>`:""}<title>${esc(r.full)}: ${r.n} ${plural(r.n,"запись","записи","записей")}</title></g>`}).join("");
  }else{
    const P=rows.map((r,i)=>isNum(r.avg)?[pl+step*i+step/2,yv(r.avg),r]:null);
    let d="",pen=false;P.forEach(p=>{if(!p){pen=false;return}d+=(pen?"L":"M")+p[0].toFixed(1)+","+p[1].toFixed(1);pen=true});
    g+=`<path class="tc-line" d="${d}"/>`;
    g+=P.map((p,i)=>`<g class="tc-hit"><rect x="${pl+step*i}" y="${pt}" width="${step}" height="${ih}" fill="transparent"/>${p?`<circle class="tc-dot" cx="${p[0]}" cy="${p[1]}" r="4.5"/>`:""}<title>${esc(rows[i].full)}: ${p?"средняя "+f2(p[2].avg):"нет оценок"}</title></g>`).join("");
  }
  return `<svg class="tchart" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${kind==="n"?"Количество просмотров по периодам":"Средняя оценка по периодам"}">${g}</svg>`;
}
let TC_ROWS=[];
function timeDraw(root){$$("[data-tc]",root||document).forEach(el=>{el.innerHTML=timeChartSVG(TC_ROWS,el.dataset.tc,el.clientWidth)})}
window.addEventListener("resize",()=>{clearTimeout(timeDraw.t);timeDraw.t=setTimeout(()=>timeDraw(),150)});
function timeBox(W){
  const per=UI.stPer==="year"?"year":"month",{pts,rows}=timeSeries(W,per);TC_ROWS=rows;
  const sh=`<button class="btn sm ghost shotbtn" data-shot=".sbox" data-noshot title="Копировать картинкой"><i class="ico ico-cam"></i></button>`;
  const head=`<h3>Динамика по времени ${segHTML("stPer",[["month","Месяцы"],["year","Годы"]],per)}</h3>`;
  if(!rows.length)return `<div class="sbox wide">${sh}${head}<p class="dim" style="margin:0">Дат пока нет. График строится по полю «Дата просмотра» в карточке и по времени новых оценок.</p></div>`;
  const busiest=rows.reduce((a,b)=>b.n>a.n?b:a),best=rows.filter(r=>r.n>=2&&isNum(r.avg)).reduce((a,b)=>!a||b.avg>a.avg?b:a,null);
  return `<div class="sbox wide">${sh}${head}
    <div class="tstats"><span>С датой: <b>${pts.length}</b> из ${W.length}</span><span>Самый насыщенный период: <b>${esc(busiest.full)}</b> (${busiest.n})</span>${best?`<span>Лучший по оценкам: <b>${esc(best.full)}</b> ${scBadge(best.avg,"sm")}</span>`:""}</div>
    <div class="dsec"><h4>Сколько посмотрели</h4><div class="tc-w" data-tc="n"></div></div>
    <div class="dsec"><h4>Средняя оценка, шкала 0–5</h4><div class="tc-w" data-tc="avg"></div></div>
    <details class="tdet"><summary>Показать таблицей</summary><table class="t" style="font-size:13px"><thead><tr><th>Период</th><th class="c">Записей</th><th class="c">Средняя</th></tr></thead><tbody>${rows.filter(r=>r.n).map(r=>`<tr style="cursor:default"><td>${esc(r.full)}</td><td class="c">${r.n}</td><td class="c">${scBadge(r.avg,"sm")}</td></tr>`).join("")}</tbody></table></details>
  </div>`;
}
function logBox(){
  const L=DB.log||[];const sh=`<button class="btn sm ghost shotbtn" data-shot=".sbox" data-noshot title="Копировать картинкой"><i class="ico ico-cam"></i></button>`;
  if(!L.length)return `<div class="sbox">${sh}<h3>Хронология оценок</h3><p class="dim" style="margin:0">Время теперь фиксируется у каждой новой оценки. Как только появятся новые оценки, здесь будет видно, по каким месяцам, дням недели и часам вы оцениваете.</p></div>`;
  const now=new Date(),months=[];for(let k=11;k>=0;k--){const d=new Date(now.getFullYear(),now.getMonth()-k,1);months.push({y:d.getFullYear(),m:d.getMonth(),n:0,l:d.toLocaleDateString("ru-RU",{month:"short"}).replace(".","").slice(0,3)})}
  const wd=[0,0,0,0,0,0,0],hr=Array(24).fill(0);
  L.forEach(e=>{const d=new Date(e.t);const mm=months.find(x=>x.y===d.getFullYear()&&x.m===d.getMonth());if(mm)mm.n++;wd[(d.getDay()+6)%7]++;hr[d.getHours()]++});
  const mx=Math.max(1,...months.map(x=>x.n)),mw=Math.max(1,...wd),mh=Math.max(1,...hr);
  const wn=["Пн","Вт","Ср","Чт","Пт","Сб","Вс"];
  const last=[...L].reverse().slice(0,6).map(e=>{const it=itemById(e.id);if(!it)return"";return `<div class="r" data-open="${it.id}${e.s!=null?":"+e.s:""}"><span class="dim" style="font-size:12px;min-width:92px">${fmtAt(e.t).replace(/ \d{4} г\.,?/," ")}</span><span class="x">${esc(e.s!=null?segTitle(it,e.s):it.title)}</span><span class="dim" style="font-size:12px">${esc(logWho(e))}</span>${hidWho(it,e.s==null?null:e.s).includes(logWho(e))?`<span class="dim">${LOCK}</span>`:scBadge(e.v,"sm")}</div>`}).join("");
  return `<div class="sbox">${sh}<h3>Хронология оценок <span class="dim" style="font-size:12px;font-family:var(--font)">${L.length} ${plural(L.length,"оценка","оценки","оценок")}</span></h3>
    <div class="bars" style="height:70px;gap:4px">${months.map(x=>`<div style="flex:1 1 0;height:${x.n?Math.max(6,x.n/mx*100):3}%;background:${x.n?"color-mix(in srgb,var(--tx) 70%,transparent)":"var(--line)"}" title="${x.l} ${x.y}: ${x.n}"><span>${x.l}</span></div>`).join("")}</div><div style="height:20px"></div>
    <div class="dsec"><h4>Дни недели</h4>${wn.map((n,i)=>`<div class="hb" style="grid-template-columns:30px 1fr 30px;margin:3px 0"><span class="dim">${n}</span><div class="tr"><i style="width:${wd[i]/mw*100}%;background:color-mix(in srgb,var(--tx) 70%,transparent)"></i></div><b>${wd[i]}</b></div>`).join("")}</div>
    <div class="dsec"><h4>Время суток</h4><div class="bars" style="height:46px;gap:2px">${hr.map((v,h)=>`<div style="flex:1 1 0;height:${v?Math.max(8,v/mh*100):3}%;background:${v?"color-mix(in srgb,var(--tx) 70%,transparent)":"var(--line)"}" title="${h}:00 — ${v}"><span>${h%6===0?h:""}</span></div>`).join("")}</div><div style="height:18px"></div></div>
    <div class="dsec"><h4>Последние</h4><div class="lst">${last}</div></div></div>`;
}
function median(a){if(!a.length)return null;const s=[...a].sort((x,y)=>x-y);const m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2}
function trendSVG(tr){
  if(tr.length<2)return`<p class="dim">Недостаточно данных</p>`;
  const W=600,H=150,p=22;const xs=i=>p+i*(W-2*p)/(tr.length-1);const ys=v=>H-p-(v-1)/4*(H-2*p);
  const pts=tr.map((it,i)=>[xs(i),ys(itemScore(it))]);
  // moving average
  const k=5;const ma=tr.map((_,i)=>{const s=tr.slice(Math.max(0,i-k+1),i+1).map(x=>itemScore(x));return[xs(i),ys(avg(s))]});
  const grid=[1,2,3,4,5].map(v=>`<line x1="${p}" x2="${W-p}" y1="${ys(v)}" y2="${ys(v)}" stroke="var(--line)" stroke-dasharray="3 4"/><text x="4" y="${ys(v)+4}" font-size="10" fill="var(--tx3)">${v}</text>`).join("");
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto">${grid}
   <polyline fill="none" stroke="var(--tx)" stroke-width="2" stroke-linejoin="round" points="${ma.map(q=>q.join(",")).join(" ")}"/>
   ${pts.map((q,i)=>`<circle cx="${q[0]}" cy="${q[1]}" r="3.2" fill="${scoreColor(itemScore(tr[i]))}"><title>${esc(tr[i].title)}: ${f1(itemScore(tr[i]))}</title></circle>`).join("")}</svg>
   <div class="lg"><span><i style="background:var(--tx)"></i>скользящее среднее (5)</span></div>`;
}

/* ============ VIEW: guide ============ */
function vGuide(){
  return `<div class="ptitle"><div><h1>Как оценивать</h1><p>Пояснения к пяти категориям оценки</p></div></div>
  <div class="gintro">
    ${DB.raters.length>1?`<div class="panel"><h3 style="font-size:15px;margin-bottom:6px">Полоски оценок</h3>${duoRows({[DB.raters[0]]:4.5,[DB.raters[1]]:3})}<p class="muted" style="margin:6px 0 0">У каждого своя полоска: чем она длиннее, тем выше оценка. Пустая полоска — человек ещё не оценил.</p></div>`:""}<div class="panel"><h3 style="font-size:15px;margin-bottom:6px">Шкала 0–5</h3><p class="muted" style="margin:0">Каждый из оценщиков ставит оценку по пяти категориям. Допустимы дробные значения (например 4.5).</p></div>
    <div class="panel"><h3 style="font-size:15px;margin-bottom:6px">Как считается итог</h3><p class="muted" style="margin:0">Личная оценка = среднее по категориям. Итоговая = среднее личных оценок всех оценщиков.</p></div>
    <div class="panel"><h3 style="font-size:15px;margin-bottom:6px">Прочерк «—»</h3><p class="muted" style="margin:0">Если категория неприменима (например, «Актёры» в мультфильме), ставьте «-». Она не участвует в среднем.</p></div>
    <div class="panel"><h3 style="font-size:15px;margin-bottom:6px">Сериалы</h3><p class="muted" style="margin:0">Можно оценивать каждый сезон отдельно и/или сериал целиком. Если оценки «целиком» нет, итог считается как среднее по сезонам.</p></div>
  </div>
  ${guideToolbar()}
  <div class="gnav">${CATS.map(c=>`<a class="chip" href="#guide" data-jump="g-${c.k}">${c.ic} ${c.n}</a>`).join("")}</div>
  ${GUIDE.map(g=>{const c=CATS.find(c=>c.k===g.key)||CATS[0];return `<section class="gcat" id="g-${c.k}" style="--gc:${c.c}"><h2><i>${c.ic}</i>${esc(g.title)}</h2>${guideHTML(g,c)}</section>`}).join("")}`;
}

/* ============ Гайд: модель, подсказки на экране оценок, страница гайда ============
   GUIDE (guide.json) → GM: {dir:{title,lead:[…],subs:[{id:"1.1",t,desc,ex:[…],lines,kids:[{id,t,lines}]}]}}
   Используется в экране оценок (чипы подпунктов, якоря шкалы, «ваши оценки», закрепление «?»)
   и на странице «Как оценивать» (сворачиваемые подпункты, поиск, примеры из вашей базы). */
const GM={};
(function(){
  GUIDE.forEach((g,gi)=>{
    const m={title:g.title,lead:[],subs:[]};let cur=null,kid=null;
    for(const ln of g.lines){
      const h=ln.match(/^(\d+(?:\.\d+)+)\s+(.+)$/);
      if(h&&+h[1].split(".")[0]===gi+1){
        const depth=h[1].split(".").length;
        if(depth===2){cur={id:h[1],t:h[2],lines:[],kids:[]};m.subs.push(cur);kid=null;continue}
        if(cur){kid={id:h[1],t:h[2],lines:[]};cur.kids.push(kid);continue}
      }
      if(kid)kid.lines.push(ln);else if(cur)cur.lines.push(ln);else m.lead.push(ln);
    }
    m.subs.forEach(s=>{
      const plain=s.lines.filter(l=>!l.startsWith("•")&&!/:$/.test(l));
      s.desc=plain[0]||s.kids.map(k=>k.t).join(" · ");
      const grp=[];let lab="";s.lines.forEach(l=>{if(l.startsWith("•"))grp.push([lab,l.replace(/^•\s*/,"")]);else lab=l});
      const pick=grp.filter(x=>/^(Например|Сюда входит|Хорош|Сильн)/i.test(x[0]));
      const first=grp.length?grp.filter(x=>x[0]===grp[0][0]):[];
      s.ex=(pick.length?pick:first).map(x=>x[1]).slice(0,5);
      if(!s.ex.length)s.ex=s.kids.map(k=>k.t);
    });
    GM[g.key]=m;
  });
})();
/* ориентиры шкалы: что значит 1, 3 и 5 именно в этой категории */
const GANCH={
  dir:["сцены и темп разваливаются, настроение не держится","крепко и ровно, но без запоминающихся решений","хочется пересмотреть ради самой постановки"],
  script:["дыры в логике, пустые диалоги, непонятно зачем всё","история понятна и работает, но предсказуема","удивила, осталась в голове, всё на своём месте"],
  actors:["не верится ни одному герою","играют нормально, но без отдачи","забываешь, что это актёры; герои как живые"],
  visual:["выглядит дёшево или нечитаемо","аккуратно, но без своего почерка","хочется делать скриншоты; стиль узнаётся с кадра"],
  sound:["мешает или вовсе не замечается","работает фоном, но не запоминается","звук и музыка усиливают каждую сцену; хочется в плейлист"]
};
/* оценки категории по всей базе: [{it,v,who}] (целиком + сезоны), кроме проекта exceptId */
function guideVals(cat,rater,exceptId){
  const out=[];
  DB.items.forEach(it=>{
    if(it.id===exceptId)return;
    const srcs=[it.ratings,...(it.seasons||[]).map(s=>s.ratings)];
    let vs=[];srcs.forEach(r=>{DB.raters.forEach(n=>{if(rater&&n!==rater)return;const v=r&&vis(r[n])&&r[n][cat];if(isNum(v))vs.push(v)})});
    if(vs.length)out.push({it,v:avg(vs)});
  });
  return out;
}
function guideRefHTML(cat,rater,exceptId){
  const rows=(rater?[rater]:DB.raters).map(n=>{
    const a=guideVals(cat,n,exceptId);if(a.length<2)return"";
    const s=a.slice().sort((x,y)=>y.v-x.v||cmpRu(x.it.title,y.it.title));
    const mean=avg(a.map(x=>x.v)),best=s[0],low=s[s.length-1];
    return `<div><b>${esc(n)}</b> · в среднем ${f1(mean)} <span class="dim">(${a.length})</span>${best.v!==low.v?` · выше всего <button type="button" class="gh-it" data-open="${best.it.id}">${esc(best.it.title)} ${f1(best.v)}</button> · ниже всего <button type="button" class="gh-it" data-open="${low.it.id}">${esc(low.it.title)} ${f1(low.v)}</button>`:""}</div>`;
  }).filter(Boolean);
  return rows.length?`<div class="gh-ref"><span class="gh-k">Ваши оценки</span>${rows.join("")}</div>`:"";
}
/* подсказка на экране оценок */
function guideHint(k,o={}){
  const m=GM[k];if(!m)return"";const c=CATS.find(x=>x.k===k)||CATS[0];
  const sub=o.sub&&m.subs.find(s=>s.id===o.sub);
  const an=GANCH[k]||[];
  return `<div class="gh" style="--gc:${c.c}">
    <div class="gh-top"><b>${c.ic} ${esc(m.title)}</b><span class="gh-lead">${esc(m.lead[0]||"")}</span>
      <span class="gh-act"><button type="button" class="gh-btn${o.pinned?" on":""}" data-gh="pin" title="${o.pinned?"Открепить подсказку":"Закрепить подсказку"}">${o.pinned?"Закреплено":"Закрепить"}</button><button type="button" class="gh-btn" data-gh="guide" data-gk="${k}" data-gs="${sub?sub.id:""}">В гайде →</button></span></div>
    <div class="gh-chips">${m.subs.map(s=>`<button type="button" class="gh-chip${sub&&sub.id===s.id?" on":""}" data-gsub="${s.id}">${esc(s.t)}</button>`).join("")}</div>
    ${sub?`<div class="gh-sub"><b>${esc(sub.t)}.</b> ${esc(sub.desc)}${sub.ex.length?` <span class="dim">Признаки: ${sub.ex.map(esc).join(" · ")}.</span>`:""}</div>`:`<div class="gh-sub dim">Нажмите на подпункт, чтобы увидеть, что он значит.</div>`}
    <div class="gh-scale">${[["1",0],["3",1],["5",2]].map(([n,i])=>`<div><span class="gh-n">${n}</span>${esc(an[i]||"")}</div>`).join("")}</div>
    ${guideRefHTML(k,o.rater,o.exceptId)}
  </div>`;
}
/* ---------- страница гайда ---------- */
function guideBlocks(t){
  let h="",ul=[];const flush=()=>{if(ul.length){h+=`<ul>${ul.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`;ul=[]}};
  for(const ln of t){if(ln.startsWith("•")){ul.push(ln.replace(/^•\s*/,""));continue}flush();if(/:$/.test(ln))h+=`<div class="lab">${esc(ln)}</div>`;else h+=`<p>${esc(ln)}</p>`}
  flush();return h;
}
function guideExamples(cat){
  const a=guideVals(cat,null,null);if(a.length<3)return"";
  const s=a.slice().sort((x,y)=>y.v-x.v||cmpRu(x.it.title,y.it.title));
  const chip=x=>`<button type="button" class="gh-it" data-open="${x.it.id}">${esc(x.it.title)} <b>${f1(x.v)}</b></button>`;
  const top=s.slice(0,3),low=s.slice(-3).reverse().filter(x=>!top.includes(x));
  return `<div class="gex"><span class="gh-k">Примеры у вас</span><div><span class="dim">выше всего:</span> ${top.map(chip).join("")}</div>${low.length?`<div><span class="dim">ниже всего:</span> ${low.map(chip).join("")}</div>`:""}</div>`;
}
function guideHTML(g,c){
  const m=GM[g.key];
  let h=`<p class="lead">${esc(m.lead[0]||"")}</p>${guideBlocks(m.lead.slice(1))}`;
  h+=guideExamples(g.key);
  h+=`<div class="gsub">${m.subs.map(s=>`<details class="gd" id="g-${g.key}-${s.id.replace(/\./g,"_")}" data-k="${g.key}"${UI.gOpenAll?" open":""}>
    <summary><span class="gn">${s.id}</span><span class="gt"><b>${esc(s.t)}</b><em>${esc(s.desc)}</em></span></summary>
    <div class="gbody">${guideBlocks(s.lines.filter(l=>l!==s.desc))}${s.kids.map(k=>`<h5>${esc(k.t)}</h5>${guideBlocks(k.lines)}`).join("")}
      <div class="ganch">${[["1",0],["3",1],["5",2]].map(([n,i])=>`<span><i>${n}</i>${esc(GANCH[g.key][i])}</span>`).join("")}</div></div></details>`).join("")}</div>`;
  return h;
}
function guideRateTarget(){
  const rated=it=>!!it.er||hasRatings(it.ratings)||(it.seasons||[]).some(s=>hasRatings(s.ratings));
  const w=DB.items.filter(i=>i.status==="watching"&&!rated(i)),d=DB.items.filter(i=>i.status==="watched"&&!rated(i));
  return w[0]||d[d.length-1]||null;
}
function guideToolbar(){
  const t=guideRateTarget();
  return `<div class="gtool"><div class="gsearch"><i class="ico ico-search"></i><input id="gSearch" type="search" placeholder="Найти: темп, озвучка, химия…" autocomplete="off" spellcheck="false"></div>
    <button type="button" class="btn sm" id="gAll" data-open-all="1">Развернуть всё</button><button type="button" class="btn sm" id="gNone">Свернуть всё</button>
    ${t?`<button type="button" class="btn sm pri" id="gRate" data-gr="${t.id}" title="Открыть оценку и подсказки рядом">Оценить: ${esc(t.title.length>26?t.title.slice(0,25)+"…":t.title)}</button>`:""}</div><div class="gnone empty" id="gEmpty" hidden>Ничего не нашлось. Попробуйте другое слово.</div>`;
}
function guideBind(v){
  const all=()=>$$(".gd",v),sec=()=>$$(".gcat",v);
  const setOpen=o=>all().forEach(d=>{if(!d.hidden)d.open=o});
  $("#gAll",v)?.addEventListener("click",()=>setOpen(true));
  $("#gNone",v)?.addEventListener("click",()=>setOpen(false));
  $("#gRate",v)?.addEventListener("click",e=>openRate(e.currentTarget.dataset.gr));
  const q=$("#gSearch",v);
  q?.addEventListener("input",()=>{
    const s=q.value.trim().toLowerCase();
    all().forEach(d=>{const hit=!s||d.textContent.toLowerCase().includes(s);d.hidden=!hit;if(s)d.open=hit});
    let any=0;sec().forEach(c=>{const n=$$(".gd:not([hidden])",c).length;c.hidden=!!s&&!n;if(n||!s)any++});
    $("#gEmpty",v).hidden=!s||any>0;
  });
  const f=UI.guideFocus;
  if(f){UI.guideFocus=null;const [k,sid]=f.split(":");
    const el=sid?document.getElementById(`g-${k}-${sid.replace(/\./g,"_")}`):document.getElementById("g-"+k);
    if(el){if(el.tagName==="DETAILS")el.open=true;setTimeout(()=>{el.scrollIntoView({behavior:"smooth",block:"center"});el.classList.add("flash");setTimeout(()=>el.classList.remove("flash"),1800)},120)}}
}
/* ============ VIEW: data ============ */
const DATASUB=[["cloud","Облако"],["look","Внешний вид"],["lists","Оценщики и теги"],["copies","Копии и журнал"],["keys","Ключи и сервисы"]];
/* ссылки «ключ TMDB во вкладке „Данные“» ведут сразу в раздел с ключами */
document.addEventListener("click",e=>{const a=e.target.closest&&e.target.closest('a[href="#data"]');if(!a||a.closest("#tabs,.morepop"))return;UI.dataSub="keys";saveUI();if(UI.tab==="data")render(true);else dataKeep=true},true);
function vData(){
  const n=DB.items.length,ph=DB.items.filter(i=>i.poster).length;
  const size=new Blob([JSON.stringify(DB)]).size;
  const P={
   cloud:()=>`${cloudPanel()}`,
   look:()=>`${lookPanel()}
    ${tabsPanel()}
    ${pwaPanel()}`,
   lists:()=>`${mePanel()}
    <div class="panel"><h3>Оценщики</h3><p>Переименование сохраняет все оценки.</p>
      <div class="ed-list" id="ratersEd">${DB.raters.map((r,i)=>`<div class="row"><input class="inp" value="${esc(r)}" data-ri="${i}"></div>`).join("")}</div>
      <div class="row"><button class="btn sm" id="saveRaters">Сохранить</button><button class="btn sm ghost" id="addRater">＋ Оценщик</button></div></div>
    <div class="panel"><h3>Типы контента</h3><p>Список типов для фильтров и формы. Через запятую.</p>
      <textarea class="inp" id="typesEd" rows="3" style="width:100%">${esc(DB.types.join(", "))}</textarea>
      <div class="row" style="margin-top:8px"><button class="btn sm" id="saveTypes">Сохранить</button></div></div>
    <div class="panel"><h3>Теги</h3><p>Нажмите на тег, чтобы переименовать или удалить его во всех записях.</p>
      <div class="chips">${allTags().map(([t,n])=>`<button class="chip" data-tagren="${esc(t)}">#${esc(t)} <small>${n}</small></button>`).join("")||`<span class="dim">Тегов пока нет</span>`}</div></div>`,
   copies:()=>`${backupPanel()}
    <div class="panel"><h3>Экспорт JSON</h3><p>Скачать все данные: записи, оценки, сезоны, планы и каталог кинокомиксов.</p>
      <div class="row"><button class="btn pri" id="expFull">⬇ Экспорт с фото</button><button class="btn" id="expLite">⬇ Без фото</button></div></div>
    <div class="panel"><h3>Импорт JSON</h3><p>Загрузить ранее выгруженный файл. «Заменить» — полностью заменяет данные; «Объединить» — добавляет новые записи и обновляет совпадающие (по id или названию).</p>
      <div class="row"><button class="btn" id="impReplace">⬆ Заменить</button><button class="btn" id="impMerge">⬆ Объединить</button></div></div>
    ${errPanel()}
    <div class="panel"><h3>🕓 Время оценок</h3><p>С этой версии каждая новая или изменённая оценка запоминает дату и время, а ещё попадает в журнал — из него строится «Хронология оценок» в статистике.</p>
      <p class="dim" style="margin:0">В журнале: <b style="color:var(--tx)">${DB.log.length}</b> ${plural(DB.log.length,"событие","события","событий")}${DB.log.length?` · последнее ${fmtAt(DB.log[DB.log.length-1].t)}`:""}</p></div>
    <div class="panel"><h3>Сброс</h3><p>Вернуть исходные данные из Excel-таблицы. Текущие данные будут потеряны (сначала сделайте экспорт).</p>
      <button class="btn danger" id="resetAll">↺ Сбросить к исходным</button></div>`,
   keys:()=>`<div class="panel"><h3>🔎 Автозаполнение из TMDB</h3><p>С ключом TMDB при добавлении достаточно начать вводить название: появятся варианты, а постер, год, жанры, описание, длительность, сезоны и серии заполнятся сами. С ключом OMDb (панель «Мировые оценки») подтянутся ещё IMDb, Rotten Tomatoes и Metacritic, для аниме — MyAnimeList.</p>
      <div class="row"><input class="inp" id="tmdbKey" placeholder="Ключ TMDB (API Key)" value="${esc(apiKey("tmdb"))}" style="flex:1;min-width:160px" autocomplete="off"><button class="btn pri" id="tmdbKeySave">${apiKey("tmdb")?"Проверить":"Сохранить"}</button></div>
      <details class="cdet" style="margin-top:10px"><summary>Как получить ключ (бесплатно, ≈3 минуты)</summary><ol>
        <li>Зарегистрируйтесь на <a href="https://www.themoviedb.org/signup" target="_blank" rel="noopener">themoviedb.org</a> и подтвердите почту.</li>
        <li>Откройте <a href="https://www.themoviedb.org/settings/api" target="_blank" rel="noopener">Настройки → API</a> → <b>Create</b> → <b>Developer</b>, примите условия.</li>
        <li>В анкете: тип — <b>Personal</b>, название и описание — любые, адрес сайта — ссылка на вашу страницу на GitHub.</li>
        <li>Скопируйте <b>API Key</b> (короткий) или <b>API Read Access Token</b> (длинный) — подходят оба.</li></ol>
        <p class="dim" style="font-size:12.5px;margin:0">${CLOUD&&CLOUD.room?"Ключи хранятся в общих данных — второму человеку вводить их не нужно.":"Если подключено облако, ключи попадут и второму человеку — ему не придётся вводить их самому."}</p></details>
      <p class="dim" style="font-size:13px;margin:10px 0 6px">Для 70 встроенных записей данные TMDB уже внутри файла.</p>
      <button class="btn sm" id="tmdbAgain">↻ Дополнить пустые поля встроенными</button></div>
    <div class="panel"><h3>🌍 Мировые оценки</h3><p>IMDb, Rotten Tomatoes, Metacritic и MyAnimeList. Встроенные данные — на 2026 год (у ${DB.items.filter(i=>worldParts(i).length).length} из ${DB.items.length} записей). Свежие цифры можно подтянуть онлайн: нужен бесплатный ключ <a href="https://www.omdbapi.com/apikey.aspx" target="_blank" rel="noopener">OMDb</a> (приходит на почту за минуту).</p>
      <div class="row" style="margin-bottom:8px"><input class="inp" id="omdbKey" placeholder="Ключ OMDb" value="${esc(apiKey("omdb"))}" style="flex:1;min-width:140px"><button class="btn pri" id="omdbGo">↻ IMDb · RT · MC</button></div>
      <div class="row"><button class="btn" id="malGo" title="Без ключа, через Jikan API">↻ MyAnimeList для аниме</button><button class="btn ghost" id="worldAgain">Вернуть встроенные в пустые поля</button></div></div>
    ${finPanelHTML()}
    ${alPanelHTML()}`};
  const sub=P[UI.dataSub]?UI.dataSub:"cloud";
  return `<div class="ptitle"><div><h1>Данные</h1><p>${CLOUD&&CLOUD.room?"Данные хранятся в браузере и синхронизируются через облако.":"«Лисьи оценки» хранят всё локально в этом браузере (IndexedDB). Подключите облако, чтобы оценивать вдвоём."} Резервные копии — через экспорт.</p></div></div>
  <div class="subnav"><div class="seg lg" data-ui="dataSub" role="tablist">${DATASUB.map(([k,n])=>`<button role="tab" data-v="${k}" class="${sub===k?"on":""}" aria-selected="${sub===k}">${n}${k==="copies"&&errUnseen()?` <span class="nb err">!</span>`:""}</button>`).join("")}</div></div>
  ${sub==="copies"?`<div class="kpis"><div class="kpi"><span>Записей</span><b>${n}</b></div><div class="kpi"><span>С фото</span><b>${ph}</b></div><div class="kpi"><span>Каталог комиксов</span><b>${DB.catalog.length}</b></div><div class="kpi"><span>Размер данных</span><b>${(size/1024/1024).toFixed(size>1048576?1:2)} МБ</b></div></div>`:""}
  <div class="dgrid">${P[sub]()}</div>`;
}
function download(name,text){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type:"application/json"}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
function doExport(withPhotos){
  const d=clone(DB);if(!withPhotos)d.items.forEach(picsOff);
  delete d.apiKeys;   /* личные ключи TMDB/OMDb в файл не кладём */
  d.exportedAt=new Date().toISOString();
  download(`lisi-ocenki-${todayStr()}.json`,JSON.stringify(d,null,1));toast("Файл выгружен");
}
let impMode="replace";
async function doImport(file){
  try{
    const d=JSON.parse(await file.text());
    if(!d||!Array.isArray(d.items))throw new Error("нет поля items");
    if(impMode==="replace"){if(!d.apiKeys&&DB.apiKeys)d.apiKeys=DB.apiKeys;DB=normalize(d)}
    else{
      const n=normalize(d);let add=0,upd=0;
      for(const it of n.items){const ex=DB.items.find(x=>x.id===it.id)||DB.items.find(x=>x.title.toLowerCase()===it.title.toLowerCase()&&x.type===it.type);
        if(ex){const id=ex.id,sp={...ex.sp,...it.sp};Object.assign(ex,it,{id,poster:it.poster||ex.poster});if(Object.keys(sp).length)ex.sp=sp;upd++}else{DB.items.push(it);add++}}
      for(const r of n.raters)if(!DB.raters.includes(r))DB.raters.push(r);
      for(const t of n.types)if(!DB.types.includes(t))DB.types.push(t);
      const lk=e=>e.t+"|"+e.id+"|"+e.s+"|"+e.r;const have=new Set(DB.log.map(lk));for(const e of n.log||[])if(!have.has(lk(e)))DB.log.push(e);DB.log.sort((a,b)=>a.t<b.t?-1:1);
      for(const c of n.catalog){const ex=DB.catalog.find(x=>x.id===c.id)||DB.catalog.find(x=>x.franchise===c.franchise&&x.title===c.title);if(ex)Object.assign(ex,c,{id:ex.id});else DB.catalog.push(c)}
      toast(`Добавлено ${add}, обновлено ${upd}`);
    }
    commit();if(impMode==="replace")toast("Данные загружены");
  }catch(e){toast("Ошибка импорта: "+e.message)}
}

/* ============ binding ============ */
function bindView(){
  const v=$("#view");
  $$("[data-ui]",v).forEach(g=>g.addEventListener("click",e=>{const b=e.target.closest("[data-v]");if(!b)return;const k=g.dataset.ui;let val=b.dataset.v;
    if(k==="bucket"&&UI.bucket===val)val=null;
    if(k==="sort"){}
    setUI(k,val)}));
  $$("[data-uis]",v).forEach(s=>s.addEventListener("change",()=>{const k=s.dataset.uis;if(k==="sort"||k==="group")UI.reorder=false;if(k==="sort"){UI.dir=(s.value==="title"||s.value==="mcu"||s.value==="year")?1:-1}setUI(k,s.value)}));
  const q=$("#q",v);if(q){q.addEventListener("input",()=>{UI.q=q.value;saveUI();clearTimeout(q.t);q.t=setTimeout(()=>{render();const n=$("#q");if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length)}},180)})}
  $("#fBtn",v)?.addEventListener("click",()=>setUI("fopen",!UI.fopen));
  $("#wAdd",v)?.addEventListener("click",()=>openEdit(null,{status:"watched",type:"Фильм"}));
  $("#vBtn",v)?.addEventListener("click",()=>setUI("vopen",!UI.vopen));
  $("#dirBtn",v)?.addEventListener("click",()=>setUI("dir",-UI.dir));
  $("#hideScBtn",v)?.addEventListener("click",()=>{UI.hideScores=!UI.hideScores;saveUI();render()});
  const reo=on=>{UI.reorder=on;if(on){const ch=UI.sort!=="order"||UI.group!=="none"||UI.mode!=="whole";Object.assign(UI,{sort:"order",group:"none",mode:"whole"});if(ch)toast("Включена сортировка по порядку просмотра")}saveUI();render()};
  $$(".frz",v).forEach(d=>d.addEventListener("toggle",()=>{UI.frzOpen=d.open;saveUI()}));
  $("#reorderBtn",v)?.addEventListener("click",()=>reo(!UI.reorder));
  $("#reorderDone",v)?.addEventListener("click",()=>reo(false));
  $$("[data-gtoggle]",v).forEach(b=>b.addEventListener("click",()=>{const k=b.dataset.gtoggle;UI.gColl=Object.assign({},UI.gColl);if(UI.gColl[k])delete UI.gColl[k];else UI.gColl[k]=1;saveUI();render()}));
  $("#resetF",v)?.addEventListener("click",()=>{Object.assign(UI,{type:"all",bucket:null,comics:"all",genre:"",aw:"",tag:"",q:"",rater:"all",unr:"hide",wby:"all"});saveUI();render()});
  $("#addPlan",v)?.addEventListener("click",()=>openEdit(null,{status:"planned"}));
  $("#addProp",v)?.addEventListener("click",()=>openEdit(null,{status:PROP}));
  $("#errClear",v)?.addEventListener("click",()=>{ERRLOG.length=0;try{localStorage.removeItem(ERRK)}catch(e){}render()});
  $("#errCopy",v)?.addEventListener("click",()=>copyText(ERRLOG.map(e=>new Date(e.t).toISOString()+" ["+e.c+"] "+e.m).join("\n"),"Журнал скопирован"));
  $$("[data-jump]",v).forEach(a=>a.addEventListener("click",e=>{e.preventDefault();document.getElementById(a.dataset.jump)?.scrollIntoView({behavior:"smooth"})}));
  if(UI.tab==="guide")guideBind(v);
  // data tab
  bindCloud(v);
  $("#pwaInstall",v)?.addEventListener("click",pwaInstall);
  $("#expFull",v)?.addEventListener("click",()=>doExport(true));
  $("#expLite",v)?.addEventListener("click",()=>doExport(false));
  $("#impReplace",v)?.addEventListener("click",()=>{if(!confirm("Заменить все текущие данные содержимым файла?"+(CLOUD&&CLOUD.room?"\n\nОблако включено — замена уйдёт и второму человеку.":"")))return;impMode="replace";$("#fileImp").click()});
  $("#impMerge",v)?.addEventListener("click",()=>{impMode="merge";$("#fileImp").click()});
  $("#addRater",v)?.addEventListener("click",()=>{$("#ratersEd").insertAdjacentHTML("beforeend",`<div class="row"><input class="inp" placeholder="Имя" data-ri="new"></div>`)});
  $("#saveRaters",v)?.addEventListener("click",()=>{
    const nr=[],M={},gone=[];
    $$("#ratersEd input").forEach(inp=>{const nm=inp.value.trim(),i=inp.dataset.ri,old=i!=="new"?DB.raters[+i]:null;
      if(!nm){if(old)gone.push(old);return}if(old&&old!==nm)M[old]=nm;nr.push(nm)});
    if(new Set(nr).size!==nr.length){toast("Имена не должны повторяться");return}
    if(!nr.length){toast("Нужен хотя бы один оценщик");return}
    if(gone.some(g=>nr.includes(g))){toast("Имя «"+gone.find(g=>nr.includes(g))+"» пока занято: сначала удалите оценщика, потом переименуйте");return}
    if(gone.length&&!confirm("Убрать из списка: "+gone.join(", ")+"?\n\nОценки останутся в базе, но показываться не будут."))return;
    if(gone.length||Object.keys(M).length)snapNow("safety","перед изменением оценщиков");
    if(Object.keys(M).length)renameRaters(M);
    DB.raters=nr;
    if(!DB.raters.includes(UI.rater))UI.rater="all";commit();toast("Сохранено")});
  $("#saveTypes",v)?.addEventListener("click",()=>{const t=$("#typesEd").value.split(",").map(s=>s.trim()).filter(Boolean);if(t.length){DB.types=[...new Set(t)];commit();toast("Сохранено")}});
  $("#resetAll",v)?.addEventListener("click",()=>{if(!confirm("Сбросить все данные к исходным из Excel? Это необратимо."+(CLOUD&&CLOUD.room?"\n\nВнимание: облако включено — сброс уйдёт и второму человеку.":"")))return;snapNow("safety","перед сбросом");DB=normalize(clone(SEED));applyTmdb(DB);applyWorld(DB);commit();toast("Данные сброшены (копия до сброса сохранена)")});
  $$("[data-cnew]",v).forEach(b=>b.addEventListener("click",()=>openCatalog(null,b.dataset.cnew,b.dataset.phase)));
  $$("[data-tagren]",v).forEach(b=>b.addEventListener("click",()=>{const o=b.dataset.tagren;const n=prompt(`Новое имя для тега #${o} (пусто — удалить тег):`,o);if(n===null)return;const nn=n.trim();
    DB.items.forEach(i=>{if((i.tags||[]).includes(o)){i.tags=i.tags.filter(x=>x!==o);if(nn&&!i.tags.includes(nn))i.tags.push(nn)}});if(UI.tag===o)UI.tag=nn;commit();toast(nn?"Тег переименован":"Тег удалён")}));
  $("#planSeenChk",v)?.addEventListener("change",e=>setUI("planShowSeen",e.target.checked));
  $("#meSel",v)?.addEventListener("change",e=>{setMe(e.target.value);toast("Сохранено")});
  $("#blindChk",v)?.addEventListener("change",e=>{UI.blind=e.target.checked;UI.blindSeen=1;saveUI();render()});
  $("#tmdbAgain",v)?.addEventListener("click",()=>{const n=applyTmdb(DB);commit();toast(n?`Дополнено записей: ${n}`:"Все поля уже заполнены")});
  $("#worldAgain",v)?.addEventListener("click",()=>{const n=applyWorld(DB);commit();toast(n?`Дополнено записей: ${n}`:"Все поля уже заполнены")});
  $("#omdbKey",v)?.addEventListener("change",e=>{setApiKey("omdb",e.target.value);toast("Ключ OMDb сохранён")});
  $("#omdbGo",v)?.addEventListener("click",()=>{setApiKey("omdb",$("#omdbKey",v).value);refreshWorld()});
  $("#tmdbKeySave",v)?.addEventListener("click",async()=>{const k=$("#tmdbKey",v).value.trim();setApiKey("tmdb",k);if(!k){toast("Ключ TMDB удалён");return}
    try{await tmdbGet("/configuration");toast("✓ Ключ TMDB работает");fillPosters()}catch(e){toast("⚠ "+(e.message==="Failed to fetch"?"нет связи с TMDB":e.message))}});
  $("#malGo",v)?.addEventListener("click",()=>refreshMal());
  $("#alAll",v)?.addEventListener("click",()=>alRunAll(false));
  $("#finMoney",v)?.addEventListener("click",()=>finLoad("money",true));
  $("#finAw",v)?.addEventListener("click",()=>finLoad("awards",true));
  $("#alNew",v)?.addEventListener("click",()=>alRunAll(true));
  $$("[data-tabvis]",v).forEach(cb=>cb.addEventListener("change",()=>{const id=cb.dataset.tabvis,h=new Set(UI.hiddenTabs||[]);if(cb.checked)h.delete(id);else h.add(id);UI.hiddenTabs=[...h];saveUI();render()}));
  const cq=$("#catQ",v);if(cq){cq.addEventListener("input",()=>{UI.catQ=cq.value;UI.catSim=null;saveUI();clearTimeout(cq.t);cq.t=setTimeout(()=>{render();const n=$("#catQ");if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length)}},500)})}
  $("#catHide",v)?.addEventListener("change",e=>setUI("catHide",e.target.checked));
  $("#catSoon",v)?.addEventListener("click",()=>setUI("catSort",UI.catSort==="soon"||UI.catSort==="soonpop"?"popular":"soon"));
}
/* переименование всех имён разом (M: {старое: новое}) — можно и поменять их местами */
function renameRaters(M){
  const nm=x=>Object.prototype.hasOwnProperty.call(M,x)?M[x]:x;
  const keys=o=>isObj(o)?Object.fromEntries(Object.entries(o).map(([k,v])=>[nm(k),v])):o;
  DB.items.forEach(i=>{i.ratings=keys(i.ratings)||{};(i.seasons||[]).forEach(s=>s.ratings=keys(s.ratings)||{});
    for(const f of["seenBy","noSeen","want","notes"])if(i[f])i[f]=keys(i[f]);if(Array.isArray(i.by))i.by=i.by.map(nm)});
  (DB.favActors||[]).forEach(f=>{if(Array.isArray(f.by))f.by=f.by.map(nm)});
  (DB.quizLog||[]).forEach(q=>{if(q.w)q.w=nm(q.w)});
  (DB.boxBets||[]).forEach(b=>{b.by=keys(b.by)});
  /* журнал оценок общий и неизменяемый (ключ записи считается от имени), поэтому запоминаем саму замену */
  DB.renames=[...(DB.renames||[]),{id:uid("rn"),t:new Date().toISOString(),m:M}];
  for(const k of["me","rater","qzWho","recoWho","wWho","wby","acWho","favWho","tA","tB"])if(typeof UI[k]==="string")UI[k]=nm(UI[k]);
  if(CLOUD&&CLOUD.who){CLOUD.who=nm(CLOUD.who);saveCloudCfg()}
  saveUI();
}
const logWho=e=>(DB.renames||[]).reduce((r,x)=>x&&x.m&&e.t<x.t&&Object.prototype.hasOwnProperty.call(x.m,r)?x.m[r]:r,e.r);
// global delegated clicks
document.addEventListener("click",e=>{
  const t=e.target.closest("[data-open],[data-rate],[data-finish],[data-edit],[data-cplan],[data-cedit],[data-ep],[data-sdone],[data-prog],[data-start],[data-tags],[data-gotag],[data-freeze],[data-unfreeze]");if(!t)return;
  if(t.closest("dialog")&&!t.closest("#dlg"))return;
  if(t.dataset.freeze||t.dataset.unfreeze){e.stopPropagation();setFrozen(t.dataset.freeze||t.dataset.unfreeze,!!t.dataset.freeze,!!t.closest("#dlg"));return}
  if(t.dataset.ep){e.stopPropagation();bumpEp(t.dataset.ep);return}
  if(t.dataset.tags){e.stopPropagation();openItemTags(t.dataset.tags);return}
  if(t.dataset.gotag){if(t.closest("dialog")){RET.at=null;closeDlg()}Object.assign(UI,{tag:t.dataset.gotag,type:"all",bucket:null,genre:"",q:""});location.hash="watched";if(UI.tab==="watched")render(true);return}
  if(t.dataset.sdone){e.stopPropagation();seasonDone(t.dataset.sdone);return}
  if(t.dataset.prog){e.stopPropagation();openProgress(t.dataset.prog);return}
  if(t.dataset.start){e.stopPropagation();if(t.closest("dialog")){dlgKeep();RET.sub=false;closeDlg()}startWatching(t.dataset.start,t.dataset.sn?+t.dataset.sn:null);return}
  if(t.dataset.rate){e.stopPropagation();const s=t.dataset.season;openRate(t.dataset.rate,{season:s==="whole"?null:s==="next"?undefined:+s});return}
  if(t.dataset.finish){e.stopPropagation();openRate(t.dataset.finish,{finish:true,season:t.dataset.fseason?+t.dataset.fseason:undefined});return}
  if(t.dataset.edit){e.stopPropagation();openEdit(t.dataset.edit);return}
  if(t.dataset.cplan){const c=DB.catalog.find(x=>x.id===t.dataset.cplan);const it={id:uid("i"),title:c.title,type:"Фильм",kind:"movie",status:"planned",year:c.year||null,genres:["Кинокомикс"],synopsis:"",poster:"",duration:null,ratings:{},order:null,watchedAt:null,addedAt:Date.now()};DB.items.push(it);c.link={itemId:it.id,season:null};commit();toast("Добавлено в планы: "+c.title);return}
  if(t.dataset.cedit){openCatalog(t.dataset.cedit);return}
  if(t.dataset.open){const[id,s]=t.dataset.open.split(":");openDetail(id,s!=null?+s:null)}
});

/* ============ dialogs ============ */
/* Оценку, правку, теги и прогресс открывают поверх окна фильма, в том же окне. Запоминаем, откуда пришли, и при закрытии возвращаемся туда */
const RET={at:null,sub:false,tok:0};
/* окно оценки само дописывает последнее изменение, каким бы способом его ни закрыли */
const DLGE={end:null,flush:null};
function dlgEnd(){const f=DLGE.end;DLGE.end=DLGE.flush=null;if(f)f()}
function dlgKeep(){
  const d=document.getElementById("dlg");RET.sub=true;
  if(!d.open)RET.at=null;else if(d.dataset.pid&&d.querySelector("#detShot"))RET.at={id:d.dataset.pid,s:d.dataset.season,y:d.scrollTop};
}
function dlgBack(){
  const d=document.getElementById("dlg"),r=RET.at;RET.at=null;if(!d.open)return;
  if(!r||!itemById(r.id)){d.close();return}
  openDetail(r.id,r.s?+r.s:null);d.scrollTop=r.y;const y=d.scrollTop,t=RET.tok;
  if(y<r.y-4)setTimeout(()=>{if(d.open&&RET.tok===t&&d.scrollTop===y)d.scrollTop=r.y},300);   /* нижние блоки догружаются чуть позже */
}
function showDlg(html,id="dlg"){const d=document.getElementById(id);if(id==="dlg"){dlgEnd();if(!RET.sub)RET.at=null;RET.sub=false;RET.tok++}d.classList.remove("pbg");d.style.removeProperty("--pcol");delete d.dataset.pid;if(d._ac)d._ac.abort();d._ac=new AbortController();d.onpaste=null;d.innerHTML=html;if(!d.open)d.showModal();d.tabIndex=-1;d.focus({preventScroll:true});d.scrollTop=0;return d}
function closeDlg(id="dlg"){const d=document.getElementById(id);if(!d.open)return;if(id==="dlg")dlgEnd();
  /* ждём конца обработчика: к этому моменту оценка уже записана, а если открылось следующее окно — возврат случится после него */
  if(id==="dlg"&&RET.at){const t=RET.tok;queueMicrotask(()=>{if(t===RET.tok&&RET.at)dlgBack()});return}
  d.close()}
["dlg","dlg2"].forEach(id=>{const d=document.getElementById(id);d.addEventListener("click",e=>{if(e.target===d||e.target.closest("[data-close]"))closeDlg(id)});if(id==="dlg")d.addEventListener("close",()=>{if(!d.open)dlgEnd()});if(id==="dlg")d.addEventListener("cancel",e=>{if(e.target===d&&RET.at){e.preventDefault();closeDlg()}});d.addEventListener("close",()=>d.querySelectorAll("iframe").forEach(f=>f.remove()))});

/* ---- заметки: it.notes = {имя: {t: текст, at}} ---- */
const NOTE_MAX=2000;
function noteOpen(it,n){
  const me=propMe();if(!me||n===me||!blindOn()||REVEAL.has(it.id)||!watchedByHas(it,me)||it.status==="planned"||isProp(it))return true;
  return isNum(rawScore((it.ratings||{})[me]))||(it.seasons||[]).some(s=>isNum(rawScore((s.ratings||{})[me])));
}
const noteOf=(it,n)=>it.notes&&it.notes[n]&&it.notes[n].t?it.notes[n]:null;
function setNote(it,n,t){
  t=String(t||"").trim().slice(0,NOTE_MAX);const o=Object.assign({},it.notes);
  if(((o[n]||{}).t||"")===t)return false;
  if(t)o[n]={t,at:new Date().toISOString()};else delete o[n];
  if(Object.keys(o).length)it.notes=o;else delete it.notes;return true;
}
function notesIn(it,ed){
  const me=propMe();
  return `<h4>Заметки</h4>${DB.raters.map(n=>{const x=noteOf(it,n),mine=!me||n===me;
    if(ed===n)return `<div class="note"><b>${esc(n)}</b><textarea class="inp" id="noteT" rows="3" maxlength="${NOTE_MAX}" aria-label="Заметка: ${esc(n)}" placeholder="Что понравилось, что нет, любимая сцена…">${esc(x?x.t:"")}</textarea><div class="row"><button type="button" class="btn sm pri" data-note="save" data-id="${it.id}" data-n="${esc(n)}">Сохранить</button><button type="button" class="btn sm ghost" data-note="cancel" data-id="${it.id}">Отмена</button></div></div>`;
    if(x&&!noteOpen(it,n))return `<div class="note"><b>${esc(n)}</b><p class="dim">${LOCK} Заметка есть. Откроется после вашей оценки.</p></div>`;
    if(x)return `<div class="note"><b>${esc(n)}${x.at?` <small>${fmtAt(x.at,false)}</small>`:""}</b><p>${esc(x.t)}</p>${mine?`<button type="button" class="lnk" data-note="edit" data-id="${it.id}" data-n="${esc(n)}" data-noshot>Изменить</button>`:""}</div>`;
    return mine?`<button type="button" class="btn sm ghost noteadd" data-note="edit" data-id="${it.id}" data-n="${esc(n)}" data-noshot>＋ ${me?"Написать заметку":"Заметка: "+esc(n)}</button>`:""}).join("")}`;
}
const notesHTML=it=>`<div class="dsec notes" id="noteBox">${notesIn(it)}</div>`;
/* ---- повторные просмотры: прежняя оценка лежит в r.h = [{id, d, ov|категории}], новая — на своём обычном месте ---- */
const rwDate=d=>d?new Date(String(d).length===10?d+"T12:00:00":d).toLocaleDateString("ru-RU",{month:"short",year:"numeric"}).replace(/ г\.$/,"").replace(".",""):"раньше";
function rewChain(r){return r&&Array.isArray(r.h)&&r.h.length?[...r.h.map(x=>({v:rawScore(x),d:x.d||null})),{v:rawScore(r),d:r.d||r.at||null}].filter(x=>isNum(x.v)):[]}
function rewHTML(it,sObj){
  const R=sObj?sObj.ratings:it.ratings,L=DB.raters.map(n=>({n,c:rewChain(vis((R||{})[n]))})).filter(x=>x.c.length>1);
  const can=it.status==="watched"&&hasVisible(R),btn=can?`<button type="button" class="btn sm ghost" data-rew="${it.id}" data-season="${sObj?sObj.n:"whole"}" data-noshot>↻ Пересмотрели</button>`:"";
  if(!L.length)return btn?`<div class="rew">${btn}</div>`:"";
  return `<div class="rew"><h4>Как менялась оценка</h4>${L.map(({n,c})=>`<div class="rew-l"><span>${esc(n)}</span>${c.map((x,i)=>`${i?`<i>→</i>`:""}<span class="rew-s">${scBadge(x.v,"sm")}<small>${esc(x.d?rwDate(x.d):i===c.length-1?"сейчас":"раньше")}</small></span>`).join("")}</div>`).join("")}${btn}</div>`;
}
/* список «изменили мнение» для статистики */
function rewStats(){
  const L=[];for(const it of DB.items)for(const[rs,s]of[[it.ratings,null],...(it.seasons||[]).map(s=>[s.ratings,s.n])])for(const n of DB.raters){const c=rewChain(vis((rs||{})[n]));if(c.length>1)L.push({it,s,n,a:c[c.length-2].v,b:c[c.length-1].v})}
  if(!L.length)return"";L.sort((x,y)=>Math.abs(y.b-y.a)-Math.abs(x.b-x.a));
  return `<div class="sbox"><h3>После пересмотра</h3><div class="lst">${L.slice(0,8).map(x=>`<div class="r" data-open="${x.it.id}${x.s!=null?":"+x.s:""}"><span class="x">${esc(x.s!=null?segTitle(x.it,x.s):x.it.title)}</span><span class="dim" style="font-size:12px">${esc(x.n)}</span>${scBadge(x.a,"sm")}<span class="dim">→</span>${scBadge(x.b,"sm")}</div>`).join("")}</div></div>`;
}
/* ---- «очень хочу» в планах: it.want = {имя: 1} ---- */
const wantN=it=>it.want?DB.raters.filter(n=>it.want[n]).length:0;
const WHEART='<i class="ico ico-x-heart"></i>';
function wantBtns(it,full){
  const me=propMe();
  return DB.raters.map((n,ri)=>{const on=!!(it.want&&it.want[n]),mine=!me||n===me,lab=full?esc(n):(me&&n===me?"":esc(n.charAt(0)));
    if(!mine)return on?`<span class="wnt on st wc${ri%4}" title="${esc(n)} очень хочет посмотреть">${WHEART}${lab}</span>`:"";
    return `<button type="button" class="wnt wc${ri%4}${on?" on":""}" data-want="${it.id}" data-n="${esc(n)}" aria-pressed="${on}" title="${esc(n)}: ${on?"убрать «очень хочу»":"очень хочу посмотреть"}">${WHEART}${lab}</button>`}).join("");
}
document.addEventListener("click",e=>{
  const t=e.target.closest&&e.target.closest("[data-want],[data-note],[data-rew],[data-reveal],[data-setme],[data-blind]");if(!t)return;
  e.stopPropagation();e.preventDefault();const d=t.dataset;
  if(d.want){const it=itemById(d.want);if(!it)return;const o=Object.assign({},it.want);if(o[d.n])delete o[d.n];else o[d.n]=1;
    if(Object.keys(o).length)it.want=o;else delete it.want;const all=DB.raters.length>1&&wantN(it)===DB.raters.length;
    commit();if(t.closest("#dlg"))openDetail(it.id);if(all&&o[d.n])toast(`«${it.title}» хотите оба — теперь наверху списка`);return}
  if(d.note){const it=itemById(d.id),b=$("#noteBox");if(!it||!b)return;
    if(d.note==="edit"){b.innerHTML=notesIn(it,d.n);const x=$("#noteT");x.focus();x.setSelectionRange(x.value.length,x.value.length);return}
    if(d.note==="save"&&setNote(it,d.n,$("#noteT").value)){commit();toast(noteOf(it,d.n)?"Заметка сохранена":"Заметка удалена")}
    b.innerHTML=notesIn(it);return}
  if(d.rew){openRate(d.rew,{season:d.season==="whole"?null:+d.season,rewatch:true});return}
  if(d.reveal){REVEAL.add(d.reveal);const s=$("#dlg").dataset.season;render();openDetail(d.reveal,s?+s:null);return}
  if(d.setme!==undefined){setMe(d.setme);if(d.setme)toast(`Это устройство: ${d.setme}`);return}
  if(d.blind){UI.blindSeen=1;if(d.blind==="off")UI.blind=false;saveUI();render()}
},true);

/* detail */
/* какую арку или сезон предложить оценить: текущую, если она ещё без оценки, иначе следующую */
function segNext(it){
  const R=new Set(seasonsRated(it).map(s=>s.n)),p=it.status==="watching"&&it.progress&&it.progress.season;
  if(p){if(!(it.progress.episode>0)&&p>1&&!R.has(p-1))return p-1;if(!R.has(p))return p}
  const m=Math.max(0,...(it.seasons||[]).map(s=>s.n));let n=m+1;
  if(isArc(it)&&!arcOf(it,n))n=m;else if(!isArc(it)&&it.seasonsTotal&&n>it.seasonsTotal)n=Math.max(1,m);
  return n;
}
/* из чего складывается итог */
function srcHTML(it){
  if(it.kind!=="series"||it.status==="planned"||isProp(it))return"";
  const S=effSegs(it),own=hasRatings(it.ratings),A=S.length?avg(S.map(s=>overallOf(s.ratings))):null,O=overallOf(it.ratings),on=useAvg(it);
  if(!S.length&&!own)return"";
  const what=S.length&&S.every(s=>Object.values(s.ratings).every(r=>!r||r.auto))&&S.length<2?"сериям":isArc(it)?"аркам":"сезонам";
  return`<div class="osrc" data-noshot><span>Итог:</span><div class="seg" role="group" aria-label="Из чего складывается итоговая оценка"><button type="button" data-osrc="avg" class="${on&&S.length?"on":""}" aria-pressed="${on&&S.length>0}" ${S.length?"":`disabled title="Сначала оцените хотя бы одну ${isArc(it)?"арку":"серию или сезон"}"`}>Среднее по ${what}${isNum(A)?` <b>${f1(A)}</b>`:""}</button><button type="button" data-osrc="own" class="${!on?"on":""}" aria-pressed="${!on}">${own?`Своя оценка${isNum(O)?` <b>${f1(O)}</b>`:""}`:"Поставить свою"}</button></div>${own&&!on?`<button type="button" class="lnk2" data-rate="${it.id}" data-season="whole">Изменить</button>`:""}</div>`;
}
/* блок оценок в окне: итог, категории, откуда он взялся, арки и сезоны */
function detScore(it,season){
  const sObj=season!=null?(it.seasons||[]).find(s=>s.n===season):null,ser=it.kind==="series",ue=!sObj&&useAvg(it);
  const eff=sObj&&it.er&&effSegs(it).find(s=>s.n===season),R=sObj?(eff||sObj).ratings:it.ratings;
  const hid=hidWho(it,sObj?season:ser?undefined:null),per=n=>sObj?personScore(R[n]):itemScore(it,n),tot=sObj?overallOf(R):itemScore(it);
  const catVal=(n,k)=>{const v=ue?itemCats(it,n)[k]:vis(R[n])?.[k];return isNum(v)?v:null};
  const any=it.status!=="planned"&&!isProp(it)&&(it.status==="watched"||hasRatings(it.ratings)||(it.er?effSegs(it):seasonsRated(it)).length);
  const cats=CATS.map(c=>[c,Object.fromEntries(DB.raters.map(n=>[n,catVal(n,c.k)]))]),anyCat=!it.er||cats.some(([,cp])=>DB.raters.some(n=>isNum(cp[n])));
  return`${any?`<div class="dscore"><div class="dtot">${isNum(tot)?duoNum(tot,Object.fromEntries(DB.raters.map(n=>[n,per(n)])),2):scCard({it,season:sObj?season:null},tot,"big")}<div class="dwho">${DB.raters.map((n,ri)=>`<div class="wc${ri%4}">${esc(n)}${isSolo(it)&&!watchedByHas(it,n)?`<small>не смотрел(а)</small>`:hid.includes(n)&&!isNum(per(n))?`<b title="${esc(lockTip([n]))}">${LOCK}</b>`:`<b>${f1(per(n))}</b>`}</div>`).join("")}</div></div>
        ${anyCat?cats.map(([c,cp])=>`<div class="dc"><span>${c.n}</span>${duoHTML(cp)}<span class="dv">${DB.raters.map((n,ri)=>`<b class="wc${ri%4}" aria-label="${esc(n)}">${isNum(cp[n])?f1(cp[n]):"—"}</b>`).join("")}</span></div>`).join(""):""}
      </div>${sObj?"":srcHTML(it)}${hid.length?`<p class="blindnote" data-noshot>${LOCK}<span><b>${esc(hid.join(" и "))}</b> — оценка уже есть. Откроется, когда поставите свою.</span><button type="button" class="lnk" data-reveal="${it.id}">Показать сейчас</button></p>`:""}${rewHTML(it,sObj)}${ue?"":(()=>{const o=DB.raters.filter(n=>vis(R[n])&&!R[n].auto&&isNum(R[n].ov)&&!CATS.some(c=>isNum(R[n][c.k])));return o.length?`<p class="dim" style="font-size:12.5px">${esc(o.join(" и "))} — поставил(а) итог сразу, без категорий.</p>`:""})()}${ratedAtLine(sObj?sObj.ratings:R,ue)}`:""}${ser&&!sObj?segTable(it):""}`;
}
/* оценку поменяли прямо в окне: перерисовываем только блок оценок */
function detScorePaint(it){
  const d=document.getElementById("dlg"),b=d.open&&d.querySelector("#dScore");if(!b||b.dataset.id!==it.id)return;
  blindScan();const s=d.dataset.season;b.innerHTML=detScore(it,s?+s:null);
}
const SEGALL=new Set();
function segTable(it){
  const arc=isArc(it),real=it.seasons||[],E=new Map(effSegs(it).map(s=>[s.n,s]));
  const S=[...new Set([...real.map(s=>s.n),...E.keys()])].sort((a,b)=>a-b).map(n=>E.get(n)||real.find(s=>s.n===n)),nx=segNext(it),isNew=!seasonsRated(it).some(s=>s.n===nx);
  const auto=(sg,n)=>n?!!(sg.ratings[n]&&sg.ratings[n].auto):DB.raters.some(p=>sg.ratings[p])&&DB.raters.every(p=>!sg.ratings[p]||sg.ratings[p].auto);
  const cell=(sg,n)=>{const v=n?personScore(sg.ratings[n]):overallOf(sg.ratings),au=isNum(v)&&auto(sg,n),c=au&&n?sg.ratings[n].auto:0;
    return `<div class="cell ${isNum(v)?"":"na"}${au?" auto":""}" ${isNum(v)?`style="background:${scoreColor(v)}"`:""} data-rate="${it.id}" data-season="${sg.n}" title="${esc(segTip(it,sg.n)+(n?" · "+n:"")+(c?`: среднее по ${c} ${plural(c,"серии","сериям","сериям")}`:""))}">${!isNum(v)&&n&&hidWho(it,sg.n).includes(n)?LOCK:(au?"≈":"")+f1(v)}</div>`};
  const total=arc?it.arcs.length:it.seasonsTotal,anyAuto=S.some(sg=>DB.raters.some(n=>auto(sg,n)));
  const h=`<div class="dsec dseg-t"><h4>Оценки по ${arc?"аркам":"сезонам"}${S.length?` <span class="dim">${S.length}${total?" из "+total:""}</span>`:""}</h4>`,foot=anyAuto?`<p class="dim segn">≈ среднее по сериям: своей оценки у ${arc?"арки":"сезона"} ещё нет.</p>`:"";
  const nm=n=>arc?(arcOf(it,n)?`${n}. ${arcOf(it,n).name}`:"Арка "+n):`${n} сезон`,add=isNew?`<button type="button" class="btn sm segadd" data-rate="${it.id}" data-season="${nx}" data-noshot>＋ Оценить: ${esc(nm(nx))}</button>`:"";
  if(!S.length)return it.status==="planned"||isProp(it)?"":h+`<p class="dim segn">${arc?"Каждую арку":"Каждый сезон"} можно оценить отдельно, а каждую серию — в списке серий ниже.</p>${add}</div>`;
  if(arc||S.length>8){ // вертикально: по строке на арку/сезон
    const LIM=5,cut=S.length>LIM+2&&!SEGALL.has(it.id),L=cut?S.slice(-LIM):S;
    return h+`<div class="smat svt"><table><thead><tr><th>№</th><th class="l">${arc?"Арка":"Сезон"}</th>${DB.raters.map((n,i)=>`<th class="p wc${i%4}">${esc(n)}</th>`).join("")}<th>Среднее</th></tr></thead><tbody>
      ${L.map(sg=>{const a=arcOf(it,sg.n);return `<tr><td class="n">${sg.n}</td><td class="l"><span class="nm">${esc(arc?(a?a.name:"Арка "+sg.n):sg.n+" сезон")}</span>${a?`<span class="eprng">${a.filler?"филлер, ":""}<span style="white-space:nowrap">эп. ${a.from}–${a.to||"…"}</span></span>`:""}</td>
        ${DB.raters.map(n=>`<td>${cell(sg,n)}</td>`).join("")}<td class="av">${cell(sg)}</td></tr>`}).join("")}
      </tbody></table></div><div class="row segbtn" data-noshot>${add}${S.length>LIM+2?`<button type="button" class="btn sm ghost" data-segall="${it.id}">${cut?`Показать все ${S.length}`:"Свернуть"}</button>`:""}</div>${foot}</div>`;
  }
  return h+`<div class="smat"><table><thead><tr><th></th>${S.map(sg=>`<th title="${esc(segTip(it,sg.n))}">${segShort(it,sg.n)}</th>`).join("")}</tr></thead><tbody>
    ${[...DB.raters,null].map(n=>`<tr ${n?"":`class="avg"`}><th class="l${n?` p wc${DB.raters.indexOf(n)%4}`:""}">${n?esc(n):"Среднее"}</th>${S.map(sg=>`<td>${cell(sg,n)}</td>`).join("")}</tr>`).join("")}
    </tbody></table></div>${add?`<div class="row segbtn">${add}</div>`:""}${foot}</div>`;
}
/* на телефоне: второстепенные кнопки окна собраны в одну строку под оценкой, «Удалить» — в самом низу */
function detPhone(d){
  if(!wPhone.matches)return;
  const main=$(".det>div:last-child",d),df=$(".df",d);if(!main||!df)return;
  const row=document.createElement("div");row.className="dact";row.dataset.noshot="";
  const keep=b=>b.matches(".pri,[data-edit],[data-start],[data-toplan],[data-finish]");
  [...df.querySelectorAll(":scope>.btn:not(#dDel)")].filter(b=>!keep(b)).forEach(b=>{
    if(b.matches("[data-shot]")){b.classList.remove("icon");b.append(" Картинкой")}
    if(b.matches("[data-tags]"))b.append(" Теги");
    row.append(b)});
  $$(".det>div:first-child .btn",d).forEach(b=>row.append(b));
  if(row.children.length)main.append(row);
  const del=$("#dDel",d);if(del){const w=document.createElement("div");w.className="ddel";w.dataset.noshot="";w.append(del);main.append(w)}
  $(".sp",df)?.remove();
}
function openDetail(id,season){
  dlgEnd();blindScan();
  const it=itemById(id);if(!it)return;
  const cm=comicsMap()[it.id]||[];
  const sObj=season!=null?(it.seasons||[]).find(s=>s.n===season):null;
  const tot=sObj?overallOf(sObj.ratings):itemScore(it);
  const ser=it.kind==="series";
  const arc=isArc(it);
  const html=`<div class="dh"><h2 class="dsub vh">${esc(it.title)}. ${esc(it.type)}${it.year?` · ${it.year}`:""}</h2><button class="btn icon ghost" data-close aria-label="Закрыть">✕</button></div>
  <div class="db"><div class="det" id="detShot">
    <div><div class="poster">${posterHTML(segIt(it,sObj?season:null))}</div><button class="btn sm" data-ppick="${it.id}"${sObj?` data-pn="${season}"`:""} style="width:100%;margin-top:8px;justify-content:center">🖼 ${sObj?`Постер ${arc?"арки":"сезона"}`:"Сменить постер"}</button>${!sObj&&it.status!=="planned"&&!isProp(it)&&segCnt(it)>1||!sObj&&it.sp?`<button class="btn sm" data-spms="${it.id}" style="width:100%;margin-top:6px;justify-content:center">Постеры ${arc?"арок":"сезонов"}</button>`:""}<button class="btn sm" data-csimi="${it.id}" style="width:100%;margin-top:6px;justify-content:center">≈ Похожие в каталоге</button></div>
    <div>
      <h1 class="dtitle">${esc(it.title)}${sObj?`<span class="dseg"> · ${esc(segName(it,season))}</span>`:""}</h1>
      <div class="meta"><span class="tag">${esc(it.type)}</span>${it.year?`<span>${it.year}</span>`:""}${it.status==="planned"?`<span class="stt p">В планах</span>`:it.status===PROP?`<span class="stt q">🤝 На согласовании</span>`:it.status==="watching"?`<span class="stt c">Смотрим · ${esc(progLabel(it,true))}</span>`:`<span class="stt w">Просмотрено${it.order?` · №${it.order}`:""}</span>`}${it.watchedAt?`<span class="dim">${new Date(it.watchedAt).toLocaleDateString("ru-RU")}</span>`:""}${cm.map(c=>`<span class="tag acc">${FR[c.franchise]}${c.franchise==="MCU"?" №"+c.num:""}${c.link.season!=null?" (S"+c.link.season+")":""}</span>`).join("")}</div>
      ${it.status==="planned"?detPlanBlock(it):isProp(it)?`<div class="dplan">${askRow(it)}</div>`:""}
      ${it.genres.length?`<div class="chips" style="margin-bottom:12px">${it.genres.map(g=>`<span class="tag am">${esc(g)}</span>`).join("")}</div>`:""}
      ${(it.tags||[]).length?`<div class="chips" style="margin-bottom:12px">${it.tags.map(t=>`<button class="chip" data-gotag="${esc(t)}" style="padding:3px 10px;font-size:12px">#${esc(t)}</button>`).join("")}</div>`:""}
      ${durLine(it)?`<p class="muted" style="margin:0 0 12px">⏱ ${esc(durLine(it))}${it.tmdb?`<span data-noshot> · <a href="${tmdbUrl(it)}" target="_blank" rel="noopener">TMDB ↗</a></span>`:""}</p>`:it.tmdb?`<p class="muted" style="margin:0 0 12px" data-noshot><a href="${tmdbUrl(it)}" target="_blank" rel="noopener">TMDB ↗</a></p>`:""}
      <div id="dScore" data-id="${it.id}">${detScore(it,sObj?season:null)}</div>
      ${notesHTML(it)}
      ${it.synopsis?`<p class="syn">${esc(it.synopsis)}</p>`:`<p class="syn dim">Синопсис не добавлен.</p>`}
      ${pgHTML(it)}${ser?eplBox(it,season):""}
      <div class="dside">
      ${!sObj?worldBlock(it,tot):""}
      ${!sObj?finBoxHTML(it):""}
      ${!sObj?trlBoxHTML(it):""}${castBoxHTML()}
      </div>
      ${ser&&!sObj?alBlockHTML(it):""}
    </div></div></div>
  <div class="df"><button class="btn danger ghost" id="dDel">Удалить</button><div class="sp"></div>
    ${!sObj?trlBtnHTML(castRef(it),it.title):""}
    <button class="btn icon" data-shot="#detShot" data-shot-title="${esc(it.title)}${sObj?" · "+esc(segName(it,season)):""}" title="Копировать карточку картинкой"><i class="ico ico-cam"></i></button>
    <button class="btn" data-tags="${it.id}" title="Теги">🏷</button>
    ${canFreeze(it)?(it.frozen?`<button class="btn" data-unfreeze="${it.id}">Разморозить</button>`:`<button class="btn" data-freeze="${it.id}" title="Пока не продолжаем — убрать из «Продолжить просмотр»"><i class="ico ico-snow"></i> Заморозить</button>`):""}
    <button class="btn" data-edit="${it.id}">✎ Изменить</button>
    ${it.status==="planned"&&ser?`<button class="btn" data-start="${it.id}">▶ Начать смотреть</button>`:""}${it.status==="watched"&&ser&&it.seasonsTotal&&Math.max(0,...(it.seasons||[]).map(s=>s.n))<it.seasonsTotal?`<button class="btn" data-start="${it.id}" data-sn="${Math.max(0,...(it.seasons||[]).map(s=>s.n))+1}">▶ Продолжить</button>`:""}${it.status==="watching"?`<button class="btn" data-finish="${it.id}">✓ Досмотрели</button>`:""}
    ${isProp(it)?`<button class="btn" data-toplan="${it.id}">＋ В планы</button>`:""}${it.status==="planned"||isProp(it)?`<button class="btn pri" data-finish="${it.id}">✓ Просмотрено</button>`:`<button class="btn pri" data-rate="${it.id}" data-season="${sObj?season:ser?"next":"whole"}">★ ${sObj?(arc?"Оценить арку":"Оценить сезон"):ser?"Оценить":"Изменить оценку"}</button>`}</div>`;
  const d=showDlg(html);d.dataset.season=sObj?season:"";
  posterBgApply(d,segIt(it,sObj?season:null));
  castOpened(it,season);eplOpened(it);
  if(!sObj)finOpened(it);
  $("#dDel",d).onclick=()=>{
    if(sObj){if(!confirm(arc?`Удалить оценку арки «${segName(it,season)}»?`:`Удалить оценку ${season} сезона?`))return;removeRating(it,season,arc?"Оценка арки удалена":`Оценка ${season} сезона удалена`);return}
    if(!confirm(`Удалить «${it.title}»?`))return;removeItem(it,`Удалено: «${it.title}»`)};
  detPhone(d);
}

/* edit */
function openEdit(id,preset){
  dlgKeep();
  const isNew=!id;
  const it=isNew?Object.assign({id:uid("i"),title:"",type:"Фильм",status:"watched",year:null,genres:[],synopsis:"",poster:"",duration:null,ratings:{},order:null,watchedAt:null,seasons:[],addedAt:Date.now()},preset||{}):clone(itemById(id));
  if(isNew)it.kind=SERIES_TYPES.includes(it.type)?"series":"movie";
  let poster=it.poster||"";
  const allGenres=[...new Set(DB.items.flatMap(i=>i.genres))].sort(cmpRu);
  const html=`<div class="dh"><h2>${isNew?"Новая запись":"Изменить"}</h2><button class="btn icon ghost" data-close>✕</button></div>
  <div class="db"><div class="pedit">
    <div><div class="poster" id="ePoster">${posterHTML({...it,poster})}</div>
      <div class="drop" id="eDrop" style="margin-top:8px"><span class="drop-t">Перетащите фото, вставьте (Ctrl+V) или<br></span><button class="btn sm" id="ePick" style="margin-top:6px">Выбрать файл</button></div>
      <button class="btn sm" id="ePickTmdb" style="margin-top:6px;width:100%;justify-content:center">🖼 Постер из TMDB</button>
      <input class="inp" id="eUrl" placeholder="…или ссылка на картинку" style="width:100%;margin-top:6px;font-size:13px" value="${poster.startsWith("data:")?"":esc(poster)}">
      <button class="btn sm ghost danger" id="eNoPh" style="margin-top:6px;width:100%;justify-content:center">Убрать фото</button>
      <input type="file" id="eFile" accept="image/*" hidden></div>
    <div class="form">
      <div class="f s6 tfind"><label>Название * <button type="button" class="lnk" id="eFindBtn" title="Найти фильм или сериал в TMDB и заполнить поля">🔎 найти данные</button></label><input class="inp" id="eTitle" value="${esc(it.title)}" required autocomplete="off"><div class="tres" id="eFind" hidden></div><span class="hint" id="eFindSt">${isNew?(apiKey("tmdb")?"Начните вводить название — предложу варианты, остальное заполнится само":"Подключите TMDB во вкладке «Данные» — тогда данные будут подтягиваться сами"):""}</span></div>
      <div class="f s2"><label>Тип</label><select class="inp" id="eType">${DB.types.map(t=>`<option ${t===it.type?"selected":""}>${esc(t)}</option>`).join("")}</select></div>
      <div class="f s2"><label>Статус</label><select class="inp" id="eStatus"><option value="watched" ${it.status==="watched"?"selected":""}>Просмотрено</option><option value="watching" ${it.status==="watching"?"selected":""}>Смотрим сейчас</option><option value="planned" ${it.status==="planned"?"selected":""}>В планах</option><option value="proposed" ${it.status===PROP?"selected":""}>На согласовании</option></select></div>
      <div class="f s2"><label>Год выхода</label><input class="inp" id="eYear" type="number" min="1890" max="2100" value="${it.year||""}"></div>
      <div class="f s6"><label class="chk"><input type="checkbox" id="eSer" ${it.kind==="series"?"checked":""}> Многосерийное (сезоны и серии)</label></div>
      <div class="f s2 mv"><label>Длительность, мин</label><input class="inp" id="eDur" inputmode="numeric" value="${it.kind!=="series"&&it.duration!=null?esc(it.duration):""}"></div>
      <div class="f s2 sv"><label>Сезонов всего</label><input class="inp" id="eSeas" type="number" min="1" value="${it.seasonsTotal||""}"></div>
      <div class="f s2 sv"><label>Серий всего</label><input class="inp" id="eEps" type="number" min="1" value="${it.episodes||""}"></div>
      <div class="f s2 sv"><label>Длительность серии, мин</label><input class="inp" id="eEpD" placeholder="напр. 45 или 43-75" value="${esc(it.episodeDuration||"")}"></div>
      <div class="f s2 sv"><label>Общая длительность, мин</label><input class="inp" id="eTot" type="number" min="1" value="${it.totalDuration||""}" placeholder="авто"><span class="hint" id="eTotH"></span></div>
      <div class="f s4 sv"><label>Серий по сезонам (необязательно)</label><input class="inp" id="eSE" placeholder="напр. 10, 10, 13" value="${esc((it.seasonEpisodes||[]).join(", "))}"><span class="hint">Для точного прогресса, если в сезонах разное число серий</span></div>
      <div class="f s2 pv"><label>Смотрим: сезон</label><input class="inp" id="ePS" type="number" min="1" placeholder="—" value="${it.progress?.season??(it.progress?"":1)}"></div>
      <div class="f s2 pv"><label>Просмотрено серий</label><input class="inp" id="ePE" type="number" min="0" value="${it.progress?.episode??0}"></div>
      <div class="f s6 pv"><span class="hint">Укажите, на каком сезоне вы сейчас и сколько серий в нём уже посмотрели. Если сезонов нет (аниме, мини-сериал), оставьте сезон пустым и укажите общее число просмотренных серий.</span></div>
      <div class="f s2"><label>Дата выхода</label><input class="inp" id="eRel" type="date" value="${esc(it.relDate||"")}"></div>
      <div class="f s4"><label class="chk" style="margin-top:24px"><input type="checkbox" id="eUnrel" ${it.unreleased?"checked":""}> Ещё не вышло — смотреть позже (если дата неизвестна)</label></div>
      <div class="f s4"><label>Вселенная / серия <span class="dim" style="font-weight:400">· если не определилась сама</span></label><input class="inp" id="eUni" list="uniList" value="${esc(it.uni||"")}" placeholder="${esc(buildUni().of.get(it.id)||"напр. Монстрвёрс")}"><datalist id="uniList">${universeNames().map(n=>`<option value="${esc(n)}">`).join("")}</datalist></div>
      <div class="f s2 wv"><label>Кто смотрел</label><div class="chips" style="gap:12px;padding-top:6px">${DB.raters.map(n=>`<label class="chk"><input type="checkbox" data-bychk="${esc(n)}" ${watchedByHas(it,n)?"checked":""}> ${esc(n)}</label>`).join("")}</div></div>
      <div class="f s2"><label>Уже видели</label><div class="chips" style="gap:12px;padding-top:6px">${DB.raters.map(n=>`<label class="chk"><input type="checkbox" data-seenchk="${esc(n)}" ${it.seenBy&&it.seenBy[n]?"checked":""}> ${esc(n)}</label>`).join("")}</div></div>
      <div class="f s6"><label>Жанры (через запятую)</label><input class="inp" id="eGen" list="genList" value="${esc(it.genres.join(", "))}"><datalist id="genList">${allGenres.map(g=>`<option value="${esc(g)}">`).join("")}</datalist>
        <div class="chips" id="eGenQ" style="margin-top:4px">${allGenres.slice(0,16).map(g=>`<button type="button" class="chip" data-g="${esc(g)}" style="padding:3px 9px;font-size:12px">${esc(g)}</button>`).join("")}</div></div>
      <div class="f s6"><label>Теги (через запятую)</label><input class="inp" id="eTags" value="${esc((it.tags||[]).join(", "))}" placeholder="напр. Нолан, пересмотреть, с друзьями"></div>
      <div class="f s6"><label>Синопсис</label><textarea class="inp" id="eSyn" rows="4">${esc(it.synopsis||"")}</textarea></div>
      <div class="f s6"><label>Мировые оценки <span class="dim" style="font-weight:400">· английское название нужно для онлайн-обновления</span></label></div>
      <div class="f s6"><input class="inp" id="xEn" placeholder="Название на английском, напр. The Matrix" value="${esc(it.ext?.en||"")}"></div>
      ${WSRC.map(s=>`<div class="f xw ${s.k==="mal"?"s2":"s1"}"><label>${s.s||s.n}</label><input class="inp" id="x_${s.k}" inputmode="decimal" placeholder="${s.k==="rt"?"%":s.k==="mc"?"0–100":"0–10"}" value="${isNum(it.ext?.[s.k])?it.ext[s.k]:""}"></div>`).join("")}
      <div class="f s2 wv"><label>№ в порядке просмотра</label><input class="inp" id="eOrd" type="number" value="${it.order||""}"></div>
      <div class="f s2 wv"><label>Дата просмотра</label><input class="inp" id="eDate" type="date" value="${it.watchedAt?String(it.watchedAt).slice(0,10):""}"></div>
      <div class="f wv" style="grid-column:1/-1"><label class="chk" style="font-size:13.5px;font-weight:500"><input type="checkbox" id="ePast" ${it.past?"checked":""}><span>Смотрели давно — проект добавлен только ради оценки (не попадёт в «Лисий год» и «Историю»)</span></label></div>
    </div></div></div>
  <div class="df">${isNew?"":`<span class="dim" style="font-size:12.5px;align-self:center">Оценки меняются кнопкой «Оценить» в карточке</span>`}<div class="sp"></div><button class="btn" data-close>Отмена</button><button class="btn pri" id="eSave">${isNew&&it.status==="watched"?"Далее: оценка →":"Сохранить"}</button></div>`;
  const d=showDlg(html);
  const sync=()=>{const s=$("#eSer",d).checked;$$(".sv",d).forEach(x=>x.style.display=s?"":"none");$$(".mv",d).forEach(x=>x.style.display=s?"none":"");$$(".wv",d).forEach(x=>x.style.display=$("#eStatus",d).value==="watched"?"":"none");
    const wo=$("#eStatus",d).querySelector('[value="watching"]');wo.disabled=!s;if(!s&&$("#eStatus",d).value==="watching")$("#eStatus",d).value="planned";
    $$(".pv",d).forEach(x=>x.style.display=s&&$("#eStatus",d).value==="watching"?"":"none");
    const ed=parseDurAvg($("#eEpD",d).value),ep=+$("#eEps",d).value;$("#eTotH",d).textContent=ed&&ep&&!$("#eTot",d).value?"≈ "+fmtDur(ed*ep):""};
  sync();["#eSer","#eStatus","#eEpD","#eEps","#eTot"].forEach(s=>$(s,d).addEventListener("input",sync));
  $("#eType",d).addEventListener("change",()=>{$("#eSer",d).checked=SERIES_TYPES.includes($("#eType",d).value);sync()});
  $("#eStatus",d).addEventListener("change",()=>{$("#eSave",d).textContent=isNew&&$("#eStatus",d).value==="watched"?"Далее: оценка →":"Сохранить"});
  $("#eGenQ",d).addEventListener("click",e=>{const b=e.target.closest("[data-g]");if(!b)return;const inp=$("#eGen",d);const cur=inp.value.split(",").map(s=>s.trim()).filter(Boolean);if(!cur.includes(b.dataset.g))cur.push(b.dataset.g);inp.value=cur.join(", ")});
  const setPoster=p=>{poster=p;$("#ePoster",d).innerHTML=posterHTML({...it,title:$("#eTitle",d).value||it.title||"?",poster})};
  let picked=null;
  $("#ePickTmdb",d).addEventListener("click",()=>openPosterPicker((picked&&picked.tmdb)||it.tmdb,$("#eTitle",d).value||it.title,$("#eYear",d).value,u=>{setPoster(u);$("#eUrl",d).value=u}));
  bindAutofill(d,isNew,o=>{picked=o;
    $("#eTitle",d).value=o.title;
    if([...$("#eType",d).options].some(x=>x.value===o.type))$("#eType",d).value=o.type;
    $("#eSer",d).checked=o.series;if(o.year)$("#eYear",d).value=o.year;
    if(o.series){$("#eSeas",d).value=o.seasonsTotal||"";$("#eEps",d).value=o.episodes||"";$("#eEpD",d).value=o.episodeDuration||"";$("#eSE",d).value=(o.seasonEpisodes||[]).join(", ");$("#eTot",d).value=""}
    else if(o.duration)$("#eDur",d).value=o.duration;
    if(o.genres.length)$("#eGen",d).value=o.genres.join(", ");
    if(o.synopsis)$("#eSyn",d).value=o.synopsis;
    if(o.poster&&(isNew||!poster)){setPoster(o.poster);$("#eUrl",d).value=o.poster}
    if(o.en)$("#xEn",d).value=o.en;
    if(o.relDate&&!$("#eRel",d).value)$("#eRel",d).value=o.relDate;
    WSRC.forEach(s=>{if(o.ext&&isNum(o.ext[s.k]))$("#x_"+s.k,d).value=o.ext[s.k]});
    sync();$("#eSave",d).textContent=isNew&&$("#eStatus",d).value==="watched"?"Далее: оценка →":"Сохранить"});
  const takeFile=async f=>{if(!f||!f.type.startsWith("image/"))return;try{setPoster(await resizeImage(f));$("#eUrl",d).value=""}catch(e){toast("Не удалось прочитать изображение")}};
  $("#ePick",d).onclick=()=>$("#eFile",d).click();
  $("#eFile",d).onchange=e=>takeFile(e.target.files[0]);
  $("#eUrl",d).addEventListener("change",e=>setPoster(e.target.value.trim()));
  $("#eNoPh",d).onclick=()=>{setPoster("");$("#eUrl",d).value=""};
  const drop=$("#eDrop",d);
  ["dragover","dragenter"].forEach(ev=>d.addEventListener(ev,e=>{e.preventDefault();drop.classList.add("ov")},{signal:d._ac.signal}));
  ["dragleave","drop"].forEach(ev=>d.addEventListener(ev,()=>drop.classList.remove("ov"),{signal:d._ac.signal}));
  d.addEventListener("drop",e=>{e.preventDefault();takeFile(e.dataTransfer.files[0])},{signal:d._ac.signal});
  d.onpaste=e=>{const f=[...(e.clipboardData?.items||[])].find(x=>x.type.startsWith("image/"));if(f){e.preventDefault();takeFile(f.getAsFile())}};
  $("#eSave",d).onclick=()=>{
    const title=$("#eTitle",d).value.trim();if(!title){$("#eTitle",d).focus();toast("Укажите название");return}
    const numOr=v=>{v=String(v).trim();if(!v)return null;const n=Number(v.replace(",","."));return isFinite(n)?n:v};
    const o=isNew?it:itemById(id);
    const wasPlanned=o.status==="planned";
    o.title=title;o.type=$("#eType",d).value;o.status=$("#eStatus",d).value;o.year=+$("#eYear",d).value||null;
    o.genres=$("#eGen",d).value.split(",").map(s=>s.trim()).filter(Boolean).map(s=>s[0].toUpperCase()+s.slice(1));
    o.synopsis=$("#eSyn",d).value.trim();o.tags=parseTags($("#eTags",d).value);o.poster=poster;
    o.kind=$("#eSer",d).checked?"series":"movie";
    {const rd=$("#eRel",d).value;if(rd)o.relDate=rd;else delete o.relDate;
     if($("#eUnrel",d).checked)o.unreleased=true;else delete o.unreleased;
     const uv=$("#eUni",d).value.trim();if(uv)o.uni=uv;else delete o.uni;
     {const on=$$("[data-bychk]",d).filter(c=>c.checked).map(c=>c.dataset.bychk);if(on.length&&on.length<DB.raters.length)o.by=on;else delete o.by}
     const sb={};$$("[data-seenchk]",d).forEach(c=>{if(c.checked)sb[c.dataset.seenchk]=1});if(Object.keys(sb).length)o.seenBy=sb;else delete o.seenBy;if(o.noSeen){for(const n in sb)delete o.noSeen[n];if(!Object.keys(o.noSeen).length)delete o.noSeen}}
    {const x=Object.assign({},o.ext||{});const en=$("#xEn",d).value.trim();if(en)x.en=en;else delete x.en;let ch=false;
     WSRC.forEach(s=>{const raw=$("#x_"+s.k,d).value.trim().replace(",",".").replace("%","");const v=raw===""?null:parseFloat(raw);const nv=isFinite(v)?v:null;if((x[s.k]??null)!==nv)ch=true;if(nv==null)delete x[s.k];else x[s.k]=nv});
     if(ch){x.at=new Date().toISOString();x.src=picked&&picked.ext?"OMDb (авто)":"вручную"}
     if(picked&&picked.imdbId)x.imdbId=picked.imdbId;
     if(Object.keys(x).length)o.ext=x;else delete o.ext}
    if(picked){o.tmdb=picked.tmdb;if(picked.coll)o.coll=picked.coll;o.relChk=Date.now()}
    if(o.kind==="series"){o.seasonEpisodes=$("#eSE",d).value.split(/[,;\s]+/).map(Number).filter(n=>n>0);if(!o.seasonEpisodes.length)delete o.seasonEpisodes;o.seasons=o.seasons||[];o.seasonsTotal=+$("#eSeas",d).value||null;o.episodes=+$("#eEps",d).value||null;o.episodeDuration=numOr($("#eEpD",d).value);o.totalDuration=+$("#eTot",d).value||null;o.duration=null}
    else{o.duration=numOr($("#eDur",d).value)}
    if(o.status==="watched"){o.order=+$("#eOrd",d).value||o.order||nextOrder();o.watchedAt=$("#eDate",d).value||o.watchedAt||null;if($("#ePast",d)?.checked)o.past=true;else delete o.past}
    if(o.status==="watching"){const ps=+$("#ePS",d).value;o.progress={season:ps>0?ps:null,episode:Math.max(0,+$("#ePE",d).value||0)};o.progressAt=Date.now()}else delete o.progress;
    if(isNew)DB.items.push(o);
    closeDlg();commit();
    if(isNew&&o.status==="watched"){openRate(o.id,{season:o.kind==="series"?1:null,isNew:true})}
    else{toast("Сохранено");if(wasPlanned&&o.status==="watched"&&!hasRatings(o.ratings)&&!seasonsRated(o).length)openRate(o.id,{season:o.kind==="series"?1:null})}
  };
  setTimeout(()=>isNew&&$("#eTitle",d).focus(),50);
}
function resizeImage(file,maxW=500,maxH=750){
  return new Promise((res,rej)=>{const fr=new FileReader();fr.onerror=rej;fr.onload=()=>{const img=new Image();img.onerror=rej;img.onload=()=>{
    const k=Math.min(1,maxW/img.width,maxH/img.height);const c=document.createElement("canvas");c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
    const x=c.getContext("2d");x.imageSmoothingQuality="high";x.drawImage(img,0,0,c.width,c.height);res(c.toDataURL("image/jpeg",0.84))};img.src=fr.result};fr.readAsDataURL(file)});
}

/* rate */
const notesFor=()=>propMe()?[propMe()]:DB.raters;
/* при вводе оценки свои поля всегда первые; цвета остаются прежними */
const meFirst=(L=DB.raters)=>{const me=propMe();return me&&L.includes(me)?[me,...L.filter(n=>n!==me)]:L};
function openRate(id,opt={}){
  dlgEnd();blindScan();
  const it=itemById(id);if(!it)return;dlgKeep();
  const ser=it.kind==="series";
  let season=opt.season;
  if(season===undefined)season=ser?segNext(it):null;
  const finish=!!opt.finish;
  const html=`<div class="dh"><h2>${finish?"Просмотрено: ":"Оценка: "}${esc(it.title)}</h2><button class="btn icon ghost" data-close>✕</button></div>
  <div class="db">
    ${ser?`<div class="row" style="margin-bottom:12px"><div class="seg" id="rTgt"><button data-v="s" class="${season!=null?"on":""}">${isArc(it)?"Арка":"Сезон"}</button><button data-v="w" class="${season==null?"on":""}">${isArc(it)?"Аниме целиком":"Сериал целиком"}</button></div>
      ${isArc(it)?`<select class="inp" id="rSn" style="max-width:min(340px,100%)" ${season==null?"disabled":""}>${it.arcs.map(a=>`<option value="${a.n}" ${a.n===(season??1)?"selected":""}>${a.n}. ${esc(a.name)}${a.filler?" (филлер)":""} · эп. ${a.from}–${a.to||"…"}${(it.seasons||[]).some(s=>s.n===a.n&&hasRatings(s.ratings))?" ✓":""}</option>`).join("")}</select>`:`<input class="inp" id="rSn" type="number" min="1" style="width:80px" value="${season??1}" ${season==null?"disabled":""}>`}<span class="dim" id="rSnH" style="font-size:13px"></span></div>`:""}
    ${finish?`<div class="row" style="margin-bottom:12px"><label class="dim" style="font-size:13px">Дата просмотра</label><input class="inp" type="date" id="rDate" value="${todayStr()}"><label class="dim" style="font-size:13px">№ просмотра</label><input class="inp" type="number" id="rOrd" style="width:90px" value="${it.order||nextOrder()}"></div>
    <label class="chk" style="font-size:13px;font-weight:500;margin:-4px 0 12px"><input type="checkbox" id="rPast" ${it.past?"checked":""}><span>Смотрели давно — только оценить (не считать в «Лисьем годе» и «Истории»)</span></label>`:""}
    <div class="row" style="margin-bottom:10px"><span class="dim" style="font-size:13px">Кто смотрел:</span>${meFirst().map(n=>`<label class="chk" style="font-size:13px"><input type="checkbox" data-byr="${esc(n)}" ${watchedByHas(it,n)?"checked":""}> ${esc(n)}</label>`).join("")}</div>
    ${finish?"":`<div class="rrew" id="rRew" hidden><label class="chk"><input type="checkbox" id="rRewC" ${opt.rewatch?"checked":""}><span>Это повторный просмотр — прежнюю оценку сохранить в истории</span></label><input class="inp" type="date" id="rRewD" value="${todayStr()}" max="${todayStr()}" aria-label="Дата повторного просмотра"></div>`}
    ${ser?`<p class="repl" id="rEp" hidden></p>`:""}
    <table class="rtbl"><thead><tr><th></th>${CATS.map(c=>`<th data-ch="${c.k}">${c.ic} ${c.n}<button type="button" class="q" data-q-ch="${c.k}" aria-label="Что значит: ${c.n}" title="Что значит «${c.n}»">?</button></th>`).join("")}<th title="Не хотите оценивать по категориям — поставьте только итоговую оценку. Если категории заполнены, итог считается из них">Итог сразу</th><th>Среднее</th></tr></thead>
      <tbody id="rBody"></tbody></table>
    <details class="rnotes"${notesFor(it).some(n=>noteOf(it,n))?" open":""}><summary>${notesFor(it).length>1?"Заметки":"Заметка"} <span class="dim">· необязательно</span></summary>${notesFor(it).map(n=>`<label>${notesFor(it).length>1?`<span class="dim">${esc(n)}</span>`:""}<textarea class="inp" data-rnote="${esc(n)}" rows="2" maxlength="${NOTE_MAX}" aria-label="Заметка: ${esc(n)}" placeholder="Что понравилось, что нет, любимая сцена…">${esc((noteOf(it,n)||{}).t||"")}</textarea></label>`).join("")}</details>
    <div class="rres"><span class="dim" id="rAt" style="font-weight:400;font-size:12.5px;"></span>${"<span id='rTot'></span>"}</div>
    <div class="qp" id="rQp" title="Быстрый ввод в активную клетку">${["-",1,1.5,2,2.5,3,3.5,4,4.5,5].map(v=>`<button data-q="${v}">${v==="-"?"—":v}</button>`).join("")}</div>
    <div class="ghint" id="rHint"><span class="dim">Шкала 0–5, можно дробные. «-» — категория неприменима и не учитывается в среднем. Пустая строка — оценщик ещё не оценил. Не хотите оценивать по категориям — впишите только «Итог сразу». Нажмите «?» у категории или выберите поле — здесь появятся пояснения и ориентиры.</span></div>
  </div>
  <div class="df rdf"><div class="rsv" id="rSt" role="status"><span>Оценки сохраняются сразу</span><button type="button" class="lnk2" id="rUndo" hidden>Отменить</button></div>${finish?"":`<button class="btn danger ghost" id="rDel" hidden>Очистить оценку</button>`}${ser?`<button class="btn" id="rAvg" hidden>Взять среднее по сериям</button>`:""}${ser&&!finish?`<button class="btn" id="rNext" hidden>${isArc(it)?"Следующая арка":"Следующий сезон"} →</button>`:""}<button class="btn pri" id="rSave">Готово</button></div>`;
  const d=showDlg(html,"dlg");
  const getR=()=>season==null?it.ratings:((it.seasons||[]).find(s=>s.n===season)||{}).ratings||{};
  let hidN=new Set();   /* чьи оценки здесь скрыты: их не показываем и не меняем */
  let init={},row0=null,wrote=null,cleared=false;   /* init, row0 — что было, когда открыли этот сезон; wrote — что записали отсюда последним */
  const rowH=(n,ri,R)=>hidN.has(n)?`<tr class="hidr"><td class="l">${esc(n)}</td><td colspan="${CATS.length+1}">${LOCK} Оценка уже есть. Откроется, когда поставите свою и закроете окно.</td><td class="av" data-av="${esc(n)}"></td></tr>`:`<tr class="wc${ri%4}"><td class="l">${esc(n)}</td>${CATS.map(c=>{const v=R[n]?.[c.k];const has=R[n]&&c.k in R[n];return `<td><label class="rfld"><span class="rlab">${c.ic} ${c.n}</span><input data-r="${esc(n)}" data-k="${c.k}" inputmode="decimal" enterkeyhint="next" autocomplete="off" placeholder="" aria-label="${esc(n)}: ${c.n}" value="${isNum(v)?v:(has&&R[n]&&hasAny(R[n])?"-":"")}"></label></td>`}).join("")}<td class="ovc"><label class="rfld"><span class="rlab">⭐ Итог сразу</span><input data-ovr="${esc(n)}" inputmode="decimal" enterkeyhint="next" autocomplete="off" placeholder="итог" aria-label="${esc(n)}: итог сразу" value="${isNum(R[n]?.ov)&&!hasAny(R[n])?R[n].ov:""}"></label></td><td class="av" data-av="${esc(n)}"></td></tr>`;
  const fill=()=>{const R=getR();init=clone(R);row0=clone(rowOf());wrote=null;cleared=false;if(!ses.rows.has(segK()))ses.rows.set(segK(),season==null?clone(R):clone(row0));hidN=new Set(hidWho(it,season));
    {const rw=$("#rRew",d);if(rw)rw.hidden=!hasVisible(R)}
    if(ser){const q=season!=null?epSums(it)[season]:null,own=hasRatings(R),P=season!=null?meFirst().filter(n=>q&&q[n]):[],SS=season==null?effSegs(it):[],el=$("#rEp",d);
      el.hidden=!P.length&&!SS.length;$("#rAvg",d).hidden=!P.length||own||!!row0;
      el.innerHTML=season!=null?`По сериям выходит: ${P.map(n=>`${esc(n)} ${f1(q[n].a)} (${q[n].c} ${plural(q[n].c,"серия","серии","серий")})`).join(", ")}.${own?"":` Можно ничего не ставить и взять это среднее.`}`:`Среднее по ${isArc(it)?"аркам":"сезонам"}: ${meFirst().map(n=>{const v=avg(SS.map(s=>personScore(s.ratings[n])));return isNum(v)?`${esc(n)} ${f1(v)}`:""}).filter(Boolean).join(", ")||"—"}. Своя оценка заменит его в итоге, переключить обратно можно в окне ${isArc(it)?"аниме":"сериала"}.`}
    $("#rBody",d).innerHTML=meFirst().map(n=>rowH(n,DB.raters.indexOf(n),R)).join("");
    if(ser){const ex=(it.seasons||[]).some(s=>s.n===season);const a=isArc(it);$("#rSnH",d).textContent=season==null?"":(ex?(a?"арка уже оценена — правка":"сезон уже оценён — правка"):(a?"новая оценка":"новый сезон"))+(it.seasonsTotal&&!a?` · всего ${it.seasonsTotal}`:"")}
    const R2=getR(),ats=DB.raters.map(n=>R2[n]?.at?`${esc(n)}: ${fmtAt(R2[n].at)}`:null).filter(Boolean);
    $("#rAt",d).innerHTML=ats.length?"🕓 Оценено — "+ats.join(" · "):"";
    calc();btns()};
  const hasAny=r=>CATS.some(c=>isNum(r[c.k]));
  const parse=s=>{s=String(s).trim().replace(",",".");if(s===""||s==="-"||s==="—")return null;if(/^[1-4][1-9]$/.test(s))s=s[0]+"."+s[1];   /* запятой на шкале 0–5 можно не ставить */
    const n=parseFloat(s);return isFinite(n)?Math.max(0,Math.min(5,n)):null};
  const calc=()=>{const per=[];DB.raters.forEach(n=>{const vs=$$(`input[data-r="${CSS.escape(n)}"]`,d).map(i=>parse(i.value));let a=avg(vs);
    const ovI=$(`input[data-ovr="${CSS.escape(n)}"]`,d);
    if(ovI){const hc=a!=null;ovI.disabled=hc||!byOn(n);if(hc&&ovI.value)ovI.value="";ovI.placeholder=wPhone.matches?(hc?"авто":""):hc?"= среднее":"итог";if(!hc)a=parse(ovI.value)}
    per.push(a);$(`[data-av="${CSS.escape(n)}"]`,d).innerHTML=scBadge(a)});{const pm=Object.fromEntries(DB.raters.map((n,i)=>[n,per[i]]));$("#rTot",d).innerHTML=duoNum(avg(per),pm,1.4)+duoRows(pm,f1,meFirst())}};
  let active=null;
  const H={k:null,sub:null,pin:false,who:null};
  const hintShow=()=>{if(H.k)$("#rHint",d).innerHTML=guideHint(H.k,{sub:H.sub,pinned:H.pin,rater:H.who,exceptId:it.id})};
  const hintSet=(k,who)=>{if(H.pin&&H.k!==k)return;if(H.k!==k)H.sub=null;H.k=k;if(who)H.who=who;hintShow()};
  const NAVI="input[data-k],input[data-ovr]:not(:disabled)";
  d.addEventListener("focusin",e=>{if(e.target.matches("input[data-k]")){active=e.target;hintSet(e.target.dataset.k,e.target.dataset.r)}else if(e.target.matches("input[data-ovr]"))active=e.target},{signal:d._ac.signal});
  $("#rHint",d).addEventListener("click",e=>{
    const ch=e.target.closest("[data-gsub]");if(ch){H.sub=H.sub===ch.dataset.gsub?null:ch.dataset.gsub;hintShow();return}
    const b=e.target.closest("[data-gh]");if(!b)return;
    if(b.dataset.gh==="pin"){H.pin=!H.pin;hintShow()}
    else if(b.dataset.gh==="guide"){UI.guideFocus=b.dataset.gk+(b.dataset.gs?":"+b.dataset.gs:"");RET.at=null;closeDlg();location.hash==="#guide"?render(true):(location.hash="guide")}
  });
  d.addEventListener("click",e=>{const q=e.target.closest("[data-q-ch]");if(!q)return;e.preventDefault();const k=q.dataset.qCh;
    if(H.pin&&H.k===k){H.pin=false}else{H.pin=false;H.k=null;hintSet(k);H.pin=true}hintShow()},{signal:d._ac.signal});
  $("#rBody",d)?.addEventListener("input",e=>{const i=e.target;if(/[^\d.,\-—]/.test(i.value))i.value=i.value.replace(/[^\d.,\-—]/g,"");calc()});
  $("#rBody",d).addEventListener("change",e=>{const v=parse(e.target.value);if(isNum(v))e.target.value=String(v)});
  if(wPhone.matches)$("#rBody",d).addEventListener("focusin",e=>{if(e.target.value)setTimeout(()=>{if(document.activeElement===e.target)e.target.select()},0)});   /* новая цифра заменяет старую */
  d.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.matches("input[data-k],input[data-ovr]")){e.preventDefault();
    /* на телефоне итог стоит первым: после него идём к следующему человеку, а не в категории, иначе они его сотрут */
    const ph=wPhone.matches,all=$$(ph&&e.target.dataset.ovr?"input[data-ovr]:not(:disabled)":NAVI,d);const ix=all.indexOf(e.target);if(all[ix+1])all[ix+1].focus();else if(ph)e.target.blur();else $("#rSave",d).focus()}},{signal:d._ac.signal});
  $$("th[data-ch]",d).forEach(h=>h.addEventListener("mouseenter",()=>hintSet(h.dataset.ch)));
  $("#rQp",d).addEventListener("mousedown",e=>e.preventDefault());
  $("#rQp",d).addEventListener("click",e=>{const b=e.target.closest("[data-q]");if(!b)return;if(!active)active=$("input[data-k]",d);if(active.disabled)return;active.value=b.dataset.q;calc();touch();const all=$$(NAVI,d);const ix=all.indexOf(active);if(all[ix+1])all[ix+1].focus()});
  if(ser){
    $("#rTgt",d).addEventListener("click",e=>{const b=e.target.closest("[data-v]");if(!b)return;$$("#rTgt button",d).forEach(x=>x.classList.toggle("on",x===b));const w=b.dataset.v==="w";$("#rSn",d).disabled=w;go(w?null:(+$("#rSn",d).value||1))});
    ["input","change"].forEach(ev=>$("#rSn",d).addEventListener(ev,()=>{const n=+$("#rSn",d).value;if(n>0&&n!==season)go(n)}));
  }
  const byOn=n=>{const c=$(`[data-byr="${CSS.escape(n)}"]`,d);return !c||c.checked};
  const rBody=$("#rBody",d);
  const applyBy=()=>{if(!rBody.isConnected)return;DB.raters.forEach(n=>{const on=byOn(n);$$(`input[data-r="${CSS.escape(n)}"],input[data-ovr="${CSS.escape(n)}"]`,d).forEach(i=>{if(i.matches("[data-ovr]")){if(!on){i.disabled=true;i.value=""}}else{i.disabled=!on;if(!on)i.value=""}});const tr=$(`input[data-r="${CSS.escape(n)}"]`,d)?.closest("tr");if(tr){tr.style.opacity=on?"":".4";tr.title=on?"":n+" это не смотрел(а)"}});calc()};
  /* сняли галочку и передумали: возвращаем то, что было в полях */
  const memo={};$$("[data-byr]",d).forEach(c=>c.addEventListener("change",()=>{const n=c.dataset.byr,L=inpsOf(n);
    if(!c.checked)memo[n]=[segK(),...L.map(i=>i.value)];else if(memo[n]&&memo[n][0]===segK())L.forEach((i,j)=>{i.value=memo[n][j+1]});
    applyBy();touch()}));
  new MutationObserver(applyBy).observe($("#rBody",d),{childList:true});
  /* ---- сохраняем на ходу. Каждый раз считаем от оценки, которая была при открытии (init), поэтому повторные записи не плодят
     ни историю, ни журнал. ses — всё, что изменили за это открытие окна: по нему работает «Отменить» ---- */
  const S0=clone(it),ses={rows:new Map(),pend:new Map(),logs:[],any:false,meta:null,after:false,dirty:false,t:0};
  const segK=()=>season==null?"w":season,rowOf=()=>season==null?null:(it.seasons||[]).find(s=>s.n===season)||null;
  const rv=r=>r?CATS.map(c=>r[c.k]??null).concat(r.ov??null).join("|"):"";
  const inpsOf=n=>[...$$(`input[data-r="${CSS.escape(n)}"]`,d),$(`input[data-ovr="${CSS.escape(n)}"]`,d)].filter(Boolean);
  const stat=(t,un=ses.any)=>{$("#rSt span",d).textContent=t;$("#rUndo",d).hidden=!un};
  const setRow=row=>{it.seasons=(it.seasons||[]).filter(s=>s.n!==season);if(row){it.seasons.push(row);it.seasons.sort((a,b)=>a.n-b.n)}};
  const unlog=w=>{if(w&&w.added&&it.wl){const i=it.wl.findIndex(x=>x.d===w.d&&x.k===w.k&&(x.s??null)===(w.s??null)&&x.e==null);if(i>=0)it.wl.splice(i,1);if(!it.wl.length)delete it.wl}};
  const log1=(k,s,dt)=>{const n=(it.wl||[]).length;wlog(it,k,s,null,dt);return{d:dt,k,s,added:(it.wl||[]).length>n}};
  const btns=()=>{
    const has=hasRatings(getR()),nx=$("#rNext",d),del=$("#rDel",d);
    if(del)del.hidden=!has||!!hidN.size;
    if(nx)nx.hidden=season==null||!(isArc(it)?arcOf(it,season+1):it.seasonsTotal&&season<it.seasonsTotal);
    if(finish)$("#rSave",d).textContent=ses.meta?"Готово":"Просмотрено, без оценки";
    if(season!=null){const o=$(`#rSn option[value="${season}"]`,d);if(o)o.textContent=o.textContent.replace(/ ✓$/,"")+(has?" ✓":"")}
  };
  const finishMeta=()=>{
    if(!finish)return;const key=[$("#rDate",d).value,$("#rOrd",d).value,$("#rPast",d)?.checked].join("|");if(ses.meta&&ses.meta.key===key)return;
    if(ses.meta)unlog(ses.meta.w);
    delete it.progress;delete it.want;it.status="watched";it.order=+$("#rOrd",d).value||(ses.meta?it.order:nextOrder());it.watchedAt=$("#rDate",d).value||null;
    if($("#rPast",d)?.checked)it.past=true;else delete it.past;
    const s=ses.meta?ses.meta.s:season;ses.meta={key,s,w:it.past?null:log1(s!=null?"s":"f",s,String(it.watchedAt||todayStr()).slice(0,10))}};
  const after=()=>{if(opt.onSaved&&!ses.after&&season===opt.season){ses.after=true;opt.onSaved()}};
  /* оценку этого человека поменяли на другом устройстве, а здесь её не трогали: берём ту */
  const take=n=>{blindScan();if(hidWho(it,season).includes(n))hidN.add(n);
    const c=$(`[data-byr="${CSS.escape(n)}"]`,d);if(c&&getR()[n])c.checked=true;
    const tr=$(`[data-av="${CSS.escape(n)}"]`,d).closest("tr");tr.outerHTML=rowH(n,DB.raters.indexOf(n),getR())};
  const apply=()=>{
    clearTimeout(ses.t);if(!ses.dirty)return;ses.dirty=false;
    const R=getR(),ref=wrote||init,now=new Date().toISOString(),res={},mine=[],ext=[];let any=false;
    const rew=!finish&&!!$("#rRewC",d)?.checked&&!$("#rRew",d).hidden,rewD=$("#rRewD",d)?.value||todayStr();
    for(const n of DB.raters){
      if(hidN.has(n)){if(R[n])res[n]=R[n];continue}   /* скрытую оценку оставляем как есть */
      if(rv(R[n])!==rv(ref[n])){const was=ref[n];
        if(inpsOf(n).every(i=>{const k=i.dataset.k;return(parse(i.value)??null)===((k?was?.[k]:(was&&!hasAny(was)?was.ov:null))??null)})){if(R[n]){res[n]=R[n];any=true}ext.push(n);continue}}
      if(!byOn(n))continue;
      const o={},p=init[n],w=wrote&&wrote[n];let h=false;
      CATS.forEach(c=>{const v=parse($(`input[data-r="${CSS.escape(n)}"][data-k="${c.k}"]`,d).value);o[c.k]=v;if(isNum(v))h=true});
      if(!h){const ov=parse($(`input[data-ovr="${CSS.escape(n)}"]`,d)?.value);if(isNum(ov)){o.ov=ov;h=true}}
      if(!h)continue;any=true;
      if(p&&rv(p)===rv(o)){res[n]=clone(p);continue}   /* нетронутую оценку не помечаем новой */
      o.at=w&&w.at&&rv(w)===rv(o)?w.at:now;const fst=p&&p.first?p.first:p&&p.at?p.at:(p&&hasAnyR(p)?null:o.at);if(fst)o.first=fst;
      if(p&&p.h)o.h=p.h;if(p&&p.d)o.d=p.d;
      if(rew&&p&&hasAnyR(p)){const old={id:"h"+h53(it.id+"|"+segK()+"|"+(p.at||"")),d:p.d||p.at||(season==null?it.watchedAt:null)||null};CATS.forEach(c=>{if(isNum(p[c.k]))old[c.k]=p[c.k]});if(isNum(p.ov))old.ov=p.ov;o.h=[...(p.h||[]),old].slice(-20);o.d=rewD}
      res[n]=o;mine.push(n)}
    let msg="Сохранено",ch=DB.raters.some(n=>sj(res[n])!==sj(R[n]));
    $$("[data-rnote]",d).forEach(x=>{if(setNote(it,x.dataset.rnote,x.value))ch=true});
    const lk=n=>segK()+"|"+n;DB.raters.forEach(n=>ses.pend.delete(lk(n)));
    if(ses.rw){unlog(ses.rw);ses.rw=null}
    if(any){
      const on=DB.raters.filter(byOn),by=on.length&&on.length<DB.raters.length?on:undefined;if(sj(by)!==sj(it.by)){ch=true;if(by)it.by=by;else delete it.by}
      cleared=false;
      if(season==null){it.ratings=res;if(mine.length)delete it.sm}
      else{
        let s=rowOf();if(!s){s={n:season,ratings:{},order:(it.seasons||[]).length+1,watchedAt:finish?($("#rDate",d)?.value||null):todayStr()};setRow(s);ses.sw=log1("s",season,s.watchedAt||todayStr());ch=true}
        s.ratings=res;if(it.seasonsTotal&&season>it.seasonsTotal)it.seasonsTotal=season}
      if(finish&&(!ses.meta||ses.meta.key!==[$("#rDate",d).value,$("#rOrd",d).value,$("#rPast",d)?.checked].join("|")))ch=true;
      finishMeta();
      if(rew){ses.rw=log1("r",season,rewD);if(ses.rw.added)ch=true}
      for(const n of mine)ses.pend.set(lk(n),{t:now,id:it.id,s:season,r:n,v:Math.round(rawScore(res[n])*100)/100,edit:!!(init[n]&&hasAnyR(init[n]))});
      if(hidN.size&&mine.includes(propMe()))msg="Сохранено. Вторая оценка откроется, когда закроете это окно";
      if(mine.length)after();
    }else if(cleared){
      if(season==null)it.ratings={};else if(epSums(it)[season]){const s=rowOf();if(s)s.ratings={}}else setRow(null);
      if(ses.sw&&!row0){unlog(ses.sw);ses.sw=null}
      msg="Оценка очищена";ch=true;
    }else if(wrote||hasRatings(init)){   /* всё стёрли: возвращаем как было до этого окна */
      if(season==null)it.ratings=clone(init);else setRow(clone(row0));
      if(ses.sw&&!row0){unlog(ses.sw);ses.sw=null}
      if(wrote)ch=true;else ch=false;if(hasRatings(init)){msg="Поля пустые, осталась прежняя оценка";stat(msg)}else msg="Оценка убрана";
    }
    wrote=clone(getR());ext.forEach(take);
    if(ch){ses.any=true;save();stat(msg)}
    btns();
  };
  const touch=()=>{ses.dirty=true;clearTimeout(ses.t);ses.t=setTimeout(apply,300)};
  const stash=()=>{ses.logs.push(...ses.pend.values());ses.pend.clear()};
  const flush=()=>{apply();stash();if(ses.logs.length){DB.log.push(...ses.logs);ses.logs=[];save()}};
  const go=n=>{apply();stash();ses.sw=ses.rw=null;season=n;blindScan();fill();$("#rRewC",d)&&($("#rRewC",d).checked=false);stat("Оценки сохраняются сразу")};
  DLGE.flush=flush;
  DLGE.end=()=>{flush();if(!ses.any){if(ses.undone)render();return}render();toast(ses.meta?"Отмечено как просмотренное":"Оценка сохранена");foxRated(it,getR(),finish)};
  fill();applyBy();
  $("#rBody",d).addEventListener("input",touch);
  $$("[data-rnote]",d).forEach(x=>x.addEventListener("input",touch));
  ["#rRewC","#rRewD"].forEach(q=>$(q,d)?.addEventListener("change",touch));
  ["#rDate","#rOrd","#rPast"].forEach(q=>$(q,d)?.addEventListener("change",()=>{if(ses.meta)touch()}));
  $("#rSave",d).onclick=()=>{
    apply();
    if(finish&&!ses.meta){finishMeta();ses.any=true;save()}
    else if(opt.onSaved&&!ses.after&&hasRatings(getR())){after();if(ses.after){ses.any=true;save()}}
    closeDlg()};
  $("#rNext",d)&&($("#rNext",d).onclick=()=>{const n=season+1;$("#rSn",d).value=n;go(n);d.scrollTop=0});
  /* своей оценки у сезона нет — действует среднее по сериям, но сезон считается оценённым */
  $("#rAvg",d)&&($("#rAvg",d).onclick=()=>{
    apply();if(!rowOf()){setRow({n:season,ratings:{},order:(it.seasons||[]).length+1,watchedAt:todayStr()});ses.sw=log1("s",season,todayStr())}
    finishMeta();after();ses.any=true;save();fill();stat("Взяли среднее по сериям")});
  $("#rDel",d)&&($("#rDel",d).onclick=()=>{DB.raters.forEach(n=>inpsOf(n).forEach(i=>{i.value=""}));calc();cleared=true;ses.dirty=true;apply()});
  $("#rUndo",d).onclick=()=>{
    clearTimeout(ses.t);ses.dirty=false;
    for(const[k,b]of ses.rows){if(k==="w")it.ratings=clone(b);else{it.seasons=(it.seasons||[]).filter(s=>s.n!==k);if(b)it.seasons.push(clone(b));it.seasons.sort((a,z)=>a.n-z.n)}}
    for(const f of["status","progress","progressAt","order","watchedAt","past","want","by","seasonsTotal","wl","sm","notes"])if(f in S0)it[f]=clone(S0[f]);else delete it[f];
    Object.assign(ses,{meta:null,after:false,sw:null,rw:null,logs:[],any:false});ses.pend.clear();ses.rows.clear();
    $$("[data-byr]",d).forEach(c=>{c.checked=watchedByHas(it,c.dataset.byr)});$$("[data-rnote]",d).forEach(x=>{x.value=(noteOf(it,x.dataset.rnote)||{}).t||""});
    if($("#rRewC",d))$("#rRewC",d).checked=false;
    save();blindScan();fill();stat("Изменения отменены");ses.undone=true};
  if(!wPhone.matches)setTimeout(()=>{const a=document.activeElement;if(!a||a===d||!d.contains(a)||!a.matches("input,textarea,select"))$("input[data-k]",d)?.focus()},60);
}

/* catalog entry edit/link */
function openCatalog(cid,fr,phase){
  const isNew=!cid;
  const c=isNew?{id:uid("c"),franchise:fr||"MCU",num:null,title:"",year:null,link:null}:DB.catalog.find(x=>x.id===cid);
  if(isNew){const same=DB.catalog.filter(x=>x.franchise===c.franchise);
    if(c.franchise==="MCU"&&phase){const p=PHASES.find(p=>p.id===+phase);const inP=same.filter(x=>p.f(x.num));c.num=inP.length?Math.floor(Math.max(...inP.map(x=>x.num)))+1:Math.max(0,...same.map(x=>x.num))+1}
    else c.num=Math.max(0,...same.map(x=>x.num))+1}
  const items=[...DB.items].sort((a,b)=>cmpRu(a.title,b.title));
  const guess=!c.link&&c.title?DB.items.find(i=>i.title.toLowerCase()===c.title.toLowerCase()):null;
  const html=`<div class="dh"><h2>${isNew?"Новая позиция":"Кинокомикс"} · ${FR[c.franchise]}</h2><button class="btn icon ghost" data-close>✕</button></div>
  <div class="db"><div class="form">
    <div class="f s1"><label>№</label><input class="inp" id="cNum" type="number" step="0.5" value="${c.num??""}"></div>
    <div class="f s4"><label>Название</label><input class="inp" id="cTitle" value="${esc(c.title)}"></div>
    <div class="f s1"><label>Год</label><input class="inp" id="cYear" type="number" value="${c.year||""}"></div>
    <div class="f s2"><label>Вселенная</label><select class="inp" id="cFr">${Object.entries(FR).map(([k,n])=>`<option value="${k}" ${k===c.franchise?"selected":""}>${n}</option>`).join("")}</select></div>
    <div class="f s4"><label>Связь с записью в списке</label><select class="inp" id="cLink"><option value="">— не связано —</option>${items.map(i=>`<option value="${i.id}" ${(c.link?.itemId||guess?.id)===i.id?"selected":""}>${esc(i.title)} (${esc(i.type)}${i.status==="planned"?", в планах":""})</option>`).join("")}</select>${guess?`<span class="hint">Найдено совпадение по названию</span>`:""}</div>
    <div class="f s2"><label>Сезон (если это сезон сериала)</label><input class="inp" id="cSeason" type="number" min="1" value="${c.link?.season??""}"></div>
  </div><p class="dim" style="font-size:13px;margin:14px 0 0">Оценка и статус берутся из связанной записи. Не нашли запись? Нажмите «В планы» в списке — она будет создана автоматически.</p></div>
  <div class="df">${isNew?"":`<button class="btn danger ghost" id="cDel">Удалить позицию</button>`}<div class="sp"></div><button class="btn" data-close>Отмена</button><button class="btn pri" id="cSave">Сохранить</button></div>`;
  const d=showDlg(html);
  $("#cSave",d).onclick=()=>{
    const t=$("#cTitle",d).value.trim();if(!t){toast("Укажите название");return}
    c.title=t;c.num=parseFloat($("#cNum",d).value)||c.num||1;c.year=+$("#cYear",d).value||null;c.franchise=$("#cFr",d).value;
    const l=$("#cLink",d).value;c.link=l?{itemId:l,season:+$("#cSeason",d).value||null}:null;
    if(l){const it=itemById(l);if(it&&!it.year&&c.year)it.year=c.year}
    if(isNew)DB.catalog.push(c);closeDlg();commit();toast("Сохранено")};
  $("#cDel",d)&&($("#cDel",d).onclick=()=>{if(!confirm("Удалить позицию из каталога?"))return;const at=DB.catalog.indexOf(c);DB.catalog=DB.catalog.filter(x=>x!==c);closeDlg();commit();toastUndo(`Удалено из каталога: «${c.title}»`,()=>{if(!DB.catalog.some(x=>x.id===c.id))DB.catalog.splice(Math.min(at,DB.catalog.length),0,c)})});
}


/* ============ TMDB: однократное дополнение ============ */
const TMDB=window.TMDB_DATA||{},TMDB_OK=!!window.TMDB_DATA;
if(!TMDB_OK)logErr("Данные TMDB","не загрузился файл tmdb-data.js — он должен лежать рядом с index.html",0);
const normT=s=>String(s||"").toLowerCase().replace(/ё/g,"е").replace(/[^\p{L}\p{N}]+/gu,"");
function applyTmdb(db,{silent}={}){
  if(!TMDB_OK)return 0;   /* файла нет — попробуем при следующем запуске */
  const titles={};SEED.items.forEach(i=>titles[i.id]=normT(i.title));
  let n=0;
  for(const [sid,d] of Object.entries(TMDB)){
    const want=titles[sid];
    let it=db.items.find(i=>i.id===sid&&normT(i.title)===want)||db.items.find(i=>normT(i.title)===want);
    if(!it)continue;
    let ch=false;const set=(k,v)=>{const cur=it[k];const empty=cur==null||cur===""||(Array.isArray(cur)&&!cur.length);if(empty&&v!=null&&v!==""&&!(Array.isArray(v)&&!v.length)){it[k]=v;ch=true}};
    set("poster",d.poster);set("synopsis",d.synopsis);set("year",d.year);set("genres",d.genres);
    if(it.kind==="series"){set("seasonEpisodes",d.seasonEpisodes);set("seasonsTotal",d.seasonsTotal);set("episodes",d.episodes);set("episodeDuration",d.episodeDuration);set("totalDuration",d.totalDuration)}
    else set("duration",d.duration);
    if(!it.tmdb){it.tmdb=d.tmdb;ch=true}
    if(ch)n++;
  }
  db.tmdbApplied=1;
  return n;
}
const tmdbUrl=it=>it.tmdb?`https://www.themoviedb.org/${it.tmdb.type}/${it.tmdb.id}?language=ru-RU`:"";

/* ============ автозаполнение: TMDB (данные) + OMDb (IMDb/RT/MC) + Jikan (MAL) ============ */
function apiKey(k){return String((DB&&DB.apiKeys&&DB.apiKeys[k])||(k==="omdb"?UI.omdbKey:"")||"").trim()}
function setApiKey(k,v){v=String(v||"").trim();const o=Object.assign({},DB.apiKeys);if(v)o[k]=v;else delete o[k];if(Object.keys(o).length)DB.apiKeys=o;else delete DB.apiKeys;save()}
async function tmdbGet(path,params={}){
  const k=apiKey("tmdb");if(!k)throw new Error("нет ключа TMDB");
  const u=new URL("https://api.themoviedb.org/3"+path);const bearer=k.length>40;
  if(!bearer)u.searchParams.set("api_key",k);for(const p in params)u.searchParams.set(p,params[p]);
  const r=await fetch(u,bearer?{headers:{Authorization:"Bearer "+k}}:{});
  if(r.status===401)throw new Error("ключ TMDB не подходит");if(!r.ok)throw new Error("TMDB ответил "+r.status);return r.json();
}
const TG={28:["Боевик"],12:["Приключения"],16:["Мультфильм"],35:["Комедия"],80:["Криминал"],99:["Документальный"],18:["Драма"],10751:["Семейный"],14:["Фэнтези"],36:["История"],27:["Ужасы"],10402:["Музыка"],9648:["Детектив"],10749:["Мелодрама"],878:["Фантастика"],53:["Триллер"],10752:["Военный"],37:["Вестерн"],
  10759:["Боевик","Приключения"],10762:["Детский"],10764:["Реалити-шоу"],10765:["Фантастика","Фэнтези"],10766:["Мыльная опера"],10767:["Ток-шоу"],10768:["Военный","Политика"]};
const tmdbImg=(p,w="w500")=>p?`https://image.tmdb.org/t/p/${w}${p}`:"";
/* чистый тип по данным TMDB: сериалы из Азии (в т.ч. Японии) без анимации — это дорамы */
function tmdbRawType(kind,d){
  const ids=(d.genres||[]).map(g=>g.id).concat(d.genre_ids||[]);const anim=ids.includes(16);
  const orig=[...(d.origin_country||[]),...(d.production_countries||[]).map(c=>c.iso_3166_1)];const jp=orig.includes("JP")||d.original_language==="ja";
  const asia=["KR","CN","TW","TH","HK"].some(c=>orig.includes(c))||["ko","zh","th"].includes(d.original_language);
  return kind==="tv"?(anim?(jp?"Аниме":"Мультсериал"):(asia||jp)?"Дорама":"Сериал"):(anim?(jp?"Аниме":"Мультфильм"):"Фильм");
}
function tmdbType(kind,d){
  let t=tmdbRawType(kind,d);
  if(!DB.types.includes(t))t=kind==="tv"?(DB.types.includes("Сериал")?"Сериал":DB.types[0]):(DB.types.includes("Фильм")?"Фильм":DB.types[0]);
  return t;
}
async function tmdbSearch(q){
  const r=await tmdbGet("/search/multi",{query:q,language:"ru-RU",include_adult:"false"});
  return (r.results||[]).filter(x=>x.media_type==="movie"||x.media_type==="tv").slice(0,8);
}
/* полные данные по выбранному: всё, что нужно форме */
async function tmdbDetails(kind,id){
  const d=await tmdbGet(`/${kind}/${id}`,{language:"ru-RU",append_to_response:"external_ids,translations"});
  const tr=(d.translations?.translations||[]).find(t=>t.iso_639_1==="en")?.data||{};
  const en=(kind==="tv"?tr.name:tr.title)||(d.original_language==="en"?(d.original_title||d.original_name):"")||d.original_title||d.original_name||"";
  const o={tmdb:{type:kind,id:d.id},title:(kind==="tv"?d.name:d.title)||en,en,
    year:+String(d.release_date||d.first_air_date||"").slice(0,4)||null,
    genres:[...new Set((d.genres||[]).flatMap(g=>TG[g.id]||[]))],
    synopsis:d.overview||tr.overview||"",poster:tmdbImg(d.poster_path),
    imdbId:d.imdb_id||d.external_ids?.imdb_id||"",type:tmdbType(kind,d),
    tmdbVote:isNum(d.vote_average)&&d.vote_count>20?d.vote_average:null,tmdbVotes:d.vote_count||0,geo:tmdbGeo(kind,d)};
  o.relDate=d.release_date||d.first_air_date||"";
  if(d.belongs_to_collection)o.coll={id:d.belongs_to_collection.id,name:d.belongs_to_collection.name};
  if(kind==="movie"){o.series=false;o.duration=d.runtime||null}
  else{o.series=true;const ss=(d.seasons||[]).filter(s=>s.season_number>0&&s.episode_count>0).sort((a,b)=>a.season_number-b.season_number);
    o.seasonsTotal=d.number_of_seasons||ss.length||null;o.episodes=d.number_of_episodes||null;o.seasonEpisodes=ss.map(s=>s.episode_count);
    const rt=(d.episode_run_time||[]).filter(Boolean);const lo=Math.min(...rt),hi=Math.max(...rt);
    o.episodeDuration=rt.length?(lo===hi?lo:`${lo}-${hi}`):(d.last_episode_to_air?.runtime||null)}
  return o;
}

/* ============ «Может понравиться»: рекомендации TMDB по нашим лучшим оценкам ============ */
const RECOK="kinoteka.reco.v1";
const RECO={sig:"",st:"idle",list:[],msg:"",seeds:[]};
const recoKey=(t,id)=>t+":"+id;
function recoWho(){return UI.recoWho&&DB.raters.includes(UI.recoWho)?UI.recoWho:null}
function recoSeeds(){
  const who=recoWho();
  return DB.items.filter(i=>i.tmdb&&i.tmdb.id&&(i.status!=="planned"&&i.status!=="proposed")).map(it=>({it,s:itemScore(it,who)}))
    .filter(x=>isNum(x.s)&&x.s>=3.8).sort((a,b)=>b.s-a.s).slice(0,10);
}
function recoHave(){const h=new Set(),t=new Set();for(const i of DB.items){if(i.tmdb)h.add(recoKey(i.tmdb.type,i.tmdb.id));t.add(normT(i.title));if(i.ext?.en)t.add(normT(i.ext.en))}
  for(const k of DB.recoHide||[])h.add(k);return{h,t}}
async function recoLoad(force){
  const seeds=recoSeeds();RECO.seeds=seeds;
  const sig=(apiKey("tmdb")?"k":"-")+(recoWho()||"*")+"|"+seeds.map(x=>x.it.tmdb.type+x.it.tmdb.id+":"+x.s.toFixed(1)).join(",");
  if(!force&&RECO.sig===sig&&RECO.st!=="idle")return;
  RECO.sig=sig;
  if(!apiKey("tmdb")){RECO.st="nokey";recoPaint();return}
  if(!seeds.length){RECO.st="noseed";recoPaint();return}
  if(!force){try{const c=JSON.parse(localStorage.getItem(RECOK)||"null");if(c&&c.sig===sig&&Date.now()-c.at<3*864e5){RECO.raw=c.raw;RECO.st="ok";recoBuild();recoPaint();return}}catch(e){logErr("Кэш рекомендаций (чтение)",e,1)}}
  RECO.st="loading";recoPaint();const my=sig;
  try{
    const raw=[];
    for(const {it,s} of seeds){
      const r=await tmdbGet(`/${it.tmdb.type}/${it.tmdb.id}/recommendations`,{language:"ru-RU",page:1});
      raw.push({from:it.id,s,res:(r.results||[]).slice(0,20).map(x=>({t:x.media_type||it.tmdb.type,id:x.id,title:x.title||x.name,orig:x.original_title||x.original_name,
        y:String(x.release_date||x.first_air_date||"").slice(0,4),p:x.poster_path,v:x.vote_average,vc:x.vote_count,g:x.genre_ids||[],lang:x.original_language,oc:x.origin_country||[],ov:x.overview||""}))});
      if(RECO.sig!==my)return;
    }
    RECO.raw=raw;RECO.st="ok";try{localStorage.setItem(RECOK,JSON.stringify({sig,at:Date.now(),raw}))}catch(e){logErr("Кэш рекомендаций (запись)",e,1)}
    recoBuild();
  }catch(e){if(RECO.sig!==my)return;RECO.st="err";RECO.msg=e.message==="Failed to fetch"?"нет связи с TMDB":e.message}
  recoPaint();
}
/* склейка: чем выше наша оценка источника и чем выше позиция в его рекомендациях, тем больше вес; совпадения по нескольким источникам складываются */
function recoBuild(){
  const {h,t}=recoHave(),M=new Map();
  for(const {from,s,res} of RECO.raw||[]){const w=Math.max(.3,s-3);
    res.forEach((x,rank)=>{const k=recoKey(x.t,x.id);if(h.has(k)||t.has(normT(x.title))||t.has(normT(x.orig)))return;if((x.vc||0)<30)return;
      const m=M.get(k)||{...x,k,score:0,from:[]};m.score+=w*(1-rank/24);if(!m.from.includes(from))m.from.push(from);M.set(k,m)})}
  const L=[...M.values()].map(m=>({...m,score:m.score*(.55+(m.v||0)/20)})).sort((a,b)=>b.score-a.score).slice(0,14);
  const mx=L.length?L[0].score:1;L.forEach(m=>m.pct=Math.round(55+45*m.score/mx));
  RECO.list=L;
}
function recoKind(x){const anim=x.g.includes(16),jp=x.oc.includes("JP")||x.lang==="ja";return x.t==="tv"?(anim?(jp?"аниме":"мультсериал"):"сериал"):(anim?(jp?"аниме":"мультфильм"):"фильм")}
function recoInner(){
  const who=recoWho();
  const head=`<div class="rhead"><h3>Может понравиться</h3>
    <div class="seg sm"><button data-reco-who="" class="${!who?"on":""}">Нам</button>${DB.raters.map(n=>`<button data-reco-who="${esc(n)}" class="${who===n?"on":""}">${esc(n)}</button>`).join("")}</div>
    <div class="sp"></div>${RECO.st==="ok"||RECO.st==="err"?`<button class="btn sm ghost" data-reco-ref title="Обновить подборку">↻</button>`:""}<button class="btn sm ghost" data-reco-tog title="${UI.recoOff?"Развернуть":"Свернуть"}">${UI.recoOff?"▾":"▴"}</button></div>`;
  if(UI.recoOff)return head;
  const seedNames=RECO.seeds.slice(0,4).map(x=>"«"+esc(x.it.title)+"»").join(", ");
  let body="";
  if(RECO.st==="nokey")body=`<p class="rnote">Добавьте ключ TMDB во вкладке <a href="#data">«Данные»</a> — и здесь появятся фильмы и сериалы, похожие на то, что вы оценили выше всего.</p>`;
  else if(RECO.st==="noseed")body=`<p class="rnote">Пока не на что опереться: нужны записи с оценкой от 3.8${who?" у "+esc(who):""}.</p>`;
  else if(RECO.st==="err")body=`<p class="rnote">⚠ Не удалось загрузить: ${esc(RECO.msg)}</p>`;
  else if(RECO.st==="loading"||RECO.st==="idle")body=`<div class="rrow">${Array.from({length:7},()=>`<div class="rc sk"><div class="rp"></div><div class="rb"><i></i><i></i></div></div>`).join("")}</div>`;
  else if(!RECO.list.length)body=`<p class="rnote">Всё похожее уже есть у вас в списке 🙂</p>`;
  else body=`<p class="rnote">По мотивам ${seedNames}${RECO.seeds.length>4?` и ещё ${RECO.seeds.length-4}`:""} · процент — насколько сильно совпадает с вашими любимыми</p>
    <div class="rrow">${RECO.list.map(x=>{const fr=x.from.map(id=>itemById(id)?.title).filter(Boolean);
      return `<div class="rc" title="${esc(x.ov)}">
        <a class="rp" href="https://www.themoviedb.org/${x.t}/${x.id}?language=ru-RU" target="_blank" rel="noopener">${x.p?`<img src="${tmdbImg(x.p,"w342")}" alt="" loading="lazy">`:`<span class="ph0">${esc(initials(x.title))}</span>`}<span class="rpct">${x.pct}%</span></a>
        <div class="rb"><b>${esc(x.title)}</b><span class="dim">${x.y?x.y+" · ":""}${recoKind(x)}${isNum(x.v)&&x.v>0?" · ★ "+x.v.toFixed(1):""}</span>
          <span class="rwhy">похоже на ${fr.slice(0,2).map(t=>"«"+esc(t)+"»").join(", ")}${fr.length>2?" +"+(fr.length-2):""}</span>
          <div class="ract"><button class="btn sm" data-reco-add="${x.k}">＋ В планы</button><button class="btn sm ghost icon" data-reco-hide="${x.k}" title="Не интересно">✕</button></div></div></div>`}).join("")}</div>`;
  return head+body;
}
function recoHTML(){return `<section class="panel reco" id="reco">${recoInner()}</section>`}
function recoPaint(){const el=$("#reco");if(el)el.innerHTML=recoInner()}
async function recoAdd(k){
  const x=RECO.list.find(r=>r.k===k);if(!x)return;
  const [t,id]=k.split(":");toast("Добавляю «"+x.title+"»…");
  try{const it=await tmdbNewItem(t,id);DB.items.push(it);RECO.list=RECO.list.filter(r=>r.k!==k);commit();toast("✓ «"+it.title+"» — в планах")}
  catch(e){toast("⚠ "+(e.message==="Failed to fetch"?"нет связи с TMDB":e.message))}
}
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-reco-add],[data-reco-hide],[data-reco-who],[data-reco-ref],[data-reco-tog]");if(!b||!b.closest("#reco"))return;
  e.preventDefault();
  if(b.dataset.recoAdd){b.disabled=true;recoAdd(b.dataset.recoAdd);return}
  if(b.dataset.recoHide){DB.recoHide=[...new Set([...(DB.recoHide||[]),b.dataset.recoHide])];RECO.list=RECO.list.filter(r=>r.k!==b.dataset.recoHide);save();recoPaint();return}
  if(b.dataset.recoWho!==undefined){UI.recoWho=b.dataset.recoWho;saveUI();recoLoad();return}
  if(b.dataset.recoRef!==undefined){recoLoad(true);return}
  if(b.dataset.recoTog!==undefined){UI.recoOff=!UI.recoOff;saveUI();recoPaint();if(!UI.recoOff)recoLoad()}
});
function recoEnsure(){if(UI.tab!=="catalog"||UI.recoOff)return;if(RECO.st==="ok"){const before=RECO.list.length;recoBuild();if(RECO.list.length!==before)recoPaint()}recoLoad()}
/* постеры для записей с tmdb-id, но без картинки (например, Ван Пис) */
async function fillPosters(silent){
  if(!apiKey("tmdb")||fillPosters.busy)return 0;fillPosters.busy=true;let n=0;
  try{for(const it of DB.items.filter(i=>i.tmdb&&i.tmdb.id&&!i.poster)){
    try{const d=await tmdbGet(`/${it.tmdb.type}/${it.tmdb.id}`,{language:"ru-RU"});const ps=d.poster_path||(await tmdbGet(`/${it.tmdb.type}/${it.tmdb.id}`)).poster_path;
      if(ps&&!it.poster){it.poster=tmdbImg(ps);n++}}catch(e){if(/ключ/.test(e.message))break}}}
  finally{fillPosters.busy=false}
  if(n){commit();if(!silent)toast(`Добавлены постеры: ${n}`)}return n;
}
async function omdbById(imdbId){
  const k=apiKey("omdb");if(!k||!imdbId)return null;
  const r=await (await fetch(`https://www.omdbapi.com/?apikey=${encodeURIComponent(k)}&i=${encodeURIComponent(imdbId)}`)).json();
  if(r.Response!=="True")return null;
  const im=parseFloat(r.imdbRating),mc=parseInt(r.Metascore),rt=(r.Ratings||[]).find(x=>x.Source==="Rotten Tomatoes");
  return {imdb:isFinite(im)?im:null,mc:isFinite(mc)?mc:null,rt:rt?parseInt(rt.Value):null};
}
async function malScore(q){try{const r=await (await fetch(`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(q)}&limit=1`)).json();const a=r.data&&r.data[0];return a&&isNum(a.score)?a.score:null}catch(e){return null}}
/* подключение к форме «Новая запись / Изменить» */
function bindAutofill(d,isNew,onPick){
  const inp=$("#eTitle",d),box=$("#eFind",d),st=$("#eFindSt",d);let t=null,seq=0,lastQ="",open=false;
  const close=()=>{box.hidden=true;open=false};
  const has=x=>DB.items.find(i=>i.tmdb&&i.tmdb.id===x.id&&i.tmdb.type===x.media_type);
  async function run(q,force){
    q=q.trim();if(q.length<2||(!force&&q===lastQ))return;lastQ=q;
    if(!apiKey("tmdb")){st.innerHTML=`🔎 Чтобы данные подтягивались сами, добавьте ключ TMDB во вкладке <a href="#data" data-close>«Данные»</a>.`;return}
    const my=++seq;st.textContent="🔎 Ищу…";
    try{const R=await tmdbSearch(q);if(my!==seq)return;
      if(!R.length){st.textContent="Ничего не нашлось — можно заполнить вручную";close();return}
      st.textContent="Выберите вариант — остальное заполнится само";
      box.innerHTML=R.map(x=>{const ti=x.title||x.name,or=x.original_title||x.original_name,y=String(x.release_date||x.first_air_date||"").slice(0,4),ex=has(x);
        return `<button type="button" data-tk="${x.media_type}" data-tid="${x.id}">${x.poster_path?`<img src="${tmdbImg(x.poster_path,"w92")}" alt="">`:`<span class="noimg">?</span>`}
          <span><b>${esc(ti)}</b>${y?` <span class="dim">${y}</span>`:""}<br><span class="dim">${or&&or!==ti?esc(or)+" · ":""}${x.media_type==="tv"?"сериал":"фильм"}${isNum(x.vote_average)&&x.vote_count>20?" · ★ "+x.vote_average.toFixed(1):""}</span>${ex?` <span class="tex">уже в списке</span>`:""}</span></button>`}).join("");
      box.hidden=false;open=true;
    }catch(e){if(my===seq){st.textContent="⚠ "+(e.message==="Failed to fetch"?"нет связи с TMDB":e.message);close()}}
  }
  inp.addEventListener("input",()=>{if(!isNew)return;clearTimeout(t);t=setTimeout(()=>run(inp.value),450)});
  inp.addEventListener("keydown",e=>{if(e.key==="Escape"&&open){e.preventDefault();e.stopPropagation();close()}if(e.key==="Enter"){e.preventDefault();clearTimeout(t);run(inp.value,true)}});
  $("#eFindBtn",d).addEventListener("click",()=>{clearTimeout(t);run(inp.value||"",true)});
  d.addEventListener("click",e=>{if(open&&!e.target.closest("#eFind,#eTitle,#eFindBtn"))close()},{signal:d._ac.signal});
  box.addEventListener("click",async e=>{const b=e.target.closest("[data-tid]");if(!b)return;close();
    const kind=b.dataset.tk,id=+b.dataset.tid;
    const ex=DB.items.find(i=>i.tmdb&&i.tmdb.id===id&&i.tmdb.type===kind);
    if(ex&&isNew&&!confirm(`«${ex.title}» уже есть в списке. Всё равно добавить ещё раз?`))return;
    st.textContent="⏳ Загружаю данные…";const my=++seq;
    try{const o=await tmdbDetails(kind,id);if(my!==seq)return;
      const parts=["✓ TMDB"];
      const [om,mal]=await Promise.all([omdbById(o.imdbId).catch(()=>null),o.type==="Аниме"?malScore(o.en||o.title):null]);
      if(om)o.ext=om;if(isNum(mal))o.ext=Object.assign(o.ext||{},{mal});
      if(o.ext){for(const s of WSRC)if(isNum(o.ext[s.k]))parts.push(`${s.s||s.n} ${s.fmt(o.ext[s.k])}`)}
      else if(!apiKey("omdb")&&o.imdbId)parts.push(`<span class="dim">для IMDb/RT/MC добавьте ключ OMDb во вкладке «Данные»</span>`);
      if(isNum(o.tmdbVote))parts.push(`<span class="dim">TMDB ★ ${o.tmdbVote.toFixed(1)}</span>`);
      onPick(o);st.innerHTML=parts.join(" · ");
    }catch(e){if(my===seq)st.textContent="⚠ "+(e.message==="Failed to fetch"?"нет связи с TMDB":e.message)}
  });
}

/* ============ теги ============ */
const allTags=()=>{const m=new Map();DB.items.forEach(i=>(i.tags||[]).forEach(t=>m.set(t,(m.get(t)||0)+1)));return [...m.entries()].sort((a,b)=>b[1]-a[1]||cmpRu(a[0],b[0]))};
const tagChips=(it,max=3)=>(it.tags||[]).length?`<div class="tags">${it.tags.slice(0,max).map(t=>`<span class="tg">#${esc(t)}</span>`).join("")}${it.tags.length>max?`<span class="tg">+${it.tags.length-max}</span>`:""}</div>`:"";
const parseTags=s=>[...new Set(String(s||"").split(/[,#\n]+/).map(t=>t.trim().replace(/\s+/g," ")).filter(Boolean))];

/* ============ время оценок ============ */
const hasAnyR=r=>!!r&&(CATS.some(c=>isNum(r[c.k]))||isNum(r.ov));
function fmtAt(iso,withTime=true){if(!iso)return"";const d=new Date(iso);if(isNaN(d))return"";return d.toLocaleDateString("ru-RU",{day:"numeric",month:"short",year:"numeric"})+(withTime?", "+d.toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"}):"")}
function ratedAtLine(R,skip){if(skip||!R)return"";const L=DB.raters.map(n=>R[n]?.at?`${esc(n)} — ${fmtAt(R[n].at)}`:null).filter(Boolean);return L.length?`<p class="dim" style="font-size:12.5px;margin:6px 0 0">🕓 Оценено: ${L.join(" · ")}</p>`:""}

/* ============ мировые оценки ============ */
const WSRC=[
  {k:"imdb",n:"IMDb",f:v=>v/2,fmt:v=>v.toFixed(1),c:"#f5c518"},
  {k:"rt",n:"Rotten Tomatoes",s:"RT",f:v=>v/20,fmt:v=>Math.round(v)+"%",c:"#fa320a"},
  {k:"mc",n:"Metacritic",s:"MC",f:v=>v/20,fmt:v=>String(Math.round(v)),c:"#66cc33"},
  {k:"mal",n:"MyAnimeList",s:"MAL",f:v=>v/2,fmt:v=>v.toFixed(2),c:"#2e51a2"}];
function worldParts(it){const e=it&&it.ext;if(!e)return[];return WSRC.filter(s=>isNum(e[s.k])).map(s=>({...s,raw:e[s.k],v:s.f(e[s.k])}))}
function worldScore(it,src){const P=worldParts(it);if(src&&src!=="all"){const p=P.find(x=>x.k===src);return p?p.v:null}return P.length?avg(P.map(x=>x.v)):null}
function extLine(it){return worldParts(it).map(p=>`${p.s||p.n} ${p.fmt(p.raw)}`).join(" · ")}
function extChip(it){const e=it.ext;if(!e)return"";if(isNum(e.imdb))return `<span class="tag ext" title="${esc(extLine(it))}">IMDb ${e.imdb.toFixed(1)}</span>`;if(isNum(e.mal))return `<span class="tag ext" title="${esc(extLine(it))}">MAL ${e.mal.toFixed(2)}</span>`;if(isNum(e.rt))return `<span class="tag ext" title="${esc(extLine(it))}">RT ${e.rt}%</span>`;return""}
function worldBlock(it,ours){
  const P=worldParts(it);const w=worldScore(it);
  if(!P.length)return it.status==="planned"?"":`<div class="dsec" data-noshot><h4>Мировые оценки</h4><p class="dim" style="font-size:13px;margin:0">Нет данных. Их можно вписать в «✎ Изменить» или подтянуть во вкладке «Данные».</p></div>`;
  const dlt=isNum(ours)&&isNum(w)?ours-w:null;
  return `<div class="dsec"><h4>Мировые оценки</h4><div class="wrow">${P.map(p=>`<div class="wpill" style="--wc:${p.c}"><span>${p.s||p.n}</span><b>${p.fmt(p.raw)}</b></div>`).join("")}
    <div class="wpill tot"><span>Мир (0–5)</span><b>${f1(w)}</b></div>${isNum(dlt)?`<div class="wpill tot"><span>Мы − мир</span><b style="color:${Math.abs(dlt)<.25?"var(--tx)":dlt>0?"var(--ok)":"var(--bad)"}">${dlt>0?"+":""}${f1(dlt)}</b></div>`:""}</div>
    <p class="dim" style="font-size:12px;margin:6px 0 0">Всё приведено к шкале 0–5: IMDb и MAL ÷ 2, RT и Metacritic ÷ 20.${it.kind==="series"&&(isNum(it.ext?.rt)||isNum(it.ext?.mc))?" RT и Metacritic у сериалов — по 1 сезону.":""}${it.ext?.at?" Обновлено "+fmtAt(it.ext.at,false)+".":""}${it.ext?.imdbId?` <a href="https://www.imdb.com/title/${esc(it.ext.imdbId)}/" target="_blank" rel="noopener" data-noshot>IMDb ↗</a>`:""}</p></div>`;
}
function applyWorld(db){
  const titles={};SEED.items.forEach(i=>titles[i.id]=normT(i.title));titles.op1=normT("Ван Пис");
  let n=0;
  for(const [sid,d] of Object.entries(WORLD)){
    const it=db.items.find(i=>i.id===sid&&normT(i.title)===titles[sid])||db.items.find(i=>normT(i.title)===titles[sid]);if(!it)continue;
    it.ext=it.ext||{};let ch=false;
    for(const k of ["en","imdb","rt","mc","mal"])if(d[k]!=null&&(it.ext[k]==null||it.ext[k]==="")){it.ext[k]=d[k];ch=true}
    if(ch){it.ext.src=it.ext.src||"встроено (2026)";n++}
  }
  db.worldApplied=1;return n;
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function refreshWorld(){
  const key=apiKey("omdb");if(!key){toast("Сначала вставьте ключ OMDb");return}
  if(refreshWorld.busy)return;refreshWorld.busy=true;
  const L=DB.items.filter(i=>i.ext?.imdbId||i.ext?.en);let ok=0,miss=[];
  for(let k=0;k<L.length;k++){const it=L[k];
    toast(`OMDb: ${k+1} из ${L.length} · ${it.title}`);
    try{
      const q=it.ext.imdbId?`i=${encodeURIComponent(it.ext.imdbId)}`:`t=${encodeURIComponent(it.ext.en)}&type=${it.kind==="series"?"series":"movie"}`;
      let r=await (await fetch(`https://www.omdbapi.com/?apikey=${encodeURIComponent(key)}&${q}${!it.ext.imdbId&&it.year?"&y="+it.year:""}`)).json();
      if(r.Response!=="True"&&!it.ext.imdbId&&it.year)r=await (await fetch(`https://www.omdbapi.com/?apikey=${encodeURIComponent(key)}&${q}`)).json();
      if(r.Error&&/invalid api key|limit/i.test(r.Error)){toast("OMDb: "+r.Error);break}
      if(r.Response==="True"){
        const im=parseFloat(r.imdbRating),mc=parseInt(r.Metascore),rt=(r.Ratings||[]).find(x=>x.Source==="Rotten Tomatoes");
        if(isFinite(im))it.ext.imdb=im;if(isFinite(mc))it.ext.mc=mc;if(rt)it.ext.rt=parseInt(rt.Value);
        if(r.imdbID)it.ext.imdbId=r.imdbID;it.ext.at=new Date().toISOString();it.ext.src="OMDb";ok++}
      else miss.push(it.title);
    }catch(e){toast("Сеть недоступна: "+e.message);break}
    await sleep(120);
  }
  refreshWorld.busy=false;commit();toast(`Обновлено: ${ok}${miss.length?` · не найдено: ${miss.length}`:""}`);
  if(miss.length)console.info("OMDb не нашёл:",miss);
}
async function refreshMal(){
  const L=DB.items.filter(i=>i.type==="Аниме"&&(i.ext?.en||i.title));let ok=0;
  for(const it of L){toast(`MyAnimeList: ${it.title}`);
    try{const r=await (await fetch(`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(it.ext?.en||it.title)}&limit=1`)).json();const a=r.data&&r.data[0];
      if(a&&isNum(a.score)){it.ext=it.ext||{};it.ext.mal=a.score;it.ext.at=new Date().toISOString();ok++}}catch(e){toast("Сеть недоступна: "+e.message);break}
    await sleep(700)}
  commit();toast(`MyAnimeList: обновлено ${ok} из ${L.length}`);
}
function ourEntries(){return DB.items.filter(i=>(i.status!=="planned"&&i.status!=="proposed")).map(it=>({it,o:itemScore(it),per:Object.fromEntries(DB.raters.map(r=>[r,itemScore(it,r)]))})).filter(x=>isNum(x.o))}
function vWorld(){
  const src=UI.wSrc||"all",who=UI.wWho!=="all"&&DB.raters.includes(UI.wWho)?UI.wWho:null;
  const ours=x=>who?x.per[who]:x.o;
  const E=ourEntries();const P=E.map(x=>({...x,u:ours(x),w:worldScore(x.it,src)})).filter(x=>isNum(x.u)&&isNum(x.w));
  const srcBtns=[["all","Сводная"],...WSRC.map(s=>[s.k,s.s||s.n])];
  const head=`<div class="ptitle"><div><h1>Мы и мир</h1><p>Наши оценки против IMDb, Rotten Tomatoes, Metacritic и MyAnimeList · всё в шкале 0–5</p></div>
    <div class="row"><div class="seg" data-ui="wSrc">${srcBtns.map(([k,n])=>`<button data-v="${k}" class="${src===k?"on":""}">${n}</button>`).join("")}</div>
    <div class="seg" data-ui="wWho"><button data-v="all" class="${!who?"on":""}">Мы</button>${DB.raters.map(n=>`<button data-v="${esc(n)}" class="${who===n?"on":""}">${esc(n)}</button>`).join("")}</div></div></div>`;
  if(P.length<3)return head+`<div class="empty">Мало записей, где есть и наша оценка, и ${src==="all"?"мировая":WSRC.find(s=>s.k===src).n}. Выберите другой источник или обновите данные во вкладке «Данные».</div>`;
  const mu=avg(P.map(x=>x.u)),mw=avg(P.map(x=>x.w)),shift=mu-mw;
  P.forEach(x=>{x.d=x.u-x.w;x.rel=x.d-shift});
  const r=pearson(P.map(x=>x.u),P.map(x=>x.w));
  const close=P.filter(x=>Math.abs(x.rel)<=.5).length,pct=Math.round(close/P.length*100);
  const rTxt=r==null?"—":r>=.7?"очень похоже на мир":r>=.45?"в целом совпадаем":r>=.2?"совпадаем слабо":"у нас свой взгляд";
  const perR=DB.raters.map(n=>{const Q=E.map(x=>({u:x.per[n],w:worldScore(x.it,src)})).filter(q=>isNum(q.u)&&isNum(q.w));return{n,k:Q.length,r:pearson(Q.map(q=>q.u),Q.map(q=>q.w)),sh:avg(Q.map(q=>q.u-q.w))}});
  const best=[...perR].filter(x=>x.r!=null).sort((a,b)=>b.r-a.r)[0];
  const cA="var(--ui)",cB="var(--wld)";
  const up=[...P].sort((a,b)=>b.rel-a.rel).filter(x=>x.rel>.15).slice(0,8),down=[...P].sort((a,b)=>a.rel-b.rel).filter(x=>x.rel<-.15).slice(0,8);
  const row=(x,extra)=>`<div class="r" data-open="${x.it.id}"><div class="mini" style="width:26px;height:38px">${posterHTML(x.it,false)}</div><span class="x">${esc(x.it.title)}</span>${extra}</div>`;
  const pair=x=>`${scBadge(x.u,"sm")}<span class="dim" style="font-size:12px">мир</span><span class="wsc">${f1(x.w)}</span>`;
  const grp=key=>{const m=new Map();P.forEach(x=>(key(x.it)||[]).forEach(g=>{const e=m.get(g)||{g,u:[],w:[]};e.u.push(x.u);e.w.push(x.w);m.set(g,e)}));return [...m.values()].filter(e=>e.u.length>=2).map(e=>({g:e.g,n:e.u.length,u:avg(e.u),w:avg(e.w),rel:avg(e.u)-avg(e.w)-shift})).sort((a,b)=>b.rel-a.rel)};
  const dv=d=>{const w=Math.min(50,Math.abs(d)/1.2*50);return `<div class="dvb"><i style="${d>=0?`left:50%;width:${w}%;background:${cA}`:`right:50%;width:${w}%;background:${cB}`}"></i><b></b></div>`};
  const gt=(L,h)=>L.length?`<div style="overflow:auto hidden"><table class="t tt2"><thead><tr><th>${h}</th><th class="c">n</th><th class="c">Мы</th><th class="c">Мир</th><th style="width:34%">Мы ↔ мир</th></tr></thead><tbody>${L.map(x=>`<tr style="cursor:default"><td>${esc(x.g)}</td><td class="c dim">${x.n}</td><td class="c">${scBadge(x.u,"sm")}</td><td class="c"><span class="wsc">${f1(x.w)}</span></td><td>${dv(x.rel)}</td></tr>`).join("")}</tbody></table></div>`:`<p class="dim">Недостаточно данных.</p>`;
  const S={rel:(a,b)=>b.rel-a.rel,title:(a,b)=>cmpRu(a.it.title,b.it.title),w:(a,b)=>b.w-a.w,u:(a,b)=>b.u-a.u};
  const T=[...P].sort(S[UI.wSort]||S.rel);
  const cell=(it,k)=>{const p=worldParts(it).find(x=>x.k===k);return p?`<span style="color:${src===k?"var(--tx)":"var(--tx2)"};font-weight:${src===k?800:600}">${p.fmt(p.raw)}</span>`:`<span class="dim">—</span>`};
  const noData=E.filter(x=>!isNum(worldScore(x.it,src))).length;
  return head+`
  <div class="thero">
    <div class="th-l"><div class="th-n" style="color:${cA}">${who?esc(who):"Мы"}</div><div class="th-avg">${f2(mu)}</div><div class="dim">наша средняя</div></div>
    <div class="th-c"><div class="th-ring" style="--p:${pct}"><b>${pct}%</b></div><div class="th-cap">совпадаем с миром ±0,5<br>(с поправкой на нашу щедрость)</div></div>
    <div class="th-r"><div class="th-n" style="color:${cB}">${src==="all"?"Мир":esc(WSRC.find(s=>s.k===src).n)}</div><div class="th-avg">${f2(mw)}</div><div class="dim">средняя мира</div></div>
    <button class="btn sm ghost shotbtn" data-shot=".thero" data-shot-title="Мы и мир" data-noshot><i class="ico ico-cam"></i></button>
  </div>
  <div class="kpis">
    <div class="kpi"><span>Корреляция</span><b>${r==null?"—":r.toFixed(2).replace(".",",")}</b><em>${rTxt}</em></div>
    <div class="kpi"><span>Мы щедрее мира</span><b>${shift>0?"+":""}${f2(shift).replace(".",",")}</b><em>балла в среднем</em></div>
    <div class="kpi"><span>Ближе к миру</span><b style="font-size:19px">${best?esc(best.n):"—"}</b><em>${perR.map(x=>`${esc(x.n)} r=${x.r==null?"—":x.r.toFixed(2).replace(".",",")}`).join(" · ")}</em></div>
    <div class="kpi"><span>Сравнено</span><b>${P.length}</b><em>${noData?`без мировых данных: ${noData}`:"все записи с данными"}</em></div>
  </div>
  <div class="sgrid">
    <div class="sbox shot"><h3>Карта: мир ↔ мы <button class="btn sm ghost" data-shot=".sbox" data-noshot><i class="ico ico-cam"></i></button></h3><div class="lg" style="margin:-6px 0 8px"><span><i style="background:${cA}"></i>нам нравится больше</span><span><i style="background:${cB}"></i>миру больше</span><span><i style="background:var(--tx2)"></i>совпадаем</span></div>${worldScatter(P,shift,cA,cB,src)}</div>
    <div class="sbox shot"><h3>По источникам <button class="btn sm ghost" data-shot=".sbox" data-noshot><i class="ico ico-cam"></i></button></h3>${WSRC.map(s=>{const Q=E.map(x=>({u:ours(x),w:worldScore(x.it,s.k)})).filter(q=>isNum(q.u)&&isNum(q.w));if(Q.length<3)return"";const rr=pearson(Q.map(q=>q.u),Q.map(q=>q.w));const a=avg(Q.map(q=>q.u)),b=avg(Q.map(q=>q.w));return `<div class="tcat"><div class="tcat-h"><span style="color:${s.c}">● ${s.n}</span><span class="dim">${Q.length} зап. · r = ${rr==null?"—":rr.toFixed(2).replace(".",",")}</span></div>
      <div class="hb" style="margin:3px 0"><span class="dim" style="font-size:12px">${who?esc(who):"Мы"}</span><div class="tr"><i style="width:${a/5*100}%;background:${cA}"></i></div><b>${f2(a)}</b></div>
      <div class="hb" style="margin:3px 0"><span class="dim" style="font-size:12px">${s.s||s.n}</span><div class="tr"><i style="width:${b/5*100}%;background:${s.c}"></i></div><b>${f2(b)}</b></div></div>`}).join("")}
      <p class="dim" style="font-size:12.5px;margin:10px 0 0">r — насколько порядок наших оценок совпадает с порядком у источника (1 — идеально, 0 — никак).</p></div>
    <div class="sbox shot"><h3>Нам нравится больше, чем миру <button class="btn sm ghost" data-shot=".sbox" data-noshot><i class="ico ico-cam"></i></button></h3><div class="lst">${up.map(x=>row(x,`<span class="dim" style="font-size:12px">+${f1(x.rel)}</span>${pair(x)}`)).join("")||`<p class="dim">Таких нет</p>`}</div></div>
    <div class="sbox shot"><h3>Миру нравится больше, чем нам <button class="btn sm ghost" data-shot=".sbox" data-noshot><i class="ico ico-cam"></i></button></h3><div class="lst">${down.map(x=>row(x,`<span class="dim" style="font-size:12px">${f1(x.rel)}</span>${pair(x)}`)).join("")||`<p class="dim">Таких нет</p>`}</div></div>
    <div class="sbox shot"><h3>По типам <button class="btn sm ghost" data-shot=".sbox" data-noshot><i class="ico ico-cam"></i></button></h3>${gt(grp(it=>[it.type]),"Тип")}</div>
    <div class="sbox shot"><h3>По жанрам <button class="btn sm ghost" data-shot=".sbox" data-noshot><i class="ico ico-cam"></i></button></h3>${gt(grp(it=>it.genres).slice(0,12),"Жанр")}</div>
  </div>
  <p class="dim" style="font-size:12.5px;margin:14px 0 18px">«Больше/меньше, чем миру» считается с поправкой на общий сдвиг: мы в среднем ставим на ${f2(Math.abs(shift)).replace(".",",")} ${shift>=0?"выше":"ниже"}, поэтому сравниваем не сырые числа, а то, насколько запись выделяется у нас и у мира.</p>
  <div class="toolbar"><h3 style="font-size:16px">Все записи</h3><div class="sp"></div><select class="inp" data-uis="wSort">${[["rel","По расхождению"],["u","По нашей оценке"],["w","По мировой оценке"],["title","По названию"]].map(([k,n])=>`<option value="${k}" ${(UI.wSort||"rel")===k?"selected":""}>${n}</option>`).join("")}</select><button class="btn sm" data-shot="#wtbl" data-shot-title="Мы и мир"><i class="ico ico-cam"></i></button></div>
  <div id="wtbl" class="tbl-wrap"><table class="t"><thead><tr><th>Название</th><th class="c">${who?esc(who):"Мы"}</th>${WSRC.map(s=>`<th class="c">${s.s||s.n}</th>`).join("")}<th class="c">Мир</th><th class="c" title="С поправкой на общий сдвиг">Δ</th></tr></thead><tbody>
    ${lazyHTML("world",T,x=>`<tr data-open="${x.it.id}"><td><div class="tt"><div class="mini">${posterHTML(x.it,false)}</div><div><b>${esc(x.it.title)}</b>${x.it.ext?.en?`<div class="gen">${esc(x.it.ext.en)}</div>`:""}</div></div></td><td class="c">${scBadge(x.u,"sm")}</td>${WSRC.map(s=>`<td class="c">${cell(x.it,s.k)}</td>`).join("")}<td class="c"><span class="wsc">${f1(x.w)}</span></td><td class="c" style="font-weight:800;color:${Math.abs(x.rel)<.25?"var(--tx2)":x.rel>0?"var(--ok)":"var(--bad)"}">${x.rel>0?"+":""}${f1(x.rel)}</td></tr>`,"tr")}
  </tbody></table></div>`;
}
function worldScatter(P,shift,cA,cB,src){
  const S=420,p=40,lo=Math.max(0,Math.floor(Math.min(...P.map(x=>Math.min(x.u,x.w)))*2)/2-.5),hi=5;
  const sx=v=>p+(v-lo)/(hi-lo)*(S-2*p),sy=v=>S-p-(v-lo)/(hi-lo)*(S-2*p);
  let o="";for(let v=Math.ceil(lo);v<=hi;v++)o+=`<line x1="${sx(v)}" y1="${p}" x2="${sx(v)}" y2="${S-p}" stroke="var(--line)"/><line x1="${p}" y1="${sy(v)}" x2="${S-p}" y2="${sy(v)}" stroke="var(--line)"/><text x="${sx(v)}" y="${S-p+16}" font-size="11" fill="var(--tx3)" text-anchor="middle">${v}</text><text x="${p-8}" y="${sy(v)+4}" font-size="11" fill="var(--tx3)" text-anchor="end">${v}</text>`;
  o+=`<line x1="${sx(lo)}" y1="${sy(lo)}" x2="${sx(hi)}" y2="${sy(hi)}" stroke="var(--tx3)" stroke-dasharray="4 4"/>`;
  const a=Math.max(lo,lo-shift),b=Math.min(hi,hi-shift);
  o+=`<line x1="${sx(a)}" y1="${sy(a+shift)}" x2="${sx(b)}" y2="${sy(b+shift)}" stroke="var(--ui)" stroke-opacity=".55" stroke-width="2"/>`;
  o+=`<text x="${S/2}" y="${S-6}" font-size="12" fill="var(--tx2)" text-anchor="middle">${src==="all"?"мир":esc(WSRC.find(s=>s.k===src).n)} →</text><text x="12" y="${S/2}" font-size="12" fill="var(--tx2)" text-anchor="middle" transform="rotate(-90 12 ${S/2})">мы →</text>`;
  const jit=x=>(hashStr(x.it.id)%7-3)*0.012;
  o+=P.map(x=>`<circle cx="${sx(x.w+jit(x)).toFixed(1)}" cy="${sy(x.u-jit(x)).toFixed(1)}" r="5.5" fill="${Math.abs(x.rel)<.25?"var(--tx2)":x.rel>0?cA:cB}" fill-opacity=".85" stroke="var(--card)" stroke-width="1.5" data-open="${x.it.id}" style="cursor:pointer"><title>${esc(x.it.title)}: мы ${f1(x.u)}, мир ${f1(x.w)}</title></circle>`).join("");
  return `<svg viewBox="0 0 ${S} ${S}" style="width:100%;max-width:440px;display:block;margin:0 auto">${o}</svg><p class="dim" style="font-size:12.5px;margin:6px 0 0;text-align:center">Пунктир — одинаковые оценки. Сплошная линия — «как мир, но с нашей щедростью».</p>`;
}

/* ============ теги записи ============ */
function openItemTags(id){
  const it=itemById(id);if(!it)return;dlgKeep();
  const d=showDlg(`<div class="dh"><h2>Теги</h2><button class="btn icon ghost" data-close>✕</button></div>
  <div class="db"><p class="muted" style="margin:0 0 10px">${esc(it.title)}</p>
   <div class="form"><div class="f s6"><label>Теги (через запятую)</label><input class="inp" id="iT" value="${esc((it.tags||[]).join(", "))}" placeholder="напр. Нолан, пересмотреть"><div class="chips" id="iTQ" style="margin-top:4px">${allTags().slice(0,24).map(([t])=>`<button type="button" class="chip" data-t="${esc(t)}" style="padding:3px 9px;font-size:12px">#${esc(t)}</button>`).join("")}</div></div></div></div>
  <div class="df"><div class="sp"></div><button class="btn" data-close>Отмена</button><button class="btn pri" id="iOk">Сохранить</button></div>`);
  $("#iTQ",d).onclick=e=>{const b=e.target.closest("[data-t]");if(!b)return;const cur=parseTags($("#iT",d).value);if(!cur.includes(b.dataset.t))cur.push(b.dataset.t);$("#iT",d).value=cur.join(", ")};
  $("#iOk",d).onclick=()=>{it.tags=parseTags($("#iT",d).value);closeDlg();commit();toast("Сохранено")};
}

/* ============ Вкусы ============ */
function pearson(xs,ys){const n=xs.length;if(n<3)return null;const mx=avg(xs),my=avg(ys);let a=0,b=0,c=0;for(let i=0;i<n;i++){const dx=xs[i]-mx,dy=ys[i]-my;a+=dx*dy;b+=dx*dx;c+=dy*dy}return b&&c?a/Math.sqrt(b*c):null}
function vTaste(){
  const R=DB.raters;
  if(R.length<2)return `<div class="ptitle"><div><h1>Вкусы</h1></div></div><div class="empty">Для сравнения нужны минимум два оценщика.</div>`;
  let A=UI.tA&&R.includes(UI.tA)?UI.tA:R[0],B=UI.tB&&R.includes(UI.tB)&&UI.tB!==A?UI.tB:R.find(r=>r!==A);
  const W=DB.items.filter(i=>(i.status!=="planned"&&i.status!=="proposed"));
  const P=W.map(it=>({it,a:itemScore(it,A),b:itemScore(it,B)})).filter(x=>isNum(x.a)&&isNum(x.b)).map(x=>({...x,d:x.a-x.b}));
  if(P.length<2)return `<div class="ptitle"><div><h1>Вкусы</h1></div></div><div class="empty">Мало общих оценок для сравнения.</div>`;
  const ad=avg(P.map(x=>Math.abs(x.d))),md=avg(P.map(x=>x.d)),r=pearson(P.map(x=>x.a),P.map(x=>x.b));
  const close=P.filter(x=>Math.abs(x.d)<=0.5).length,same=P.filter(x=>Math.abs(x.d)<0.05).length;
  const pct=Math.round(close/P.length*100);
  const rTxt=r==null?"—":r>=.7?"очень похожие вкусы":r>=.4?"похожие вкусы":r>=.15?"вкусы немного похожи":"вкусы заметно разные";
  const harsh=Math.abs(md)<0.05?"Ставите в среднем одинаково":`${esc(md>0?A:B)} в среднем ставит на ${f2(Math.abs(md)).replace(".",",")} выше`;
  const cA="var(--acc)",cB="var(--acc2)";
  const cats=CATS.map(c=>{const pa=[],pb=[];W.forEach(it=>{const x=itemCats(it,A)[c.k],y=itemCats(it,B)[c.k];if(isNum(x)&&isNum(y)){pa.push(x);pb.push(y)}});return{c,a:avg(pa),b:avg(pb),ad:avg(pa.map((v,i)=>Math.abs(v-pb[i]))),n:pa.length}});
  const grp=key=>{const m=new Map();P.forEach(x=>(key(x.it)||[]).forEach(g=>{const e=m.get(g)||{g,a:[],b:[]};e.a.push(x.a);e.b.push(x.b);m.set(g,e)}));return [...m.values()].filter(e=>e.a.length>=2).map(e=>({g:e.g,n:e.a.length,a:avg(e.a),b:avg(e.b),d:avg(e.a)-avg(e.b)})).sort((x,y)=>Math.abs(y.d)-Math.abs(x.d))};
  const genres=grp(it=>it.genres),types=grp(it=>[it.type]);
  const mA=[...P].filter(x=>x.d>0.04).sort((x,y)=>y.d-x.d).slice(0,6),mB=[...P].filter(x=>x.d<-0.04).sort((x,y)=>x.d-y.d).slice(0,6);
  const love=P.filter(x=>x.a>=4.7&&x.b>=4.7).sort((x,y)=>(y.a+y.b)-(x.a+x.b)),meh=P.filter(x=>x.a<=3.2&&x.b<=3.2).sort((x,y)=>(x.a+x.b)-(y.a+y.b));
  const row=(x,extra)=>`<div class="r" data-open="${x.it.id}"><div class="mini" style="width:26px;height:38px">${posterHTML(x.it,false)}</div><span class="x">${esc(x.it.title)}</span>${extra}</div>`;
  const pair=x=>`${scBadge(x.a,"sm")}<span class="dim">:</span>${scBadge(x.b,"sm")}`;
  const div=(a,b)=>{const d=(a??0)-(b??0),w=Math.min(50,Math.abs(d)/1.5*50);return `<div class="dvb"><i style="${d>=0?`left:50%;width:${w}%;background:${cA}`:`right:50%;width:${w}%;background:${cB}`}"></i><b></b></div>`};
  const gtable=(L,head)=>L.length?`<div style="overflow:auto hidden"><table class="t tt2"><thead><tr><th>${head}</th><th class="c">n</th><th class="c">${esc(A)}</th><th class="c">${esc(B)}</th><th style="width:30%">Кому больше</th></tr></thead><tbody>${L.map(x=>`<tr style="cursor:default"><td>${esc(x.g)}</td><td class="c dim">${x.n}</td><td class="c">${scBadge(x.a,"sm")}</td><td class="c">${scBadge(x.b,"sm")}</td><td>${div(x.a,x.b)}</td></tr>`).join("")}</tbody></table></div>`:`<p class="dim">Недостаточно данных.</p>`;
  return `<div class="ptitle"><div><h1>Вкусы</h1><p>Насколько совпадают оценки · ${P.length} общих ${plural(P.length,"запись","записи","записей")}</p></div>
    ${R.length>2?`<div class="row"><select class="inp" data-uis="tA">${R.map(n=>`<option ${n===A?"selected":""}>${esc(n)}</option>`).join("")}</select><span class="dim">и</span><select class="inp" data-uis="tB">${R.filter(n=>n!==A).map(n=>`<option ${n===B?"selected":""}>${esc(n)}</option>`).join("")}</select></div>`:""}</div>
  <div class="thero shot" style="--ta:${"var(--acc)"};--tb:${"var(--acc2)"}">
    <div class="th-l"><div class="th-n" style="color:${cA}">${esc(A)}</div><div class="th-avg">${f2(avg(P.map(x=>x.a)))}</div><div class="dim">средняя</div></div>
    <div class="th-c"><div class="th-ring" style="--p:${pct}"><b>${pct}%</b></div><div class="th-cap">оценки отличаются<br>не больше чем на 0,5</div></div>
    <div class="th-r"><div class="th-n" style="color:${cB}">${esc(B)}</div><div class="th-avg">${f2(avg(P.map(x=>x.b)))}</div><div class="dim">средняя</div></div>
    <button class="btn sm ghost shotbtn" data-shot=".thero" data-shot-title="Вкусы: ${esc(A)} и ${esc(B)}" data-noshot><i class="ico ico-cam"></i></button>
  </div>
  <div class="kpis">
    <div class="kpi"><span>Корреляция</span><b>${r==null?"—":r.toFixed(2).replace(".",",")}</b><em>${rTxt}</em></div>
    <div class="kpi"><span>Средняя разница</span><b>${f2(ad).replace(".",",")}</b><em>балла на запись</em></div>
    <div class="kpi"><span>Полных совпадений</span><b>${same}</b><em>из ${P.length}</em></div>
    <div class="kpi"><span>Кто щедрее</span><b style="font-size:17px;line-height:1.3">${harsh}</b></div>
  </div>
  <div class="sgrid">
    <div class="sbox shot"><h3>Карта оценок <span class="row" style="gap:6px"><span class="lg"><span><i style="background:${cA}"></i>${esc(A)} выше</span><span><i style="background:${cB}"></i>${esc(B)} выше</span></span><button class="btn sm ghost" data-shot=".sbox" data-noshot><i class="ico ico-cam"></i></button></span></h3>${tasteScatter(P,A,B,cA,cB)}</div>
    <div class="sbox shot"><h3>По категориям <button class="btn sm ghost" data-shot=".sbox" data-noshot><i class="ico ico-cam"></i></button></h3>
      ${cats.map(x=>`<div class="tcat"><div class="tcat-h"><span>${x.c.ic} ${x.c.n}</span><span class="dim">расхождение ${f2(x.ad).replace(".",",")}</span></div>
        <div class="hb" style="margin:3px 0"><span class="dim" style="font-size:12px">${esc(A)}</span><div class="tr"><i style="width:${(x.a||0)/5*100}%;background:${cA}"></i></div><b>${f2(x.a)}</b></div>
        <div class="hb" style="margin:3px 0"><span class="dim" style="font-size:12px">${esc(B)}</span><div class="tr"><i style="width:${(x.b||0)/5*100}%;background:${cB}"></i></div><b>${f2(x.b)}</b></div></div>`).join("")}
      <p class="dim" style="font-size:12.5px;margin:10px 0 0">Сильнее всего расходитесь в категории «${[...cats].sort((x,y)=>(y.ad||0)-(x.ad||0))[0].c.n}», меньше всего — «${[...cats].sort((x,y)=>(x.ad||9)-(y.ad||9))[0].c.n}».</p></div>
    <div class="sbox shot"><h3>По жанрам <button class="btn sm ghost" data-shot=".sbox" data-noshot><i class="ico ico-cam"></i></button></h3>${gtable(genres.slice(0,12),"Жанр")}</div>
    <div class="sbox shot"><h3>По типам <button class="btn sm ghost" data-shot=".sbox" data-noshot><i class="ico ico-cam"></i></button></h3>${gtable(types,"Тип")}</div>
    <div class="sbox shot"><h3>${esc(A)} ставит выше <button class="btn sm ghost" data-shot=".sbox" data-noshot><i class="ico ico-cam"></i></button></h3><div class="lst">${mA.map(x=>row(x,`<span class="dim" style="font-size:12px">+${f1(x.d)}</span>${pair(x)}`)).join("")||`<p class="dim">Нет таких</p>`}</div></div>
    <div class="sbox shot"><h3>${esc(B)} ставит выше <button class="btn sm ghost" data-shot=".sbox" data-noshot><i class="ico ico-cam"></i></button></h3><div class="lst">${mB.map(x=>row(x,`<span class="dim" style="font-size:12px">+${f1(-x.d)}</span>${pair(x)}`)).join("")||`<p class="dim">Нет таких</p>`}</div></div>
    <div class="sbox shot"><h3>Любим оба <button class="btn sm ghost" data-shot=".sbox" data-noshot><i class="ico ico-cam"></i></button></h3><div class="lst">${love.slice(0,8).map(x=>row(x,pair(x))).join("")||`<p class="dim">Нет записей, где оба поставили 4,7+</p>`}</div></div>
    <div class="sbox shot"><h3>Не зашло обоим <button class="btn sm ghost" data-shot=".sbox" data-noshot><i class="ico ico-cam"></i></button></h3><div class="lst">${meh.slice(0,8).map(x=>row(x,pair(x))).join("")||`<p class="dim">Нет записей, где оба поставили 3,2 и ниже</p>`}</div></div>
  </div>`;
}
function tasteScatter(P,A,B,cA,cB){
  const S=420,p=40,lo=Math.max(0,Math.floor(Math.min(...P.map(x=>Math.min(x.a,x.b)))*2)/2-0.5),hi=5;
  const s=v=>p+(v-lo)/(hi-lo)*(S-2*p),sy=v=>S-p-(v-lo)/(hi-lo)*(S-2*p);
  let o="";for(let v=Math.ceil(lo);v<=hi;v++)o+=`<line x1="${s(v)}" y1="${p}" x2="${s(v)}" y2="${S-p}" stroke="var(--line)"/><line x1="${p}" y1="${sy(v)}" x2="${S-p}" y2="${sy(v)}" stroke="var(--line)"/><text x="${s(v)}" y="${S-p+16}" font-size="11" fill="var(--tx3)" text-anchor="middle">${v}</text><text x="${p-8}" y="${sy(v)+4}" font-size="11" fill="var(--tx3)" text-anchor="end">${v}</text>`;
  o+=`<polygon points="${s(lo)},${sy(lo+.5)} ${s(hi-.5)},${sy(hi)} ${s(hi)},${sy(hi)} ${s(hi)},${sy(hi-.5)} ${s(lo+.5)},${sy(lo)} ${s(lo)},${sy(lo)}" fill="var(--tx)" fill-opacity=".05"/>`;
  o+=`<line x1="${s(lo)}" y1="${sy(lo)}" x2="${s(hi)}" y2="${sy(hi)}" stroke="var(--tx3)" stroke-dasharray="4 4"/>`;
  o+=`<text x="${S/2}" y="${S-6}" font-size="12" fill="var(--tx2)" text-anchor="middle">${esc(A)} →</text><text x="12" y="${S/2}" font-size="12" fill="var(--tx2)" text-anchor="middle" transform="rotate(-90 12 ${S/2})">${esc(B)} →</text>`;
  const jit=x=>(hashStr(x.it.id)%7-3)*0.012;
  o+=P.map(x=>`<circle cx="${s(x.a+jit(x)).toFixed(1)}" cy="${sy(x.b-jit(x)).toFixed(1)}" r="5.5" fill="${Math.abs(x.d)<0.05?"var(--tx2)":x.d>0?cA:cB}" fill-opacity=".85" stroke="var(--card)" stroke-width="1.5" data-open="${x.it.id}" style="cursor:pointer"><title>${esc(x.it.title)}: ${esc(A)} ${f1(x.a)}, ${esc(B)} ${f1(x.b)}</title></circle>`).join("");
  return `<svg viewBox="0 0 ${S} ${S}" style="width:100%;max-width:440px;display:block;margin:0 auto">${o}</svg><p class="dim" style="font-size:12.5px;margin:6px 0 0;text-align:center">Каждая точка — запись. На диагонали — одинаковые оценки, светлая полоса — разница до 0,5.</p>`;
}

/* ============ Снимки: копирование блоков как картинки ============ */
const SHOT_DEF={};
function shotDefaults(tag){
  if(SHOT_DEF[tag])return SHOT_DEF[tag];
  let fr=document.getElementById("shotFrame");
  if(!fr){fr=document.createElement("iframe");fr.id="shotFrame";fr.style.cssText="position:fixed;left:-9999px;top:0;width:10px;height:10px;border:0;visibility:hidden";document.body.appendChild(fr)}
  const doc=fr.contentDocument;const el=doc.createElementNS(tag==="svg"||/^(circle|line|polyline|polygon|path|text|rect|g|tspan|title|defs|lineargradient|stop)$/i.test(tag)?"http://www.w3.org/2000/svg":"http://www.w3.org/1999/xhtml",tag);
  doc.body.appendChild(el);const cs=fr.contentWindow.getComputedStyle(el);const o={};for(let i=0;i<cs.length;i++)o[cs[i]]=cs.getPropertyValue(cs[i]);el.remove();
  return SHOT_DEF[tag]=o;
}
function shotStyle(cs,tag){
  const def=shotDefaults(tag);let s="";
  for(let i=0;i<cs.length;i++){const p=cs[i];if(p.startsWith("animation")||p.startsWith("transition"))continue;const v=cs.getPropertyValue(p);if(v!==def[p])s+=`${p}:${v};`}
  return s;
}
const _imgCache=new Map();
function inlineImg(u){if(!_imgCache.has(u))_imgCache.set(u,(async()=>{try{const ac=new AbortController();const tm=setTimeout(()=>ac.abort(),6000);const b=await (await fetch(u,{signal:ac.signal})).blob();clearTimeout(tm);
  return await new Promise(res=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.onerror=()=>res(null);fr.readAsDataURL(b)})}catch(e){return null}})());return _imgCache.get(u)}
async function nodeToCanvas(node){node.classList.add("shotting");try{return await nodeToCanvas0(node)}finally{node.classList.remove("shotting")}}
async function nodeToCanvas0(node){
  const W=Math.ceil(node.scrollWidth),H=Math.ceil(node.scrollHeight);
  const clone=node.cloneNode(true);
  const src=[node,...node.querySelectorAll("*")],dst=[clone,...clone.querySelectorAll("*")];
  const rm=[],pend=[];
  for(let i=0;i<src.length;i++){
    const s=src[i],d=dst[i];
    if(s.hasAttribute("data-noshot")){rm.push(d);continue}
    const tag=s.tagName.toLowerCase();
    d.setAttribute("style",shotStyle(getComputedStyle(s),tag)+"animation:none;transition:none;");
    if(tag==="img"&&!/^data:/.test(s.getAttribute("src")||"")){const u=s.currentSrc||s.src;d.removeAttribute("src");d.removeAttribute("srcset");if(/^https?:/.test(u))pend.push(inlineImg(u).then(x=>{if(x)d.setAttribute("src",x)}))}
    if(tag==="input"||tag==="textarea")d.setAttribute("value",s.value);
    for(const pe of ["::before","::after"]){const pc=getComputedStyle(s,pe);const ct=pc.content;if(ct&&ct!=="none"&&ct!=="normal"){const sp=document.createElement("span");sp.setAttribute("style",shotStyle(pc,"span"));sp.textContent=ct.replace(/^["']|["']$/g,"");pe==="::before"?d.insertBefore(sp,d.firstChild):d.appendChild(sp)}}
  }
  rm.forEach(e=>e.remove());
  await Promise.all(pend);
  clone.style.margin="0";clone.style.transform="none";
  const fonts=[...document.querySelectorAll("style")].map(x=>(x.textContent.match(/@font-face\{[^}]*\}/g)||[]).join("")).join("");
  const wrap=`<div xmlns="http://www.w3.org/1999/xhtml" style="width:${W}px;height:${H}px"><style>${fonts}</style>${new XMLSerializer().serializeToString(clone)}</div>`;
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><foreignObject x="0" y="0" width="100%" height="100%">${wrap}</foreignObject></svg>`;
  const img=new Image();
  await new Promise((res,rej)=>{img.onload=res;img.onerror=()=>rej(new Error("не удалось отрисовать"));img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg)});
  return {img,W,H};
}
async function shotBlob(node,title){
  const {img,W,H}=await nodeToCanvas(node);
  const P=28,cs=getComputedStyle(document.documentElement),bg=cs.getPropertyValue("--bg").trim()||"#0c0d12",tx=cs.getPropertyValue("--tx").trim()||"#eee",tx3=cs.getPropertyValue("--tx3").trim()||"#888";
  const font=getComputedStyle(document.body).fontFamily;
  const th=title?40:0,fh=34,cw=W+P*2,ch=H+P*2+th+fh;
  /* iPhone не рисует холст больше ~16,7 млн точек: очень длинные блоки снимаем мельче */
  const K=Math.min(2,Math.sqrt(16e6/(cw*ch)),16000/Math.max(cw,ch));
  const c=document.createElement("canvas");c.width=cw*K;c.height=ch*K;const x=c.getContext("2d");x.scale(K,K);
  x.fillStyle=bg;x.fillRect(0,0,cw,ch);
  if(title){x.fillStyle=tx;x.font=`400 22px ${font}`;x.textBaseline="top";x.fillText(title,P,P)}
  x.drawImage(img,P,P+th,W,H);
  x.fillStyle=tx3;x.font=`400 13px ${font}`;x.textBaseline="middle";x.fillText("🦊 Лисьи оценки · "+new Date().toLocaleDateString("ru-RU"),P,ch-fh/2-6);
  return await new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(new Error("не удалось создать PNG")),"image/png"));
}
async function doShot(node,title,name){
  const p=shotBlob(node,title);
  try{
    if(!navigator.clipboard||!window.ClipboardItem)throw new Error("no clipboard");
    await navigator.clipboard.write([new ClipboardItem({"image/png":p})]);
    toast("Картинка скопирована — вставьте её в чат (Ctrl+V)");
  }catch(e){
    try{const b=await p;const f=new File([b],(name||"lisi-ocenki")+".png",{type:"image/png"});
      if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]});return}
      const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=f.name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},800);toast("Буфер обмена недоступен — картинка скачана");
    }catch(e2){toast("Не удалось сделать картинку: "+(e2.message||e2))}
  }
}
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-shot]");if(!b)return;
  e.preventDefault();e.stopPropagation();
  const sel=b.dataset.shot,node=sel.startsWith("#")?document.querySelector(sel):b.closest(sel);
  if(!node){toast("Нечего копировать");return}
  lazyFlush(node);doShot(node,b.dataset.shotTitle||"",b.dataset.shotName);
},true);

/* ============ темы: встроенные (CSS), готовые наборы и свои темы ============
   Встроенные темы описаны в CSS через :root[data-theme="…"].
   Остальные получаются из трёх цветов (фон, акцент, второй акцент) + режима «светлая/тёмная»:
   themeVars() строит полный набор переменных и кладёт их прямо в <html style>.
   UI.theme: "dark" | … | id готовой темы (GEN_THEMES) | "c:<id>" (своя, UI.customThemes). */
const THEMES=["dark","light","warm","ocean","forest","glass","neon"];
const THEME_NAME={"dark":"Тёмная","light":"Светлая","warm":"Тёплая","ocean":"Океан","forest":"Лес","glass":"Стекло","neon":"Неон"};
const THEME_DOT={"dark":"#4a3a4c","light":"#f3eff3","warm":"#cf8a2e","ocean":"#56c8d8","forest":"#6dbba1","glass":"#a8c0f0","neon":"#c77dff"};
const THEME_META={"dark":"#1f1920","light":"#f3eff3","warm":"#100e0b","ocean":"#0a1620","forest":"#0c1410","glass":"#10121a","neon":"#0e0a18"};
const GEN_THEMES={
  cinema:{n:"Кинозал",ic:"🎭",bg:"#18080d",acc:"#e2b24c",acc2:"#c8403a",light:false},
  film:{n:"Ретро-плёнка",ic:"🎞",bg:"#17130e",acc:"#dba75f",acc2:"#8fae7a",light:false},
  sunset:{n:"Закат",ic:"🌇",bg:"#1a1020",acc:"#ff8f5a",acc2:"#e65aa5",light:false},
  midnight:{n:"Полночь",ic:"🌌",bg:"#070b1a",acc:"#6f8dff",acc2:"#37d6c4",light:false},
  sakura:{n:"Сакура",ic:"🌸",bg:"#fbf0f3",acc:"#c4547c",acc2:"#6fa58a",light:true},
  paper:{n:"Бумага",ic:"📜",bg:"#f4efe4",acc:"#a8642a",acc2:"#4f7f6a",light:true}
};
/* --- цвета --- */
const thRGB=c=>{c=String(c||"#000000").replace("#","");if(c.length===3)c=[...c].map(x=>x+x).join("");return[0,2,4].map(i=>parseInt(c.slice(i,i+2),16)||0)};
const thHex=a=>"#"+a.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,"0")).join("");
const thMix=(a,b,t)=>{const A=thRGB(a),B=thRGB(b);return thHex(A.map((v,i)=>v+(B[i]-v)*t))};
const thRgba=(c,a)=>{const[r,g,b]=thRGB(c);return `rgba(${r},${g},${b},${a})`};
const thLum=c=>{const[r,g,b]=thRGB(c).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b};
function themeVars(t){
  const L=!!t.light,bg=t.bg,acc=t.acc,acc2=t.acc2||t.acc;
  const tx=L?thMix(bg,"#000000",.9):thMix(bg,"#ffffff",.9);
  const bg2=L?thMix(bg,tx,.05):thMix(bg,tx,.045);
  const card=L?thMix(bg,"#ffffff",.72):thMix(bg,tx,.085);
  const card2=L?thMix(bg,"#ffffff",.4):thMix(bg,tx,.13);
  const line=thMix(bg,tx,L?.14:.17),line2=thMix(bg,tx,L?.23:.27);
  const v={"--bg":bg,"--bg2":bg2,"--card":card,"--card2":card2,"--line":line,"--line2":line2,
    "--tx":tx,"--tx2":thMix(tx,bg,.42),"--tx3":thMix(tx,bg,.66),"--acc":acc,"--acc2":acc2,
    "--accTx":thLum(acc)>.38?"#15120e":"#ffffff","--ui":acc,"--uiTx":thLum(acc)>.38?"#15120e":"#ffffff","--ui2":acc2,
    "--fox1":acc,"--fox2":thMix(acc,"#000000",.28),"--foxEar":thMix(acc,bg,.62),"--foxBelly":L?"#ffffff":tx,"--foxEye":L?"#16181d":bg,
    "--sh":L?"0 6px 20px rgba(20,22,30,.08)":"0 8px 28px rgba(0,0,0,.5)",
    "--card-g":thRgba(card,L?.75:.55),"--bg2-g":thRgba(bg2,L?.8:.65),"--bg2-gd":thRgba(bg2,L?.88:.78),"--bg2-gdh":thRgba(bg2,L?.72:.72),
    "--card-g2":thRgba(card,L?.5:.5),"--card-gk":thRgba(card,L?.45:.45),"--card-gs":thRgba(card,L?.4:.4),"--card-ge":thRgba(card,.25),"--card2-g":thRgba(card2,.5),
    "color-scheme":L?"light":"dark"};
  return v;
}
function themeDef(id){
  if(GEN_THEMES[id])return GEN_THEMES[id];
  if(typeof id==="string"&&id.startsWith("c:"))return(UI.customThemes||[]).find(t=>"c:"+t.id===id)||null;
  return null;
}
function themeName(id){const g=themeDef(id);return g?g.n:(THEME_NAME[id]||"Тёмная")}
function themeDot(id){const g=themeDef(id);return g?g.acc:(THEME_DOT[id]||THEME_DOT.dark)}
function applyTheme(){
  const root=document.documentElement,st=root.style;
  (applyTheme.keys||[]).forEach(k=>st.removeProperty(k));applyTheme.keys=[];
  let id=UI.theme;const g=themeDef(id);
  if(g){
    const v=themeVars(g);for(const k in v){st.setProperty(k,v[k]);applyTheme.keys.push(k)}
    root.dataset.theme=g.light?"light":"dark";root.dataset.skin=id;
    $("#themeColor")?.setAttribute("content",g.bg);
  }else{
    if(!THEMES.includes(id))id="dark";
    root.dataset.theme=id;delete root.dataset.skin;
    $("#themeColor")?.setAttribute("content",THEME_META[id]||"#131416");
  }
  const tb=$("#themeBtn"),ti=tb&&tb.querySelector(".ico-theme");if(ti)ti.style.color=g||!["dark","light"].includes(id)?themeDot(id):"";
  if(UI.gridSize)root.style.setProperty("--gridMin",UI.gridSize+"px");
  renderThemePicker();
}
function themeSelect(id){UI.theme=id;saveUI();applyTheme();render();if(typeof foxSay==="function")foxSay("theme",themeName(id))}
function renderThemePicker(){
  const p=$("#themePicker");if(!p)return;
  const item=(id,extra="")=>`<button class="tp-item${UI.theme===id?" on":""}" data-t="${esc(id)}"><span class="tp-dot" style="background:${themeDot(id)}"></span>${esc(themeName(id))}${extra}<span class="tp-check">✓</span></button>`;
  const cust=UI.customThemes||[];
  p.innerHTML=THEMES.map(t=>item(t)).join("")+
    `<div class="tp-sep">Наборы</div>`+Object.keys(GEN_THEMES).map(t=>item(t)).join("")+
    (cust.length?`<div class="tp-sep">Мои темы</div>`+cust.map(c=>`<div class="tp-row">${item("c:"+c.id)}<button class="tp-mini" data-thedit="${esc(c.id)}" title="Изменить">✎</button></div>`).join(""):"")+
    `<button class="tp-item tp-new" data-thnew>🎨 Создать свою тему…</button>`;
}
function toggleThemePicker(){const p=$("#themePicker");const btn=$("#themeBtn");if(p.classList.contains("open")){p.classList.remove("open");return}const r=btn.getBoundingClientRect();const isMob=window.innerWidth<=820;if(isMob){p.style.left="auto";p.style.right="8px";p.style.top=(r.bottom+6)+"px";p.style.bottom="auto"}else{p.style.left=(r.right+10)+"px";p.style.bottom=(window.innerHeight-r.bottom)+"px";p.style.top="auto";p.style.right="auto"}p.classList.add("open")}
document.addEventListener("click",e=>{const p=$("#themePicker");if(p&&p.classList.contains("open")&&!p.contains(e.target)&&e.target.id!=="themeBtn"&&!e.target.closest("#themeBtn")){p.classList.remove("open")}});
/* --- редактор своей темы --- */
const thCode=t=>[t.bg,t.acc,t.acc2,t.light?"l":"d"].join(",");
function thParse(s){
  const a=String(s||"").trim().split(/[,\s;]+/);
  const ok=x=>/^#?[0-9a-f]{6}$/i.test(x||"");
  if(a.length<3||!ok(a[0])||!ok(a[1])||!ok(a[2]))return null;
  const f=x=>"#"+x.replace("#","").toLowerCase();
  return{bg:f(a[0]),acc:f(a[1]),acc2:f(a[2]),light:/^l/i.test(a[3]||"")};
}
function thRandom(light){
  const h=Math.random()*360,h2=(h+30+Math.random()*150)%360;
  const hsl=(h,s,l)=>{s/=100;l/=100;const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1)));return thHex([f(0)*255,f(8)*255,f(4)*255])};
  return light?{bg:hsl(h,40+Math.random()*30,95),acc:hsl(h,55+Math.random()*25,42),acc2:hsl(h2,45+Math.random()*25,40),light:true}
    :{bg:hsl(h,35+Math.random()*30,6+Math.random()*4),acc:hsl(h,65+Math.random()*25,62+Math.random()*8),acc2:hsl(h2,55+Math.random()*25,60),light:false};
}
function openThemeEditor(id){
  $("#themePicker")?.classList.remove("open");
  const cur=id?(UI.customThemes||[]).find(t=>t.id===id):null;
  const base=cur||themeDef(UI.theme)||{bg:"#131416",acc:"#8eaadc",acc2:"#6dbba1",light:false};
  const T={id:cur?cur.id:null,n:cur?cur.n:"Моя тема",bg:base.bg,acc:base.acc,acc2:base.acc2||base.acc,light:!!base.light};
  const seeds=[["Кинозал",GEN_THEMES.cinema],["Закат",GEN_THEMES.sunset],["Полночь",GEN_THEMES.midnight],["Сакура",GEN_THEMES.sakura],["Бумага",GEN_THEMES.paper],["Лес",{bg:"#0c1410",acc:"#6dbba1",acc2:"#a0c878",light:false}],["Неон",{bg:"#0e0a18",acc:"#c77dff",acc2:"#ff6b9d",light:false}]];
  const d=showDlg(`<div class="dh"><h2>${cur?"Изменить тему":"Своя тема"}</h2><button class="btn icon ghost" data-close>✕</button></div>
  <div class="db the">
    <div class="the-grid">
      <div class="the-form">
        <div class="f"><label>Название</label><input class="inp" id="thN" maxlength="24" value="${esc(T.n)}"></div>
        <div class="the-cols">
          <label class="the-c"><span>Фон</span><input type="color" id="thBg" value="${T.bg}"></label>
          <label class="the-c"><span>Акцент</span><input type="color" id="thAcc" value="${T.acc}"></label>
          <label class="the-c"><span>Второй акцент</span><input type="color" id="thAcc2" value="${T.acc2}"></label>
        </div>
        <div class="seg" id="thMode"><button data-v="d" class="${T.light?"":"on"}">🌙 Тёмная</button><button data-v="l" class="${T.light?"on":""}">☀ Светлая</button></div>
        <div class="the-seeds"><span class="dim">Отправная точка:</span>${seeds.map(([n,s],i)=>`<button class="chip" data-thseed="${i}"><i style="background:${s.acc}"></i>${n}</button>`).join("")}<button class="chip" data-thrnd>🎲 Случайная</button></div>
        <div class="f"><label>Код темы <span class="dim">— можно отправить второму человеку</span></label><input class="inp" id="thCode" spellcheck="false" value="${esc(thCode(T))}"></div>
      </div>
      <div class="the-prev" id="thPrev">
        <div class="tp-bar"><b>Лисьи оценки</b><span class="tp-pill">Просмотрено</span></div>
        <div class="tp-card"><div class="tp-poster"></div><div><b>Название фильма</b><div class="tp-sub">2024 · Драма · 2 ч 10 мин</div><div class="tp-score">4.6</div></div></div>
        <div class="tp-row2"><span class="tp-btn">Кнопка</span><span class="tp-btn pri">Главная</span><span class="tp-chip">Чип</span></div>
      </div>
    </div>
  </div>
  <div class="df">${cur?`<button class="btn danger ghost" id="thDel">Удалить</button>`:""}<div class="sp"></div><button class="btn" data-close>Отмена</button><button class="btn pri" id="thSave">Сохранить и применить</button></div>`,"dlg2");
  const prev=$("#thPrev",d);
  const paint=()=>{const v=themeVars(T);for(const k in v)prev.style.setProperty(k,v[k]);prev.style.colorScheme=T.light?"light":"dark";$("#thCode",d).value=thCode(T)};
  const bind=(sel,k)=>$(sel,d).addEventListener("input",e=>{T[k]=e.target.value;paint()});
  bind("#thBg","bg");bind("#thAcc","acc");bind("#thAcc2","acc2");
  $("#thN",d).addEventListener("input",e=>T.n=e.target.value);
  const setAll=s=>{Object.assign(T,{bg:s.bg,acc:s.acc,acc2:s.acc2||s.acc,light:!!s.light});$("#thBg",d).value=T.bg;$("#thAcc",d).value=T.acc;$("#thAcc2",d).value=T.acc2;$$("#thMode button",d).forEach(b=>b.classList.toggle("on",(b.dataset.v==="l")===T.light));paint()};
  $$("#thMode button",d).forEach(b=>b.onclick=()=>{const l=b.dataset.v==="l";if(l===T.light)return;const s=l?{bg:"#f6f1ee",acc:T.acc,acc2:T.acc2,light:true}:{bg:"#131416",acc:T.acc,acc2:T.acc2,light:false};setAll(s)});
  $$("[data-thseed]",d).forEach(b=>b.onclick=()=>setAll(seeds[+b.dataset.thseed][1]));
  $("[data-thrnd]",d).onclick=()=>setAll(thRandom(T.light));
  $("#thCode",d).addEventListener("change",e=>{const p=thParse(e.target.value);if(p)setAll(p);else{toast("Код: фон,акцент,акцент2,d|l — например #18080d,#e2b24c,#c8403a,d");e.target.value=thCode(T)}});
  $("#thSave",d).onclick=()=>{
    const n=(T.n||"").trim()||"Моя тема";
    UI.customThemes=UI.customThemes||[];
    if(T.id){const t=UI.customThemes.find(x=>x.id===T.id);Object.assign(t,{n,bg:T.bg,acc:T.acc,acc2:T.acc2,light:T.light,ic:"🎨"})}
    else{T.id="t"+Date.now().toString(36);UI.customThemes.push({id:T.id,n,bg:T.bg,acc:T.acc,acc2:T.acc2,light:T.light,ic:"🎨"})}
    UI.theme="c:"+T.id;saveUI();closeDlg("dlg2");applyTheme();render();toast("Тема «"+n+"» применена");
  };
  const del=$("#thDel",d);if(del)del.onclick=()=>{if(!confirm("Удалить тему «"+T.n+"»?"))return;UI.customThemes=UI.customThemes.filter(x=>x.id!==T.id);if(UI.theme==="c:"+T.id)UI.theme="dark";saveUI();closeDlg("dlg2");applyTheme();render()};
  paint();
}
/* клики по списку тем (capture: чтобы сработать раньше прежних обработчиков) */
document.addEventListener("click",e=>{
  const t=e.target.closest("#themePicker [data-t],#themePicker [data-thnew],#themePicker [data-thedit]");if(!t)return;
  e.stopPropagation();e.preventDefault();
  if(t.dataset.thnew!==undefined){openThemeEditor();return}
  if(t.dataset.thedit){openThemeEditor(t.dataset.thedit);return}
  themeSelect(t.dataset.t);
},true);
/* ============ смайлы → нарисованные иконки ============
   Все эмодзи и значки-символы (🦊 ✓ ✕ ↻ …) на странице автоматически заменяются на линейные иконки
   (css/230-icons-x.css). Срабатывает на любом тексте, который появляется в документе, поэтому
   отдельно править шаблоны не нужно. В <option>, title, placeholder иконок быть не может — там смайлы убираются.
   Карта и сами иконки генерируются legacy/make_icons.py. */
const EMO_MAP={"🦊": "fox", "🎬": "film", "🎞": "strip", "🎨": "art", "☁": "cloud", "📅": "cal", "🗓": "cal", "🕘": "clock", "↻": "redo", "↺": "undo2", "🔎": "search", "🔍": "search", "⚲": "search", "★": "star", "⭐": "star", "🎭": "masks", "🎲": "dice", "🎰": "slot", "🧸": "teddy", "🍿": "popcorn", "📊": "chart", "⬆": "up", "⬇": "down", "⏳": "hourglass", "↗": "ext", "↔": "swap", "👁": "eye", "🚧": "cone", "🌐": "globe", "🌍": "globe", "🗺": "map", "🤝": "link", "📺": "tv", "🖼": "image", "🔁": "repeat", "🏆": "trophy", "🕓": "clock", "⏱": "timer", "❤": "heart", "💛": "heart", "💾": "save", "⚔": "swords", "📜": "scroll", "🔥": "flame", "📋": "clip", "✎": "pencil", "✨": "sparkle", "🌙": "moon", "☀": "sun", "🌑": "newmoon", "🌊": "wave", "🌲": "tree", "💎": "gem", "🌇": "sunset", "🌌": "galaxy", "🎉": "party", "🙂": "smile", "😄": "grin", "😂": "laugh", "😱": "scared", "🤔": "think", "🧐": "monocle", "🥲": "relief", "🚀": "rocket", "🚫": "ban", "🎯": "target", "🗑": "trash", "↩": "back", "📦": "box", "🎮": "gamepad", "📝": "notes", "⚖": "scales", "📖": "book", "⚙": "gear", "📲": "phone", "🎧": "phones", "💥": "boom", "🏷": "tag", "☕": "coffee", "🍜": "noodles", "🌸": "flower", "⚠": "warn", "✓": "check", "✔": "check", "✕": "x", "✗": "x", "✖": "x", "🍒": "flower", "💰": "money", "💵": "money", "🎂": "cake", "🎖": "medal", "🏅": "medal", "✍": "pencil", "💡": "bulb", "🆕": "sparkle", "✝": "cross", "📍": "pin", "🎤": "mic", "🧩": "puzzle", "🌟": "star", "☆": "staro", "▶": "play", "ℹ": "info", "⟳": "redo", "📆": "cal"};
const EMO_RX=new RegExp("("+Object.keys(EMO_MAP).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("|")+")[\\uFE0E\\uFE0F]?","gu");
const EMO_TEST=new RegExp(EMO_RX.source,"u");
const EMO_SKIP=new Set(["SCRIPT","STYLE","TEXTAREA","TITLE","OPTION","NOSCRIPT"]);
const emoStrip=s=>s.replace(EMO_RX,"").replace(/\s{2,}/g," ").trim();
function emoText(tn){
  const t=tn.nodeValue;if(!t||!EMO_TEST.test(t))return;
  const p=tn.parentNode;if(!p||p.nodeType!==1)return;
  if(p.tagName==="OPTION"){tn.nodeValue=emoStrip(t);return}
  if(EMO_SKIP.has(p.tagName)||p.closest("svg,textarea,[contenteditable]"))return;
  const frag=document.createDocumentFragment();let last=0;EMO_RX.lastIndex=0;let m;
  while((m=EMO_RX.exec(t))){
    if(m.index>last)frag.appendChild(document.createTextNode(t.slice(last,m.index)));
    const i=document.createElement("i");i.className="ico ico-x-"+EMO_MAP[m[1]];i.setAttribute("aria-hidden","true");frag.appendChild(i);last=m.index+m[0].length;
  }
  if(last<t.length)frag.appendChild(document.createTextNode(t.slice(last)));
  p.replaceChild(frag,tn);
}
function emoNode(n){
  if(n.nodeType===3){emoText(n);return}
  if(n.nodeType!==1||EMO_SKIP.has(n.tagName))return;
  const w=document.createTreeWalker(n,NodeFilter.SHOW_TEXT),L=[];while(w.nextNode())L.push(w.currentNode);L.forEach(emoText);
  const els=n.matches&&n.matches("[title],[placeholder],[aria-label]")?[n]:[];
  n.querySelectorAll("[title],[placeholder],[aria-label]").forEach(e=>els.push(e));
  els.forEach(e=>{for(const a of ["title","placeholder","aria-label"]){const v=e.getAttribute(a);if(v&&EMO_TEST.test(v))e.setAttribute(a,emoStrip(v))}});
}
const emoRun=ms=>{for(const m of ms){if(m.type==="characterData")emoText(m.target);else if(m.type==="attributes"){const v=m.target.getAttribute(m.attributeName);if(v&&EMO_TEST.test(v))m.target.setAttribute(m.attributeName,emoStrip(v))}else m.addedNodes.forEach(emoNode)}};
const EMO_OBS=new MutationObserver(emoRun);
EMO_OBS.observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["title","placeholder","aria-label"]});
/* вызывается после крупных вставок: заменяет накопившееся сразу, второй раз наблюдатель это уже не обходит */
function emoFlush(){emoRun(EMO_OBS.takeRecords());EMO_OBS.takeRecords()}
emoNode(document.body);
/* ============ оформление: анимации, цвет постера, лис-талисман ============
   Настройки (на этом устройстве, в UI): anim, posterBg, fox — по умолчанию включены.
   Панель настроек — lookPanel() во вкладке «Данные». */
const fxOn=()=>UI.anim!==false&&!(UI.anim===undefined&&window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches);
const posterBgOn=()=>UI.posterBg!==false;
const foxOn=()=>UI.fox!==false;
function fxApply(){document.documentElement.dataset.fx=fxOn()?"on":"off";document.documentElement.classList.toggle("fox-off",!foxOn())}
fxApply();

/* ---------- плавное появление карточек и счётчики ---------- */
function fxCount(root){
  if(!fxOn())return;
  root.querySelectorAll(".kpi b,.qk .big,[data-count]").forEach(el=>{
    if(el.children.length)return;
    const m=el.textContent.trim().match(/^(\d+(?:[.,]\d+)?)(\D*)$/);if(!m)return;
    const to=parseFloat(m[1].replace(",","."));if(!isFinite(to)||to<=0)return;
    const dec=(m[1].split(/[.,]/)[1]||"").length,suf=m[2],sep=m[1].includes(",")?",":".",t0=performance.now(),dur=700;
    const tick=t=>{const k=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-k,3),v=to*e;
      el.textContent=(dec?v.toFixed(dec).replace(".",sep):String(Math.round(v)))+suf;if(k<1)requestAnimationFrame(tick)};
    requestAnimationFrame(tick);
  });
}
let fxKey="",fxT=0;
function fxAfterRender(){
  const v=$("#view");if(!v)return;
  const key=UI.tab+"/"+(UI.tab==="analytics"?UI.sub:UI.tab==="quiz"?UI.qzSub:"");
  if(key!==fxKey){fxKey=key;v.classList.add("fx-in");clearTimeout(fxT);fxT=setTimeout(()=>v.classList.remove("fx-in"),1400);fxCount(v)}
  else v.classList.remove("fx-in");
}
{const base=render;render=function(top){base(top);fxAfterRender()}}

/* ---------- цвет постера в карточке фильма ---------- */
const PCOL=new Map();
/* приводим цвет к «живому» среднему тону, чтобы подсветка была заметна и на тёмных постерах */
function posterTone(hex){
  const[r,g,b]=thRGB(hex).map(v=>v/255),mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let h=0;
  if(d){h=mx===r?((g-b)/d+6)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60}
  const s=Math.max(.45,Math.min(.8,mx?d/(1-Math.abs(mx+mn-1)||1):0)),l=.46;
  const a=s*Math.min(l,1-l),f=n=>{const k=(n+h/30)%12;return l-a*Math.max(-1,Math.min(k-3,Math.min(9-k,1)))};
  return thHex([f(0)*255,f(8)*255,f(4)*255]);
}
function posterColor(src){
  if(PCOL.has(src))return Promise.resolve(PCOL.get(src));
  return new Promise(res=>{
    const im=new Image();im.crossOrigin="anonymous";
    im.onload=()=>{try{
      const S=32,c=document.createElement("canvas");c.width=c.height=S;
      const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(im,0,0,S,S);
      const px=x.getImageData(0,0,S,S).data,bins=Array.from({length:12},()=>({w:0,r:0,g:0,b:0}));let ar=0,ag=0,ab=0,n=0;
      for(let i=0;i<px.length;i+=4){
        const r=px[i],g=px[i+1],b=px[i+2];ar+=r;ag+=g;ab+=b;n++;
        const mx=Math.max(r,g,b),mn=Math.min(r,g,b);if(mx===mn)continue;
        const l=(mx+mn)/510,d=(mx-mn)/255,s=d/(1-Math.abs(2*l-1)||1);
        if(l<.14||l>.9||s<.25)continue;
        const h=mx===r?((g-b)/(mx-mn)+6)%6:mx===g?(b-r)/(mx-mn)+2:(r-g)/(mx-mn)+4;
        const o=bins[Math.floor(h*2)%12],w=s*(1-Math.abs(l-.5)*1.4);o.w+=w;o.r+=r*w;o.g+=g*w;o.b+=b*w;
      }
      const best=bins.reduce((a,b)=>b.w>a.w?b:a);
      const col=best.w>.8?thHex([best.r/best.w,best.g/best.w,best.b/best.w]):thHex([ar/n,ag/n,ab/n]);
      const tn=posterTone(col);PCOL.set(src,tn);res(tn);
    }catch(e){PCOL.set(src,null);res(null)}};
    im.onerror=()=>res(null);im.src=src;
  });
}
function posterBgApply(d,it){
  d.dataset.pid=it.id;
  if(!posterBgOn()||!it.poster||!/^(https?:|data:|blob:|posters\/)/.test(it.poster))return;
  posterColor(it.poster).then(col=>{
    if(!col||!d.open||d.dataset.pid!==it.id)return;
    d.style.setProperty("--pcol",col);d.classList.add("pbg");
  });
}

/* ---------- лис-талисман ---------- */
const FOX_MSG={
  rateHigh:["Вот это шедевр! 🎉","Пятёрочка! Лис хлопает хвостом","Записал в список любимого ❤","Такое надо пересматривать!"],
  rateMid:["Неплохо, неплохо 🙂","Записал. Хороший вечер получился","Крепкая середина"],
  rateLow:["Ой… Бывает 🥲","Минус вечер — плюс опыт","Лис сочувствует и подаёт плед"],
  watched:["Отмечено! Ещё один в копилку 🍿"],
  plan:["В планах! Попкорн уже готов 🍿","Записал на «когда-нибудь вместе»","Пусть ждёт своего вечера"],
  quizOk:["Верно! 🦊","В яблочко!","Точно!","Память как у лиса"],
  quizStreak:["Серия {n}! 🔥","{n} подряд — вы машины!"],
  quizBad:["Мимо… но это же весело","Ничего, в следующий раз","Хм, коварный вопрос"],
  quizHi:["Блестящий раунд! 🏆"],quizMid:["Хороший результат!"],quizLo:["Кино стоит пересмотреть 😄"],
  theme:["Тема «{n}» включена 🎨"],
  backup:["Копия спрятана в норку 💾"],
  roll:["Крутим барабан… 🎰"],rollWin:["Сегодня смотрим вот это! 🍿"],
  poke:["Тык!","Эй, щекотно 😄","Я тут, я слушаю","Хвост не трогать!","Кино? Кино!"],
  wrapped:["Что за год получился! 🦊"],geo:["Весь мир на ладони 🌍"]
};
const foxPick=a=>a[Math.floor(Math.random()*a.length)];
let foxBub=null,foxTm=0,foxMoodTm=0,foxLast=0;
function foxLogo(){return document.querySelector(".sb-logo")}
function foxMood(m,ms=1700){
  const l=foxLogo();if(!l)return;l.dataset.mood=m;clearTimeout(foxMoodTm);
  if(m!=="sleep")foxMoodTm=setTimeout(()=>{if(l.dataset.mood===m)delete l.dataset.mood},ms);
}
function foxSparks(chars){
  const l=foxLogo();if(!l||!fxOn()||!l.offsetWidth)return;
  for(let i=0;i<5;i++){const s=document.createElement("span");s.className="fox-spark";s.textContent=chars[i%chars.length];
    s.style.setProperty("--dx",(Math.random()*44-22)+"px");s.style.animationDelay=(i*70)+"ms";l.appendChild(s);setTimeout(()=>s.remove(),1500)}
}
function foxBubble(text,act){
  if(!foxBub){
    foxBub=document.createElement("div");foxBub.className="fox-bubble";foxBub.setAttribute("popover","manual");
    const lg=foxLogo(),sv=lg&&lg.querySelector("svg");
    foxBub.innerHTML=`<span class="fb-face"></span><span class="fb-t"></span>`;
    if(sv)foxBub.firstChild.appendChild(sv.cloneNode(true));
    foxBub.addEventListener("click",()=>{const a=foxBub._act;foxHide();if(a)a()});
    document.body.appendChild(foxBub);
  }
  foxBub._act=act||null;foxBub.classList.toggle("act",!!act);
  foxBub.querySelector(".fb-t").textContent=text;
  try{if(foxBub.matches(":popover-open"))foxBub.hidePopover();foxBub.showPopover()}catch(e){foxBub.classList.add("nopop")}
  foxBub.classList.remove("out");void foxBub.offsetWidth;foxBub.classList.add("in");
  clearTimeout(foxTm);foxTm=setTimeout(foxHide,act?4500:2200);
}
function foxHide(){
  if(!foxBub)return;foxBub.classList.remove("in");foxBub.classList.add("out");
  clearTimeout(foxTm);foxTm=setTimeout(()=>{try{foxBub.hidePopover()}catch(e){logErr("Реплика лисы",e,1)}},260);
}
function foxSay(kind,arg,act){
  if(!foxOn())return;
  const now=Date.now();if(now-foxLast<900&&kind!=="poke")return;foxLast=now;
  const pool=FOX_MSG[kind];if(!pool)return;
  const txt=foxPick(pool).replace("{n}",arg==null?"":arg);
  foxBubble(txt,act);
  const happy=["rateHigh","quizOk","quizStreak","quizHi","plan","watched","backup","rollWin","wrapped","poke","theme","geo"],sad=["rateLow","quizBad","quizLo"];
  if(happy.includes(kind)){foxMood("happy");if(kind==="rateHigh"||kind==="quizStreak"||kind==="quizHi"||kind==="rollWin")foxSparks(["✨","❤","⭐"])}
  else if(sad.includes(kind))foxMood("sad");
  else foxMood("wow");
}
/* итог оценки: вызывается из диалога оценивания */
function foxRated(it,res,finish){
  try{
    const vals=Object.values(res||{}).map(r=>personScore(r)).filter(isNum);
    if(!vals.length){if(finish)foxSay("watched");return}
    const a=vals.reduce((s,x)=>s+x,0)/vals.length;
    foxSay(a>=4.5?"rateHigh":a<=2.5?"rateLow":"rateMid");
  }catch(e){logErr("Реплика лисы",e,1)}
}
/* глаза следят за курсором, моргание, сон */
(function foxLife(){
  const l=foxLogo();if(!l)return;const sv=l.querySelector("svg");if(!sv)return;
  let raf=0,px=0,py=0,idle=0;
  const move=e=>{px=e.clientX;py=e.clientY;
    if(l.dataset.mood==="sleep"){delete l.dataset.mood;}
    clearTimeout(idle);idle=setTimeout(()=>{if(foxOn()&&fxOn())foxMood("sleep")},240000);
    if(!raf)raf=requestAnimationFrame(()=>{raf=0;if(!foxOn()||!l.offsetWidth)return;
      const r=l.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,dx=px-cx,dy=py-cy,d=Math.hypot(dx,dy)||1,k=Math.min(1,d/260);
      sv.style.setProperty("--ex",(dx/d*.55*k).toFixed(2)+"px");sv.style.setProperty("--ey",(dy/d*.3*k).toFixed(2)+"px")})};
  window.addEventListener("pointermove",move,{passive:true});
  (function blink(){setTimeout(()=>{if(foxOn()&&l.dataset.mood!=="sleep"){sv.style.setProperty("--bl",".08");setTimeout(()=>sv.style.setProperty("--bl","1"),120)}blink()},3500+Math.random()*4500)})();
  l.addEventListener("click",()=>foxSay("poke"));
  /* картинка лисы оранжевая: в других темах подкрашиваем её под --fox1 */
  const tint=()=>{try{
    const c=getComputedStyle(document.documentElement).getPropertyValue("--fox1").trim(),m=/^#?([0-9a-f]{6})$/i.exec(c);
    const H=document.documentElement.style;if(!m){H.removeProperty("--foxHue");return}
    const n=parseInt(m[1],16),r=(n>>16)/255,g=(n>>8&255)/255,b=(n&255)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn,L=(mx+mn)/2;
    let h=0;if(d){h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;if(h<0)h+=360}
    const S=d?d/(1-Math.abs(2*L-1)):0,dh=((h-18+540)%360)-180;
    const own=Math.abs(dh)<25;   /* оранжевые темы — родной цвет картинки */
    H.setProperty("--foxHue",own?"0deg":dh.toFixed(0)+"deg");
    H.setProperty("--foxSat",own?"1":Math.min(1.1,Math.max(.3,S/.9)).toFixed(2));
    H.setProperty("--foxLum",own?"1":Math.min(1.3,Math.max(.85,L/.55)).toFixed(2));
  }catch(e){logErr("Цвет лисы",e,1)}};
  window.foxTint=tint;tint();new MutationObserver(tint).observe(document.documentElement,{attributes:true,attributeFilter:["class","data-theme","data-skin"]});
  idle=setTimeout(()=>{if(foxOn()&&fxOn())foxMood("sleep")},240000);
})();
/* реакции на чужие функции — оборачиваем после определения */
{
  const qa=qzAnswer;
  qzAnswer=function(i){const had=QZ.ans;qa(i);
    if(!had&&QZ.ans){let st=0;for(let k=QZ.res.length-1;k>=0&&QZ.res[k].ok;k--)st++;
      if(QZ.ans.ok)foxSay(st>=5&&st%5===0?"quizStreak":"quizOk",st);else foxSay("quizBad")}};
  const qn=qzNext;
  qzNext=function(){qn();if(QZ.state==="done"){const a=QZ.res.length?QZ.res.filter(x=>x.ok).length/QZ.res.length:0;setTimeout(()=>foxSay(a>=.8?"quizHi":a>=.5?"quizMid":"quizLo"),300)}};
  const ca=catAdd;
  catAdd=async function(k,mode){const n=DB.items.length;const r=await ca(k,mode);if(mode==="plan"&&DB.items.length>n)foxSay("plan");return r};
}

/* ---------- панель «Оформление» (вкладка «Данные») ---------- */
function lookPanel(){
  const cust=UI.customThemes||[];
  const chk=(k,on,t,h)=>`<label class="chk" title="${esc(h)}"><input type="checkbox" data-look="${k}" ${on?"checked":""}><span>${t}</span></label>`;
  return `<div class="panel" id="lookP"><h3>🎨 Оформление</h3><p>Темы, движение и лис-талисман. Настройки хранятся на этом устройстве.</p>
    <div class="tabvis">
      ${chk("anim",fxOn(),"Анимации","Появление карточек, плавные переходы, счётчики")}
      ${chk("posterBg",posterBgOn(),"Цвет постера в карточке фильма","Фон окна фильма подстраивается под главный цвет постера")}
      ${chk("fox",foxOn(),"Лис-талисман","Реплики и реакции лисы в углу")}
    </div>
    <div class="row" style="margin-top:12px;gap:8px;flex-wrap:wrap">
      <span class="dim">Тема: <b style="color:var(--tx)">${esc(themeName(UI.theme))}</b></span>
      <button class="btn sm" data-lookact="newtheme">🎨 Создать свою тему</button>
      <button class="btn sm ghost" data-lookact="fox">🦊 Поздороваться с лисой</button>
    </div>
    ${cust.length?`<div class="chips" style="margin-top:10px">${cust.map(c=>`<button class="chip ${UI.theme==="c:"+c.id?"on":""}" data-lookact="usetheme" data-id="${esc(c.id)}"><i class="thdot" style="background:${esc(c.acc)}"></i>${esc(c.n)}</button><button class="chip" data-lookact="edittheme" data-id="${esc(c.id)}" title="Изменить">✎</button>`).join("")}</div>`:""}
  </div>`;
}
document.addEventListener("change",e=>{
  const t=e.target.closest&&e.target.closest("[data-look]");if(!t)return;
  UI[t.dataset.look]=t.checked;saveUI();fxApply();
  if(t.dataset.look==="fox"&&t.checked)foxSay("poke");
});
document.addEventListener("click",e=>{
  const t=e.target.closest&&e.target.closest("[data-lookact]");if(!t)return;
  e.stopPropagation();e.preventDefault();
  const a=t.dataset.lookact;
  if(a==="newtheme")openThemeEditor();
  else if(a==="edittheme")openThemeEditor(t.dataset.id);
  else if(a==="usetheme")themeSelect("c:"+t.dataset.id);
  else if(a==="fox"){if(!foxOn()){UI.fox=true;saveUI();fxApply();render()}foxSay("poke")}
},true);
/* ============ init ============ */
/* ============ рулетка вечера ============
   Выбирает, что смотреть сегодня, из «Планов» (кроме ещё не вышедших). Фильтры: тип, длительность,
   настроение (по жанрам), «только новое для обоих». Состояние фильтров живёт, пока открыта страница. */
const RL={cats:null,time:"any",mood:"any",fresh:true,osc:false,skip:new Set(),busy:false,win:null};
const RL_TIME=[["any","Любая"],["90","до 1,5 ч"],["120","до 2 ч"],["150","до 2,5 ч"]];
const RL_MOOD=[["any","🎲 Любое",null],
  ["fun","😂 Посмеяться",["Комедия","Семейный","Мультфильм"]],
  ["thrill","😱 Нервы пощекотать",["Ужасы","Триллер","Детектив","Криминал"]],
  ["think","🤔 Подумать",["Драма","Фантастика","Документальный","История","Военный"]],
  ["adv","🚀 Приключения",["Боевик","Приключения","Фэнтези","Вестерн"]],
  ["cozy","🧸 Уютно",["Мелодрама","Семейный","Музыка","Комедия","Мультфильм"]]];
function rlPool(){
  const on=RL.cats?new Set(RL.cats):null,lim=RL.time==="any"?0:+RL.time,mg=(RL_MOOD.find(m=>m[0]===RL.mood)||[])[2];
  return DB.items.filter(it=>{
    if(it.status!=="planned"||isUpcoming(it)||RL.skip.has(it.id))return false;
    if(on&&!on.has(qzCatOf(it.type)))return false;
    if(RL.fresh&&seenList(it).length)return false;
    if(RL.osc&&!awFilterOk(it,"nom"))return false;
    if(lim){const m=it.kind==="series"?parseDurAvg(it.episodeDuration):totalMinutes(it);if(m&&m>lim)return false}
    if(mg&&!(it.genres||[]).some(g=>mg.includes(g)))return false;
    return true;
  });
}
function rlCats(){
  const cnt={};DB.items.forEach(it=>{if(it.status==="planned"&&!isUpcoming(it)){const k=qzCatOf(it.type);cnt[k]=(cnt[k]||0)+1}});
  return QZ_CATS.filter(c=>cnt[c[0]]).map(c=>[c[0],c[1],cnt[c[0]]]);
}
const rlCell=it=>`<div class="rl-cell" data-id="${esc(it.id)}"><div class="poster">${posterHTML(it,false)}</div><div class="rl-t">${esc(it.title)}</div></div>`;
function rlRender(){
  const pool=rlPool(),cats=rlCats(),on=RL.cats?new Set(RL.cats):new Set(cats.map(c=>c[0]));
  const mins=pool.map(it=>it.kind==="series"?null:totalMinutes(it)).filter(isNum);
  const avgM=mins.length?Math.round(mins.reduce((s,x)=>s+x,0)/mins.length):null;
  const mix={};pool.forEach(it=>{const n=(QZ_CATS.find(c=>c[0]===qzCatOf(it.type))||[])[1]||"Прочее";mix[n]=(mix[n]||0)+1});
  const chip=(k,v,label,cur,extra="")=>`<button class="chip ${cur?"on":""}" data-rlk="${k}" data-rlv="${esc(v)}">${label}${extra}</button>`;
  const prev=qzShuf(pool).slice(0,12);
  const html=`<div class="dh"><h2>🎰 Рулетка вечера</h2><button class="btn icon ghost" data-close>✕</button></div>
  <div class="db rl">
    <div class="rl-flt"><label>Что крутим</label><div class="chips">${cats.map(([k,n,c])=>chip("cat",k,n,on.has(k),` <small>${c}</small>`)).join("")||`<span class="dim">В планах пусто</span>`}</div></div>
    <div class="rl-flt"><label>Сколько есть времени <span class="dim">(у сериалов — длина серии)</span></label><div class="chips">${RL_TIME.map(([v,n])=>chip("time",v,n,RL.time===v)).join("")}</div></div>
    <div class="rl-flt"><label>Настроение</label><div class="chips">${RL_MOOD.map(([v,n])=>chip("mood",v,n,RL.mood===v)).join("")}</div></div>
    <div class="rl-flt"><label>Вечер Оскара</label><div class="chips">${chip("osc","1","🏆 Только лауреаты и номинанты Оскара",RL.osc)}${RL.osc&&FINS.run?`<span class="dim" style="font-size:12.5px">⏳ загружаю премии…</span>`:""}</div></div>
    <div class="rl-flt"><label>Пересмотры</label><div class="chips">${chip("fresh","1","Только новое для обоих",RL.fresh)}${RL.skip.size?`<button class="chip" data-rl="unskip">Вернуть пропущенные <small>${RL.skip.size}</small></button>`:""}</div></div>
    <div class="rl-info"><b data-count>${pool.length}</b> ${plural(pool.length,"проект","проекта","проектов")} в барабане${pool.length?` · ${Object.entries(mix).map(([n,c])=>`${n.replace(/^\S+\s/,"")} ${c}`).join(", ")}`:""}${avgM?` · фильм в среднем ≈ ${hoursStr(avgM)}`:""}</div>
    <div class="rl-stage" id="rlStage"><div class="rl-mark"></div><div class="rl-reel idle" id="rlReel">${pool.length?prev.map(rlCell).join(""):`<div class="rl-empty">${DB.items.some(i=>i.status==="planned")?"По этим фильтрам ничего не нашлось — ослабьте их.":"План пуст — добавьте что-нибудь в «Каталоге»."}</div>`}</div></div>
    <div class="rl-res" id="rlRes"></div>
  </div>
  <div class="df"><span class="dim" style="margin-right:auto;font-size:12.5px">${rlPool().some(wantN)?"Проекты с «очень хочу» выпадают чаще: один хочет — вдвое, оба — втрое.":"Выбор честный: у каждого проекта в барабане равные шансы."}</span><button class="btn pri rl-go" id="rlSpin" ${pool.length?"":"disabled"}>🎰 Крутить!</button></div>`;
  showDlg(html);
}
function openRoulette(){RL.busy=false;RL.win=null;rlRender()}
function rlSpin(){
  if(RL.busy)return;const pool=rlPool();if(!pool.length)return;
  RL.busy=true;
  const wt=pool.map(i=>1+wantN(i));let rnd=Math.random()*wt.reduce((a,b)=>a+b,0),wi=0;while(wi<pool.length-1&&(rnd-=wt[wi])>=0)wi++;   /* «очень хочу» одного — шанс ×2, обоих — ×3 */
  const win=pool[wi],N=36,WIN=28;
  const strip=[];let prev=null;
  for(let i=0;i<N;i++){
    let it;if(i===WIN)it=win;else{let t=0;do{it=pool[Math.floor(Math.random()*pool.length)]}while(pool.length>1&&(it===prev||(i===WIN-1||i===WIN+1)&&it===win)&&++t<20)}
    strip.push(it);prev=it;
  }
  const reel=$("#rlReel"),stage=$("#rlStage"),res=$("#rlRes"),btn=$("#rlSpin");
  res.innerHTML="";reel.classList.remove("idle");reel.innerHTML=strip.map(rlCell).join("");
  btn.disabled=true;$$(".rl-flt .chip,.rl-flt button",$("#dlg")).forEach(b=>b.disabled=true);
  foxSay("roll");
  const cs=$$(".rl-cell",reel),P=cs[1].offsetLeft-cs[0].offsetLeft,half=cs[0].offsetWidth/2;
  const W=stage.clientWidth,jitter=Math.round((Math.random()-.5)*half),target=-(WIN*P+half-W/2+jitter),dur=fxOn()?7400:60;
  reel.style.transition="none";reel.style.transform="translateX(0)";void reel.offsetWidth;
  reel.style.transition=`transform ${dur}ms cubic-bezier(.08,.7,.1,1)`;reel.style.transform=`translateX(${target}px)`;
  let done=false;const fin=()=>{if(done)return;done=true;rlReveal(win)};
  reel.addEventListener("transitionend",fin,{once:true});setTimeout(fin,dur+250);
}
function rlReveal(it){
  RL.busy=false;RL.win=it;
  const reel=$("#rlReel"),res=$("#rlRes");if(!reel||!res)return;
  const cells=$$(".rl-cell",reel);if(cells[28])cells[28].classList.add("win");
  $$(".rl-flt .chip,.rl-flt button",$("#dlg")).forEach(b=>b.disabled=false);
  const sp=$("#rlSpin");if(sp){sp.disabled=false;sp.textContent="🔁 Ещё раз"}
  const sc=itemScore(it);
  const meta=[it.type,it.year,it.kind==="series"?(it.seasonsTotal?it.seasonsTotal+" "+plural(it.seasonsTotal,"сезон","сезона","сезонов"):""):(durLine(it)||"")].filter(Boolean);
  res.innerHTML=`<div class="rl-win"><div class="poster">${posterHTML(it)}</div><div class="rl-wb">
    <div class="rl-kick">Сегодня смотрим</div><h3>${esc(it.title)}</h3>
    <div class="dim">${meta.map(esc).join(" · ")}</div>
    ${(it.genres||[]).length?`<div class="chips" style="margin:8px 0">${it.genres.slice(0,5).map(g=>`<span class="tag am">${esc(g)}</span>`).join("")}</div>`:""}
    ${it.synopsis?`<p class="syn" style="margin:6px 0 12px">${esc(it.synopsis.length>260?it.synopsis.slice(0,257)+"…":it.synopsis)}</p>`:""}
    <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn pri" data-rl="go" data-id="${esc(it.id)}">▶ Смотрим!</button><button class="btn" data-rl="again">🔁 Ещё раз</button><button class="btn ghost" data-rl="skip" data-id="${esc(it.id)}">🚫 Не сегодня</button></div></div></div>`;
  res.scrollIntoView({behavior:fxOn()?"smooth":"auto",block:"nearest"});
  foxSay("rollWin");
}
document.addEventListener("click",e=>{
  const dlg=$("#dlg");
  const f=e.target.closest&&e.target.closest("[data-rlk]"),a=e.target.closest&&e.target.closest("[data-rl],#rlSpin");
  if(!f&&!a)return;
  if(f&&!(dlg&&dlg.contains(f)))return;
  if(a&&!a.matches("[data-rl=open]")&&!(dlg&&dlg.contains(a)))return;
  e.stopPropagation();e.preventDefault();
  if(f){
    if(RL.busy)return;
    const k=f.dataset.rlk,v=f.dataset.rlv;
    if(k==="cat"){const all=rlCats().map(c=>c[0]);const cur=new Set(RL.cats||all);if(cur.has(v)){if(cur.size>1)cur.delete(v)}else cur.add(v);RL.cats=cur.size===all.length?null:[...cur]}
    else if(k==="time")RL.time=v;else if(k==="mood")RL.mood=v;else if(k==="fresh")RL.fresh=!RL.fresh;
    else if(k==="osc"){
      RL.osc=!RL.osc;
      if(RL.osc&&apiKey("tmdb")&&!FINS.run&&finNeed("awards").length)finLoad("awards",false).then(()=>{if(document.getElementById("rlStage")&&!RL.busy)rlRender()});
    }
    rlRender();return;
  }
  const act=a.id==="rlSpin"?"spin":a.dataset.rl;
  if(act==="open")openRoulette();
  else if(act==="spin"||act==="again")rlSpin();
  else if(act==="unskip"){RL.skip.clear();rlRender()}
  else if(act==="skip"){if(RL.win)RL.skip.add(RL.win.id);rlSpin()}
  else if(act==="go"){closeDlg();openDetail(a.dataset.id)}
},true);
/* ============ Лисий год: итоги года (вкладка «Аналитика» → «🦊 Лисий год») ============
   Считается по просмотренным и начатым проектам с известной датой просмотра (поле «Дата просмотра»
   или первая оценка в журнале). Истории — полноэкранные слайды с автопереходом. */
const WR={y:null,i:0,slides:[],data:null};
const wrIn=i=>!i.past&&(i.status==="watched"||i.status==="watching");
function wrDate(it){
  if(it.status==="watching"){if(it.progressAt)return new Date(it.progressAt);return itemDate(it)}
  const m=typeof it.watchedAt==="string"&&it.watchedAt.match(/^(\d{4})-(\d\d)-(\d\d)/);
  if(m)return new Date(+m[1],+m[2]-1,+m[3]);
  return itemDate(it);
}
function wrYears(){
  const ys=new Set();DB.items.forEach(i=>{if(wrIn(i)){const d=wrDate(i);if(d)ys.add(d.getFullYear())}});
  return [...ys].sort((a,b)=>b-a);
}
function wrData(y){
  const R=DB.raters,all=DB.items.filter(wrIn);
  const dated=all.map(it=>({it,d:wrDate(it)})),undated=dated.filter(x=>!x.d).length;
  const Y=dated.filter(x=>x.d&&x.d.getFullYear()===y);
  let minutes=0,noDur=0;Y.forEach(x=>{const m=x.it.status==="watching"?watchedMinutes(x.it):totalMinutes(x.it);if(isNum(m)&&m>0)minutes+=m;else noDur++});
  const months=Array(12).fill(0);Y.forEach(x=>months[x.d.getMonth()]++);
  const byCat={};Y.forEach(x=>{const k=qzCatOf(x.it.type);byCat[k]=(byCat[k]||0)+1});
  const gm=new Map();Y.forEach(x=>{const sc=itemScore(x.it);(x.it.genres||[]).forEach(g=>{const o=gm.get(g)||{n:0,s:[]};o.n++;if(isNum(sc))o.s.push(sc);gm.set(g,o)})});
  const genres=[...gm].map(([g,o])=>({g,n:o.n,avg:avg(o.s)})).sort((a,b)=>b.n-a.n||cmpRu(a.g,b.g));
  const scored=Y.map(x=>({it:x.it,sc:itemScore(x.it),d:x.d})).filter(x=>isNum(x.sc));
  const top=scored.slice().sort((a,b)=>b.sc-a.sc||cmpRu(a.it.title,b.it.title));
  const per=R.map(n=>{
    const sc=Y.map(x=>({it:x.it,s:itemScore(x.it,n)})).filter(x=>isNum(x.s));
    const g2=new Map();sc.forEach(x=>(x.it.genres||[]).forEach(g=>{const a=g2.get(g)||[];a.push(x.s);g2.set(g,a)}));
    const fg=[...g2].filter(([g,a])=>a.length>=2).map(([g,a])=>({g,m:avg(a),n:a.length})).sort((a,b)=>b.m-a.m||b.n-a.n)[0]||null;
    return{n,avg:avg(sc.map(x=>x.s)),cnt:sc.length,fav:sc.slice().sort((a,b)=>b.s-a.s)[0]||null,fg};
  });
  const diffs=[];
  if(R.length>=2)Y.forEach(x=>{const a=itemScore(x.it,R[0]),b=itemScore(x.it,R[1]);if(isNum(a)&&isNum(b))diffs.push({it:x.it,a,b,d:Math.abs(a-b)})});
  const meanDiff=diffs.length?avg(diffs.map(x=>x.d)):null;
  const compat=meanDiff==null?null:Math.round(Math.max(0,100-meanDiff/2.5*100));
  const hot=diffs.slice().sort((a,b)=>b.d-a.d)[0]||null;
  const days=new Map();Y.forEach(x=>{const k=x.d.getFullYear()+"-"+x.d.getMonth()+"-"+x.d.getDate();days.set(k,(days.get(k)||{n:0,d:x.d}));days.get(k).n++});
  const busiest=[...days.values()].sort((a,b)=>b.n-a.n)[0]||null;
  const mi=months.indexOf(Math.max(...months));
  /* звания */
  const badges=[];const n=Y.length,series=Y.filter(x=>x.it.kind==="series").length,anim=Y.filter(x=>["cartoon","anime"].includes(qzCatOf(x.it.type))).length;
  const aAll=avg(scored.map(x=>x.sc));
  if(n>=1){
    if(series>n/2)badges.push(["📺","Сериальные запойщики","сериалов больше, чем фильмов"]);else if(n>=3&&series===0)badges.push(["🎬","Верны большому экрану","только фильмы"]);
    if(n>=4&&anim/n>=.25)badges.push(["🧸","Мультяшные души","четверть года — анимация"]);
    if(isNum(aAll)&&aAll>=4.2&&scored.length>=3)badges.push(["💛","Добрые зрители","средняя оценка "+f1(aAll)]);
    if(isNum(aAll)&&aAll<=3.3&&scored.length>=3)badges.push(["🧐","Строгие критики","средняя оценка "+f1(aAll)]);
    if(compat!=null&&diffs.length>=3)badges.push(compat>=82?["🤝","Единомышленники","вкусы совпали на "+compat+"%"]:compat<=60?["⚔","Вечные спорщики","вкусы совпали лишь на "+compat+"%"]:["🎭","Дополняете друг друга","вкусы совпали на "+compat+"%"]);
    if(busiest&&busiest.n>=3)badges.push(["🍿","Марафонцы","рекорд: "+busiest.n+" "+plural(busiest.n,"проект","проекта","проектов")+" за день"]);
    if(minutes/60>=100)badges.push(["🏆","Сотня часов","больше 100 часов кино"]);
    const night=months.filter(Boolean).length;if(night>=9)badges.push(["📅","Без пропусков","кино почти каждый месяц"]);
  }
  const started=Y.filter(x=>x.it.status==="watching").length;
  return{y,R,n:Y.length,started,undated,minutes,noDur,months,mi,byCat,genres,top,scored,per,diffs,meanDiff,compat,hot,busiest,badges,Y};
}
const MONTHS_IN=["январе","феврале","марте","апреле","мае","июне","июле","августе","сентябре","октябре","ноябре","декабре"];
const wrFmtDay=d=>d.toLocaleDateString("ru-RU",{day:"numeric",month:"long"});
function wrMonthsSVG(D,big){
  const mx=Math.max(1,...D.months),W=600,H=big?190:150,P=22,bw=(W-P*2)/12;
  return `<svg viewBox="0 0 ${W} ${H}" class="wr-svg" role="img" aria-label="Проектов по месяцам">
    ${D.months.map((v,i)=>{const h=v?Math.max(4,(H-P*2-14)*v/mx):2,x=P+i*bw+bw*.14,y=H-P-h;
      return `<g><rect class="wr-bar${i===D.mi&&v?" top":""}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(bw*.72).toFixed(1)}" height="${h.toFixed(1)}" rx="4" style="--d:${i*45}ms"><title>${MONTHS[i]}: ${v}</title></rect>${v?`<text x="${(x+bw*.36).toFixed(1)}" y="${(y-5).toFixed(1)}" class="wr-v">${v}</text>`:""}<text x="${(x+bw*.36).toFixed(1)}" y="${H-6}" class="wr-m">${MONTHS[i].slice(0,3).toLowerCase()}</text></g>`}).join("")}</svg>`;
}
function wrRing(p){
  const r=52,c=2*Math.PI*r;
  return `<svg viewBox="0 0 130 130" class="wr-ring"><circle cx="65" cy="65" r="${r}" class="bg"/><circle cx="65" cy="65" r="${r}" class="fg" stroke-dasharray="${(c*p/100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 65 65)"/><text x="65" y="73" text-anchor="middle" class="wr-pct">${p}%</text></svg>`;
}
/* ---------- вкладка аналитики ---------- */
function vWrapped(){
  const ys=wrYears();
  if(!ys.length)return `<div class="empty">«Лисий год» строится по датам просмотра. Укажите «Дату просмотра» у просмотренных проектов (в окне «Изменить») — и здесь появятся итоги года.<br><br><span class="dim">Новые оценки запоминают дату сами.</span></div>`;
  if(!ys.includes(WR.y))WR.y=ys.includes(new Date().getFullYear())?new Date().getFullYear():ys[0];
  const D=wrData(WR.y),R=DB.raters;
  if(!D.n)return `<div class="ptitle"><div><h1>Лисий год</h1></div><div class="chips">${ys.map(y=>`<button class="chip ${y===WR.y?"on":""}" data-wr="year" data-y="${y}">${y}</button>`).join("")}</div></div><div class="empty">В ${WR.y} году ничего не отмечено просмотренным.</div>`;
  const hrs=D.minutes/60;
  const kpis=`<div class="kpis"><div class="kpi"><span>Проектов</span><b>${D.n}</b></div><div class="kpi"><span>Часов кино</span><b>${hrs>=10?Math.round(hrs):f1(hrs)}</b></div>${D.per.map(p=>`<div class="kpi"><span>${esc(p.n)} · средняя</span><b>${isNum(p.avg)?f1(p.avg):"—"}</b></div>`).join("")}<div class="kpi"><span>Совпадение вкусов</span><b>${D.compat!=null?D.compat+"%":"—"}</b></div></div>`;
  const catRows=QZ_CATS.filter(c=>D.byCat[c[0]]).map(c=>`<tr><td>${c[1]}</td><td class="c"><b>${D.byCat[c[0]]}</b></td><td><div class="qbar c0"><i style="width:${Math.round(D.byCat[c[0]]/D.n*100)}%"></i></div></td></tr>`).join("");
  const gRows=D.genres.slice(0,8).map(g=>`<tr><td>${esc(g.g)}</td><td class="c"><b>${g.n}</b></td><td class="c">${isNum(g.avg)?scBadge(g.avg,"sm"):"—"}</td></tr>`).join("");
  const tRows=D.top.slice(0,7).map((x,i)=>`<tr data-open="${esc(x.it.id)}" style="cursor:pointer"><td class="c dim">${i+1}</td><td>${esc(x.it.title)}</td><td class="c">${scBadge(x.sc,"sm")}</td><td class="dim">${esc(wrFmtDay(x.d))}</td></tr>`).join("");
  const pRows=D.per.map(p=>`<tr><td><b>${esc(p.n)}</b></td><td class="c">${isNum(p.avg)?scBadge(p.avg,"sm"):"—"}</td><td>${p.fav?esc(p.fav.it.title)+" "+scBadge(p.fav.s,"sm"):"—"}</td><td>${p.fg?esc(p.fg.g)+" <small class='dim'>"+f1(p.fg.m)+"</small>":"<span class='dim'>мало данных</span>"}</td></tr>`).join("");
  return `<div class="ptitle"><div><h1>Лисий год ${WR.y}</h1><p>${D.n} ${plural(D.n,"проект","проекта","проектов")} за год${D.started?` (из них ${D.started} ещё в процессе)`:""}${D.undated?` · ещё ${D.undated} без даты просмотра`:""}</p></div>
    <div class="row" style="gap:8px;flex-wrap:wrap"><div class="chips">${ys.map(y=>`<button class="chip ${y===WR.y?"on":""}" data-wr="year" data-y="${y}">${y}</button>`).join("")}</div><button class="btn pri" data-wr="story">▶ Смотреть итоги</button></div></div>
  ${kpis}
  <div class="wr-grid">
    <div class="panel"><h3>По месяцам</h3>${wrMonthsSVG(D)}<p class="dim" style="margin:6px 0 0;font-size:13px">Самый кино-активный месяц — <b style="color:var(--tx)">${MONTHS[D.mi]}</b> (${D.months[D.mi]}).${D.busiest&&D.busiest.n>1?` Рекордный день — ${wrFmtDay(D.busiest.d)}: ${D.busiest.n} ${plural(D.busiest.n,"проект","проекта","проектов")}.`:""}${D.noDur?` У ${D.noDur} без длительности — в часы не вошли.`:""}</p></div>
    <div class="panel"><h3>Что смотрели</h3><div class="tbl-wrap"><table class="t"><tbody>${catRows}</tbody></table></div></div>
    <div class="panel"><h3>Жанры года</h3><div class="tbl-wrap"><table class="t"><thead><tr><th>Жанр</th><th>Проектов</th><th>Оценка</th></tr></thead><tbody>${gRows}</tbody></table></div></div>
    <div class="panel"><h3>Лучшее за год</h3>${tRows?`<div class="tbl-wrap"><table class="t"><thead><tr><th></th><th>Проект</th><th>Итог</th><th>Просмотрен</th></tr></thead><tbody>${tRows}</tbody></table></div>`:`<p class="dim">Оценок пока нет.</p>`}</div>
    <div class="panel"><h3>Каждый по отдельности</h3><div class="tbl-wrap"><table class="t"><thead><tr><th></th><th>Средняя</th><th>Любимый проект</th><th>Любимый жанр</th></tr></thead><tbody>${pRows}</tbody></table></div>
      ${D.hot&&D.hot.d>=1?`<p class="dim" style="margin:10px 0 0;font-size:13px">⚔ Больше всего спорили: <b style="color:var(--tx)">${esc(D.hot.it.title)}</b> — ${esc(R[0])} ${f1(D.hot.a)} против ${esc(R[1])} ${f1(D.hot.b)}.</p>`:""}</div>
    <div class="panel"><h3>Звания года</h3>${D.badges.length?`<div class="wr-badges">${D.badges.map(b=>`<div class="wr-badge"><span>${b[0]}</span><div><b>${esc(b[1])}</b><small>${esc(b[2])}</small></div></div>`).join("")}</div>`:`<p class="dim">Звания появятся, когда в году наберётся побольше оценок.</p>`}</div>
  </div>`;
}
/* ---------- истории ---------- */
function wrSlides(D){
  const R=D.R,S=[],hrs=D.minutes/60,fox=(document.querySelector(".sb-logo svg")||{outerHTML:""}).outerHTML;
  const bigNum=(v,suf="")=>`<div class="wr-big"><span data-count>${v}</span>${suf}</div>`;
  S.push({g:"g1",html:`<div class="wr-fox">${fox}</div><div class="wr-k">Наш</div><h1 class="wr-h">Лисий год</h1><div class="wr-year">${D.y}</div><div class="wr-sub">${R.map(esc).join(" и ")}<br>итоги кино-года</div>`});
  const days=hrs/24;
  S.push({g:"g2",html:`<div class="wr-k">За год вы посмотрели или начали</div>${bigNum(D.n)}<div class="wr-lab">${plural(D.n,"проект","проекта","проектов")}${D.started?` · ${D.started} ещё смотрим`:""}</div>
    ${D.minutes?`<div class="wr-line">Это ≈ <b>${hrs>=10?Math.round(hrs):f1(hrs)} ч</b> перед экраном${days>=1?` — целых <b>${days>=10?Math.round(days):f1(days)} сут.</b> подряд без сна и еды`:""}</div>`:""}
    <div class="wr-pills">${QZ_CATS.filter(c=>D.byCat[c[0]]).map(c=>`<span>${c[1]} · ${D.byCat[c[0]]}</span>`).join("")}</div>`});
  S.push({g:"g3",html:`<div class="wr-k">Кино-календарь</div>${wrMonthsSVG(D,true)}<div class="wr-line">Больше всего — в <b>${MONTHS_IN[D.mi]}</b>: ${D.months[D.mi]} ${plural(D.months[D.mi],"проект","проекта","проектов")}${D.busiest&&D.busiest.n>1?`<br>Рекордный день — ${wrFmtDay(D.busiest.d)}: ${D.busiest.n} за день`:""}</div>`});
  if(D.genres.length){const mx=D.genres[0].n;S.push({g:"g4",html:`<div class="wr-k">Главные жанры</div><div class="wr-gen">${D.genres.slice(0,4).map((g,i)=>`<div class="wr-gr"><span class="wr-gn">${i+1}</span><div><b>${esc(g.g)}</b><div class="wr-gb"><i style="width:${Math.round(g.n/mx*100)}%;--d:${i*120}ms"></i></div></div><span class="wr-gc">${g.n}</span></div>`).join("")}</div><div class="wr-line">${isNum(D.genres[0].avg)?`В жанре «${esc(D.genres[0].g)}» средняя оценка — <b>${f1(D.genres[0].avg)}</b>`:""}</div>`})}
  if(D.top.length){const t=D.top[0];S.push({g:"g5",html:`<div class="wr-k">Лучшее за год</div><div class="wr-top"><div class="poster">${posterHTML(t.it)}</div></div><h2 class="wr-t">${esc(t.it.title)}</h2><div class="wr-sc">${scBadge(t.sc,"big")}</div>
    ${D.top.length>1?`<div class="wr-next">${D.top.slice(1,4).map((x,i)=>`<span>${i+2}. ${esc(x.it.title)} <b>${f1(x.sc)}</b></span>`).join("")}</div>`:""}`})}
  if(D.per.some(p=>isNum(p.avg))){const harsh=D.per.filter(p=>isNum(p.avg)).sort((a,b)=>a.avg-b.avg);
    S.push({g:"g6",html:`<div class="wr-k">Каждый по-своему</div><div class="wr-per">${D.per.map(p=>`<div class="wr-pc"><b>${esc(p.n)}</b><div class="wr-avg">${isNum(p.avg)?f1(p.avg):"—"}</div><small>средняя оценка</small>${p.fav?`<div class="wr-pf">❤ ${esc(p.fav.it.title)}</div>`:""}${p.fg?`<div class="wr-pf">🎭 ${esc(p.fg.g)}</div>`:""}</div>`).join("")}</div>${harsh.length>1?`<div class="wr-line">Строже в этом году — <b>${esc(harsh[0].n)}</b> (на ${f1(harsh[1].avg-harsh[0].avg)})</div>`:""}`})}
  if(D.compat!=null)S.push({g:"g7",html:`<div class="wr-k">Совпадение вкусов</div>${wrRing(D.compat)}<div class="wr-line">${D.compat>=82?"Почти всегда на одной волне":D.compat>=65?"Вкусы близки, но спорить интересно":"Спорите — значит, неравнодушны!"}</div>${D.hot&&D.hot.d>=1?`<div class="wr-hot">⚔ ${esc(D.hot.it.title)}<br><small>${esc(R[0])} ${f1(D.hot.a)} · ${esc(R[1])} ${f1(D.hot.b)}</small></div>`:""}`});
  S.push({g:"g8",html:`<div class="wr-k">Звания ${D.y} года</div>${D.badges.length?`<div class="wr-badges big">${D.badges.slice(0,4).map(b=>`<div class="wr-badge"><span>${b[0]}</span><div><b>${esc(b[1])}</b><small>${esc(b[2])}</small></div></div>`).join("")}</div>`:`<div class="wr-line">Хороший год — и это только начало!</div>`}
    <div class="wr-end"><button class="btn pri" data-wr="copy">📋 Скопировать итоги</button><button class="btn" data-wr="restart">↺ Сначала</button></div><div class="wr-sub">До встречи в ${D.y+1}! 🦊</div>`});
  return S;
}
function wrText(D){
  const L=[`🦊 Наш Лисий год ${D.y}`,`• ${D.n} ${plural(D.n,"проект","проекта","проектов")}${D.minutes?`, ≈ ${Math.round(D.minutes/60)} ч`:""}`];
  if(D.genres[0])L.push(`• Главный жанр: ${D.genres[0].g}`);
  if(D.top[0])L.push(`• Лучшее: ${D.top[0].it.title} (${f1(D.top[0].sc)})`);
  D.per.forEach(p=>{if(isNum(p.avg))L.push(`• ${p.n}: средняя ${f1(p.avg)}`)});
  if(D.compat!=null)L.push(`• Совпадение вкусов: ${D.compat}%`);
  if(D.badges.length)L.push(`• ${D.badges.slice(0,3).map(b=>b[0]+" "+b[1]).join(" · ")}`);
  return L.join("\n");
}
const WR_MS=7000;
function openWrapped(y){
  const D=wrData(y);if(!D.n){toast("В этом году пока нечего показывать");return}
  WR.data=D;WR.slides=wrSlides(D);WR.i=0;
  const d=showDlg(`<div class="wr-wrap"><div class="wr-bars">${WR.slides.map((_,i)=>`<i data-i="${i}"><b></b></i>`).join("")}</div><button class="wr-x" data-close aria-label="Закрыть">✕</button><div class="wr-slide" id="wrSlide"></div><button class="wr-zone l" data-wr="prev" aria-label="Назад"></button><button class="wr-zone r" data-wr="next" aria-label="Дальше"></button></div>`,"dlg2");
  d.classList.add("wr");d.addEventListener("close",()=>{d.classList.remove("wr");foxHide()},{once:true});
  wrShow(0);foxSay("wrapped");
}
function wrShow(i){
  i=Math.max(0,Math.min(WR.slides.length-1,i));WR.i=i;
  const sl=$("#wrSlide");if(!sl)return;
  const s=WR.slides[i];
  sl.className="wr-slide "+s.g;sl.innerHTML=`<div class="wr-in">${s.html}</div>`;
  $$(".wr-bars i").forEach((b,k)=>{b.className=k<i?"done":k===i?"cur":"";const f=b.firstChild;f.style.animation="none";void f.offsetWidth;
    if(k===i&&i<WR.slides.length-1&&fxOn()){f.style.animation=`wrFill ${WR_MS}ms linear forwards`;f.onanimationend=()=>wrShow(WR.i+1)}else f.onanimationend=null});
  fxCount(sl);
}
document.addEventListener("click",e=>{
  const t=e.target.closest&&e.target.closest("[data-wr]");if(!t)return;
  e.stopPropagation();e.preventDefault();
  const a=t.dataset.wr;
  if(a==="year"){WR.y=+t.dataset.y;render()}
  else if(a==="story")openWrapped(WR.y);
  else if(a==="next")wrShow(WR.i+1);
  else if(a==="prev")wrShow(WR.i-1);
  else if(a==="restart")wrShow(0);
  else if(a==="copy"){const txt=wrText(WR.data);(navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>toast("Итоги скопированы — можно вставлять в чат")).catch(()=>{prompt("Скопируйте текст:",txt)})}
},true);
document.addEventListener("keydown",e=>{
  const d=$("#dlg2");if(!d||!d.open||!d.classList.contains("wr"))return;
  if(e.key==="ArrowRight"||e.key===" "){wrShow(WR.i+1);e.preventDefault()}else if(e.key==="ArrowLeft"){wrShow(WR.i-1);e.preventDefault()}
});
/* пауза при удержании */
document.addEventListener("pointerdown",e=>{if(e.target.closest&&e.target.closest("#dlg2.wr .wr-zone"))$("#dlg2").classList.add("hold")},true);
["pointerup","pointercancel","pointerleave"].forEach(ev=>document.addEventListener(ev,()=>$("#dlg2")&&$("#dlg2").classList.remove("hold"),true));
/* Плиточная карта мира: [x,y] клетки для каждой страны (код ISO 3166-1 alpha-2). Сгенерировано legacy/geo_layout.py */
const GEO_GRID={w:45,h:22,t:{"RU":[35,2],"CA":[0,4],"US":[1,8],"CN":[35,9],"BR":[6,17],"AU":[39,19],"IN":[32,11],"AR":[5,20],"KZ":[31,6],"DZ":[16,10],"CD":[21,16],"SA":[26,11],"MX":[1,11],"ID":[37,16],"SD":[23,13],"LY":[19,10],"IR":[28,9],"MN":[35,6],"PE":[3,17],"TD":[20,13],"NE":[18,12],"AO":[20,17],"ML":[14,12],"ZA":[21,20],"CO":[4,15],"ET":[25,14],"BO":[5,18],"MR":[13,12],"EG":[23,11],"TZ":[24,16],"NG":[17,14],"VE":[4,14],"NA":[19,19],"MZ":[24,18],"PK":[31,10],"TR":[24,8],"CL":[4,20],"ZM":[22,17],"MM":[34,11],"AF":[31,9],"SS":[23,14],"SO":[27,14],"CF":[20,14],"UA":[23,5],"MG":[27,18],"BW":[21,19],"KE":[25,15],"FR":[16,6],"YE":[27,12],"TH":[35,13],"ES":[14,8],"TM":[30,8],"CM":[18,14],"PG":[40,16],"SE":[19,2],"UZ":[30,7],"MA":[14,10],"IQ":[26,9],"PY":[5,19],"ZW":[23,18],"JP":[39,9],"DE":[18,5],"CG":[19,15],"FI":[22,2],"VN":[35,12],"MY":[35,15],"NO":[18,2],"CI":[14,14],"PL":[20,5],"OM":[29,11],"IT":[18,7],"PH":[37,13],"EC":[3,15],"BF":[15,13],"NZ":[43,21],"GA":[18,15],"GN":[13,13],"GB":[15,4],"UG":[23,15],"GH":[15,14],"RO":[21,6],"LA":[35,11],"GY":[5,14],"BY":[22,4],"KG":[32,7],"SN":[12,13],"SY":[25,9],"KH":[36,13],"UY":[6,20],"SR":[5,15],"TN":[18,9],"BD":[33,11],"NP":[33,10],"TJ":[31,8],"GR":[21,8],"NI":[2,13],"AE":[28,11],"AL":[20,7],"AM":[26,8],"AT":[19,6],"AZ":[27,8],"BA":[19,7],"BE":[16,5],"BG":[22,7],"BH":[28,10],"BI":[23,16],"BJ":[16,14],"BN":[36,14],"BS":[3,11],"BT":[34,10],"BZ":[2,12],"CH":[17,6],"CR":[3,13],"CU":[3,12],"CY":[23,9],"CZ":[19,5],"DJ":[26,13],"DK":[18,4],"DO":[4,12],"EE":[21,3],"ER":[25,13],"FJ":[44,18],"GE":[26,7],"GL":[7,0],"GM":[11,13],"GQ":[17,15],"GT":[1,12],"GW":[12,14],"HK":[36,11],"HN":[1,13],"HR":[20,6],"HT":[4,11],"HU":[21,5],"IE":[13,4],"IL":[24,10],"IS":[11,1],"JM":[4,13],"JO":[24,9],"KP":[38,8],"KR":[38,9],"KW":[27,10],"LB":[25,10],"LK":[32,14],"LR":[13,14],"LS":[22,20],"LT":[21,4],"LU":[17,5],"LV":[22,3],"MD":[22,6],"ME":[21,7],"MK":[20,8],"MT":[19,9],"MU":[29,18],"MV":[32,15],"MW":[24,17],"NC":[42,19],"NL":[17,4],"PA":[3,14],"PR":[5,12],"PS":[23,10],"PT":[13,8],"QA":[27,11],"RS":[19,8],"RW":[22,16],"SG":[36,15],"SI":[18,6],"SK":[20,4],"SL":[12,15],"SV":[2,14],"SZ":[23,19],"TG":[16,13],"TL":[38,17],"TT":[5,13],"TW":[37,11],"XK":[22,8]}};
/* ============ География: страны и языки (вкладка «Аналитика» → «🗺 География») ============
   Страны и язык оригинала берутся из TMDB (it.geo = {c:["US","GB"], l:"en"}) — нужен ключ TMDB.
   Подтягиваются в фоне при открытии вкладки (3 запроса одновременно) и сохраняются в записи.
   Карта — плиточная: одна плитка на страну (раскладка в 356-geo-data.js). */
const GEO={busy:false,done:0,total:0,sel:null,quest:null};
const GEO_STARS=["JP","KR","FR","IN","MX","ES","IT","DE","SE","DK","IR","TR","BR","AR","PL","CN","TH","NG","EG","RU","AU","CA","NZ","IE","NO","FI","IS","CZ","GR","CO"];
let GEO_RN=null,GEO_LN=null;
try{GEO_RN=new Intl.DisplayNames(["ru"],{type:"region"});GEO_LN=new Intl.DisplayNames(["ru"],{type:"language"})}catch(e){logErr("Названия стран",e,1)}
const geoCountry=c=>{try{return(GEO_RN&&GEO_RN.of(c))||c}catch(e){return c}};
const GEO_LX={xx:"Без речи",cn:"Кантонский",sh:"Сербохорватский"};
const geoLang=l=>{if(GEO_LX[l])return GEO_LX[l];try{const n=GEO_LN&&GEO_LN.of(l);return n&&n!==l?n.charAt(0).toUpperCase()+n.slice(1):l}catch(e){return l}};
/* что вытащить из ответа TMDB */
function tmdbGeo(kind,d){
  const c1=(d.origin_country||[]).filter(Boolean),c2=(d.production_countries||[]).map(x=>x.iso_3166_1).filter(Boolean);
  const c=kind==="tv"?(c1.length?c1:c2):(c2.length?c2:c1);
  return{c:[...new Set(c)],l:d.original_language||""};
}
async function geoEnsure(){
  if(GEO.busy||!apiKey("tmdb"))return;
  const todo=DB.items.filter(i=>i.tmdb&&i.tmdb.id&&!i.geo&&!(i.geoTry&&Date.now()-i.geoTry<7*864e5));
  if(!todo.length)return;
  GEO.busy=true;GEO.total=todo.length;GEO.done=0;let ch=0;
  const worker=async()=>{
    while(todo.length){
      const it=todo.shift();
      try{const d=await tmdbGet(`/${it.tmdb.type}/${it.tmdb.id}`,{language:"ru-RU"});it.geo=tmdbGeo(it.tmdb.type,d);delete it.geoTry;ch++}
      catch(e){it.geoTry=Date.now()}
      GEO.done++;const p=$("#geoProg");if(p)p.textContent=`Загружаю страны и языки: ${GEO.done} из ${GEO.total}…`;
    }
  };
  await Promise.all([worker(),worker(),worker()]);
  GEO.busy=false;
  if(ch)save();
  if(UI.tab==="analytics"&&UI.sub==="geo")render();
}
function geoStats(){
  const C=new Map(),L=new Map();let have=0,miss=0;
  const add=(m,k,it)=>{let o=m.get(k);if(!o){o={k,items:[],s:[],per:DB.raters.map(()=>[])};m.set(k,o)}o.items.push(it);const sc=itemScore(it);if(isNum(sc))o.s.push(sc);DB.raters.forEach((n,i)=>{const v=itemScore(it,n);if(isNum(v))o.per[i].push(v)})};
  for(const it of DB.items){
    if(it.status!=="watched")continue;
    if(!it.geo||!(it.geo.c||[]).length&&!it.geo.l){miss++;continue}
    have++;(it.geo.c||[]).forEach(c=>add(C,c,it));if(it.geo.l)add(L,it.geo.l,it);
  }
  const fin=m=>[...m.values()].map(o=>Object.assign(o,{n:o.items.length,avg:avg(o.s),pa:o.per.map(a=>avg(a))})).sort((a,b)=>b.n-a.n||(b.avg||0)-(a.avg||0));
  return{C:fin(C),L:fin(L),have,miss,total:have+miss};
}
function geoMapSVG(G){
  const cm=new Map(G.C.map(o=>[o.k,o])),mx=Math.max(1,...G.C.map(o=>o.n)),S=24,gap=2,P=S+gap;
  const tiles=Object.entries(GEO_GRID.t).map(([c,[x,y]])=>{
    const o=cm.get(c),k=o?.35+.65*Math.log(o.n+1)/Math.log(mx+1):0,sel=GEO.sel===c;
    const tip=geoCountry(c)+(o?`: ${o.n} ${plural(o.n,"проект","проекта","проектов")}${isNum(o.avg)?`, средняя ${f1(o.avg)}`:""}`:" — пока ничего");
    return `<g class="gt${o?" on":""}${sel?" sel":""}" data-geo="${c}" transform="translate(${x*P},${y*P})"><rect width="${S}" height="${S}" rx="5" style="${o?`fill:color-mix(in srgb,var(--ui) ${Math.round(k*100)}%,var(--card2))`:""}"/><text x="${S/2}" y="${S/2+3.4}" text-anchor="middle" class="${o&&k>.62?"hi":""}">${c}</text><title>${esc(tip)}</title></g>`;
  }).join("");
  return `<svg viewBox="0 0 ${GEO_GRID.w*P} ${GEO_GRID.h*P}" class="geo-svg" role="img" aria-label="Карта-мозаика: страны, откуда вы смотрели кино">${tiles}</svg>`;
}
function geoRows(list,nameFn,lim){
  const mx=Math.max(1,...list.map(o=>o.n));
  return list.slice(0,lim).map(o=>`<tr><td>${esc(nameFn(o.k))}</td><td class="c"><b>${o.n}</b></td><td style="min-width:90px"><div class="qbar c0"><i style="width:${Math.round(o.n/mx*100)}%"></i></div></td><td class="c">${isNum(o.avg)?scBadge(o.avg,"sm"):"—"}</td>${DB.raters.map((n,i)=>`<td class="c">${isNum(o.pa[i])?f1(o.pa[i]):"<span class='dim'>·</span>"}</td>`).join("")}</tr>`).join("");
}
function vGeo(){
  const G=geoStats(),key=!!apiKey("tmdb"),R=DB.raters;
  const watched=DB.items.filter(i=>i.status==="watched").length;
  const head=`<div class="ptitle"><div><h1>География кино</h1><p>Откуда ваше кино: страны производства и язык оригинала</p></div></div>`;
  if(!G.have){
    return head+`<div class="empty">${key?`<span id="geoProg">${GEO.busy?`Загружаю страны и языки: ${GEO.done} из ${GEO.total}…`:"Данных о странах пока нет — они подтянутся из TMDB автоматически. Если ничего не происходит, свяжите проекты с TMDB (кнопка «Заполнить из TMDB» в окне «Изменить»)."}</span>`:`Страны и языки берутся из TMDB. Добавьте ключ TMDB во вкладке <a href="#data">«Данные»</a> — и карта заполнится сама.`}</div>`;
  }
  const sel=GEO.sel&&G.C.find(o=>o.k===GEO.sel);
  const top=G.C[0],unseen=GEO_STARS.filter(c=>!G.C.some(o=>o.k===c));
  if(!GEO.quest||!unseen.includes(GEO.quest))GEO.quest=unseen.length?unseen[Math.floor(Math.random()*unseen.length)]:null;
  const pct=Math.round(G.C.length/Object.keys(GEO_GRID.t).length*100);
  return head+`
  <div class="kpis"><div class="kpi"><span>Стран</span><b>${G.C.length}</b></div><div class="kpi"><span>Языков оригинала</span><b>${G.L.length}</b></div><div class="kpi"><span>Любимая страна</span><b class="geo-fav">${top?esc(geoCountry(top.k)):"—"}</b></div><div class="kpi"><span>Открыто на карте</span><b>${pct}%</b></div><div class="kpi"><span>Проектов с данными</span><b>${G.have}</b><small class="dim"> из ${watched}</small></div></div>
  ${G.miss&&key?`<p class="dim" id="geoProg" style="margin:-6px 0 12px;font-size:13px">${GEO.busy?`Загружаю страны и языки: ${GEO.done} из ${GEO.total}…`:`У ${G.miss} ${plural(G.miss,"проекта","проектов","проектов")} нет данных о стране (не связаны с TMDB).`}</p>`:""}
  ${!key?`<p class="rnote">Чтобы данные обновлялись, добавьте ключ TMDB во вкладке «Данные».</p>`:""}
  <div class="panel geo-map"><h3>Карта-мозаика <small class="dim">один квадрат — одна страна, чем ярче, тем больше проектов</small></h3>${geoMapSVG(G)}
    <div class="geo-leg"><span>меньше</span><i style="background:color-mix(in srgb,var(--ui) 35%,var(--card2))"></i><i style="background:color-mix(in srgb,var(--ui) 60%,var(--card2))"></i><i style="background:color-mix(in srgb,var(--ui) 85%,var(--card2))"></i><i style="background:var(--acc)"></i><span>больше</span><span class="dim" style="margin-left:auto">нажмите на квадрат, чтобы увидеть проекты</span></div>
    ${sel?`<div class="geo-sel"><h4>${esc(geoCountry(sel.k))} · ${sel.n} ${plural(sel.n,"проект","проекта","проектов")}</h4><div class="geo-items">${sel.items.map(it=>`<div class="geo-it" data-open="${esc(it.id)}" title="${esc(it.title)}"><div class="poster">${posterHTML(it,false)}</div><span>${esc(it.title)}</span>${scBadge(itemScore(it),"sm")}</div>`).join("")}</div></div>`:""}</div>
  <div class="wr-grid" style="margin-top:16px">
    <div class="panel"><h3>Страны</h3><div class="tbl-wrap"><table class="t"><thead><tr><th>Страна</th><th>Проектов</th><th></th><th>Оценка</th>${R.map(n=>`<th>${esc(n)}</th>`).join("")}</tr></thead><tbody>${geoRows(G.C,geoCountry,14)}</tbody></table></div>${G.C.length>14?`<p class="dim" style="margin:8px 0 0;font-size:12.5px">Показаны 14 из ${G.C.length}. Остальные — на карте.</p>`:""}</div>
    <div class="panel"><h3>Языки оригинала</h3><div class="tbl-wrap"><table class="t"><thead><tr><th>Язык</th><th>Проектов</th><th></th><th>Оценка</th>${R.map(n=>`<th>${esc(n)}</th>`).join("")}</tr></thead><tbody>${geoRows(G.L,geoLang,12)}</tbody></table></div>
      ${(()=>{const n=G.L.filter(o=>o.k!=="en").reduce((s,o)=>s+o.n,0),all=G.L.reduce((s,o)=>s+o.n,0);return all?`<p class="dim" style="margin:8px 0 0;font-size:13px">Не на английском: <b style="color:var(--tx)">${Math.round(n/all*100)}%</b> проектов.</p>`:""})()}</div>
  </div>
  ${GEO.quest?`<div class="panel geo-quest"><h3>🎯 Задание на вечер</h3><p style="margin:0 0 10px">Вы ещё не смотрели ничего из страны — <b>${esc(geoCountry(GEO.quest))}</b>. Заглянуть в каталог за подходящим фильмом?</p><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn pri" data-geoact="catalog">В каталог</button><button class="btn" data-geoact="reroll">🎲 Другая страна</button><span class="dim" style="font-size:12.5px">Ещё не открыто: ${unseen.slice(0,10).map(geoCountry).join(", ")}${unseen.length>10?"…":""}</span></div></div>`:""}`;
}
{const b=render;render=function(top){b(top);if(UI.tab==="analytics"&&UI.sub==="geo")geoEnsure()}}
document.addEventListener("click",e=>{
  const g=e.target.closest&&e.target.closest("[data-geo]"),a=e.target.closest&&e.target.closest("[data-geoact]");
  if(!g&&!a)return;
  e.stopPropagation();e.preventDefault();
  if(g){GEO.sel=GEO.sel===g.dataset.geo?null:g.dataset.geo;render();return}
  if(a.dataset.geoact==="reroll"){GEO.quest=null;render()}
  else if(a.dataset.geoact==="catalog"){UI.tab="catalog";saveUI();location.hash="catalog";render(true);foxSay("geo")}
},true);
/* ============ резервные копии ============
   Копии лежат в IndexedDB этого браузера (ключ "snaps"). В копию не входят фото-картинки (data:…),
   при восстановлении текущие фото остаются на месте. Виды: auto — само, раз в ~6 ч при изменениях;
   manual — по кнопке; safety — перед импортом «Заменить», сбросом и восстановлением. */
const SNAP_KEY="snaps";
const SNAP_LIMIT={auto:8,manual:10,safety:4};
const SNAP_KIND={auto:"авто",manual:"вручную",safety:"страховка"};
let SNAPS=null,snapDeb=0;
async function snapLoad(){const a=await IDB.read(SNAP_KEY);SNAPS=Array.isArray(a)?a:[];return SNAPS}
function snapJSON(){const d=clone(DB);d.items.forEach(picsOff);return JSON.stringify(d)}
function snapHash(s){let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return h>>>0}
async function snapNow(kind="manual",note=""){
  if(!DB)return null;
  const json=snapJSON(),h=snapHash(json),t=Date.now(),n=DB.items.length,w=DB.items.filter(i=>i.status==="watched").length;/* снимок берём сразу, до любых await */
  await snapLoad();
  const last=SNAPS.filter(s=>s.kind===kind).slice(-1)[0];
  if(kind==="auto"&&last&&last.h===h)return null;
  const s={id:"s"+t.toString(36)+Math.random().toString(36).slice(2,5),t,kind,note,h,n,w,bytes:json.length,json};
  SNAPS.push(s);
  for(const k in SNAP_LIMIT){const L=SNAPS.filter(x=>x.kind===k);while(L.length>SNAP_LIMIT[k])SNAPS.splice(SNAPS.indexOf(L.shift()),1)}
  await IDB.set(SNAP_KEY,SNAPS);
  snapPaint();
  return s;
}
async function snapMaybe(){await snapLoad();const last=SNAPS.filter(s=>s.kind==="auto").pop();if(last&&Date.now()-last.t<6*3600e3)return;snapNow("auto","автоматически")}
async function snapRestore(id){
  await snapLoad();const s=SNAPS.find(x=>x.id===id);if(!s)return;
  if(!confirm(`Восстановить копию от ${fmtAt(s.t)}?\n\nТекущие данные сначала сохранятся как «страховочная» копия.`+(CLOUD&&CLOUD.room?"\n\nВнимание: облако включено — восстановление уйдёт и второму человеку.":"")))return;
  await snapNow("safety","перед восстановлением");
  const d=JSON.parse(s.json),cur=new Map(DB.items.map(i=>[i.id,i]));
  d.items.forEach(i=>picsBack(i,cur.get(i.id)));
  DB=normalize(d);commit();toast("Данные восстановлены из копии от "+fmtAt(s.t,false));
}
/* реакция на изменения данных */
{
  const sv=save;save=function(){sv();clearTimeout(snapDeb);snapDeb=setTimeout(snapMaybe,60000)};
  const di=doImport;doImport=async function(f){if(impMode==="replace")await snapNow("safety","перед импортом");return di(f)};
  setTimeout(()=>{if(DB)snapMaybe()},12000);
}
const snapSize=b=>b>=1e6?(b/1e6).toFixed(1)+" МБ":Math.max(1,Math.round(b/1e3))+" КБ";
function backupPanel(){
  return `<div class="panel" id="bakP" style="grid-column:1/-1"><h3>💾 Резервные копии</h3>
    <p>Копии хранятся в этом браузере. Сама создаётся примерно раз в 6 часов, если данные менялись (последние ${SNAP_LIMIT.auto}); перед импортом «Заменить», сбросом и восстановлением добавляется страховочная. Фото в копии не входят — при восстановлении ваши текущие фото остаются на месте.</p>
    <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:10px"><button class="btn pri" data-bak="now">💾 Создать копию сейчас</button><span class="dim" id="bakNote"></span></div>
    <div id="bakBody"><span class="dim">Загружаю список…</span></div></div>`;
}
async function snapPaint(){
  const box=$("#bakBody");if(!box)return;
  const L=(await snapLoad()).slice().sort((a,b)=>b.t-a.t);
  if(!$("#bakBody"))return;
  let spark="";
  if(L.length>=3){
    const A=L.slice().reverse(),mx=Math.max(...A.map(s=>s.n)),mn=Math.min(...A.map(s=>s.n)),W=220,H=40,x=i=>6+i*(W-12)/(A.length-1),y=v=>mx===mn?H/2:H-6-(v-mn)/(mx-mn)*(H-12);
    spark=`<div class="bak-spark"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Число записей по копиям"><polyline fill="none" stroke="var(--ui)" stroke-width="2" points="${A.map((s,i)=>x(i).toFixed(1)+","+y(s.n).toFixed(1)).join(" ")}"/>${A.map((s,i)=>`<circle cx="${x(i).toFixed(1)}" cy="${y(s.n).toFixed(1)}" r="2.6" fill="var(--ui)"><title>${fmtAt(s.t,false)}: ${s.n} записей</title></circle>`).join("")}</svg><span class="dim">записей в копиях: ${A[0].n} → ${A[A.length-1].n}</span></div>`;
  }
  const tot=L.reduce((s,x)=>s+x.bytes,0);
  box.innerHTML=L.length?`${spark}<div class="tbl-wrap"><table class="t bak-t"><thead><tr><th>Дата</th><th>Вид</th><th>Записей</th><th>Просмотрено</th><th>Размер</th><th></th></tr></thead><tbody>${L.map(s=>`<tr><td>${esc(fmtAt(s.t))}</td><td><span class="bak-k ${s.kind}">${SNAP_KIND[s.kind]||s.kind}</span>${s.note?` <small class="dim">${esc(s.note)}</small>`:""}</td><td>${s.n}</td><td>${s.w}</td><td>${snapSize(s.bytes)}</td><td class="bak-act"><button class="btn sm" data-bak="restore" data-id="${s.id}">↩ Восстановить</button><button class="btn sm ghost" data-bak="dl" data-id="${s.id}" title="Скачать файл">⬇</button><button class="btn sm ghost" data-bak="del" data-id="${s.id}" title="Удалить копию">🗑</button></td></tr>`).join("")}</tbody></table></div>
    <p class="dim" style="font-size:12.5px;margin:8px 0 0">Всего копий: ${L.length} · ${snapSize(tot)}<span id="bakQuota"></span></p>`:`<p class="dim">Копий пока нет — первая появится автоматически или по кнопке выше.</p>`;
  try{const e=await navigator.storage.estimate();const q=$("#bakQuota");if(q&&e&&e.usage)q.textContent=` · браузер хранит всего ${snapSize(e.usage)} из ≈${snapSize(e.quota)}`}catch(e){}
}
{const base=render;render=function(top){base(top);if(UI.tab==="data")snapPaint()}}
document.addEventListener("click",async e=>{
  const t=e.target.closest&&e.target.closest("[data-bak]");if(!t)return;
  e.stopPropagation();e.preventDefault();
  const a=t.dataset.bak,id=t.dataset.id;
  if(a==="now"){const s=await snapNow("manual","по кнопке");if(s){toast("Копия создана");foxSay("backup")}}
  else if(a==="restore")snapRestore(id);
  else if(a==="dl"){await snapLoad();const s=SNAPS.find(x=>x.id===id);if(s){const d=new Date(s.t);download(`lisi-kopiya-${d.toISOString().slice(0,10)}-${String(d.getHours()).padStart(2,"0")}${String(d.getMinutes()).padStart(2,"0")}.json`,(()=>{const o=JSON.parse(s.json);delete o.apiKeys;return JSON.stringify(o)})());toast("Файл копии выгружен")}}
  else if(a==="del"){if(!confirm("Удалить эту копию?"))return;await snapLoad();SNAPS=SNAPS.filter(x=>x.id!==id);await IDB.set(SNAP_KEY,SNAPS);snapPaint()}
},true);
/* ============ GLOBAL SEARCH (Ctrl+K or /) ============ */
const GS={sel:0,res:[]};
const gsNorm=s=>String(s||"").toLowerCase().replace(/ё/g,"е").trim();
function gsSearch(q){
  q=gsNorm(q);if(!q)return [];
  const out=[],rank=(t)=>{const n=gsNorm(t);if(!n)return 0;if(n===q)return 100;if(n.startsWith(q))return 80;if(n.split(/[\s:—–-]+/).some(w=>w.startsWith(q)))return 60;if(n.includes(q))return 40;return 0};
  const grp={watched:"Просмотрено",watching:"Смотрим",planned:"В планах"};
  for(const it of DB.items){
    let r=Math.max(rank(it.title),rank(it.ext&&it.ext.en)*.95);
    if(!r&&(it.tags||[]).some(t=>gsNorm(t).includes(q.replace(/^#/,""))))r=30;
    if(!r&&it.genres.some(g=>gsNorm(g).startsWith(q)))r=20;
    if(!r&&String(it.year||"")===q)r=25;
    let nt="";if(!r&&q.length>2)for(const n of DB.raters){const x=noteOf(it,n);if(x&&noteOpen(it,n)&&gsNorm(x.t).includes(q)){r=15;const k=Math.max(0,gsNorm(x.t).indexOf(q)-24);nt=`${n}: ${k?"…":""}${x.t.slice(k,k+90).replace(/\s+/g," ")}`;break}}
    if(!r)continue;
    const sc=itemScore(it);
    out.push({r:r+(it.status==="watched"?3:0),g:grp[it.status]||"Записи",kind:"item",id:it.id,it,title:it.title,sub:nt||[it.type,it.year,it.ext&&it.ext.en&&gsNorm(it.ext.en)!==gsNorm(it.title)?it.ext.en:""].filter(Boolean).join(" · "),sc});
  }
  for(const c of DB.catalog||[]){
    if(c.link&&c.link.itemId&&itemById(c.link.itemId))continue;
    const r=rank(c.title);if(!r)continue;
    out.push({r:r-5,g:"Каталог кинокомиксов",kind:"cat",id:c.id,title:c.title,sub:[c.franchise,c.year].filter(Boolean).join(" · ")});
  }
  out.sort((a,b)=>b.r-a.r||cmpRu(a.title,b.title));
  return out.slice(0,40);
}
function gsResultsHTML(){
  if(!GS.q)return `<div class="gs-empty">Введите название, английское название, #тег, жанр или год</div>`;
  if(!GS.res.length)return `<div class="gs-empty">Ничего не найдено по запросу «${esc(GS.q)}»</div>`;
  const order=["Просмотрено","Смотрим","В планах","Записи","Каталог кинокомиксов"];
  let html="",idx=0;
  for(const g of order){const L=GS.res.filter(x=>x.g===g);if(!L.length)continue;
    html+=`<div class="gs-g">${g} <small>${L.length}</small></div>`;
    html+=L.map(x=>{const i=GS.res.indexOf(x);idx++;return `<button class="gs-r${i===GS.sel?" on":""}" data-gi="${i}" role="option" aria-selected="${i===GS.sel}">
      <span class="mini">${x.it?posterHTML(x.it,false):`<span class="gs-ci"><i class="ico ico-comics"></i></span>`}</span>
      <span class="gs-t"><b>${esc(x.title)}</b><small>${esc(x.sub)}</small></span>
      ${x.kind==="item"&&isNum(x.sc)?scBadge(x.sc,"sm"):""}</button>`}).join("");
  }
  return html;
}
function gsPaint(){const b=$("#gsRes");if(!b)return;b.innerHTML=gsResultsHTML();const on=$(".gs-r.on",b);if(on)on.scrollIntoView({block:"nearest"})}
function gsOpen(){
  const d=$("#gsDlg");if(!DB||d.open)return;
  d.innerHTML=`<div class="gs-box"><div class="gs-in"><i class="ico ico-search"></i><input id="gsQ" placeholder="Поиск по всей коллекции…" autocomplete="off" spellcheck="false" aria-label="Глобальный поиск"><kbd>Esc</kbd><button type="button" class="btn icon ghost gs-x" aria-label="Закрыть поиск" onclick="this.closest('dialog').close()">✕</button></div><div class="gs-res" id="gsRes" role="listbox"></div><div class="gs-ft"><span><kbd>↑</kbd><kbd>↓</kbd> выбор</span><span><kbd>Enter</kbd> открыть</span><span><kbd>Ctrl</kbd><kbd>K</kbd> поиск</span></div></div>`;
  GS.q="";GS.res=[];GS.sel=0;d.showModal();gsPaint();
  const q=$("#gsQ",d);q.focus();
  q.addEventListener("input",()=>{GS.q=q.value.trim();GS.res=gsSearch(GS.q);GS.sel=0;gsPaint()});
  q.addEventListener("keydown",e=>{
    if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();if(!GS.res.length)return;GS.sel=(GS.sel+(e.key==="ArrowDown"?1:-1)+GS.res.length)%GS.res.length;gsPaint()}
    else if(e.key==="Enter"){e.preventDefault();gsGo(GS.sel)}
  });
  $("#gsRes",d).addEventListener("click",e=>{const b=e.target.closest("[data-gi]");if(b)gsGo(+b.dataset.gi)});
  $("#gsRes",d).addEventListener("mousemove",e=>{const b=e.target.closest("[data-gi]");if(b&&+b.dataset.gi!==GS.sel){GS.sel=+b.dataset.gi;$$(".gs-r",d).forEach(x=>x.classList.toggle("on",x===b))}});
}
function gsGo(i){
  const x=GS.res[i];if(!x)return;const d=$("#gsDlg");d.close();
  if(x.kind==="cat"){openCatalog(x.id);return}
  openDetail(x.id,null);
}
(function(){
  const d=$("#gsDlg");
  d.addEventListener("click",e=>{if(e.target===d)d.close()});
  $("#searchBtn").addEventListener("click",gsOpen);
  document.addEventListener("keydown",e=>{
    const typing=e.target.matches&&e.target.matches("input,textarea,select,[contenteditable]");
    if((e.ctrlKey||e.metaKey)&&(e.key==="k"||e.key==="K"||e.code==="KeyK")){e.preventDefault();if($("#gsDlg").open)$("#gsDlg").close();else if(!$("dialog[open]"))gsOpen();return}
    if(e.key==="/"&&!typing&&!$("dialog[open]")){e.preventDefault();gsOpen()}
  });
})();

/* ============ запуск: кнопки шапки и инициализация ============ */
$("#cloudBtn").onclick=()=>{UI.dataSub="cloud";saveUI();if(UI.tab==="data")render();else{dataKeep=true;location.hash="data"}setTimeout(()=>$("#cloudP")?.scrollIntoView({behavior:"smooth",block:"center"}),60)};
$("#themeBtn").onclick=(e)=>{e.stopPropagation();toggleThemePicker()};
/* боковое меню на широком экране: с подписями или только значки (запоминается на этом устройстве) */
function sbApply(){const w=UI.sbWide!==false;document.body.classList.toggle("sb-wide",w);const b=$("#sbToggle");
  if(b){const t=w?"Свернуть меню":"Закрепить меню";b.title=t;b.setAttribute("aria-label",t);b.setAttribute("aria-expanded",w);$(".sb-ln",b).textContent=w?"Свернуть":"Закрепить"}}
$("#sbToggle").onclick=()=>{UI.sbWide=UI.sbWide===false;saveUI();sbApply()};sbApply();
/* кнопка «+» прячется при прокрутке вниз и возвращается при прокрутке вверх */
{let y0=scrollY;addEventListener("scroll",()=>{if(!wPhone.matches)return;const y=scrollY;if(Math.abs(y-y0)<8)return;document.body.classList.toggle("fabhide",y>y0&&y>120);y0=y},{passive:true})}
/* «Показать N записей»: закрывает панель и ведёт к списку */
document.addEventListener("click",e=>{if(!e.target.closest||!e.target.closest("[data-fdone]"))return;
  UI.fopen=UI.vopen=false;UI.planFiltOpen="";saveUI();render();
  const g=$("#wlist")||$("#plist");if(g)window.scrollTo(0,Math.max(0,g.getBoundingClientRect().top+scrollY-120))});
/* перестановку начали из панели «Вид» — панель больше не нужна, сразу показываем карточки */
document.addEventListener("click",e=>{if(wPhone.matches&&e.target.closest&&e.target.closest("#reorderBtn"))UI.vopen=false},true);
/* жест «назад» на телефоне закрывает открытое окно, а не уводит с вкладки */
{const open=()=>$$("dialog[open]"),sm=HTMLDialogElement.prototype.showModal,mark=()=>history.pushState({dlg:1},"",location.href),on=()=>!!(history.state&&history.state.dlg);
  if(on())history.replaceState(null,"",location.href);
  HTMLDialogElement.prototype.showModal=function(){sm.call(this);if(wPhone.matches&&!on())mark()};
  document.addEventListener("close",()=>setTimeout(()=>{if(!open().length&&on())history.back()},80),true);
  addEventListener("popstate",()=>{const o=open();if(!o.length||on())return;const l=o[o.length-1],back=l.id==="dlg"&&RET.at;back?closeDlg():l.close();if(back||o.length>1)mark()})}
$("#fabBtn").onclick=()=>openEdit(null,{status:UI.tab==="plan"?"planned":"watched",type:"Фильм"});
$("#fileImp").onchange=e=>{const f=e.target.files[0];if(f)doImport(f);e.target.value=""};
document.addEventListener("keydown",e=>{if(e.key==="/"&&!e.target.matches("input,textarea,select")&&$("#q")){e.preventDefault();$("#q").focus()}});
(async()=>{
  applyTheme();
  let st;
  try{const rev=await IDB.read("db.rev");st=await IDB.read("db");TAB.rev=rev;if(st&&st.items)TAB.base=docsOf(st)}
  catch(e){logErr("Чтение базы",e);
    if(window.indexedDB){$("#view").innerHTML=`<div class="panel" style="max-width:560px;margin:40px auto"><h3>Не получилось прочитать оценки</h3><p>Браузер не отдал сохранённую базу. Сайт ничего не менял и не записывал. Обычно помогает перезагрузка страницы или перезапуск браузера.</p><button class="btn pri" onclick="location.reload()">Перезагрузить</button></div>`;return}}
  DB=normalize(st&&st.items?st:clone(SEED));
  let tmdbN=0;if(!DB.tmdbApplied){tmdbN=applyTmdb(DB);save()}
  if(!DB.worldApplied){applyWorld(DB);save()}
  if(!st)save();
  if(tmdbN)setTimeout(()=>toast(`Добавлены данные из TMDB: ${tmdbN} ${plural(tmdbN,"запись","записи","записей")}`),400);
  const inv=parseInvite(location.href);
  let h=location.hash.slice(1);if(TABALIAS[h]){UI.sub=TABALIAS[h];h="analytics"}
  if(TABS.some(t=>t.id===h)&&!tabHidden(h))UI.tab=h;history.replaceState(null,"","#"+UI.tab);
  render(true);
  if(inv){const u=new URL(location.href);u.searchParams.delete("db");u.searchParams.delete("room");history.replaceState(null,"",u.pathname+u.search+u.hash);
    if(!joinCloud(inv,true))cloudConnect()}
  else cloudConnect();
  setTimeout(()=>fillPosters(true),2500);
  epsKick();
})();
