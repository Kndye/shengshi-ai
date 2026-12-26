/* Small, inspectable forward passes for the manual weights lesson. */
(function(root,factory){
  'use strict';
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.ConnectionsCore=api;
})(typeof window!=='undefined'?window:globalThis,function(){
  'use strict';
  const inputs=[[0,0],[0,1],[1,0],[1,1]];
  function expected(challenge,x){
    if(!['and','or','xor'].includes(challenge))throw Error('未知实验');
    return challenge==='and'?Number(x[0]===1&&x[1]===1):challenge==='or'?Number(x[0]===1||x[1]===1):Number(x[0]!==x[1]);
  }
  function activate(z,kind){
    if(!Number.isFinite(z))throw Error('参数必须是有限数字');
    if(kind==='step')return z>=0?1:0;
    if(kind==='sigmoid')return z>=0?1/(1+Math.exp(-z)):Math.exp(z)/(1+Math.exp(z));
    if(kind==='linear')return z;
    throw Error('未知激活函数');
  }
  function create(challenge='and',hidden=challenge==='xor'){
    expected(challenge,[0,0]);
    return {challenge,hidden:Boolean(hidden),activation:'step',nonlinear:true,
      weights:hidden?[[[1,1],[1,1]],[[1,1]]]:[[[1,1]]],
      biases:hidden?[[-.5,-.5],[0]]:[[-2.5]]};
  }
  function preset(challenge='and',activation='step'){
    const state=create(challenge);
    // Larger margins preserve the truth table when sigmoid replaces the step.
    const k=activation==='sigmoid'?4:1;
    if(challenge==='xor'){
      state.weights=[[[k,k],[k,k]],[[k,-2*k]]];state.biases=[[-.5*k,-1.5*k],[-.5*k]];
    }else state.biases=[[challenge==='and'?-1.5:-.5]];
    state.activation=activation;
    return state;
  }
  function evaluate(state,x){
    if(!Array.isArray(x)||x.length!==2||!x.every(v=>v===0||v===1))throw Error('输入应为两个开关值');
    if(state.weights.length!==(state.hidden?2:1)||state.biases.length!==state.weights.length)throw Error('网络结构不匹配');
    let values=x.slice();const layers=[];
    for(let l=0;l<state.weights.length;l++){
      const kind=l<state.weights.length-1&&!state.nonlinear?'linear':state.activation;
      if(state.weights[l].length!==(l===0&&state.hidden?2:1)||state.biases[l].length!==state.weights[l].length)throw Error('神经元数量不匹配');
      const nodes=state.weights[l].map((weights,j)=>{
        if(weights.length!==values.length||!weights.every(Number.isFinite)||!Number.isFinite(state.biases[l][j]))throw Error('连接参数无效');
        const products=values.map((v,i)=>v*weights[i]),sum=products.reduce((a,b)=>a+b,0),bias=state.biases[l][j],z=sum+bias;
        return {inputs:values.slice(),weights:weights.slice(),products,sum,bias,z,activation:kind,value:activate(z,kind)};
      });
      layers.push(nodes);values=nodes.map(node=>node.value);
    }
    const value=values[0];return {layers,value,predicted:Number(value>=.5),expected:expected(state.challenge,x)};
  }
  function truthTable(state){return inputs.map(x=>({inputs:x.slice(),...evaluate(state,x)}));}
  return {create,preset,evaluate,truthTable,activate,expected};
});
