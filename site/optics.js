// A continuous pen stroke and a bundle of light rays form the final X.
function wordmark(){
 const rays=Array.from({length:17},(_,i)=>{
  const u=i/16;
  return '<path d="M'+(-12+18*u)+' '+(106-20*u)+' C'+(37+42*u)+' '+(100-15*u)+' '+(59-13*u)+' '+(5+10*u)+ ' '+(154-34*u)+' '+(-11+22*u)+'"/>';
 }).join('');
 return `<span aria-hidden="true">Qualia</span><svg class="cross" viewBox="0 0 132 100" aria-hidden="true">
 <defs><linearGradient id="spectrum" x2="1" y2="0.16">
 <stop stop-color="#66dfff"/><stop offset=".44" stop-color="#c9edff"/><stop offset=".71" stop-color="#ab94ff"/><stop offset="1" stop-color="#ffbfdb"/>
 </linearGradient></defs>
 <path fill="url(#spectrum)" d="M-4 4 C51 -3 59 100 117 94 C53 119 41 9 -4 4"/>
 <g stroke="url(#spectrum)" fill="none" stroke-width=".84">${rays}</g>
 <path class="flash" pathLength="100" stroke="#fff" fill="none" stroke-width="1.6" d="M-3 96C58 93 52 10 137 0"/>
 </svg>`;
}

// World coordinates are shared by the optical field, particle paths and HTML links.
function observatoryArt(scene,works,initial){
 const stage=scene.querySelector('.observatory'),canvas=stage.querySelector('canvas');
 const ctx=canvas.getContext('2d'),{sin,cos,PI}=Math,tau=2*PI;
 let seed=247;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 let dx=0,dy=0,px=0,py=0,orbit=0,previous=0,change=-10,origin=0;
 let target=initial,weights=[0,0,0],start;
 weights[target]=1;
 let near=false;
 const links=works.map((p,i)=>{
  const a=document.createElement('a');
  a.className='beacon '+(i?'east':'west');
  a.href=href(p);
  a.innerHTML='<i></i><span>'+safe(p.name)+' <b>↗</b></span><small>'+safe(t(p.title))+'</small>';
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
 const limits=[];
 function resize(){
  scale=Math.min(stage.clientWidth/720,stage.clientHeight/640);
  resolution=Math.min(2,Math.max(1,scale*devicePixelRatio*1.45));
  canvas.width=Math.round(720*resolution);canvas.height=Math.round(640*resolution);
  const center=stage.getBoundingClientRect().left+stage.clientWidth/2;
  links.forEach((a,i)=>{
   const edge=i?innerWidth-center:center;
   limits[i]=Math.max(0,edge-a.offsetWidth-Math.max(12,innerWidth*.035));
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
   orbit+=dt;
   px+=(dx-px)*.07;py+=(dy-py)*.07;
  }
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
   const angle=.77+.28*sin(.39*orbit+i*1.8)+px*.07;
   const sign=i?1:-1;
   const x=sign*Math.min(limits[i],scale*(187*cos(angle)+10*py)),y=sign*scale*197*sin(angle);
   a.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)';
  });
 }
 const observer=new ResizeObserver(resize);
 links.forEach(a=>observer.observe(a));
 observer.observe(stage);resize();
 return {draw,switchTo,destroy:()=>observer.disconnect()};
}
