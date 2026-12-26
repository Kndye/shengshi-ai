'use strict';
((root,factory)=>{const api=factory(typeof module==='object'&&module.exports?require('./ml-selection-core.js'):root.MLSelectionCore);if(typeof module==='object'&&module.exports)module.exports=api;else root.MLResearchCore=api;})(typeof window==='undefined'?globalThis:window,K=>{
 const snapshot=value=>JSON.parse(JSON.stringify(value));
 const reference=snapshot(K.reference);
 function accuracy(correct,total){if(!Number.isInteger(correct)||!Number.isInteger(total)||total<=0||correct<0||correct>total)throw Error('正确条数和总条数需要是有效整数。');return correct/total;}
 const referenceSummary={source:'默认代码的示范结果，不是学生当前运行结果',seed:reference.seed,noise:reference.noise,development:reference.dev.length,test:reference.test.length,candidates:reference.candidates,bestK:reference.bestK,validation:K.average(reference.results.find(r=>r.k===reference.bestK).scores),testCorrect:reference.testCorrect};
 return{reference,referenceSummary,snapshot,accuracy};
});
