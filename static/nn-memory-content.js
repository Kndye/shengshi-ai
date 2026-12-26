'use strict';
((r,f)=>{const c=f();if(typeof module==='object'&&module.exports)module.exports=c;else r.NNMemoryContent=c;})(typeof window==='undefined'?globalThis:window,()=> ({
 "number": 14,
 "title": "为什么有些记忆留不住？",
 "series": "神经网络与生成",
 "chapters": [
  {
   "short": "隔得更久",
   "title": "消息隔得更久，任务变难在哪里？",
   "duration": "6分钟",
   "html": "<p class=\"ml-lead\">接着上节的快递分拣器：先收到“右出口”，之后连续收到“保持设置”。中间无论经过多少条保持消息，任务要求都没有改变。</p><div id=\"nnm14TaskVisual\"></div><p>最终判断依赖很久以前的一条消息，这叫<b>长期依赖</b>。保持是输入0，并不是清空记忆；但普通RNN的隐藏状态仍会按照更新公式变化。</p><p>这一课分开研究两个方向：<b>向前看，过去的信息怎样影响最后的状态；向后看，最后的误差怎样传回前面的状态。</b>记忆数的变化与梯度的变化有关，但不是同一个量。任务规则的出口指示灯，也不代表网络已经算对。</p>"
  },
  {
   "short": "记忆向前传",
   "title": "等待过程中，记忆数怎样变化？",
   "duration": "10分钟",
   "html": "<p class=\"ml-lead\">沿用第13课的人为参数：wₓ=1、wₕ=0.8、b=0，h₀=0。收到右出口x₁=1，得到h₁=tanh(1)≈0.761594。之后的保持输入都是0：</p><div class=\"ml-math\" data-tex=\"h_t=\\tanh(0+0.8h_{t-1})=\\tanh(0.8h_{t-1})\"></div><p>对于正数u，有0&lt;tanh(u)&lt;u。所以本例每次先乘0.8，再经过tanh，记忆仍为正，但绝对值逐渐缩小。<b>“保持设置”是任务要求，不意味着更新公式会原样保存记忆数。</b></p><div id=\"nnm14ForwardVisual\"></div><p>图中横轴是<b>收到右出口之后的保持次数n</b>，不是训练轮数：n=0对应h₁，n=20对应h₂₁。这里只计算一次前向过程，所有参数都不训练。选次数或权重会从同一个h₁重新开始。</p><p>默认wₕ=0.8、保持20次时，h₂₁≈0.006733，p(右)=σ(2h₂₁)≈50.34%。<b>概率接近50%说明区分变弱，不等于一定已经判错。</b>本例此时仍为正数，右概率仍略大于左概率；屏幕四舍五入显示为0或50%，也不能直接当作精确值。</p><details class=\"nnm14-derivation\"><summary>为什么正数u总有tanh(u)&lt;u？</summary><p>设g(u)=u−tanh(u)，g(0)=0。利用下一节的导数，g′(u)=1−[1−tanh²(u)]=tanh²(u)≥0，且u&gt;0时为正，所以g(u)&gt;0。这就证明本例每次保持会缩小正记忆。</p></details>"
  },
  {
   "short": "梯度向后传",
   "title": "最后的错误，为什么难以传回前面？",
   "duration": "13分钟",
   "html": "<p class=\"ml-lead\">现在换一个问题：如果把较早的记忆h₁轻轻改变一点，最后的hᵀ会变化多少？这个局部影响由导数表示。它是反向传播中要用的传递系数，不是记忆值本身。</p><h3>先求一步，再把多步接起来</h3><div class=\"ml-math\" data-tex=\"\\frac{\\partial h_t}{\\partial h_{t-1}}=\\tanh^{\\prime}(w_hh_{t-1})\\,w_h=w_h(1-h_t^2)\"></div><p>wₕ来自内部加权和的导数，1−hₜ²来自tanh的导数。这里用的是<b>本步更新后的hₜ</b>，不是hₜ₋₁。以wₕ=0.8的第1次保持为例，h₂≈0.543617，因此一步系数为0.8×(1−0.543617²)≈0.563585。</p><details class=\"nnm14-derivation\"><summary>展开推导：tanh的导数为什么是1−tanh²(z)？</summary><div class=\"ml-math\" data-tex=\"\\begin{aligned}q&amp;=e^{2z},\\quad\\tanh z=\\frac{q-1}{q+1},\\quad q^{\\prime}=2q\\\\\\frac{d}{dz}\\tanh z&amp;=\\frac{2q(q+1)-(q-1)2q}{(q+1)^2}=\\frac{4q}{(q+1)^2}\\\\1-\\tanh^2z&amp;=\\frac{(q+1)^2-(q-1)^2}{(q+1)^2}=\\frac{4q}{(q+1)^2}\\end{aligned}\"></div><p>两式相同，所以导数就是1−tanh²(z)。再用链式法则乘上内部wₕ，得到上面的单步导数。</p></details><div class=\"ml-math\" data-tex=\"\\frac{\\partial h_T}{\\partial h_1}=\\prod_{t=2}^{T}w_h(1-h_t^2)\"></div><p>Π表示连乘。我们已经读完“右＋n次保持”，所以T=n+1，一共有n个传递因子。反传从最后一条连接开始往前走；全程只是在求导数，没有修改任何权重。</p><div id=\"nnm14BackwardVisual\"></div><p>当wₕ=0.8时，每个因子在0与0.8之间，因此保持20次有：</p><div class=\"ml-math\" data-tex=\"0\\le\\frac{\\partial h_{21}}{\\partial h_1}\\le0.8^{20}\\approx0.011529\"></div><p><b>0.8²⁰是上界，不是实际梯度。</b>本例实际连乘约为0.005138，还会受每步的1−hₜ²影响。很多小于1的因子相乘，结果可能很小，早期状态收到的学习信号就变弱，这叫梯度消失。</p><h3>这个乘积怎样接上最后的损失？</h3><div class=\"ml-math\" data-tex=\"\\frac{\\partial L}{\\partial h_1}=\\frac{\\partial L}{\\partial h_T}\\frac{\\partial h_T}{\\partial h_1}\"></div><p>上游还要乘输出层和损失的导数。例如仍用p右=σ(2hᵀ)，真实答案是右、L=−ln(p右)，则∂L/∂hᵀ=2(p右−1)。图中显示的是<b>状态间传递系数</b>，没有把它冒充完整损失梯度或共享参数wₕ的梯度。共享权重的总梯度还要汇总不同时间位置的贡献。</p>"
  },
  {
   "short": "调权重与门控",
   "title": "把旧记忆权重调大，就能解决吗？",
   "duration": "9分钟",
   "html": "<p class=\"ml-lead\">把wₕ从0.8改成1.0或1.2，信息可能留得更久，但反向信号还会同时乘tanh导数。不能只看wₕ一个数。</p><div id=\"nnm14CompareVisual\"></div><p>在本例，wₕ=1.2时，20次保持后的状态约0.659，比wₕ=0.8保留得明显；但状态进入tanh较平坦区域，20步传递系数反而约0.000274。<b>状态没变小很多，不代表梯度就一定传得好。</b>较强的旧记忆也可能更抗拒新消息，配图再接一条“左出口”对照它是否容易覆盖。</p><p>权重大于1不等于梯度一定爆炸：还要看每步wₕ(1−hₜ²)的实际乘积。在别的状态附近，有些因子也可能大于1，引起放大；本课这组轨迹不能证明所有RNN都会衰减或爆炸。</p><h3>能不能让网络决定“保留多少、写入多少”？</h3><div class=\"ml-math\" data-tex=\"m_t=f_tm_{t-1}+i_t\\widetilde m_t\"></div><p>m是另一个教学记忆状态，f是保留比例，i是写入比例，m̃是候选内容。为看清机制，先人为约定：收到新方向时f=0、i=1、候选值就是±1；收到保持时f=1、i=0。这样可以保留旧值，也可以及时写入新方向。</p><div id=\"nnm14GateVisual\"></div><p>这个对照<b>不是完整LSTM或GRU，也没有训练</b>。它用消息规则直接指定门值，且求和后不再接tanh；第一次写入m=1，与普通RNN的h₁≈0.762初值不同，所以不能把概率更高当作公平的性能比较。</p><p>LSTM、GRU用可训练的网络产生门值，在保留信息与写入新内容之间作调整。它们有助于学习较长依赖，但不保证永远记住或永不出错。门控图还可把保持比例改为0.95，观察不完全保留时仍会衰减。</p>"
  },
  {
   "short": "短代码与解释",
   "title": "用短代码核对，再自己解释",
   "duration": "7分钟",
   "html": "<p class=\"ml-lead\">三格主线共25行：前向记忆变化→连乘实际导数→简单门控对照。直接使用Python的math，无额外函数、无前课变量依赖。动画和Python独立，改变配图不会改写代码。</p><div id=\"nnm14PythonControls\"></div><div data-nnm14-code-slot=\"data\"></div><div data-nnm14-code-slot=\"gradient\"></div><div data-nnm14-code-slot=\"gate\"></div><p>代码的n是保持次数，history[0]是h₁。求乘积时使用history[1:]，恰好包含n个保持后的状态；不是把h₁那次输入更新也重复乘进去。第二格同时打印实际乘积与wₕⁿ；只有wₕ=0.8时，本课正文的0.8ⁿ才是对应上界。</p><p>每个独立序列都重新初始化；这些代码计算前向状态和局部导数，不执行模型训练。资源随网站与便携版本地提供，客户端无需安装Python。</p><div id=\"nnm14Reflection\"></div><section class=\"ml-finish\"><h3>带走讲义和你的回答</h3><p>三题独立作答，先保存，再下载TXT交给老师。TXT只有身份、题目和已保存回答；Notebook保存讲义推导、代码实际输出、所选条件和动画状态。菜单往返保留，刷新清空，请及时下载。</p><div class=\"course-actions\"><button type=\"button\" class=\"course-button primary\" data-nnm14-action=\"download\">下载本课Notebook .ipynb</button><button type=\"button\" class=\"course-button secondary\" data-nnm14-action=\"notes-download\">下载学习记录 .txt</button></div></section>"
  }
 ],
 "cells": [
  {
   "id": "data",
   "chapter": 4,
   "title": "① 逐步计算记忆和右出口概率",
   "requires": [],
   "task": "先用20次保持、wh=0.8；再改wh=1.0或1.2，重跑①和②比较。",
   "explain": "history初值是读入右出口后的h₁；n次循环对应n次保持。参数不训练，格式化打印不改变精度。",
   "code": "import math\nn, wh = 20, 0.8\nh = math.tanh(1.0)\nhistory = [h]\nfor step in range(1, n+1):\n    h = math.tanh(wh*h)\n    history.append(h)\n    right = 1/(1+math.exp(-2*h))\n    if step in (1, 5, n):\n        print(\"保持\", step, \"次：记忆\", f\"{h:.8f}\", \"右概率\", f\"{right:.4%}\")"
  },
  {
   "id": "gradient",
   "chapter": 4,
   "title": "② 把每步真实导数相乘",
   "requires": [
    "data"
   ],
   "task": "核对20步实际乘积约0.005138，与0.8²⁰约0.011529不同。",
   "explain": "这是∂hT/∂h1，不是∂L/∂wh；h为该次保持之后的状态。history[1:]跳过最初右出口那一步。",
   "code": "product = 1.0\nfor h in history[1:]:\n    factor = wh*(1-h*h)\n    product *= factor\nprint(\"保持连接数：\", len(history)-1)\nprint(\"实际状态传递系数：\", f\"{product:.10f}\")\nprint(\"只连乘wh：\", f\"{wh**n:.10f}\")"
  },
  {
   "id": "gate",
   "chapter": 4,
   "title": "③ 用保留和写入，演示门控思路",
   "requires": [
    "data",
    "gradient"
   ],
   "task": "序列为右→n次保持→左，核对保持时不变、收到左时覆盖；再把keep改成0.95。",
   "explain": "门值是人为按消息指定，不是完整LSTM/GRU，不进行性能评测。m从0开始，新方向候选内容为x，求和后没有tanh。",
   "code": "keep, m = 1.0, 0.0\nsequence = [1] + [0]*n + [-1]\nfor t, x in enumerate(sequence, start=1):\n    retain, write = (keep, 0.0) if x==0 else (0.0, 1.0)\n    m = retain*m + write*x\n    if t in (1, n+1, n+2):\n        print(\"第\", t, \"条：门控记忆\", f\"{m:.8f}\")\nprint(\"人为门控示例，不是完整LSTM/GRU，也未训练。\")"
  }
 ],
 "reflection": {
  "question": "第1题 · 向前的记忆：先收到“右出口”，再保持20次，任务要求是什么？为什么h会从约0.762逐渐变小？本例右出口概率约50.34%，能否说已经判错？请区分任务设置、隐藏状态与输出概率。",
  "application": "第2题 · 向后的影响：写出一步∂hₜ/∂hₜ₋₁为什么等于wₕ(1−hₜ²)。当wₕ=0.8、保持20次，0.8²⁰是实际乘积还是上界？它为什么会变小？若要得到完整∂L/∂h₁，还需乘什么？为什么不能直接把这个乘积称作wₕ的总梯度？",
  "reason": "第3题 · 调权重与门控：wₕ=1.2时记忆可能较稳定，但梯度仍可能很小，原因是什么？门控示例怎样分别处理保持和新的左出口消息？保持比例从1改为0.95会怎样？为什么这个人为示例不能直接当作完整LSTM或证明它一定比普通RNN好？"
 },
 "reference": {
  "weights": [
   0.8,
   1,
   1.2
  ],
  "default_holds": 20,
  "max_holds": 40,
  "input_right": 1,
  "hold_input": 0,
  "start": "h1=tanh(1)",
  "output": "sigmoid(2h)",
  "derivative": "dhT/dh1=product(wh*(1-h_t^2)), t2..T",
  "gates": "manual retain1 or .95/write0 on hold; retain0/write1 on new direction; no output tanh",
  "main_lines": 25,
  "training": false
 }
}));
