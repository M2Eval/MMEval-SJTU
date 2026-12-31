// Two continuous ribbons. A shared clock moves the spectrum through each
// stroke in opposite directions, including the diffused light around its edge.
function wordmark(){
 const stops=['#71e9ff','#66b8ff','#9b91ff','#e8bdff','#ffbede','#baa7ff','#829bff','#7be8ff','#eaffff','#71e9ff'];
 const colors=stops.map((c,i)=>'<stop offset="'+(i/(stops.length-1))+'" stop-color="'+c+'"/>').join('');
 const ribbon=(id,d,edge)=>{
  return '<g fill="url(#'+id+')"><path d="'+d+'"/>'+
   '<path d="'+edge+'" fill="none" stroke="#ecfaff" stroke-opacity=".48" stroke-width=".72"/></g>';
 };
 return `<span aria-hidden="true">Qualia</span><svg class="cross" viewBox="0 0 132 100" aria-hidden="true">
 <defs>
  <linearGradient id="downstream" gradientUnits="userSpaceOnUse" spreadMethod="repeat"
   x1="0" y1="0" x2="145" y2="105">${colors}</linearGradient>
  <linearGradient id="upstream" gradientUnits="userSpaceOnUse" spreadMethod="repeat"
   x1="0" y1="100" x2="162" y2="-14">${colors}</linearGradient>
  <g id="ribbons">
   ${ribbon('downstream','M-4 4 C51 -3 59 100 117 94 C53 119 41 9 -4 4Z','M-3 4 C49 1 57 101 116 94')}
   ${ribbon('upstream','M-4 105 C46 91 56 1 152 -10 C76 12 58 99 -4 105Z','M-3 105 C49 93 55 4 151 -10')}
  </g>
 </defs>
 <use href="#ribbons" class="radiance"/>
 <use href="#ribbons"/>
 </svg>`;
}

