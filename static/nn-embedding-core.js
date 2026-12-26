'use strict';
((r,f)=>{const k=f();if(typeof module==='object'&&module.exports)module.exports=k;else r.NNEmbeddingCore=k;})(typeof window==='undefined'?globalThis:window,()=>{
 const snapshot=v=>JSON.parse(JSON.stringify(v)),words=['篮球','足球','图书','教室'],matrix=[[1,0],[.8,.6],[0,1],[-.6,.8]],gradient=[.2,-.1];
 function lookup(id){if(!Number.isInteger(id)||id<0||id>=words.length)throw Error('请选择词表中0～3的编号。');return{word:words[id],id,vector:[...matrix[id]],onehot:words.map((_,i)=>Number(i===id))};}
 function cosine(a,b){if(!Array.isArray(a)||!a.length||!Array.isArray(b)||a.length!==b.length||![...a,...b].every(Number.isFinite))throw Error('两个向量需要维数相同且各分量为有限数。');const products=a.map((x,i)=>x*b[i]),dot=products.reduce((s,v)=>s+v,0),normA=Math.hypot(...a),normB=Math.hypot(...b);if(normA===0||normB===0)return{defined:false,products,dot,normA,normB,value:null,degrees:null};const value=Math.max(-1,Math.min(1,dot/(normA*normB)));return{defined:true,products,dot,normA,normB,value,degrees:Math.acos(value)*180/Math.PI};}
 function update(alpha=.1){if(![0,.1,.5].includes(alpha))throw Error('请选择0、0.1或0.5的示例学习率。');return{alpha,word:words[0],old:[...matrix[0]],gradient:[...gradient],change:gradient.map(g=>-alpha*g),next:matrix[0].map((v,i)=>v-alpha*gradient[i]),note:'梯度为人为给定，未定义真实语料任务或训练；只更新篮球这一行'};}
 return{snapshot,words,matrix,gradient,lookup,cosine,update};
});
