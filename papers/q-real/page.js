function mount(root, api) {
  const q = s => root.querySelector(s);
  const t = (en, zh) => api.lang === 'en' ? en : zh;
  const on = (el, type, fn) => el.addEventListener(type, fn, {signal: api.signal});
  function tabs(id, choose) {
    const buttons = [...q(id).querySelectorAll('button')];
    buttons.forEach((b,i) => on(b,'click',() => {
      buttons.forEach(item => item.setAttribute('aria-pressed', String(b === item)));
      choose(i);
    }));
  }
  // Illustrative softmax, separate from the paper's experimental results.
  const probability=[.05,.10,.25,.40,.20];
  const ratings=[t('Bad','差'),t('Poor','较差'),t('Fair','一般'),t('Good','好'),t('Excellent','优')];
  const weighted=probability.map((p,i)=>p*i/4);
  const score=weighted.reduce((a,b)=>a+b,0);
  q('#qrTotal').textContent=score.toFixed(2);
  function distribution(mode) {
    const data=mode?weighted:probability;
    q('.qrColumns').innerHTML=data.map((n,i)=>
      '<div><div class="qrCol"><i style="--h:'+n*215+'%"><b>'+
      (mode?n.toFixed(3):Math.round(100*n)+'%')+'</b></i></div><span>'+ratings[i]+
      '</span><small>× '+(i/4).toFixed(2)+'</small></div>').join('');
    q('.qrWork').textContent=mode?weighted.map(n=>+n.toFixed(3)).join(' + ')+' = '+score.toFixed(2):
      t('Good contributes 40% × 0.75 = 0.30','“好”这一档贡献 40% × 0.75 = 0.30');
  }
  tabs('#qrWeights',distribution);
  distribution(0);
  function example(i) {
    const photos=q('.qrPhoto').querySelectorAll('img');
    photos.forEach((img,j)=>img.hidden=i!==j);
    const responses=i?[
      t('Judges the portrait to look real.','认为这张合成人像看起来像真实拍摄。'),
      t('Recognizes the artificial appearance.','正确判断该人像缺乏真实照片的自然感。')
    ]:[
      t('Accepts the pose and misses the defect.','认为姿态自然，漏掉了局部异常。'),
      t('Flags fused fingers and abnormal eyes.','指出手指粘连和眼部异常。')
    ];
    q('#qrResponses').innerHTML=responses.map((s,j)=>'<div class="qrStep"><b>'+(j?'Qwen3-VL-8B · Q-Real':'GPT-4o')+'</b><p>'+s+'</p></div>').join('');
    q('#qrCaption').textContent=i?t('Naturalness · Responses paraphrased from Fig. 1','自然度 · 回答根据图 1 概述'):t('Distortion · Responses paraphrased from Fig. 1','失真 · 回答根据图 1 概述');
  }
  tabs('#qrCase',example);
  example(0);
  // Table 2. Each pair is [base, tuned], first naturalness, then distortion.
  const results=[
    [[[.848,.834],[.313,.548],[.435,.722],[.322,.483]],[[.848,.832],[.206,.523],[.341,.639],[.263,.385]]],
    [[[.888,.829],[.060,.527],[.230,.737],[.354,.499]],[[.878,.825],[.274,.481],[.413,.645],[.274,.391]]],
    [[[.875,.875],[.271,.596],[.409,.713],[.344,.482]],[[.829,.878],[.059,.548],[.230,.633],[.387,.394]]],
    [[[.730,.825],[.095,.491],[.390,.675],[.362,.441]],[[.763,.817],[.031,.448],[.255,.593],[.278,.366]]]
  ];
  const model=q('#qrModel');
  let axis=1;
  const rows=['IoU',t('Detection rate','检测率'),t('LLM score','LLM 评分'),'BERTScore'].map(label=>{
    const row=document.createElement('div');
    row.innerHTML='<div class="qrNumbers">'+label+'<span></span><b></b></div><div class="qrBar"><i></i></div><div class="qrBar"><i></i></div>';
    q('#qrBars').append(row);
    return row;
  });
  function chart() {
    const values=results[model.selectedIndex][axis];
    q('.qrChart').style.setProperty('--tint',axis?'var(--gold)':'var(--ice)');
    rows.forEach((row,i)=>{
      row.querySelectorAll('span,b').forEach((el,j)=>el.textContent=values[i][j].toFixed(3));
      row.querySelectorAll('i').forEach((el,j)=>el.style.width=values[i][j]*100+'%');
    });
    const [[a,b],[c,d]]=values;
    q('#qrGain').textContent='+'+((d-c)*100).toFixed(1);
    const pair=(c*100).toFixed(1)+'% → '+(d*100).toFixed(1)+'%';
    const overlap=a.toFixed(3)+' → '+b.toFixed(3);
    q('#qrFinding').textContent=t('Detection rate','检测率')+'　'+pair+'\nIoU　'+overlap;
  }
  tabs('#qrMetric', i=>{axis=1-i;chart()});
  on(model,'change',chart);chart();
  // Values in paper order, Tables 3 and 6.
  const comparisons=[
    ['CLIP-IQA',264,262,74,88,493],
    ['IPCE',631,636,74,57,495],
    ['Q-Align',651,644,572,558,556],
    ['Q-Eval-Score',690,693,587,582,601],
    ['Q-Real-Score',710,720,608,611,607]
  ];
  const ablations=[
    [t('No naturalness','去自然度'),700,694,570,598,558],
    [t('No distortion','去失真'),696,700,576,601,560],
    [t('No consistency','去一致性'),692,686,550,574,557],
    [t('Full model','完整模型'),710,720,608,611,607]
  ];
  function scoring(i) {
    const data=i?ablations:comparisons;
    const titles=['Q-Real','AGIQA-3K','ImageReward'];
    const cols=['SRCC','PLCC','SRCC','PLCC','Acc'];
    const header='<thead><tr><th rowspan="2">'+(i?t('Setting','设置'):t('Model','模型'))+'</th>'+titles.map((s,j)=>'<th colspan="'+(j<2?2:1)+'">'+s+'</th>').join('')+'</tr><tr>'+cols.map(s=>'<th scope="col">'+s+'</th>').join('')+'</tr></thead>';
    const body=data.map(([name,...values])=>'<tr><th scope="row">'+name+'</th>'+values.map(v=>'<td>'+(v/1000).toFixed(3)+'</td>').join('')+'</tr>').join('');
    q('#qrScoreTitle').textContent=i?t('Consistency matters most','训练与推理一致性最关键'):t('Local evidence improves scoring','局部证据改善整图评分');
    q('#qrTakeaway').textContent=i?t('Using different report sources at training and inference produces the largest drop in rank correlation.','训练和推理使用不同来源的报告时，排序相关性下降最多。'):t('Q-Real-Score leads on all five measures. On AGIQA-3K, rank correlation rises from 0.587 to 0.608 over Q-Eval-Score.','Q-Real-Score 在五项指标上均领先。在 AGIQA-3K 上，排序相关性从 Q-Eval-Score 的 0.587 提高到 0.608。');
    q('#qrRank').innerHTML=data.map(([name,,,v])=>'<div><span>'+name+'</span><b>'+(v/1000).toFixed(3)+'</b><div><i style="--v:'+v/10+'%"></i></div></div>').join('');
    const takeaway=i?t('Removing training–inference consistency gives the lowest score on all five measures in Table 6.','表 6 中，取消训练与推理一致性时，五个指标均降至最低。'):t('Table 3 uses the same training subset from Q-Eval-100K for all five models.','表 3 中五种方法使用相同的训练子集，图像均来自 Q-Eval-100K。');
    q('#qrScores').innerHTML='<table class="qrTable">'+header+'<tbody>'+body+'</tbody></table><p class="qrFinding">'+takeaway+'</p>';
  }
  tabs('#qrScoreTabs',scoring);
  scoring(0);
  const bib=q('#qrBib'),copy=q('#qrCopy');
  on(copy,'click',async()=>{
    try {
      await navigator.clipboard.writeText(bib.value);
      copy.textContent=t('BibTeX copied','已复制 BibTeX');
    } catch {
      bib.hidden=false;bib.focus();bib.select();
      copy.textContent=t('Select and copy below','请在下方手动复制');
    }
  });
}
