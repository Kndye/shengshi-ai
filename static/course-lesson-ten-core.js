(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CourseTenCore=api;})(typeof window!=='undefined'?window:globalThis,function(){
 'use strict';
 const copy=x=>JSON.parse(JSON.stringify(x)),rule='四句，每句五个汉字，标点不计；只检查句数和字数，不代表完整格律合格。';
 function check(raw){const lines=String(raw).split(/[，。！？；,!?;\n\r]+/u).map(x=>x.trim()).filter(Boolean);return{lines:lines.map(text=>({text,chars:Array.from(text),count:(text.match(/[一-鿿]/gu)||[]).length,passed:/^[一-鿿]{5}$/u.test(text)})),passed:lines.length===4&&lines.every(x=>/^[一-鿿]{5}$/u.test(x)),repeated:new Set(lines).size<lines.length};}
 function softmax(scores,temperature=1){if(!scores.length||scores.some(s=>!Number.isFinite(s))||!Number.isFinite(temperature)||temperature<=0)throw Error('示例参数无效');const m=Math.max(...scores),exp=scores.map(s=>Math.exp((s-m)/temperature)),total=exp.reduce((a,b)=>a+b,0);return exp.map(e=>e/total);}
 function candidates(history){if(history.length===0)return['树叶','操场','屋檐'];if(history.length===1)return{树叶:['滴着水','轻轻摇','闪着光'],操场:['映着云','泛着光','留着水'],屋檐:['挂水珠','滴着雨','映晨光']}[history[0].text];return['。','，微风轻拂。','，同学走过。'];}
 function options(history,temperature){const texts=candidates(history)||[],scores=[2,1,0],p=softmax(scores,temperature);return texts.map((text,i)=>({text,score:scores[i],p:p[i]}));}
 function sample(options,u){if(!Number.isFinite(u)||u<0||u>=1)throw Error('抽样值须在0到1之间');let acc=0;for(let i=0;i<options.length;i++){acc+=options[i].p;if(u<acc)return i;}return options.length-1;}
 function ready(brief){return['theme','scene','mood','audience'].every(k=>typeof brief[k]==='string'&&brief[k].trim());}
 function fresh(){return{step:0,name:'',brief:{theme:'',scene:'',mood:'',audience:''},confirmed:null,guess:'',guessReason:'',comparison:'',records:[],serial:0,selected:'',line:0,instruction:'',issue:'',manual:'',manualReason:'',base:'',revisionReview:{solved:'',introduced:'',choice:'',reason:''},demo:{temperature:1,guess:'',revealed:false,history:[],last:null},final:{chosen:'',request:'',problem:'',change:'',reason:'',remaining:''},quiz:[null,null],submitted:false,details:{}};}
 return{copy,rule,check,softmax,candidates,options,sample,ready,fresh};
});
