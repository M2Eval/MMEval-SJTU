function mount(root, api) {
'use strict';
const timers=[];
const zh=api.lang==='zh-CN';
const $ = id => root.querySelector('#'+CSS.escape(id));
const pressed = (button, value) => button.setAttribute('aria-pressed', String(value));
const saved=root.__qeView||{};
delete root.__qeView;
const tr=(en,cn)=>zh?cn:en;
const wipe=$('wipe');
wipe.value=saved.wipe??50;
wipe.oninput=()=>{const a=$('lens').querySelectorAll('.qeTags span');a[0].style.opacity=Math.min(1,Math.max(0,(wipe.value-21)/10));a[1].style.opacity=Math.min(1,Math.max(0,(79-wipe.value)/10));$('lens').style.setProperty('--split',wipe.value+'%');wipe.setAttribute('aria-valuetext',tr('Image A','图像 A')+' '+wipe.value+'%')};
wipe.oninput();
if(zh){
  const labels=['比较图像 A 和 B','上一个样例','下一个样例','播放视频','播放进度','比较模板','评测层级','评测子集'];
  [wipe,$('prev'),$('next'),$('play'),$('seek'),$('promptVariant'),$('level'),$('slice')].forEach((el,i)=>el.setAttribute('aria-label',labels[i]));
}
const alts=[['A running fox in snow','雪地中奔跑的狐狸'],['A fox in the snowy woods','雪林中的狐狸'],['Gray wolves','灰狼群'],['A kitten in a shoe','鞋子里的小猫'],['Toy blocks','积木'],['Balloons','气球'],['A fairground','游乐场'],['A fairground','游乐场'],['A realistic fairground','写实游乐场'],['An illustrated fairground','插画游乐场'],['An owl leads an animal meeting','猫头鹰主持动物会议']];
root.querySelectorAll('.qe img').forEach((im,i)=>{if(alts[i])im.alt=alts[i][+zh]});
const examples = [
  {prompt:"In the forest, there’s a pack of wolves, all of them gray.", files:['pack','wolf'],alt:['A pack of gray wolves in a forest','A lone gray wolf in a forest'],metric:'Alignment',score:['4.91','3.00'],why:'Only image A shows a pack of gray wolves.'},
  {prompt:'A vibrant carnival scene with colorful tents, a Ferris wheel, people enjoying various rides and games.',files:['fair','rides'],alt:['A lively fairground','A stylized fairground'],metric:'Visual quality',score:['3.33','1.66'],why:'Image A shows clearer details and more realistic proportions.'},
  {prompt:'A soccer ball rolls into the goal.',files:['ball-a','ball-b'],metric:'Visual quality',score:['3.00','1.33'],why:'Video A shows more consistent motion across frames.',ask:'Which clip shows more consistent motion?'},
  {prompt:'Explore black holes and their role in the evolution of galaxies.',files:['space-a','space-b'],metric:'Alignment',score:['4.00','2.33'],why:'Video A depicts a black hole more accurately and consistently.',ask:'Which clip better matches the prompt?'}
];
const images=[...examples.slice(0,2),
  {"prompt":"At a birthday party, all the balloons are red.","files":["balloons-a.jpeg","balloons-b.png"],"position":22,"alt":["Red and pink balloons over a birthday table","Red balloons surrounding a birthday cake"],"metric":"Alignment","score":["3.32","5.00"],"why":"Image B keeps all the balloons red, while some in A look pink."},
  {"prompt":"A kitten hides in a shoe bigger than itself and peeks out.","files":["kitten-a.png","kitten-b.png"],"position":44,"alt":["A kitten peeking out of a black dress shoe","A tabby kitten resting its paws on a lace-up shoe"],"metric":"Visual quality","score":["3.00","4.67"],"why":"Image B shows finer fur and leather textures and more natural proportions."},
  {"prompt":"a red block to the left of a blue pyramid","files":["blocks-a.png","blocks-b.png"],"position":85,"alt":["A red block to the left of a blue pyramid","Overlapping blue and red triangular forms"],"metric":"Alignment","score":["4.18","2.33"],"why":"Image A places a distinct red block to the left of the blue pyramid."},
  {"prompt":"a red fox darting through snowy woods.","files":["fox-a.png","fox-b.png"],"position":36,"alt":["A red fox among snowy trees","A fox running through falling snow"],"metric":"Visual quality","score":["2.67","4.67"],"why":"Image B shows more detailed fur and more natural lighting and shadows."}
];
let {index=0,relative=true,sample=0,videoMode=false}=saved;
const answers=saved.answers||{};
function verdict(x,i){
 const preferred=Number(x.score[1])>Number(x.score[0])?1:0;
 return (i===preferred?tr('Your choice matches the annotations. ','你的选择与标注者一致。'):tr('The annotators preferred ','标注者更倾向于 ')+'AB'[preferred]+tr('. ','。'))+x.why;
}
function still(x,j){
  const name='AB'[j],file=api.asset('assets/'+x.files[j]);
  const visual=x.alt?'<img src="'+file+(/\.(png|jpeg)$/.test(file)?'':'.png')+'" '+(x.position?'style="object-position:center '+x.position+'%" ':'')+'alt="'+x.alt[j]+'">':'<video controls muted playsinline preload="auto" aria-label="'+tr("Sample ","样本 ")+name+'" src="'+file+'.mp4"></video>';
  return '<div><div class="photo">'+visual+'<b>'+name+'</b></div><div class="score">'+(zh?(x.metric==='Alignment'?'文本一致性':'视觉质量'):x.metric)+': '+x.score[j]+' / 5</div></div>';
}
function show(){
  $('example').querySelectorAll('video').forEach(v=>v.pause());
  stop();
  pair=[];
  $('frames').replaceChildren();
  const compareVideos=videoMode&&relative;
  $('clips').hidden=!compareVideos;
  $('example').hidden=compareVideos;
  const x=videoMode?clips[clip]:images[index];
  $('clipIndex').textContent=videoMode?(clip+1)+' / '+clips.length:(index+1)+' / '+images.length;
  ['abs','rel','image','video'].forEach((id,i)=>pressed($(id),[!relative,relative,!videoMode,videoMode][i]));
  if(compareVideos){$('example').replaceChildren();loadClip();return}
  const question=x.metric==='Alignment'?tr('Which image better matches the prompt?','哪张图更符合提示词？'):tr('Which image has better visual quality?','哪张图的视觉质量更好？');
  $('example').innerHTML='<h4>'+x.prompt+'</h4>'+(relative?
    '<div class="pair">'+still(x,0)+still(x,1)+'</div><h4>'+question+'</h4><div class="qeVote"><button>'+tr('Image A','图像 A')+'</button><button>'+tr('Image B','图像 B')+'</button></div><p class="reason"></p>':
    '<div class="single">'+still(x,sample)+'<button>'+tr('Sample A','样本 A')+'</button><button>'+tr('Sample B','样本 B')+'</button></div><div class="reason">'+tr('Mean opinion score on a scale of 1 to 5.','平均意见分，范围为 1 至 5 分。')+'</div>');
  $('example').querySelectorAll('img').forEach(img=>{
    const link=document.createElement('a');
    link.href=img.src;link.target='_blank';link.rel='noopener';
    link.title=tr('View full image','查看完整图片');
    img.replaceWith(link);link.append(img);
  });
  if(relative){
    const btns=[...root.querySelectorAll('.qeVote button')];
    const scores=root.querySelectorAll('#example .score');
    const choose=i=>{
      answers['i'+index]=i;
      btns.forEach((b,n)=>pressed(b,n===i));
      scores.forEach(s=>s.hidden=false);
      root.querySelector('#example .reason').textContent=verdict(x,i);
    };
    scores.forEach(s=>s.hidden=true);
    btns.forEach((b,i)=>{pressed(b,false);b.onclick=()=>choose(i)});
    if(answers['i'+index]!=null)choose(answers['i'+index]);
  }
  root.querySelectorAll('.single button').forEach((b,i)=>{pressed(b,i===sample);b.onclick=()=>{sample=i;show();root.querySelectorAll('.single button')[i].focus()}});
}
for(const id of ['abs','rel','image','video']){
  $(id).onclick=()=>{
    if($(id).getAttribute('aria-pressed')==='true')return;
    if(id==='abs'||id==='rel')relative=id==='rel';
    else videoMode=id==='video';
    sample=0;show();
  };
}
for(const [id,delta] of [['prev',-1],['next',1]]){
  $(id).onclick=()=>{
    if(videoMode)clip=(clip+delta+clips.length)%clips.length;
    else index=(index+delta+images.length)%images.length;
    sample=0;show();
  };
}

// Shared timeline in seconds. Preserve each original frame rate and duration.
const clips=[examples[2],examples[3],
  {"prompt":"A pine tree is burning in the forest.","files":["fire-a","fire-b"],"metric":"Visual quality","score":["2.42","4.00"],"ask":"Which clip shows more natural flame motion?","why":"Video B shows a gradual spread of fire with fewer abrupt changes in brightness."},
  {"prompt":"The clownfish swims among the coral reefs.","files":["reef-a","reef-b"],"metric":"Alignment","score":["5.00","3.33"],"ask":"Which clip better shows a clownfish swimming among coral reefs?","why":"Video A shows the fish swimming more clearly through a varied coral reef."},
  {"prompt":"Water droplets roll on the surface of lotus leaves.","files":["lotus-a","lotus-b"],"metric":"Visual quality","score":["2.92","1.33"],"ask":"Which clip has steadier motion and more natural colors?","why":"Video A keeps the leaf shape and color more consistent as the droplets move."},
  {"prompt":"The parachute gradually descends onto the beach","files":["chute-a","chute-b"],"metric":"Alignment","score":["2.33","4.33"],"ask":"Which clip better captures the parachute descending toward the beach?","why":"Video B shows the parachute gradually descending. Video A leaves out the parachute."}
];
if(zh){
 const texts=[
 ['森林里有一群狼，它们全是灰色的。','只有图 A 展示了一群灰狼。','森林中的一群灰狼','一只灰狼'],
 ['热闹的嘉年华，彩色帐篷、摩天轮和乘坐各种游乐设施的人群。','图 A 的细节更清晰，物体比例也更自然。','热闹的游乐场','风格化的游乐场'],
 ['生日派对上，所有气球都是红色的。','图 B 的气球都是红色，图 A 中部分气球偏粉。','红色和粉色气球','红色气球环绕蛋糕'],
 ['小猫藏在比它还大的鞋里，探出头来。','图 B 中毛发和皮革的纹理更细腻，比例更自然。','黑皮鞋里的小猫','系带鞋里的虎斑猫'],
 ['蓝色金字塔左侧有一个红色方块。','图 A 的红色方块轮廓清楚，并且位于蓝色金字塔左边。','红色方块和蓝色金字塔','重叠的红蓝三角形'],
 ['一只赤狐在积雪覆盖的林中奔跑。','图 B 中的毛发更细致，光影也更自然。','雪林中的赤狐','风雪中奔跑的狐狸'],
 ['足球滚入球门。','视频 A 的运动在相邻帧之间更连贯。','哪段视频的动作更连贯？'],
 ['探索黑洞及其在星系演化中的作用。','视频 A 对黑洞的描绘更准确且前后一致。','哪段视频更符合提示词？'],
 ['森林里一棵松树正在燃烧。','视频 B 的火焰逐渐蔓延，亮度突变更少。','哪段视频的火焰变化更自然？'],
 ['小丑鱼在珊瑚礁间游动。','视频 A 更清晰地展示了小丑鱼在多样的珊瑚礁间游动。','哪段视频更好地展现了小丑鱼在珊瑚礁间游动？'],
 ['水滴在荷叶表面滚动。','视频 A 中的叶片形状和颜色变化更稳定。','哪段视频的运动更平稳、色彩更自然？'],
 ['降落伞缓缓落到沙滩上。','视频 B 展现了降落伞缓缓下降的过程，视频 A 没有出现降落伞。','哪段视频更符合降落伞落到沙滩上的描述？']];
 [...images,...clips].forEach((x,i)=>{const [prompt,why,a,b]=texts[i];Object.assign(x,{prompt,why},i<6?{alt:[a,b]}:{ask:a})});
}
let clip=saved.clip||0, pair=[], running=false, raf, generation=0;
const votes=root.querySelectorAll('.votes button');
const duration=()=>Math.max(...pair.map(v=>v.duration||0));
const time=()=>Math.max(...pair.map(v=>v.currentTime));
function update(t){
  $('seek').value=t;
  $('count').textContent=t.toFixed(1)+' / '+duration().toFixed(1)+' s';
}
function stop(){
  generation++;
  running=false;
  cancelAnimationFrame(raf);
  pair.forEach(v=>v.pause());
  $('play').textContent='▶';
  $('play').setAttribute('aria-label',tr('Play videos','播放视频'));
}
function seek(t){
  pair.forEach(v=>v.currentTime=Math.min(t,v.duration));
  update(t);
}
function tick(){
  if(!running)return;
  const t=time();
  update(t);
  if(pair.every(v=>v.ended || v.currentTime>=v.duration))return stop();
  for(const v of pair){
    if(!v.seeking && !v.ended && t-v.currentTime>0.14)v.currentTime=Math.min(t,v.duration);
  }
  raf=requestAnimationFrame(tick);
}
async function toggle(){
  if(running)return stop();
  if($('play').disabled)return;
  const id=++generation;
  const t=time()>=duration()-.02?0:time();
  seek(t);
  running=true;
  $('play').textContent='Ⅱ';
  $('play').setAttribute('aria-label',tr('Pause videos','暂停视频'));
  try{
    await Promise.all(pair.filter(v=>t<v.duration).map(v=>v.play()));
    if(id===generation)tick();
  }catch(e){
    if(id===generation){stop();$('feedback').textContent=tr('Playback failed. Open the MP4 files in a browser with H.264 support.','播放失败，请使用支持 H.264 的浏览器。')}
  }
}
function loadClip(){
  stop();
  const x=clips[clip];
  const preferred=Number(x.score[1])>Number(x.score[0])?1:0;

  $('topic').textContent=x.prompt;
  $('ask').textContent=x.ask;
  $('frames').innerHTML=x.files.map((file,j)=>'<button class="photo" aria-label="'+tr("Toggle playback of both videos","同时播放或暂停两段视频")+'"><video muted playsinline preload="auto" src="'+api.asset('assets/'+file+'.mp4')+'"></video><b>'+'AB'[j]+'</b></button>').join('');
  pair=[...$('frames').querySelectorAll('video')];
  $('play').disabled=$('seek').disabled=true;
  $('feedback').textContent='';
  update(0);
  pair.forEach(v=>{
    v.parentNode.onclick=toggle;
    v.onerror=()=>{if(!pair.includes(v))return;stop();$('feedback').textContent=tr('This browser could not load the original MP4.','浏览器无法加载该 MP4 文件。')};
    v.onloadedmetadata=()=>{
      if(pair.includes(v)&&pair.every(el=>Number.isFinite(el.duration))){
        $('seek').max=duration();
        $('play').disabled=$('seek').disabled=false;
        update(0);
      }
    };
  });
  votes.forEach((b,i)=>{pressed(b,false);b.onclick=()=>{
    votes.forEach(btn=>pressed(btn,btn===b));
    answers['v'+clip]=i;
    const metric=zh?(x.metric==='Alignment'?'文本一致性':'视觉质量'):x.metric;
    $('feedback').textContent=verdict(x,i)+' '+metric+tr(' scores: A ','评分：A ')+x.score[0]+', B '+x.score[1]+tr(' (out of 5).','（满分 5 分）。');
  }});
  if(answers['v'+clip]!=null)votes[answers['v'+clip]].click();
}

$('seek').oninput=()=>{stop();seek(Number($('seek').value))};
$('play').onclick=toggle;
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseAll()}, {signal:api.signal});
show();
function tabs(id,initial,change){
  const buttons=[...$(id).children];
  function select(i){buttons.forEach((btn,j)=>pressed(btn,i===j));change(i)}
  buttons.forEach((btn,i)=>btn.onclick=()=>select(i));select(initial);
}
// Paper pp. 6–7 and official evaluation prompts. Only layout line breaks are normalized.
const prompts=[
  "# User: Suppose you are an expert in evaluating the visual quality of AI-generated image/video. First, identify any visual distortions and positive visual appeal regarding low-level features and aesthetics. Next, assess the severity of distortions and their impact on the viewing experience, noting whether they are subtle or distracting, and evaluate how the positive features enhance the visual appeal, considering their strength and contribution to the overall aesthetics. Finally, balance the identified distortions against the positive aspects and give your rating on the visual quality. Your rating should be chosen from the following five categories: [Excellent, Good, Fair, Poor, and Bad]. For this image/video [Image/Frames], the text prompt is [Prompt].\n# Answer: [Rating] (Excellent, Good, Fair, Poor, Bad).",
  "# User: Suppose you are an expert in evaluating alignment between the text prompt and the AI-generated image/video. Begin by considering whether the overall concept of the prompt is captured in the image/video. Then, examine the specific details, such as the presence of key objects, their attributes, and relationships. Check if the visual content accurately reflects these aspects. Finally, give your alignment rating considering both overall and detailed accuracy. Your rating should be chosen from the following five categories: [Excellent, Good, Fair, Poor, and Bad]. For this image/video [Image/Frames], the text prompt is [Prompt].\n# Answer: [Rating] (Excellent, Good, Fair, Poor, Bad)."
];
const comparisonTemplates=[
  {
    "name": "Visual quality · Side-by-side",
    "text": "# User: There are two (images [Image1] [Image2])/(videos [Frames1] [Frames2]) generated from different generation Models. You need to determine which image/video has better visual quality (including distortions, structural abnormalities, and basic visual quality attributes)/(including temporal consistency, realism and plausibility, motion Quality, and visual quality attributes).\n# Answer: The First Image/Video or The Second Image/Video."
  },
  {
    "name": "Text alignment · Side-by-side",
    "text": "# User: There are two (images [Image1] [Image2])/(videos [Frames1] [Frames2]) generated from different generation Models, both created from the text prompt [Prompt]. Please compare the image/video-text alignment consistency between the two images/videos and the prompt. If the first image/video aligns better with the prompt, output “The First Image/Video”, otherwise, output “The Second Image/Video”.\n# Answer: The First Image/Video or The Second Image/Video."
  },
  {
    "name": "Single / multiple choice",
    "text": "# User: There are two (images [Image1] [Image2])/(videos [Frames1] [Frames2]) generated from different generation Models, both created from the text prompt [Prompt].Please answer the following single/multiple-choice question based on the comparison of the two images.\n-Question: question\n-Options: options\nPlease select (the most appropriate)/(all appropriate) option(s) and only output the option number(s).\n# Answer: [Option(s)]"
  },
  {
    "name": "Image quality · Side-by-side",
    "task": "image_quality",
    "text": "These are two images<image_1><image_2> generated from different T2I Models. You need to determine which image has better visual quality (including distortions, structural abnormalities and basic visual quality attributes). You should only answer with: The First Image or The Second Image.\nOutput only one of the following two exact phrases:\n--\"The First Image\"\n--\"The Second Image\"\nDo not include any explanation, reasoning, or extra words. Your entire response must consist of only one of the two phrases above.",
    "sbs": true
  },
  {
    "name": "Image quality · Single choice",
    "task": "image_quality",
    "text": "These are two images <image_0><image_1> generated from different T2I Models.\nPlease answer the following single-choice question based on the comparison of the two images.\n\nQuestion: {question}\n\nOptions:\n{options}\n\nPlease select the most appropriate option and only output the option number. Do not include any explanation, reasoning, or extra words."
  },
  {
    "name": "Image quality · Multiple choice",
    "task": "image_quality",
    "text": "These are two images <image_0><image_1> generated from different T2I Models.\nPlease answer the following multiple-choice question based on the comparison of the two images.\n\nQuestion: {question}\n\nOptions:\n{options}\n\nPlease select all appropriate options and only output the option numbers separated by commas (e.g., 0,1,3).Do not include any explanation, reasoning, or extra words."
  },
  {
    "name": "Image alignment · Side-by-side",
    "task": "image_alignment",
    "text": "Here are two AI-generated images (<image_1> and <image_2>), both created from the prompt: \"{prompt}\". Please compare the image-text alignment consistency between the two images and the prompt. If the first image aligns better with the prompt, output \"The First Image\"; otherwise, output \"The Second Image\".\nOutput only one of the following two exact phrases:\n--\"The First Image\"\n--\"The Second Image\"\nDo not include any explanation, reasoning, or extra words. Your entire response must consist of only one of the two phrases above.",
    "sbs": true
  },
  {
    "name": "Image alignment · Single choice",
    "task": "image_alignment",
    "text": "These are two images <image_0><image_1> generated by different T2I Models from the same prompt. The prompt is: \"{prompt}\"\nPlease answer the following single-choice question based on the comparison of the two images.\n\nQuestion: {question}\n\nOptions:\n{options}\n\nPlease select the most appropriate option and only output the option number. Do not include any explanation, reasoning, or extra words."
  },
  {
    "name": "Image alignment · Multiple choice",
    "task": "image_alignment",
    "text": "These are two images <image_0><image_1> generated by different T2I Models from the same prompt. The prompt is: \"{prompt}\"\nPlease answer the following multiple-choice question based on the comparison of the two images.\n\nQuestion: {question}\n\nOptions:\n{options}\n\nPlease select all appropriate options and only output the option numbers separated by commas (e.g., 0,1,3). Do not include any explanation, reasoning, or extra words."
  },
  {
    "name": "Video quality · Side-by-side",
    "task": "video_quality",
    "text": "These are two videos generated from different T2V Models. Each video is represented by 4 sampled frames(The first video<image_1><image_2><image_3><image_4> and The second video<image_5><image_6><image_7><image_8>). You need to determine which video has better overall quality, considering the following aspects: Temporal Consistency, Realism and Plausibility, Motion Quality, and Visual Quality Attributes (such as clarity, noise, lighting, and color). \nOutput only one of the following two exact phrases:\n--\"The First Video\"\n--\"The Second Video\"\nDo not include any explanation, reasoning, or extra words. Your entire response must consist of only one of the two phrases above.",
    "sbs": true
  },
  {
    "name": "Video quality · Single choice",
    "task": "video_quality",
    "text": "These are two videos (Each video is represented by 4 sampled frames: the first video<image_1><image_2><image_3><image_4> and the second video<image_5><image_6><image_7><image_8>) generated by different T2V models.\nPlease answer the following single-choice question based on the comparison of the two videos.\n\nQuestion: {question}\n\nOptions:\n{options}\n\nPlease select the most appropriate option and only output the option number. Do not include any explanation, reasoning, or extra words."
  },
  {
    "name": "Video quality · Multiple choice",
    "task": "video_quality",
    "text": "These are two videos (Each video is represented by 4 sampled frames: the first video<image_1><image_2><image_3><image_4> and the second video<image_5><image_6><image_7><image_8>) generated by different T2V models.\nPlease answer the following multiple-choice question based on the comparison of the two videos.\n\nQuestion: {question}\n\nOptions:\n{options}\n\nPlease select all appropriate options and only output the option numbers separated by commas (e.g., 0,1,3). Do not include any explanation, reasoning, or extra words."
  },
  {
    "name": "Video alignment · Side-by-side",
    "task": "video_alignment",
    "text": "These are two videos generated from different T2V Models.both created from the prompt: \"{prompt}\". Each video is represented by 4 sampled frames (The first video: <image_1> <image_2> <image_3> <image_4>, and The second video: <image_5> <image_6> <image_7> <image_8>).\nEvaluate which video has better overall quality based on these criteria: Temporal Consistency, Realism and Plausibility, Motion Quality, and Visual Quality Attributes (clarity, noise, lighting, and color).\nOutput only one of the following two exact phrases:\n--\"The First Video\"\n--\"The Second Video\"\nDo not include any explanation, reasoning, or extra words. Your entire response must consist of only one of the two phrases above.",
    "sbs": true
  },
  {
    "name": "Video alignment · Single choice",
    "task": "video_alignment",
    "text": "These are two videos (Each video is represented by 4 sampled frames: the first video<image_1><image_2><image_3><image_4> and the second video<image_5><image_6><image_7><image_8>) generated by different T2I Models from the same prompt. The prompt is: \"{prompt}\".\nPlease answer the following single-choice question based on the comparison of the two videos.\n\nQuestion: {question}\n\nOptions:\n{options}\n\nPlease select the most appropriate option and only output the option number. Do not include any explanation, reasoning, or extra words."
  },
  {
    "name": "Video alignment · Multiple choice",
    "task": "video_alignment",
    "text": "These are two videos (Each video is represented by 4 sampled frames: the first video<image_1><image_2><image_3><image_4> and the second video<image_5><image_6><image_7><image_8>) generated by different T2I Models from the same prompt. The prompt is: \"{prompt}\".\nPlease answer the following multiple-choice question based on the comparison of the two videos.\n\nQuestion: {question}\n\nOptions:\n{options}\n\nPlease select all appropriate options and only output the option numbers separated by commas (e.g., 0,1,3). Do not include any explanation, reasoning, or extra words."
  }
];
const variant=$('promptVariant');
for(const [label,items] of [['Paper · Training templates',comparisonTemplates.slice(0,3)],['GitHub · Evaluation templates',comparisonTemplates.slice(3)]]){
  const group=document.createElement('optgroup');
  group.label=zh?(label.startsWith('Paper')?'论文 · 训练模板':'GitHub · 评测模板'):label;
  for(const item of items)group.append(new Option(zh?item.name.replace('Visual quality','视觉质量').replace('Text alignment','文本一致性').replace('Single / multiple choice','单选 / 多选').replace('Image quality','图像质量').replace('Image alignment','图像一致性').replace('Video quality','视频质量').replace('Video alignment','视频一致性').replace('Side-by-side','并排比较').replace('Single choice','单选').replace('Multiple choice','多选'):item.name,String(comparisonTemplates.indexOf(item))));
  variant.append(group);
}
let promptTab=1;
variant.selectedIndex=saved.variant||0;
function renderPrompt(i){
  promptTab=i;
  variant.hidden=i!==2;
  const item=i===2?comparisonTemplates[variant.selectedIndex]:{text:prompts[i]};
  $('prompt').textContent=item.text;
}
variant.onchange=()=>renderPrompt(2);
tabs('prompts',saved.promptTab??1,renderPrompt);
const data=[[["ImageReward",0.7861,0.7625,0.9684,0.9649,0.2814,0.2526,0.1347,0.1508,0.4627,0.4761,0.5519,0.5412,0.1486,0.1932,0.1825,0.1706],["HPSv2",0.7903,0.7667,0.9695,0.9658,0.2867,0.2573,0.1375,0.1528,0.4758,0.4902,0.5668,0.5554,0.1534,0.1981,0.1872,0.1745],["Q-Align",0.1823,0.1841,0.1271,0.2069,0.5225,0.576,0.7925,0.7351,0.2586,0.2985,0.3127,0.4574,0.47,0.4531,0.6752,0.6308],["Q-Evaluator",0.8241,0.8176,0.9732,0.9705,0.7827,0.7943,0.9459,0.9396,0.6425,0.6368,0.7124,0.7059,0.7348,0.7286,0.7815,0.7742]],[["GPT-4o",84.2,90,92.6,53.6,59.6,78.6,74,56,70.2,85.8,92,59.7,65.4,83.2,47.2,61.5],["GPT-5",88.4,95.8,94,63.7,81.8,92.8,78.4,61.7,66,86.2,68.8,83.6,67.4,88.6,75,60.1],["Qwen2.5-VL-7B",65.4,70.6,63,45.7,49,75.6,46.3,46.5,63.8,78,70.2,52.8,50,71.8,36.8,56.1],["Q-Evaluator",76.4,84,97.2,82.9,87.8,90.4,94.8,88.7,74.2,81.8,97.4,84.5,74.6,81.8,89.8,82.7]]];
let task=0;
function table(k){
 task=k;$('level').hidden=!!k;
 const heads=k?(zh?['对称准确率','一致率','单选','多选']:['Symmetric','Consistency','Single choice','Multiple choice']):['SRCC','PLCC'];
 const start=1+4*$('slice').selectedIndex+(k?0:2*$('level').selectedIndex);
 const rows=data[k].map(r=>[r[0],...r.slice(start,start+heads.length)]);
 const ranks=heads.map((h,i)=>[...new Set(rows.map(row=>row[i+1]))].sort((a,b)=>b-a));
 $('caption').textContent=k?'Accuracy on Q-Eval-Rel. Higher is better.':'Correlation with human ratings on Q-Eval-Abs. Higher is better.';
 if(zh)$('caption').textContent=k?'Q-Eval-Rel 准确率，越高越好。':'Q-Eval-Abs 与人工评分的相关性，越高越好。';
 $('scores').innerHTML='<thead><tr><th>'+tr('Model','模型')+'</th>'+heads.map(h=>'<th>'+h+' ↑</th>').join('')+'</tr></thead><tbody>'+rows.map(([name,...values])=>'<tr class="'+(name==='Q-Evaluator'?'ours':'')+'"><td>'+name+'</td>'+values.map((v,i)=>{
 const tag=['b','u'][ranks[i].indexOf(v)]||'span';const ratio=Math.min(100,Math.abs(v)*(k?1:100));return '<td data-col="'+heads[i]+'" style="--ratio:'+ratio+'%"><'+tag+'>'+(k?v.toFixed(1)+'%':v.toFixed(4))+'</'+tag+'></td>';
 }).join('')+'</tr>').join('')+'</tbody>';
}
$('level').selectedIndex=saved.level||0;$('slice').selectedIndex=saved.slice||0;
tabs('tasks',saved.task||0,table);$('slice').onchange=$('level').onchange=()=>table(task);

