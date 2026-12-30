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
function menu(open){$('#nav').classList.toggle('show',open);$('#menu').innerHTML=icon(open?'close':'menu');$('#menu').ariaLabel=t(['导航菜单','Navigation']);$('#menu').setAttribute('aria-expanded',open)}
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
 const r={...p,id:String(p.id),name:p.name||p.id,topic:pair(p.topic,'Research'),title:pair(p.title,p.name),summary:pair(p.summary),finding:pair(p.finding),author:p.author||'',paperTitle:p.paperTitle||'',links:p.links||[],stats:p.stats||[],axes:p.axes||[]};
 r.search=[r.name,r.id,r.author,r.paperTitle,r.year,...r.title,...r.topic,...r.summary,...(p.tags||[])].join(' ').toLowerCase();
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
let drawIndex=null,clearTeaser=null;
const isNews=()=>location.hash==='#news';
const isPapers=()=>location.hash==='#papers';
// The homepage describes the group. Projects and their filters live in the directory.
const isDirectory=()=>location.hash==='#research'||isPapers();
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
  '<h1>'+safe(brand.slice(0,-1))+'<em>'+safe(brand.slice(-1))+'</em></h1>'+
  '<div class="brandNote"><span><b>QUALIA</b><small>'+mx('质量评测','QUALITY EVALUATION')+'</small></span><i>×</i><span><b>X</b><small>'+mx('多维 · 多模态','MANY DIMENSIONS')+'</small></span></div>'+
  '<p>'+mx('我们研究视觉内容质量与多模态理解。从图像到视频，我们设计评测，让模型的能力与局限更清晰。','We study visual content quality and multimodal understanding. From images to video, our evaluations reveal where models succeed — and where they fall short.')+'</p>'+
  '<div class="homeLinks"><a href="#research" class="enter">'+mx('探索研究','Explore research')+arrow+'</a><a class="newsLink" href="#news">'+mx('最新动态','Latest news')+arrow+'</a></div></div>'+
  '<div class="observatory"><canvas id="sculpture" width="1440" height="1280" aria-hidden="true"></canvas></div></div>'+
  '<div class="wrap lensBar"><div class="lenses" role="group" aria-label="'+mx('选择评测方向','Evaluation perspectives')+'">'+perspectives.map((item,i)=>'<button class="lens" aria-pressed="'+(lens===i)+'" aria-controls="lensQuestion"><span>'+num(i+1)+'</span>'+t(item[0])+'</button>').join('')+'</div>'+
  '<div id="lensQuestion" aria-live="polite"><span>'+t(perspectives[lens][1])+'</span></div></div></section>';
  const workPoints=[{id:'q-real',label:'Q-REAL',zh:'评估 AI 生成内容的自然度与失真。',en:'Evaluating naturalness and distortion in AI-generated content.'},{id:'mice-bench',label:'MICE-Bench',zh:'面向多参考图像创作与编辑的综合基准。',en:'A benchmark for image creation and editing with multiple visual references.'}].filter(w=>projects.some(p=>p.id===w.id));
  const observatory=$('.observatory');
  observatory.insertAdjacentHTML('beforeend','<div class="workHint">'+mx('探索研究 · 悬停或点击亮点','EXPLORE · HOVER OR TAP A POINT')+'</div>'+workPoints.map(w=>'<div class="workPoint point-'+w.id+'"><button type="button" aria-expanded="false" aria-controls="work-'+w.id+'"><span class="pointDot"></span><span>'+safe(w.label)+'</span></button><a class="workCard" id="work-'+w.id+'" href="'+safe(href(projects.find(p=>p.id===w.id)))+'"><small>'+mx('研究概览','RESEARCH BRIEF')+'</small><strong>'+safe(w.label)+'</strong><span>'+safe(mx(w.zh,w.en))+'</span><b>'+mx('探索工作','Explore work')+' ↗</b></a></div>').join(''));
  observatory.querySelectorAll('.workPoint button').forEach(b=>b.addEventListener('click',()=>{const point=b.parentElement,open=point.dataset.open!=='true';observatory.querySelectorAll('.workPoint').forEach(p=>{p.dataset.open='false';p.querySelector('button').setAttribute('aria-expanded','false');});point.dataset.open=String(open);b.setAttribute('aria-expanded',String(open));}));
 const canvas=$('#sculpture'),ctx=canvas.getContext('2d');
 const controls=[...document.querySelectorAll('.lens')];
 const scene=$('.welcome');
 let dx=0,dy=0,px=0,py=0,mode=lens;
 scene.onpointermove=e=>{
  if(e.pointerType==='touch')return;
  dx=(e.clientX/innerWidth-.5)*2;dy=(e.clientY/innerHeight-.5)*2;
 };
 scene.onpointerleave=()=>{dx=dy=0};
 function select(i){
  if(i===lens)return;
  lens=i;
  controls.forEach((b,k)=>b.setAttribute('aria-pressed',i===k));
  const el=$('#lensQuestion span');
  el.textContent=t(perspectives[i][1]);
  if(art.paused||motion.matches){mode=lens;drawIndex(clock)}
  else el.animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:430,easing:'ease-out'});
 }
 controls.forEach((btn,i)=>{btn.onclick=()=>select(i);btn.onkeydown=e=>{
  if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
  e.preventDefault();const k=(i+(e.key==='ArrowRight'?1:controls.length-1))%controls.length;
  select(k);controls[k].focus()
 }});
 const {cos,sin,PI,pow,abs}=Math,tau=PI*2;
 let seed=281;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 const stars=Array.from({length:950},()=>[tau*random(),.97+pow(random(),2)*.57,random(),random()*tau]);
 const knots=Array.from({length:186},(_,k)=>[cos(k*tau/185),sin(k*tau/185),k*tau/185]);
 const palettes=[['#5282ff','#8ea6ff','#9bedfa','#f3fbff','#ffd5ac'],['#7d67fb','#a699ff','#f3aecc','#ffe1ca','#ff9c73'],['#4b8aee','#4edcd4','#95f4dc','#edf9d9','#c9acff']];
 function ring(radius,tilt,squash,phase,alpha,flip){
  const c=cos(tilt),s=sin(tilt);
  ctx.lineWidth=.6;ctx.strokeStyle='rgba(182,217,247,'+alpha+')';
  ctx.beginPath();
  for(let i=0;i<=210;i++){
   let a=i*tau/210,x=radius*cos(a),y=radius*squash*sin(a);
   if((sin(a)>0)===flip&&abs(x)<215)continue;
   const X=x*c-y*s,Y=x*s+y*c;
   if(i===0||(i>0&&(sin(a-tau/210)>0)===flip&&abs(radius*cos(a-tau/210))<215))ctx.moveTo(X,Y);else ctx.lineTo(X,Y);
  }
  ctx.stroke();
  let X=radius*cos(phase),Y=radius*squash*sin(phase);
  if((sin(phase)>0)===flip&&abs(X)<215)return;
  let rx=X*c-Y*s,ry=X*s+Y*c;
  const fog=ctx.createRadialGradient(rx,ry,0,rx,ry,13);
  fog.addColorStop(0,'#a0dcff9a');fog.addColorStop(1,'#71b6ff00');
  ctx.fillStyle=fog;ctx.fillRect(rx-13,ry-13,26,26);
  ctx.fillStyle='#e9fcff';ctx.beginPath();ctx.arc(rx,ry,2.1,0,tau);ctx.fill();
 }
 drawIndex=time=>{
  px+=(dx-px)*.05;py+=(dy-py)*.05;
  mode+=(lens-mode)*.066;
  const m=mode,f0=Math.max(1-m,0),f2=Math.max(m-1,0),f1=1-f0-f2;
  const t=time*.32;
  const a=-.42+px*.16+.13*sin(t*.52)+f1*.48-f2*.32;
  const b=.54+py*.18+.13*cos(t*.66)+f1*.51-f2*.12;
  const ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
  ctx.setTransform(2,0,0,2,720,640);
  ctx.clearRect(-360,-320,720,640);
  ctx.globalCompositeOperation='lighter';
  const haze=ctx.createRadialGradient(0,0,4,0,0,300);
  haze.addColorStop(0,'#354e951f');haze.addColorStop(.68,'#4473c215');haze.addColorStop(1,'#304a8600');
  ctx.fillStyle=haze;ctx.fillRect(-330,-310,660,620);
  for(const [u,d,v,h] of stars){
   let angle=u+time*(.018+.016*v),jitter=4*sin(h+t*2);
   const x=cos(angle)*(212*d+jitter),y=sin(angle)*(215*d+jitter);
   ctx.globalAlpha=(.28+.19*cos(2*t+h))*(1.57-d)*1.65;
   ctx.fillStyle=v>.78?'#ffe7c6':'#aaccf3';ctx.fillRect(x,y,.55+v*1.15,.55+v*1.15);
  }
  ctx.globalAlpha=1;
  ring(328,-.47+.12*px,.33+.07*py,t*.84+.2,.32,true);
  ring(289,.91+.12*py,.64-.08*px,3.65-t*.51,.19,false);
  // Project a continuous, rippling surface with fine latitudes and light-scattering points.
  const gradients=palettes.map(colors=>{
   const gradient=ctx.createLinearGradient(-175,190,148,-199);
   colors.forEach((color,k)=>gradient.addColorStop([0,.29,.58,.79,1][k],color));
   return gradient;
  });
  const phase=t+.15*px;
  const theta=knots.map(([u,v,k])=>[u,v,sin(3*k+phase),cos(2*k-phase*.82),sin(4*k+t*.85),cos(k*5+phase)]);
  for(let i=0;i<144;i++){
   const v=(i/143-.5)*PI,cv=cos(v),sv=sin(v),curve=sin(4*v-t*.7),twist=1.25*v+.33*t;
   const cf=cos(twist),sf=sin(twist),offset=sin(v*3+t)*.55;
   const glow=.5+.5*cos(v*13-phase*1.52);
   const I=.095+.18*glow*glow+.045*cos(v*7+phase);
   const dots=i%3===0;
   ctx.beginPath();
   const points=[];
   for(let j=0;j<theta.length;j++){
    const [u,w,r1,r2,r3,r4]=theta[j];
    const R=207*cv*(1+(.12*r1+.115*r2*curve)*f0+(.22*r2+.27*curve+.065*r3)*f1+(.24*r3*curve+.18*r4)*f2);
    const x=R*(cf*u-sf*w),z=R*(sf*u+cf*w);
    const y=203*sv+cv*(r2*(34+f2*36)*cos(2*v-phase)+r1*32*curve+r3*16+f1*52*r4+16*offset);
    const Y=y*cb-z*sb,Z=y*sb+z*cb;
    const depth=1+Z*.00046;
    const screenX=(x*ca-Y*sa)*depth,screenY=(x*sa+Y*ca)*depth;
    if(j)ctx.lineTo(screenX,screenY);else ctx.moveTo(screenX,screenY);
    if(dots&&j%3===0)points.push([screenX,screenY,Z]);
   }
   ctx.lineWidth=i%12===0?1.12:.64;
   for(let k=0;k<3;k++){
    const weight=k===0?f0:k===1?f1:f2;
    if(weight<.008)continue;
    ctx.globalAlpha=weight*I;ctx.strokeStyle=gradients[k];ctx.stroke();
   }
   if(dots){
    ctx.fillStyle='#d8f4ff';
    for(const [x,y,z] of points){
     const size=z>0?1.4:.85;
     ctx.globalAlpha=Math.max(.045,.38+.0014*z)*(.65+.34*glow);
     ctx.fillRect(x,y,size,size);
    }
   }
  }
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
 };
 drawIndex(clock);
}

