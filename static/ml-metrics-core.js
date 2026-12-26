'use strict';
((root,factory)=>{const value=factory();if(typeof module==='object'&&module.exports)module.exports=value;else root.MLMetricsCore=value;})(typeof window==='undefined'?globalThis:window,()=>{
 const adIds=[3,12,24,31,45,53,64,72,86,97],adScores=[.95,.9,.85,.8,.75,.7,.65,.55,.4,.2];
 const adTexts=['限时优惠，立即购买学习礼包','会员大促，充值送礼品','品牌运动鞋今日特价','精选零食满额包邮','付费课程促销，扫码咨询','商城文具折扣活动','订购套装享赠品','新品耳机推广，点击购买','周末商场服装促销','付费游戏礼包销售'];
 const notices=['图书馆周三提供免费借阅服务','请值日生放学后检查教室门窗','本周五社团活动在操场举行','校园义卖所得将捐给公益项目','请按时归还体育器材','科技节报名于明天截止','请带好水杯参加校园劳动','午休时请保持走廊安静','明天音乐课调整到第二节','校报征集校园摄影作品'];
 const noticeScores=[.9,.8,.6,.5,.4,.35,.3,.25,.2,.15];let ni=0;
 const rows=Object.freeze(Array.from({length:100},(_,i)=>{const id=i+1,a=adIds.indexOf(id);if(a>=0)return Object.freeze({id,y:1,p:adScores[a],text:adTexts[a]});const j=ni++;return Object.freeze({id,y:0,p:j<10?noticeScores[j]:Number((.02+((j-10)%13)*.01).toFixed(2)),text:notices[j%notices.length]+'（记录'+id+'）'});}));
 const thresholds=Object.freeze([.3,.5,.7,.9,1]);
 const groups=Object.freeze([{key:'tp',label:'正确拦截',short:'TP',truth:1,prediction:1},{key:'fn',label:'漏拦广告',short:'FN',truth:1,prediction:0},{key:'fp',label:'误拦通知',short:'FP',truth:0,prediction:1},{key:'tn',label:'正确放行',short:'TN',truth:0,prediction:0}].map(Object.freeze));
 const ratio=(n,d)=>d===0?null:n/d;
 function evaluate(threshold=.5,records=rows,allPass=false){if(!Number.isFinite(threshold)||threshold<0||threshold>1)throw Error('门槛需在0到1之间。');if(!Array.isArray(records)||!records.length)throw Error('需要至少一条消息。');const counts={tp:0,fn:0,fp:0,tn:0},details=records.map(r=>{if(![0,1].includes(r.y)||!Number.isFinite(r.p)||r.p<0||r.p>1)throw Error('标签应为0或1，概率需在0到1之间。');const prediction=allPass?0:Number(r.p>=threshold),group=r.y?(prediction?'tp':'fn'):(prediction?'fp':'tn');counts[group]++;return {...r,prediction,group};});const {tp,fn,fp,tn}=counts,n=records.length;return {threshold,allPass,n,...counts,accuracy:ratio(tp+tn,n),precision:ratio(tp,tp+fp),recall:ratio(tp,tp+fn),f1:ratio(2*tp,2*tp+fp+fn),rows:details};}
 function parts(metric,r){if(metric==='accuracy')return {numerator:r.tp+r.tn,denominator:r.n,top:['tp','tn'],bottom:['tp','fn','fp','tn'],denominatorKey:'all',formula:'判断正确÷全部消息',reason:'正确拦截与正确放行都算判断正确。'};if(metric==='precision')return {numerator:r.tp,denominator:r.tp+r.fp,top:['tp'],bottom:['tp','fp'],denominatorKey:'blocked',formula:'真广告÷被拦消息',reason:'只看被拦下来的消息，其中有真广告，也有误拦通知。'};if(metric==='recall')return {numerator:r.tp,denominator:r.tp+r.fn,top:['tp'],bottom:['tp','fn'],denominatorKey:'ads',formula:'成功拦截广告÷全部真实广告',reason:'只看真实广告，成功拦下和漏掉的都要放进分母。'};throw Error('未知指标。');}
 const snapshot=v=>JSON.parse(JSON.stringify(v));
 return {rows,thresholds,groups,ratio,evaluate,parts,snapshot};
});
