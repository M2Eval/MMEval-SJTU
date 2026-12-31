const brand='QualiaX';
const $=s=>document.querySelector(s);
const icons={
 globe:'<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.3" ry="9.5"/><path d="M3 12h18"/>',
 menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',close:'<path d="m5 5 14 14M5 19 19 5"/>',
 image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="1.7"/><path d="m4 18 5-5 3 3 4-5 5 6"/>',
 video:'<rect x="2" y="5" width="13" height="14" rx="3"/><path d="m15 10 6-4v12l-6-4"/>',
 audio:'<path d="M2 10v4m4-8v12m4-15v18m4-14v10m4-12v14m4-9v4"/>',
 text:'<path d="M4 8V5h16v3M12 5v15m-4 0h8"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 play:'<circle cx="12" cy="12" r="9.5"/><path d="m10 8 6 4-6 4Z" fill="currentColor" stroke-width="1"/>'
};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icons[k]+'</svg>';
let lang=1,index=-1;
const t=x=>x[lang],href=p=>p?'#/'+p.id:'#/';
const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const attr=s=>safe(s).replaceAll('"','&quot;').replaceAll("'",'&#39;');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const role=p=>p.private?t(['内部预览','Private draft']):p.external?t(['外部案例','External work']):t(['研究成果','Lab project']);
function updatePause(){
 document.body.classList.toggle('paused',art.paused);
 const b=$('#pause');b.title=b.ariaLabel=art.paused?t(['播放动效','Play animation']):t(['暂停动效','Pause animation']);
 b.innerHTML=art.paused?icon('play'):'<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M9 6v12M15 6v12"/></svg>';
}
function menu(open){
 const button=$('#menu');
 $('#nav').classList.toggle('show',open);
 button.innerHTML=icon(open?'close':'menu');
 button.setAttribute('aria-label',open?t(['关闭导航','Close navigation']):t(['展开导航','Open navigation']));
 button.setAttribute('aria-expanded',String(open));
}
let sections=[],current=0,observer=null,autoPlay=true,loopFrame,clock=0,lastTick=0;
const mx=(a,b)=>lang?b:a;
const num=x=>String(x).padStart(2,'0');
function jump(n){
 const el=sections[n];if(!el)return;
 el.scrollIntoView({behavior:motion.matches||art.paused?'instant':'smooth',block:'start'});
}
const batchSize=12;
const catalogue={term:'',topic:'',year:'',limit:batchSize,scroll:0,source:'#research'};
if(window.history && 'scrollRestoration' in window.history)window.history.scrollRestoration='manual';
const unique=arr=>[...new Set(arr)];
function normalize(p){
 const pair=(value,fallback='')=>Array.isArray(value)?[value[0]||value[1]||fallback,value[1]||value[0]||fallback]:[value||fallback,value||fallback];
 const r={...p,id:String(p.id),name:p.name||p.id,topic:pair(p.topic,'Research'),title:pair(p.title,p.name),summary:pair(p.summary),finding:pair(p.finding),venue:p.venue||'',affiliations:pair(p.affiliations),shortAffiliations:pair(p.shortAffiliations),author:p.author||'',paperTitle:p.paperTitle||'',links:p.links||[],stats:p.stats||[],axes:p.axes||[]};
 r.search=[r.name,r.id,r.author,r.paperTitle,r.venue,r.year,...r.affiliations,...r.shortAffiliations,...r.title,...r.topic,...r.summary,...(p.tags||[])].join(' ').toLowerCase();
 r.yearText=p.year?String(p.year):'';
 return r;
}
{
 const entries=projects;
 const seen=new Set();
 const valid=entries.filter(p=>{if(typeof p?.id!=='string'||!/^[a-z0-9][a-z0-9_-]*$/i.test(p.id)||seen.has(p.id))return false;seen.add(p.id);return true;});
 projects.splice(0,projects.length,...valid.map(normalize).sort((a,b)=>(+b.yearText||0)-(+a.yearText||0)));
}
const poster=p=>p.cover||'';
const film=p=>p.video||'';
let drawIndex=null;
const isNews=()=>location.hash==='#news';
const isPapers=()=>location.hash==='#papers';
// The homepage describes the group. Projects and their filters live in the directory.
const isDirectory=()=>location.hash==='#research'||isPapers();
const newsByDate=()=>[...updates].sort((a,b)=>b.date.localeCompare(a.date));
function researchHeadlines(){
 const rows=[];
 for(const item of newsByDate()){
  const paper=(item.links||[]).map(([id])=>projects.find(p=>p.id===id&&!p.private)).find(Boolean);
  if(!paper)continue;
  const date=item.date.replaceAll('-','.');
  rows.push('<li><a href="'+href(paper)+'"><time datetime="'+attr(item.date)+'">'+safe(date)+'</time>'+
   '<span>'+safe(t(item.title))+'</span><b aria-hidden="true">↗</b></a></li>');
  if(rows.length===2)break;
 }
 return rows.length?'<ul class="headlines" aria-label="'+mx('近期研究动态','Recent research news')+'">'+rows.join('')+'</ul>':'';
}
let lens=0;
function landing(){
 const perspectives=[
  [['感知','Perception'],['当两个人同时出现在画面中，模型能听出谁在说话吗？','Can a model tell which person in a video is speaking?']],
  [['生成','Generation'],['镜头转动时，生成的视频能保持物体的形状吗？','Does an object keep its shape as the camera moves around it?']],
  [['推理','Reasoning'],['模型能把图表中的证据和文字线索联系起来吗？','Can a model connect evidence in a chart with clues in the text?']]
 ];
 const arrow='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2 12h19m-8-8 8 8-8 8"/></svg>';
 const mark='<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="8" cy="8" r="5.1"/><path d="M0 8h16M8 0v16"/></svg>';
 $('main').innerHTML='<section class="screen welcome"><div class="wrap arrival">'+
  '<div class="welcomeText"><div class="signature">'+mark+mx('多维 · 多模态质量评测','Quality evaluation · across modalities')+'</div>'+
  '<h1 aria-label="'+safe(brand)+'">'+wordmark()+'</h1>'+
  '<p>'+mx('我们研究视觉质量与多模态理解，探索模型如何感知、生成和推理。','We study visual quality and multimodal understanding through the way models perceive, generate, and reason.')+'</p>'+
  '<div class="homeLinks"><a href="#research" class="enter">'+mx('探索研究','Explore research')+arrow+'</a><a class="newsLink" href="#news">'+mx('全部动态','All news')+arrow+'</a></div>'+researchHeadlines()+'</div>'+
  '<div class="observatory"><canvas id="sculpture" width="1440" height="1280" aria-hidden="true"></canvas></div></div>'+
  '<div class="wrap lensBar"><div class="lenses" role="group" aria-label="'+mx('选择评测方向','Evaluation perspectives')+'">'+perspectives.map((item,i)=>'<button class="lens" aria-pressed="'+(lens===i)+'" aria-controls="lensQuestion"><span>'+num(i+1)+'</span>'+t(item[0])+'</button>').join('')+'</div>'+
  '<div id="lensQuestion" aria-live="polite"><span>'+t(perspectives[lens][1])+'</span></div></div></section>';
 const scene=$('.welcome');
 scene.querySelectorAll('.headlines a').forEach(a=>a.onclick=()=>{
  catalogue.scroll=0;catalogue.source='#news';
 });
 const optics=observatoryArt(scene,projects.filter(p=>!p.private).slice(0,2),lens);
 drawIndex=optics.draw;
 experiment={destroy:optics.destroy};
 drawIndex(clock);
 const controls=[...document.querySelectorAll('.lens')];
 function select(i){
  if(i===lens)return;
  lens=i;optics.switchTo(i,clock);
  controls.forEach((b,k)=>b.setAttribute('aria-pressed',i===k));
  const el=$('#lensQuestion span');
  el.textContent=t(perspectives[i][1]);
  if(art.paused||motion.matches){drawIndex(clock)}
  else el.animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:430,easing:'ease-out'});
 }
 controls.forEach((btn,i)=>{btn.onclick=()=>select(i);btn.onkeydown=e=>{
  if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
  e.preventDefault();const k=(i+(e.key==='ArrowRight'?1:controls.length-1))%controls.length;
  select(k);controls[k].focus()
 }});
}

