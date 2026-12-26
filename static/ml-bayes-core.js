'use strict';
((root,factory)=>{const value=factory();if(typeof module==='object'&&module.exports)module.exports=value;else root.MLBayesCore=value;})(typeof window==='undefined'?globalThis:window,()=>{
 const words=Object.freeze(['免费','优惠','会议']),alphas=Object.freeze([0,.5,1,2]),name=c=>['校园通知','广告推广'][c];
 const train=Object.freeze([
  ['免费领取新品，限时优惠',1],['免费体验会员，购物享优惠',1],['免费试用课程，报名有优惠',1],['免费赠送小样，新品优惠中',1],['免费到店体验新产品',1],['免费领取购物礼包',1],['本店优惠活动开始了',1],['新品上架，欢迎选购',1],
  ['明天有免费科普活动',0],['校园免费饮水点位置已更新',0],['图书馆免费借阅规则已发布',0],['周三召开班级会议',0],['学生会会议时间调整',0],['请带笔记本参加会议',0],['校园安全会议安排已发布',0],['志愿者会议地点改到二楼',0],['明天举行升旗仪式',0],['周五社团活动暂停一次',0],['请按时提交实验报告',0],['下周开展消防演练',0]
 ].map(([text,label],i)=>Object.freeze({id:i+1,text,label})));
 const valid=Object.freeze([
  ['今天免费送体验券，购买有优惠',1],['免费试用新款设备',1],['新品优惠，欢迎到店',1],['免费报名优惠讲座',1],['新品发布，马上选购',1],['免费参加优惠说明会议，了解会员价格',1],
  ['免费开放科学教室',0],['下午举行家委会会议',0],['请参加免费科普活动的筹备会议',0],['校车发车时间调整',0],['会议讨论校园商店优惠方案',0],['本周体育课地点调整',0]
 ].map(([text,label],i)=>Object.freeze({id:i+101,text,label})));
 const examples=Object.freeze(['免费体验，限时优惠','明天召开会议','免费参加科学活动','免费参与优惠说明会议']);
 function encode(text){if(typeof text!=='string'||!text.trim()||text.length>300)throw Error('请输入1～300字的消息。');return words.map(w=>Number(text.includes(w)));}
 function fit(alpha=1,rows=train){if(!Number.isFinite(alpha)||alpha<0||alpha>10||!Array.isArray(rows)||!rows.length||rows.some(r=>![0,1].includes(r.label)))throw Error('平滑强度或训练记录无效。');rows.forEach(r=>encode(r.text));const classes=[0,1].map(label=>{const part=rows.filter(r=>r.label===label),n=part.length;if(!n)throw Error('两类都需要训练记录。');const counts=words.map((w,i)=>part.reduce((s,r)=>s+encode(r.text)[i],0));return{label,n,prior:n/rows.length,counts,probability:counts.map(c=>(c+alpha)/(n+2*alpha))};});return{alpha,n:rows.length,classes};}
 function predict(model,text,steps=3){if(!Number.isInteger(steps)||steps<0||steps>3)throw Error('线索数量需为0～3。');const observed=encode(text),classes=model.classes.map(c=>{const factors=observed.slice(0,steps).map((v,i)=>{const count=v?c.counts[i]:c.n-c.counts[i],numerator=count+model.alpha,denominator=c.n+2*model.alpha;return{word:words[i],present:!!v,count,numerator,denominator,p:numerator/denominator};});return{label:c.label,prior:c.prior,factors,score:factors.reduce((s,q)=>s*q.p,c.prior)};}),total=classes.reduce((s,c)=>s+c.score,0),probabilities=total===0?null:classes.map(c=>c.score/total);return{observed,classes,total,probabilities,label:probabilities?(probabilities[1]>probabilities[0]?1:0):null,tie:probabilities?Math.abs(probabilities[0]-probabilities[1])<1e-12:false};}
 function evaluate(model,rows=train){if(!rows.length)throw Error('没有可评价的记录。');const details=rows.map(r=>({...r,prediction:predict(model,r.text).label})),correct=details.filter(r=>r.prediction===r.label).length,unresolved=details.filter(r=>r.prediction===null).length;return{n:rows.length,correct,unresolved,accuracy:correct/rows.length,rows:details};}
 const snapshot=v=>JSON.parse(JSON.stringify(v));return{words,alphas,name,train,valid,examples,encode,fit,predict,evaluate,snapshot};
});
