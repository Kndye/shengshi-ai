'use strict';
// Bernoulli naive Bayes: every selected feature contributes its presence OR absence.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BayesCore=api;})(typeof window!=='undefined'?window:this,()=>{
  const FEATURES=Object.freeze([
    {id:'free',name:'免费',test:s=>s.includes('免费')},
    {id:'link',name:'链接',test:s=>/(?:https?:\/\/|www\.)\S+/i.test(s)},
    {id:'discount',name:'优惠',test:s=>s.includes('优惠')},
    {id:'lecture',name:'讲座',test:s=>s.includes('讲座')},
    {id:'free_copy',name:'免费（重复记录）',test:s=>s.includes('免费')}
  ].map(Object.freeze));
  const labelName=i=>['校园通知','广告推广'][i];
  function features(ids){
    if(!Array.isArray(ids)||ids.length<1||ids.length>8||new Set(ids).size!==ids.length)throw Error('请选择不同的线索。');
    return ids.map(id=>{const f=FEATURES.find(f=>f.id===id);if(!f)throw Error('线索不存在。');return f;});
  }
  function text(value){if(typeof value!=='string'||!value.trim()||value.length>500)throw Error('每条消息需要1～500个字符。');return value.trim();}
  function observations(value,ids){const s=text(value);return features(ids).map(f=>f.test(s));}
  function fit(rows,ids=['free','link'],alpha=0){
    const fs=features(ids);if(!Number.isFinite(alpha)||alpha<0||alpha>10)throw Error('平滑参数需要在0～10之间。');
    if(!Array.isArray(rows)||rows.length<2||rows.length>120)throw Error('样本总数需要在2～120条之间。');
    const owned=rows.map(r=>{if(!r||![0,1].includes(r.label))throw Error('每条样本都需要正确类别。');return {text:text(r.text),label:r.label};});
    const classes=[0,1].map(label=>{
      const samples=owned.filter(r=>r.label===label),n=samples.length;if(!n)throw Error('两个类别都需要样本。');
      return {label,n,prior:n/owned.length,counts:fs.map(f=>samples.filter(r=>f.test(r.text)).length)};
    });
    return {rows:owned,ids:[...ids],alpha,classes};
  }
  function predict(model,value,count=model.ids.length){
    const obs=observations(value,model.ids);
    if(!Number.isInteger(count)||count<0||count>obs.length)throw Error('线索数量无效。');
    const classes=model.classes.map(c=>{
      const factors=model.ids.slice(0,count).map((id,i)=>{
        const matches=obs[i]?c.counts[i]:c.n-c.counts[i],numerator=matches+model.alpha,denominator=c.n+2*model.alpha;
        return {id,present:obs[i],matches,n:c.n,numerator,denominator,p:numerator/denominator};
      });
      const logScore=Math.log(c.prior)+factors.reduce((sum,f)=>sum+(f.p===0?-Infinity:Math.log(f.p)),0);
      return {...c,factors,logScore,score:Math.exp(logScore)};
    });
    const largest=Math.max(...classes.map(c=>c.logScore));
    if(largest===-Infinity)return {classes,observed:obs,probabilities:null,label:null,tie:false,impossible:true};
    const scaled=classes.map(c=>Math.exp(c.logScore-largest)),sum=scaled[0]+scaled[1],probabilities=scaled.map(v=>v/sum),tie=Math.abs(probabilities[0]-probabilities[1])<1e-12;
    return {classes,observed:obs,probabilities,label:tie?null:probabilities[1]>probabilities[0]?1:0,tie,impossible:false};
  }
  function evidence(model,label,id,present){
    if(![0,1].includes(label)||typeof present!=='boolean'||!model.ids.includes(id))throw Error('请选择模型中有效的类别与线索。');
    const f=features([id])[0];return model.rows.filter(r=>r.label===label&&f.test(r.text)===present).map(r=>({...r}));
  }
  function dataset(){
    const notice=[
      '学校开设免费科普讲座，详情 https://school.example/lecture 。',
      '明天下午有免费阅读活动，请到图书馆集合。',
      '周五的科学讲座地点见 https://school.example/science 。',
      '运动会时间表已发布，请查阅 https://school.example/sport 。',
      '明天请带好美术课的画笔。','本周三班会讨论校园环保。','周四午休后进行消防演练。',
      '图书馆今天下午正常开放。','请同学们按时提交观察日记。','下周一在操场举行升旗仪式。'
    ];
    const ads=[
      '免费领取学习礼包，购买优惠见 https://shop.example/gift 。',
      '免费试用新产品，优惠入口 https://shop.example/trial 。',
      '免费送体验券，立即领取 https://shop.example/coupon 。',
      '免费获取会员体验，优惠详情 https://shop.example/member 。',
      '免费参与抽奖，活动入口 https://shop.example/draw 。',
      '免费领课程试听，报名 https://shop.example/course 。',
      '今天到店免费领取赠品。','免费体验新品，限时优惠。',
      '限时优惠商品，购买链接 https://shop.example/sale 。','本店新品上架，欢迎选购。'
    ];
    return [...notice.map(s=>({text:s,label:0})),...ads.map(s=>({text:s,label:1}))];
  }
  function zeroDataset(){return dataset().map(r=>({...r,text:r.label===0?r.text.replaceAll('免费','开放'):r.text}));}
  function bag(notice,ads){
    if(![notice,ads].every(n=>Number.isInteger(n)&&n>=2&&n<=10))throw Error('每个样本箱可放2～10条消息。');
    const d=dataset();return [...d.filter(r=>r.label===0).slice(0,notice),...d.filter(r=>r.label===1).slice(0,ads)];
  }
  function parseLines(notice,ads){
    const rows=[];for(const [label,value]of [notice,ads].entries()){
      if(typeof value!=='string')throw Error('请输入训练消息。');
      const lines=value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
      if(lines.length<2||lines.length>60)throw Error(`${labelName(label)}需要2～60条消息，每行一条。`);
      for(const line of lines)rows.push({text:text(line),label});
    }return rows;
  }
  return {FEATURES,labelName,observations,fit,predict,evidence,dataset,zeroDataset,bag,parseLines};
});