function news(){
 const items=newsByDate();
 const format=new Intl.DateTimeFormat(lang?'en-GB':'zh-CN',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'});
 const arrow='<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3.5 10h13M10 3.5l6.5 6.5-6.5 6.5"/></svg>';
 const entry=(item,i)=>{
  const links=(item.links||[]).map(([id,zh,en])=>{
   const paper=projects.find(p=>p.id===id&&!p.private);
   const url=paper?href(paper):['#/','#research','#papers'].includes(id)?id:null;
   return url?'<a href="'+url+'">'+safe(mx(zh,en))+arrow+'</a>':'';
  }).join('');
  return '<li style="--delay:'+Math.min(i,5)*85+'ms"><article>'+
   '<div class="dateline"><time datetime="'+attr(item.date)+'">'+safe(format.format(new Date(item.date+'T00:00:00Z')))+'</time><span>'+safe(t(item.tag))+'</span></div>'+
   '<h2>'+safe(t(item.title))+'</h2><p>'+safe(t(item.text))+'</p>'+
   (links?'<div class="storyLinks">'+links+'</div>':'')+'</article></li>';
 };
 $('main').innerHTML='<section class="bulletin"><div class="wrap newsLayout">'+
  '<div class="newsTitle"><div class="signature"><i></i>QualiaX</div><h1>'+mx('动态','News')+'</h1>'+
  '<canvas id="chronograph" width="960" height="640" aria-hidden="true"></canvas></div>'+
  '<ol class="timeline">'+items.map(entry).join('')+'</ol></div></section>';
 const timeline=$('.timeline');
 timeline.querySelectorAll('a').forEach(a=>a.onclick=()=>{
  if(a.getAttribute('href').startsWith('#/')){
   catalogue.scroll=scrollY;catalogue.source='#news';
  }
 });
 // Inclined rings and luminous points share the site's animation clock and pause state.
 const g=$('#chronograph').getContext('2d'),{sin,cos,PI}=Math,turn=2*PI;
 let target=0,tilt=0;
 timeline.querySelectorAll('li').forEach((li,i)=>{
  li.onpointerenter=li.onfocusin=()=>{target=i%2?1:-.55};
  li.onpointerleave=li.onfocusout=()=>{target=0};
 });
 drawIndex=seconds=>{
  tilt+=(target-tilt)*.045;
  const t=seconds*.32,phase=.17*sin(t)+tilt*.21;
  g.setTransform(2,0,0,2,472,326);g.clearRect(-236,-163,480,320);
  g.globalCompositeOperation='lighter';
  const glint=(x,y,r,color)=>{
   const h=g.createRadialGradient(x,y,0,x,y,r);
   h.addColorStop(0,color);h.addColorStop(1,'#12294300');
   g.fillStyle=h;g.fillRect(x-r,y-r,2*r,2*r);
  };
  glint(0,0,151,'#36689e3a');
  const grad=g.createLinearGradient(-169,85,182,-62);
  ['#4d74db','#b0a6ff','#8edcfe','#dbfcff','#ffca91'].forEach((color,i)=>grad.addColorStop(i/4,color));
  g.strokeStyle=grad;
  for(let k=0;k<57;k++){
   const u=k/56,a=-.47+.65*sin(u*4.4+t*.62)+phase,
    r=97+u*81,q=.27+.14*cos(5*u+t*.8);
   g.beginPath();g.ellipse(0,0,r,q*r,a,0,turn);
   g.globalAlpha=.085+.17*Math.pow(cos(u*8-t),6);g.lineWidth=.76;g.stroke();
  }
  g.globalAlpha=.5;g.lineWidth=.74;
  for(let k=0;k<120;k++){
   const a=k*turn/120+.04*t;
   g.beginPath();g.moveTo(127*cos(a),127*sin(a));
   const r=k%10===0?139:k%5===0?133:130;
   g.lineTo(r*cos(a),r*sin(a));g.stroke();
  }
  for(let k=0;k<3;k++){
   const angle=-.36+k*.48+phase,r=206-k*28,ry=40+k*31,v=t*(k%2?-.82:1.16)+k*2.34;
   g.globalAlpha=.48;g.beginPath();g.ellipse(0,0,r,ry,angle,0,turn);g.stroke();
   const x=r*cos(v)*cos(angle)-ry*sin(v)*sin(angle),y=r*cos(v)*sin(angle)+ry*sin(v)*cos(angle);
   g.globalAlpha=1;glint(x,y,18,k===0?'#ffc683a0':'#81cfff99');
   g.fillStyle=k===0?'#ffe3c4':'#dbf9ff';g.beginPath();g.arc(x,y,2.65,0,turn);g.fill();
  }
  glint(0,0,25,'#b6edff87');
  g.fillStyle='#f2fdff';g.beginPath();g.arc(0,0,3,0,turn);g.fill();
 };
 drawIndex(clock);
}

function directory(){
 const list=isPapers();
 const topics=new Map(projects.map(p=>[p.topic[0],t(p.topic)]));
 const areas=[...topics.keys()];
 const years=unique(projects.map(p=>p.yearText));
 const yearTitle=yr=>yr||mx('未标年份','Undated');
 const data=projects.filter(r=>!list||r.paperTitle||r.links.length);
 const options=(names,show)=>names.map(x=>'<option value="'+safe(x).replaceAll('"','&quot;')+'">'+safe(show(x))+'</option>').join('');
 const heading=list?mx('论文列表','Paper list'):mx('研究成果','Research');
 $('main').innerHTML='<section class="screen directory'+(list?' papers':'')+'"><div class="wrap" id="collection">'+
  '<div class="catalogueHead"><h1>'+heading+'</h1><small id="total" role="status"></small>'+
  '<a class="viewSwitch" href="'+(list?'#research':'#papers')+'">'+(list?mx('项目视图','Projects'):mx('论文列表','Paper list'))+'</a></div>'+
  '<div class="filters"><label class="search"><svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" fill="none" stroke-width="1.7"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><input type="search" id="query" autocomplete="off" aria-label="'+mx('搜索研究','Search')+'" placeholder="'+mx('论文、作者、会议、机构','Paper, author, venue, institution')+'"></label><select id="area" aria-label="'+mx('按方向筛选','Research area')+'"><option value="">'+mx('全部方向','All topics')+'</option>'+options(areas,k=>topics.get(k))+'</select><select id="year" aria-label="'+mx('按年份筛选','Year')+'"><option value="">'+mx('全部年份','All years')+'</option>'+options(years.map(k=>k||'na'),k=>yearTitle(k==='na'?'':k))+'</select><button id="clear" hidden>'+mx('重置','Reset')+'</button></div>'+
  '<div id="entries"></div><button id="more" hidden></button></div></section>';
 const query=$('#query'),area=$('#area'),year=$('#year');
 query.value=catalogue.term;
 function restore(select,v){[...select.options].forEach(o=>o.selected=o.value===v)}
 restore(area,catalogue.topic);restore(year,catalogue.year);
 // Keep each preview in its row. Only decode clips while their row is visible.
 const visible=new Set();
 const sync=()=>{
  for(const video of visible){
   if(art.paused||document.hidden)video.pause();
   else if(video.paused)video.play().catch(()=>{});
  }
 };
 const previews=new IntersectionObserver(changes=>{
  for(const {target,isIntersecting} of changes){
   if(isIntersecting&&target.isConnected)visible.add(target);
   else {visible.delete(target);target.pause()}
  }
  sync();
 });
 function stopPreviews(){
  previews.disconnect();
  for(const video of visible)video.pause();
  visible.clear();
 }
 document.addEventListener('visibilitychange',sync);
 experiment={sync,destroy(){
  stopPreviews();
  document.removeEventListener('visibilitychange',sync);
 }};
 function preview(container,p){
  function cover(){
   if(poster(p)){
    const image=document.createElement('img');
    image.alt='';image.loading='lazy';
    image.onerror=()=>image.remove();
    image.src=poster(p);container.append(image);
   }
  }
  if(!film(p)){cover();return}
  const video=document.createElement('video');
  video.defaultMuted=true;video.muted=true;video.loop=true;
  video.playsInline=true;video.preload=poster(p)?'none':'metadata';
  if(poster(p))video.poster=poster(p);
  video.onerror=()=>{
   previews.unobserve(video);visible.delete(video);video.remove();cover();
  };
  video.src=film(p);container.append(video);previews.observe(video);
 }
 function refresh(reset,append=false){
  if(!append)stopPreviews();
  if(reset)catalogue.limit=batchSize;
  const words=catalogue.term.trim().toLowerCase().split(/\s+/);
  const rows=data.filter(p=>(!catalogue.topic||catalogue.topic===p.topic[0])&&(!catalogue.year||catalogue.year===(p.yearText||'na'))&&words.every(q=>p.search.includes(q)));
  $('#total').textContent=mx(rows.length+' 项',rows.length+(rows.length===1?' item':' items'));
  const filtered=!!(catalogue.term||catalogue.topic||catalogue.year);
  $('#clear').hidden=!filtered;
  const entries=$('#entries');
  const start=append?entries.querySelectorAll('.work').length:0;
  const shown=rows.slice(start,catalogue.limit);
  let html='';
  for(const p of shown){
   const name=list?(p.paperTitle||t(p.title)):p.name;
   const subtitle=list?(p.author||t(p.topic)):t(p.title);
   const yearText=safe(yearTitle(p.yearText));
   const venue=p.venue?safe([p.venue,p.yearText].filter(Boolean).join(' ')):yearText;
   const full=t(p.affiliations),short=t(p.shortAffiliations);
   const names=list?full||short:short||full;
   const affiliations=names?'<div class="affiliations" title="'+attr(full||short)+'">'+
    '<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="m2 7 8-4 8 4zM2 17h16M4 9v6m4-6v6m4-6v6m4-6v6"/></svg>'+
    '<span>'+safe(names)+'</span></div>':'';
   html+='<a class="work" href="'+href(p)+'">'+
    '<div class="workMedia" aria-hidden="true"><i>'+yearText+'</i></div>'+
    '<div class="workText"><div class="workMeta"><strong>'+venue+'</strong><i></i>'+safe(t(p.topic))+'</div>'+
    '<h2>'+safe(name)+'</h2><small>'+safe(subtitle)+'</small></div>'+affiliations+
    '<div class="workTail"><small>'+role(p)+'</small>'+
    '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></div></a>';
  }
  const batch=document.createElement('div');
  batch.className='batch';
  batch.innerHTML=html||'<p class="empty">'+(data.length?mx('没有符合条件的研究。试试其他关键词或重置筛选。','No matches. Change your search or reset the filters.'):mx('暂未收录项目。','No entries yet.'))+'</p>';
  if(!append)entries.replaceChildren();
  entries.appendChild(batch);
  $('#more').hidden=catalogue.limit>=rows.length;
  $('#more').textContent=mx('加载更多 · 还剩 '+(Math.max(0,rows.length-catalogue.limit))+' 项','Load more · '+(Math.max(0,rows.length-catalogue.limit))+' remaining');
  batch.querySelectorAll('.work').forEach((a,i)=>{
   a.style.setProperty('--delay',Math.min(i,4)*85+'ms');
   preview(a.querySelector('.workMedia'),shown[i]);
   a.onclick=()=>{catalogue.scroll=scrollY;catalogue.source=list?'#papers':'#research'};
  });
 }
 query.oninput=()=>{catalogue.term=query.value;refresh(true)};
 area.onchange=()=>{catalogue.topic=area.value;refresh(true)};
 year.onchange=()=>{catalogue.year=year.value;refresh(true)};
 $('#clear').onclick=()=>{query.value='';area.selectedIndex=year.selectedIndex=0;catalogue.term=catalogue.topic=catalogue.year='';refresh(true)};
 $('#more').onclick=()=>{catalogue.limit+=batchSize;refresh(false,true)};
 refresh(false);
}
let pageScope;
function project(p){
 const root=$('main');
 root.dataset.paper=p.id;
 root.innerHTML=p.html;
 if(p.css){
  const style=document.createElement('style');
  style.textContent=p.css;
  root.prepend(style);
 }
 if(!lang)root.querySelectorAll('[data-zh]').forEach(e=>e.textContent=e.dataset.zh);
 const next=projects[(index+1)%projects.length];
 const pager=root.querySelector('[data-paper-nav]');
 if(pager)pager.innerHTML='<a href="'+catalogue.source+'">'+(catalogue.source==='#news'?mx('返回动态','Back to news'):catalogue.source==='#papers'?mx('返回论文索引','Back to publications'):mx('返回研究目录','Back to index'))+'</a>'+
  (projects.length>1?'<a href="'+href(next)+'">'+mx('下一项研究','Next study')+'<em>'+safe(next.name)+'</em></a>':'');
 pageScope=new AbortController();
 const api={lang:lang?'en':'zh-CN',signal:pageScope.signal,paused:()=>art.paused,
  asset:name=>'papers/'+p.id+'/'+name, next:href(next),back:catalogue.source};
 const start=pages.get(p.id);
 if(start){
  try { experiment=start(root,api); }
  catch(error){ console.error("Could not start "+p.id,error); }
 }
 const video=root.querySelector('.movie video'), buttons=root.querySelectorAll('.scene[data-time]');
 const segments=Array.from(buttons,b=>[+b.dataset.time,'','',b.dataset.noteZh||b.dataset.note,b.dataset.note]);
 root.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>jump(sections.findIndex(el=>el.id===b.dataset.go)));
 let activeScene=-1;
 function onTime(){
  if(!video.isConnected||!segments.length||!$('#sceneText'))return;
  const i=Math.max(0,segments.filter(a=>a[0]<=(video.currentTime||0)).length-1);if(i===activeScene)return;activeScene=i;
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
  $('#sceneText').textContent=segments[i][lang+3];
  if(!motion.matches&&!art.paused)$('#sceneText').animate([{opacity:.2,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:380})
 }
 if(video){video.ontimeupdate=onTime;video.onseeked=onTime;onTime();
 video.onended=()=>{autoPlay=false};
 video.onerror=()=>{if(!video.isConnected)return;$('.player')?.classList.add('fallback');if($('.note'))$('.note').textContent=segments.length?mx('短片不可用，可选择章节阅读说明。','Film unavailable. Select a chapter to read its text.'):mx('短片暂时不可用。','Film unavailable.')};
 buttons.forEach((b,i)=>b.onclick=()=>{video.currentTime=segments[i][0]+.01;onTime();if(!video.error)video.play().catch(()=>{})});
 }
 const axes=root.querySelectorAll('.methods .axis');
 function view(i){
  axes.forEach((b,j)=>{b.setAttribute('aria-expanded',j===i);b.nextElementSibling.hidden=j!==i;b.lastElementChild.textContent=i===j?'−':'+'});
  if(!art.paused&&!motion.matches)axes[i].nextElementSibling.animate([{opacity:0,transform:'translateY(-8px)'},{opacity:1,transform:'none'}],{duration:400});
 }
 axes.forEach((b,i)=>b.onclick=()=>view(i));if(axes.length)view(0);
}
function navState(){
 if(!sections.length)return;
 const mid=innerHeight*.48;
 let slide=0;
 for(let i=0;i<sections.length;i++){
  const sec=sections[i],r=sec.getBoundingClientRect();
  if(r.top<mid)slide=i;
  const ratio=Math.min(1,Math.max(-1,(r.top+r.height*.5-innerHeight*.5)/Math.max(innerHeight,r.height)));
  if(!art.paused&&r.bottom>0&&r.top<innerHeight)sec.style.setProperty('--travel',ratio.toFixed(3));
 }
 if(scrollY>5&&scrollY+innerHeight>=document.documentElement.scrollHeight-5)slide=sections.length-1;
 if(current!==slide){
  if(sections[current]?.classList.contains('laboratory')&&experiment?.sync&&$('#listen')?.getAttribute('aria-pressed')==='true')$('#listen').click();
  current=slide;
  document.querySelectorAll('aside button').forEach((b,i)=>b.setAttribute('aria-current',i===slide?'step':'false'));
  if($('.movie video')){
   if(sections[slide]?.classList.contains('movie')&&autoPlay&&!art.paused){$('.movie video').play().catch(()=>{});autoPlay=false}
   if(!sections[slide]?.classList.contains('movie'))$('.movie video').pause();
  }
 }
 document.querySelector('header').classList.toggle('past',scrollY>38);
 $('.progress').style.width=(100*scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight))+'%';
}
function render(change=true){
 const keep=change?0:current;const oldIndex=index;const oldScroll=scrollY;
 if(observer)observer.disconnect();
 document.querySelectorAll('#nav a').forEach(a=>{a.onblur=null;a.onpointerleave=null});const lastVideo=$('video');if(lastVideo)lastVideo.pause();
 pageScope?.abort();pageScope=null;experiment?.destroy?.();experiment=null;autoPlay=true;
 drawIndex=null;index=projects.findIndex(p=>href(p)===location.hash);
 const p=projects[index];
 const bulletin=isNews(),front=!p&&!isDirectory()&&!bulletin;
 document.body.dataset.kind=front?'home':bulletin?'news':p?.kind||'overview';document.documentElement.classList.toggle('catalogue',!p);
 document.documentElement.style.setProperty('--blue',({face:'#b1dbec',frames:'#cbb8ee',sphere:'#a1ded0',prism:'#ecc0c9'})[p?.kind]||'#b1dbec');
 document.documentElement.lang=lang?'en':'zh-CN';
 document.title=(p?p.name+' · '+t(p.topic):front?mx('多模态评测','Multimodal Evaluation'):bulletin?mx('动态','News'):isPapers()?mx('论文列表','Paper list'):mx('研究目录','Research'))+' | '+brand;
 $('#brand').textContent=brand;
 $('#nav').innerHTML='<a href="#/">'+mx('首页','Home')+'</a><a href="#news">'+mx('动态','News')+'</a><a href="#research">'+mx('研究','Research')+'</a>'+
  '<a class="githubLink" href="https://github.com/M2Eval" target="_blank" rel="noopener noreferrer" aria-label="'+mx('M2Eval 的 GitHub 主页（新标签页）','M2Eval on GitHub (opens in a new tab)')+'">GitHub<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 13 13 3M4 3h9v9"/></svg></a>';
 $('#nav').children[front?0:bulletin?1:2].setAttribute('aria-current','page');
 $('#language').textContent=lang?'中文':'EN';menu(false);updatePause();
 if(p)project(p);else {delete $('main').dataset.paper;if(front)landing();else if(bulletin)news();else directory()}
 sections=[...document.querySelectorAll('main .screen')];
 if(!sections.length)sections=[$('main')];
 current=-1;
 $('aside').innerHTML=p&&sections.length>1?sections.map((el,i)=>{
  const name=safe((!lang&&el.dataset.labelZh)||el.dataset.label||el.querySelector('h2,h1')?.textContent||num(i+1));
  return '<button data-jump="'+i+'"><span>'+name+'</span><i></i></button>';
 }).join(''):'';
 document.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>jump(+b.dataset.jump));
 observer=new IntersectionObserver(list=>list.forEach(e=>{
  if(e.isIntersecting)e.target.classList.add('seen');
  else e.target.classList.remove('seen');
 }),{threshold:.09});
 sections.forEach(sec=>observer.observe(sec));sections[0].classList.add('seen');
 window.scrollTo({top:!p?(change?(oldIndex>=0&&!front&&catalogue.source===location.hash?catalogue.scroll:0):oldScroll):sections[Math.max(0,keep)]?.offsetTop||0,behavior:'instant'});
 navState();sky.paint();
}
$('#menu').onclick=()=>menu(!$('#nav').classList.contains('show'));
$('#language').onclick=()=>{lang=1-lang;render(false)};
$('#pause').onclick=()=>{art.toggle();updatePause();syncPlayback();if(index===-1)return;if(art.paused)$('video')?.pause();else if(sections[current]?.classList.contains('movie'))$('video')?.play().catch(()=>{})};
// The toggle replaces its SVG. Check the original click path even if the icon was detached.
document.addEventListener('click',e=>{
 if(e.composedPath().includes($('#menu')))return;
 if($('#nav').classList.contains('show'))menu(false);
 const a=e.target.closest('a');
 if(a&&a.hash===location.hash&&a.hash)jump(0);
});
$('#menu').addEventListener('keydown',e=>{
 if(e.key==='ArrowDown'||(e.key==='Tab'&&!e.shiftKey&&$('#nav').classList.contains('show'))){
  e.preventDefault();menu(true);$('#nav a').focus();
 }
});
window.addEventListener('resize',()=>{
 if(innerWidth>850&&$('#nav').classList.contains('show'))menu(false);
});
window.addEventListener('hashchange',()=>{
 if(art.paused||motion.matches||!document.startViewTransition)return render();
 document.startViewTransition(()=>render());
});
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&$('#nav').classList.contains('show')){menu(false);$('#menu').focus()}
 if(e.altKey||e.metaKey||e.ctrlKey||e.target.closest('input,textarea,select,video,button,[contenteditable]'))return;
 if(index===-1)return;
 if(['ArrowLeft','ArrowRight'].includes(e.key))location.hash=href(projects[(e.key==='ArrowRight'?index+1:(index<0?projects.length-1:index-1+projects.length))%projects.length]);
 if(sections.length>1&&['ArrowDown','ArrowUp','PageDown','PageUp'].includes(e.key)){e.preventDefault();jump(current+(/Down/.test(e.key)?1:-1))}
});
let queued=false;
function scrollUpdate(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;navState()})}
window.addEventListener('scroll',scrollUpdate,{passive:true});window.addEventListener('resize',scrollUpdate);
function animate(now){
 if(!art.paused&&now-lastTick>=32){clock+=Math.min(65,now-lastTick)/1000;lastTick=now;if(index===-1)drawIndex?.(clock);else if(!$('#experiment')||sections[current]?.contains($('#experiment')))paintExperiment(clock)}
 loopFrame=requestAnimationFrame(animate)
}
motion.onchange=()=>{art.paused=motion.matches;updatePause();syncPlayback();if(index!==-1&&art.paused)$('video')?.pause()};
render();loopFrame=requestAnimationFrame(animate);