root.querySelectorAll('[data-copy]').forEach(btn=>{
  const html=btn.innerHTML;
  btn.onclick=async()=>{
    const target=$(btn.dataset.copy);
    try{await navigator.clipboard.writeText(target.textContent);btn.textContent=tr('Copied ✓','已复制 ✓')}
    catch{
      const range=document.createRange();range.selectNodeContents(target);
      const sel=getSelection();sel.removeAllRanges();sel.addRange(range);
      btn.textContent=document.execCommand('copy')?tr('Copied ✓','已复制 ✓'):tr('Press Ctrl+C','按 Ctrl+C 复制');
    }
    if(!api.signal.aborted) timers.push(setTimeout(()=>btn.innerHTML=html,1800));
  };
});


const watch=new IntersectionObserver(entries=>{if(!entries[0].isIntersecting&&!api.signal.aborted)pauseAll()});
watch.observe($('experience'));
function pauseAll(){
  stop();
  root.querySelectorAll('video').forEach(v=>v.pause());
}
return {
  sync(){if(api.paused())pauseAll()},
  destroy(){
    watch.disconnect();
    root.__qeView={index,relative,sample,videoMode,clip,answers,wipe:wipe.value,task,promptTab,variant:variant.selectedIndex,level:$('level').selectedIndex,slice:$('slice').selectedIndex};
    pauseAll();
    timers.forEach(clearTimeout);
    pair=[];
    root.querySelectorAll('video').forEach(v=>{
      v.onerror=v.onloadedmetadata=null;
      v.removeAttribute('src');
      v.load();
    });
  }
};
}