function news(){
 const items=[...updates].sort((a,b)=>b.date.localeCompare(a.date));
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
 $('main').innerHTML='<section class="screen home directory'+(list?' papers':'')+'"><div class="wrap spread"><div class="identity"><div class="copy"><div class="kicker">'+mx('Multimodal Evaluation','Research Gallery')+'</div><h1>'+mx('多模态评测研究','Multimodal<br>Evaluation')+'</h1><p>'+mx('探索模型如何理解、生成与推理。通过研究短片和交互实验，了解各项评测如何设计、测量与验证。','Short films and interactive experiments show how benchmarks test visual understanding, video generation, and reasoning.')+'</p></div><div class="orbital"><canvas id="orb" width="1360" height="1020" aria-hidden="true"></canvas><div class="trailer"></div><div class="trailerlabel"></div></div></div><section id="collection"><div class="catalogueHead"><h2>'+ (list?mx('论文列表','Paper list'):mx('研究目录','Research index'))+'</h2><small id="total" role="status"></small><a class="viewSwitch" href="'+(list?'#research':'#papers')+'">'+(list?mx('项目视图','Projects'):mx('论文列表','Paper list'))+'</a></div><div class="filters"><label class="search"><svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" fill="none" stroke-width="1.7"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><input type="search" id="query" autocomplete="off" aria-label="'+mx('搜索研究','Search')+'" placeholder="'+mx('项目、论文、作者','Project, paper, author')+'"></label><select id="area" aria-label="'+mx('按方向筛选','Research area')+'"><option value="">'+mx('全部方向','All topics')+'</option>'+options(areas,k=>topics.get(k))+'</select><select id="year" aria-label="'+mx('按年份筛选','Year')+'"><option value="">'+mx('全部年份','All years')+'</option>'+options(years.map(k=>k||'na'),k=>yearTitle(k==='na'?'':k))+'</select></div><div class="directoryNote"><span>'+mx('悬停预览 · 点击进入专题','Hover to preview · Select to open')+'</span><button id="clear">'+mx('重置筛选','Reset')+'</button></div><div id="entries"></div><button id="more" hidden></button></section></div></section>';
 const query=$('#query'),area=$('#area'),year=$('#year');
 query.value=catalogue.term;
 function restore(select,v){[...select.options].forEach(o=>o.selected=o.value===v)}
 restore(area,catalogue.topic);restore(year,catalogue.year);
 const canvas=$('#orb'),g=canvas.getContext('2d'),holder=$('.trailer'),group=$('.orbital');
 let active=null,dx=0,dy=0;
 $('.home').onpointermove=e=>{dx=e.clientX/innerWidth-.5;dy=e.clientY/innerHeight-.5};
 drawIndex=time=>{
  if(active)return;
  const {sin,cos,PI}=Math;
  g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,680,510);
  g.globalCompositeOperation='lighter';
  const yaw=.32+time*.17+dx*.55,pitch=.65+.22*sin(time*.35)+dy*.44;
  const ca=cos(yaw),sa=sin(yaw),ct=cos(pitch),st=sin(pitch);
  for(let i=0;i<115;i++){
   let v=2*PI*i/115,alpha=.13+.36*(.5+.5*cos(v*3+time*.53));
   g.beginPath();
   for(let j=0;j<=214;j++){
    const u=2*PI*j/214,phi=v+2*u+time*.25;
    const r=144+51*cos(phi)+15*sin(3*u+time*.35);
    let x=r*cos(u),y=r*sin(u),z=62*sin(phi)+58*sin(3*u+time*.4);
    let X=x*ca-y*sa,Y=x*sa+y*ca;
    let Z=Y*st+z*ct,F=1+Z*.00065;
    let xx=340+X*F*1.19,yy=255+(Y*ct-z*st)*F;
    if(j)g.lineTo(xx,yy);else g.moveTo(xx,yy);
   }
   g.strokeStyle='hsla('+(198+31*sin(v+time*.18))+',54%,'+(60+16*cos(2*v))+'%,'+alpha+')';
   g.lineWidth=i%10===0?1.05:.62;g.stroke();
  }
  g.globalCompositeOperation='source-over';
 };
 drawIndex(clock);
 const trailerLabel=$('.trailerlabel');
 function release(a){
  if(!active||(a&&active!==a))return;
  active.classList.remove('preview');active=null;
  holder.querySelector('video')?.pause();holder.replaceChildren();trailerLabel.textContent='';
  group.classList.remove('previewing');drawIndex?.(clock);
 }
 clearTeaser=()=>release();
 function show(a,p){
  if(active===a||index!==-1)return;
  release();if(!film(p)&&!poster(p))return;
  active=a;active.classList.add('preview');
  const clip=film(p)?document.createElement('video'):document.createElement('img');
  if(film(p)){
   clip.muted=true;clip.defaultMuted=true;clip.playsInline=true;clip.loop=true;clip.preload='auto';
   if(poster(p))clip.poster=poster(p);
   clip.src=film(p);clip.setAttribute('aria-label',p.name+mx(' 预告片',' teaser'));
  }else{clip.src=poster(p);clip.alt=p.name}
  holder.replaceChildren(clip);group.classList.add('previewing');trailerLabel.textContent=p.name+'   /   '+t(p.topic);
  clip.onerror=()=>{if(active===a)release(a)};
  if(film(p)&&!art.paused)clip.play().catch(()=>{});
 }
 function refresh(reset,append=false){
  release();
  if(reset)catalogue.limit=batchSize;
  const words=catalogue.term.trim().toLowerCase().split(/\s+/);
  const rows=data.filter(p=>(!catalogue.topic||catalogue.topic===p.topic[0])&&(!catalogue.year||catalogue.year===(p.yearText||'na'))&&words.every(q=>p.search.includes(q)));
  $('#total').textContent=mx(rows.length+' 项',rows.length+(rows.length===1?' item':' items'));
  const filtered=!!(catalogue.term||catalogue.topic||catalogue.year);
  $('#clear').hidden=!filtered;
  const entries=$('#entries');
  const start=append?entries.querySelectorAll('.work').length:0;
  const shown=rows.slice(start,catalogue.limit);
  let html='',last=rows[start-1]?.yearText??null;
  for(const p of shown){
   if(last!==p.yearText){last=p.yearText;html+='<h3 class="yearLabel">'+safe(yearTitle(last))+'</h3>'}
   html+='<a class="work" href="'+href(p)+'"><div><span>'+safe(list?(p.paperTitle||t(p.title)):p.name)+'</span><small>'+safe(list?(p.author||t(p.topic)):t(p.title))+'</small></div><div class="workInfo"><b>'+safe(t(p.topic))+'</b><small>'+role(p)+'</small></div></a>';
  }
  const batch=document.createElement('div');
  batch.className='batch';
  batch.innerHTML=html||'<p class="empty">'+(data.length?mx('没有符合条件的研究。试试其他关键词或重置筛选。','No matches. Change your search or reset the filters.'):mx('暂未收录项目。','No entries yet.'))+'</p>';
  if(!append)entries.replaceChildren();
  entries.appendChild(batch);
  $('#more').hidden=catalogue.limit>=rows.length;
  $('#more').textContent=mx('加载更多 · 还剩 '+(Math.max(0,rows.length-catalogue.limit))+' 项','Load more · '+(Math.max(0,rows.length-catalogue.limit))+' remaining');
  batch.querySelectorAll('.work').forEach((a,i)=>{
   a.onpointerenter=e=>{if(e.pointerType==='mouse'||e.pointerType==='pen')show(a,shown[i])};
   a.onpointerleave=()=>release(a);
   a.onclick=()=>{catalogue.scroll=scrollY;catalogue.source=list?'#papers':'#research';release(a)};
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
 const keep=change?0:current;const oldIndex=index;const oldScroll=scrollY;clearTeaser?.();clearTeaser=null;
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
 $('#nav').innerHTML='<a href="#/">'+mx('首页','Home')+'</a><a href="#news">'+mx('动态','News')+'</a><a href="#research">'+mx('研究','Research')+'</a>';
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
$('#pause').onclick=()=>{art.toggle();updatePause();syncPlayback();if(art.paused)$('video')?.pause();else if(sections[current]?.classList.contains('movie')||index===-1)$('video')?.play().catch(()=>{})};
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))menu(false);let a=e.target.closest('a');if(a&&a.hash===location.hash&&a.hash)jump(0)});
window.addEventListener('hashchange',()=>render());
window.addEventListener('keydown',e=>{
 if(e.key==='Escape')menu(false);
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
motion.onchange=()=>{art.paused=motion.matches;updatePause();syncPlayback();if(art.paused)$('video')?.pause()};
render();loopFrame=requestAnimationFrame(animate);
