'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.NNRNNContent=c;})(typeof window==='undefined'?globalThis:window,()=> ({
 "number": 13,
 "title": "循环网络怎样记住前面的消息？",
 "series": "神经网络与生成",
 "chapters": [
  {
   "short": "顺序改变结果",
   "title": "同样的消息，为什么顺序不同，结果不同？",
   "duration": "7分钟",
   "html": "<p class=\"ml-lead\">图片可以一次交给网络；分拣器的指令却是一条接一条到来。当前该用哪个出口，可能取决于前面收到过什么。</p><p>校园快递分拣器只有三种消息：<b>切到左出口、切到右出口、保持设置</b>。它们是在设置出口，不是让机器人向左或向右走一步。“保持设置”表示沿用最近一次方向设置。</p><div id=\"nnr13OrderVisual\"></div><p>两组消息都有一次左、一次右、一次保持。仅统计出现次数，两组看起来一样；按顺序执行，最近一次方向设置却不同。<b>要处理这个任务，必须区分先后顺序。</b></p><p>循环神经网络（RNN）用一个不断更新的“隐藏状态”传递过去的信息。本课先用<b>一个记忆数</b>看清前向计算：它是数学模型里的中间数值，不是把整段指令原样存下来。</p>"
  },
  {
   "short": "算一次记忆",
   "title": "一步记忆，究竟怎样更新？",
   "duration": "10分钟",
   "html": "<p class=\"ml-lead\">每收到一条消息，就把新消息和旧记忆一起计算，得到新记忆。最初还没有读过消息，约定初始记忆h₀=0。</p><table class=\"ml-table\"><thead><tr><th>消息</th><th>输入编码xₜ</th><th>含义</th></tr></thead><tbody><tr><th>切到左出口</th><td>−1</td><td>新的左出口设置</td></tr><tr><th>切到右出口</th><td>1</td><td>新的右出口设置</td></tr><tr><th>保持设置</th><td>0</td><td>没有新的方向设置，沿用之前设置</td></tr></tbody></table><p>这里每条消息只输入<b>一个数</b>。0是一种明确消息，不是清空记忆。这个编码由人为约定，左右用相反数方便本例计算；一般类别或词语还可以用独热编码、词向量，并不都适合这样编码。</p><div class=\"ml-math\" data-tex=\"z_t=w_xx_t+w_hh_{t-1}+b,\\qquad h_t=\\tanh(z_t)\"></div><p>t是消息序号：xₜ是当前消息，hₜ₋₁是前一步记忆，hₜ是本步新记忆。wₓ决定新消息怎样参与，wₕ决定旧记忆怎样参与，b是隐藏偏置。与普通神经元相比，多了一路来自上一步的输入。</p><p>本课参数<b>人为设置，没有训练</b>：wₓ=1、wₕ=0.8、b=0。先把右出口消息x₁=1代入：</p><div class=\"ml-math\" data-tex=\"h_1=\\tanh(1\\times1+0.8\\times0+0)=\\tanh(1)\\approx0.761594\"></div><p>接着收到保持设置x₂=0：</p><div class=\"ml-math\" data-tex=\"h_2=\\tanh(1\\times0+0.8\\times0.761594+0)=\\tanh(0.609275)\\approx0.543617\"></div><div id=\"nnr13UpdateVisual\"></div><p>第二步虽然输入为0，但旧记忆仍参加计算，所以新记忆不一定为0。<b>保持的是任务中的出口设置，不是要求记忆数保持原值。</b>本例经过一次“保持”，记忆仍为正，但数值从约0.762变为约0.544。</p><details class=\"nnr13-derivation\"><summary>展开看看：tanh是什么，为什么不直接用加权和？</summary><div class=\"ml-math\" data-tex=\"\\tanh(z)=\\frac{e^z-e^{-z}}{e^z+e^{-z}}=\\frac{e^{2z}-1}{e^{2z}+1}\"></div><p>e约为2.718。分子分母同乘eᶻ，就得到右边写法。tanh(0)=0，正数输入得到正数，负数输入得到负数，有限输入的输出在−1和1之间。本例tanh(1)=(e²−1)/(e²+1)≈(7.389−1)/(7.389+1)≈0.761594。</p><p>它引入非线性，也把记忆数限制在一个范围内。记忆不等于简单累加，更不是概率。实际网络可以用其他状态更新方式，本课只研究最基本的一种。</p></details>"
  },
  {
   "short": "沿时间传记忆",
   "title": "展开时间，看看记忆怎样传下去",
   "duration": "11分钟",
   "html": "<p class=\"ml-lead\">把同一个计算单元沿时间画开，就能看到旧记忆怎样变成新记忆，并继续传到下一步。展开的是计算过程，不是在复制三套参数。</p><p><b>先选消息顺序，再点“计算下一小步”。</b>每条消息分四个观察阶段：读入消息→接收旧记忆→加权求和→生成新记忆。只有当前消息算完，新记忆才会传给下一步。点已完成的时间卡片，可以回查完整算式。</p><div id=\"nnr13TimeVisual\"></div><p>每一步都使用同一组wₓ=1、wₕ=0.8、b=0。消息变多，计算次数会增加，<b>参数不会每一步增加一份</b>。新的一组独立消息从h₀=0重新开始，本课不会把上一组的最终记忆误当成下一组的初始值。</p><details class=\"nnr13-derivation\"><summary>把旧记忆这条连接去掉，会怎样？</summary><p>若保持其他参数，只令wₕ=0，那么hₜ=tanh(xₜ)。最后一条消息同样是“保持设置”时，h₃=tanh(0)=0，两组顺序就得到同一个最终记忆，无法区分之前选择的方向。上面的对照按钮可以计算这个例子。这里是在改模型结构中的一条权重，不是在训练。</p></details><details class=\"nnr13-derivation\"><summary>真实网络为什么通常用一组记忆数？</summary><p>本课只用一个隐藏数，方便逐项手算。真实RNN常用一个向量hₜ：许多记忆数共同表示历史，权重也相应变成矩阵。更新仍然是“新输入加上旧状态，经激活得到新状态”，但单个分量未必能对应一个人能命名的含义。</p></details>"
  },
  {
   "short": "从记忆到判断",
   "title": "有了记忆，怎样作出判断？",
   "duration": "9分钟",
   "html": "<p class=\"ml-lead\">隐藏状态先表示历史，再由输出层读它。记忆值与类别概率是两个不同的数。</p><div class=\"ml-math\" data-tex=\"s=w_oh_T+c,\\qquad p(\\text{右出口})=\\sigma(s)=\\frac1{1+e^{-s}},\\qquad p(\\text{左出口})=1-p(\\text{右出口})\"></div><p>T是整组消息的长度；本课输出权重wₒ=2、输出偏置c=0。最终记忆先乘2得到分数，再经过Sigmoid变成右出口概率。本课只在读完整组消息后作一次最终判断。</p><div id=\"nnr13OutputVisual\"></div><p>默认“左→右→保持”最终h₃≈0.289104、分数≈0.578207，右出口概率≈64.07%；换成“右→左→保持”，最终记忆相反，右出口概率≈35.93%。<b>概率是当前人为参数的输出，不是已经测出的正确率。</b>页面会把任务规则要求的出口与模型输出分别标注。</p><p>正负号对应左右是本例编码与参数共同形成的结果，不能推广为所有RNN的记忆正数都代表右。输入全是“保持设置”时，任务没有给出方向，模型h=0、两类概率各50%；不能据此说它知道应该用哪个出口。</p><table class=\"ml-table\"><thead><tr><th>参数</th><th>本课值</th><th>作用</th></tr></thead><tbody><tr><th>wₓ</th><td>1</td><td>新输入权重</td></tr><tr><th>wₕ</th><td>0.8</td><td>旧记忆权重</td></tr><tr><th>b</th><td>0</td><td>隐藏偏置</td></tr><tr><th>wₒ</th><td>2</td><td>输出权重</td></tr><tr><th>c</th><td>0</td><td>输出偏置</td></tr></tbody></table><p>一共<b>5个参数</b>，其中两个偏置当前为0也算参数。x、h、分数和概率是输入或计算结果，不是每步新增的参数。这课不训练；记忆隔得更久会怎样，下一课再研究。</p>"
  },
  {
   "short": "短代码与解释",
   "title": "用短代码核对，再自己解释",
   "duration": "8分钟",
   "html": "<p class=\"ml-lead\">三格短Python共21行，无额外辅助函数：准备消息和参数→逐条更新记忆→交换前两条消息比较。每次处理独立序列都把h重置为0；循环里的h就是上次算出的记忆。</p><div id=\"nnr13PythonControls\"></div><div data-nnr13-code-slot=\"data\"></div><div data-nnr13-code-slot=\"memory\"></div><div data-nnr13-code-slot=\"compare\"></div><p>编码字典把消息转成数；for循环按列表顺序读取；math.tanh与math.exp使用完整精度计算，round只影响打印。代码默认不训练任何参数。你可以把wₕ改成0，再重新运行后两格，观察不接旧记忆时的结果。</p><p>配图和Python分别计算。改配图不改代码，改代码也不改配图。本地运行资源随网站和便携版提供，客户端无需安装Python，也无需先运行前面的课。</p><div id=\"nnr13Reflection\"></div><section class=\"ml-finish\"><h3>带走讲义和你的回答</h3><p>三题请独立作答，先保存再下载TXT交给老师。TXT只含身份、题目和已保存回答；Notebook包含完整讲义公式、代码实际输出、消息顺序和动画快照。菜单往返保留，刷新清空，请及时下载。</p><div class=\"course-actions\"><button type=\"button\" class=\"course-button primary\" data-nnr13-action=\"download\">下载本课Notebook .ipynb</button><button type=\"button\" class=\"course-button secondary\" data-nnr13-action=\"notes-download\">下载学习记录 .txt</button></div></section>"
  }
 ],
 "cells": [
  {
   "id": "data",
   "chapter": 4,
   "title": "① 准备消息、编码和五个参数",
   "requires": [],
   "task": "先保持默认顺序，核对“保持设置”编码为0。",
   "explain": "全部参数人为设定；初始记忆不跨独立序列沿用。",
   "code": "import math\ncodes = {\"左出口\": -1, \"右出口\": 1, \"保持设置\": 0}\nmessages = [\"左出口\", \"右出口\", \"保持设置\"]\nwx, wh, b, wo, c = 1.0, 0.8, 0.0, 2.0, 0.0\nprint(\"消息和编码：\", [(m, codes[m]) for m in messages])"
  },
  {
   "id": "memory",
   "chapter": 4,
   "title": "② 一条消息一步，打印旧记忆与新记忆",
   "requires": [
    "data"
   ],
   "task": "核对三步的新记忆约−0.761594、0.371985、0.289104。",
   "explain": "先用旧h算z，再把新h保存给下一轮；不在循环中把h重新置0。",
   "code": "h = 0.0\nfor t, message in enumerate(messages, start=1):\n    x, old_h = codes[message], h\n    z = wx*x + wh*old_h + b\n    h = math.tanh(z)\n    print(t, message, \"旧记忆\", round(old_h, 6), \"新记忆\", round(h, 6))\nright = 1 / (1 + math.exp(-(wo*h+c)))\nprint(\"最终右出口概率：\", round(right, 6))"
  },
  {
   "id": "compare",
   "chapter": 4,
   "title": "③ 同样的消息，交换前两条再比较",
   "requires": [
    "data",
    "memory"
   ],
   "task": "比较两种顺序；再把①中的wh改成0，按顺序重跑看最后是否都变成50%。",
   "explain": "每组都从h=0开始；第二组交换当前messages前两条，其余消息保留。只比较前向计算，不是准确率评测。",
   "code": "swapped = messages.copy()\nswapped[0], swapped[1] = swapped[1], swapped[0]\nfor sequence in [messages, swapped]:\n    h = 0.0\n    for message in sequence:\n        h = math.tanh(wx*codes[message] + wh*h + b)\n    right = 1 / (1 + math.exp(-(wo*h+c)))\n    print(\" → \".join(sequence), \"最终记忆\", round(h, 6), \"右概率\", round(right, 6))"
  }
 ],
 "reflection": {
  "question": "第1题 · 0不等于忘记：wₓ=1、wₕ=0.8、b=0，先收到“右出口”再收到“保持设置”。从h₀=0写出h₁、h₂的代入过程（可用本课近似值）。为什么第二步输入0，记忆仍可能不为0？“保持设置”要求保持的是哪个量？",
  "application": "第2题 · 顺序与旧记忆：比较“左→右→保持”和“右→左→保持”，说明消息数量一样，为何最终记忆和判断可能不同。若只把wₕ改成0，两组最后的记忆和右出口概率各是什么？结合公式解释。",
  "reason": "第3题 · 状态与参数：三步展开是否代表三套参数？本课5个参数分别是什么，初始记忆、每步h、输出分数与概率各是什么？如果只收到三次“保持设置”，两类概率各50%能不能说明分拣器知道该走哪个出口？说明理由。"
 },
 "reference": {
  "parameters": {
   "wx": 1,
   "wh": 0.8,
   "b": 0,
   "wo": 2,
   "c": 0
  },
  "parameter_count": 5,
  "initial_state": 0,
  "presets": [
   [
    -1,
    1,
    0
   ],
   [
    1,
    -1,
    0
   ],
   [
    1,
    0,
    0
   ]
  ],
  "main_lines": 21,
  "training": false,
  "encoding": "左−1/右1/保持0；单一标量；同一参数沿时间共享",
  "independent_sequences_reset": true
 }
}));
