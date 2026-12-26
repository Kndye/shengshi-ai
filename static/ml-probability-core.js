'use strict';
((root,factory)=>{const value=factory();if(typeof module==='object'&&module.exports)module.exports=value;else root.MLProbabilityCore=value;})(typeof window==='undefined'?globalThis:window,()=>{
 const adFree=['免费试用新品，点击了解优惠','免费领取体验券，限时促销','免费赠送小样，欢迎选购','免费开通体验，升级享优惠','免费抽奖，购物满额参加','免费送货，新品优惠中','免费领取折扣礼包','免费体验课程，报名享优惠'];
 const adOther=['新品促销，第二件半价','限时优惠，欢迎选购'];
 const noticeFree=['图书馆免费借阅规则已更新','学校周五开放免费科普讲座','社区免费义诊活动通知','校园免费饮水点位置公告','校内免费体育体验活动通知','博物馆免费参观预约通知'];
 const noticeOther=['明天上午举行升旗仪式','本周社团活动时间调整','图书馆周末开放时间通知','请按时提交实验报告','校园运动会报名开始','教室设备检查安排','周三开展消防演练','合唱团排练地点调整','学生会会议通知','本周值日安排已发布','校车发车时间通知','食堂就餐时间调整','校园读书节活动通知','请领取新学期课表','科学节作品征集通知','下周体检安排','周五班会主题公布','音乐教室开放预约','实验室使用须知','请及时归还图书','美术作品展时间通知','篮球赛赛程已发布','校园道路临时通行提醒','校服领取地点通知'];
 const rows=Object.freeze([...adFree.map(text=>({ad:true,free:true,text})),...adOther.map(text=>({ad:true,free:false,text})),...noticeFree.map(text=>({ad:false,free:true,text})),...noticeOther.map(text=>({ad:false,free:false,text}))].map((r,i)=>Object.freeze({id:i+1,...r})));
 function fraction(numerator,denominator){if(!Number.isFinite(numerator)||!Number.isFinite(denominator)||numerator<0||denominator<0||numerator>denominator)throw Error('请检查计数。');return denominator===0?null:numerator/denominator;}
 function subset(mode){if(!['prior','free-in-ad','ad-in-free'].includes(mode))throw Error('比例模式无效。');const denominator=mode==='free-in-ad'?rows.filter(r=>r.ad):mode==='ad-in-free'?rows.filter(r=>r.free):rows;const numerator=denominator.filter(r=>mode==='free-in-ad'?r.free:r.ad);return {mode,denominator:denominator.map(r=>r.id),numerator:numerator.map(r=>r.id),value:fraction(numerator.length,denominator.length)};}
 function update(prior,adRate,noticeRate){for(const n of [prior,adRate,noticeRate])if(!Number.isFinite(n)||n<0||n>1)throw Error('概率请填写0到1之间的数。');const adJoint=prior*adRate,noticeJoint=(1-prior)*noticeRate,total=adJoint+noticeJoint;return {prior,adRate,noticeRate,adJoint,noticeJoint,total,posterior:total===0?null:adJoint/total};}
 function source(ads=25){if(!Number.isInteger(ads)||ads<5||ads>95||ads%5)throw Error('广告数量请选择5到95之间、5的倍数。');const notices=100-ads,adFree=ads*.8,noticeFree=notices*.2;return {ads,notices,adFree:Math.round(adFree),noticeFree:Math.round(noticeFree),...update(ads/100,.8,.2)};}
 const snapshot=v=>JSON.parse(JSON.stringify(v));
 return {rows,fraction,subset,update,source,snapshot};
});