// World coordinates are shared by the optical field, particle paths and HTML links.
function observatoryArt(scene,works,initial){
 const stage=scene.querySelector('.observatory'),canvas=stage.querySelector('canvas');
 const ctx=canvas.getContext('2d'),{sin,cos,PI}=Math,tau=2*PI;
 let seed=247;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 const down=scene.querySelector('#downstream'),up=scene.querySelector('#upstream');
 let dx=0,dy=0,px=0,py=0,previous=0,change=-10,origin=0;
 let target=initial,weights=[0,0,0],start;
 weights[target]=1;
 let near=false;
 const links=works.map((p,i)=>{
  const a=document.createElement('a');
  a.className='beacon '+(i?'east':'west');
  a.href=href(p);
  a.innerHTML='<i aria-hidden="true"></i>'+
   '<svg aria-hidden="true" viewBox="0 0 44 22"><path d="M0 0 C17 0 19 22 44 22"/></svg>'+
   '<span>'+safe(p.name)+'</span><small>'+safe(t(p.title))+'</small>';
  a.onpointerenter=()=>a.classList.add('near');
  a.onpointerleave=()=>a.classList.remove('near');
  a.onclick=()=>{catalogue.source='#research';catalogue.scroll=0};
  stage.append(a);
  return a;
 });
 scene.onpointermove=e=>{
  if(e.pointerType==='touch'||art.paused)return;
  near=links.some(a=>{
   const box=a.getBoundingClientRect();
   return e.clientX>box.left-30&&e.clientX<box.right+30&&e.clientY>box.top-24&&e.clientY<box.bottom+24;
  });
  dx=(e.clientX/innerWidth-.5)*2;dy=(e.clientY/innerHeight-.5)*2;
 };
 scene.onpointerleave=()=>{dx=dy=0;near=false};
 let scale=1,resolution=1;
 const limits=[],locations=[];
 const cross=scene.querySelector('.cross');
 function resize(){
  scale=Math.min(stage.clientWidth/720,stage.clientHeight/640);
  resolution=Math.min(2,Math.max(1,scale*devicePixelRatio*1.45));
  canvas.width=Math.round(720*resolution);canvas.height=Math.round(640*resolution);
  const center=stage.getBoundingClientRect().left+stage.clientWidth/2;
  const titleEdge=cross.getBoundingClientRect().right+cross.clientWidth*.16;
  const split=getComputedStyle(stage).position==='absolute';
  links.forEach((a,i)=>{
   const edge=i?innerWidth-center:center-(split?titleEdge:0);
   limits[i]=Math.max(0,edge-a.offsetWidth-Math.max(10,innerWidth*.023));
   locations[i]=null;
  });
  draw(previous);
 }
 function switchTo(i,time){
  target=i;start=weights.slice();change=time;
  if(art.paused||motion.matches)change-=2;
  scene.dataset.lens=i;
 }
 scene.dataset.lens=target;
 const dust=Array.from({length:2200},()=>[tau*random(),random(),random(),random()*tau]);
 const steps=240;
 const samples=Array.from({length:steps+1},(_,i)=>i*tau/steps);
 const field=new Float32Array((steps+1)*7);
 const glowCanvas=document.createElement('canvas');
 glowCanvas.width=360;glowCanvas.height=320;
 const bloom=glowCanvas.getContext('2d');
 function light(x,y,r,color){
  const cloud=ctx.createRadialGradient(x,y,0,x,y,r);
  cloud.addColorStop(0,color);cloud.addColorStop(1,'#03083800');
  ctx.fillStyle=cloud;ctx.fillRect(x-r,y-r,2*r,2*r);
 }
 function orbitLine(a,b,rotation,phase){
  ctx.save();ctx.rotate(rotation);
  ctx.lineWidth=.7;ctx.strokeStyle='#9bcfff45';
  ctx.beginPath();ctx.ellipse(0,0,a,b,0,0,tau);ctx.stroke();
  for(let i=0;i<28;i++){
   const s=phase-.007*i;
   ctx.globalAlpha=(1-i/28)**2;
   const x=a*cos(s),y=b*sin(s);
   if(!i)light(x,y,15,'#6bbdffbb');
   ctx.fillStyle='#dcf6ff';ctx.fillRect(x-1,y-1,2,2);
  }
  ctx.restore();
 }
 function draw(time){
  if(!origin)origin=art.paused?time-3:time||-.001;
  const dt=Math.min(.065,time-previous);previous=time;
  const still=art.paused;
  const holding=near||links.some(a=>a.classList.contains('near')||a===document.activeElement);
  if(!still&&!holding){

   px+=(dx-px)*.07;py+=(dy-py)*.07;
  }
  // Translating by exactly one gradient period keeps the loop seamless.
  const forward=(time/5.6)%1,backward=(time/6.8+.34)%1;
  down.setAttribute('gradientTransform','translate('+145*forward+' '+105*forward+')');
  up.setAttribute('gradientTransform','translate('+-162*backward+' '+114*backward+')');
  const progress=Math.min(1,(time-change)/1.15);
  const mix=progress*progress*(3-2*progress);
  if(start)weights=start.map((w,i)=>w*(1-mix)+(target===i?mix:0));
  const [iris,wave,mesh]=weights;
  const t=time*.38;
  const pulse=still?0:sin(progress*PI);
  const turn=-.48+.13*px+.09*sin(.7*t)+wave*.33;
  const tilt=.64+py*.19+.11*cos(t*.8)-.28*mesh;
  const cp=cos(tilt),sp=sin(tilt),ct=cos(turn),st=sin(turn);
  ctx.setTransform(resolution,0,0,resolution,canvas.width/2,canvas.height/2);
  ctx.clearRect(-360,-320,720,640);
  ctx.globalCompositeOperation='lighter';
  light(-95,12,238,'#075bcb44');light(110,-55,230,'#7833d844');
  light(30,130,190,'#351eff32');
  orbitLine(316,106,turn-.12,t*1.3+.3);
  orbitLine(268,222,turn+.24,3.5-t*.76);
  // The same coordinates continuously interpolate from an iris to a folded wave or a sphere.
  const speed=t*.6+px*.3;
  for(let j=0;j<=steps;j++){
   const u=samples[j],base=j*7,swirl=sin(u*3-speed),fold=cos(2*u+speed);
   field[base]=cos(u);field[base+1]=sin(u);
   field[base+2]=iris*(167+13*swirl)+wave*(142+48*fold)+mesh*110;
   field[base+3]=iris*32*fold+wave*94*swirl+mesh*16*fold;
   field[base+4]=cos(u*2-speed);field[base+5]=sin(u*2-speed);
   field[base+6]=sin(u*5+t*1.2);
  }
  const spectrum=ctx.createConicGradient(.74+.36*sin(t)+wave*.9-mesh*1.1,0,0);
  ['#ffc3e5','#a077ff','#435bff','#4daaff','#5cf6ff','#a4cbff','#a28aff','#ffa9c3','#ffc3e5']
    .forEach((color,i)=>spectrum.addColorStop(i/8,color));
  ctx.strokeStyle=spectrum;
  const count=scale<.68?78:116;
  const expand=1-.26*Math.exp(-(time-origin)*4);
  // Pick a patch of the projected upper/lower rim for each paper.
  // A soft maximum blends neighbouring filaments as they pass each other.
  const anchors=links.map((_,i)=>({
   axis:Math.min(limits[i]/Math.max(.01,scale),126+32*sin(.38*time+2.1*i)),
   x:0,y:0,total:0
  }));
  for(let i=0;i<count;i++){
   const v=tau*i/count,cv=cos(v),sv=sin(v),k=cos(3*v+t),twist=sin(2*v-t);
   const strand=1+.15*k+.1*twist+.25*pulse;
   const sparkle=(.5+.5*cos(5*v+t*2))**4;
   ctx.beginPath();
   for(let j=0;j<=steps;j++){
    const base=j*7;
    const a=field[base+4],b=field[base+5];
    const radial=(a*cv-b*sv),height=b*cv+a*sv;
    const r=field[base+2]+(iris*53+wave*44)*strand*radial+
     mesh*108*cv+field[base+6]*(6+7*k);
    const z=field[base+3]+height*(iris*54+wave*54)*strand+mesh*153*sv;
    const x=r*field[base],y=r*field[base+1],Y=y*cp-z*sp;
    const depth=(1+(y*sp+z*cp)*.00068)*expand;
    const Xs=(x*ct-Y*st)*depth,Ys=(x*st+Y*ct)*depth;
    ctx.lineTo(Xs,Ys);
    if(!(i%3||j%2)){
     const side=Ys>0?1:0,anchor=anchors[side];
     if(anchor){
      const along=side?Xs:-Xs,dist=along-anchor.axis;
      const weight=Math.exp(Math.abs(Ys)/15-dist*dist/970);
      anchor.x+=weight*along;anchor.y+=weight*Math.abs(Ys);anchor.total+=weight;
     }
    }
    if(i%4===0&&j%4===0){
     ctx.fillStyle='#c4eaff';ctx.globalAlpha=.26+sparkle*.51;
     ctx.fillRect(Xs,Ys,1.35,1.35);
    }
   }
   ctx.globalAlpha=.125+.23*sparkle+.065*cv+.07*pulse;
   ctx.lineWidth=i%11===0?1.44:.78;
   ctx.stroke();
  }
  ctx.globalAlpha=1;
  // Bloom the bright filaments at half size, leaving the actual points sharp.
  bloom.clearRect(0,0,360,320);
  bloom.filter='blur(3px)';
  bloom.drawImage(canvas,0,0,360,320);
  ctx.save();ctx.globalAlpha=.68;
  ctx.drawImage(glowCanvas,-360,-320,720,640);ctx.restore();
  for(const [a,d,v,phase] of dust){
   const u=a+t*(.14+.18*v),radius=(136+157*d+14*sin(phase+t)+pulse*33)*expand;
   const x=radius*cos(u),y=radius*sin(u)*cp+sp*(sin(3*u-speed)*33+32*sin(phase+t));
   const X=x*ct-y*st,Y=x*st+y*ct;
   const sz=.55+1.65*v**5;
   ctx.globalAlpha=(.5+.46*cos(phase+t*3))*(1.12-d*.82);
   ctx.fillStyle=v>.8?'#fff4dd':'#99c8ff';ctx.fillRect(X,Y,sz,sz);
  }
  ctx.globalAlpha=1;
  if(pulse>.01){
   ctx.beginPath();ctx.arc(0,0,63+progress*240,0,tau);
   ctx.lineWidth=1;ctx.strokeStyle='rgba(172,228,255,'+pulse*.36+')';ctx.stroke();
  }
  ctx.globalCompositeOperation='source-over';
  links.forEach((a,i)=>{
   const spot=anchors[i];
   if(!spot.total)return;
   const sign=i?1:-1;
   const x=sign*Math.min(limits[i],scale*spot.x/spot.total);
   const y=sign*Math.min(226,spot.y/spot.total)*scale;
   // Hold still while the link is being acquired by pointer or keyboard.
   const pos=locations[i]??={x,y};
   if(!holding||still){
    const ease=still?1:1-Math.exp(-dt*6);
    pos.x+=(x-pos.x)*ease;pos.y+=(y-pos.y)*ease;
   }
   a.style.transform='translate('+pos.x.toFixed(1)+'px,'+pos.y.toFixed(1)+'px)';
  });
 }
 const observer=new ResizeObserver(resize);
 links.forEach(a=>observer.observe(a));
 observer.observe(stage);resize();
 return {draw,switchTo,destroy:()=>observer.disconnect()};
}
